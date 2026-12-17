export type RiskCategory = "Transition" | "Physical" | "Legal" | "Reputational" | "Data";
export const RISK_CATEGORIES: RiskCategory[] = ["Transition", "Physical", "Legal", "Reputational", "Data"];

export type Level = 1 | 2 | 3 | 4 | 5;

export interface Risk {
  id: string;
  title: string;
  category: RiskCategory;
  cause: string;
  impactOn: { credit: boolean; market: boolean; operational: boolean };
  owner: "maker" | "checker";
  likelihood: Level;
  impact: Level;
  controls: string;
  residualLikelihood: Level;
  residualImpact: Level;
  actions: string;
  reviewDate: string;
  linkedKris: string[];
  /** Which residual field follows live data, if any */
  liveLink?: "estimated-data" | "cbam" | "dc-power" | "carbon-cost";
}

export function riskScore(likelihood: number, impact: number): number {
  return likelihood * impact;
}

export type RiskBand = "low" | "medium" | "high";

/** 1–5 low, 6–12 medium, 15–25 high (illustrative bands). */
export function riskBand(score: number): RiskBand {
  if (score >= 15) return "high";
  if (score >= 6) return "medium";
  return "low";
}

const clampLevel = (n: number): Level => Math.max(1, Math.min(5, Math.round(n))) as Level;

/** Residual likelihood of "disclosure errors from estimated data" falls as the measured share rises. */
export function likelihoodFromMeasuredShare(measuredShare: number): Level {
  if (measuredShare < 0.1) return 5;
  if (measuredShare < 0.25) return 4;
  if (measuredShare < 0.5) return 3;
  if (measuredShare < 0.75) return 2;
  return 1;
}

/** Residual impact of the CBAM risk follows total CBAM exposure (QAR). */
export function impactFromCbam(exposureQAR: number): Level {
  const m = exposureQAR / 1_000_000;
  if (m < 25) return 1;
  if (m < 75) return 2;
  if (m < 150) return 3;
  if (m < 300) return 4;
  return 5;
}

/** Residual likelihood of data-centre power disruption follows outage minutes this month. */
export function likelihoodFromOutage(minutes: number): Level {
  return clampLevel(1 + minutes / 10);
}

/** Residual impact of carbon cost on customers follows the share of financing that is red-rated. */
export function impactFromRedShare(redShare: number): Level {
  if (redShare < 0.05) return 1;
  if (redShare < 0.1) return 2;
  if (redShare < 0.2) return 3;
  if (redShare < 0.35) return 4;
  return 5;
}

export interface LiveInputs {
  measuredShare: number;
  cbamExposureQAR: number;
  outageMinutes: number;
  redShare: number;
}

/** Applies the live links to a risk's residual rating. Risks without a link are returned unchanged. */
export function applyLiveLink(risk: Risk, live: LiveInputs): Risk {
  switch (risk.liveLink) {
    case "estimated-data":
      return { ...risk, residualLikelihood: likelihoodFromMeasuredShare(live.measuredShare) };
    case "cbam":
      return { ...risk, residualImpact: impactFromCbam(live.cbamExposureQAR) };
    case "dc-power":
      return { ...risk, residualLikelihood: likelihoodFromOutage(live.outageMinutes) };
    case "carbon-cost":
      return { ...risk, residualImpact: impactFromRedShare(live.redShare) };
    default:
      return risk;
  }
}

export const LIVE_LINK_NOTE: Record<NonNullable<Risk["liveLink"]>, string> = {
  "estimated-data": "Residual likelihood follows the measured share of financed emissions",
  cbam: "Residual impact follows total CBAM exposure",
  "dc-power": "Residual likelihood follows data-centre outage minutes",
  "carbon-cost": "Residual impact follows the share of financing rated red",
};
