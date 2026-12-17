import type { EmissionFactor } from "../factors/types";

/** A calculation result that carries its own audit trail. */
export interface CalcResult {
  kgCO2e: number;
  tCO2e: number;
  /** Human-readable calculation steps, with the actual numbers */
  steps: string[];
  factorIds: string[];
}

export function kgToTonnes(kg: number): number {
  return kg / 1000;
}

export function round(value: number, decimals = 2): number {
  const p = 10 ** decimals;
  return Math.round(value * p) / p;
}

export function fmt(value: number, decimals = 2): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

function assertNonNegative(name: string, value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} must be a non-negative number, got ${value}`);
  }
}

/** Core formula: emissions = activity data × emission factor. */
export function activityEmissions(
  activity: number,
  activityUnit: string,
  factor: EmissionFactor,
): CalcResult {
  assertNonNegative("activity", activity);
  const kg = activity * factor.value;
  return {
    kgCO2e: kg,
    tCO2e: kgToTonnes(kg),
    steps: [
      `${fmt(activity)} ${activityUnit} × ${fmt(factor.value, 4)} ${factor.unit} = ${fmt(kg)} kgCO2e`,
      `${fmt(kg)} kgCO2e ÷ 1,000 = ${fmt(kgToTonnes(kg), 3)} tCO2e`,
    ],
    factorIds: [factor.id],
  };
}

/** Add several results together, keeping all their steps. */
export function sumResults(results: CalcResult[]): CalcResult {
  const kg = results.reduce((s, r) => s + r.kgCO2e, 0);
  return {
    kgCO2e: kg,
    tCO2e: kgToTonnes(kg),
    steps: results.flatMap((r) => r.steps),
    factorIds: [...new Set(results.flatMap((r) => r.factorIds))],
  };
}
