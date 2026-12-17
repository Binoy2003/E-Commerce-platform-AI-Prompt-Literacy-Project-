import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { adminAuditLogs, profiles, products, sellers } from "@/db/schema";
import { assertSameOriginJson, consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const moderateSchema = z.object({
  productId: z.string().uuid(),
  status: z.enum(["draft", "active", "archived"]),
});

type ModerateProductTxResult =
  | {
      kind: "updated";
      product: {
        id: string;
        slug: string;
        status: string;
      };
    }
  | { kind: "unapproved_seller" }
  | { kind: "forbidden" }
  | { kind: "not_found" };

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
  if (role !== "manager" && role !== "admin") {
    return NextResponse.json(
      { title: "Forbidden: manager or admin role required", status: 403 },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ title: "Malformed JSON body", status: 400 }, { status: 400 });
  }

  const parsed = moderateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        title: "Invalid moderation payload",
        status: 400,
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  // Add rate limiting
  const rl = await consumeRateLimit(`rbac:moderate-product:update:${session.user.id}`, 20, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { title: "Too many moderation actions. Please wait a moment.", status: 429 },
      { status: 429 }
    );
  }

  try {
    const result = await asUser<ModerateProductTxResult>(
      { userId: session.user.id, role },
      async (tx) => {
        // Verify live profile.role inside transaction so demoted JWTs cannot mutate
        const [profile] = await tx
          .select({ role: profiles.role })
          .from(profiles)
          .where(eq(profiles.id, session.user.id))
          .limit(1);

        if (!profile || (profile.role !== "manager" && profile.role !== "admin")) {
          return { kind: "forbidden" };
        }

        // Get current product to check previous status
        const [currentProduct] = await tx
          .select({
            id: products.id,
            sellerId: products.sellerId,
            status: products.status,
          })
          .from(products)
          .where(eq(products.id, parsed.data.productId))
          .limit(1);

        if (!currentProduct) {
          return { kind: "not_found" };
        }

        // Verify parent seller status === 'approved' before allowing status = 'active'
        if (parsed.data.status === "active") {
          const [seller] = await tx
            .select({ status: sellers.status })
            .from(sellers)
            .where(eq(sellers.id, currentProduct.sellerId))
            .limit(1);

          if (!seller || seller.status !== "approved") {
            return { kind: "unapproved_seller" };
          }
        }

        const previousStatus = currentProduct.status;

        const [product] = await tx
          .update(products)
          .set({ status: parsed.data.status })
          .where(eq(products.id, parsed.data.productId))
          .returning({
            id: products.id,
            slug: products.slug,
            status: products.status,
          });

        if (!product) {
          return { kind: "not_found" };
        }

        await tx.insert(adminAuditLogs).values({
          actorId: session.user.id,
          action: `product.status.${parsed.data.status}`,
          targetType: "product",
          targetId: product.id,
          diff: { previousStatus, status: parsed.data.status },
        });

        return { kind: "updated", product };
      }
    );

    switch (result.kind) {
      case "unapproved_seller":
        return NextResponse.json(
          {
            title: "Cannot activate product: seller workshop is not approved",
            status: 409,
          },
          { status: 409 }
        );
      case "forbidden":
        return NextResponse.json(
          { title: "Forbidden: manager or admin role required", status: 403 },
          { status: 403 }
        );
      case "not_found":
        return NextResponse.json(
          { title: "Product not found or not moderatable", status: 404 },
          { status: 404 }
        );
      case "updated":
        return NextResponse.json({ product: result.product });
    }
  } catch (err: unknown) {
    const code = (err as { code?: string } | null)?.code;
    if (code === "42501") {
      return NextResponse.json(
        { title: "Forbidden: manager catalog moderation required", status: 403 },
        { status: 403 }
      );
    }
    console.error("[api/rbac/moderate-product] POST error:", err);
    return NextResponse.json(
      { title: "Could not moderate product", status: 500 },
      { status: 500 }
    );
  }
}
