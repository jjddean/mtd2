// HMRC MTD Income Tax API wrappers. Versions confirmed against the HMRC sandbox on 2026-12-08:
// Business Details 2.0, Obligations 3.0, Self-Employment Business 5.0, Individual Calculations 9.0.
import { HmrcError, hmrcRequest } from "./client";

type Ctx = { token: string; fraudHeaders: Record<string, string> };

const enc = encodeURIComponent;

export type BusinessListItem = {
  typeOfBusiness: "self-employment" | "uk-property" | "foreign-property";
  businessId: string;
  tradingName?: string;
  tradingType?: string;
};

export async function listBusinesses(ctx: Ctx, nino: string) {
  const res = await hmrcRequest<{ listOfBusinesses: BusinessListItem[] }>({
    ...ctx,
    method: "GET",
    version: "2.0",
    path: `/individuals/business/details/${enc(nino)}/list`,
    testScenario: "STATEFUL",
  });
  return res.data?.listOfBusinesses ?? [];
}

export type ObligationDetail = {
  periodStartDate: string;
  periodEndDate: string;
  dueDate: string;
  receivedDate?: string;
  status: "open" | "fulfilled";
};

export type ObligationsResponse = {
  obligations: Array<{ typeOfBusiness: string; businessId: string; obligationDetails: ObligationDetail[] }>;
};

export async function getIncomeExpenditureObligations(
  ctx: Ctx,
  nino: string,
  query: { typeOfBusiness?: string; businessId?: string; fromDate?: string; toDate?: string; status?: "open" | "fulfilled" },
) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value) params.set(key, value);
  }
  const qs = params.toString();
  try {
    const res = await hmrcRequest<ObligationsResponse>({
      ...ctx,
      method: "GET",
      version: "3.0",
      path: `/obligations/details/${enc(nino)}/income-and-expenditure${qs ? `?${qs}` : ""}`,
    });
    return res.data ?? { obligations: [] };
  } catch (error) {
    // HMRC answers 404 when there are no obligations for the query: that is an empty list, not an error.
    if (error instanceof HmrcError && error.status === 404) {
      console.info(`[hmrc obligations] none found (${error.code})`);
      return { obligations: [] };
    }
    throw error;
  }
}

export type CumulativePeriodSummary = {
  periodDates: { periodStartDate: string; periodEndDate: string };
  periodIncome: { turnover: number; other: number };
  periodExpenses: { consolidatedExpenses: number };
};

export async function submitCumulativePeriodSummary(
  ctx: Ctx,
  nino: string,
  businessId: string,
  taxYear: string,
  body: CumulativePeriodSummary,
) {
  return await hmrcRequest({
    ...ctx,
    method: "PUT",
    version: "5.0",
    path: `/individuals/business/self-employment/${enc(nino)}/${enc(businessId)}/cumulative/${enc(taxYear)}`,
    body,
    testScenario: "STATEFUL",
  });
}

export async function submitAnnualSubmission(ctx: Ctx, nino: string, businessId: string, taxYear: string, body: unknown) {
  return await hmrcRequest({
    ...ctx,
    method: "PUT",
    version: "5.0",
    path: `/individuals/business/self-employment/${enc(nino)}/${enc(businessId)}/annual/${enc(taxYear)}`,
    body,
    testScenario: "STATEFUL",
  });
}

export type TriggerCalculationType = "in-year" | "intent-to-finalise" | "intent-to-amend";

export async function triggerCalculation(ctx: Ctx, nino: string, taxYear: string, calculationType: TriggerCalculationType) {
  const res = await hmrcRequest<{ calculationId: string }>({
    ...ctx,
    method: "POST",
    version: "9.0",
    path: `/individuals/calculations/${enc(nino)}/self-assessment/${enc(taxYear)}/trigger/${enc(calculationType)}`,
  });
  if (!res.data?.calculationId) {
    throw new Error("HMRC did not return a calculationId");
  }
  return res.data.calculationId;
}

export async function retrieveCalculation(ctx: Ctx, nino: string, taxYear: string, calculationId: string) {
  const res = await hmrcRequest<Record<string, unknown>>({
    ...ctx,
    method: "GET",
    version: "9.0",
    path: `/individuals/calculations/${enc(nino)}/self-assessment/${enc(taxYear)}/${enc(calculationId)}`,
  });
  return res.data;
}

export async function submitFinalDeclaration(
  ctx: Ctx,
  nino: string,
  taxYear: string,
  calculationId: string,
  calculationType: "final-declaration" | "confirm-amendment" = "final-declaration",
) {
  return await hmrcRequest({
    ...ctx,
    method: "POST",
    version: "9.0",
    path: `/individuals/calculations/${enc(nino)}/self-assessment/${enc(taxYear)}/${enc(calculationId)}/${enc(calculationType)}`,
  });
}
