/**
 * Simulated live power readings. Runs only in the browser (from effects),
 * never during render, so server and client HTML always match.
 */

/** Average kW over a month from its kWh total. */
export function averageKW(monthKWh: number, daysInMonth = 31): number {
  return monthKWh / (daysInMonth * 24);
}

/**
 * Next reading: a bounded random walk around the base load,
 * staying within ±12% of base.
 */
export function nextReading(base: number, previous: number, random: () => number = Math.random): number {
  const step = (random() - 0.5) * base * 0.04;
  const pull = (base - previous) * 0.15; // drift back towards base
  const next = previous + step + pull;
  return Math.min(base * 1.12, Math.max(base * 0.88, next));
}
