import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { sellerPayoutDetails, sellers } from "@/db/schema";
import { sellApplySchema } from "@/lib/sell-apply-schema";
import { assertSameOriginJson, consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Seller applications contain private payout details — never cache (SEC-06). */
const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;
const SELL_APPLY_RATE_LIMIT = 5;
const SELL_APPLY_RATE_WINDOW_SECONDS = 3600;

type ApplyResult =
  | {
      kind: "created";
      application: {
        id: string;
        name: string;
        nameBn: string;
        slug: string;
        status: "pending";
        payoutMethod: string;
      };
    }
  | { kind: "already_applied" };

function jsonResponse(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE_HEADERS });
}

function pgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== "object") return undefined;
  const candidate = err as {
    code?: unknown;
    cause?: { code?: unknown } | null;
  };
  if (typeof candidate.code === "string") return candidate.code;
  if (candidate.cause && typeof candidate.cause.code === "string") {
    return candidate.cause.code;
  }
  return undefined;
}

/**
 * POST /api/sell/apply
 * Creates a buyer's pending workshop application (`sellers.status = 'pending'`)
 * plus private payout coordinates. Admin approval happens later; pending sellers
 * cannot publish public products under PostgreSQL RLS.
 */
export async function POST(request: Request) {
  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return jsonResponse({ error: "invalid_origin", title: originErr }, 400);
  }

  const session = await auth();
  if (!session?.user?.id) {
    return jsonResponse(
      { error: "unauthorized", title: "Sign in before applying to sell." },
      401
    );
  }

  const userId = session.user.id;

  const rateLimit = await consumeRateLimit(
    `sell:apply:user:${userId}`,
    SELL_APPLY_RATE_LIMIT,
    SELL_APPLY_RATE_WINDOW_SECONDS
  );
  if (!rateLimit.allowed) {
    return jsonResponse(
      {
        error: "rate_limited",
        title: "Too many applications. Please wait a moment before trying again.",
      },
      429
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "invalid_json", title: "Malformed JSON body" }, 400);
  }

  const parsed = sellApplySchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      {
        error: "invalid_request",
        title: "Invalid onboarding fields",
        fields: parsed.error.flatten().fieldErrors,
      },
      400
    );
  }

  const data = parsed.data;

  try {
    const result = await asUser(
      { userId, role: session.user.role },
      async (tx): Promise<ApplyResult> => {
        const [existing] = await tx
          .select({ id: sellers.id })
          .from(sellers)
          .where(eq(sellers.ownerId, userId))
          .limit(1);

        if (existing) {
          return { kind: "already_applied" };
        }

        const [seller] = await tx
          .insert(sellers)
          .values({
            ownerId: userId,
            name: data.storeNameEn,
            nameBn: data.storeNameBn,
            slug: data.slug,
            regionEn: data.regionEn,
            regionBn: data.regionBn,
            logoUrl: data.logoUrl,
            bioEn: data.bioEn,
            bioBn: data.bioBn,
            status: "pending",
          })
          .returning({
            id: sellers.id,
            name: sellers.name,
            nameBn: sellers.nameBn,
            slug: sellers.slug,
            status: sellers.status,
          });

        if (!seller) {
          throw new Error("Seller application insert returned no row");
        }

        await tx.insert(sellerPayoutDetails).values({
          sellerId: seller.id,
          method: data.payoutMethod,
          accountName: data.payoutAccountName,
          accountNumber: data.payoutAccountNumber,
        });

        return {
          kind: "created",
          application: {
            id: seller.id,
            name: seller.name,
            nameBn: seller.nameBn,
            slug: seller.slug,
            status: "pending",
            payoutMethod: data.payoutMethod,
          },
        };
      }
    );

    if (result.kind === "already_applied") {
      return jsonResponse(
        {
          error: "already_applied",
          title: "You already have a workshop application on file.",
        },
        409
      );
    }

    return jsonResponse({ application: result.application }, 201);
  } catch (err: unknown) {
    const code = pgErrorCode(err);
    if (code === "23505") {
      return jsonResponse(
        {
          error: "slug_taken",
          title: "That store slug is already taken. Try a different one.",
        },
        409
      );
    }
    if (code === "42501") {
      return jsonResponse(
        { error: "forbidden", title: "Not allowed to submit this application." },
        403
      );
    }
    if (code === "23503") {
      return jsonResponse(
        { error: "invalid_reference", title: "Account profile was not found." },
        400
      );
    }
    console.error("[api/sell/apply] POST error:", err);
    return jsonResponse(
      { error: "apply_unavailable", title: "Could not submit your application." },
      500
    );
  }
}
