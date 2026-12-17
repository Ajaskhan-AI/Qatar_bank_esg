"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { SEED_AUDIT, SEED_ENTRIES } from "@/data/seed";
import type { IctIncident } from "@/data/ict";
import type { KriId, KriThresholds } from "./calc/kri";
import type { Risk } from "./calc/risk";
import type { CarbonCostThresholds } from "./calc/transition";
import { DEFAULT_CARBON_THRESHOLDS } from "./calc/transition";
import { DEFAULT_CARBON_PRICE_QAR } from "./factors";
import { canApprove, canChangeLimits, canEdit, type Role } from "./calc/workflow";
import { qualityForKind, type AuditEvent, type Entry, type EntryPayload } from "./entries";


interface DemoData {
  role: Role;
  upgraded: string[];
  entries: Entry[];
  audit: AuditEvent[];
  riskEdits: Record<string, Risk>;
  addedRisks: Risk[];
  kriThresholds: Partial<Record<KriId, KriThresholds>>;
  limitOverrides: Record<string, number>;
  carbonPriceQAR: number;
  carbonThresholds: CarbonCostThresholds;
  extraIncidents: IctIncident[];
  tourStep: number | null;
}

interface DemoActions {
  setRole: (role: Role) => void;
  connectMeters: (ids: { id: string; name: string; fromScore: number }[]) => void;
  submitEntry: (payload: EntryPayload, documentName: string | null, submittedBy?: Entry["submittedBy"]) => string | null;
  submitEntries: (items: { payload: EntryPayload; documentName: string | null }[]) => string[];
  review: (id: string, decision: "approved" | "rejected", comment: string) => boolean;
  saveRisk: (risk: Risk, isNew: boolean) => void;
  setKriThresholds: (id: KriId, name: string, before: KriThresholds, t: KriThresholds) => void;
  setLimit: (id: string, title: string, before: number, value: number, fmt: (v: number) => string) => boolean;
  setCarbonPrice: (price: number) => void;
  setCarbonThresholds: (t: CarbonCostThresholds) => void;
  logIncident: (incident: IctIncident) => void;
  resetDemo: () => void;
  setTourStep: (step: number | null) => void;
}

const initial = (): Omit<DemoData, "role" | "tourStep"> => ({
  upgraded: [],
  entries: SEED_ENTRIES,
  audit: SEED_AUDIT,
  riskEdits: {},
  addedRisks: [],
  kriThresholds: {},
  limitOverrides: {},
  carbonPriceQAR: DEFAULT_CARBON_PRICE_QAR,
  carbonThresholds: DEFAULT_CARBON_THRESHOLDS,
  extraIncidents: [],
});

const now = () => new Date().toISOString();
const nextId = (prefix: string, existing: { id: string }[]) => {
  const max = existing.reduce((m, e) => Math.max(m, Number(e.id.replace(/\D/g, "")) || 0), 0);
  return `${prefix}-${String(max + 1).padStart(4, "0")}`;
};

function describe(p: EntryPayload): string {
  switch (p.kind) {
    case "reported-emissions":
      return `${p.customerId}, ${p.scope12T.toLocaleString("en-US")} tCO2e${p.verified ? " (verified)" : ""}`;
    case "production-data":
      return `${p.customerId}, ${p.output.toLocaleString("en-US")} ${p.unit}`;
    case "fuel-log":
      return `${p.litres.toLocaleString("en-US")} L ${p.fuel}, ${p.use}${p.siteId ? ` at ${p.siteId}` : ""}`;
    case "refrigerant-event":
      return `${p.kg} kg ${p.gas} at ${p.siteId}`;
    case "customer-bill":
      return `${p.customerId}, ${p.kWh.toLocaleString("en-US")} kWh`;
    case "new-customer":
      return `${p.name} (${p.sector}), provisional PCAF ${p.result.provisionalPcaf}`;
  }
}

export const useDemoStore = create<DemoData & DemoActions>()(
  persist(
    (set, get) => {
      const log = (e: Omit<AuditEvent, "id" | "at">) =>
        set((s) => ({ audit: [...s.audit, { ...e, id: nextId("A", s.audit), at: now() }] }));

      return {
        role: "maker",
        tourStep: null,
        ...initial(),

        setRole: (role) => set({ role }),

        connectMeters: (items) => {
          const s = get();
          if (!canEdit(s.role)) return;
          const fresh = items.filter((i) => !s.upgraded.includes(i.id));
          if (fresh.length === 0) return;
          set({ upgraded: [...s.upgraded, ...fresh.map((i) => i.id)] });
          for (const i of fresh) {
            log({ actor: s.role, action: "meter-connect", target: `${i.id} ${i.name}`, before: `PCAF ${i.fromScore}`, after: "PCAF 2, measured" });
          }
        },

        submitEntry: (payload, documentName, submittedBy) => {
          const s = get();
          const by = submittedBy ?? s.role;
          if (by !== "customer" && !canEdit(by)) return null;
          const id = nextId("E", s.entries);
          const entry: Entry = {
            id,
            payload,
            status: "pending",
            submittedBy: by,
            submittedAt: now(),
            documentName,
            quality: qualityForKind(payload.kind),
          };
          set({ entries: [...s.entries, entry] });
          log({ actor: by, action: "submit", target: `${id} ${payload.kind}`, after: describe(payload) });
          return id;
        },

        submitEntries: (items) => {
          const ids: string[] = [];
          for (const i of items) {
            const id = get().submitEntry(i.payload, i.documentName);
            if (id) ids.push(id);
          }
          return ids;
        },

        review: (id, decision, comment) => {
          const s = get();
          const entry = s.entries.find((e) => e.id === id);
          if (!entry || !canApprove(entry, s.role)) return false;
          const at = now();
          set({
            entries: s.entries.map((e) =>
              e.id === id ? { ...e, status: decision, reviewedBy: s.role, reviewedAt: at, reviewComment: comment || undefined } : e,
            ),
          });
          log({
            actor: s.role,
            action: decision === "approved" ? "approve" : "reject",
            target: `${id} ${entry.payload.kind}`,
            before: "pending",
            after: decision,
            comment: comment || undefined,
          });
          return true;
        },

        saveRisk: (risk, isNew) => {
          const s = get();
          if (!canEdit(s.role)) return;
          const before = isNew ? undefined : (s.riskEdits[risk.id] ?? s.addedRisks.find((r) => r.id === risk.id));
          const summary = (r: Risk) =>
            `L${r.likelihood}×I${r.impact}, residual L${r.residualLikelihood}×I${r.residualImpact}, owner ${r.owner}`;
          if (isNew) set({ addedRisks: [...s.addedRisks, risk] });
          else if (s.addedRisks.some((r) => r.id === risk.id)) set({ addedRisks: s.addedRisks.map((r) => (r.id === risk.id ? risk : r)) });
          else set({ riskEdits: { ...s.riskEdits, [risk.id]: risk } });
          log({
            actor: s.role,
            action: isNew ? "risk-add" : "risk-edit",
            target: `${risk.id} ${risk.title}`,
            before: before ? summary(before) : undefined,
            after: summary(risk),
          });
        },

        setKriThresholds: (id, name, before, t) => {
          const s = get();
          if (!canEdit(s.role)) return;
          set({ kriThresholds: { ...s.kriThresholds, [id]: t } });
          log({ actor: s.role, action: "kri-threshold", target: name, before: `amber ${before.amber}, red ${before.red}`, after: `amber ${t.amber}, red ${t.red}` });
        },

        setLimit: (id, title, before, value, fmt) => {
          const s = get();
          if (!canChangeLimits(s.role)) return false;
          set({ limitOverrides: { ...s.limitOverrides, [id]: value } });
          log({ actor: s.role, action: "limit-change", target: `${id} ${title}`, before: fmt(before), after: fmt(value) });
          return true;
        },

        setCarbonPrice: (carbonPriceQAR) => set({ carbonPriceQAR }),

        setCarbonThresholds: (t) => {
          const s = get();
          if (!canEdit(s.role)) return;
          const f = (x: CarbonCostThresholds) => `amber from ${Math.round(x.amber * 100)}%, red above ${Math.round(x.red * 100)}%`;
          set({ carbonThresholds: t });
          log({ actor: s.role, action: "rating-threshold", target: "Carbon cost % of EBITDA", before: f(s.carbonThresholds), after: f(t) });
        },

        logIncident: (incident) => {
          const s = get();
          set({ extraIncidents: [...s.extraIncidents, incident] });
          log({ actor: "system", action: "incident", target: incident.id, after: `${incident.title} (${incident.minutes} min)` });
        },

        resetDemo: () => {
          const s = get();
          set({ ...initial() });
          set((x) => ({ audit: [...x.audit, { id: nextId("A", x.audit), at: now(), actor: s.role, action: "reset", target: "Demo state", after: "Starting data restored" }] }));
        },

        setTourStep: (tourStep) => set({ tourStep }),
      };
    },
    {
      name: "albidda-demo-v1",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { tourStep, ...rest } = s;
        return rest;
      },
    },
  ),
);
