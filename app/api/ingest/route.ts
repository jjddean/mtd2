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
  // Skip rows already saved (same date, description and amounts), so re-uploading a statement adds nothing twice.
  type Row = { date: string; description: string; debit: number; credit: number };
  const key = (r: Row) => `${r.date}|${r.description.trim()}|${r.debit.toFixed(2)}|${r.credit.toFixed(2)}`;
  const dates = (rows as Row[]).map((r) => r.date).sort();
  const existing = dates.length
    ? await convex.query(api.transactions.listByDateRange, { fromDate: dates[0], toDate: dates[dates.length - 1] })
    : [];
  const seen = new Set(existing.map(key));
  const fresh = (rows as Row[]).filter((r) => {
    const k = key(r);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const ids = fresh.length
    ? await convex.mutation(api.transactions.insertBatch, { businessId, periodKey, source, rows: fresh })
    : [];
  await writeTrailLog({
    clerkUserId: userId,
    action: "transactions_ingested",
    entity: "transactions",
    entityId: periodKey,
    meta: { inserted: ids.length, duplicates: rows.length - fresh.length, source },
  });
  return NextResponse.json({ inserted: ids.length, duplicates: rows.length - fresh.length });
}
