import { auth } from "@clerk/nextjs/server";
import { ConvexHttpClient } from "convex/browser";

// Convex client authenticated as the current Clerk user (JWT template "convex").
// Convex functions derive the user from this token, never from arguments.
export async function getUserConvex() {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) {
    throw new Error("NEXT_PUBLIC_CONVEX_URL not set");
  }
  const { getToken } = await auth();
  const token = await getToken({ template: "convex" });
  if (!token) {
    throw new Error("No Convex auth token for current user");
  }
  const client = new ConvexHttpClient(url);
  client.setAuth(token);
  return client;
}
