import { NextResponse } from "next/server";
import { listBusinesses } from "@/lib/hmrc/api";
import { errorResponse, hmrcRouteContext } from "@/lib/hmrc/route-helpers";
import { writeTrailLog } from "@/lib/trail-log";

// Lists the HMRC income sources for the signed-in user's saved NINO.
export async function GET(request: Request) {
  try {
    const ctx = await hmrcRouteContext(request);
    const businesses = await listBusinesses(ctx.hmrc, ctx.nino);
    await writeTrailLog({ action: "hmrc_businesses_listed", entity: "business", meta: { count: businesses.length } });
    return NextResponse.json({ businesses });
  } catch (error) {
    return errorResponse(error);
  }
}
