import { NextResponse } from "next/server";
import { errorResponse, getUserBusiness, hmrcRouteContext } from "@/lib/hmrc/route-helpers";
import { assertSandbox, createSandboxSelfEmployment } from "@/lib/hmrc/sandbox";
import { writeTrailLog } from "@/lib/trail-log";

// SANDBOX ONLY. Creates a self-employment test business for the signed-in test user.
export async function POST(request: Request) {
  try {
    assertSandbox();
    const ctx = await hmrcRouteContext(request);
    const saved = await getUserBusiness();
    const businessId = await createSandboxSelfEmployment(ctx.hmrc, ctx.nino, saved ?? {});
    await writeTrailLog({ action: "hmrc_sandbox_test_business_created", entity: "business", entityId: businessId ?? undefined });
    return NextResponse.json({ businessId });
  } catch (error) {
    return errorResponse(error);
  }
}
