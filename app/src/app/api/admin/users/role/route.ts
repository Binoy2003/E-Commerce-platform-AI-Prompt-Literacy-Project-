import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { adminAuditLogs, profiles, users } from "@/db/schema";
import { assertSameOriginJson } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const ROLE_VALUES = [
  "customer",
  "seller",
  "vendor_staff",
  "manager",
  "support",
  "admin",
] as const;

const updateRoleSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(ROLE_VALUES),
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

  if (session.user.role !== "admin") {
    return NextResponse.json(
      { title: "Forbidden: admin role required", status: 403 },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ title: "Malformed JSON body", status: 400 }, { status: 400 });
  }

  const parsed = updateRoleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        title: "Invalid role update payload",
        status: 400,
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  if (parsed.data.userId === session.user.id && parsed.data.role !== "admin") {
    return NextResponse.json(
      { title: "Forbidden: cannot demote the active admin session", status: 400 },
      { status: 400 }
    );
  }

  try {
    const updated = await asUser(
      { userId: session.user.id, role: "admin" },
      async (tx) => {
        const [profile] = await tx
          .update(profiles)
          .set({ role: parsed.data.role })
          .where(eq(profiles.id, parsed.data.userId))
          .returning({ id: profiles.id, role: profiles.role });

        if (!profile) return null;

        const [account] = await tx
          .select({ email: users.email })
          .from(users)
          .where(eq(users.id, profile.id))
          .limit(1);

        await tx.insert(adminAuditLogs).values({
          actorId: session.user.id,
          action: "user.role.update",
          targetType: "profile",
          targetId: profile.id,
          diff: { role: parsed.data.role },
        });

        return { ...profile, email: account?.email ?? null };
      }
    );

    if (!updated) {
      return NextResponse.json(
        { title: "User profile not found", status: 404 },
        { status: 404 }
      );
    }

    return NextResponse.json({ user: updated });
  } catch (err: unknown) {
    const code = (err as { code?: string } | null)?.code;
    if (code === "42501") {
      return NextResponse.json(
        { title: "Forbidden: role change requires admin privileges", status: 403 },
        { status: 403 }
      );
    }
    console.error("[api/admin/users/role] POST error:", err);
    return NextResponse.json(
      { title: "Could not update user role", status: 500 },
      { status: 500 }
    );
  }
}
