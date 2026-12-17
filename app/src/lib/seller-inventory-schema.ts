import { z } from "zod";

/**
 * Shared validation schema for seller inventory update operations.
 * Safe to import from both server routes and tests (no Node-only or database imports).
 */

export const sellerInventoryUpdateSchema = z.object({
  variantId: z.string().uuid("Invalid variant ID"),
  onHand: z
    .number()
    .int("On-hand must be an integer")
    .min(0, "On-hand cannot be negative")
    .max(1_000_000, "On-hand cannot exceed 1,000,000"),
  lowStockThreshold: z
    .number()
    .int("Low stock threshold must be an integer")
    .min(0, "Low stock threshold cannot be negative")
    .max(10_000, "Low stock threshold cannot exceed 10,000")
    .optional(),
  reason: z.string().max(120, "Reason cannot exceed 120 characters").optional().default("Manual inventory update"),
}).strict();

export type SellerInventoryUpdateInput = z.infer<typeof sellerInventoryUpdateSchema>;
