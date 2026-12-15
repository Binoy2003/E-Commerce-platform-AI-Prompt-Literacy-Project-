import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { rawDb } from "@/db/raw";
import { devEmailInbox, profiles, users } from "@/db/schema";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";
import { normalizeBdPhone } from "@/lib/format";

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
  phone: z.string().trim().optional(),
  locale: z.enum(["en", "bn"]).default("en"),
});

export async function POST(request: Request) {
  try {
    const isIsolatedDemo = assertSafeRuntimeMode();
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          type: "https://haat.bd/errors/validation",
          title: "Invalid registration data",
          status: 400,
          errors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    let normalizedPhone: string | null = null;
    if (parsed.data.phone && parsed.data.phone.length > 0) {
      normalizedPhone = normalizeBdPhone(parsed.data.phone);
      if (!normalizedPhone) {
        return NextResponse.json(
          {
            type: "https://haat.bd/errors/invalid-bd-phone",
            title: "Enter a valid Bangladesh mobile number (+8801XXXXXXXXX)",
            status: 400,
          },
          { status: 400 }
        );
      }
    }

    const [existing] = await rawDb
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing) {
      return NextResponse.json(
        {
          type: "https://haat.bd/errors/email-exists",
          title: "An account with this email already exists",
          status: 409,
        },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    const created = await rawDb.transaction(async (tx) => {
      const [newUser] = await tx
        .insert(users)
        .values({
          email,
          passwordHash,
          emailVerifiedAt: isIsolatedDemo ? new Date() : null,
        })
        .returning({ id: users.id, email: users.email });

      if (!newUser) throw new Error("Failed to insert user");

      await tx.insert(profiles).values({
        id: newUser.id,
        fullName: parsed.data.fullName,
        phone: normalizedPhone,
        role: "customer",
        locale: parsed.data.locale,
        currency: "BDT",
      });

      if (isIsolatedDemo) {
        await tx.insert(devEmailInbox).values({
          toEmail: email,
          subject: "Verify your Haat (হাট) account",
          htmlBody: `<p>Welcome ${parsed.data.fullName.replace(/[<>]/g, "")}! Your isolated demo account is verified and ready.</p>`,
        });
      }

      return newUser;
    });

    return NextResponse.json(
      {
        id: created.id,
        email: created.email,
        role: "customer",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[api/auth/register] error:", err);
    return NextResponse.json(
      {
        type: "https://haat.bd/errors/internal",
        title: "Could not complete registration",
        status: 500,
      },
      { status: 500 }
    );
  }
}
