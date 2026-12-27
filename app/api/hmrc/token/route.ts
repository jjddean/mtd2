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
  const fraudHeaders = await requireFphContext(request);
  if (!fraudHeaders) {
    return NextResponse.json({ error: "Missing X-FPH-Context" }, { status: 400 });
  }
  let status: Awaited<ReturnType<typeof getHmrcTokenStatus>> = null;
  try {
    status = await getHmrcTokenStatus();
  } catch {
    status = null;
  }
  const environment = getEnvironment();
  // Sandbox only: hand the saved test user's public identifiers to the UI. Never the password.
  const sandboxTestUser =
    environment === "sandbox" && process.env.HMRC_SANDBOX_TEST_NINO
      ? { nino: process.env.HMRC_SANDBOX_TEST_NINO, userId: process.env.HMRC_SANDBOX_TEST_USER_ID ?? null }
      : null;
  if (status) {
    return NextResponse.json({ connected: true, environment, expiresAt: status.expiresAt, scope: status.scope, sandboxTestUser });
  }
  return NextResponse.json({ connected: false, environment, authorizeUrl: "/auth/hmrc/start", sandboxTestUser });
}

export async function DELETE(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const fraudHeaders = await requireFphContext(request);
  if (!fraudHeaders) {
    return NextResponse.json({ error: "Missing X-FPH-Context" }, { status: 400 });
  }
  await disconnectHmrc();
  await writeTrailLog({ action: "hmrc_token_disconnected", entity: "hmrc_token" });
  return NextResponse.json({ ok: true });
}
