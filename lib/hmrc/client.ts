export type HmrcEnvironment = "sandbox" | "production";

const HMRC_BASE = {
  sandbox: "https://test-api.service.hmrc.gov.uk",
  production: "https://api.service.hmrc.gov.uk",
} as const;

function getEnvironment(): HmrcEnvironment {
  return process.env.HMRC_ENVIRONMENT === "production" ? "production" : "sandbox";
}

export function getHmrcBaseUrl() {
  return HMRC_BASE[getEnvironment()];
}

export function buildHmrcHeaders(token: string, extra?: Record<string, string>) {
  const env = getEnvironment();
  const headers: Record<string, string> = {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  };
  if (env === "sandbox") {
    headers["Gov-Test-Scenario"] = "STATEFUL";
  }
  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      headers[key] = value;
    }
  }
  return headers;
}

export async function hmrcFetch(path: string, init: RequestInit = {}) {
  const baseUrl = getHmrcBaseUrl();
  const response = await fetch(`${baseUrl}${path}`, init);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`HMRC ${response.status}: ${text}`);
  }
  if (response.status === 204) {
    return null;
  }
  return await response.json();
}

export async function exchangeToken(code: string) {
  const baseUrl = getHmrcBaseUrl();
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: process.env.HMRC_CLIENT_ID ?? "",
    client_secret: process.env.HMRC_CLIENT_SECRET ?? "",
    redirect_uri: process.env.HMRC_REDIRECT_URI ?? "",
    code,
  });
  const response = await fetch(`${baseUrl}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  if (!response.ok) {
    throw new Error(`Token exchange failed: ${response.status}`);
  }
  return await response.json();
}

export async function refreshToken(refreshTokenValue: string) {
  const baseUrl = getHmrcBaseUrl();
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: process.env.HMRC_CLIENT_ID ?? "",
    client_secret: process.env.HMRC_CLIENT_SECRET ?? "",
    refresh_token: refreshTokenValue,
  });
  const response = await fetch(`${baseUrl}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  if (!response.ok) {
    throw new Error(`Token refresh failed: ${response.status}`);
  }
  return await response.json();
}
