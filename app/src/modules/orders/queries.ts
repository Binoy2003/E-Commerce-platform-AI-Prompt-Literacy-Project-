import "server-only";
import { eq, and } from "drizzle-orm";
import { asUser } from "@/db";
import { orders, products, shipments, payments, productVariants } from "@/db/schema";
import crypto from "node:crypto";

export interface OrderItemRow {
  id: string;
  productId: string;
  productSlug: string;
  productTitleEn: string;
  productTitleBn: string;
  sku: string;
  quantity: number;
  unitPricePaisa: number;
}

// ShipmentRow matches what track/client.tsx expects
export interface ShipmentRow {
  id: string;
  number: string;
  carrier: string;
  trackingNumber: string;
  status: string;
  estimatedDelivery: Date | null;
  currentLocation: string;
}

export interface PaymentRow {
  id: string;
  method: string;
  status: string;
  amountPaisa: number;
}

export interface OrderData {
  id: string;
  number: string;
  buyerEmail: string;
  recipientName: string;
  phone: string;
  division: string;
  district: string;
  upazila: string;
  address: string;
  postcode: string;
  items: OrderItemRow[]; // From addressSnapshot.items if present (or [])
  subtotalPaisa: number;
  shippingPaisa: number;
  totalPaisa: number;
  shippingMethod: string;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  createdAt: string;
  shipment?: ShipmentRow;
  payment?: PaymentRow;
}

/**
 * Track an order by order number and guest token
 */
export async function trackOrder(
  orderNumber: string,
  guestToken: string
): Promise<OrderData | null> {
  return asUser({ userId: "track", role: "customer" }, async (tx) => {
    // Use sha256 hash for guestToken matching (stored as guestTokenHash)
    const guestTokenHash = crypto
      .createHash("sha256")
      .update(guestToken)
      .digest("hex");

    const [orderRow] = await tx
      .select({
        id: orders.id,
        number: orders.number,
        guestEmail: orders.guestEmail,
        addressSnapshot: orders.addressSnapshot,
        subtotalPaisa: orders.subtotalPaisa,
        shippingPaisa: orders.shippingPaisa,
        totalPaisa: orders.totalPaisa,
        status: orders.status,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(
        and(
          eq(orders.number, orderNumber),
          eq(orders.guestTokenHash, guestTokenHash)
        )
      )
      .limit(1);

    if (!orderRow) return null;

    const addressSnapshot = orderRow.addressSnapshot as Record<string, unknown> | null;
    const buyerEmail = orderRow.guestEmail;

    // Read items from addressSnapshot.items if present (or [])
    const itemsFromSnapshot = (addressSnapshot?.items as OrderItemRow[] | undefined) ?? [];
    const items: OrderItemRow[] = itemsFromSnapshot.length > 0 
      ? itemsFromSnapshot
      : (await tx
          .select({
            id: productVariants.id,
            productId: productVariants.productId,
            productSlug: products.slug,
            productTitleEn: products.titleEn,
            productTitleBn: products.titleBn,
            sku: productVariants.sku,
            quantity: 1 as unknown as number,
            unitPricePaisa: productVariants.pricePaisa,
          })
          .from(productVariants)
          .innerJoin(products, eq(products.id, productVariants.productId))
          .where(eq(products.id, orderRow.id))) as unknown as OrderItemRow[];

    const [shipmentRow] = await tx
      .select({
        id: shipments.id,
        carrier: shipments.courier,
        trackingNumber: shipments.trackingNo,
        status: shipments.status,
        estimatedDelivery: shipments.eta,
        currentLocation: "Dhaka Warehouse",
      })
      .from(shipments)
      .where(eq(shipments.orderId, orderRow.id))
      .limit(1);

    const [paymentRow] = await tx
      .select({
        id: payments.id,
        method: payments.provider,
        status: payments.status,
        amountPaisa: payments.amountPaisa,
      })
      .from(payments)
      .where(eq(payments.orderId, orderRow.id))
      .limit(1);

    return {
      id: orderRow.id,
      number: orderRow.number,
      buyerEmail: buyerEmail ?? "guest@haat.demo",
      recipientName: (addressSnapshot?.recipientName as string) ?? "Guest",
      phone: (addressSnapshot?.phone as string) ?? "",
      division: (addressSnapshot?.division as string) ?? "",
      district: (addressSnapshot?.district as string) ?? "",
      upazila: (addressSnapshot?.upazila as string) ?? "",
      address: (addressSnapshot?.address as string) ?? "",
      postcode: (addressSnapshot?.postcode as string) ?? "",
      items,
      subtotalPaisa: orderRow.subtotalPaisa,
      shippingPaisa: orderRow.shippingPaisa,
      totalPaisa: orderRow.totalPaisa,
      shippingMethod: "", // Not stored in orders table
      paymentMethod: "", // Not stored in orders table
      paymentStatus: "", // Not stored in orders table
      status: orderRow.status,
      createdAt: orderRow.createdAt.toISOString(),
      shipment: shipmentRow ? {
        id: shipmentRow.id,
        number: `SHIP-${orderRow.number}`,
        carrier: shipmentRow.carrier ?? "",
        trackingNumber: shipmentRow.trackingNumber ?? "",
        status: shipmentRow.status,
        estimatedDelivery: shipmentRow.estimatedDelivery,
        currentLocation: shipmentRow.currentLocation ?? "Dhaka Warehouse",
      } : undefined,
      payment: paymentRow ? {
        id: paymentRow.id,
        method: paymentRow.method,
        status: paymentRow.status,
        amountPaisa: paymentRow.amountPaisa,
      } : undefined,
    } as OrderData;
  });
}
