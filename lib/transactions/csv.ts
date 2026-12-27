// Bank statement CSV import. Handles quoted fields, separate debit/credit (paid out/in, money out/in)
// columns or one signed amount column, and DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY, YYYY-MM-DD, "05 Jul 2025" dates.

export type ParsedRow = { date: string; description: string; debit: number; credit: number };
export type ParseResult = { rows: ParsedRow[]; skipped: number; error?: string };

// Splits CSV text into records, respecting quotes (including commas and newlines inside quotes).
export function splitCsv(text: string): string[][] {
  const records: string[][] = [];
  let field = "";
  let record: string[] = [];
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      record.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      record.push(field);
      if (record.some((f) => f.trim() !== "")) records.push(record);
      record = [];
      field = "";
    } else {
      field += ch;
    }
  }
  record.push(field);
  if (record.some((f) => f.trim() !== "")) records.push(record);
  return records;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export function parseDate(raw: string): string | null {
  const value = raw.trim();
  let m = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = value.match(/^(\d{1,2})[ -]([A-Za-z]{3})[A-Za-z]*[ -](\d{2}|\d{4})$/);
  if (m) {
    const month = MONTHS.indexOf(m[2].toLowerCase()) + 1;
    const year = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    return month ? iso(year, month, +m[1]) : null;
  }
  m = value.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
  if (m) {
    const year = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    return iso(year, +m[2], +m[1]);
  }
  return null;
}

function iso(y: number, mo: number, d: number) {
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

// "£1,234.50", "(12.00)", "-12.00", "12.00 DR" -> signed number; blank -> 0; unreadable -> null.
export function parseAmount(raw: string): number | null {
  let value = raw.trim();
  if (!value) return 0;
  let negative = false;
  if (/^\(.*\)$/.test(value)) {
    negative = true;
    value = value.slice(1, -1);
  }
  if (/\bDR$/i.test(value)) {
    negative = true;
    value = value.replace(/\s*DR$/i, "");
  }
  value = value.replace(/\s*CR$/i, "").replace(/[£$€,\s]/g, "");
  if (value.startsWith("-")) {
    negative = !negative;
    value = value.slice(1);
  } else if (value.startsWith("+")) {
    value = value.slice(1);
  }
  if (!/^\d+(\.\d+)?$/.test(value)) return null;
  const n = Math.round(Number(value) * 100) / 100;
  return negative ? -n : n;
}

const find = (headers: string[], tests: Array<(h: string) => boolean>) => {
  for (const test of tests) {
    const index = headers.findIndex(test);
    if (index >= 0) return index;
  }
  return -1;
};

export function parseBankCsv(text: string): ParseResult {
  const records = splitCsv(text);
  if (records.length < 2) return { rows: [], skipped: 0, error: "The file has no transactions." };
  const headers = records[0].map((h) => h.trim().toLowerCase());
  const dateIdx = find(headers, [(h) => h === "date", (h) => h.includes("date")]);
  const descIdx = find(headers, [
    (h) => h === "description",
    (h) => h.includes("description"),
    (h) => h === "name" || h.includes("counter party") || h.includes("counterparty") || h.includes("payee") || h.includes("merchant"),
    (h) => h.includes("narrative") || h.includes("details") || h.includes("reference") || h.includes("memo"),
  ]);
  const outIdx = find(headers, [
    (h) => h === "debit" || h === "debit amount",
    (h) => h.includes("paid out") || h.includes("money out") || h.includes("withdrawal") || h === "out",
  ]);
  const inIdx = find(headers, [
    (h) => h === "credit" || h === "credit amount",
    (h) => h.includes("paid in") || h.includes("money in") || h.includes("deposit") || h === "in",
  ]);
  const amountIdx = find(headers, [(h) => h === "amount", (h) => h.startsWith("amount"), (h) => h.includes("value")]);
  if (dateIdx < 0) return { rows: [], skipped: 0, error: "No date column found." };
  if (outIdx < 0 && inIdx < 0 && amountIdx < 0) {
    return { rows: [], skipped: 0, error: "No amount column found (need Amount, or Debit and Credit / Paid out and Paid in)." };
  }

  const rows: ParsedRow[] = [];
  let skipped = 0;
  for (const cols of records.slice(1)) {
    const date = parseDate(cols[dateIdx] ?? "");
    let debit = 0;
    let credit = 0;
    let ok = date !== null;
    if (outIdx >= 0 || inIdx >= 0) {
      const out = outIdx >= 0 ? parseAmount(cols[outIdx] ?? "") : 0;
      const inn = inIdx >= 0 ? parseAmount(cols[inIdx] ?? "") : 0;
      if (out === null || inn === null) ok = false;
      else {
        debit = Math.abs(out);
        credit = Math.abs(inn);
      }
    } else {
      const amount = parseAmount(cols[amountIdx] ?? "");
      if (amount === null) ok = false;
      else if (amount < 0) debit = -amount;
      else credit = amount;
    }
    if (!ok || (debit === 0 && credit === 0)) {
      skipped++;
      continue;
    }
    rows.push({ date: date!, description: (cols[descIdx] ?? "").trim(), debit, credit });
  }
  if (!rows.length) return { rows, skipped, error: "No rows could be read. Check the date and amount columns." };
  return { rows, skipped };
}
