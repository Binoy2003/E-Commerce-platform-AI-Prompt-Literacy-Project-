import { z } from "zod";

/**
 * Pure validation and shipment state-machine helpers for the Seller Order Queue
 * (P3-04). Safe to import from both client UI and server route handlers
 * (no Node-only or database imports).
 */

export const BD_COURIERS = [
  "pathao",
  "steadfast",
  "redx",
  "sundarban",
  "ecourier",
  "haat_express",
] as const;

export type BdCourier = (typeof BD_COURIERS)[number];

export const SHIPMENT_STATUSES = [
  "pending",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

export const updateShipmentStatusSchema = z
  .object({
    shipmentId: z.string().uuid(),
    status: z.enum(["pending", "packed", "shipped", "delivered", "cancelled"]),
    courier: z.enum(BD_COURIERS).optional(),
    trackingNumber: z.string().trim().min(3).max(64).optional(),
  })
  .strict();

export type UpdateShipmentStatusInput = z.infer<
  typeof updateShipmentStatusSchema
>;

const ALLOWED_TRANSITIONS: Record<string, readonly string[]> = {
  pending: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export function isAllowedShipmentTransition(
  from: string,
  to: string
): boolean {
  const allowed = ALLOWED_TRANSITIONS[from];
  return Array.isArray(allowed) && allowed.includes(to);
}
