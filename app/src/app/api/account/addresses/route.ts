import { NextResponse } from "next/server";
import { and, count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { addresses } from "@/db/schema";
import { normalizeBdPhone } from "@/lib/format";
import { isValidBdLocation, isValidBdUpazila } from "@/lib/bd-geo";
import { assertSameOriginJson, consumeRateLimit } from "@/lib/rate-limit";

const MAX_ADDRESSES_PER_USER = 25;

const createAddressSchema = z.object({
  label: z.string().trim().min(1).max(40),
  recipientName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(24),
  line1: z.string().trim().min(5).max(240),
  country: z.string().trim().length(2).toUpperCase().default("BD"),
  division: z.string().trim().min(2).max(80),
  district: z.string().trim().min(2).max(80),
  upazila: z.string().trim().min(2).max(80),
  postcode: z.string().trim().min(3).max(16),
  isDefault: z.boolean().default(false),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ title: "Unauthorized", status: 401 }, { status: 401 });
  }

  const rows = await asUser(
    { userId: session.user.id, role: session.user.role },
    async (tx) =>
      tx
        .select()
        .from(addresses)
        .where(eq(addresses.userId, session.user.id))
        .orderBy(desc(addresses.isDefault), desc(addresses.createdAt))
        .limit(50)
  );

  return NextResponse.json({ addresses: rows });
}

export async function POST(request: Request) {
  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return NextResponse.json({ title: originErr, status: 400 }, { status: 400 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ title: "Unauthorized", status: 401 }, { status: 401 });
  }

  const rl = await consumeRateLimit(`addresses:write:${session.user.id}`, 20, 300);
  if (!rl.allowed) {
    return NextResponse.json(
      { title: "Too many address updates. Please wait a moment.", status: 429 },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ title: "Malformed JSON body", status: 400 }, { status: 400 });
  }

  const parsed = createAddressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        title: "Invalid address fields",
        status: 400,
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  let finalPhone = data.phone;

  if (data.country === "BD") {
    const normalizedPhone = normalizeBdPhone(data.phone);
    if (!normalizedPhone) {
      return NextResponse.json(
        { title: "Invalid Bangladesh phone number (+8801XXXXXXXXX)", status: 400 },
        { status: 400 }
      );
    }
    finalPhone = normalizedPhone;

    if (!/^\d{4}$/.test(data.postcode)) {
      return NextResponse.json(
        { title: "Bangladesh postcode must be 4 digits", status: 400 },
        { status: 400 }
      );
    }

    if (!isValidBdLocation(data.division, data.district)) {
      return NextResponse.json(
        { title: "Division and District combination is not valid in Bangladesh", status: 400 },
        { status: 400 }
      );
    }

    if (!isValidBdUpazila(data.division, data.district, data.upazila)) {
      return NextResponse.json(
        { title: "Selected Upazila/Thana does not belong to the chosen District", status: 400 },
        { status: 400 }
      );
    }
  } else if (!/^\+?[0-9\s\-()]{7,20}$/.test(data.phone)) {
    return NextResponse.json(
      { title: "Invalid international phone number", status: 400 },
      { status: 400 }
    );
  }

  try {
    const result = await asUser(
      { userId: session.user.id, role: session.user.role },
      async (tx) => {
        const [totalRow] = await tx
          .select({ total: count() })
          .from(addresses)
          .where(eq(addresses.userId, session.user.id));

        if ((totalRow?.total ?? 0) >= MAX_ADDRESSES_PER_USER) {
          return { limitExceeded: true as const };
        }

        if (data.isDefault) {
          await tx
            .update(addresses)
            .set({ isDefault: false })
            .where(eq(addresses.userId, session.user.id));
        }

        const [row] = await tx
          .insert(addresses)
          .values({
            userId: session.user.id,
            label: data.label,
            recipientName: data.recipientName,
            phone: finalPhone,
            line1: data.line1,
            division: data.division,
            district: data.district,
            upazila: data.upazila,
            postcode: data.postcode,
            country: data.country,
            isDefault: data.isDefault,
          })
          .returning();

        return { limitExceeded: false as const, row };
      }
    );

    if (result.limitExceeded) {
      return NextResponse.json(
        { title: `Maximum of ${MAX_ADDRESSES_PER_USER} saved addresses reached`, status: 400 },
        { status: 400 }
      );
    }

    return NextResponse.json({ address: result.row }, { status: 201 });
  } catch (err: unknown) {
    const code = (err as { code?: string } | null)?.code;
    if (code === "23505") {
      return NextResponse.json(
        { title: "Concurrent default address update detected; please retry", status: 409 },
        { status: 409 }
      );
    }
    console.error("[api/account/addresses] POST error:", err);
    return NextResponse.json({ title: "Could not save address", status: 500 }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return NextResponse.json({ title: originErr, status: 400 }, { status: 400 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ title: "Unauthorized", status: 401 }, { status: 401 });
  }

  const rl = await consumeRateLimit(`addresses:write:${session.user.id}`, 20, 300);
  if (!rl.allowed) {
    return NextResponse.json({ title: "Too many requests", status: 429 }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id || !z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ title: "Valid address id required", status: 400 }, { status: 400 });
  }

  const deleted = await asUser(
    { userId: session.user.id, role: session.user.role },
    async (tx) =>
      tx
        .delete(addresses)
        .where(and(eq(addresses.id, id), eq(addresses.userId, session.user.id)))
        .returning({ id: addresses.id })
  );

  if (deleted.length === 0) {
    return NextResponse.json({ title: "Address not found", status: 404 }, { status: 404 });
  }

  return NextResponse.json({ deletedId: id });
}
