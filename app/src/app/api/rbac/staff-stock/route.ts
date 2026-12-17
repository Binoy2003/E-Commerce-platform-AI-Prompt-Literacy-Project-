import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { inventory } from "@/db/schema";
import { assertSameOriginJson } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const staffStockSchema = z.object({
  variantId: z.string().uuid(),
  onHand: z.number().int().min(0).max(1_000_000),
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

  try {
    const updated = await asUser(
      { userId: session.user.id, role },
      async (tx) =>
        tx
          .update(inventory)
          .set({ onHand: parsed.data.onHand, updatedAt: new Date() })
          .where(eq(inventory.variantId, parsed.data.variantId))
          .returning({
            variantId: inventory.variantId,
            onHand: inventory.onHand,
            reserved: inventory.reserved,
            lowStockThreshold: inventory.lowStockThreshold,
            updatedAt: inventory.updatedAt,
          })
    );

    const row = updated[0];
    if (!row) {
      return NextResponse.json(
        {
          title:
            "Forbidden: variant is outside your assigned seller inventory (or does not exist)",
          status: 403,
        },
        { status: 403 }
      );
    }

    return NextResponse.json({ inventory: row });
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
