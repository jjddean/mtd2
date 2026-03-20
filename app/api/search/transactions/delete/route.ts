import { NextResponse } from "next/server";
import { requireClerkUser } from "@/lib/hmrc/route-helpers";
import { deleteTransactionsDocuments } from "@/lib/typesense/client";

export async function POST(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json();
  const ids = body?.ids as string[] | undefined;
  if (!Array.isArray(ids)) {
    return NextResponse.json({ error: "ids must be an array" }, { status: 400 });
  }
  await deleteTransactionsDocuments(ids);
  return NextResponse.json({ ok: true, count: ids.length });
}
