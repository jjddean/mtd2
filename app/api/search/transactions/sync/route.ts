import { NextResponse } from "next/server";
import { requireClerkUser } from "@/lib/hmrc/route-helpers";
import { upsertTransactionsDocuments } from "@/lib/typesense/client";

type SyncRow = {
  id: string;
  periodKey: string;
  date: string;
  description: string;
  debit: number;
  credit: number;
  category?: string;
  vatCode?: string;
  reviewed?: boolean;
  businessId?: string;
};

export async function POST(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json();
  const rows = body?.rows as SyncRow[] | undefined;
  if (!Array.isArray(rows)) {
    return NextResponse.json({ error: "rows must be an array" }, { status: 400 });
  }
  await upsertTransactionsDocuments(
    rows.map((row) => ({
      id: row.id,
      clerkUserId: userId,
      businessId: row.businessId ?? "",
      periodKey: row.periodKey,
      date: row.date,
      description: row.description,
      debit: row.debit,
      credit: row.credit,
      category: row.category ?? "",
      vatCode: row.vatCode ?? "",
      reviewed: Boolean(row.reviewed),
    }))
  );
  return NextResponse.json({ ok: true, count: rows.length });
}
