import type { AuditEvent, Entry } from "@/lib/entries";

/** Seeded entries: one approved earlier in the year, two waiting for the checker. */
export const SEED_ENTRIES: Entry[] = [
  {
    id: "E-0001",
    payload: { kind: "refrigerant-event", siteId: "BR03", gas: "R-410A", kg: 4, date: "2026-10-28" },
    status: "approved",
    submittedBy: "maker",
    submittedAt: "2026-11-02T09:14:00.000Z",
    documentName: "HVAC_service_report_BR03_Oct2026.pdf",
    quality: "reported",
    reviewedBy: "checker",
    reviewedAt: "2026-11-03T11:40:00.000Z",
    reviewComment: "Matches contractor invoice.",
  },
  {
    id: "E-0002",
    payload: { kind: "reported-emissions", customerId: "C016", scope12T: 74_800, verified: false, period: "FY2025" },
    status: "pending",
    submittedBy: "maker",
    submittedAt: "2026-12-14T08:05:00.000Z",
    documentName: "DuneRoute_GHG_inventory_FY2025.pdf",
    quality: "reported",
  },
  {
    id: "E-0003",
    payload: {
      kind: "customer-bill",
      customerId: "C024",
      period: "Dec 2025 – Nov 2026",
      kWh: 13_900_000,
      accountMasked: "•••• •••• 4417",
      amountQAR: 2_502_000,
      dieselLitres: 205_000,
      petrolLitres: 41_000,
    },
    status: "pending",
    submittedBy: "customer",
    submittedAt: "2026-12-16T13:22:00.000Z",
    documentName: "electricity_statement_2026.pdf",
    quality: "reported",
  },
];

export const SEED_AUDIT: AuditEvent[] = [
  { id: "A-0001", at: "2026-01-28T10:00:00.000Z", actor: "checker", action: "limit-change", target: "Risk appetite limits", after: "Board limits for 2026 set" },
  { id: "A-0002", at: "2026-11-02T09:14:00.000Z", actor: "maker", action: "submit", target: "E-0001 Refrigerant event", after: "4 kg R-410A at BR03" },
  { id: "A-0003", at: "2026-11-03T11:40:00.000Z", actor: "checker", action: "approve", target: "E-0001 Refrigerant event", before: "pending", after: "approved", comment: "Matches contractor invoice." },
  { id: "A-0004", at: "2026-12-14T08:05:00.000Z", actor: "maker", action: "submit", target: "E-0002 Reported emissions", after: "Dune Route Logistics, 74,800 tCO2e" },
  { id: "A-0005", at: "2026-12-16T13:22:00.000Z", actor: "customer", action: "submit", target: "E-0003 Customer energy bill", after: "Golden Crust Bakeries, 13,900,000 kWh" },
];
