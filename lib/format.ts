export function num(value: number, decimals = 0): string {
  return value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

/** Tonnes CO2e, with sensible decimals for the size (1 to 2 decimals for small figures). */
export function tonnes(t: number): string {
  if (t >= 1000) return `${num(t, 0)} tCO₂e`;
  if (t >= 10) return `${num(t, 1)} tCO₂e`;
  return `${num(t, 2)} tCO₂e`;
}

export function tShort(t: number): string {
  if (t >= 1_000_000) return `${num(t / 1_000_000, 2)} Mt`;
  if (t >= 10_000) return `${num(t / 1000, 0)} kt`;
  return `${num(t, t >= 10 ? 0 : 1)} t`;
}

export function kWh(v: number): string {
  if (v >= 1_000_000) return `${num(v / 1_000_000, 2)} GWh`;
  if (v >= 10_000) return `${num(v / 1000, 0)} MWh`;
  return `${num(v, 0)} kWh`;
}

/** QAR amounts: QAR 1.25bn, QAR 12.3M, QAR 45,000. */
export function qar(v: number): string {
  const a = Math.abs(v);
  if (a >= 1_000_000_000) return `QAR ${num(v / 1_000_000_000, 2)}bn`;
  if (a >= 1_000_000) return `QAR ${num(v / 1_000_000, 1)}M`;
  return `QAR ${num(v, 0)}`;
}

export function pct(share: number, decimals = 1): string {
  if (!Number.isFinite(share)) return "n/a";
  return `${num(share * 100, decimals)}%`;
}

export function dateTime(iso: string): string {
  return iso.replace("T", " ").slice(0, 16);
}
