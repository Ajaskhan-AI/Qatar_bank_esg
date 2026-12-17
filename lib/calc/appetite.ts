export type LimitKind = "max" | "min";
export type LimitStatus = "within" | "near" | "breached";

export const LIMIT_STATUS_LABEL: Record<LimitStatus, string> = {
  within: "Within appetite",
  near: "Near limit",
  breached: "Breached",
};

/** Margin used for "near limit": within 10% of the limit. */
export const NEAR_MARGIN = 0.1;

/**
 * max limit (value must stay at or below): breached above the limit, near from 90% of it.
 * min limit (value must stay at or above): breached below the limit, near up to 110% of it.
 */
export function limitStatus(value: number, limit: number, kind: LimitKind, margin = NEAR_MARGIN): LimitStatus {
  if (kind === "max") {
    if (value > limit) return "breached";
    if (value >= limit * (1 - margin)) return "near";
    return "within";
  }
  if (value < limit) return "breached";
  if (value <= limit * (1 + margin)) return "near";
  return "within";
}

/** How much of the limit is used, as a share (1 = at the limit). For min limits, limit ÷ value. */
export function limitUsage(value: number, limit: number, kind: LimitKind): number {
  if (kind === "max") return limit > 0 ? value / limit : Infinity;
  return value > 0 ? limit / value : Infinity;
}
