import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { adminAuditLogs, profiles, users, sellers, vendorStaffMembers } from "@/db/schema";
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
    const newRole = parsed.data.role;

    const updated = await asUser(
      { userId: session.user.id, role: "admin" },
      async (tx) => {
        // First, get the ORIGINAL role before updating
        const [existingProfile] = await tx
          .select({ role: profiles.role })
          .from(profiles)
          .where(eq(profiles.id, parsed.data.userId))
          .limit(1);

        const wasSeller = existingProfile?.role === "seller";
        const wasVendorStaff = existingProfile?.role === "vendor_staff";

        const [profile] = await tx
          .update(profiles)
          .set({ role: newRole })
          .where(eq(profiles.id, parsed.data.userId))
          .returning({ id: profiles.id, role: profiles.role });

        if (!profile) return null;

        // If promoting to 'seller', approve their pending /sell onboarding application
        if (newRole === "seller") {
          await tx
            .update(sellers)
            .set({ status: "approved" })
            .where(
              and(
                eq(sellers.ownerId, profile.id),
                eq(sellers.status, "pending")
              )
            );
        }

        // If demoting away from 'seller', suspend their sellers row
        if (wasSeller && newRole !== "seller") {
          await tx
            .update(sellers)
            .set({ status: "suspended" })
            .where(eq(sellers.ownerId, profile.id));
        }

        // If demoting away from 'vendor_staff', deactivate their vendor_staff_members row
        if (wasVendorStaff && newRole !== "vendor_staff") {
          await tx
            .update(vendorStaffMembers)
            .set({ status: "suspended" })
            .where(eq(vendorStaffMembers.userId, profile.id));
        }

        const [account] = await tx
          .select({ email: users.email })
          .from(users)
          .where(eq(users.id, profile.id))
          .limit(1);

        const auditResult = await tx.insert(adminAuditLogs).values({
          actorId: session.user.id,
          action: "user.role.update",
          targetType: "profile",
          targetId: profile.id,
          diff: { role: newRole },
        }).returning({
          id: adminAuditLogs.id,
          actorId: adminAuditLogs.actorId,
          action: adminAuditLogs.action,
          targetType: adminAuditLogs.targetType,
          targetId: adminAuditLogs.targetId,
          diff: adminAuditLogs.diff,
          createdAt: adminAuditLogs.createdAt,
        });

        return { ...profile, email: account?.email ?? null, auditRow: auditResult[0] };
      }
    );

    if (!updated) {
      return NextResponse.json(
        { title: "User profile not found", status: 404 },
        { status: 404 }
      );
    }

    // Extract and return the auditRow from the result
    const typedUpdated = updated as Record<string, unknown>;
    const auditRow = (typedUpdated.auditRow as Record<string, unknown> | undefined) || null;
    delete typedUpdated.auditRow;

    return NextResponse.json({ user: typedUpdated, auditRow });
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
