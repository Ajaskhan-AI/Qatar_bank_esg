import type { KriId } from "@/lib/calc/kri";
import { rng } from "./generate";

/**
 * Seeded 11-month history (Jan–Nov 2026) for each KRI, drawn around the starting value
 * with a gentle drift, so the trend sparkline has context. Deterministic.
 */
const DRIFT: Record<KriId, number> = {
  "measured-share": -0.6, // was lower earlier in the year
  "pcaf-score": 0.08, // was slightly weaker
  "high-carbon-share": 0.02,
  "red-amount": -0.1,
  "intensity-breaches": 0,
  "cbam-exposure": -0.15,
  "dc-outage": 0.3,
  "pending-entries": 0.5,
};

export function kriHistory(start: Record<KriId, number>): Record<KriId, number[]> {
  const r = rng(2026);
  const out = {} as Record<KriId, number[]>;
  for (const id of Object.keys(DRIFT) as KriId[]) {
    const base = start[id];
    out[id] = Array.from({ length: 11 }, (_, i) => {
      const t = (11 - i) / 11; // 1 in January, small in November
      const v = base * (1 + DRIFT[id] * t) * (0.94 + r() * 0.12);
      return id === "intensity-breaches" || id === "pending-entries" || id === "dc-outage" ? Math.max(0, Math.round(v)) : v;
    });
  }
  return out;
}
