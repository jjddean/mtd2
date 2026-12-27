import { NextResponse } from "next/server";
import { getUserConvex } from "@/lib/convex/server";
import { submitQuarterFromTransactions } from "@/lib/hmrc/quarterly";
import { errorResponse, hmrcRouteContext, RouteError } from "@/lib/hmrc/route-helpers";
import { isTaxYear, type Quarter } from "@/lib/hmrc/tax-periods";
import { writeTrailLog } from "@/lib/trail-log";

// Submits a cumulative quarterly update. Figures are computed here from the user's stored
// transactions (tax-year start to quarter end); the client only chooses the period.
export async function POST(request: Request) {
  try {
    const ctx = await hmrcRouteContext(request, { requireBusinessId: true });
    const body = await request.json().catch(() => ({}));
    const taxYear = String(body?.taxYear ?? "");
    const quarter = String(body?.quarter ?? "") as Quarter;
    if (!isTaxYear(taxYear) || !["Q1", "Q2", "Q3", "Q4"].includes(quarter)) {
      throw new RouteError(400, "INVALID_PERIOD", "taxYear (e.g. 2025-26) and quarter (Q1-Q4) are required");
    }
    const convex = await getUserConvex();
    const result = await submitQuarterFromTransactions({
      convex,
      hmrc: ctx.hmrc,
      nino: ctx.nino,
      businessId: ctx.businessId!,
      taxYear,
      quarter,
    });
    const { periodKey, correlationId, summary, transactions } = result;
    await writeTrailLog({
      action: "hmrc_quarterly_submitted",
      entity: "period",
      entityId: periodKey,
      meta: { correlationId, transactions },
    });
    return NextResponse.json({ ok: true, correlationId, summary, transactions });
  } catch (error) {
    return errorResponse(error);
  }
}
