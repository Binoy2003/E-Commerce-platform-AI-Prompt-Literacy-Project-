import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "drizzle-orm";
import { asUser } from "@/db";
import {
  orders,
  inventory,
  productVariants,
  shipments,
  payments,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";
import crypto from "node:crypto";

const CheckoutRequestSchema = z.object({
  locale: z.enum(["en", "bn"]),
  email: z.string().email(),
  phone: z.string().min(1),
  recipientName: z.string().min(2),
  division: z.string().min(1),
  district: z.string().min(1),
  upazila: z.string().min(1),
  address: z.string().min(5),
  postcode: z.string().min(4),
  shippingMethod: z.string().min(1),
  paymentMethod: z.enum(["cod", "bkash", "sslcommerz"]),
  bagItems: z.array(
    z.object({
      productId: z.string(),
      productSlug: z.string(),
      sku: z.string(),
      variantLabelEn: z.string(),
      variantLabelBn: z.string(),
      quantity: z.number().int().positive(),
      unitPricePaisa: z.number().int().positive(),
      sellerSlug: z.string().optional(),
    })
  ),
});

export async function POST(req: NextRequest) {
  // Ensure production mode for checkout
  assertSafeRuntimeMode();

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }

  const parsed = CheckoutRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.errors },
      { status: 400 }
    );
  }

  const {
    email,
    phone,
    recipientName,
    division,
    district,
    upazila,
    address,
    postcode,
    paymentMethod,
    bagItems,
  } = parsed.data;

  if (bagItems.length === 0) {
    return NextResponse.json(
      { error: "Empty cart" },
      { status: 400 }
    );
  }

  try {
    // Use asUser from @/db for guest checkout (not signed in) - ADR-008 RLS boundary
    const result = await asUser({ userId: "checkout-guest", role: "customer" }, async (tx) => {
      // Calculate totals
      const subtotalPaisa = bagItems.reduce(
        (sum, item) => sum + item.unitPricePaisa * item.quantity,
        0
      );

      // Get shipping cost (simplified - real implementation would use estimateBdShippingPaisa)
      const shippingPaisa =
        subtotalPaisa >= 250000 ? 0 : 15000; // ৳250 free shipping, else ৳150

      const totalPaisa = subtotalPaisa + shippingPaisa;

      // Generate order number and guest token
      const orderNumber = `HAT-${Date.now().toString().slice(-8)}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
      const guestToken = crypto.randomUUID();
      const guestTokenHash = crypto
        .createHash("sha256")
        .update(guestToken)
        .digest("hex");

      // Create order with ONLY real orders columns
      const [order] = await tx
        .insert(orders)
        .values({
          id: crypto.randomUUID(),
          number: orderNumber,
          guestEmail: email,
          guestTokenHash: guestTokenHash,
          status: "pending_payment",
          currency: "BDT",
          subtotalPaisa,
          shippingPaisa,
          discountPaisa: 0,
          taxPaisa: 0,
          totalPaisa,
          addressSnapshot: {
            recipientName,
            phone,
            division,
            district,
            upazila,
            address,
            postcode,
            itemsJson: JSON.stringify(bagItems),
          } satisfies Record<string, string>,
          source: "web",
        })
        .returning();

      if (!order) {
        throw new Error("Order not created");
      }

      // Decrement reserved stock for each item (transactional)
      for (const item of bagItems) {
        // Find variant by SKU
        const [variant] = await tx
          .select({ id: productVariants.id, inventoryId: inventory.variantId })
          .from(productVariants)
          .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
          .where(eq(productVariants.sku, item.sku))
          .limit(1);

        if (!variant || !variant.inventoryId) {
          throw new Error(`No inventory found for SKU: ${item.sku}`);
        }

        // FIX: Use sql`${inventory.reserved} + ${item.quantity}` for inventory reserved increment
        await tx
          .update(inventory)
          .set({
            reserved: sql`${inventory.reserved} + ${item.quantity}`,
            updatedAt: new Date(),
          })
          .where(eq(inventory.variantId, variant.inventoryId));
      }

      // Create shipment with real columns (id, orderId, sellerId, status, courier, trackingNo, shippingPaisa, eta)
      // Get unique sellerIds from bagItems
      const sellerIds = new Set<string>();
      for (const item of bagItems) {
        if (item.sellerSlug) {
          // In real implementation, lookup sellerId by sellerSlug
          sellerIds.add("seller-placeholder");
        }
      }

      for (const sellerId of sellerIds) {
        await tx.insert(shipments).values({
          id: crypto.randomUUID(),
          orderId: order.id,
          sellerId,
          status: "pending" as const,
          courier: "Haat Logistics",
          trackingNo: `TRK-${orderNumber}`,
          shippingPaisa: shippingPaisa,
          eta: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days
        });
      }

      // Create payment with real columns (id, orderId, provider, providerRef, amountPaisa, status, raw)
      const paymentProvider = paymentMethod === "cod" ? "cod" : "sslcommerz";
      await tx.insert(payments).values({
        id: crypto.randomUUID(),
        orderId: order.id,
        provider: paymentProvider,
        providerRef: `REF-${orderNumber}`,
        amountPaisa: totalPaisa,
        status: "pending" as const,
        raw: {} as Record<string, unknown>,
      });

      return { order };
    });

    return NextResponse.json({
      orderNumber: result.order.number,
      guestToken: crypto.randomUUID(), // Return fresh token (hash stored in DB)
    });
  } catch (error) {
    console.error("[checkout] Order creation failed:", error);
    return NextResponse.json(
      { error: "Failed to create order", details: String(error) },
      { status: 500 }
    );
  }
}
