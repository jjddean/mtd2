import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { api } from "@/convex/_generated/api";
import { getUserConvex } from "@/lib/convex/server";
import { getValidHmrcToken } from "@/lib/auth/hmrc-tokens";
import { HmrcError } from "@/lib/hmrc/client";

export async function requireClerkUser() {
  const authState = await auth();
  return authState.userId ?? null;
}

// Client-collected fraud prevention data. Only Gov-* headers with string values are forwarded to HMRC.
export function requireFphContext(request: Request) {
  const raw = request.headers.get("X-FPH-Context");
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const headers: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (/^Gov-[A-Za-z-]+$/.test(key) && typeof value === "string") {
        headers[key] = value;
      }
    }
    return headers;
  } catch {
    return null;
  }
}

export class RouteError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export async function getUserBusiness() {
  const convex = await getUserConvex();
  const businesses = await convex.query(api.businesses.listByClerk, {});
  return businesses[0] ?? null;
}

// Everything an HMRC route needs: signed-in user, fraud headers, HMRC token, saved business identifiers.
export async function hmrcRouteContext(request: Request, opts: { requireBusinessId?: boolean } = {}) {
  const userId = await requireClerkUser();
  if (!userId) {
    throw new RouteError(401, "UNAUTHORIZED", "Sign in required");
  }
  const fraudHeaders = requireFphContext(request);
  if (!fraudHeaders) {
    throw new RouteError(400, "MISSING_FPH", "Missing X-FPH-Context");
  }
  const business = await getUserBusiness();
  if (!business?.nino) {
    throw new RouteError(409, "ONBOARDING_INCOMPLETE", "Save your NINO in onboarding first");
  }
  if (opts.requireBusinessId && !business.businessId) {
    throw new RouteError(409, "BUSINESS_ID_MISSING", "Select your HMRC business in onboarding first");
  }
  let token: string;
  try {
    token = await getValidHmrcToken();
  } catch {
    throw new RouteError(409, "HMRC_NOT_CONNECTED", "Connect to HMRC in Settings first");
  }
  return {
    userId,
    nino: business.nino,
    businessId: business.businessId ?? null,
    hmrc: { token, fraudHeaders },
  };
}

export function errorResponse(error: unknown) {
  if (error instanceof RouteError) {
    return NextResponse.json({ error: { code: error.code, message: error.message } }, { status: error.status });
  }
  if (error instanceof HmrcError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message, errors: error.errors, source: "HMRC" } },
      { status: error.status >= 500 ? 502 : error.status },
    );
  }
  console.error("[hmrc route] unexpected error", error);
  return NextResponse.json({ error: { code: "INTERNAL", message: "Unexpected error" } }, { status: 500 });
}
