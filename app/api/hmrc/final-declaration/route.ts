import { NextResponse } from "next/server";
import { api } from "@/convex/_generated/api";
import { getUserConvex } from "@/lib/convex/server";
import { submitFinalDeclaration } from "@/lib/hmrc/api";
import { errorResponse, hmrcRouteContext, RouteError } from "@/lib/hmrc/route-helpers";
import { isTaxYear } from "@/lib/hmrc/tax-periods";
import { writeTrailLog } from "@/lib/trail-log";
import { assertSandbox } from "@/lib/hmrc/sandbox";

// Final declaration against an intent-to-finalise calculation the user has reviewed.
export async function POST(request: Request) {
  try {
    assertSandbox(); // year-end is not part of the in-year product: sandbox only
    const ctx = await hmrcRouteContext(request);
    const body = await request.json().catch(() => ({}));
    const taxYear = String(body?.taxYear ?? "");
    const calculationId = String(body?.calculationId ?? "");
    if (!isTaxYear(taxYear) || !calculationId) {
      throw new RouteError(400, "INVALID_REQUEST", "taxYear and calculationId are required");
    }
    if (body?.declarationAccepted !== true) {
      throw new RouteError(400, "DECLARATION_REQUIRED", "The declaration must be accepted");
    }
    const result = await submitFinalDeclaration(ctx.hmrc, ctx.nino, taxYear, calculationId);
    const convex = await getUserConvex();
    await convex.mutation(api.periods.upsertPeriod, {
      businessId: ctx.businessId ?? undefined,
      periodKey: `${taxYear}-FD`,
      taxYear,
      period: "FINAL_DECLARATION",
      status: "submitted",
      hmrcReference: result.correlationId ?? undefined,
      payload: { calculationId },
    });
    await writeTrailLog({ action: "hmrc_final_declaration_submitted", entity: "period", entityId: `${taxYear}-FD`, meta: { calculationId, correlationId: result.correlationId } });
    return NextResponse.json({ ok: true, correlationId: result.correlationId });
  } catch (error) {
    return errorResponse(error);
  }
}
