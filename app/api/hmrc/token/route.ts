import { NextResponse } from "next/server";
import { buildHmrcAuthorizeUrl, disconnectHmrc, getHmrcTokenStatus, getValidHmrcToken, handleHmrcCallback } from "@/lib/auth/hmrc-tokens";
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
  try {
    const token = await getValidHmrcToken(userId);
    const status = await getHmrcTokenStatus(userId);
    await writeTrailLog({
      clerkUserId: userId,
      action: "hmrc_token_status_checked",
      entity: "hmrc_token",
      meta: { connected: true },
    });
    return NextResponse.json({
      connected: true,
      token: token.slice(0, 8),
      expiresAt: status?.expiresAt ?? null,
      scope: status?.scope ?? "",
    });
  } catch {
    const state = crypto.randomUUID();
    await writeTrailLog({
      clerkUserId: userId,
      action: "hmrc_token_status_checked",
      entity: "hmrc_token",
      meta: { connected: false },
    });
    return NextResponse.json({ connected: false, authorizeUrl: buildHmrcAuthorizeUrl(state) });
  }
}

export async function POST(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const fraudHeaders = requireFphContext(request);
  if (!fraudHeaders) {
    return NextResponse.json({ error: "Missing X-FPH-Context" }, { status: 400 });
  }
  const body = await request.json();
  if (!body.code) {
    return NextResponse.json({ error: "Missing code" }, { status: 400 });
  }
  const token = await handleHmrcCallback(userId, String(body.code));
  await writeTrailLog({
    clerkUserId: userId,
    action: "hmrc_token_saved",
    entity: "hmrc_token",
  });
  return NextResponse.json({ ok: true, expiresIn: token.expires_in });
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
  await disconnectHmrc(userId);
  await writeTrailLog({
    clerkUserId: userId,
    action: "hmrc_token_disconnected",
    entity: "hmrc_token",
  });
  return NextResponse.json({ ok: true });
}
