import type { EntryStatus, Role, Submitter } from "./calc/workflow";
import type { OnboardingAnswers, OnboardingResult } from "./calc/onboarding";
import type { RefrigerantType } from "./factors/types";

export type EntryKind =
  | "reported-emissions"
  | "production-data"
  | "fuel-log"
  | "refrigerant-event"
  | "customer-bill"
  | "new-customer";

export const ENTRY_KIND_LABEL: Record<EntryKind, string> = {
  "reported-emissions": "Reported emissions",
  "production-data": "Production data",
  "fuel-log": "Fuel log",
  "refrigerant-event": "Refrigerant event",
  "customer-bill": "Customer energy bill",
  "new-customer": "New customer (questionnaire)",
};

/** Manual data is never "measured". */
export type EntryQuality = "reported" | "estimated";

export type EntryPayload =
  | { kind: "reported-emissions"; customerId: string; scope12T: number; verified: boolean; period: string }
  | { kind: "production-data"; customerId: string; output: number; unit: string; tPerUnit: number; period: string }
  | { kind: "fuel-log"; use: "generator" | "fleet"; siteId?: string; fuel: "diesel" | "petrol"; litres: number; month: number }
  | { kind: "refrigerant-event"; siteId: string; gas: RefrigerantType; kg: number; date: string }
  | {
      kind: "customer-bill";
      customerId: string;
      period: string;
      kWh: number;
      accountMasked: string;
      amountQAR: number;
      dieselLitres: number;
      petrolLitres: number;
    }
  | {
      kind: "new-customer";
      name: string;
      sector: string;
      amountOutstanding: number;
      revenue: number;
      answers: OnboardingAnswers;
      result: OnboardingResult;
    };

export interface Entry {
  id: string;
  payload: EntryPayload;
  status: EntryStatus;
  submittedBy: Submitter;
  submittedAt: string;
  documentName: string | null;
  quality: EntryQuality;
  reviewedBy?: Role;
  reviewedAt?: string;
  reviewComment?: string;
}

export type AuditAction =
  | "submit"
  | "approve"
  | "reject"
  | "meter-connect"
  | "risk-edit"
  | "risk-add"
  | "limit-change"
  | "kri-threshold"
  | "rating-threshold"
  | "incident"
  | "reset";

export const AUDIT_ACTION_LABEL: Record<AuditAction, string> = {
  submit: "Entry submitted",
  approve: "Entry approved",
  reject: "Entry rejected",
  "meter-connect": "Meters connected",
  "risk-edit": "Risk edited",
  "risk-add": "Risk added",
  "limit-change": "Limit changed",
  "kri-threshold": "KRI threshold changed",
  "rating-threshold": "Rating threshold changed",
  incident: "ICT incident logged",
  reset: "Demo reset",
};

export interface AuditEvent {
  id: string;
  at: string;
  actor: Submitter | "system";
  action: AuditAction;
  target: string;
  before?: string;
  after?: string;
  comment?: string;
}

export function qualityForKind(kind: EntryKind): EntryQuality {
  return kind === "production-data" || kind === "new-customer" ? "estimated" : "reported";
}
