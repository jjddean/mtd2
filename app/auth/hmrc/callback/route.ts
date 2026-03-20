import { NextResponse } from "next/server";
import { requireClerkUser } from "@/lib/hmrc/route-helpers";
import { handleHmrcCallback } from "@/lib/auth/hmrc-tokens";
import { writeTrailLog } from "@/lib/trail-log";

export async function GET(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(new URL("/dashboard/settings?hmrc=missing-code", request.url));
  }
  await handleHmrcCallback(userId, code);
  await writeTrailLog({
    clerkUserId: userId,
    action: "hmrc_callback_completed",
    entity: "hmrc_token",
  });
  return NextResponse.redirect(new URL("/dashboard/onboarding?hmrc=connected", request.url));
}
