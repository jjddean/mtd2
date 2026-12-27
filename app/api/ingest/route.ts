import { NextResponse } from "next/server";
import { api } from "@/convex/_generated/api";
import { requireClerkUser } from "@/lib/hmrc/route-helpers";
import { getUserConvex } from "@/lib/convex/server";
import { writeTrailLog } from "@/lib/trail-log";

export async function POST(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const convex = await getUserConvex();
  const body = await request.json();
  const { periodKey, businessId, source, rows } = body;
  if (!periodKey || !Array.isArray(rows)) {
    return NextResponse.json({ error: "periodKey and rows are required" }, { status: 400 });
  }
  const ids = await convex.mutation(api.transactions.insertBatch, {
    businessId,
    periodKey,
    source,
    rows,
  });
  await writeTrailLog({
    clerkUserId: userId,
    action: "transactions_ingested",
    entity: "transactions",
    entityId: periodKey,
    meta: { inserted: ids.length, source },
  });
  return NextResponse.json({ inserted: ids.length });
}
