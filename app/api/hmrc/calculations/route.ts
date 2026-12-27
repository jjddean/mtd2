import { NextResponse } from "next/server";
import { retrieveCalculation, triggerCalculation, type TriggerCalculationType } from "@/lib/hmrc/api";
import { errorResponse, hmrcRouteContext, RouteError } from "@/lib/hmrc/route-helpers";
import { isTaxYear } from "@/lib/hmrc/tax-periods";
import { writeTrailLog } from "@/lib/trail-log";
import { getEnvironment } from "@/lib/hmrc/client";

const TYPES: TriggerCalculationType[] = ["in-year", "intent-to-finalise", "intent-to-amend"];

// Trigger a calculation. HMRC processes it asynchronously; poll GET with the returned calculationId.
export async function POST(request: Request) {
  try {
    const ctx = await hmrcRouteContext(request);
    const body = await request.json().catch(() => ({}));
    const taxYear = String(body?.taxYear ?? "");
    const calculationType = String(body?.calculationType ?? "") as TriggerCalculationType;
    if (!isTaxYear(taxYear) || !TYPES.includes(calculationType)) {
      throw new RouteError(400, "INVALID_REQUEST", `taxYear and calculationType (${TYPES.join(", ")}) are required`);
    }
    if (calculationType !== "in-year" && getEnvironment() === "production") {
      throw new RouteError(404, "NOT_FOUND", "Not available"); // year-end calculations are sandbox only
    }
    const calculationId = await triggerCalculation(ctx.hmrc, ctx.nino, taxYear, calculationType);
    await writeTrailLog({ action: "hmrc_calculation_triggered", entity: "calculation", entityId: calculationId, meta: { taxYear, calculationType } });
    return NextResponse.json({ calculationId });
  } catch (error) {
    return errorResponse(error);
  }
}

type Calc = {
  metadata?: { calculationId?: string; calculationType?: string; calculationTimestamp?: string };
  calculation?: {
    taxCalculation?: {
      incomeTax?: { totalTaxableIncome?: number; totalIncomeTaxDue?: number };
      nics?: { class2Nics?: { amount?: number }; class4Nics?: { totalAmount?: number }; totalNic?: number };
      totalIncomeTaxAndNicsDue?: number;
    };
  };
};

// Retrieve a calculation. Returns 404 from HMRC until processing completes ("pending": true here).
export async function GET(request: Request) {
  try {
    const ctx = await hmrcRouteContext(request);
    const { searchParams } = new URL(request.url);
    const taxYear = searchParams.get("taxYear") ?? "";
    const calculationId = searchParams.get("calculationId") ?? "";
    if (!isTaxYear(taxYear) || !calculationId) {
      throw new RouteError(400, "INVALID_REQUEST", "taxYear and calculationId are required");
    }
    let data: Calc | null;
    try {
      data = (await retrieveCalculation(ctx.hmrc, ctx.nino, taxYear, calculationId)) as Calc | null;
    } catch (error) {
      if (error instanceof Error && "status" in error && (error as { status: number }).status === 404) {
        return NextResponse.json({ pending: true });
      }
      throw error;
    }
    const tax = data?.calculation?.taxCalculation;
    // Only values HMRC returned; missing values stay null (never substituted).
    return NextResponse.json({
      pending: false,
      calculationId: data?.metadata?.calculationId ?? calculationId,
      calculationType: data?.metadata?.calculationType ?? null,
      calculationTimestamp: data?.metadata?.calculationTimestamp ?? null,
      totalTaxableIncome: tax?.incomeTax?.totalTaxableIncome ?? null,
      incomeTax: tax?.incomeTax?.totalIncomeTaxDue ?? null,
      class2Nic: tax?.nics?.class2Nics?.amount ?? null,
      class4Nic: tax?.nics?.class4Nics?.totalAmount ?? null,
      totalIncomeTaxAndNicsDue: tax?.totalIncomeTaxAndNicsDue ?? null,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
