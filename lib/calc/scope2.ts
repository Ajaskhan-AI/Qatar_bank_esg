import type { FactorSet } from "../factors/types";
import { activityEmissions, fmt, kgToTonnes, type CalcResult } from "./core";

/** Location-based Scope 2: kWh × grid average factor. */
export function scope2LocationBased(kWh: number, factors: FactorSet): CalcResult {
  return activityEmissions(kWh, "kWh", factors.gridElectricity);
}

/**
 * Market-based Scope 2: kWh covered by certificates count as zero;
 * the rest uses the residual-mix factor.
 */
export function scope2MarketBased(
  kWh: number,
  certifiedKWh: number,
  factors: FactorSet,
): CalcResult {
  if (certifiedKWh < 0 || !Number.isFinite(certifiedKWh)) {
    throw new Error(`certifiedKWh must be a non-negative number, got ${certifiedKWh}`);
  }
  const covered = Math.min(certifiedKWh, kWh);
  const uncovered = kWh - covered;
  const base = activityEmissions(uncovered, "kWh", factors.residualMix);
  return {
    kgCO2e: base.kgCO2e,
    tCO2e: kgToTonnes(base.kgCO2e),
    steps: [
      `${fmt(kWh)} kWh total − ${fmt(covered)} kWh covered by ${factors.certificateScheme} = ${fmt(uncovered)} kWh uncovered`,
      ...base.steps,
    ],
    factorIds: base.factorIds,
  };
}

export interface Scope2Pair {
  locationBased: CalcResult;
  marketBased: CalcResult;
  certificateCoverage: number; // 0–1
}

export function scope2(kWh: number, certifiedKWh: number, factors: FactorSet): Scope2Pair {
  return {
    locationBased: scope2LocationBased(kWh, factors),
    marketBased: scope2MarketBased(kWh, certifiedKWh, factors),
    certificateCoverage: kWh > 0 ? Math.min(certifiedKWh, kWh) / kWh : 0,
  };
}
