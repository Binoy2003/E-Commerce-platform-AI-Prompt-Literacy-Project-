import "server-only";
import { and, eq, or } from "drizzle-orm";
import crypto from "node:crypto";
import { auth } from "@/lib/auth";
// eslint-disable-next-line no-restricted-imports -- Guest order tracking requires rawDb with strict orderNumber + sha256(guestToken) / session userId binding
import { rawDb } from "@/db/raw";
import { orders, shipments, payments } from "@/db/schema";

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
  shipments: ShipmentRow[];
  payment?: PaymentRow;
}

interface RawSnapshotItem {
  id?: string;
  productId?: string;
  productSlug?: string;
  productTitleEn?: string;
  productTitleBn?: string;
  titleEn?: string;
  titleBn?: string;
  sku?: string;
  quantity?: number;
  unitPricePaisa?: number;
}

/**
 * Track an order by order number and guest token (or authenticated order owner).
 * Uses rawDb with strict orderNumber + sha256(guestToken) / session userId binding.
 */
export async function trackOrder(
  orderNumber: string,
  guestToken: string
): Promise<OrderData | null> {
  const cleanOrderNumber = orderNumber.trim();
  const cleanToken = guestToken.trim();
  if (!cleanOrderNumber) return null;

  const session = await auth();
  const sessionUserId = session?.user?.id ?? null;

  if (!cleanToken && !sessionUserId) {
    return null;
  }

  const accessPredicates = [];
  if (cleanToken) {
    const guestTokenHash = crypto
      .createHash("sha256")
      .update(cleanToken)
      .digest("hex");
    accessPredicates.push(eq(orders.guestTokenHash, guestTokenHash));
  }
  if (sessionUserId) {
    accessPredicates.push(eq(orders.userId, sessionUserId));
  }

  const accessFilter =
    accessPredicates.length === 1
      ? accessPredicates[0]!
      : or(...accessPredicates);

  const [orderRow] = await rawDb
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
    .where(and(eq(orders.number, cleanOrderNumber), accessFilter))
    .limit(1);

  if (!orderRow) return null;

  const addressSnapshot = orderRow.addressSnapshot as Record<string, string> | null;

  let items: OrderItemRow[] = [];
  if (addressSnapshot?.itemsJson) {
    try {
      const parsed = JSON.parse(addressSnapshot.itemsJson) as unknown;
      if (Array.isArray(parsed)) {
        items = (parsed as RawSnapshotItem[]).map((item) => {
          const sku = item.sku ?? "";
          const slugFallback = item.productSlug ?? sku;
          const titleEn = item.productTitleEn ?? item.titleEn ?? slugFallback;
          const titleBn = item.productTitleBn ?? item.titleBn ?? titleEn;
          return {
            id: item.id ?? sku,
            productId: item.productId ?? "",
            productSlug: item.productSlug ?? "",
            productTitleEn: titleEn,
            productTitleBn: titleBn,
            sku,
            quantity: Number(item.quantity ?? 1),
            unitPricePaisa: Number(item.unitPricePaisa ?? 0),
          };
        });
      }
    } catch {
      items = [];
    }
  }

  const shipmentRows = await rawDb
    .select({
      id: shipments.id,
      carrier: shipments.courier,
      trackingNumber: shipments.trackingNo,
      status: shipments.status,
      estimatedDelivery: shipments.eta,
    })
    .from(shipments)
    .where(eq(shipments.orderId, orderRow.id));

  const shipmentList: ShipmentRow[] = shipmentRows.map((s, idx) => ({
    id: s.id,
    number: `SHIP-${orderRow.number}-${String(idx + 1).padStart(2, "0")}`,
    carrier: s.carrier ?? "",
    trackingNumber: s.trackingNumber ?? "",
    status: s.status,
    estimatedDelivery: s.estimatedDelivery,
    currentLocation: "Dhaka Warehouse",
  }));

  const [paymentRow] = await rawDb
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
    buyerEmail: orderRow.guestEmail ?? session?.user?.email ?? "",
    recipientName: addressSnapshot?.recipientName ?? "Guest",
    phone: addressSnapshot?.phone ?? "",
    division: addressSnapshot?.division ?? "",
    district: addressSnapshot?.district ?? "",
    upazila: addressSnapshot?.upazila ?? "",
    address: addressSnapshot?.address ?? "",
    postcode: addressSnapshot?.postcode ?? "",
    items,
    subtotalPaisa: orderRow.subtotalPaisa,
    shippingPaisa: orderRow.shippingPaisa,
    totalPaisa: orderRow.totalPaisa,
    shippingMethod: addressSnapshot?.shippingMethod ?? "standard",
    paymentMethod: paymentRow?.method ?? "",
    paymentStatus: paymentRow?.status ?? "",
    status: orderRow.status,
    createdAt: orderRow.createdAt.toISOString(),
    shipment: shipmentList[0],
    shipments: shipmentList,
    payment: paymentRow
      ? {
          id: paymentRow.id,
          method: paymentRow.method,
          status: paymentRow.status,
          amountPaisa: paymentRow.amountPaisa,
        }
      : undefined,
  };
}
