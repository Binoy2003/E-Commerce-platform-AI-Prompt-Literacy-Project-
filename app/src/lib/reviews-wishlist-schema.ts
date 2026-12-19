import { z } from "zod";

/**
 * Pure Zod contracts for the Verified-Buyer Reviews and Wishlist endpoints
 * (`/api/reviews` and `/api/wishlist`, P2-09).
 *
 * No `server-only`, database, or Node-only imports so these schemas can be
 * shared by API routes, client components, and Vitest unit tests.
 */

export const createReviewSchema = z
  .object({
    productId: z.string().uuid(),
    rating: z.number().int().min(1).max(5),
    title: z.string().trim().min(2).max(120),
    body: z.string().trim().min(5).max(1500),
  })
  .strict();

export type CreateReviewInput = z.infer<typeof createReviewSchema>;

export const toggleWishlistSchema = z
  .object({
    productId: z.string().uuid(),
  })
  .strict();

export type ToggleWishlistInput = z.infer<typeof toggleWishlistSchema>;

/** Shared query-param schema for public review reads (`GET /api/reviews?productId=...`). */
export const productIdQuerySchema = z.string().uuid();
