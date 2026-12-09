import { NextResponse } from "next/server";
import { requireClerkUser } from "@/lib/hmrc/route-helpers";
import { HMRC_OAUTH_STATE_COOKIE, buildHmrcAuthorizeUrl } from "@/lib/auth/hmrc-tokens";

// Starts HMRC OAuth: issues a one-time state bound to this browser, then redirects to HMRC.
export async function GET(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }
  const state = crypto.randomUUID();
  const response = NextResponse.redirect(buildHmrcAuthorizeUrl(state));
  response.cookies.set(HMRC_OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/auth/hmrc",
    maxAge: 10 * 60,
  });
  return response;
}
