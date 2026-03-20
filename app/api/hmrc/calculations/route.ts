import { NextResponse } from "next/server";
import { getValidHmrcToken } from "@/lib/auth/hmrc-tokens";
import { getCalculation, triggerCalculation } from "@/lib/hmrc/api";
import { requireClerkUser, requireFphContext } from "@/lib/hmrc/route-helpers";
import { writeTrailLog } from "@/lib/trail-log";

export async function POST(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const fraudHeaders = requireFphContext(request);
  if (!fraudHeaders) {
    return NextResponse.json({ error: "Missing X-FPH-Context" }, { status: 400 });
  }
  const body = await request.json();
  const { nino, taxYear, payload } = body;
  if (!nino || !taxYear || !payload) {
    return NextResponse.json({ error: "Missing required payload fields" }, { status: 400 });
  }
  const token = await getValidHmrcToken(userId);
  const data = await triggerCalculation(nino, taxYear, payload, token, fraudHeaders);
  await writeTrailLog({
    clerkUserId: userId,
    action: "hmrc_calculation_triggered",
    entity: "calculation",
    entityId: taxYear,
    meta: { nino },
  });
  return NextResponse.json(data);
}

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
  const taxYear = searchParams.get("taxYear");
  const calculationId = searchParams.get("calculationId");
  if (!nino || !taxYear || !calculationId) {
    return NextResponse.json({ error: "nino, taxYear, calculationId are required" }, { status: 400 });
  }
  const token = await getValidHmrcToken(userId);
  const data = await getCalculation(nino, taxYear, calculationId, token, fraudHeaders);
  await writeTrailLog({
    clerkUserId: userId,
    action: "hmrc_calculation_fetched",
    entity: "calculation",
    entityId: calculationId,
    meta: { nino, taxYear },
  });
  return NextResponse.json(data);
}
