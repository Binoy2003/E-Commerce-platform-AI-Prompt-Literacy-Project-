import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { adCampaigns, profiles, sellers } from "@/db/schema";
import {
  isAllowedSellerCampaignStatusTransition,
  updateAdCampaignStatusSchema,
} from "@/lib/ad-market-schema";
import { assertSameOriginJson, consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

const campaignIdSchema = z.string().uuid();

const campaignFields = {
  id: adCampaigns.id,
  sellerId: adCampaigns.sellerId,
  productId: adCampaigns.productId,
  title: adCampaigns.title,
  placement: adCampaigns.placement,
  bidCpcPaisa: adCampaigns.bidCpcPaisa,
  dailyBudgetPaisa: adCampaigns.dailyBudgetPaisa,
  totalBudgetPaisa: adCampaigns.totalBudgetPaisa,
  spentPaisa: adCampaigns.spentPaisa,
  impressions: adCampaigns.impressions,
  clicks: adCampaigns.clicks,
  conversions: adCampaigns.conversions,
  status: adCampaigns.status,
  rejectionReason: adCampaigns.rejectionReason,
  startsAt: adCampaigns.startsAt,
  endsAt: adCampaigns.endsAt,
  createdAt: adCampaigns.createdAt,
  updatedAt: adCampaigns.updatedAt,
};

type CampaignRow = {
  id: string;
  sellerId: string;
  productId: string;
  title: string;
  placement: string;
  bidCpcPaisa: number;
  dailyBudgetPaisa: number;
  totalBudgetPaisa: number;
  spentPaisa: number;
  impressions: number;
  clicks: number;
  conversions: number;
  status: string;
  rejectionReason: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

type UpdateCampaignResult =
  | { kind: "updated"; campaign: CampaignRow }
  | { kind: "forbidden" }
  | { kind: "not_found" }
  | { kind: "conflict"; from: string; to: string };

/**
 * PATCH /api/ads/campaigns/[id]
 * Seller/admin/manager toggles an owned campaign between active and paused.
 * Sellers may only touch campaigns for their own approved workshop; approval
 * and rejection remain moderation-only actions in /api/ads/moderate.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return NextResponse.json(
      { title: originErr, status: 400 },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const session = await auth();
  const userId = session?.user?.id;
  const sessionRole = session?.user?.role;

  if (!userId || !sessionRole) {
    return NextResponse.json(
      { title: "Unauthorized", status: 401 },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  if (
    sessionRole !== "seller" &&
    sessionRole !== "manager" &&
    sessionRole !== "admin"
  ) {
    return NextResponse.json(
      { title: "Forbidden: seller, manager, or admin role required", status: 403 },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const rl = await consumeRateLimit(`ads:campaigns:update:${userId}`, 30, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { title: "Too many campaign updates. Please wait a moment.", status: 429 },
      { status: 429, headers: NO_STORE_HEADERS }
    );
  }

  const { id } = await context.params;
  const parsedId = campaignIdSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json(
      { title: "Invalid campaign id", status: 400 },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
  const campaignId = parsedId.data;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { title: "Malformed JSON body", status: 400 },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = updateAdCampaignStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        title: "Invalid campaign status",
        status: 400,
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const result = await asUser<UpdateCampaignResult>(
      { userId, role: sessionRole },
      async (tx) => {
        // Verify live profile.role inside the transaction so stale or demoted
        // JWTs cannot mutate campaigns.
        const [profile] = await tx
          .select({ role: profiles.role })
          .from(profiles)
          .where(eq(profiles.id, userId))
          .limit(1);

        if (
          !profile ||
          (profile.role !== "seller" &&
            profile.role !== "manager" &&
            profile.role !== "admin")
        ) {
          return { kind: "forbidden" };
        }

        let ownedSellerId: string | null = null;
        if (profile.role === "seller") {
          const [ownSeller] = await tx
            .select({ id: sellers.id })
            .from(sellers)
            .where(
              and(
                eq(sellers.ownerId, userId),
                eq(sellers.status, "approved")
              )
            )
            .limit(1);

          if (!ownSeller) {
            return { kind: "not_found" };
          }
          ownedSellerId = ownSeller.id;
        }

        const [current] = await tx
          .select({
            id: adCampaigns.id,
            sellerId: adCampaigns.sellerId,
            status: adCampaigns.status,
          })
          .from(adCampaigns)
          .where(eq(adCampaigns.id, campaignId))
          .for("update")
          .limit(1);

        if (!current) {
          return { kind: "not_found" };
        }

        if (
          profile.role === "seller" &&
          (ownedSellerId === null || current.sellerId !== ownedSellerId)
        ) {
          return { kind: "not_found" };
        }

        if (
          !isAllowedSellerCampaignStatusTransition(
            current.status,
            parsed.data.status
          )
        ) {
          return {
            kind: "conflict",
            from: current.status,
            to: parsed.data.status,
          };
        }

        const [campaign] = await tx
          .update(adCampaigns)
          .set({
            status: parsed.data.status,
            updatedAt: new Date(),
          })
          .where(eq(adCampaigns.id, current.id))
          .returning(campaignFields);

        if (!campaign) {
          return { kind: "not_found" };
        }

        return { kind: "updated", campaign };
      }
    );

    switch (result.kind) {
      case "forbidden":
        return NextResponse.json(
          { title: "Forbidden: seller, manager, or admin role required", status: 403 },
          { status: 403, headers: NO_STORE_HEADERS }
        );
      case "not_found":
        return NextResponse.json(
          { title: "Ad campaign not found", status: 404 },
          { status: 404, headers: NO_STORE_HEADERS }
        );
      case "conflict":
        return NextResponse.json(
          {
            title: `Cannot change campaign status from '${result.from}' to '${result.to}'`,
            status: 409,
          },
          { status: 409, headers: NO_STORE_HEADERS }
        );
      case "updated":
        return NextResponse.json(
          { campaign: result.campaign },
          { status: 200, headers: NO_STORE_HEADERS }
        );
    }
  } catch (err: unknown) {
    const errWithCode = err as
      | { code?: unknown; cause?: { code?: unknown } }
      | null;
    const rawCode = errWithCode?.code ?? errWithCode?.cause?.code;
    const pgCode = typeof rawCode === "string" ? rawCode : undefined;

    if (pgCode === "42501") {
      return NextResponse.json(
        { title: "Forbidden: campaign update denied", status: 403 },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }
    if (pgCode === "22P02") {
      return NextResponse.json(
        { title: "Invalid campaign identifier", status: 400 },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    console.error("[api/ads/campaigns/[id]] PATCH error:", pgCode ?? "unknown");
    return NextResponse.json(
      { title: "Could not update ad campaign", status: 500 },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
