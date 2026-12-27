import { NextResponse } from "next/server";
import { requireClerkUser, requireFphContext } from "@/lib/hmrc/route-helpers";
import { writeTrailLog } from "@/lib/trail-log";
import { getValidHmrcToken } from "@/lib/auth/hmrc-tokens";
import { getEnvironment, getHmrcBaseUrl } from "@/lib/hmrc/client";
import { withConnectRetry } from "@/lib/net/retry";

// All 16 headers HMRC requires for WEB_APP_VIA_SERVER.
const REQUIRED = [
  "Gov-Client-Connection-Method",
  "Gov-Client-Browser-JS-User-Agent",
  "Gov-Client-Device-ID",
  "Gov-Client-Multi-Factor",
  "Gov-Client-Public-IP",
  "Gov-Client-Public-IP-Timestamp",
  "Gov-Client-Public-Port",
  "Gov-Client-Screens",
  "Gov-Client-Timezone",
  "Gov-Client-User-IDs",
  "Gov-Client-Window-Size",
  "Gov-Vendor-Forwarded",
  "Gov-Vendor-License-IDs",
  "Gov-Vendor-Product-Name",
  "Gov-Vendor-Public-IP",
  "Gov-Vendor-Version",
];

// Shows the fraud prevention headers this request would send, which are missing, and (sandbox only) HMRC's
// verdict from the Test Fraud Prevention Headers API.
export async function POST(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const headers = await requireFphContext(request);
  if (!headers) {
    return NextResponse.json({ error: "Missing X-FPH-Context" }, { status: 400 });
  }
  const missing = REQUIRED.filter((key) => !headers[key]);
  let hmrc: unknown = null;
  if (getEnvironment() === "sandbox") {
    try {
      const token = await getValidHmrcToken();
      const res = await withConnectRetry(() =>
        fetch(`${getHmrcBaseUrl()}/test/fraud-prevention-headers/validate`, {
          headers: { ...headers, Accept: "application/vnd.hmrc.1.0+json", Authorization: `Bearer ${token}` },
          cache: "no-store",
        }),
      );
      const text = await res.text();
      let body: unknown = text;
      try {
        body = JSON.parse(text);
      } catch {}
      hmrc = { status: res.status, body };
    } catch (error) {
      hmrc = { error: error instanceof Error ? error.message : "HMRC validator call failed" };
    }
  }
  await writeTrailLog({
    clerkUserId: userId,
    action: "fph_validated",
    entity: "fph",
    meta: { valid: missing.length === 0, missingCount: missing.length },
  });
  return NextResponse.json({ valid: missing.length === 0, missing, headers, hmrc });
}
