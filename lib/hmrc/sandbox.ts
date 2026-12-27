// SANDBOX-ONLY helpers (Self Assessment Test Support API 1.0). Never used in production.
import { getEnvironment, hmrcRequest } from "@/lib/hmrc/client";
import { RouteError } from "@/lib/hmrc/route-helpers";
import { currentTaxYear, taxYearEnd, taxYearStart } from "@/lib/hmrc/tax-periods";

export function assertSandbox() {
  if (getEnvironment() !== "sandbox") {
    throw new RouteError(404, "NOT_FOUND", "Not available");
  }
}

export function lastEndedTaxYear() {
  const start = Number(currentTaxYear().slice(0, 4)) - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

export async function createSandboxSelfEmployment(
  hmrc: { token: string; fraudHeaders: Record<string, string> },
  nino: string,
  details: { businessName?: string; accountingMethod?: string; tradingStartDate?: string },
) {
  assertSandbox();
  const taxYear = lastEndedTaxYear();
  const start = taxYearStart(taxYear);
  const body = {
    typeOfBusiness: "self-employment",
    tradingType: "Sole trader",
    tradingName: details.businessName || "Sandbox test business",
    firstAccountingPeriodStartDate: start,
    firstAccountingPeriodEndDate: taxYearEnd(taxYear),
    accountingType: details.accountingMethod === "accruals" ? "ACCRUALS" : "CASH",
    commencementDate: details.tradingStartDate && details.tradingStartDate < start ? details.tradingStartDate : start,
    quarterlyTypeChoice: { quarterlyPeriodType: "standard", taxYearOfChoice: taxYear },
    // Test fixture address for the HMRC sandbox only.
    businessAddressLineOne: "1 Sandbox Test Street",
    businessAddressPostcode: "TE1 1ST",
    businessAddressCountryCode: "GB",
  };
  const res = await hmrcRequest<{ businessId: string }>({
    ...hmrc,
    method: "POST",
    version: "1.0",
    path: `/individuals/self-assessment-test-support/business/${encodeURIComponent(nino)}`,
    body,
  });
  return res.data?.businessId ?? null;
}
