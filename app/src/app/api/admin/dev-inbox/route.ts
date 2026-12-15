import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { devEmailInbox } from "@/db/schema";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const isIsolatedDemo = assertSafeRuntimeMode();
  if (!isIsolatedDemo) {
    return NextResponse.json({ title: "Not found", status: 404 }, { status: 404 });
  }

  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") {
    return NextResponse.json({ title: "Forbidden", status: 403 }, { status: 403 });
  }

  const emails = await asUser(
    { userId: session.user.id, role: "admin" },
    async (tx) =>
      tx
        .select()
        .from(devEmailInbox)
        .orderBy(desc(devEmailInbox.createdAt))
        .limit(30)
  );

  return NextResponse.json({ emails });
}
