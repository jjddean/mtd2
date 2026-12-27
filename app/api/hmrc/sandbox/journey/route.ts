import { NextResponse } from "next/server";
import { api } from "@/convex/_generated/api";
import { getUserConvex } from "@/lib/convex/server";
import { getValidHmrcToken } from "@/lib/auth/hmrc-tokens";
import { listBusinesses, retrieveCalculation, submitAnnualSubmission, submitFinalDeclaration, triggerCalculation, type TriggerCalculationType } from "@/lib/hmrc/api";
import { HmrcError } from "@/lib/hmrc/client";
import { submitQuarterFromTransactions } from "@/lib/hmrc/quarterly";
import { errorResponse, requireClerkUser, requireFphContext, RouteError } from "@/lib/hmrc/route-helpers";
import { assertSandbox, createSandboxSelfEmployment, lastEndedTaxYear } from "@/lib/hmrc/sandbox";
import { cumulativePeriod, taxYearStart } from "@/lib/hmrc/tax-periods";
import { writeTrailLog } from "@/lib/trail-log";

type Step = { step: string; ok: boolean; detail: string };

const NINO_RE = /^[A-CEGHJ-PR-TW-Z]{2}\d{6}[A-D]$/;

function describe(error: unknown) {
  if (error instanceof HmrcError) {
    const extra = error.errors.length ? ` (${error.errors.map((e) => e.message).join("; ")})` : "";
    return `HMRC ${error.status} ${error.code}: ${error.message}${extra}`;
  }
  if (error instanceof RouteError) return `${error.code}: ${error.message}`;
  if (error instanceof Error) {
    const cause = (error as { cause?: { code?: string; message?: string } }).cause;
    return cause ? `${error.message} (${cause.code ?? ""} ${cause.message ?? ""})`.trim() : error.message;
  }
  return "Unexpected error";
}

// Sandbox test rows: clearly labelled, dated inside Q1 of the given tax year.
function sandboxRows(taxYear: string) {
  const y = taxYear.slice(0, 4);
  return [
    { date: `${y}-04-15`, description: "[SANDBOX TEST] Sales invoice 001", debit: 0, credit: 2400 },
    { date: `${y}-05-10`, description: "[SANDBOX TEST] Sales invoice 002", debit: 0, credit: 3150 },
    { date: `${y}-06-20`, description: "[SANDBOX TEST] Sales invoice 003", debit: 0, credit: 1875.5 },
    { date: `${y}-04-30`, description: "[SANDBOX TEST] Materials", debit: 640.25, credit: 0 },
    { date: `${y}-05-31`, description: "[SANDBOX TEST] Van fuel", debit: 210.4, credit: 0 },
    { date: `${y}-06-30`, description: "[SANDBOX TEST] Phone and internet", debit: 58.99, credit: 0 },
  ];
}

type Hmrc = { token: string; fraudHeaders: Record<string, string> };

// Trigger a calculation, then poll until HMRC has it (async: ~5s).
async function calculate(hmrc: Hmrc, nino: string, taxYear: string, type: TriggerCalculationType) {
  const calculationId = await triggerCalculation(hmrc, nino, taxYear, type);
  let calc: Record<string, unknown> | null = null;
  await new Promise((r) => setTimeout(r, 5000));
  for (let i = 0; i < 8 && !calc; i++) {
    try {
      calc = await retrieveCalculation(hmrc, nino, taxYear, calculationId);
    } catch (error) {
      if (!(error instanceof HmrcError && error.status === 404)) throw error;
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  const due = (calc as { calculation?: { taxCalculation?: { totalIncomeTaxAndNicsDue?: number } } } | null)
    ?.calculation?.taxCalculation?.totalIncomeTaxAndNicsDue;
  return { calculationId, ready: Boolean(calc), due };
}

function calcDetail(c: { calculationId: string; ready: boolean; due?: number }) {
  return c.ready
    ? `Calculation ${c.calculationId}. Total income tax and NICs due: ${c.due === undefined ? "not returned" : `£${c.due}`}`
    : `Calculation ${c.calculationId} not ready yet`;
}

// SANDBOX ONLY. Runs: profile -> HMRC business -> test transactions -> Q1 cumulative update -> in-year calculation
// -> annual submission -> intent-to-finalise calculation -> final declaration.
export async function POST(request: Request) {
  const steps: Step[] = [];
  try {
    assertSandbox();
    if (!(await requireClerkUser())) throw new RouteError(401, "UNAUTHORIZED", "Sign in required");
    const fraudHeaders = await requireFphContext(request);
    if (!fraudHeaders) throw new RouteError(400, "MISSING_FPH", "Missing X-FPH-Context");
    const body = await request.json().catch(() => ({}));
    const nino = String(body?.nino ?? "").replace(/\s+/g, "").toUpperCase();
    if (!NINO_RE.test(nino)) throw new RouteError(400, "INVALID_NINO", "Enter the sandbox test user's NINO");
    const taxYear = lastEndedTaxYear();
    const convex = await getUserConvex();

    let token: string;
    try {
      token = await getValidHmrcToken();
      steps.push({ step: "HMRC connection", ok: true, detail: "Connected" });
    } catch {
      steps.push({ step: "HMRC connection", ok: false, detail: "Not connected. Use Connect HMRC and log in as the test user first." });
      return NextResponse.json({ steps });
    }
    const hmrc = { token, fraudHeaders };

    // 1. Profile
    const existing = (await convex.query(api.businesses.listByClerk, {}))[0];
    if (!existing || existing.nino !== nino) {
      await convex.mutation(api.businesses.upsertBusiness, {
        nino,
        utr: existing?.utr ?? "",
        businessName: existing?.businessName ?? "Sandbox test business",
        businessType: "self-employment",
        accountingMethod: existing?.accountingMethod ?? "cash",
        tradingStartDate: existing?.tradingStartDate ?? taxYearStart(taxYear),
      });
    }
    steps.push({ step: "Taxpayer profile", ok: true, detail: `NINO ${nino}` });

    // 2. HMRC business
    let businessId: string | null = null;
    try {
      let list = await listBusinesses(hmrc, nino);
      let se = list.find((b) => b.typeOfBusiness === "self-employment");
      if (!se) {
        const created = await createSandboxSelfEmployment(hmrc, nino, existing ?? {});
        list = await listBusinesses(hmrc, nino);
        se = list.find((b) => b.businessId === created) ?? list.find((b) => b.typeOfBusiness === "self-employment");
        steps.push({ step: "Create HMRC test business", ok: Boolean(created), detail: created ? `Created ${created}` : "No businessId returned" });
      }
      businessId = se?.businessId ?? null;
      if (!businessId) throw new Error("HMRC returned no self-employment business");
      await convex.mutation(api.businesses.setBusinessId, { businessId });
      steps.push({ step: "HMRC business", ok: true, detail: `${se?.tradingName ?? "Self-employment"} · ${businessId}` });
    } catch (error) {
      steps.push({ step: "HMRC business", ok: false, detail: describe(error) });
      return NextResponse.json({ steps });
    }

    // 3. Test transactions for Q1
    const q1 = cumulativePeriod(taxYear, "Q1");
    const inRange = await convex.query(api.transactions.listByDateRange, { fromDate: q1.periodStartDate, toDate: q1.periodEndDate });
    if (!inRange.length) {
      const ids = await convex.mutation(api.transactions.insertBatch, {
        businessId,
        periodKey: `${taxYear}-Q1`,
        source: "sandbox-test",
        rows: sandboxRows(taxYear),
      });
      for (const id of ids) {
        await convex.mutation(api.transactions.markReviewed, { transactionId: id, reviewed: true, category: "Sandbox test" });
      }
      steps.push({ step: "Test transactions", ok: true, detail: `Added ${ids.length} labelled sandbox transactions for ${taxYear} Q1` });
    } else {
      steps.push({ step: "Test transactions", ok: true, detail: `Using ${inRange.length} existing transactions in ${taxYear} Q1` });
    }

    // 4. Cumulative update. HMRC rejects an end date earlier than one already sent, so resend the latest
    //    quarter already submitted for this year (Q1 if none).
    const periods = await convex.query(api.periods.listByClerk, {});
    const order = ["Q1", "Q2", "Q3", "Q4"] as const;
    const quarter = order.reduce<(typeof order)[number]>(
      (latest, q) => (periods.some((p) => p.periodKey === `${taxYear}-${q}` && p.status === "submitted") ? q : latest),
      "Q1",
    );
    try {
      const sub = await submitQuarterFromTransactions({ convex, hmrc, nino, businessId, taxYear, quarter });
      steps.push({
        step: `Submit ${taxYear} ${quarter}`,
        ok: true,
        detail: `Accepted. Turnover £${sub.summary.periodIncome.turnover}, expenses £${sub.summary.periodExpenses.consolidatedExpenses}. HMRC ref ${sub.correlationId ?? "none"}`,
      });
    } catch (error) {
      steps.push({ step: `Submit ${taxYear} ${quarter}`, ok: false, detail: describe(error) });
      return NextResponse.json({ steps });
    }

    // 5. In-year calculation
    try {
      const c = await calculate(hmrc, nino, taxYear, "in-year");
      steps.push({ step: "In-year calculation", ok: c.ready, detail: calcDetail(c) });
    } catch (error) {
      steps.push({ step: "In-year calculation", ok: false, detail: describe(error) });
    }

    // 6. Annual submission (sandbox test figure)
    try {
      const annual = await submitAnnualSubmission(hmrc, nino, businessId, taxYear, { allowances: { annualInvestmentAllowance: 100 } });
      steps.push({ step: `Annual submission ${taxYear}`, ok: true, detail: `Accepted (AIA £100 test figure). HMRC ref ${annual.correlationId ?? "none"}` });
    } catch (error) {
      steps.push({ step: `Annual submission ${taxYear}`, ok: false, detail: describe(error) });
      return finish(steps);
    }

    // 7. Final calculation
    let finalCalc: Awaited<ReturnType<typeof calculate>>;
    try {
      finalCalc = await calculate(hmrc, nino, taxYear, "intent-to-finalise");
      steps.push({ step: "Final calculation (intent to finalise)", ok: finalCalc.ready, detail: calcDetail(finalCalc) });
      if (!finalCalc.ready) return finish(steps);
    } catch (error) {
      steps.push({ step: "Final calculation (intent to finalise)", ok: false, detail: describe(error) });
      return finish(steps);
    }

    // 8. Final declaration
    let fdRef: string | null = null;
    try {
      const fd = await submitFinalDeclaration(hmrc, nino, taxYear, finalCalc.calculationId);
      fdRef = fd.correlationId ?? "none";
      steps.push({ step: `Final declaration ${taxYear}`, ok: true, detail: `Accepted by HMRC. Ref ${fdRef}` });
    } catch (error) {
      steps.push({ step: `Final declaration ${taxYear}`, ok: false, detail: `HMRC call: ${describe(error)}` });
    }
    if (fdRef) {
      try {
        await withRetry(() => convex.mutation(api.periods.upsertPeriod, {
          businessId,
          periodKey: `${taxYear}-FD`,
          taxYear,
          period: "FINAL_DECLARATION",
          status: "submitted",
          hmrcReference: fdRef,
          payload: { calculationId: finalCalc.calculationId },
        }));
        steps.push({ step: "Save final declaration", ok: true, detail: `Saved ${taxYear}-FD` });
      } catch (error) {
        steps.push({ step: "Save final declaration", ok: false, detail: `Database: ${describe(error)}` });
      }
    }

    return finish(steps);
  } catch (error) {
    if (steps.length) {
      steps.push({ step: "Stopped", ok: false, detail: describe(error) });
      return finish(steps);
    }
    return errorResponse(error);
  }
}

// Retry network-level failures (connect timeouts) only; real errors are thrown straight away.
async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (error) {
      const network = error instanceof Error && error.message === "fetch failed";
      if (!network || i >= attempts) throw error;
      await new Promise((r) => setTimeout(r, 1000 * i));
    }
  }
}

async function finish(steps: Step[]) {
  await writeTrailLog({ action: "hmrc_sandbox_journey_run", entity: "sandbox", meta: { ok: steps.every((s) => s.ok) } }).catch(() => {});
  return NextResponse.json({ steps });
}
