import { z } from "zod";

/**
 * Shared validation schema for the `/admin` vendor_staff assignment panel.
 * Pure module (no server-only or database imports) so route handlers and unit
 * tests share one strict contract.
 */
export const assignVendorStaffSchema = z
  .object({
    userId: z.string().uuid(),
    sellerId: z.string().uuid(),
    action: z.enum(["assign", "revoke"]),
  })
  .strict();

export type AssignVendorStaffInput = z.infer<typeof assignVendorStaffSchema>;
