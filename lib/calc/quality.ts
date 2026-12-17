/** Data-quality flag shown on every figure. */
export type QualityFlag = "measured" | "calculated" | "estimated";

/** PCAF data quality score: 1 = best, 5 = weakest. */
export type PcafScore = 1 | 2 | 3 | 4 | 5;

/** Where a customer's Scope 1+2 figure comes from. */
export type DataSource =
  | "verified-report" // 1
  | "reported" // 2
  | "kuroshio-metered" // 2
  | "energy-bills" // 2
  | "physical-activity" // 3
  | "revenue-intensity" // 4
  | "asset-average"; // 5

export const DATA_SOURCE_LABEL: Record<DataSource, string> = {
  "verified-report": "Reported, third-party verified",
  reported: "Reported, unverified",
  "kuroshio-metered": "Measured by Kuroshio meters",
  "energy-bills": "Calculated from customer energy bills and fuel logs",
  "physical-activity": "Estimated from production data",
  "revenue-intensity": "Estimated from revenue × sector intensity",
  "asset-average": "Estimated from amount outstanding × sector average",
};

export const DATA_SOURCE_SHORT: Record<DataSource, string> = {
  "verified-report": "Verified report",
  reported: "Reported by customer",
  "kuroshio-metered": "Kuroshio meters",
  "energy-bills": "Energy bills",
  "physical-activity": "Production data",
  "revenue-intensity": "Revenue × sector intensity",
  "asset-average": "Amount × sector average",
};

/** Simplified PCAF scoring rules used in the demo (CLAUDE.md §6.5). */
export function pcafScoreFor(source: DataSource): PcafScore {
  switch (source) {
    case "verified-report":
      return 1;
    case "reported":
    case "kuroshio-metered":
    case "energy-bills":
      return 2;
    case "physical-activity":
      return 3;
    case "revenue-intensity":
      return 4;
    case "asset-average":
      return 5;
  }
}

/** The data source that corresponds to a PCAF score (used for provisional onboarding scores). */
export function dataSourceForScore(score: PcafScore): DataSource {
  return (["verified-report", "reported", "physical-activity", "revenue-intensity", "asset-average"] as const)[score - 1];
}

export function qualityFlagFor(source: DataSource): QualityFlag {
  switch (source) {
    case "kuroshio-metered":
      return "measured";
    case "verified-report":
    case "reported":
    case "energy-bills":
      return "calculated";
    default:
      return "estimated";
  }
}

/**
 * Portfolio score = financed-emissions-weighted average of customer scores.
 * Returns null for an empty portfolio or one with zero financed emissions.
 */
export function weightedPcafScore(items: { financedT: number; score: PcafScore }[]): number | null {
  const total = items.reduce((s, i) => s + i.financedT, 0);
  if (total <= 0) return null;
  return items.reduce((s, i) => s + i.financedT * i.score, 0) / total;
}

/** Share (0–1) of emissions, by weight, that carry each quality flag. */
export function qualityShares(items: { tCO2e: number; flag: QualityFlag }[]): Record<QualityFlag, number> {
  const total = items.reduce((s, i) => s + i.tCO2e, 0);
  const shares: Record<QualityFlag, number> = { measured: 0, calculated: 0, estimated: 0 };
  if (total <= 0) return shares;
  for (const i of items) shares[i.flag] += i.tCO2e / total;
  return shares;
}

/** Count of customers at each PCAF score, for the distribution chart. */
export function scoreDistribution(scores: PcafScore[]): Record<PcafScore, number> {
  const dist: Record<PcafScore, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const s of scores) dist[s] += 1;
  return dist;
}
