import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { inventory, profiles, productVariants, products, sellers, vendorStaffMembers } from "@/db/schema";
import { assertSameOriginJson, consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const staffStockSchema = z.object({
  variantId: z.string().uuid(),
  onHand: z.number().int().min(0).max(1_000_000),
});

type StaffStockTxResult =
  | {
      kind: "updated";
      inventory: {
        variantId: string;
        onHand: number;
        reserved: number;
        lowStockThreshold: number;
        updatedAt: Date;
      };
    }
  | { kind: "forbidden"; reason: string }
  | { kind: "not_found" }
  | { kind: "below_reserved"; desiredOnHand: number; reserved: number };

export async function POST(request: Request) {
  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return NextResponse.json({ title: originErr, status: 400 }, { status: 400 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ title: "Unauthorized", status: 401 }, { status: 401 });
  }

  const role = session.user.role;
  if (role !== "vendor_staff" && role !== "admin") {
    return NextResponse.json(
      { title: "Forbidden: vendor_staff or admin role required", status: 403 },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ title: "Malformed JSON body", status: 400 }, { status: 400 });
  }

  const parsed = staffStockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        title: "Invalid stock payload",
        status: 400,
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  // Add rate limiting
  const rl = await consumeRateLimit(`rbac:staff-stock:update:${session.user.id}`, 30, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { title: "Too many stock updates. Please wait a moment.", status: 429 },
      { status: 429 }
    );
  }

  try {
    const result = await asUser<StaffStockTxResult>(
      { userId: session.user.id, role },
      async (tx) => {
        // Verify live profile.role inside transaction so demoted JWTs cannot mutate
        const [profile] = await tx
          .select({ role: profiles.role })
          .from(profiles)
          .where(eq(profiles.id, session.user.id))
          .limit(1);

        if (!profile || (profile.role !== "vendor_staff" && profile.role !== "admin")) {
          return { kind: "forbidden", reason: "Forbidden: role mismatch" };
        }

        // Check that the variant belongs to an approved seller the user is assigned to
        const variantCheck = await tx
          .select({
            productId: productVariants.productId,
            sellerId: products.sellerId,
            sellerStatus: sellers.status,
          })
          .from(productVariants)
          .innerJoin(products, eq(products.id, productVariants.productId))
          .innerJoin(sellers, eq(sellers.id, products.sellerId))
          .where(eq(productVariants.id, parsed.data.variantId))
          .limit(1);

        if (!variantCheck[0]) {
          return { kind: "not_found" };
        }

        if (variantCheck[0].sellerStatus !== "approved") {
          return {
            kind: "forbidden",
            reason: "Forbidden: variant outside assigned seller scope",
          };
        }

        // Verify vendor_staff is assigned to this seller
        if (profile.role === "vendor_staff") {
          const [assignment] = await tx
            .select({ id: vendorStaffMembers.id })
            .from(vendorStaffMembers)
            .where(
              and(
                eq(vendorStaffMembers.userId, session.user.id),
                eq(vendorStaffMembers.sellerId, variantCheck[0].sellerId),
                eq(vendorStaffMembers.status, "active")
              )
            )
            .limit(1);

          if (!assignment) {
            return {
              kind: "forbidden",
              reason: "Forbidden: vendor_staff not assigned to this seller",
            };
          }
        }

        // Get current inventory to check onHand >= reserved
        const [currentInventory] = await tx
          .select({ onHand: inventory.onHand, reserved: inventory.reserved })
          .from(inventory)
          .where(eq(inventory.variantId, parsed.data.variantId))
          .limit(1);

        if (!currentInventory) {
          return { kind: "not_found" };
        }

        const desiredOnHand = parsed.data.onHand;
        if (desiredOnHand < currentInventory.reserved) {
          return {
            kind: "below_reserved",
            desiredOnHand,
            reserved: currentInventory.reserved,
          };
        }

        const row = await tx
          .update(inventory)
          .set({ onHand: desiredOnHand, updatedAt: new Date() })
          .where(eq(inventory.variantId, parsed.data.variantId))
          .returning({
            variantId: inventory.variantId,
            onHand: inventory.onHand,
            reserved: inventory.reserved,
            lowStockThreshold: inventory.lowStockThreshold,
            updatedAt: inventory.updatedAt,
          });

        if (!row[0]) {
          return {
            kind: "forbidden",
            reason: "Forbidden: variant is outside your assigned seller inventory",
          };
        }

        return { kind: "updated", inventory: row[0] };
      }
    );

    switch (result.kind) {
      case "forbidden":
        return NextResponse.json({ title: result.reason, status: 403 }, { status: 403 });
      case "not_found":
        return NextResponse.json({ title: "Variant not found", status: 404 }, { status: 404 });
      case "below_reserved":
        return NextResponse.json(
          {
            title: `Cannot set onHand (${result.desiredOnHand}) below reserved (${result.reserved})`,
            status: 409,
          },
          { status: 409 }
        );
      case "updated":
        return NextResponse.json({ inventory: result.inventory });
    }
  } catch (err: unknown) {
    const code = (err as { code?: string } | null)?.code;
    if (code === "42501") {
      return NextResponse.json(
        { title: "Forbidden: assigned seller scope required", status: 403 },
        { status: 403 }
      );
    }
    console.error("[api/rbac/staff-stock] POST error:", err);
    return NextResponse.json(
      { title: "Could not update inventory", status: 500 },
      { status: 500 }
    );
  }
}
