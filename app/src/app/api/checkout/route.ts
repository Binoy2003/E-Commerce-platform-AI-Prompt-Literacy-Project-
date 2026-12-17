import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { z } from "zod";
import { db } from "@/db";
import {
  orders,
  orderItems,
  shipments,
  payments,
  inventory,
  productVariants,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";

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
    shippingMethod,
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
    // Start transaction
    const result = await db.transaction(async (tx) => {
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
      const orderNumber = `HAT-${Date.now().toString().slice(-8)}-${uuidv4().slice(0, 4).toUpperCase()}`;
      const guestToken = uuidv4();

      // Create order
      const [order] = await tx
        .insert(orders)
        .values({
          id: uuidv4(),
          number: orderNumber,
          guestEmail: email,
          guestToken: guestToken,
          recipientName,
          phone,
          division,
          district,
          upazila,
          line1: address,
          postcode,
          subtotalPaisa,
          shippingPaisa,
          totalPaisa,
          shippingMethod,
          paymentMethod,
          paymentStatus: paymentMethod === "cod" ? "pending" : "pending",
          status: "pending",
          addressSnapshot: {
            recipientName,
            phone,
            division,
            district,
            upazila,
            line1: address,
            postcode,
          },
        })
        .returning();

      // Decrement inventory for each item (transactional)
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

        // Decrement reserved stock
        await tx
          .update(inventory)
          .set({
            reserved: inventory.reserved + item.quantity,
            updatedAt: new Date(),
          })
          .where(eq(inventory.variantId, variant.inventoryId));
      }

      // Create order items
      const orderItemsData = bagItems.map((item) => ({
        id: uuidv4(),
        orderId: order.id,
        productId: item.productId,
        sku: item.sku,
        quantity: item.quantity,
        unitPricePaisa: item.unitPricePaisa,
      }));

      await tx.insert(orderItems).values(orderItemsData);

      // Create pending shipment
      const shipment = {
        id: uuidv4(),
        orderId: order.id,
        number: `SHIP-${orderNumber}`,
        carrier: "Haat Logistics",
        trackingNumber: `TRK-${orderNumber}`,
        status: "pending",
        estimatedDelivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days
        currentLocation: "Dhaka Warehouse",
      };

      await tx.insert(shipments).values(shipment);

      // Create payment record
      const payment = {
        id: uuidv4(),
        orderId: order.id,
        method: paymentMethod,
        status: "pending",
        amountPaisa: totalPaisa,
      };

      await tx.insert(payments).values(payment);

      return { order, shipment, payment };
    });

    return NextResponse.json({
      orderNumber: result.order.number,
      guestToken: result.order.guestToken,
      shipmentNumber: result.shipment.number,
      paymentId: result.payment.id,
    });
  } catch (error) {
    console.error("[checkout] Order creation failed:", error);
    return NextResponse.json(
      { error: "Failed to create order", details: String(error) },
      { status: 500 }
    );
  }
}
