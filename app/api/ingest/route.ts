import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { requireClerkUser } from "@/lib/hmrc/route-helpers";
import { writeTrailLog } from "@/lib/trail-log";
import { upsertTransactionsDocuments } from "@/lib/typesense/client";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL ?? "");

export async function POST(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json();
  const { periodKey, businessId, source, rows } = body;
  if (!periodKey || !Array.isArray(rows)) {
    return NextResponse.json({ error: "periodKey and rows are required" }, { status: 400 });
  }
  const ids = await convex.mutation(api.transactions.insertBatch, {
    clerkUserId: userId,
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
  await upsertTransactionsDocuments(
    rows.map((row: { date: string; description: string; debit: number; credit: number }, index: number) => ({
      id: String(ids[index]),
      clerkUserId: userId,
      businessId: businessId ?? "",
      periodKey,
      date: row.date,
      description: row.description,
      debit: row.debit,
      credit: row.credit,
      reviewed: false,
    }))
  );
  return NextResponse.json({ inserted: ids.length });
}
