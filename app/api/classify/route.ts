import { NextResponse } from "next/server";
import { requireClerkUser } from "@/lib/hmrc/route-helpers";
import { classifyTransactions } from "@/lib/groq/classify";
import { writeTrailLog } from "@/lib/trail-log";

export async function POST(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json();
  const rows = body?.rows;
  if (!Array.isArray(rows)) {
    return NextResponse.json({ error: "rows must be an array" }, { status: 400 });
  }
  const classified = await classifyTransactions(rows);
  await writeTrailLog({
    clerkUserId: userId,
    action: "transactions_classified",
    entity: "transactions",
    meta: { count: rows.length },
  });
  return NextResponse.json({ rows: classified });
}
