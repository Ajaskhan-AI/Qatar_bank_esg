export interface GapFillResult {
  values: number[];
  /** Indexes that were missing and have been filled */
  filled: number[];
  /** Share of readings actually received, 0–1 */
  completeness: number;
}

/**
 * Fill missing monthly readings with the average of the nearest readings
 * before and after the gap (or the one that exists, at the edges).
 * Filled values are flagged so the UI can mark them as estimated.
 */
export function gapFill(series: (number | null)[]): GapFillResult {
  const present = series.filter((v): v is number => v !== null);
  if (present.length === 0) {
    return { values: series.map(() => 0), filled: series.map((_, i) => i), completeness: 0 };
  }
  const filled: number[] = [];
  const values = series.map((v, i) => {
    if (v !== null) return v;
    filled.push(i);
    let prev: number | null = null;
    for (let j = i - 1; j >= 0; j--) if (series[j] !== null) { prev = series[j]; break; }
    let next: number | null = null;
    for (let j = i + 1; j < series.length; j++) if (series[j] !== null) { next = series[j]; break; }
    if (prev !== null && next !== null) return (prev + next) / 2;
    return (prev ?? next) as number;
  });
  return { values, filled, completeness: present.length / series.length };
}
