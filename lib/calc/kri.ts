import { ragStatus, type Direction, type Rag } from "./rag";
import type { Role } from "./workflow";

export type KriId =
  | "measured-share"
  | "pcaf-score"
  | "high-carbon-share"
  | "red-amount"
  | "intensity-breaches"
  | "cbam-exposure"
  | "dc-outage"
  | "pending-entries";

export type KriUnit = "%" | "score" | "QAR" | "count" | "min";

export interface KriDefinition {
  id: KriId;
  number: number;
  name: string;
  description: string;
  unit: KriUnit;
  direction: Direction;
  /** Default thresholds (illustrative). For % KRIs, values are 0–1 shares. */
  amber: number;
  red: number;
  owner: Role;
}

export interface KriThresholds {
  amber: number;
  red: number;
}

/** Customers above this intensity count towards KRI 5 (tCO2e per QAR million revenue). Illustrative. */
export const INTENSITY_LIMIT_T_PER_QAR_M = 400;

/** Sectors treated as high-carbon for KRI 3. */
export const HIGH_CARBON_SECTORS = ["Aluminium", "Fertilisers", "Steel", "Cement", "Petrochemicals", "Utilities"];

export const KRI_DEFINITIONS: KriDefinition[] = [
  {
    id: "measured-share",
    number: 1,
    name: "Measured share of financed emissions",
    description: "Share of financed emissions backed by meter data rather than reports or estimates.",
    unit: "%",
    direction: "higher-better",
    amber: 0.4,
    red: 0.2,
    owner: "maker",
  },
  {
    id: "pcaf-score",
    number: 2,
    name: "Portfolio PCAF data quality score",
    description: "Financed-emissions-weighted average PCAF score (1 best, 5 weakest).",
    unit: "score",
    direction: "lower-better",
    amber: 3.0,
    red: 3.6,
    owner: "maker",
  },
  {
    id: "high-carbon-share",
    number: 3,
    name: "Financed emissions in high-carbon sectors",
    description: "Aluminium, fertilisers, steel, cement, petrochemicals and utilities.",
    unit: "%",
    direction: "lower-better",
    amber: 0.92,
    red: 0.97,
    owner: "checker",
  },
  {
    id: "red-amount",
    number: 4,
    name: "Amount outstanding with red carbon-cost rating",
    description: "Financing to customers whose carbon cost is above the red threshold of EBITDA.",
    unit: "QAR",
    direction: "lower-better",
    amber: 2_000_000_000,
    red: 4_500_000_000,
    owner: "checker",
  },
  {
    id: "intensity-breaches",
    number: 5,
    name: `Customers above ${INTENSITY_LIMIT_T_PER_QAR_M} tCO2e per QAR million revenue`,
    description: "Number of customers whose emissions intensity is above the bank's limit.",
    unit: "count",
    direction: "lower-better",
    amber: 6,
    red: 10,
    owner: "checker",
  },
  {
    id: "cbam-exposure",
    number: 6,
    name: "EU CBAM exposure",
    description: "Estimated annual CBAM charges on customers' exports to the EU.",
    unit: "QAR",
    direction: "lower-better",
    amber: 600_000_000,
    red: 1_200_000_000,
    owner: "checker",
  },
  {
    id: "dc-outage",
    number: 7,
    name: "Data-centre outage minutes this month",
    description: "Minutes on UPS battery or out of thermal limits, from the ICT resilience monitor.",
    unit: "min",
    direction: "lower-better",
    amber: 10,
    red: 30,
    owner: "checker",
  },
  {
    id: "pending-entries",
    number: 8,
    name: "Manual entries awaiting approval",
    description: "Entries submitted but not yet approved or rejected by a checker.",
    unit: "count",
    direction: "lower-better",
    amber: 3,
    red: 6,
    owner: "checker",
  },
];

export function kriDefinition(id: KriId): KriDefinition {
  const d = KRI_DEFINITIONS.find((k) => k.id === id);
  if (!d) throw new Error(`Unknown KRI ${id}`);
  return d;
}

export function kriStatus(def: KriDefinition, value: number, thresholds?: KriThresholds): Rag {
  const t = thresholds ?? def;
  return ragStatus(value, t.amber, t.red, def.direction);
}

/** Thresholds must be ordered the right way for the KRI's direction. */
export function validThresholds(def: KriDefinition, t: KriThresholds): boolean {
  if (!Number.isFinite(t.amber) || !Number.isFinite(t.red)) return false;
  return def.direction === "lower-better" ? t.amber <= t.red : t.amber >= t.red;
}

export interface KriValue {
  def: KriDefinition;
  value: number;
  thresholds: KriThresholds;
  status: Rag;
  /** 12 points: 11 seeded months plus the current value */
  trend: number[];
}

export function evaluateKris(
  values: Record<KriId, number>,
  history: Record<KriId, number[]>,
  overrides: Partial<Record<KriId, KriThresholds>> = {},
): KriValue[] {
  return KRI_DEFINITIONS.map((def) => {
    const thresholds = overrides[def.id] ?? { amber: def.amber, red: def.red };
    const value = values[def.id];
    return { def, value, thresholds, status: kriStatus(def, value, thresholds), trend: [...history[def.id], value] };
  });
}

/** Emissions intensity, tCO2e per QAR million revenue. */
export function emissionsIntensity(scope12T: number, revenueQAR: number): number {
  if (revenueQAR <= 0) return Infinity;
  return scope12T / (revenueQAR / 1_000_000);
}
