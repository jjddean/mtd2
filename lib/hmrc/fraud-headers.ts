// HMRC fraud prevention headers, connection method WEB_APP_VIA_SERVER.
// Spec: https://developer.service.hmrc.gov.uk/guides/fraud-prevention/connection-method/web-app-via-server/
// The browser measures the device values; the server adds everything it knows (IPs, user, vendor).

const enc = (value: unknown) => encodeURIComponent(String(value));

// Headers the browser collects and sends to our server in X-FPH-Context. Nothing else is accepted from the browser.
export const BROWSER_HEADERS = [
  "Gov-Client-Browser-JS-User-Agent",
  "Gov-Client-Device-ID",
  "Gov-Client-Screens",
  "Gov-Client-Timezone",
  "Gov-Client-Window-Size",
] as const;

export type BrowserContext = {
  deviceId: string;
  userAgent: string;
  screenWidth: number;
  screenHeight: number;
  screenScale: number;
  colourDepth: number;
  windowWidth: number;
  windowHeight: number;
  utcOffsetMinutes: number; // minutes east of UTC, e.g. 60 for UTC+01:00
};

export function formatUtcOffset(minutesEast: number) {
  const sign = minutesEast < 0 ? "-" : "+";
  const abs = Math.abs(minutesEast);
  return `UTC${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

export function toBrowserHeaders(c: BrowserContext): Record<string, string> {
  return {
    "Gov-Client-Browser-JS-User-Agent": c.userAgent,
    "Gov-Client-Device-ID": c.deviceId,
    "Gov-Client-Screens": `width=${enc(c.screenWidth)}&height=${enc(c.screenHeight)}&scaling-factor=${enc(c.screenScale)}&colour-depth=${enc(c.colourDepth)}`,
    "Gov-Client-Timezone": formatUtcOffset(c.utcOffsetMinutes),
    "Gov-Client-Window-Size": `width=${enc(c.windowWidth)}&height=${enc(c.windowHeight)}`,
  };
}

export type ServerContext = {
  clientIp: string | null;
  vendorIp: string | null;
  userId: string;
  receivedAt: Date;
  multiFactor?: { type: "TOTP" | "AUTH_CODE" | "OTHER"; verifiedAt: Date; uniqueReference: string } | null;
};

// HMRC wants UTC "yyyy-MM-ddThh:mmZ" for the multi-factor timestamp.
function minuteTimestamp(date: Date) {
  return date.toISOString().slice(0, 16) + "Z";
}

// Builds the full header set from the browser's values plus what the server knows.
// Headers with no collectable value are left out (never sent as placeholders). Currently not collectable:
// Gov-Client-Public-Port (hosting does not expose the client's source port), Gov-Client-Multi-Factor (only when the
// user signed in with a second factor), Gov-Vendor-License-IDs (no licences). HMRC requires us to tell them why before omitting these.
export function buildFraudHeaders(browser: Record<string, string>, server: ServerContext): Record<string, string> {
  const headers: Record<string, string> = {
    "Gov-Client-Connection-Method": "WEB_APP_VIA_SERVER",
    "Gov-Client-Public-IP-Timestamp": server.receivedAt.toISOString(),
    "Gov-Client-User-IDs": `mtd2=${enc(server.userId)}`,
    "Gov-Vendor-Product-Name": enc("MTD2"),
    "Gov-Vendor-Version": `mtd2=${enc(process.env.npm_package_version ?? "0.1.0")}`,
  };
  for (const key of BROWSER_HEADERS) {
    const value = browser[key];
    if (typeof value === "string" && value.trim()) headers[key] = value;
  }
  if (server.multiFactor) {
    const mf = server.multiFactor;
    headers["Gov-Client-Multi-Factor"] =
      `type=${enc(mf.type)}&timestamp=${enc(minuteTimestamp(mf.verifiedAt))}&unique-reference=${enc(mf.uniqueReference)}`;
  }
  if (server.clientIp) headers["Gov-Client-Public-IP"] = server.clientIp;
  if (server.vendorIp) headers["Gov-Vendor-Public-IP"] = server.vendorIp;
  if (server.clientIp && server.vendorIp) {
    headers["Gov-Vendor-Forwarded"] = `by=${enc(server.vendorIp)}&for=${enc(server.clientIp)}`;
  }
  return headers;
}
