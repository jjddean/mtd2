import { api } from "@/convex/_generated/api";
import type { ConvexHttpClient } from "convex/browser";
import { submitCumulativePeriodSummary } from "@/lib/hmrc/api";
import { RouteError } from "@/lib/hmrc/route-helpers";
import { cumulativePeriod, round2, type Quarter } from "@/lib/hmrc/tax-periods";

// Computes a cumulative quarterly update from the user's stored transactions and submits it to HMRC.
export async function submitQuarterFromTransactions(args: {
  convex: ConvexHttpClient;
  hmrc: { token: string; fraudHeaders: Record<string, string> };
  nino: string;
  businessId: string;
  taxYear: string;
  quarter: Quarter;
}) {
  const period = cumulativePeriod(args.taxYear, args.quarter);
  const rows = await args.convex.query(api.transactions.listByDateRange, {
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
  const result = await submitCumulativePeriodSummary(args.hmrc, args.nino, args.businessId, args.taxYear, summary);
  const periodKey = `${args.taxYear}-${args.quarter}`;
  await args.convex.mutation(api.periods.upsertPeriod, {
    businessId: args.businessId,
    periodKey,
    taxYear: args.taxYear,
    period: args.quarter,
    status: "submitted",
    hmrcReference: result.correlationId ?? undefined,
    payload: summary,
  });
  return { correlationId: result.correlationId, summary, transactions: rows.length, periodKey };
}
