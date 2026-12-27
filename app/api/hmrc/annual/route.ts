import { NextResponse } from "next/server";
import { submitAnnualSubmission } from "@/lib/hmrc/api";
import { errorResponse, hmrcRouteContext, RouteError } from "@/lib/hmrc/route-helpers";
import { isTaxYear, round2 } from "@/lib/hmrc/tax-periods";
import { writeTrailLog } from "@/lib/trail-log";
import { assertSandbox } from "@/lib/hmrc/sandbox";

const ADJUSTMENTS = ["basisAdjustment", "accountingAdjustment", "outstandingBusinessIncome", "goodsAndServicesOwnUse"] as const;
const ALLOWANCES = ["annualInvestmentAllowance", "capitalAllowanceMainPool", "capitalAllowanceSpecialRatePool", "zeroEmissionsCarAllowance"] as const;

function pick(source: Record<string, unknown> | undefined, keys: readonly string[]) {
  const out: Record<string, number> = {};
  for (const key of keys) {
    const raw = source?.[key];
    if (raw === undefined || raw === null || raw === "") continue;
    const n = Number(raw);
    if (!Number.isFinite(n)) {
      throw new RouteError(400, "INVALID_AMOUNT", `${key} must be a number`);
    }
    out[key] = round2(n);
  }
  return out;
}

// Self-employment annual submission (Self-Employment Business API 5.0).
export async function POST(request: Request) {
  try {
    assertSandbox(); // year-end is not part of the in-year product: sandbox only
    const ctx = await hmrcRouteContext(request, { requireBusinessId: true });
    const body = await request.json().catch(() => ({}));
    const taxYear = String(body?.taxYear ?? "");
    if (!isTaxYear(taxYear)) {
      throw new RouteError(400, "INVALID_TAX_YEAR", "taxYear must look like 2025-26");
    }
    const adjustments = pick(body?.adjustments, ADJUSTMENTS);
    const allowances = body?.allowances?.tradingIncomeAllowance !== undefined && body?.allowances?.tradingIncomeAllowance !== ""
      ? pick(body.allowances, ["tradingIncomeAllowance"])
      : pick(body?.allowances, ALLOWANCES);
    const payload: Record<string, unknown> = {};
    if (Object.keys(adjustments).length) payload.adjustments = adjustments;
    if (Object.keys(allowances).length) payload.allowances = allowances;
    if (!Object.keys(payload).length) {
      throw new RouteError(400, "EMPTY_SUBMISSION", "Enter at least one adjustment or allowance");
    }
    const result = await submitAnnualSubmission(ctx.hmrc, ctx.nino, ctx.businessId!, taxYear, payload);
    await writeTrailLog({ action: "hmrc_annual_submitted", entity: "annual", entityId: taxYear, meta: { correlationId: result.correlationId } });
    return NextResponse.json({ ok: true, correlationId: result.correlationId, payload });
  } catch (error) {
    return errorResponse(error);
  }
}
