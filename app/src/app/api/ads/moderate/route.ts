import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { adCampaigns, adminAuditLogs, profiles, sellers } from "@/db/schema";
import {
  moderateAdCampaignSchema,
  type AdCampaignStatus,
  type AdModerationAction,
} from "@/lib/ad-market-schema";
import { assertSameOriginJson, consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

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

type ModerateCampaignResult =
  | { kind: "updated"; campaign: CampaignRow }
  | { kind: "forbidden" }
  | { kind: "not_found" }
  | { kind: "invalid_transition"; from: string; action: AdModerationAction }
  | { kind: "unapproved_seller" };

const TARGET_STATUS: Record<AdModerationAction, AdCampaignStatus> = {
  approve: "active",
  reject: "rejected",
  pause: "paused",
  resume: "active",
};

const ALLOWED_FROM: Record<AdModerationAction, readonly string[]> = {
  approve: ["pending", "draft"],
  reject: ["pending", "draft", "active", "paused"],
  pause: ["active"],
  resume: ["paused"],
};

/**
 * POST /api/ads/moderate
 * Manager/admin moderation only: approve -> active, reject with reason,
 * pause active, or resume paused. Writes an audit log entry.
 */
export async function POST(request: Request) {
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

  if (sessionRole !== "manager" && sessionRole !== "admin") {
    return NextResponse.json(
      { title: "Forbidden: manager or admin role required", status: 403 },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const rl = await consumeRateLimit(`ads:moderate:${userId}`, 30, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { title: "Too many moderation actions. Please wait a moment.", status: 429 },
      { status: 429, headers: NO_STORE_HEADERS }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { title: "Malformed JSON body", status: 400 },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = moderateAdCampaignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        title: "Invalid moderation payload",
        status: 400,
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const { campaignId, action, reason } = parsed.data;
  const targetStatus = TARGET_STATUS[action];

  try {
    const result = await asUser<ModerateCampaignResult>(
      { userId, role: sessionRole },
      async (tx) => {
        // Verify live profile.role inside the transaction so demoted JWTs
        // cannot moderate campaigns.
        const [profile] = await tx
          .select({ role: profiles.role })
          .from(profiles)
          .where(eq(profiles.id, userId))
          .limit(1);

        if (
          !profile ||
          (profile.role !== "manager" && profile.role !== "admin")
        ) {
          return { kind: "forbidden" };
        }

        const [current] = await tx
          .select({
            id: adCampaigns.id,
            sellerId: adCampaigns.sellerId,
            status: adCampaigns.status,
          })
          .from(adCampaigns)
          .where(eq(adCampaigns.id, campaignId))
          .limit(1);

        if (!current) {
          return { kind: "not_found" };
        }

        if (!ALLOWED_FROM[action].includes(current.status)) {
          return { kind: "invalid_transition", from: current.status, action };
        }

        if (targetStatus === "active") {
          const [seller] = await tx
            .select({ status: sellers.status })
            .from(sellers)
            .where(eq(sellers.id, current.sellerId))
            .limit(1);

          if (!seller || seller.status !== "approved") {
            return { kind: "unapproved_seller" };
          }
        }

        const updateValues: {
          status: AdCampaignStatus;
          updatedAt: Date;
          rejectionReason?: string | null;
        } = {
          status: targetStatus,
          updatedAt: new Date(),
        };

        if (action === "reject") {
          updateValues.rejectionReason = reason ?? null;
        } else if (action === "approve" || action === "resume") {
          updateValues.rejectionReason = null;
        }

        const [campaign] = await tx
          .update(adCampaigns)
          .set(updateValues)
          .where(eq(adCampaigns.id, campaignId))
          .returning(campaignFields);

        if (!campaign) {
          return { kind: "not_found" };
        }

        await tx.insert(adminAuditLogs).values({
          actorId: userId,
          action: `ad_campaign.${action}`,
          targetType: "ad_campaign",
          targetId: campaign.id,
          diff: {
            previousStatus: current.status,
            status: targetStatus,
            ...(reason ? { reason } : {}),
          },
        });

        return { kind: "updated", campaign };
      }
    );

    switch (result.kind) {
      case "forbidden":
        return NextResponse.json(
          { title: "Forbidden: manager or admin role required", status: 403 },
          { status: 403, headers: NO_STORE_HEADERS }
        );
      case "not_found":
        return NextResponse.json(
          { title: "Ad campaign not found", status: 404 },
          { status: 404, headers: NO_STORE_HEADERS }
        );
      case "invalid_transition":
        return NextResponse.json(
          {
            title: `Cannot ${result.action} a campaign in status '${result.from}'`,
            status: 409,
          },
          { status: 409, headers: NO_STORE_HEADERS }
        );
      case "unapproved_seller":
        return NextResponse.json(
          {
            title: "Cannot activate campaign: seller workshop is not approved",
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
      | { code?: string; cause?: { code?: string } }
      | null;
    const pgCode = errWithCode?.code ?? errWithCode?.cause?.code;

    if (pgCode === "42501") {
      return NextResponse.json(
        { title: "Forbidden: campaign moderation denied", status: 403 },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }
    if (pgCode === "23503") {
      return NextResponse.json(
        { title: "Invalid campaign or actor reference", status: 400 },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
    if (pgCode === "23514") {
      return NextResponse.json(
        { title: "Campaign moderation violates constraints", status: 400 },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    console.error("[api/ads/moderate] POST error:", err);
    return NextResponse.json(
      { title: "Could not moderate ad campaign", status: 500 },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
