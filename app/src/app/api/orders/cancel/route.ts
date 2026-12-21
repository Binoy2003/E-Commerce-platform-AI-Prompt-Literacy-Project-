import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
// eslint-disable-next-line no-restricted-imports -- Guest + buyer order cancellation requires atomic rawDb transaction for order + shipments status
import { rawDb } from "@/db/raw";
import { orders, shipments } from "@/db/schema";
import {
  assertSameOriginJson,
  consumeRateLimit,
  extractClientIp,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const CancelOrderSchema = z
  .object({
    orderNumber: z.string().trim().min(3).max(64),
    token: z.string().trim().min(1).max(128).optional(),
  })
  .strict();

const CANCELLABLE_STATUSES = new Set([
  "pending_payment",
  "paid",
  "cod_confirmed",
  "processing",
]);

function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

export async function POST(request: Request) {
  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return NextResponse.json({ title: originErr }, { status: 400 });
  }

  const ip = extractClientIp(request);
  const rl = await consumeRateLimit(`orders:cancel:${ip}`, 15, 60);
  if (!rl.allowed) {
    return NextResponse.json({ title: "Too many requests" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ title: "Invalid JSON" }, { status: 400 });
  }

  const parsed = CancelOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ title: "Invalid request" }, { status: 400 });
  }

  const session = await auth();
  const sessionUserId = session?.user?.id ?? null;
  const sessionRole = session?.user?.role ?? null;
  const { orderNumber, token } = parsed.data;

  try {
    const result = await rawDb.transaction(async (tx) => {
      const [order] = await tx
        .select({
          id: orders.id,
          number: orders.number,
          status: orders.status,
          userId: orders.userId,
          guestTokenHash: orders.guestTokenHash,
        })
        .from(orders)
        .where(eq(orders.number, orderNumber))
        .limit(1);

      if (!order) {
        return { ok: false as const, status: 404, title: "Order not found" };
      }

      const isAdmin = sessionRole === "admin";
      const isOwner = Boolean(sessionUserId && order.userId === sessionUserId);
      const hasValidToken = Boolean(
        token &&
          order.guestTokenHash &&
          timingSafeEqualHex(sha256Hex(token), order.guestTokenHash)
      );

      if (!isAdmin && !isOwner && !hasValidToken) {
        return { ok: false as const, status: 403, title: "Forbidden" };
      }

      if (!CANCELLABLE_STATUSES.has(order.status)) {
        return {
          ok: false as const,
          status: 409,
          title: `Order cannot be cancelled in "${order.status}" status`,
        };
      }

      await tx
        .update(orders)
        .set({ status: "cancelled" })
        .where(eq(orders.id, order.id));

      await tx
        .update(shipments)
        .set({ status: "cancelled" })
        .where(eq(shipments.orderId, order.id));

      return { ok: true as const, status: "cancelled" as const };
    });

    if (!result.ok) {
      return NextResponse.json({ title: result.title }, { status: result.status });
    }

    return NextResponse.json({ ok: true, status: result.status });
  } catch (err) {
    console.error("[api/orders/cancel] POST error:", err);
    return NextResponse.json({ title: "Internal server error" }, { status: 500 });
  }
}
