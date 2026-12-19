import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { profiles, sellers, shipments } from "@/db/schema";
import { assertSameOriginJson, consumeRateLimit } from "@/lib/rate-limit";
import {
  isAllowedShipmentTransition,
  updateShipmentStatusSchema,
} from "@/lib/seller-order-schema";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

type ShipmentUpdateResult =
  | { kind: "forbidden" }
  | { kind: "not_found" }
  | { kind: "conflict"; message: string }
  | { kind: "missing_shipping"; message: string }
  | {
      kind: "success";
      shipment: {
        id: string;
        orderId: string;
        sellerId: string;
        status: string;
        courier: string | null;
        trackingNo: string | null;
        shippingPaisa: number;
        eta: Date | null;
      };
    };

/**
 * POST /api/seller/shipments
 * Advance a seller shipment through the fulfillment state machine.
 * - Same-origin JSON + authenticated seller/admin (live profile role verified)
 * - Rate-limited via consumeRateLimit
 * - Locks the shipment row (FOR UPDATE) inside asUser() RLS transaction
 * - Enforces ownership (approved seller) and valid state transitions
 * - Requires courier + trackingNumber when marking a shipment "shipped"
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

  if (!userId) {
    return NextResponse.json(
      { title: "Unauthorized", status: 401 },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  if (sessionRole !== "seller" && sessionRole !== "admin") {
    return NextResponse.json(
      { title: "Forbidden: seller or admin role required", status: 403 },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const rl = await consumeRateLimit(`seller:shipments:update:${userId}`, 30, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { title: "Too many shipment updates. Please wait a moment.", status: 429 },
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

  const parsed = updateShipmentStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        title: "Invalid shipment update fields",
        status: 400,
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const { shipmentId, status, courier, trackingNumber } = parsed.data;

  try {
    const result = await asUser<ShipmentUpdateResult>(
      { userId, role: sessionRole },
      async (tx) => {
        // Verify live profiles.role inside the RLS transaction so demoted JWTs
        // cannot mutate shipments.
        const [profile] = await tx
          .select({ role: profiles.role })
          .from(profiles)
          .where(eq(profiles.id, userId))
          .limit(1);

        if (!profile || (profile.role !== "seller" && profile.role !== "admin")) {
          return { kind: "forbidden" };
        }

        let ownedSellerId: string | null = null;
        if (profile.role === "seller") {
          const [ownSeller] = await tx
            .select({ id: sellers.id, status: sellers.status })
            .from(sellers)
            .where(eq(sellers.ownerId, userId))
            .limit(1);

          if (!ownSeller || ownSeller.status !== "approved") {
            return { kind: "forbidden" };
          }
          ownedSellerId = ownSeller.id;
        }

        // Lock the shipment row before validating and updating its state.
        const [current] = await tx
          .select({
            id: shipments.id,
            orderId: shipments.orderId,
            sellerId: shipments.sellerId,
            status: shipments.status,
            courier: shipments.courier,
            trackingNo: shipments.trackingNo,
          })
          .from(shipments)
          .where(eq(shipments.id, shipmentId))
          .for("update")
          .limit(1);

        if (!current) {
          return { kind: "not_found" };
        }

        if (
          profile.role === "seller" &&
          ownedSellerId !== null &&
          current.sellerId !== ownedSellerId
        ) {
          return { kind: "forbidden" };
        }

        if (!isAllowedShipmentTransition(current.status, status)) {
          return {
            kind: "conflict",
            message: `Invalid shipment transition from "${current.status}" to "${status}"`,
          };
        }

        if (status === "shipped" && (!courier || !trackingNumber)) {
          return {
            kind: "missing_shipping",
            message: "Courier and tracking number are required to ship a shipment",
          };
        }

        const nextCourier = courier ?? current.courier ?? null;
        const nextTrackingNo = trackingNumber ?? current.trackingNo ?? null;

        const [updated] = await tx
          .update(shipments)
          .set({
            status,
            courier: nextCourier,
            trackingNo: nextTrackingNo,
          })
          .where(eq(shipments.id, current.id))
          .returning({
            id: shipments.id,
            orderId: shipments.orderId,
            sellerId: shipments.sellerId,
            status: shipments.status,
            courier: shipments.courier,
            trackingNo: shipments.trackingNo,
            shippingPaisa: shipments.shippingPaisa,
            eta: shipments.eta,
          });

        if (!updated) {
          return { kind: "not_found" };
        }

        return { kind: "success", shipment: updated };
      }
    );

    if (result.kind === "forbidden") {
      return NextResponse.json(
        { title: "Forbidden: ownership of this shipment is required", status: 403 },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    if (result.kind === "not_found") {
      return NextResponse.json(
        { title: "Shipment not found or not owned by your seller", status: 404 },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    if (result.kind === "conflict") {
      return NextResponse.json(
        { title: result.message, status: 409 },
        { status: 409, headers: NO_STORE_HEADERS }
      );
    }

    if (result.kind === "missing_shipping") {
      return NextResponse.json(
        { title: result.message, status: 400 },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    revalidatePath("/en/seller", "page");
    revalidatePath("/bn/seller", "page");

    return NextResponse.json(
      { success: true, shipment: result.shipment },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err: unknown) {
    const errRecord = err as
      | { code?: string; cause?: { code?: string } | null }
      | null
      | undefined;
    const pgCode = errRecord?.code ?? errRecord?.cause?.code;

    if (pgCode === "42501") {
      return NextResponse.json(
        { title: "Forbidden: insufficient permissions", status: 403 },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }
    if (pgCode === "23514") {
      return NextResponse.json(
        { title: "Invalid shipment status or tracking data", status: 409 },
        { status: 409, headers: NO_STORE_HEADERS }
      );
    }
    if (pgCode === "22P02") {
      return NextResponse.json(
        { title: "Invalid shipment identifier", status: 400 },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    console.error("[api/seller/shipments] POST error:", err);
    return NextResponse.json(
      { title: "Could not update shipment", status: 500 },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
