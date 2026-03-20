import { NextResponse } from "next/server";
import { requireClerkUser } from "@/lib/hmrc/route-helpers";
import { searchTransactions } from "@/lib/typesense/client";

export async function GET(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? "";
  const periodKey = searchParams.get("periodKey") ?? undefined;
  const data = await searchTransactions(q, userId, periodKey);
  return NextResponse.json(data);
}
