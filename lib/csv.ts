import type { Customer } from "@/data";
import type { EntryPayload } from "./entries";

export const CSV_TEMPLATE_HEADER = ["customer_id", "period", "scope12_tco2e", "verified", "document_name"];

export const CSV_TEMPLATE = [
  CSV_TEMPLATE_HEADER.join(","),
  "C011,FY2025,30500,no,saltmarsh_ghg_2025.pdf",
  "C014,FY2025,46200,yes,mirage_verified_report_2025.pdf",
].join("\n");

/** A sample upload with one good row and two rows that fail validation. */
export const CSV_SAMPLE = [
  CSV_TEMPLATE_HEADER.join(","),
  "C011,FY2025,30500,no,saltmarsh_ghg_2025.pdf",
  "C014,FY2025,46200,yes,mirage_verified_report_2025.pdf",
  "C099,FY2025,1200,no,unknown_customer.pdf",
  "C021,FY2025,-50,maybe,palmgrove.pdf",
].join("\n");

export interface CsvRow {
  line: number;
  raw: string[];
  errors: string[];
  payload?: Extract<EntryPayload, { kind: "reported-emissions" }>;
  documentName: string | null;
}

function splitLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else quoted = !quoted;
    } else if (ch === "," && !quoted) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

/** Parses and validates a reported-emissions CSV. Header must match the template. */
export function parseEmissionsCsv(text: string, customers: Pick<Customer, "id">[]): { headerError: string | null; rows: CsvRow[] } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length === 0) return { headerError: "The file is empty.", rows: [] };
  const header = splitLine(lines[0]).map((h) => h.toLowerCase());
  if (header.join(",") !== CSV_TEMPLATE_HEADER.join(",")) {
    return { headerError: `Header must be: ${CSV_TEMPLATE_HEADER.join(",")}`, rows: [] };
  }
  const ids = new Set(customers.map((c) => c.id));
  const rows = lines.slice(1).map((l, i): CsvRow => {
    const raw = splitLine(l);
    const [customerId, period, value, verified, doc] = raw;
    const errors: string[] = [];
    if (raw.length !== CSV_TEMPLATE_HEADER.length) errors.push(`Expected ${CSV_TEMPLATE_HEADER.length} columns, found ${raw.length}`);
    if (!ids.has(customerId)) errors.push(`Unknown customer ID "${customerId ?? ""}"`);
    if (!/^FY\d{4}$/.test(period ?? "")) errors.push("Period must look like FY2025");
    const t = Number(value);
    if (!Number.isFinite(t) || t <= 0) errors.push("scope12_tco2e must be a number above zero");
    const v = (verified ?? "").toLowerCase();
    if (v !== "yes" && v !== "no") errors.push('verified must be "yes" or "no"');
    return {
      line: i + 2,
      raw,
      errors,
      documentName: doc || null,
      payload: errors.length ? undefined : { kind: "reported-emissions", customerId, scope12T: t, verified: v === "yes", period },
    };
  });
  return { headerError: null, rows };
}
