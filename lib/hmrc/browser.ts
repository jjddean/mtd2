"use client"

// Browser-side helper for the app's /api/hmrc/* routes. Always sends fraud-prevention context
// and normalises errors to a single message string.
export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; code: string; message: string };

export async function callHmrcRoute<T>(
  path: string,
  getHeaders: () => Record<string, string>,
  init: { method?: string; body?: unknown } = {},
): Promise<ApiResult<T>> {
  const response = await fetch(path, {
    method: init.method ?? "GET",
    headers: {
      "X-FPH-Context": JSON.stringify(getHeaders()),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  })
  const json = await response.json().catch(() => null)
  if (!response.ok) {
    const err = json?.error ?? {}
    const detail = Array.isArray(err.errors) && err.errors.length
      ? ` (${err.errors.map((e: { message: string }) => e.message).join("; ")})`
      : ""
    return {
      ok: false,
      status: response.status,
      code: err.code ?? `HTTP_${response.status}`,
      message: `${err.message ?? "Request failed"}${detail}`,
    }
  }
  return { ok: true, data: json as T }
}

export function formatGbp(value: number | null | undefined) {
  if (value === null || value === undefined) return "—"
  return value.toLocaleString("en-GB", { style: "currency", currency: "GBP" })
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export type CalculationSummary = {
  pending: false
  calculationId: string
  calculationType: string | null
  calculationTimestamp: string | null
  totalTaxableIncome: number | null
  incomeTax: number | null
  class2Nic: number | null
  class4Nic: number | null
  totalIncomeTaxAndNicsDue: number | null
}

// Triggers an HMRC calculation and polls until it is ready (HMRC advises waiting >= 5s).
export async function runCalculation(
  getHeaders: () => Record<string, string>,
  taxYear: string,
  calculationType: "in-year" | "intent-to-finalise",
  onStatus?: (text: string) => void,
): Promise<ApiResult<CalculationSummary>> {
  onStatus?.("Asking HMRC to calculate…")
  const trigger = await callHmrcRoute<{ calculationId: string }>("/api/hmrc/calculations", getHeaders, {
    method: "POST",
    body: { taxYear, calculationType },
  })
  if (!trigger.ok) return trigger
  const { calculationId } = trigger.data
  await sleep(5000)
  for (let attempt = 0; attempt < 8; attempt++) {
    onStatus?.(`Waiting for HMRC calculation ${calculationId}…`)
    const res = await callHmrcRoute<CalculationSummary | { pending: true }>(
      `/api/hmrc/calculations?taxYear=${encodeURIComponent(taxYear)}&calculationId=${encodeURIComponent(calculationId)}`,
      getHeaders,
    )
    if (!res.ok) return res
    if (!res.data.pending) return { ok: true, data: res.data }
    await sleep(3000)
  }
  return { ok: false, status: 504, code: "CALCULATION_TIMEOUT", message: `HMRC calculation ${calculationId} not ready yet; try again shortly` }
}
