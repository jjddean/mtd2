import { auth, clerkClient } from "@clerk/nextjs/server";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { api } from "@/convex/_generated/api";
import { getUserConvex } from "@/lib/convex/server";
import { getValidHmrcToken } from "@/lib/auth/hmrc-tokens";
import { HmrcError } from "@/lib/hmrc/client";
import { buildFraudHeaders } from "@/lib/hmrc/fraud-headers";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export async function requireClerkUser() {
  const authState = await auth();
  return authState.userId ?? null;
}

// Fraud prevention headers for an HMRC call: the browser's device values (X-FPH-Context) plus server-side values.
// Returns null when the browser context is missing or unreadable.
export async function requireFphContext(request: Request) {
  const raw = request.headers.get("X-FPH-Context");
  if (!raw) return null;
  let browser: Record<string, string>;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    browser = Object.fromEntries(Object.entries(parsed).filter(([, v]) => typeof v === "string")) as Record<string, string>;
  } catch {
    return null;
  }
  const userId = await requireClerkUser();
  if (!userId) return null;
  return buildFraudHeaders(browser, {
    clientIp: clientPublicIp(request),
    vendorIp: await vendorPublicIp(request),
    userId,
    receivedAt: new Date(),
    multiFactor: await multiFactorUsed(userId),
  });
}

// If this session was verified with a second factor, describe it for Gov-Client-Multi-Factor.
// Clerk reports minutes since the second factor was verified (-1 when none was used).
async function multiFactorUsed(userId: string) {
  const { factorVerificationAge } = await auth();
  const minutes = factorVerificationAge?.[1] ?? -1;
  if (minutes < 0) return null;
  const user = await (await clerkClient()).users.getUser(userId).catch(() => null);
  const type = user?.totpEnabled ? "TOTP" : "AUTH_CODE";
  const salt = process.env.FPH_HASH_SALT ?? "mtd2";
  return {
    type,
    verifiedAt: new Date(Date.now() - minutes * 60_000),
    uniqueReference: createHash("sha256").update(`${salt}:${userId}:${type}`).digest("hex"),
  } as const;
}

// The hosting proxy (Vercel) overwrites X-Forwarded-For, so its first entry is the client's public IP.
function clientPublicIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip")?.trim() || "";
  return isPublicIp(ip) ? ip : null;
}

// HMRC wants public addresses only; loopback and private ranges are not sent.
function isPublicIp(ip: string) {
  const v = isIP(ip);
  if (v === 4) {
    const [a, b] = ip.split(".").map(Number);
    return !(a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127));
  }
  if (v === 6) {
    const lower = ip.toLowerCase();
    if (lower.startsWith("::ffff:")) return isPublicIp(lower.slice(7));
    return !(lower === "::1" || lower === "::" || lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80"));
  }
  return false;
}

// Public IP the browser connected to: configured, or what our host name resolves to.
let cachedVendorIp: { host: string; ip: string | null; at: number } | null = null;
async function vendorPublicIp(request: Request) {
  if (process.env.HMRC_VENDOR_PUBLIC_IP) return process.env.HMRC_VENDOR_PUBLIC_IP;
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(":")[0];
  if (!host || host === "localhost" || isIP(host)) return isPublicIp(host) ? host : null;
  if (cachedVendorIp && cachedVendorIp.host === host && Date.now() - cachedVendorIp.at < 5 * 60_000) return cachedVendorIp.ip;
  const ip = await lookup(host).then((r) => (isPublicIp(r.address) ? r.address : null)).catch(() => null);
  cachedVendorIp = { host, ip, at: Date.now() };
  return ip;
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
  const fraudHeaders = await requireFphContext(request);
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
