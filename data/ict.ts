export interface IctIncident {
  id: string;
  /** ISO date-time */
  at: string;
  title: string;
  minutes: number;
  /** Counts towards outage minutes (on battery, or out of thermal limits) */
  outage: boolean;
  severity: "low" | "medium" | "high";
}

/** Seeded incident log for the primary data centre. */
export const SEED_INCIDENTS: IctIncident[] = [
  { id: "INC-0412", at: "2026-09-08T14:32:00.000Z", title: "Chiller 2 trip, standby chiller started", minutes: 6, outage: false, severity: "medium" },
  { id: "INC-0418", at: "2026-10-19T03:10:00.000Z", title: "Mains voltage dip, generator start", minutes: 3, outage: true, severity: "medium" },
  { id: "INC-0423", at: "2026-11-25T22:47:00.000Z", title: "Humidity below 40% in hall B", minutes: 35, outage: false, severity: "low" },
  { id: "INC-0427", at: "2026-12-03T11:05:00.000Z", title: "UPS on battery 4 min", minutes: 4, outage: true, severity: "high" },
  { id: "INC-0431", at: "2026-12-09T15:18:00.000Z", title: "Rack temperature above 27 °C for 12 min", minutes: 12, outage: true, severity: "medium" },
];

/** Live panel base values and alert thresholds (illustrative). */
export const DC_PANEL = {
  mainsKW: { base: 492, max: 560 },
  upsLoadPct: { base: 58, max: 80 },
  rackKW: { base: 286, max: 330 },
  temperatureC: { base: 24.1, max: 27 },
  humidityPct: { base: 47, min: 40, max: 60 },
};
