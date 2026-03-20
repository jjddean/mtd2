import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { exchangeToken, refreshToken } from "@/lib/hmrc/client";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL ?? "");

export function buildHmrcAuthorizeUrl(state: string) {
  const base = process.env.HMRC_ENVIRONMENT === "production"
    ? "https://www.tax.service.gov.uk/oauth/authorize"
    : "https://test-www.tax.service.gov.uk/oauth/authorize";
  const url = new URL(base);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", process.env.HMRC_CLIENT_ID ?? "");
  url.searchParams.set("redirect_uri", process.env.HMRC_REDIRECT_URI ?? "");
  url.searchParams.set("scope", "read:self-assessment write:self-assessment");
  url.searchParams.set("state", state);
  return url.toString();
}

export async function handleHmrcCallback(clerkUserId: string, code: string) {
  const token = await exchangeToken(code);
  await convex.mutation(api.hmrcTokens.upsertTokens, {
    clerkUserId,
    accessToken: token.access_token,
    refreshToken: token.refresh_token,
    tokenType: token.token_type ?? "Bearer",
    scope: token.scope,
    expiresAt: Date.now() + Number(token.expires_in ?? 0) * 1000,
  });
  return token;
}

export async function getValidHmrcToken(clerkUserId: string) {
  const record = await convex.query(api.hmrcTokens.getTokens, { clerkUserId });
  if (!record) {
    throw new Error("HMRC token not found");
  }
  const shouldRefresh = record.expiresAt - Date.now() < 5 * 60 * 1000;
  if (!shouldRefresh) {
    return record.accessToken;
  }
  const refreshed = await refreshToken(record.refreshToken);
  await convex.mutation(api.hmrcTokens.upsertTokens, {
    clerkUserId,
    accessToken: refreshed.access_token,
    refreshToken: refreshed.refresh_token ?? record.refreshToken,
    tokenType: refreshed.token_type ?? record.tokenType,
    scope: refreshed.scope ?? record.scope,
    expiresAt: Date.now() + Number(refreshed.expires_in ?? 0) * 1000,
  });
  return refreshed.access_token;
}

export async function disconnectHmrc(clerkUserId: string) {
  return await convex.mutation(api.hmrcTokens.clearTokens, { clerkUserId });
}

export async function getHmrcTokenStatus(clerkUserId: string) {
  const record = await convex.query(api.hmrcTokens.getTokens, { clerkUserId });
  if (!record) {
    return null;
  }
  const shouldRefresh = record.expiresAt - Date.now() < 5 * 60 * 1000;
  if (!shouldRefresh) {
    return {
      expiresAt: record.expiresAt,
      scope: record.scope ?? "",
    };
  }
  const refreshed = await refreshToken(record.refreshToken);
  const expiresAt = Date.now() + Number(refreshed.expires_in ?? 0) * 1000;
  await convex.mutation(api.hmrcTokens.upsertTokens, {
    clerkUserId,
    accessToken: refreshed.access_token,
    refreshToken: refreshed.refresh_token ?? record.refreshToken,
    tokenType: refreshed.token_type ?? record.tokenType,
    scope: refreshed.scope ?? record.scope,
    expiresAt,
  });
  return {
    expiresAt,
    scope: refreshed.scope ?? record.scope ?? "",
  };
}
