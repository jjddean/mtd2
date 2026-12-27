import { withConnectRetry } from "@/lib/net/retry";

export type HmrcEnvironment = "sandbox" | "production";

const HMRC_BASE = {
  sandbox: "https://test-api.service.hmrc.gov.uk",
  production: "https://api.service.hmrc.gov.uk",
} as const;

export function getEnvironment(): HmrcEnvironment {
  return process.env.HMRC_ENVIRONMENT === "production" ? "production" : "sandbox";
}

export function getHmrcBaseUrl() {
  return HMRC_BASE[getEnvironment()];
}

export class HmrcError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public errors: Array<{ code: string; message: string }> = [],
  ) {
    super(message);
  }
}

type HmrcRequest = {
  method: "GET" | "POST" | "PUT" | "DELETE";
  path: string;
  version: string; // e.g. "5.0" -> Accept: application/vnd.hmrc.5.0+json
  token: string;
  fraudHeaders: Record<string, string>;
  body?: unknown;
  // Sandbox only; ignored in production. Only send where the endpoint documents the scenario.
  testScenario?: string;
};

export type HmrcResponse<T> = { status: number; data: T | null; correlationId: string | null };

export async function hmrcRequest<T = unknown>(req: HmrcRequest): Promise<HmrcResponse<T>> {
  const headers: Record<string, string> = {
    ...req.fraudHeaders,
    Accept: `application/vnd.hmrc.${req.version}+json`,
    Authorization: `Bearer ${req.token}`,
  };
  if (req.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (getEnvironment() === "sandbox" && req.testScenario) {
    headers["Gov-Test-Scenario"] = req.testScenario;
  }
  const response = await withConnectRetry(() =>
    fetch(`${getHmrcBaseUrl()}${req.path}`, {
      method: req.method,
      headers,
      body: req.body === undefined ? undefined : JSON.stringify(req.body),
      cache: "no-store",
    }),
  );
  const correlationId = response.headers.get("X-CorrelationId");
  const text = await response.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }
  if (!response.ok) {
    const err = (json ?? {}) as { code?: string; message?: string; errors?: Array<{ code: string; message: string }> };
    throw new HmrcError(response.status, err.code ?? `HTTP_${response.status}`, err.message ?? "HMRC request failed", err.errors ?? []);
  }
  return { status: response.status, data: json as T | null, correlationId };
}

async function tokenRequest(params: Record<string, string>) {
  const body = new URLSearchParams({
    client_id: process.env.HMRC_CLIENT_ID ?? "",
    client_secret: process.env.HMRC_CLIENT_SECRET ?? "",
    ...params,
  }).toString();
  const response = await withConnectRetry(() =>
    fetch(`${getHmrcBaseUrl()}/oauth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
    }),
  );
  if (!response.ok) {
    // OAuth error bodies carry only error codes/descriptions, never credentials.
    const err = (await response.json().catch(() => ({}))) as { error?: string; error_description?: string };
    throw new HmrcError(response.status, err.error ?? "TOKEN_ERROR", err.error_description ?? `HMRC token request failed (${response.status})`);
  }
  return await response.json();
}

export async function exchangeToken(code: string) {
  return await tokenRequest({
    grant_type: "authorization_code",
    redirect_uri: process.env.HMRC_REDIRECT_URI ?? "",
    code,
  });
}

export async function refreshToken(refreshTokenValue: string) {
  return await tokenRequest({ grant_type: "refresh_token", refresh_token: refreshTokenValue });
}
