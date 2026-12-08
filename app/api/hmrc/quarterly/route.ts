import { NextResponse } from "next/server";
import { api } from "@/convex/_generated/api";
import { getUserConvex } from "@/lib/convex/server";
import { submitCumulativePeriodSummary } from "@/lib/hmrc/api";
import { errorResponse, hmrcRouteContext, RouteError } from "@/lib/hmrc/route-helpers";
import { cumulativePeriod, isTaxYear, round2, type Quarter } from "@/lib/hmrc/tax-periods";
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
    const period = cumulativePeriod(taxYear, quarter);
    const convex = await getUserConvex();
    const rows = await convex.query(api.transactions.listByDateRange, {
      fromDate: period.periodStartDate,
      toDate: period.periodEndDate,
    });
    const unreviewed = rows.filter((row) => !row.reviewed).length;
    if (unreviewed > 0) {
      throw new RouteError(409, "UNREVIEWED_TRANSACTIONS", `${unreviewed} transactions in this period are not reviewed`);
    }
    const summary = {
      periodDates: period,
      periodIncome: { turnover: round2(rows.reduce((s, r) => s + r.credit, 0)), other: 0 },
      periodExpenses: { consolidatedExpenses: round2(rows.reduce((s, r) => s + r.debit, 0)) },
    };
    const result = await submitCumulativePeriodSummary(ctx.hmrc, ctx.nino, ctx.businessId!, taxYear, summary);
    const periodKey = `${taxYear}-${quarter}`;
    await convex.mutation(api.periods.upsertPeriod, {
      businessId: ctx.businessId!,
      periodKey,
      taxYear,
      period: quarter,
      status: "submitted",
      hmrcReference: result.correlationId ?? undefined,
      payload: summary,
    });
    await writeTrailLog({
      action: "hmrc_quarterly_submitted",
      entity: "period",
      entityId: periodKey,
      meta: { correlationId: result.correlationId, transactions: rows.length },
    });
    return NextResponse.json({ ok: true, correlationId: result.correlationId, summary, transactions: rows.length });
  } catch (error) {
    return errorResponse(error);
  }
}
