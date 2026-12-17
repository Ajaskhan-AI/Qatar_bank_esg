import { fmt } from "./core";
import { pcafScoreFor, qualityFlagFor, weightedPcafScore, type DataSource, type PcafScore, type QualityFlag } from "./quality";

export interface CustomerInput {
  id: string;
  name: string;
  sector: string;
  /** Amount outstanding, QAR */
  amountOutstanding: number;
  equity: number;
  debt: number;
  /** Customer's own Scope 1 + Scope 2, tCO2e */
  scope12T: number;
  dataSource: DataSource;
}

export interface FinancedResult {
  customerId: string;
  sector: string;
  attributionFactor: number;
  financedT: number;
  score: PcafScore;
  flag: QualityFlag;
  steps: string[];
}

/**
 * Attribution factor = amount outstanding ÷ (equity + debt).
 * Capped at 1: a bank cannot own more than 100% of a customer's emissions.
 */
export function attributionFactor(amountOutstanding: number, equity: number, debt: number): number {
  if (amountOutstanding < 0 || equity < 0 || debt < 0) {
    throw new Error("Amount, equity and debt must be non-negative");
  }
  const total = equity + debt;
  if (total <= 0) throw new Error("Customer equity + debt must be greater than zero");
  return Math.min(amountOutstanding / total, 1);
}

export function financedEmissions(c: CustomerInput): FinancedResult {
  const af = attributionFactor(c.amountOutstanding, c.equity, c.debt);
  const financedT = af * c.scope12T;
  return {
    customerId: c.id,
    sector: c.sector,
    attributionFactor: af,
    financedT,
    score: pcafScoreFor(c.dataSource),
    flag: qualityFlagFor(c.dataSource),
    steps: [
      `Attribution factor = QAR ${fmt(c.amountOutstanding, 0)} ÷ (QAR ${fmt(c.equity, 0)} + QAR ${fmt(c.debt, 0)}) = ${fmt(af * 100, 2)}%`,
      `Financed emissions = ${fmt(af * 100, 2)}% × ${fmt(c.scope12T)} tCO2e = ${fmt(financedT)} tCO2e`,
    ],
  };
}

export interface PortfolioResult {
  customers: FinancedResult[];
  totalFinancedT: number;
  bySector: { sector: string; financedT: number; amount: number }[];
  weightedScore: number | null;
}

export function portfolio(customers: CustomerInput[]): PortfolioResult {
  const results = customers.map(financedEmissions);
  const sectorMap = new Map<string, { financedT: number; amount: number }>();
  customers.forEach((c, i) => {
    const cur = sectorMap.get(c.sector) ?? { financedT: 0, amount: 0 };
    sectorMap.set(c.sector, { financedT: cur.financedT + results[i].financedT, amount: cur.amount + c.amountOutstanding });
  });
  return {
    customers: results,
    totalFinancedT: results.reduce((s, r) => s + r.financedT, 0),
    bySector: [...sectorMap.entries()]
      .map(([sector, v]) => ({ sector, ...v }))
      .sort((a, b) => b.financedT - a.financedT),
    weightedScore: weightedPcafScore(results.map((r) => ({ financedT: r.financedT, score: r.score }))),
  };
}
