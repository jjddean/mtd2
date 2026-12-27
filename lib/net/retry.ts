// Retries an outbound call only when the connection was never made, so the request
// cannot have reached the server and retrying cannot submit anything twice.
const CONNECT_ERROR_CODES = new Set([
  "UND_ERR_CONNECT_TIMEOUT",
  "ECONNREFUSED",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ENETUNREACH",
  "EHOSTUNREACH",
]);

export function isConnectError(error: unknown): boolean {
  const cause = (error as { cause?: { code?: string } } | null)?.cause;
  return typeof cause?.code === "string" && CONNECT_ERROR_CODES.has(cause.code);
}

export async function withConnectRetry<T>(
  fn: () => Promise<T>,
  attempts = 3,
  delayMs = 500,
  shouldRetry: (error: unknown) => boolean = isConnectError,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= attempts || !shouldRetry(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
    }
  }
}
