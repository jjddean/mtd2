import { auth } from "@clerk/nextjs/server";
import { ConvexHttpClient } from "convex/browser";
import { withConnectRetry } from "@/lib/net/retry";

function isClerkNetworkError(error: unknown) {
  const e = error as { clerkError?: boolean; status?: number } | null;
  return Boolean(e?.clerkError) && e?.status === undefined;
}

// Server-side Convex client that retries calls whose connection was never made.
class RetryingConvexHttpClient extends ConvexHttpClient {
  query: ConvexHttpClient["query"] = (...args) => withConnectRetry(() => super.query(...args));
  mutation: ConvexHttpClient["mutation"] = (...args) => withConnectRetry(() => super.mutation(...args));
  action: ConvexHttpClient["action"] = (...args) => withConnectRetry(() => super.action(...args));
}

// Convex client authenticated as the current Clerk user (JWT template "convex").
// Convex functions derive the user from this token, never from arguments.
export async function getUserConvex() {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) {
    throw new Error("NEXT_PUBLIC_CONVEX_URL not set");
  }
  const { getToken } = await auth();
  // A Clerk error with no HTTP status means the request to Clerk never got a response (network); retry those.
  const token = await withConnectRetry(() => getToken({ template: "convex" }), 3, 500, isClerkNetworkError);
  if (!token) {
    throw new Error("No Convex auth token for current user");
  }
  const client = new RetryingConvexHttpClient(url);
  client.setAuth(token);
  return client;
}
