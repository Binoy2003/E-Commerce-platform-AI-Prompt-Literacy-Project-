import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { addresses } from "@/db/schema";
import { normalizeBdPhone } from "@/lib/format";
import { isValidBdLocation } from "@/lib/bd-geo";

const createAddressSchema = z.object({
  label: z.string().trim().min(1).max(40),
  recipientName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(11).max(20),
  line1: z.string().trim().min(5).max(240),
  division: z.string().trim().min(2).max(60),
  district: z.string().trim().min(2).max(60),
  upazila: z.string().trim().min(2).max(80),
  postcode: z.string().trim().regex(/^\d{4}$/, "Bangladesh postcode must be 4 digits"),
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
  );

  return NextResponse.json({ addresses: rows });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ title: "Unauthorized", status: 401 }, { status: 401 });
  }

  const body = await request.json();
  const parsed = createAddressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        title: "Invalid Bangladesh address",
        status: 400,
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const normalizedPhone = normalizeBdPhone(parsed.data.phone);
  if (!normalizedPhone) {
    return NextResponse.json(
      { title: "Invalid Bangladesh phone number (+8801XXXXXXXXX)", status: 400 },
      { status: 400 }
    );
  }

  if (!isValidBdLocation(parsed.data.division, parsed.data.district)) {
    return NextResponse.json(
      { title: "Division and District combination is not valid in Bangladesh", status: 400 },
      { status: 400 }
    );
  }

  const created = await asUser(
    { userId: session.user.id, role: session.user.role },
    async (tx) => {
      if (parsed.data.isDefault) {
        await tx
          .update(addresses)
          .set({ isDefault: false })
          .where(eq(addresses.userId, session.user.id));
      }
      const [row] = await tx
        .insert(addresses)
        .values({
          userId: session.user.id,
          label: parsed.data.label,
          recipientName: parsed.data.recipientName,
          phone: normalizedPhone,
          line1: parsed.data.line1,
          division: parsed.data.division,
          district: parsed.data.district,
          upazila: parsed.data.upazila,
          postcode: parsed.data.postcode,
          country: "BD",
          isDefault: parsed.data.isDefault,
        })
        .returning();
      return row;
    }
  );

  return NextResponse.json({ address: created }, { status: 201 });
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ title: "Unauthorized", status: 401 }, { status: 401 });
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
