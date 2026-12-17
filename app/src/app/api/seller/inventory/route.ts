import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import {
  inventory,
  productVariants,
  products,
  profiles,
  sellers,
  stockMovements,
  vendorStaffMembers,
} from "@/db/schema";
import { consumeRateLimit, assertSameOriginJson } from "@/lib/rate-limit";
import { sellerInventoryUpdateSchema } from "@/lib/seller-inventory-schema";

export const dynamic = "force-dynamic";

/**
 * POST /api/seller/inventory
 * Update seller inventory on-hand quantity with stock movements audit trail.
 * - Requires authentication as seller, vendor_staff, or admin
 * - Rate-limited via consumeRateLimit
 * - Verifies variant belongs to caller's seller (or assigned seller for vendor_staff)
 * - Checks onHand >= reserved before update (returns 409 if not)
 * - Records stock movement in stock_movements table
 */
export async function POST(request: Request) {
  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return NextResponse.json({ title: originErr, status: 400 }, { status: 400 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ title: "Unauthorized", status: 401 }, { status: 401 });
  }

  const userId = session.user.id;
  const userRole = session.user.role;

  if (!userId) {
    return NextResponse.json({ title: "Unauthorized", status: 401 }, { status: 401 });
  }

  // Check auth and role BEFORE rate limiting
  if (userRole !== "seller" && userRole !== "vendor_staff" && userRole !== "admin") {
    return NextResponse.json({ title: "Forbidden", status: 403 }, { status: 403 });
  }

  // Rate limit: 20 updates per minute per seller/staff
  const rl = await consumeRateLimit(`seller:inventory:update:${userId}`, 20, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { title: "Too many inventory updates. Please wait a moment.", status: 429 },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ title: "Malformed JSON body", status: 400 }, { status: 400 });
  }

  const parsed = sellerInventoryUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        title: "Invalid inventory fields",
        status: 400,
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { variantId, onHand, lowStockThreshold, reason } = parsed.data;

  try {
    const result = await asUser({ userId, role: userRole }, async (tx) => {
      // Verify live profile.role inside the DB transaction
      const [profile] = await tx
        .select({ role: profiles.role })
        .from(profiles)
        .where(eq(profiles.id, userId))
        .limit(1);

      if (!profile) {
        return { kind: "unauthorized" };
      }

      // Determine seller_id based on role
      let sellerId: string | null = null;

      if (profile.role === "seller") {
        // Seller can only update their own approved seller
        const [ownSeller] = await tx
          .select({ id: sellers.id, status: sellers.status })
          .from(sellers)
          .where(eq(sellers.ownerId, userId))
          .limit(1);

        if (!ownSeller || !ownSeller.status || ownSeller.status !== "approved") {
          return { kind: "unauthorized" };
        }
        sellerId = ownSeller.id;
      } else if (profile.role === "vendor_staff") {
        // Vendor staff can update inventory for ALL their assigned approved sellers
        const [variant] = await tx
          .select({
            id: productVariants.id,
            productId: productVariants.productId,
          })
          .from(productVariants)
          .innerJoin(products, eq(products.id, productVariants.productId))
          .where(eq(productVariants.id, variantId))
          .limit(1);

        if (!variant) {
          return { kind: "not_found" };
        }

        const assignments = await tx
          .select({ sellerId: vendorStaffMembers.sellerId, status: sellers.status })
          .from(vendorStaffMembers)
          .innerJoin(sellers, eq(sellers.id, vendorStaffMembers.sellerId))
          .where(
            and(
              eq(vendorStaffMembers.userId, userId),
              eq(vendorStaffMembers.status, "active"),
              eq(sellers.status, "approved")
            )
          );

        if (assignments.length === 0) {
          return { kind: "unauthorized" };
        }

        const [product] = await tx
          .select({ id: products.id, sellerId: products.sellerId })
          .from(products)
          .where(eq(products.id, variant.productId))
          .limit(1);

        if (!product) {
          return { kind: "not_found" };
        }

        const isAssignedToVariantSeller = assignments.some(
          (a) => a.sellerId === product.sellerId
        );

        if (!isAssignedToVariantSeller) {
          return { kind: "unauthorized" };
        }

        sellerId = product.sellerId;
      } else if (profile.role === "admin") {
        // Admin can update any approved seller's inventory (do NOT pick arbitrary .limit(1))
        // Return success flag to handle in calling code
        sellerId = null; // Will be determined from variant
      } else {
        return { kind: "unauthorized" };
      }

      if (!sellerId && profile.role !== "admin") {
        return { kind: "unauthorized" };
      }

      // Verify variant exists; lock productVariants row for seller/admin (not vendor_staff,
      // because RLS only grants UPDATE on inventory to vendor_staff, not product_variants)
      const variantQuery = tx
        .select({
          id: productVariants.id,
          productId: productVariants.productId,
          sellerId: products.sellerId,
          sellerStatus: sellers.status,
        })
        .from(productVariants)
        .innerJoin(products, eq(products.id, productVariants.productId))
        .innerJoin(sellers, eq(sellers.id, products.sellerId))
        .where(eq(productVariants.id, variantId));

      const [variant] =
        profile.role === "vendor_staff"
          ? await variantQuery.limit(1)
          : await variantQuery.for("update").limit(1);

      if (!variant) {
        return { kind: "not_found" };
      }

      if (variant.sellerStatus !== "approved") {
        return { kind: "unauthorized" };
      }

      if (profile.role === "seller" && variant.sellerId !== sellerId) {
        return { kind: "unauthorized" };
      }

      // Use the variant's seller_id for the actual seller
      const actualSellerId = variant.sellerId!;

      // Get current inventory state to check reserved and lock the inventory row
      const [currentInventory] = await tx
        .select({
          onHand: inventory.onHand,
          reserved: inventory.reserved,
          lowStockThreshold: inventory.lowStockThreshold,
        })
        .from(inventory)
        .where(eq(inventory.variantId, variantId))
        .for("update")
        .limit(1);

      if (!currentInventory) {
        if (profile.role === "vendor_staff") {
          return { kind: "unauthorized" };
        }
        // Create inventory if it doesn't exist
        await tx.insert(inventory).values({
          variantId,
          onHand: onHand,
          reserved: 0,
          lowStockThreshold: lowStockThreshold ?? 3,
        });

        // Get updated inventory
        const [updatedInventory] = await tx
          .select({
            onHand: inventory.onHand,
            reserved: inventory.reserved,
            lowStockThreshold: inventory.lowStockThreshold,
          })
          .from(inventory)
          .where(eq(inventory.variantId, variantId))
          .limit(1);

        if (!updatedInventory) {
          return { kind: "internal_error" };
        }

        // Record initial stock movement
        const movement = await tx
          .insert(stockMovements)
          .values({
            variantId,
            sellerId: actualSellerId,
            actorId: userId,
            previousOnHand: 0,
            newOnHand: onHand,
            delta: onHand,
            reason: reason || "Initial inventory setup",
          })
          .returning({
            id: stockMovements.id,
            variantId: stockMovements.variantId,
            sellerId: stockMovements.sellerId,
            actorId: stockMovements.actorId,
            previousOnHand: stockMovements.previousOnHand,
            newOnHand: stockMovements.newOnHand,
            delta: stockMovements.delta,
            reason: stockMovements.reason,
            createdAt: stockMovements.createdAt,
          })
          .then((rows) => rows[0]);

        if (!movement) {
          throw new Error("Failed to insert stock movement");
        }

        return {
          kind: "success",
          inventory: updatedInventory,
          movement,
        };
      }

      // Check onHand >= reserved before allowing update
      if (onHand < (currentInventory.reserved ?? 0)) {
        return { kind: "conflict", message: "Cannot set on-hand below reserved quantity" };
      }

      const previousOnHand = currentInventory.onHand ?? 0;
      const newOnHand = onHand;
      const delta = newOnHand - previousOnHand;

      // Update inventory
      const updateSet: Record<string, unknown> = {
        onHand: newOnHand,
        updatedAt: new Date(),
      };

      if (lowStockThreshold !== undefined) {
        updateSet.lowStockThreshold = lowStockThreshold;
      }

      await tx
        .update(inventory)
        .set(updateSet)
        .where(eq(inventory.variantId, variantId));

      // Record stock movement
      const movement = await tx
        .insert(stockMovements)
        .values({
          variantId,
          sellerId: actualSellerId,
          actorId: userId,
          previousOnHand,
          newOnHand,
          delta,
          reason: reason || "Manual inventory update",
        })
        .returning({
          id: stockMovements.id,
          variantId: stockMovements.variantId,
          sellerId: stockMovements.sellerId,
          actorId: stockMovements.actorId,
          previousOnHand: stockMovements.previousOnHand,
          newOnHand: stockMovements.newOnHand,
          delta: stockMovements.delta,
          reason: stockMovements.reason,
          createdAt: stockMovements.createdAt,
        })
        .then((rows) => rows[0]);

      if (!movement) {
        throw new Error("Failed to insert stock movement");
      }

      // Get updated inventory with all fields
      const [updatedInventory] = await tx
        .select({
          onHand: inventory.onHand,
          reserved: inventory.reserved,
          lowStockThreshold: inventory.lowStockThreshold,
        })
        .from(inventory)
        .where(eq(inventory.variantId, variantId))
        .limit(1);

      return {
        kind: "success",
        inventory: updatedInventory,
        movement,
      };
    });

    if (result.kind === "unauthorized") {
      return NextResponse.json(
        { title: "Unauthorized: Seller workshop must be approved or active", status: 403 },
        { status: 403 }
      );
    }

    if (result.kind === "not_found") {
      return NextResponse.json(
        { title: "Variant not found or not owned by your seller", status: 404 },
        { status: 404 }
      );
    }

    if (result.kind === "no_seller") {
      return NextResponse.json(
        { title: "No approved seller workshops found", status: 404 },
        { status: 404 }
      );
    }

    if (result.kind === "conflict") {
      return NextResponse.json(
        { title: result.message, status: 409 },
        { status: 409 }
      );
    }

    if (result.kind === "internal_error") {
      return NextResponse.json(
        { title: "Could not update inventory", status: 500 },
        { status: 500 }
      );
    }

    if (result.kind === "success") {
      revalidatePath("/en/seller", "page");
      revalidatePath("/bn/seller", "page");

      return NextResponse.json(
        {
          success: true,
          inventory: result.inventory,
          movement: result.movement,
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      { title: "Unknown error occurred", status: 500 },
      { status: 500 }
    );
  } catch (err: unknown) {
    const pgCode = (err as { code?: string } | null)?.code ?? (err instanceof Error ? (err.cause as { code?: string } | null)?.code : undefined);
    if (pgCode === "23514") {
      return NextResponse.json(
        { title: "Cannot set on-hand below reserved quantity", status: 409 },
        { status: 409 }
      );
    }
    if (pgCode === "23505") {
      return NextResponse.json(
        { title: "Variant already has inventory", status: 409 },
        { status: 409 }
      );
    }
    if (pgCode === "23503") {
      return NextResponse.json(
        { title: "Invalid variant or seller reference", status: 400 },
        { status: 400 }
      );
    }
    if (pgCode === "42501") {
      return NextResponse.json(
        { title: "Forbidden: insufficient permissions", status: 403 },
        { status: 403 }
      );
    }
    console.error("[api/seller/inventory] POST error:", err);
    return NextResponse.json(
      { title: "Could not update inventory", status: 500 },
      { status: 500 }
    );
  }
}
