import { NextResponse } from "next/server";
import { requireClerkUser, requireFphContext } from "@/lib/hmrc/route-helpers";
import { writeTrailLog } from "@/lib/trail-log";

export async function POST(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const context = requireFphContext(request);
  if (!context) {
    return NextResponse.json({ error: "Missing X-FPH-Context" }, { status: 400 });
  }
  const body = await request.json();
  const headers = body?.headers as Record<string, string> | undefined;
  if (!headers) {
    return NextResponse.json({ valid: false, missing: ["headers"] }, { status: 400 });
  }
  const required = [
    "Gov-Client-Connection-Method",
    "Gov-Client-Device-ID",
    "Gov-Client-Public-IP",
    "Gov-Client-Timezone",
    "Gov-Vendor-Version",
  ];
  const missing = required.filter((key) => !headers[key]);
  await writeTrailLog({
    clerkUserId: userId,
    action: "fph_validated",
    entity: "fph",
    meta: { valid: missing.length === 0, missingCount: missing.length },
  });
  return NextResponse.json({ valid: missing.length === 0, missing });
}
