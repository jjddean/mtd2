import { NextResponse } from "next/server";
import { getIncomeExpenditureObligations } from "@/lib/hmrc/api";
import { errorResponse, hmrcRouteContext, RouteError } from "@/lib/hmrc/route-helpers";
import { isTaxYear, taxYearEnd, taxYearStart } from "@/lib/hmrc/tax-periods";
import { writeTrailLog } from "@/lib/trail-log";

// Income & expenditure obligations for the signed-in user's saved business, for one tax year.
export async function GET(request: Request) {
  try {
    const ctx = await hmrcRouteContext(request, { requireBusinessId: true });
    const taxYear = new URL(request.url).searchParams.get("taxYear") ?? "";
    if (!isTaxYear(taxYear)) {
      throw new RouteError(400, "INVALID_TAX_YEAR", "taxYear must look like 2025-26");
    }
    const data = await getIncomeExpenditureObligations(ctx.hmrc, ctx.nino, {
      typeOfBusiness: "self-employment",
      businessId: ctx.businessId!,
      fromDate: taxYearStart(taxYear),
      toDate: taxYearEnd(taxYear),
    });
    await writeTrailLog({ action: "hmrc_obligations_fetched", entity: "obligations", entityId: taxYear });
    return NextResponse.json(data);
  } catch (error) {
    return errorResponse(error);
  }
}
