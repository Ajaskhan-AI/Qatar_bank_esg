export type Role = "maker" | "checker" | "board";

export const ROLE_LABEL: Record<Role, string> = {
  maker: "Sustainability analyst (maker)",
  checker: "Risk manager (checker)",
  board: "Board viewer (read-only)",
};

export const ROLE_SHORT: Record<Role, string> = {
  maker: "Sustainability analyst",
  checker: "Risk manager",
  board: "Board viewer",
};

export type EntryStatus = "pending" | "approved" | "rejected";
/** Who submitted: a bank role, or a customer through the portal. */
export type Submitter = Role | "customer";

export interface Reviewable {
  status: EntryStatus;
  submittedBy: Submitter;
}

/** Maker-checker: only a risk manager may approve, never their own entry, and only while pending. */
export function canApprove(entry: Reviewable, role: Role): boolean {
  if (entry.status !== "pending") return false;
  if (role !== "checker") return false;
  return entry.submittedBy !== role;
}

/** Explains why the current role cannot approve, for the UI. */
export function approvalBlockReason(entry: Reviewable, role: Role): string | null {
  if (entry.status !== "pending") return "Already reviewed";
  if (role === "board") return "Board viewers are read-only";
  if (entry.submittedBy === role) return "You submitted this entry. Another person must approve it.";
  if (role !== "checker") return "Switch to Risk manager to approve";
  return null;
}

export function canEdit(role: Role): boolean {
  return role !== "board";
}

/** Risk-appetite limits are changed by the risk manager only. */
export function canChangeLimits(role: Role): boolean {
  return role === "checker";
}
