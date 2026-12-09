import { api } from "@/convex/_generated/api";
import { getUserConvex } from "@/lib/convex/server";
import { exchangeToken, refreshToken } from "@/lib/hmrc/client";
import { decryptToken, encryptToken } from "@/lib/auth/token-crypto";

export const HMRC_OAUTH_STATE_COOKIE = "hmrc_oauth_state";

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

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  token_type?: string;
  scope?: string;
  expires_in?: number | string;
};

async function saveTokens(token: TokenResponse, previousRefresh?: string, previousScope?: string) {
  const refresh = token.refresh_token ?? previousRefresh;
  if (!token.access_token || !refresh) {
    throw new Error("HMRC token response missing access or refresh token");
  }
  const expiresAt = Date.now() + Number(token.expires_in ?? 0) * 1000;
  const convex = await getUserConvex();
  await convex.mutation(api.hmrcTokens.upsertTokens, {
    accessToken: encryptToken(token.access_token),
    refreshToken: encryptToken(refresh),
    tokenType: token.token_type ?? "Bearer",
    scope: token.scope ?? previousScope,
    expiresAt,
  });
  return expiresAt;
}

export class CallbackStepError extends Error {
  constructor(public stage: "exchange" | "save", public detail: string) {
    super(`${stage}: ${detail}`);
  }
}

export async function handleHmrcCallback(code: string) {
  let token: TokenResponse;
  try {
    token = (await exchangeToken(code)) as TokenResponse;
  } catch (error) {
    const e = error as { status?: number; code?: string; message?: string };
    throw new CallbackStepError("exchange", `${e.status ?? ""} ${e.code ?? ""} ${e.message ?? ""}`.trim());
  }
  try {
    await saveTokens(token);
  } catch (error) {
    throw new CallbackStepError("save", error instanceof Error ? error.message : "unknown");
  }
  return token;
}

async function loadTokens() {
  const convex = await getUserConvex();
  const record = await convex.query(api.hmrcTokens.getTokens, {});
  if (!record) {
    return null;
  }
  return {
    ...record,
    accessToken: decryptToken(record.accessToken),
    refreshToken: decryptToken(record.refreshToken),
  };
}

async function loadFreshTokens() {
  const record = await loadTokens();
  if (!record) {
    return null;
  }
  if (record.expiresAt - Date.now() >= 5 * 60 * 1000) {
    return { accessToken: record.accessToken, expiresAt: record.expiresAt, scope: record.scope ?? "" };
  }
  const refreshed = (await refreshToken(record.refreshToken)) as TokenResponse;
  const expiresAt = await saveTokens(refreshed, record.refreshToken, record.scope);
  return { accessToken: refreshed.access_token, expiresAt, scope: refreshed.scope ?? record.scope ?? "" };
}

export async function getValidHmrcToken() {
  const tokens = await loadFreshTokens();
  if (!tokens) {
    throw new Error("HMRC token not found");
  }
  return tokens.accessToken;
}

export async function getHmrcTokenStatus() {
  const tokens = await loadFreshTokens();
  if (!tokens) {
    return null;
  }
  return { expiresAt: tokens.expiresAt, scope: tokens.scope };
}

export async function disconnectHmrc() {
  const convex = await getUserConvex();
  return await convex.mutation(api.hmrcTokens.clearTokens, {});
}
