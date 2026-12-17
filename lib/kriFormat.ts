import type { KriUnit } from "./calc";
import { num, pct, qar } from "./format";

export function formatKri(value: number, unit: KriUnit): string {
  switch (unit) {
    case "%":
      return pct(value, 1);
    case "score":
      return num(value, 2);
    case "QAR":
      return qar(value);
    case "count":
      return num(value, 0);
    case "min":
      return `${num(value, 0)} min`;
  }
}

/** Threshold values are edited in friendly units: percent, QAR million. */
export function toInput(value: number, unit: KriUnit): string {
  if (unit === "%") return String(Math.round(value * 1000) / 10);
  if (unit === "QAR") return String(Math.round(value / 1_000_000));
  return String(value);
}

export function fromInput(text: string, unit: KriUnit): number {
  const v = Number(text);
  if (unit === "%") return v / 100;
  if (unit === "QAR") return v * 1_000_000;
  return v;
}

export function inputUnit(unit: KriUnit): string {
  return unit === "%" ? "%" : unit === "QAR" ? "QAR m" : unit === "min" ? "min" : "";
}
