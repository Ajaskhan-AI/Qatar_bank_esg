import {
  DEFAULT_CARBON_THRESHOLDS,
  transitionPortfolio,
  transitionRisk,
  type CarbonCostThresholds,
  type TransitionInput,
  type TransitionPortfolio,
} from "./transition";

export type ScenarioId = "current" | "delayed" | "netzero";
export type ScenarioYear = 2030 | 2040 | 2050;
export const SCENARIO_YEARS: ScenarioYear[] = [2030, 2040, 2050];

export interface Scenario {
  id: ScenarioId;
  name: string;
  description: string;
  /** Illustrative carbon price path, QAR per tCO2e */
  priceQAR: Record<ScenarioYear, number>;
}

/** Simplified, illustrative scenarios inspired by NGFS-style pathways; not official NGFS data. */
export const SCENARIOS: Scenario[] = [
  {
    id: "current",
    name: "Current policies",
    description: "Only today's policies stay in place. Carbon prices stay low.",
    priceQAR: { 2030: 60, 2040: 100, 2050: 140 },
  },
  {
    id: "delayed",
    name: "Delayed transition",
    description: "Little action until 2030, then a sudden and sharp rise in carbon prices.",
    priceQAR: { 2030: 40, 2040: 520, 2050: 800 },
  },
  {
    id: "netzero",
    name: "Net zero 2050",
    description: "Early, orderly action. Carbon prices are high and keep rising.",
    priceQAR: { 2030: 420, 2040: 760, 2050: 1050 },
  },
];

export function scenarioById(id: ScenarioId): Scenario {
  const s = SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
}

export interface ScenarioResult extends TransitionPortfolio {
  scenario: ScenarioId;
  year: ScenarioYear;
  priceQAR: number;
  totalCarbonCostQAR: number;
  amountAtRiskQAR: number;
}

/**
 * Applies one scenario and year to every customer.
 * Simplification: customers' current Scope 1+2 is held constant.
 */
export function runScenario(
  customers: TransitionInput[],
  scenario: Scenario,
  year: ScenarioYear,
  euPriceQAR: number,
  t: CarbonCostThresholds = DEFAULT_CARBON_THRESHOLDS,
): ScenarioResult {
  const price = scenario.priceQAR[year];
  const pf = transitionPortfolio(customers.map((c) => transitionRisk(c, price, euPriceQAR, t)));
  return {
    ...pf,
    scenario: scenario.id,
    year,
    priceQAR: price,
    totalCarbonCostQAR: pf.results.reduce((s, r) => s + r.carbonCostQAR, 0),
    amountAtRiskQAR: pf.amountByRating.red,
  };
}

/** The full grid: every scenario × every year. */
export function scenarioGrid(
  customers: TransitionInput[],
  euPriceQAR: number,
  t: CarbonCostThresholds = DEFAULT_CARBON_THRESHOLDS,
): ScenarioResult[] {
  return SCENARIOS.flatMap((s) => SCENARIO_YEARS.map((y) => runScenario(customers, s, y, euPriceQAR, t)));
}
