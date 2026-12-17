import "server-only";
import { eq } from "drizzle-orm";
import { asUser } from "@/db";
import { orders, orderItems, shipments, payments } from "@/db/schema";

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

export interface ShipmentRow {
  id: string;
  number: string;
  carrier: string;
  trackingNumber: string;
  status: string;
  estimatedDelivery: Date;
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
  items: OrderItemRow[];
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
    const [orderRow] = await tx
      .select({
        id: orders.id,
        number: orders.number,
        guestEmail: orders.guestEmail,
        addressSnapshot: orders.addressSnapshot,
        subtotalPaisa: orders.subtotalPaisa,
        shippingPaisa: orders.shippingPaisa,
        totalPaisa: orders.totalPaisa,
        shippingMethod: orders.shippingMethod,
        paymentMethod: orders.paymentMethod,
        paymentStatus: orders.paymentStatus,
        status: orders.status,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(
        and(
          eq(orders.number, orderNumber),
          eq(orders.guestToken, guestToken)
        )
      )
      .limit(1);

    if (!orderRow) return null;

    const addressSnapshot = orderRow.addressSnapshot as Record<string, unknown> | null;
    const buyerEmail = orderRow.guestEmail;

    const items = await tx
      .select({
        id: orderItems.id,
        productId: orderItems.productId,
        productSlug: products.slug,
        productTitleEn: products.titleEn,
        productTitleBn: products.titleBn,
        sku: orderItems.sku,
        quantity: orderItems.quantity,
        unitPricePaisa: orderItems.unitPricePaisa,
      })
      .from(orderItems)
      .innerJoin(products, eq(products.id, orderItems.productId))
      .where(eq(orderItems.orderId, orderRow.id));

    const [shipmentRow] = await tx
      .select({
        id: shipments.id,
        number: shipments.number,
        carrier: shipments.carrier,
        trackingNumber: shipments.trackingNumber,
        status: shipments.status,
        estimatedDelivery: shipments.estimatedDelivery,
        currentLocation: shipments.currentLocation,
      })
      .from(shipments)
      .where(eq(shipments.orderId, orderRow.id))
      .limit(1);

    const [paymentRow] = await tx
      .select({
        id: payments.id,
        method: payments.method,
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
      address: (addressSnapshot?.line1 as string) ?? "",
      postcode: (addressSnapshot?.postcode as string) ?? "",
      items,
      subtotalPaisa: orderRow.subtotalPaisa,
      shippingPaisa: orderRow.shippingPaisa,
      totalPaisa: orderRow.totalPaisa,
      shippingMethod: orderRow.shippingMethod,
      paymentMethod: orderRow.paymentMethod,
      paymentStatus: orderRow.paymentStatus,
      status: orderRow.status,
      createdAt: orderRow.createdAt.toISOString(),
      shipment: shipmentRow ?? undefined,
      payment: paymentRow ?? undefined,
    };
  });
}
