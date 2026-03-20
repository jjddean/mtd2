import { NextResponse } from "next/server";
import { getValidHmrcToken } from "@/lib/auth/hmrc-tokens";
import { submitSEPeriodSummary } from "@/lib/hmrc/api";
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
  const { nino, businessId, taxYear, periodId, payload } = body;
  if (!nino || !businessId || !taxYear || !periodId || !payload) {
    return NextResponse.json({ error: "Missing required payload fields" }, { status: 400 });
  }
  const token = await getValidHmrcToken(userId);
  const data = await submitSEPeriodSummary(nino, businessId, taxYear, periodId, payload, token, fraudHeaders);
  await writeTrailLog({
    clerkUserId: userId,
    action: "hmrc_quarterly_submitted",
    entity: "period",
    entityId: `${taxYear}-${periodId}`,
    meta: { nino, businessId },
  });
  return NextResponse.json(data);
}
