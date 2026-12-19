import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import {
  adminAuditLogs,
  profiles,
  sellers,
  vendorStaffMembers,
} from "@/db/schema";
import { assignVendorStaffSchema } from "@/lib/admin-staff-schema";
import { assertSameOriginJson, consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

interface StaffAssignmentRow {
  id: string;
  userId: string;
  sellerId: string;
  status: string;
  title: string | null;
  createdAt: Date;
  updatedAt: Date;
}

type StaffAssignmentTxResult =
  | { kind: "updated"; assignment: StaffAssignmentRow }
  | { kind: "forbidden" }
  | { kind: "user_not_found" }
  | { kind: "invalid_user_role" }
  | { kind: "seller_not_found" }
  | { kind: "unapproved_seller" }
  | { kind: "assignment_not_found" };

function jsonNoStore(payload: unknown, status = 200) {
  return NextResponse.json(payload, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return jsonNoStore({ title: originErr, status: 400 }, 400);
  }

  const session = await auth();
  if (!session?.user?.id) {
    return jsonNoStore({ title: "Unauthorized", status: 401 }, 401);
  }

  const sessionRole = session.user.role;
  if (sessionRole !== "admin" && sessionRole !== "manager") {
    return jsonNoStore(
      { title: "Forbidden: admin or manager role required", status: 403 },
      403
    );
  }

  const rl = await consumeRateLimit(
    `admin:staff-assignments:${session.user.id}`,
    30,
    60
  );
  if (!rl.allowed) {
    return jsonNoStore(
      {
        title: "Too many staff assignment changes. Please wait a moment.",
        status: 429,
      },
      429
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ title: "Malformed JSON body", status: 400 }, 400);
  }

  const parsed = assignVendorStaffSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      {
        title: "Invalid staff assignment payload",
        status: 400,
        errors: parsed.error.flatten().fieldErrors,
      },
      400
    );
  }

  const { userId, sellerId, action } = parsed.data;

  try {
    const result = await asUser<StaffAssignmentTxResult>(
      { userId: session.user.id, role: sessionRole },
      async (tx) => {
        // Verify live profile.role inside the transaction so demoted JWTs cannot mutate.
        const [actor] = await tx
          .select({ role: profiles.role })
          .from(profiles)
          .where(eq(profiles.id, session.user.id))
          .limit(1);

        if (!actor || (actor.role !== "admin" && actor.role !== "manager")) {
          return { kind: "forbidden" };
        }

        if (action === "assign") {
          const [targetUser] = await tx
            .select({ role: profiles.role })
            .from(profiles)
            .where(eq(profiles.id, userId))
            .limit(1);

          if (!targetUser) {
            return { kind: "user_not_found" };
          }
          if (targetUser.role !== "vendor_staff") {
            return { kind: "invalid_user_role" };
          }

          const [seller] = await tx
            .select({ id: sellers.id, status: sellers.status })
            .from(sellers)
            .where(eq(sellers.id, sellerId))
            .limit(1);

          if (!seller) {
            return { kind: "seller_not_found" };
          }
          if (seller.status !== "approved") {
            return { kind: "unapproved_seller" };
          }

          const now = new Date();
          const [assignment] = await tx
            .insert(vendorStaffMembers)
            .values({
              userId,
              sellerId,
              status: "active",
            })
            .onConflictDoUpdate({
              target: [vendorStaffMembers.userId, vendorStaffMembers.sellerId],
              set: { status: "active", updatedAt: now },
            })
            .returning({
              id: vendorStaffMembers.id,
              userId: vendorStaffMembers.userId,
              sellerId: vendorStaffMembers.sellerId,
              status: vendorStaffMembers.status,
              title: vendorStaffMembers.title,
              createdAt: vendorStaffMembers.createdAt,
              updatedAt: vendorStaffMembers.updatedAt,
            });

          if (!assignment) {
            return { kind: "assignment_not_found" };
          }

          await tx.insert(adminAuditLogs).values({
            actorId: session.user.id,
            action: "vendor_staff.assign",
            targetType: "vendor_staff_member",
            targetId: assignment.id,
            diff: { userId, sellerId, status: assignment.status },
          });

          return { kind: "updated", assignment };
        }

        const [assignment] = await tx
          .update(vendorStaffMembers)
          .set({ status: "suspended", updatedAt: new Date() })
          .where(
            and(
              eq(vendorStaffMembers.userId, userId),
              eq(vendorStaffMembers.sellerId, sellerId)
            )
          )
          .returning({
            id: vendorStaffMembers.id,
            userId: vendorStaffMembers.userId,
            sellerId: vendorStaffMembers.sellerId,
            status: vendorStaffMembers.status,
            title: vendorStaffMembers.title,
            createdAt: vendorStaffMembers.createdAt,
            updatedAt: vendorStaffMembers.updatedAt,
          });

        if (!assignment) {
          return { kind: "assignment_not_found" };
        }

        await tx.insert(adminAuditLogs).values({
          actorId: session.user.id,
          action: "vendor_staff.revoke",
          targetType: "vendor_staff_member",
          targetId: assignment.id,
          diff: { userId, sellerId, status: assignment.status },
        });

        return { kind: "updated", assignment };
      }
    );

    switch (result.kind) {
      case "forbidden":
        return jsonNoStore(
          { title: "Forbidden: admin or manager role required", status: 403 },
          403
        );
      case "user_not_found":
        return jsonNoStore(
          { title: "Target vendor_staff user not found", status: 404 },
          404
        );
      case "invalid_user_role":
        return jsonNoStore(
          {
            title: "Target user must have the vendor_staff role",
            status: 409,
          },
          409
        );
      case "seller_not_found":
        return jsonNoStore(
          { title: "Target seller not found", status: 404 },
          404
        );
      case "unapproved_seller":
        return jsonNoStore(
          {
            title: "Cannot assign vendor_staff to a seller that is not approved",
            status: 409,
          },
          409
        );
      case "assignment_not_found":
        return jsonNoStore(
          { title: "Staff assignment not found", status: 404 },
          404
        );
      case "updated":
        return jsonNoStore({ assignment: result.assignment });
    }
  } catch (err: unknown) {
    const error = err as { code?: string; cause?: { code?: string } } | null;
    const code = error?.code ?? error?.cause?.code;
    if (code === "42501") {
      return jsonNoStore(
        {
          title: "Forbidden: staff assignment requires admin privileges",
          status: 403,
        },
        403
      );
    }
    if (code === "23503") {
      return jsonNoStore(
        { title: "Target user or seller no longer exists", status: 404 },
        404
      );
    }
    console.error("[api/admin/staff-assignments] POST error:", err);
    return jsonNoStore(
      { title: "Could not update staff assignment", status: 500 },
      500
    );
  }
}
