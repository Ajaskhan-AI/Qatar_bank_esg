import type { PcafScore } from "./quality";
import { isCbamSector } from "./transition";

export type YesNo = "yes" | "no";

export interface OnboardingAnswers {
  sector: string;
  /** Does the customer know its electricity and fuel use (bills, logs)? */
  energyKnown: "yes" | "partly" | "no";
  emissionsReported: YesNo;
  verified: YesNo;
  euExports: YesNo;
  transitionPlan: "yes" | "in-progress" | "no";
  /** Audited financial statements available (revenue, equity, debt) */
  financialsAvailable: YesNo;
}

export type Recommendation = "connect-meters" | "request-bills" | "request-report";

export const RECOMMENDATION_LABEL: Record<Recommendation, string> = {
  "connect-meters": "Connect Kuroshio meters",
  "request-bills": "Request energy bills and fuel logs",
  "request-report": "Request the emissions report and its verification statement",
};

export interface OnboardingResult {
  /** 0–100, higher is better */
  climateDataScore: number;
  provisionalPcaf: PcafScore;
  recommendation: Recommendation;
  reasons: string[];
}

export function onboardingCheck(a: OnboardingAnswers): OnboardingResult {
  const reasons: string[] = [];
  let score = 0;

  if (a.emissionsReported === "yes") {
    score += 30;
    reasons.push("Reports its own emissions (+30)");
    if (a.verified === "yes") {
      score += 20;
      reasons.push("Report is third-party verified (+20)");
    }
  }
  if (a.energyKnown === "yes") {
    score += 25;
    reasons.push("Knows its energy and fuel use (+25)");
  } else if (a.energyKnown === "partly") {
    score += 10;
    reasons.push("Partly knows its energy use (+10)");
  }
  if (a.transitionPlan === "yes") {
    score += 15;
    reasons.push("Has a transition plan (+15)");
  } else if (a.transitionPlan === "in-progress") {
    score += 7;
    reasons.push("Transition plan in progress (+7)");
  }
  if (a.financialsAvailable === "yes") {
    score += 10;
    reasons.push("Audited financials available (+10)");
  }
  if (a.euExports === "yes" && isCbamSector(a.sector)) {
    score -= 10;
    reasons.push("Exports CBAM goods to the EU without measured data (−10)");
  }
  score = Math.max(0, Math.min(100, score));

  let provisionalPcaf: PcafScore;
  if (a.emissionsReported === "yes" && a.verified === "yes") provisionalPcaf = 1;
  else if (a.emissionsReported === "yes" || a.energyKnown === "yes") provisionalPcaf = 2;
  else if (a.energyKnown === "partly") provisionalPcaf = 3;
  else if (a.financialsAvailable === "yes") provisionalPcaf = 4;
  else provisionalPcaf = 5;

  let recommendation: Recommendation;
  if (a.emissionsReported === "yes" && a.verified === "no") recommendation = "request-report";
  else if (a.emissionsReported === "yes") recommendation = isCbamSector(a.sector) && a.euExports === "yes" ? "connect-meters" : "request-report";
  else if (a.energyKnown === "yes") recommendation = "request-bills";
  else recommendation = "connect-meters";

  return { climateDataScore: score, provisionalPcaf, recommendation, reasons };
}
