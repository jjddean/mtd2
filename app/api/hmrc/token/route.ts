import { NextResponse } from "next/server";
import { disconnectHmrc, getHmrcTokenStatus } from "@/lib/auth/hmrc-tokens";
import { getEnvironment } from "@/lib/hmrc/client";
import { requireClerkUser, requireFphContext } from "@/lib/hmrc/route-helpers";
import { writeTrailLog } from "@/lib/trail-log";

export async function GET(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const fraudHeaders = requireFphContext(request);
  if (!fraudHeaders) {
    return NextResponse.json({ error: "Missing X-FPH-Context" }, { status: 400 });
  }
  let status: Awaited<ReturnType<typeof getHmrcTokenStatus>> = null;
  try {
    status = await getHmrcTokenStatus();
  } catch {
    status = null;
  }
  await writeTrailLog({
    action: "hmrc_token_status_checked",
    entity: "hmrc_token",
    meta: { connected: Boolean(status) },
  });
  if (status) {
    return NextResponse.json({ connected: true, environment: getEnvironment(), expiresAt: status.expiresAt, scope: status.scope });
  }
  return NextResponse.json({ connected: false, environment: getEnvironment(), authorizeUrl: "/auth/hmrc/start" });
}

export async function DELETE(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const fraudHeaders = requireFphContext(request);
  if (!fraudHeaders) {
    return NextResponse.json({ error: "Missing X-FPH-Context" }, { status: 400 });
  }
  await disconnectHmrc();
  await writeTrailLog({ action: "hmrc_token_disconnected", entity: "hmrc_token" });
  return NextResponse.json({ ok: true });
}
