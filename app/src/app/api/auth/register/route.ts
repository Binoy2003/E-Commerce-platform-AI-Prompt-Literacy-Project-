import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { rawDb } from "@/db/raw";
import { devEmailInbox, profiles, users } from "@/db/schema";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";
import { normalizeBdPhone } from "@/lib/format";
import {
  assertSameOriginJson,
  consumeRateLimit,
  extractClientIp,
} from "@/lib/rate-limit";

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
  phone: z.string().trim().optional(),
  locale: z.enum(["en", "bn"]).default("en"),
});

const STANDARD_ACCEPTED_PAYLOAD = {
  type: "https://haat.bd/errors/registration-accepted",
  title: "If this email is new, a verification message has been queued",
  status: 202,
} as const;

function standardAcceptedResponse(emailVerified: boolean) {
  return NextResponse.json(
    emailVerified
      ? { ...STANDARD_ACCEPTED_PAYLOAD, emailVerified: true }
      : STANDARD_ACCEPTED_PAYLOAD,
    { status: 202 }
  );
}

export async function POST(request: Request) {
  const isIsolatedDemo = assertSafeRuntimeMode();
  const autoVerifyEmail = isIsolatedDemo || !process.env.RESEND_API_KEY;

  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return NextResponse.json({ title: originErr, status: 400 }, { status: 400 });
  }

  const ip = extractClientIp(request);
  const ipRl = await consumeRateLimit(`auth:register:ip:${ip}`, 10, 900);
  if (!ipRl.allowed) {
    return NextResponse.json(
      { title: "Too many registration attempts. Please try again later.", status: 429 },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { type: "https://haat.bd/errors/invalid-json", title: "Malformed JSON body", status: 400 },
      { status: 400 }
    );
  }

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
  const emailRl = await consumeRateLimit(`auth:register:email:${email}`, 5, 900);
  if (!emailRl.allowed) {
    return NextResponse.json(
      { title: "Too many attempts for this email. Please wait.", status: 429 },
      { status: 429 }
    );
  }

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

  try {
    const [existing] = await rawDb
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing) {
      if (!isIsolatedDemo) {
        await bcrypt.hash(parsed.data.password, 12);
        return standardAcceptedResponse(autoVerifyEmail);
      }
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
          emailVerifiedAt: autoVerifyEmail ? new Date() : null,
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
        const plainName = parsed.data.fullName.replace(/[<>&"'`]/g, "");
        await tx.insert(devEmailInbox).values({
          toEmail: email,
          subject: "Verify your Haat account",
          htmlBody: `Welcome ${plainName}! Your isolated demo account is verified and ready.`,
        });
      }

      return newUser;
    });

    if (!isIsolatedDemo) {
      return standardAcceptedResponse(autoVerifyEmail);
    }

    return NextResponse.json(
      {
        id: created.id,
        email: created.email,
        role: "customer",
        emailVerified: true,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const code = (err as { code?: string } | null)?.code;
    if (code === "23505") {
      if (!isIsolatedDemo) {
        return standardAcceptedResponse(autoVerifyEmail);
      }
      return NextResponse.json(
        {
          type: "https://haat.bd/errors/email-exists",
          title: "An account with this email already exists",
          status: 409,
        },
        { status: 409 }
      );
    }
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
