import { NextResponse } from "next/server";
import { getEnvironment, hmrcRequest } from "@/lib/hmrc/client";
import { errorResponse, getUserBusiness, hmrcRouteContext, RouteError } from "@/lib/hmrc/route-helpers";
import { currentTaxYear, taxYearEnd, taxYearStart } from "@/lib/hmrc/tax-periods";
import { writeTrailLog } from "@/lib/trail-log";

// SANDBOX ONLY. Creates a self-employment test business for the signed-in test user via the
// Self Assessment Test Support API 1.0, so stateful sandbox submissions have an income source.
export async function POST(request: Request) {
  try {
    if (getEnvironment() !== "sandbox") {
      throw new RouteError(404, "NOT_FOUND", "Not available");
    }
    const ctx = await hmrcRouteContext(request);
    const saved = await getUserBusiness();
    const thisYear = currentTaxYear();
    const start = Number(thisYear.slice(0, 4)) - 1;
    const lastYear = `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
    const body = {
      typeOfBusiness: "self-employment",
      tradingType: "Sole trader",
      tradingName: saved?.businessName || "Sandbox test business",
      firstAccountingPeriodStartDate: taxYearStart(lastYear),
      firstAccountingPeriodEndDate: taxYearEnd(lastYear),
      accountingType: saved?.accountingMethod === "accruals" ? "ACCRUALS" : "CASH",
      commencementDate: saved?.tradingStartDate && saved.tradingStartDate < taxYearStart(lastYear) ? saved.tradingStartDate : taxYearStart(lastYear),
      quarterlyTypeChoice: { quarterlyPeriodType: "standard", taxYearOfChoice: lastYear },
      // Test fixture address for the HMRC sandbox only.
      businessAddressLineOne: "1 Sandbox Test Street",
      businessAddressPostcode: "TE1 1ST",
      businessAddressCountryCode: "GB",
    };
    const res = await hmrcRequest<{ businessId: string }>({
      ...ctx.hmrc,
      method: "POST",
      version: "1.0",
      path: `/individuals/self-assessment-test-support/business/${encodeURIComponent(ctx.nino)}`,
      body,
    });
    await writeTrailLog({ action: "hmrc_sandbox_test_business_created", entity: "business", entityId: res.data?.businessId });
    return NextResponse.json({ businessId: res.data?.businessId ?? null });
  } catch (error) {
    return errorResponse(error);
  }
}
