import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import crypto from "node:crypto";
import { auth } from "@/lib/auth";
// eslint-disable-next-line no-restricted-imports -- Guest + multi-seller atomic checkout requires rawDb transaction (orders/shipments/payments/inventory FOR UPDATE)
import { rawDb } from "@/db/raw";
import {
  orders,
  inventory,
  products,
  productVariants,
  sellers,
  shipments,
  payments,
} from "@/db/schema";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";
import { getDivisions } from "@/lib/bd-geo";
import {
  BD_FREE_SHIPPING_THRESHOLD_PAISA,
  estimateBdShippingPaisa,
  normalizeBdPhone,
} from "@/lib/format";
import {
  assertSameOriginJson,
  consumeRateLimit,
  extractClientIp,
} from "@/lib/rate-limit";

class CheckoutConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CheckoutConflictError";
  }
}

const CheckoutRequestSchema = z.object({
  locale: z.enum(["en", "bn"]),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(1).max(32),
  recipientName: z.string().trim().min(2).max(120),
  division: z.string().trim().min(1).max(60),
  district: z.string().trim().min(1).max(60),
  upazila: z.string().trim().min(1).max(80),
  address: z.string().trim().min(5).max(300),
  postcode: z.string().trim().min(4).max(16),
  shippingMethod: z.enum(["standard"]).default("standard"),
  paymentMethod: z.enum(["cod", "bkash", "sslcommerz"]),
  bagItems: z
    .array(
      z.object({
        sku: z.string().trim().min(1).max(64),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1)
    .max(50),
});

interface ResolvedCheckoutItem {
  id: string;
  productId: string;
  productSlug: string;
  productTitleEn: string;
  productTitleBn: string;
  sku: string;
  variantLabelEn: string;
  variantLabelBn: string;
  quantity: number;
  unitPricePaisa: number;
  sellerId: string;
  sellerSlug: string;
}

export async function POST(req: NextRequest) {
  assertSafeRuntimeMode();

  const originErr = assertSameOriginJson(req);
  if (originErr) {
    return NextResponse.json({ error: originErr }, { status: 400 });
  }

  const ip = extractClientIp(req);
  const ipRl = await consumeRateLimit(`checkout:ip:${ip}`, 20, 300);
  if (!ipRl.allowed) {
    return NextResponse.json(
      { error: "Too many checkout attempts. Please wait a moment." },
      { status: 429 }
    );
  }

  const session = await auth();
  const userId = session?.user?.id ?? null;

  let body: unknown;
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
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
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

  const normalizedPhone = normalizeBdPhone(phone);
  if (!normalizedPhone) {
    return NextResponse.json(
      { error: "Invalid Bangladesh mobile phone number" },
      { status: 400 }
    );
  }

  const divisionObj = getDivisions().find(
    (d) => d.name_en.toLowerCase() === division.toLowerCase()
  );
  const districtObj = divisionObj?.districts.find(
    (d) => d.name_en.toLowerCase() === district.toLowerCase()
  );
  const canonicalUpazila = districtObj?.upazilas.find(
    (u) => u.toLowerCase() === upazila.toLowerCase()
  );

  if (!divisionObj || !districtObj || !canonicalUpazila) {
    return NextResponse.json(
      { error: "Invalid Bangladesh division, district, or upazila" },
      { status: 400 }
    );
  }

  // Aggregate duplicate SKUs and lock in deterministic SKU order to prevent deadlocks
  const qtyBySku = new Map<string, number>();
  for (const item of bagItems) {
    qtyBySku.set(item.sku, (qtyBySku.get(item.sku) ?? 0) + item.quantity);
  }
  const aggregatedItems = Array.from(qtyBySku.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([sku, quantity]) => ({ sku, quantity }));

  try {
    const result = await rawDb.transaction(async (tx) => {
      const resolvedItems: ResolvedCheckoutItem[] = [];
      const sellerSubtotals = new Map<string, number>();

      for (const entry of aggregatedItems) {
        const [variantRow] = await tx
          .select({
            variantId: productVariants.id,
            sku: productVariants.sku,
            pricePaisa: productVariants.pricePaisa,
            labelEn: productVariants.labelEn,
            labelBn: productVariants.labelBn,
            productId: products.id,
            productSlug: products.slug,
            titleEn: products.titleEn,
            titleBn: products.titleBn,
            sellerId: products.sellerId,
            productStatus: products.status,
            sellerStatus: sellers.status,
            sellerSlug: sellers.slug,
            onHand: inventory.onHand,
            reserved: inventory.reserved,
          })
          .from(productVariants)
          .innerJoin(products, eq(products.id, productVariants.productId))
          .innerJoin(sellers, eq(sellers.id, products.sellerId))
          .innerJoin(inventory, eq(inventory.variantId, productVariants.id))
          .where(eq(productVariants.sku, entry.sku))
          .for("update")
          .limit(1);

        if (!variantRow) {
          throw new CheckoutConflictError(`Item unavailable: ${entry.sku}`);
        }

        if (
          variantRow.productStatus !== "active" ||
          variantRow.sellerStatus !== "approved"
        ) {
          throw new CheckoutConflictError(
            `Item is no longer available for purchase: ${entry.sku}`
          );
        }

        const availableStock = variantRow.onHand - variantRow.reserved;
        if (availableStock < entry.quantity) {
          throw new CheckoutConflictError(
            `Insufficient stock for SKU ${entry.sku}`
          );
        }

        await tx
          .update(inventory)
          .set({
            reserved: sql`${inventory.reserved} + ${entry.quantity}`,
            updatedAt: new Date(),
          })
          .where(eq(inventory.variantId, variantRow.variantId));

        const lineTotal = variantRow.pricePaisa * entry.quantity;
        sellerSubtotals.set(
          variantRow.sellerId,
          (sellerSubtotals.get(variantRow.sellerId) ?? 0) + lineTotal
        );

        resolvedItems.push({
          id: variantRow.variantId,
          productId: variantRow.productId,
          productSlug: variantRow.productSlug,
          productTitleEn: variantRow.titleEn,
          productTitleBn: variantRow.titleBn,
          sku: variantRow.sku,
          variantLabelEn: variantRow.labelEn,
          variantLabelBn: variantRow.labelBn,
          quantity: entry.quantity,
          unitPricePaisa: variantRow.pricePaisa,
          sellerId: variantRow.sellerId,
          sellerSlug: variantRow.sellerSlug,
        });
      }

      const subtotalPaisa = resolvedItems.reduce(
        (sum, item) => sum + item.unitPricePaisa * item.quantity,
        0
      );

      const zoneEst = estimateBdShippingPaisa(
        divisionObj.name_en,
        districtObj.name_en,
        canonicalUpazila
      );

      const shippingBySeller = new Map<string, number>();
      let shippingPaisa = 0;
      for (const [sellerId, sellerSubtotal] of sellerSubtotals.entries()) {
        const fee =
          sellerSubtotal >= BD_FREE_SHIPPING_THRESHOLD_PAISA
            ? 0
            : zoneEst.feePaisa;
        shippingBySeller.set(sellerId, fee);
        shippingPaisa += fee;
      }

      const totalPaisa = subtotalPaisa + shippingPaisa;

      const orderNumber = `HAT-${Date.now().toString().slice(-8)}-${crypto
        .randomUUID()
        .slice(0, 4)
        .toUpperCase()}`;
      const guestToken = crypto.randomUUID();
      const guestTokenHash = crypto
        .createHash("sha256")
        .update(guestToken)
        .digest("hex");

      const initialOrderStatus =
        paymentMethod === "cod" ? "cod_confirmed" : "pending_payment";

      const [order] = await tx
        .insert(orders)
        .values({
          id: crypto.randomUUID(),
          number: orderNumber,
          userId,
          guestEmail: email,
          guestTokenHash,
          status: initialOrderStatus,
          currency: "BDT",
          subtotalPaisa,
          shippingPaisa,
          discountPaisa: 0,
          taxPaisa: 0,
          totalPaisa,
          addressSnapshot: {
            recipientName,
            phone: normalizedPhone,
            division: divisionObj.name_en,
            district: districtObj.name_en,
            upazila: canonicalUpazila,
            address,
            postcode,
            shippingMethod,
            itemsJson: JSON.stringify(resolvedItems),
          } satisfies Record<string, string>,
          source: "web",
        })
        .returning();

      if (!order) {
        throw new Error("Order not created");
      }

      let sellerIdx = 0;
      for (const [sellerId, sellerShippingPaisa] of shippingBySeller.entries()) {
        sellerIdx += 1;
        const trackingSuffix = crypto.randomUUID().slice(0, 4).toUpperCase();
        await tx.insert(shipments).values({
          id: crypto.randomUUID(),
          orderId: order.id,
          sellerId,
          status: "pending",
          courier: "Haat Logistics",
          trackingNo: `TRK-${orderNumber}-${String(sellerIdx).padStart(2, "0")}-${trackingSuffix}`,
          shippingPaisa: sellerShippingPaisa,
          eta: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        });
      }

      const paymentProvider = paymentMethod === "cod" ? "cod" : "sslcommerz";
      await tx.insert(payments).values({
        id: crypto.randomUUID(),
        orderId: order.id,
        provider: paymentProvider,
        providerRef: `REF-${orderNumber}`,
        amountPaisa: totalPaisa,
        status: "pending",
        raw: { requestedMethod: paymentMethod } as Record<string, unknown>,
      });

      return { order, guestToken };
    });

    return NextResponse.json({
      orderNumber: result.order.number,
      guestToken: result.guestToken,
    });
  } catch (error) {
    if (error instanceof CheckoutConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("[checkout] Order creation failed:", error);
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    );
  }
}
