import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { timingSafeEqual } from "crypto";
import { requireClerkUser } from "@/lib/hmrc/route-helpers";
import { CallbackStepError, HMRC_OAUTH_STATE_COOKIE, handleHmrcCallback } from "@/lib/auth/hmrc-tokens";
import { writeTrailLog } from "@/lib/trail-log";

function statesMatch(expected: string | undefined, received: string | null) {
  if (!expected || !received) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }
  const { searchParams } = new URL(request.url);
  const cookieStore = await cookies();
  const expectedState = cookieStore.get(HMRC_OAUTH_STATE_COOKIE)?.value;
  cookieStore.delete(HMRC_OAUTH_STATE_COOKIE);

  if (!statesMatch(expectedState, searchParams.get("state"))) {
    console.error(`[hmrc callback] state mismatch (cookie present: ${Boolean(expectedState)})`);
    await writeTrailLog({ action: "hmrc_callback_rejected", entity: "hmrc_token", meta: { reason: "state", cookiePresent: Boolean(expectedState) } });
    return NextResponse.redirect(new URL("/dashboard/sandbox?hmrc=invalid-state", request.url));
  }
  if (searchParams.get("error")) {
    return NextResponse.redirect(new URL("/dashboard/settings?hmrc=denied", request.url));
  }
  const code = searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(new URL("/dashboard/settings?hmrc=missing-code", request.url));
  }
  try {
    await handleHmrcCallback(code);
  } catch (error) {
    const stage = error instanceof CallbackStepError ? error.stage : "unknown";
    const detail = error instanceof CallbackStepError ? error.detail : error instanceof Error ? error.message : "unknown";
    console.error(`[hmrc callback] ${stage} failed: ${detail}`);
    await writeTrailLog({ action: "hmrc_callback_failed", entity: "hmrc_token", meta: { stage, detail } });
    const target = new URL("/dashboard/sandbox", request.url);
    target.searchParams.set("hmrc", `${stage}-failed`);
    target.searchParams.set("reason", detail.slice(0, 200));
    return NextResponse.redirect(target);
  }
  await writeTrailLog({ action: "hmrc_callback_completed", entity: "hmrc_token" });
  return NextResponse.redirect(new URL("/dashboard/sandbox?hmrc=connected", request.url));
}
