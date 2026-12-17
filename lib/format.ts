export function num(value: number, decimals = 0): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** Tonnes CO2e, with sensible decimals for the size. */
export function tonnes(t: number): string {
  if (t >= 1000) return `${num(t, 0)} tCO₂e`;
  if (t >= 10) return `${num(t, 1)} tCO₂e`;
  return `${num(t, 2)} tCO₂e`;
}

export function kWh(v: number): string {
  if (v >= 1_000_000) return `${num(v / 1_000_000, 2)} GWh`;
  if (v >= 10_000) return `${num(v / 1000, 0)} MWh`;
  return `${num(v, 0)} kWh`;
}

export function money(v: number, currency: string): string {
  if (v >= 1_000_000) return `${currency} ${num(v / 1_000_000, 1)}M`;
  return `${currency} ${num(v, 0)}`;
}

export function pct(share: number, decimals = 1): string {
  return `${num(share * 100, decimals)}%`;
}
