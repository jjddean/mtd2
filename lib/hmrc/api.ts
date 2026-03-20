import { buildHmrcHeaders, hmrcFetch } from "./client";

export async function getObligations(nino: string, from: string, to: string, token: string, fraudHeaders: Record<string, string>) {
  return await hmrcFetch(`/income-tax/obligations/${encodeURIComponent(nino)}?from=${from}&to=${to}`, {
    method: "GET",
    headers: buildHmrcHeaders(token, fraudHeaders),
  });
}

export async function getBusinessDetails(nino: string, token: string, fraudHeaders: Record<string, string>) {
  return await hmrcFetch(`/income-tax/business-details/${encodeURIComponent(nino)}`, {
    method: "GET",
    headers: buildHmrcHeaders(token, fraudHeaders),
  });
}

export async function submitSEPeriodSummary(nino: string, businessId: string, taxYear: string, periodId: string, payload: unknown, token: string, fraudHeaders: Record<string, string>) {
  return await hmrcFetch(`/income-tax/${encodeURIComponent(nino)}/self-employment/${encodeURIComponent(businessId)}/periodic-summaries/${taxYear}/${periodId}`, {
    method: "PUT",
    headers: {
      ...buildHmrcHeaders(token, fraudHeaders),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export async function triggerCalculation(nino: string, taxYear: string, payload: unknown, token: string, fraudHeaders: Record<string, string>) {
  return await hmrcFetch(`/income-tax/${encodeURIComponent(nino)}/tax-calculations/${taxYear}`, {
    method: "POST",
    headers: {
      ...buildHmrcHeaders(token, fraudHeaders),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export async function getCalculation(nino: string, taxYear: string, calculationId: string, token: string, fraudHeaders: Record<string, string>) {
  return await hmrcFetch(`/income-tax/${encodeURIComponent(nino)}/tax-calculations/${taxYear}/${encodeURIComponent(calculationId)}`, {
    method: "GET",
    headers: buildHmrcHeaders(token, fraudHeaders),
  });
}

export async function submitAnnualSummary(nino: string, businessId: string, taxYear: string, payload: unknown, token: string, fraudHeaders: Record<string, string>) {
  return await hmrcFetch(`/income-tax/${encodeURIComponent(nino)}/self-employment/${encodeURIComponent(businessId)}/annual-summaries/${taxYear}`, {
    method: "PUT",
    headers: {
      ...buildHmrcHeaders(token, fraudHeaders),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}
