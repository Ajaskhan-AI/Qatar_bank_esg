import { fmt } from "./core";
import type { Rag } from "./rag";

/** Sectors in scope of the EU CBAM (simplified list for the demo). */
export const CBAM_SECTORS = ["Aluminium", "Fertilisers", "Steel", "Cement", "Hydrogen"] as const;

export function isCbamSector(sector: string): boolean {
  return (CBAM_SECTORS as readonly string[]).includes(sector);
}

export interface CarbonCostThresholds {
  /** Carbon cost ÷ EBITDA at which a customer turns amber (0–1) */
  amber: number;
  /** Above this share a customer is red (0–1) */
  red: number;
}

/** Illustrative defaults: green < 5%, amber 5 to 10%, red > 10%. */
export const DEFAULT_CARBON_THRESHOLDS: CarbonCostThresholds = { amber: 0.05, red: 0.1 };

/** Carbon cost (QAR) = Scope 1+2 (tCO2e) × carbon price (QAR per tCO2e). */
export function carbonCost(scope12T: number, priceQAR: number): number {
  if (scope12T < 0 || priceQAR < 0) throw new Error("Emissions and carbon price must be non-negative");
  return scope12T * priceQAR;
}

/** Carbon cost as a share of EBITDA (0–1). A loss-making customer (EBITDA ≤ 0) is treated as fully exposed. */
export function carbonCostShare(cost: number, ebitda: number): number {
  if (ebitda <= 0) return cost > 0 ? Infinity : 0;
  return cost / ebitda;
}

export function carbonCostRating(share: number, t: CarbonCostThresholds = DEFAULT_CARBON_THRESHOLDS): Rag {
  if (share < t.amber) return "green";
  if (share <= t.red) return "amber";
  return "red";
}

/** CBAM exposure (QAR) = Scope 1+2 × EU export share × EU carbon price (QAR). Zero outside CBAM sectors. */
export function cbamExposure(sector: string, scope12T: number, euExportShare: number, euPriceQAR: number): number {
  if (!isCbamSector(sector)) return 0;
  if (euExportShare < 0 || euExportShare > 1) throw new Error("EU export share must be between 0 and 1");
  return scope12T * euExportShare * euPriceQAR;
}

export interface TransitionInput {
  id: string;
  sector: string;
  amountOutstanding: number;
  ebitda: number;
  scope12T: number;
  euExportShare: number;
}

export interface TransitionResult {
  customerId: string;
  sector: string;
  amountOutstanding: number;
  carbonCostQAR: number;
  shareOfEbitda: number;
  rating: Rag;
  cbamQAR: number;
  steps: string[];
}

export function transitionRisk(
  c: TransitionInput,
  priceQAR: number,
  euPrice: number,
  t: CarbonCostThresholds = DEFAULT_CARBON_THRESHOLDS,
): TransitionResult {
  const cost = carbonCost(c.scope12T, priceQAR);
  const share = carbonCostShare(cost, c.ebitda);
  const cbam = cbamExposure(c.sector, c.scope12T, c.euExportShare, euPrice);
  return {
    customerId: c.id,
    sector: c.sector,
    amountOutstanding: c.amountOutstanding,
    carbonCostQAR: cost,
    shareOfEbitda: share,
    rating: carbonCostRating(share, t),
    cbamQAR: cbam,
    steps: [
      `Carbon cost = ${fmt(c.scope12T)} tCO2e × QAR ${fmt(priceQAR, 0)} = QAR ${fmt(cost, 0)}`,
      `Share of EBITDA = QAR ${fmt(cost, 0)} ÷ QAR ${fmt(c.ebitda, 0)} = ${fmt(share * 100, 1)}%`,
      ...(cbam > 0
        ? [`CBAM exposure = ${fmt(c.scope12T)} tCO2e × ${fmt(c.euExportShare * 100, 0)}% EU exports × QAR ${fmt(euPrice, 0)} = QAR ${fmt(cbam, 0)}`]
        : []),
    ],
  };
}

export interface TransitionPortfolio {
  results: TransitionResult[];
  amountByRating: Record<Rag, number>;
  countByRating: Record<Rag, number>;
  cbamTotalQAR: number;
  /** sector → rating → amount outstanding */
  heatmap: { sector: string; cells: Record<Rag, { count: number; amount: number }> }[];
}

export function transitionPortfolio(results: TransitionResult[]): TransitionPortfolio {
  const amountByRating: Record<Rag, number> = { green: 0, amber: 0, red: 0 };
  const countByRating: Record<Rag, number> = { green: 0, amber: 0, red: 0 };
  const sectors = new Map<string, Record<Rag, { count: number; amount: number }>>();
  for (const r of results) {
    amountByRating[r.rating] += r.amountOutstanding;
    countByRating[r.rating] += 1;
    const cells = sectors.get(r.sector) ?? {
      green: { count: 0, amount: 0 },
      amber: { count: 0, amount: 0 },
      red: { count: 0, amount: 0 },
    };
    cells[r.rating].count += 1;
    cells[r.rating].amount += r.amountOutstanding;
    sectors.set(r.sector, cells);
  }
  return {
    results,
    amountByRating,
    countByRating,
    cbamTotalQAR: results.reduce((s, r) => s + r.cbamQAR, 0),
    heatmap: [...sectors.entries()]
      .map(([sector, cells]) => ({ sector, cells }))
      .sort((a, b) => b.cells.red.amount + b.cells.amber.amount - (a.cells.red.amount + a.cells.amber.amount)),
  };
}
