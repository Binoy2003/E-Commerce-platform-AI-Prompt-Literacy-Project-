import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { adminAuditLogs, products } from "@/db/schema";
import { assertSameOriginJson } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const moderateSchema = z.object({
  productId: z.string().uuid(),
  status: z.enum(["draft", "active", "archived"]),
});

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

  try {
    const updated = await asUser(
      { userId: session.user.id, role },
      async (tx) => {
        const [product] = await tx
          .update(products)
          .set({ status: parsed.data.status })
          .where(eq(products.id, parsed.data.productId))
          .returning({
            id: products.id,
            slug: products.slug,
            status: products.status,
          });

        if (!product) return null;

        await tx.insert(adminAuditLogs).values({
          actorId: session.user.id,
          action: `product.status.${parsed.data.status}`,
          targetType: "product",
          targetId: product.id,
          diff: { status: parsed.data.status },
        });

        return product;
      }
    );

    if (!updated) {
      return NextResponse.json(
        { title: "Product not found or not moderatable", status: 404 },
        { status: 404 }
      );
    }

    return NextResponse.json({ product: updated });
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
