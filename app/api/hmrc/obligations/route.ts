import { NextResponse } from "next/server";
import { getValidHmrcToken } from "@/lib/auth/hmrc-tokens";
import { getObligations } from "@/lib/hmrc/api";
import { requireClerkUser, requireFphContext } from "@/lib/hmrc/route-helpers";
import { writeTrailLog } from "@/lib/trail-log";

export async function GET(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const fraudHeaders = requireFphContext(request);
  if (!fraudHeaders) {
    return NextResponse.json({ error: "Missing X-FPH-Context" }, { status: 400 });
  }
  const { searchParams } = new URL(request.url);
  const nino = searchParams.get("nino");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  if (!nino || !from || !to) {
    return NextResponse.json({ error: "nino, from, to are required" }, { status: 400 });
  }
  const token = await getValidHmrcToken(userId);
  const data = await getObligations(nino, from, to, token, fraudHeaders);
  await writeTrailLog({
    clerkUserId: userId,
    action: "hmrc_obligations_fetched",
    entity: "obligations",
    entityId: nino,
    meta: { from, to },
  });
  return NextResponse.json(data);
}
