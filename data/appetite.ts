import type { LimitKind } from "@/lib/calc/appetite";
import type { KriId } from "@/lib/calc/kri";

export type LimitMetric = "financed-intensity" | "red-share" | "pcaf-score" | "measured-share" | "cbam-exposure";

export interface AppetiteLimit {
  id: string;
  title: string;
  metric: LimitMetric;
  unit: "tCO2e per QAR m" | "%" | "score" | "QAR";
  kind: LimitKind;
  /** Board-approved limit (illustrative). % limits are 0–1 shares. */
  limit: number;
  linkedKri: KriId;
  setOn: string;
}

export const SEED_LIMITS: AppetiteLimit[] = [
  { id: "RA-1", title: "Financed emissions intensity", metric: "financed-intensity", unit: "tCO2e per QAR m", kind: "max", limit: 330, linkedKri: "high-carbon-share", setOn: "2026-01-28" },
  { id: "RA-2", title: "Financing to red-rated customers", metric: "red-share", unit: "%", kind: "max", limit: 0.45, linkedKri: "red-amount", setOn: "2026-01-28" },
  { id: "RA-3", title: "Portfolio PCAF score by year end", metric: "pcaf-score", unit: "score", kind: "max", limit: 3.5, linkedKri: "pcaf-score", setOn: "2026-01-28" },
  { id: "RA-4", title: "Measured share of financed emissions", metric: "measured-share", unit: "%", kind: "min", limit: 0.25, linkedKri: "measured-share", setOn: "2026-01-28" },
  { id: "RA-5", title: "EU CBAM exposure", metric: "cbam-exposure", unit: "QAR", kind: "max", limit: 1_100_000_000, linkedKri: "cbam-exposure", setOn: "2026-01-28" },
];
