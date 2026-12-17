import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { and, asc, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import {
  categories,
  inventory,
  productImages,
  products,
  productVariants,
  profiles,
  sellers,
} from "@/db/schema";
import {
  authorizeSellerOrAdmin,
  bdtToPaisa,
  createSellerProductSchema,
  slugifyProductTitle,
} from "@/lib/seller-product-schema";
import { assertSameOriginJson, consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

type CreateProductTxResult =
  | {
      kind: "created";
      product: {
        id: string;
        slug: string;
        variantId: string;
        sku: string;
        sellerId: string;
        stockQty: number;
      };
    }
  | { kind: "no_seller" }
  | { kind: "unknown_category" };

export async function POST(request: Request) {
  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return NextResponse.json({ title: originErr, status: 400 }, { status: 400 });
  }

  const session = await auth();
  const authz = authorizeSellerOrAdmin(session);
  if (!authz.ok) {
    return NextResponse.json(
      { title: authz.title, status: authz.status },
      { status: authz.status }
    );
  }

  const rl = await consumeRateLimit(`seller:products:create:${authz.userId}`, 15, 300);
  if (!rl.allowed) {
    return NextResponse.json(
      { title: "Too many product creations. Please wait a moment.", status: 429 },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ title: "Malformed JSON body", status: 400 }, { status: 400 });
  }

  const parsed = createSellerProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        title: "Invalid product fields",
        status: 400,
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const pricePaisa = bdtToPaisa(data.priceBdt);
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  const slug = `${slugifyProductTitle(data.titleEn)}-${suffix}`;
  const sku = `HAAT-MAN-${suffix.toUpperCase()}`;

  try {
    const result = await asUser(
      { userId: authz.userId, role: authz.role },
      async (tx): Promise<CreateProductTxResult> => {
        // Verify live profile.role inside the DB transaction so demoted JWTs cannot mutate
        const [profile] = await tx
          .select({ role: profiles.role })
          .from(profiles)
          .where(eq(profiles.id, authz.userId))
          .limit(1);

        if (profile?.role !== authz.role) {
          return { kind: "no_seller" };
        }

        let sellerId: string | undefined;

        if (profile.role === "seller") {
          const [ownSeller] = await tx
            .select({ id: sellers.id })
            .from(sellers)
            .where(
              and(
                eq(sellers.ownerId, authz.userId),
                eq(sellers.status, "approved")
              )
            )
            .limit(1);
          sellerId = ownSeller?.id;
        } else if (profile.role === "admin") {
          // Admins publish on behalf of a verified workshop; default to the earliest approved seller.
          const [verifiedSeller] = await tx
            .select({ id: sellers.id })
            .from(sellers)
            .where(eq(sellers.status, "approved"))
            .orderBy(asc(sellers.createdAt))
            .limit(1);
          sellerId = verifiedSeller?.id;
        }

        if (!sellerId) {
          return { kind: "no_seller" };
        }

        const [category] = await tx
          .select({ id: categories.id })
          .from(categories)
          .where(eq(categories.slug, data.categorySlug))
          .limit(1);

        if (!category) {
          return { kind: "unknown_category" };
        }

        const [product] = await tx
          .insert(products)
          .values({
            sellerId,
            categoryId: category.id,
            slug,
            titleEn: data.titleEn,
            titleBn: data.titleBn,
            descriptionEn: data.descriptionEn,
            descriptionBn: data.descriptionBn,
            craftOriginEn: data.craftOriginEn,
            craftOriginBn: data.craftOriginBn,
            basePricePaisa: pricePaisa,
            status: "active",
          })
          .returning({ id: products.id, slug: products.slug });

        if (!product) {
          throw new Error("Product insert returned no row");
        }

        const [variant] = await tx
          .insert(productVariants)
          .values({
            productId: product.id,
            sku,
            labelEn: data.variantLabelEn,
            labelBn: data.variantLabelBn,
            options: {},
            pricePaisa,
          })
          .returning({ id: productVariants.id });

        if (!variant) {
          throw new Error("Variant insert returned no row");
        }

        await tx.insert(inventory).values({
          variantId: variant.id,
          onHand: data.stockQty,
          reserved: 0,
        });

        await tx.insert(productImages).values([
          {
            productId: product.id,
            url: data.heroImage,
            kind: "hero",
            altEn: `${data.titleEn} — ${data.craftOriginEn}`,
            altBn: `${data.titleBn} — ${data.craftOriginBn}`,
            position: 0,
          },
          {
            productId: product.id,
            url: data.macroImage,
            kind: "macro",
            altEn: `Macro detail of ${data.titleEn} from ${data.craftOriginEn}`,
            altBn: `${data.titleBn} — ${data.craftOriginBn}-এর সূক্ষ্ম কারুকাজের কাছের ছবি`,
            position: 1,
          },
        ]);

        return {
          kind: "created",
          product: {
            id: product.id,
            slug: product.slug,
            variantId: variant.id,
            sku,
            sellerId,
            stockQty: data.stockQty,
          },
        };
      }
    );

    if (result.kind === "no_seller") {
      return NextResponse.json(
        {
          title:
            "An approved seller workshop profile is required before publishing products.",
          status: 403,
        },
        { status: 403 }
      );
    }

    if (result.kind === "unknown_category") {
      return NextResponse.json(
        { title: "Selected category was not found", status: 400 },
        { status: 400 }
      );
    }

    revalidatePath("/[locale]", "layout");

    return NextResponse.json({ product: result.product }, { status: 201 });
  } catch (err: unknown) {
    const code = (err as { code?: string } | null)?.code;
    if (code === "23505") {
      return NextResponse.json(
        { title: "A product with this slug or SKU already exists; please retry", status: 409 },
        { status: 409 }
      );
    }
    if (code === "42501") {
      return NextResponse.json(
        { title: "Forbidden: seller workshop is not approved for publishing", status: 403 },
        { status: 403 }
      );
    }
    if (code === "23503") {
      return NextResponse.json(
        { title: "Invalid category or seller reference", status: 400 },
        { status: 400 }
      );
    }
    console.error("[api/seller/products] POST error:", err);
    return NextResponse.json({ title: "Could not create product", status: 500 }, { status: 500 });
  }
}
