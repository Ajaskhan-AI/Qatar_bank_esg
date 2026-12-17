"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Field, inputClass, ReadOnlyNote, ScoreBadge } from "@/components/ui";
import { SECTOR_NAMES } from "@/data";
import { canEdit, onboardingCheck, RECOMMENDATION_LABEL, type OnboardingAnswers } from "@/lib/calc";
import { useDemoStore } from "@/lib/store";

const Q: { key: keyof Omit<OnboardingAnswers, "sector">; label: string; options: { value: string; label: string }[] }[] = [
  { key: "energyKnown", label: "Does the company know its electricity and fuel use?", options: [{ value: "yes", label: "Yes, from bills and logs" }, { value: "partly", label: "Partly" }, { value: "no", label: "No" }] },
  { key: "emissionsReported", label: "Does it report its own emissions?", options: [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }] },
  { key: "verified", label: "Is the emissions report verified by a third party?", options: [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }] },
  { key: "euExports", label: "Does it export to the EU?", options: [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }] },
  { key: "transitionPlan", label: "Does it have a transition plan?", options: [{ value: "yes", label: "Yes" }, { value: "in-progress", label: "In progress" }, { value: "no", label: "No" }] },
  { key: "financialsAvailable", label: "Are audited financial statements available?", options: [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }] },
];

export function OnboardingForm({ compact = false }: { compact?: boolean }) {
  const role = useDemoStore((s) => s.role);
  const submitEntry = useDemoStore((s) => s.submitEntry);
  const [name, setName] = useState("Westbay Data Services");
  const [amountM, setAmountM] = useState("120");
  const [revenueM, setRevenueM] = useState("380");
  const [doc, setDoc] = useState<string | null>(null);
  const [sentId, setSentId] = useState<string | null>(null);
  const [a, setA] = useState<OnboardingAnswers>({
    sector: "Light manufacturing",
    energyKnown: "partly",
    emissionsReported: "no",
    verified: "no",
    euExports: "no",
    transitionPlan: "no",
    financialsAvailable: "yes",
  });
  const result = onboardingCheck(a);
  const amount = Number(amountM) * 1_000_000;
  const revenue = Number(revenueM) * 1_000_000;
  const valid = name.trim().length > 1 && amount > 0 && revenue > 0;

  const add = () => {
    if (!valid) return;
    const id = submitEntry({ kind: "new-customer", name: name.trim(), sector: a.sector, amountOutstanding: amount, revenue, answers: a, result }, doc);
    setSentId(id);
  };

  return (
    <div className={`grid gap-6 ${compact ? "" : "xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"}`}>
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company name (fictional)">
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Sector">
            <select value={a.sector} onChange={(e) => setA({ ...a, sector: e.target.value })} className={inputClass}>
              {SECTOR_NAMES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="Proposed financing (QAR million)">
            <input inputMode="decimal" value={amountM} onChange={(e) => setAmountM(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Annual revenue (QAR million)">
            <input inputMode="decimal" value={revenueM} onChange={(e) => setRevenueM(e.target.value)} className={inputClass} />
          </Field>
        </div>
        <div className="space-y-4">
          {Q.map((q) => (
            <fieldset key={q.key}>
              <legend className="text-[15px] font-medium text-ink">{q.label}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {q.options.map((o) => {
                  const checked = a[q.key] === o.value;
                  return (
                    <label key={o.value} className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm ${checked ? "border-brand bg-brand-tint font-medium text-brand" : "border-line text-ink-2 hover:border-ink-3"}`}>
                      <input type="radio" className="sr-only" name={q.key} value={o.value} checked={checked} onChange={() => setA({ ...a, [q.key]: o.value })} />
                      {o.label}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>
      </div>

      <div className="h-fit space-y-4 rounded-2xl border border-line bg-bg p-5 xl:sticky xl:top-24">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-sm text-ink-2">Climate data score</div>
            <div className="num text-[40px] leading-none font-semibold text-ink">
              {result.climateDataScore}
              <span className="text-lg font-normal text-ink-3"> / 100</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-ink-2">Provisional PCAF score</div>
            <div className="mt-1 flex justify-end">
              <ScoreBadge score={result.provisionalPcaf} />
            </div>
          </div>
        </div>
        <div className="h-2 rounded-full bg-line">
          <div className="h-2 rounded-full bg-green transition-[width] duration-500" style={{ width: `${result.climateDataScore}%` }} />
        </div>
        <div className="rounded-xl bg-white p-4">
          <div className="text-xs font-semibold tracking-wide text-green uppercase">Recommended next step</div>
          <div className="mt-1 text-[17px] font-semibold text-ink">{RECOMMENDATION_LABEL[result.recommendation]}</div>
        </div>
        <ul className="space-y-1 text-sm text-ink-2">
          {result.reasons.length === 0 ? <li>No climate data available yet.</li> : result.reasons.map((r) => <li key={r}>{r}</li>)}
        </ul>
        <p className="text-xs text-ink-3">Scoring rules are illustrative and for demo only.</p>
        {!canEdit(role) ? (
          <ReadOnlyNote />
        ) : sentId ? (
          <p className="rounded-lg bg-green-tint px-3 py-2 text-sm text-green">
            Sent for approval as {sentId}. <Link href="/data-entry" className="font-semibold underline">Open the approvals queue</Link>
          </p>
        ) : (
          <div className="space-y-3">
            <label className="block text-sm text-ink-2">
              Attach a document (optional, name only)
              <input type="file" onChange={(e) => setDoc(e.target.files?.[0]?.name ?? null)} className="mt-1 block w-full text-sm" />
            </label>
            <Button onClick={add} disabled={!valid} className="w-full">
              Add to financing book (goes to approvals)
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
