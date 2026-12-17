import { DATA_SOURCE_LABEL, ROLE_SHORT } from "./calc";
import type { Entry } from "./entries";
import type { EvidenceRecord } from "./evidence";
import type { Model } from "./model";

export interface Endpoint {
  id: string;
  method: "GET" | "POST";
  path: string;
  description: string;
  body?: unknown;
  response: unknown;
}

const r1 = (v: number) => Math.round(v * 10) / 10;

/** Sample responses generated from the live demo state. */
export function buildEndpoints(m: Model, evidence: EvidenceRecord | undefined, entries: Entry[]): Endpoint[] {
  const c = m.customers[0];
  const res = m.portfolio.customers.find((x) => x.customerId === c.id)!;
  const pending = entries.filter((e) => e.status === "pending").length;
  return [
    {
      id: "entity",
      method: "GET",
      path: `/v1/entities/${c.id}/emissions?period=2026`,
      description: "One customer's Scope 1+2, the bank's attributed share, PCAF score and data source.",
      response: {
        entityId: c.id,
        name: c.name,
        sector: c.sector,
        period: "2026",
        scope12_tCO2e: r1(c.scope12T),
        dataSource: DATA_SOURCE_LABEL[c.dataSource],
        qualityFlag: res.flag,
        pcafScore: res.score,
        attributionFactor: Math.round(res.attributionFactor * 10000) / 10000,
        financed_tCO2e: r1(res.financedT),
        evidence: `/v1/records/fin-${c.id}/evidence`,
        demo: true,
      },
    },
    {
      id: "portfolio",
      method: "GET",
      path: "/v1/portfolio/financed-emissions",
      description: "Portfolio totals by sector, with PCAF score and measured share.",
      response: {
        period: "2026",
        total_tCO2e: r1(m.portfolio.totalFinancedT),
        pcafScore: Math.round((m.portfolio.weightedScore ?? 0) * 100) / 100,
        measuredShare: Math.round(m.financedShares.measured * 1000) / 1000,
        bySector: m.portfolio.bySector.slice(0, 4).map((s) => ({ sector: s.sector, financed_tCO2e: r1(s.financedT) })),
        "…": `${m.portfolio.bySector.length - 4} more sectors`,
      },
    },
    {
      id: "evidence",
      method: "GET",
      path: `/v1/records/${evidence?.id ?? "s2-HQ"}/evidence`,
      description: "The full audit trail behind one figure: source, readings, factor, steps and history.",
      response: evidence
        ? {
            id: evidence.id,
            title: evidence.title,
            tCO2e: r1(evidence.tCO2e),
            qualityFlag: evidence.flag,
            source: Object.fromEntries(evidence.source.map((s) => [s.label, s.value])),
            factors: evidence.factors.map((f) => ({ id: f.id, value: f.value, unit: f.unit, version: f.version, illustrative: true })),
            steps: evidence.steps.slice(0, 4),
            readings: `${evidence.readings.length} readings`,
          }
        : {},
    },
    {
      id: "kris",
      method: "GET",
      path: "/v1/risk/kris",
      description: "All KRIs with current value, thresholds, status and owner.",
      response: m.kris.map((k) => ({ id: k.def.id, value: Math.round(k.value * 1000) / 1000, status: k.status, amber: k.thresholds.amber, red: k.thresholds.red, owner: ROLE_SHORT[k.def.owner] })),
    },
    {
      id: "register",
      method: "GET",
      path: "/v1/risk/register",
      description: "The climate risk register with inherent and residual scores.",
      response: m.risks.slice(0, 3).map((r) => ({
        id: r.id,
        title: r.title,
        category: r.category,
        inherent: r.likelihood * r.impact,
        residual: r.residualLikelihood * r.residualImpact,
        liveLink: r.liveLink ?? null,
        linkedKris: r.linkedKris,
      })).concat([{ id: "…", title: `${m.risks.length - 3} more risks` } as never]),
    },
    {
      id: "entries",
      method: "POST",
      path: "/v1/entries",
      description: "Submit a manual entry. It enters the approvals queue as pending.",
      body: { kind: "reported-emissions", customerId: "C011", period: "FY2025", scope12_tCO2e: 30500, verified: false, documentName: "ghg_inventory_2025.pdf" },
      response: { id: `E-${String(entries.length + 1).padStart(4, "0")}`, status: "pending", quality: "reported", pendingInQueue: pending + 1 },
    },
  ];
}

export const WEBHOOK_EXAMPLE = {
  event: "figures.monthly.available",
  period: "2026-11",
  entities: 42,
  records: ["s2-HQ", "s2-DC1", "gen-HQ"],
  url: "/v1/portfolio/financed-emissions?period=2026-11",
  signature: "sha256=…",
};
