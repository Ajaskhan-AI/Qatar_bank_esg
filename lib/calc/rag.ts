export type Rag = "green" | "amber" | "red";

export const RAG_LABEL: Record<Rag, string> = { green: "Green", amber: "Amber", red: "Red" };

export type Direction = "lower-better" | "higher-better";

/**
 * RAG status against two thresholds.
 * lower-better: green while value ≤ amber, amber while ≤ red, else red.
 * higher-better: green while value ≥ amber, amber while ≥ red, else red.
 */
export function ragStatus(value: number, amber: number, red: number, direction: Direction): Rag {
  if (direction === "lower-better") {
    if (value <= amber) return "green";
    if (value <= red) return "amber";
    return "red";
  }
  if (value >= amber) return "green";
  if (value >= red) return "amber";
  return "red";
}
