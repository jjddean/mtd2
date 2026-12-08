// UK tax year helpers. Tax year "2025-26" runs 2025-04-06 .. 2026-04-05.
// Quarterly updates are cumulative from the start of the tax year (standard quarters).

export type Quarter = "Q1" | "Q2" | "Q3" | "Q4";

export function isTaxYear(value: string) {
  const m = /^(\d{4})-(\d{2})$/.exec(value);
  return Boolean(m && (Number(m[1]) + 1) % 100 === Number(m[2]));
}

export function taxYearStart(taxYear: string) {
  return `${taxYear.slice(0, 4)}-04-06`;
}

export function taxYearEnd(taxYear: string) {
  return `${Number(taxYear.slice(0, 4)) + 1}-04-05`;
}

export function quarterEnd(taxYear: string, quarter: Quarter) {
  const start = Number(taxYear.slice(0, 4));
  return { Q1: `${start}-07-05`, Q2: `${start}-10-05`, Q3: `${start + 1}-01-05`, Q4: `${start + 1}-04-05` }[quarter];
}

export function cumulativePeriod(taxYear: string, quarter: Quarter) {
  return { periodStartDate: taxYearStart(taxYear), periodEndDate: quarterEnd(taxYear, quarter) };
}

export function quarterForPeriodEnd(taxYear: string, periodEndDate: string): Quarter | null {
  for (const q of ["Q1", "Q2", "Q3", "Q4"] as const) {
    if (quarterEnd(taxYear, q) === periodEndDate) return q;
  }
  return null;
}

export function taxYearForDate(date: string) {
  const year = Number(date.slice(0, 4));
  const startsThisYear = date >= `${year}-04-06`;
  const first = startsThisYear ? year : year - 1;
  return `${first}-${String((first + 1) % 100).padStart(2, "0")}`;
}

export function currentTaxYear() {
  return taxYearForDate(new Date().toISOString().slice(0, 10));
}

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}
