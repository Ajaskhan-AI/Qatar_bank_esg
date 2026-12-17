/**
 * Builds the audit trail behind every figure: source, raw readings, factor,
 * calculation steps and version history. Uses /lib/calc results from the model only.
 */
import { DATA, MONTHS, REPORTING_YEAR } from "@/data";
import { DATA_SOURCE_LABEL, activityEmissions, fmt, pcafScoreFor, ROLE_SHORT, type QualityFlag } from "./calc";
import { ENTRY_KIND_LABEL, type AuditEvent, type Entry } from "./entries";
import type { EmissionFactor } from "./factors";
import { dateTime, num, qar } from "./format";
import type { Model } from "./model";

export interface EvidenceRecord {
  id: string;
  title: string;
  scope: "Scope 1" | "Scope 2" | "Scope 3 Cat. 15" | "Manual entry";
  group: "Own operations" | "Financing book" | "Manual entries";
  tCO2e: number;
  flag: QualityFlag;
  source: { label: string; value: string }[];
  readingsTitle: string;
  readings: { timestamp: string; value: string; note?: string }[];
  factors: EmissionFactor[];
  steps: string[];
  history: { version: string; description: string; tCO2e: number | null }[];
  backHref: string;
}

const monthEnd = (m: number) => `${new Date(Date.UTC(REPORTING_YEAR, m + 1, 0)).toISOString().slice(0, 10)} 23:59`;

function gridHistory(kWh: number, grid: EmissionFactor, tNow: number): EvidenceRecord["history"] {
  const h: EvidenceRecord["history"] = [];
  if (grid.previous) {
    h.push({
      version: `v${grid.previous.version}`,
      description: `Calculated with the ${grid.previous.version} grid factor (${grid.previous.value} kgCO₂e/kWh)`,
      tCO2e: (kWh * grid.previous.value) / 1000,
    });
  }
  h.push({ version: `v${grid.version}`, description: `Recalculated with the ${grid.version} grid factor (${grid.value} kgCO₂e/kWh), current`, tCO2e: tNow });
  return h;
}

function approvalHistory(e: Entry): EvidenceRecord["history"] {
  const h: EvidenceRecord["history"] = [
    { version: e.id, description: `Submitted by ${e.submittedBy === "customer" ? "customer (portal)" : ROLE_SHORT[e.submittedBy]} on ${dateTime(e.submittedAt)}`, tCO2e: null },
  ];
  if (e.reviewedBy && e.reviewedAt) {
    h.push({
      version: e.status === "approved" ? "Approved" : "Rejected",
      description: `${e.status === "approved" ? "Approved" : "Rejected"} by ${ROLE_SHORT[e.reviewedBy]} on ${dateTime(e.reviewedAt)}${e.reviewComment ? `: "${e.reviewComment}"` : ""}`,
      tCO2e: null,
    });
  }
  return h;
}

export function buildEvidence(model: Model, audit: AuditEvent[] = [], entries: Entry[] = []): EvidenceRecord[] {
  const f = model.factors;
  const records: EvidenceRecord[] = [];

  for (const sm of model.sites) {
    const main = sm.site.meters.find((m) => m.type === "main")!;
    const loc = sm.scope2.locationBased;
    const mkt = sm.scope2.marketBased;
    records.push({
      id: `s2-${sm.site.id}`,
      title: `Electricity at ${sm.site.name}`,
      scope: "Scope 2",
      group: "Own operations",
      tCO2e: loc.tCO2e,
      flag: "measured",
      source: [
        { label: "Site", value: `${sm.site.name}, ${sm.site.city}` },
        { label: "Meter ID", value: main.id },
        { label: "Meter type", value: "Main incomer, Modbus energy meter" },
        { label: "Data path", value: "Kuroshio edge gateway → encrypted MQTT → platform" },
        { label: "Completeness", value: `${num(sm.completeness * 100, 0)}% of monthly readings received` },
      ],
      readingsTitle: "Monthly meter readings (kWh)",
      readings: main.monthlyKWh.map((v, m) => ({
        timestamp: monthEnd(m),
        value: `${num(v ?? sm.monthlyKWh[m])} kWh`,
        note: v === null ? "Missing, gap-filled from neighbouring months (estimated)" : undefined,
      })),
      factors: [f.gridElectricity, f.residualMix],
      steps: [
        `Annual consumption: sum of 12 monthly readings = ${fmt(sm.annualKWh)} kWh`,
        ...(sm.filledMonths.length ? [`${sm.filledMonths.map((m) => MONTHS[m]).join(", ")} gap-filled as the average of the neighbouring months`] : []),
        "Location-based:",
        ...loc.steps,
        "Market-based:",
        ...mkt.steps,
      ],
      history: gridHistory(sm.annualKWh, f.gridElectricity, loc.tCO2e),
      backHref: "/operations",
    });

    if (sm.generatorLitres > 0) {
      records.push({
        id: `gen-${sm.site.id}`,
        title: `Standby generator at ${sm.site.name}`,
        scope: "Scope 1",
        group: "Own operations",
        tCO2e: sm.scope1Generator.tCO2e,
        flag: "measured",
        source: [
          { label: "Site", value: `${sm.site.name}, ${sm.site.city}` },
          { label: "Meter ID", value: `${sm.site.id}-G01` },
          { label: "Meter type", value: "Diesel tank-level sensor (RS-485)" },
          { label: "Data path", value: "Kuroshio edge gateway → encrypted MQTT → platform" },
        ],
        readingsTitle: "Monthly diesel use (litres)",
        readings: sm.site.generatorDieselLitres.map((l, m) => ({ timestamp: monthEnd(m), value: `${num(l)} L` })),
        factors: [f.diesel],
        steps: [`Annual diesel: ${fmt(sm.generatorLitres)} litres`, ...sm.scope1Generator.steps],
        history: [{ version: `v${f.diesel.version}`, description: "Calculated with the current diesel factor", tCO2e: sm.scope1Generator.tCO2e }],
        backHref: "/operations",
      });
    }

    for (const r of sm.refrigerantEvents.filter((x) => !x.entryId)) {
      const gwp = f.refrigerants[r.gas as keyof typeof f.refrigerants];
      records.push({
        id: `ref-${r.id}`,
        title: `Refrigerant top-up at ${sm.site.name}`,
        scope: "Scope 1",
        group: "Own operations",
        tCO2e: r.result.tCO2e,
        flag: "calculated",
        source: [
          { label: "Site", value: `${sm.site.name}, ${sm.site.city}` },
          { label: "Source", value: "HVAC contractor service log" },
          { label: "Gas", value: r.gas },
        ],
        readingsTitle: "Service log entry",
        readings: [{ timestamp: `${r.date} 10:00`, value: `${r.kg} kg ${r.gas} added`, note: "Top-up assumed equal to leakage" }],
        factors: [gwp],
        steps: activityEmissions(r.kg, "kg", gwp).steps,
        history: [{ version: "v2026", description: "Calculated with the current GWP value", tCO2e: r.result.tCO2e }],
        backHref: "/operations",
      });
    }
  }

  const d = DATA.fleet.dieselLitres.reduce((a, b) => a + b, 0);
  const p = DATA.fleet.petrolLitres.reduce((a, b) => a + b, 0);
  records.push({
    id: "fleet",
    title: "Bank vehicles",
    scope: "Scope 1",
    group: "Own operations",
    tCO2e: model.scope1.fleet.tCO2e,
    flag: "calculated",
    source: [
      { label: "Source", value: "Monthly fuel-card statements" },
      { label: "Coverage", value: "All bank-owned vehicles" },
    ],
    readingsTitle: "Monthly fuel purchases",
    readings: DATA.fleet.dieselLitres.map((dl, m) => ({ timestamp: monthEnd(m), value: `${num(dl)} L diesel · ${num(DATA.fleet.petrolLitres[m])} L petrol` })),
    factors: [f.diesel, f.petrol],
    steps: [`Statements: ${fmt(d)} L diesel, ${fmt(p)} L petrol (plus any approved fuel-log entries)`, ...model.scope1.fleet.steps],
    history: [{ version: "v2026", description: "Calculated with current fuel factors", tCO2e: model.scope1.fleet.tCO2e }],
    backHref: "/operations",
  });

  for (const c of model.customers) {
    const res = model.portfolio.customers.find((x) => x.customerId === c.id)!;
    const history: EvidenceRecord["history"] = [
      {
        version: "Initial",
        description: `${DATA_SOURCE_LABEL[c.originalSource]}, PCAF score ${pcafScoreFor(c.originalSource)}`,
        tCO2e: res.attributionFactor * c.originalScope12T,
      },
    ];
    if (c.entry) history.push(...approvalHistory(c.entry));
    for (const a of audit.filter((x) => x.action === "meter-connect" && x.target.startsWith(c.id))) {
      history.push({ version: "Meters", description: `Kuroshio meters connected by ${a.actor === "system" ? "system" : a.actor === "customer" ? "customer" : ROLE_SHORT[a.actor]} on ${dateTime(a.at)}`, tCO2e: null });
    }
    if (c.status !== "original") history.push({ version: "Current", description: `${DATA_SOURCE_LABEL[c.dataSource]}, PCAF score ${res.score}`, tCO2e: res.financedT });

    records.push({
      id: `fin-${c.id}`,
      title: `Financed emissions, ${c.name}`,
      scope: "Scope 3 Cat. 15",
      group: "Financing book",
      tCO2e: res.financedT,
      flag: res.flag,
      source: [
        { label: "Customer", value: `${c.name} (${c.sector})` },
        { label: "Data source", value: DATA_SOURCE_LABEL[c.dataSource] },
        { label: "PCAF data quality score", value: `${res.score} (1 best, 5 weakest)` },
        ...(c.status === "metered" ? [{ label: "Meters", value: `${c.id}-M01 to M05 (Kuroshio)` }] : []),
        ...(c.entry ? [{ label: "Entry ID", value: `${c.entry.id}${c.entry.documentName ? `, document ${c.entry.documentName}` : ""}` }] : []),
      ],
      readingsTitle: "Inputs",
      readings: [
        { timestamp: `${REPORTING_YEAR}-12-31`, value: `Amount outstanding: ${qar(c.amountOutstanding)}` },
        { timestamp: `${REPORTING_YEAR}-12-31`, value: `Customer equity: ${qar(c.equity)}` },
        { timestamp: `${REPORTING_YEAR}-12-31`, value: `Customer debt: ${qar(c.debt)}` },
        { timestamp: `${REPORTING_YEAR}`, value: `Customer Scope 1 + 2: ${fmt(c.scope12T)} tCO₂e`, note: DATA_SOURCE_LABEL[c.dataSource] },
      ],
      factors: c.entry?.payload.kind === "customer-bill" ? [f.gridElectricity, f.diesel, f.petrol] : [],
      steps: [...(c.entryCalc ? ["Customer Scope 1 + 2 from the approved entry:", ...c.entryCalc.steps, "Bank's share:"] : []), ...res.steps],
      history,
      backHref: "/financing",
    });
  }

  // Manual entries for own operations (refrigerants, fuel logs)
  for (const e of entries) {
    if (e.payload.kind !== "refrigerant-event" && e.payload.kind !== "fuel-log") continue;
    const p = e.payload;
    const calc =
      p.kind === "refrigerant-event"
        ? activityEmissions(p.kg, "kg", f.refrigerants[p.gas])
        : activityEmissions(p.litres, "litres", p.fuel === "diesel" ? f.diesel : f.petrol);
    records.push({
      id: `entry-${e.id}`,
      title: `${ENTRY_KIND_LABEL[p.kind]} ${e.id}`,
      scope: "Manual entry",
      group: "Manual entries",
      tCO2e: calc.tCO2e,
      flag: "calculated",
      source: [
        { label: "Entry ID", value: e.id },
        { label: "Status", value: e.status },
        { label: "Quality tag", value: e.quality === "reported" ? "Reported (manual)" : "Estimated (manual)" },
        { label: "Attached document", value: e.documentName ?? "None" },
        ...(p.kind === "refrigerant-event" ? [{ label: "Site", value: p.siteId }] : [{ label: "Use", value: `${p.use}${p.siteId ? ` at ${p.siteId}` : ""}` }]),
      ],
      readingsTitle: "Entry details",
      readings: [
        p.kind === "refrigerant-event"
          ? { timestamp: p.date, value: `${p.kg} kg ${p.gas}` }
          : { timestamp: `${REPORTING_YEAR}-${String(p.month + 1).padStart(2, "0")}`, value: `${num(p.litres)} L ${p.fuel}` },
      ],
      factors: [p.kind === "refrigerant-event" ? f.refrigerants[p.gas] : p.fuel === "diesel" ? f.diesel : f.petrol],
      steps: [...calc.steps, ...(e.status === "approved" ? [] : ["Not yet in Scope 1: entry is " + e.status])],
      history: approvalHistory(e),
      backHref: "/data-entry",
    });
  }

  return records;
}

/** Ids known at build time, for static generation of the seeded records. */
export function staticEvidenceIds(model: Model): string[] {
  return buildEvidence(model).map((r) => r.id);
}
