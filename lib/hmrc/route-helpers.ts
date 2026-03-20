import { auth } from "@clerk/nextjs/server";

export async function requireClerkUser() {
  const authState = await auth();
  return authState.userId ?? null;
}

export function requireFphContext(request: Request) {
  const raw = request.headers.get("X-FPH-Context");
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed;
  } catch {
    return null;
  }
}
