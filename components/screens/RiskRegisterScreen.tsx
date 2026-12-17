"use client";

import { Pencil, Plus, Zap } from "lucide-react";
import { useState } from "react";
import { Toast, useToast } from "@/components/Toast";
import { Button, Field, FictionalNote, inputClass, NextLink, PageIntro, Panel, ReadOnlyNote, SegmentedControl } from "@/components/ui";
import {
  canEdit, KRI_DEFINITIONS, LIVE_LINK_NOTE, RISK_CATEGORIES, riskBand, riskScore, ROLE_SHORT, type Level, type Risk, type RiskBand,
} from "@/lib/calc";
import { nextOf } from "@/lib/nav";
import { useDemoStore } from "@/lib/store";
import { useModel } from "@/lib/useModel";

const BAND_STYLE: Record<RiskBand, string> = {
  low: "bg-green-tint text-green",
  medium: "bg-amber-tint text-amber-text",
  high: "bg-red-tint text-red",
};
const BAND_LABEL: Record<RiskBand, string> = { low: "Low", medium: "Medium", high: "High" };

function ScoreChip({ l, i }: { l: number; i: number }) {
  const s = riskScore(l, i);
  const b = riskBand(s);
  return (
    <span className={`num inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-sm font-semibold whitespace-nowrap ${BAND_STYLE[b]}`}>
      {s} <span className="text-xs font-medium">{BAND_LABEL[b]}</span>
    </span>
  );
}

function cellColor(l: number, i: number) {
  const b = riskBand(l * i);
  return b === "high" ? "bg-red-tint" : b === "medium" ? "bg-amber-tint" : "bg-green-tint";
}

function Heatmap({ risks, mode }: { risks: Risk[]; mode: "inherent" | "residual" }) {
  const pos = (r: Risk) => (mode === "inherent" ? [r.likelihood, r.impact] : [r.residualLikelihood, r.residualImpact]);
  return (
    <div className="flex gap-3">
      <div className="flex w-5 items-center justify-center">
        <span className="-rotate-90 text-xs whitespace-nowrap text-ink-3">Likelihood</span>
      </div>
      <div className="flex-1">
        <div className="grid grid-cols-[1.5rem_repeat(5,minmax(0,1fr))] gap-1">
          {[5, 4, 3, 2, 1].map((l) => (
            <div key={l} className="contents">
              <div className="num flex items-center justify-center text-xs text-ink-3">{l}</div>
              {[1, 2, 3, 4, 5].map((i) => {
                const here = risks.filter((r) => pos(r)[0] === l && pos(r)[1] === i);
                return (
                  <div key={i} className={`flex min-h-14 flex-wrap content-center items-center justify-center gap-1 rounded-md p-1 ${cellColor(l, i)}`} title={`Likelihood ${l}, impact ${i}`}>
                    {here.map((r) => (
                      <span key={r.id} className="rounded bg-white px-1.5 py-0.5 text-xs font-semibold text-ink shadow-sm">{r.id.replace("CR-", "")}</span>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
          <div />
          {[1, 2, 3, 4, 5].map((i) => <div key={i} className="num text-center text-xs text-ink-3">{i}</div>)}
        </div>
        <div className="mt-1 text-center text-xs text-ink-3">Impact</div>
      </div>
    </div>
  );
}

const LEVELS: Level[] = [1, 2, 3, 4, 5];

function RiskForm({ risk, isNew, onDone }: { risk: Risk; isNew: boolean; onDone: (saved: boolean) => void }) {
  const saveRisk = useDemoStore((s) => s.saveRisk);
  const [r, setR] = useState<Risk>(risk);
  const set = <K extends keyof Risk>(k: K, v: Risk[K]) => setR({ ...r, [k]: v });
  const levelSelect = (k: "likelihood" | "impact" | "residualLikelihood" | "residualImpact", label: string, locked: boolean) => (
    <Field label={label} hint={locked ? "Follows live data" : undefined}>
      <select value={r[k]} disabled={locked} onChange={(e) => set(k, Number(e.target.value) as Level)} className={inputClass}>
        {LEVELS.map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
    </Field>
  );
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title"><input value={r.title} onChange={(e) => set("title", e.target.value)} className={inputClass} /></Field>
        <Field label="Category">
          <select value={r.category} onChange={(e) => set("category", e.target.value as Risk["category"])} className={inputClass}>
            {RISK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Cause"><textarea value={r.cause} onChange={(e) => set("cause", e.target.value)} className={inputClass} rows={2} /></Field>
        <Field label="Controls"><textarea value={r.controls} onChange={(e) => set("controls", e.target.value)} className={inputClass} rows={2} /></Field>
        <Field label="Actions"><textarea value={r.actions} onChange={(e) => set("actions", e.target.value)} className={inputClass} rows={2} /></Field>
        <div className="space-y-3">
          <Field label="Owner">
            <select value={r.owner} onChange={(e) => set("owner", e.target.value as Risk["owner"])} className={inputClass}>
              <option value="maker">{ROLE_SHORT.maker}</option>
              <option value="checker">{ROLE_SHORT.checker}</option>
            </select>
          </Field>
          <Field label="Review date"><input type="date" value={r.reviewDate} onChange={(e) => set("reviewDate", e.target.value)} className={inputClass} /></Field>
        </div>
      </div>
      <fieldset>
        <legend className="text-sm font-medium text-ink">Impact on</legend>
        <div className="mt-1 flex flex-wrap gap-4 text-[15px]">
          {(["credit", "market", "operational"] as const).map((k) => (
            <label key={k} className="flex items-center gap-2">
              <input type="checkbox" checked={r.impactOn[k]} onChange={(e) => set("impactOn", { ...r.impactOn, [k]: e.target.checked })} className="h-4 w-4" />
              {k[0].toUpperCase() + k.slice(1)} risk
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-4">
        {levelSelect("likelihood", "Inherent likelihood", false)}
        {levelSelect("impact", "Inherent impact", false)}
        {levelSelect("residualLikelihood", "Residual likelihood", r.liveLink === "estimated-data" || r.liveLink === "dc-power")}
        {levelSelect("residualImpact", "Residual impact", r.liveLink === "cbam" || r.liveLink === "carbon-cost")}
      </div>
      <fieldset>
        <legend className="text-sm font-medium text-ink">Linked KRIs</legend>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {KRI_DEFINITIONS.map((k) => (
            <label key={k.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={r.linkedKris.includes(k.id)}
                onChange={(e) => set("linkedKris", e.target.checked ? [...r.linkedKris, k.id] : r.linkedKris.filter((x) => x !== k.id))}
              />
              KRI {k.number}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex gap-2">
        <Button
          disabled={r.title.trim().length < 3}
          onClick={() => {
            saveRisk(r, isNew);
            onDone(true);
          }}
        >
          {isNew ? "Add risk" : "Save changes"}
        </Button>
        <Button variant="ghost" onClick={() => onDone(false)}>Cancel</Button>
      </div>
      <p className="text-xs text-ink-3">Changes are logged in the audit log with before and after values.</p>
    </div>
  );
}

export function RiskRegisterScreen() {
  const m = useModel();
  const role = useDemoStore((s) => s.role);
  const toast = useToast();
  const [mode, setMode] = useState<"inherent" | "residual">("residual");
  const [editing, setEditing] = useState<{ risk: Risk; isNew: boolean } | null>(null);
  const [filter, setFilter] = useState<string>("All");
  const editable = canEdit(role);
  const high = m.risks.filter((r) => riskBand(riskScore(r.residualLikelihood, r.residualImpact)) === "high").length;
  const list = m.risks.filter((r) => filter === "All" || r.category === filter);
  const next = nextOf("/risk/register")!;

  const newRisk = (): Risk => ({
    id: `CR-${String(m.risks.length + 1).padStart(2, "0")}`,
    title: "",
    category: "Transition",
    cause: "",
    impactOn: { credit: true, market: false, operational: false },
    owner: "checker",
    likelihood: 3,
    impact: 3,
    controls: "",
    residualLikelihood: 2,
    residualImpact: 2,
    actions: "",
    reviewDate: "2027-06-30",
    linkedKris: [],
  });

  return (
    <div>
      <PageIntro
        section="Risk register"
        headline={`${m.risks.length} climate risks on the register; ${high} rated high after controls.`}
        lead="Transition, physical, legal, reputational and data risks, each scored for likelihood and impact before and after controls. Risks marked live follow the data in the platform."
      >
        {editable && (
          <Button onClick={() => setEditing({ risk: newRisk(), isNew: true })}>
            <Plus className="h-4 w-4" aria-hidden /> Add risk
          </Button>
        )}
      </PageIntro>

      {editing && (
        <Panel title={editing.isNew ? "New risk" : `Edit ${editing.risk.id}`} className="mb-6 border-brand/40">
          <RiskForm
            risk={editing.risk}
            isNew={editing.isNew}
            onDone={(saved) => {
              if (saved) toast.show(`${editing.risk.id} saved and logged.`);
              setEditing(null);
            }}
          />
        </Panel>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel title="Heatmap" aside={<SegmentedControl label="Rating" value={mode} onChange={setMode} options={[{ value: "inherent", label: "Inherent" }, { value: "residual", label: "Residual" }]} />}>
          <Heatmap risks={m.risks} mode={mode} />
          <p className="mt-4 text-xs text-ink-3">Score = likelihood × impact. Low 1 to 5, medium 6 to 12, high 15 to 25 (illustrative bands).</p>
        </Panel>
        <Panel title="Live links to data" description="These ratings update as the data changes.">
          <ul className="space-y-3">
            {m.risks.filter((r) => r.liveLink).map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 text-[15px] font-medium text-ink">
                    <Zap className="h-4 w-4 text-green" aria-hidden /> {r.id} {r.title}
                  </div>
                  <div className="text-sm text-ink-2">{LIVE_LINK_NOTE[r.liveLink!]}</div>
                </div>
                <ScoreChip l={r.residualLikelihood} i={r.residualImpact} />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-ink-2">Try it: connect meters on the Financing book screen and CR-07 falls; move the carbon price and CR-01 moves.</p>
        </Panel>
      </div>

      <Panel
        title="Register"
        className="mt-6"
        padded={false}
        aside={
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className={`${inputClass} w-48`} aria-label="Filter by category">
            <option>All</option>
            {RISK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        }
      >
        {!editable && <div className="px-5 pb-3 sm:px-6"><ReadOnlyNote /></div>}
        <div className="overflow-x-auto px-2 pb-2">
          <table className="w-full min-w-[1080px] text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-3">
                <th className="px-3 py-2 font-medium">Risk</th>
                <th className="px-3 py-2 font-medium">Category</th>
                <th className="px-3 py-2 font-medium">Impact on</th>
                <th className="px-3 py-2 font-medium">Owner</th>
                <th className="px-3 py-2 font-medium">Inherent</th>
                <th className="px-3 py-2 font-medium">Controls</th>
                <th className="px-3 py-2 font-medium">Residual</th>
                <th className="px-3 py-2 font-medium">KRIs</th>
                <th className="px-3 py-2 font-medium">Review</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id} className="border-t border-line align-top">
                  <td className="max-w-[260px] px-3 py-3">
                    <div className="font-medium text-ink">{r.id} {r.title}</div>
                    <div className="text-xs text-ink-2">{r.cause}</div>
                  </td>
                  <td className="px-3 py-3 text-ink-2">{r.category}</td>
                  <td className="px-3 py-3 text-ink-2">
                    {[r.impactOn.credit && "Credit", r.impactOn.market && "Market", r.impactOn.operational && "Operational"].filter(Boolean).join(", ")}
                  </td>
                  <td className="px-3 py-3 text-ink-2">{ROLE_SHORT[r.owner]}</td>
                  <td className="px-3 py-3">
                    <div className="text-xs text-ink-3">L{r.likelihood} × I{r.impact}</div>
                    <ScoreChip l={r.likelihood} i={r.impact} />
                  </td>
                  <td className="max-w-[220px] px-3 py-3 text-xs text-ink-2">
                    {r.controls}
                    {r.actions && <div className="mt-1 text-ink-3">Action: {r.actions}</div>}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1 text-xs text-ink-3">
                      L{r.residualLikelihood} × I{r.residualImpact} {r.liveLink && <span className="inline-flex items-center gap-0.5 font-semibold text-green"><Zap className="h-3 w-3" aria-hidden />live</span>}
                    </div>
                    <ScoreChip l={r.residualLikelihood} i={r.residualImpact} />
                  </td>
                  <td className="px-3 py-3 text-xs text-ink-2">
                    {r.linkedKris.map((k) => `KRI ${KRI_DEFINITIONS.find((d) => d.id === k)?.number}`).join(", ") || "–"}
                  </td>
                  <td className="num px-3 py-3 text-ink-2">{r.reviewDate}</td>
                  <td className="px-3 py-3">
                    {editable && (
                      <button type="button" onClick={() => setEditing({ risk: r, isNew: false })} className="rounded-lg p-1.5 text-ink-2 hover:bg-bg hover:text-brand" aria-label={`Edit ${r.id}`}>
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <NextLink href={next.href} label={next.label} text={next.teaser} />
      <FictionalNote />
      <Toast message={toast.message} />
    </div>
  );
}
