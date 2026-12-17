"use client";

import { Printer } from "lucide-react";
import { useState } from "react";
import { Toast, useToast } from "@/components/Toast";
import { Button, FictionalNote, inputClass, LimitBadge, NextLink, PageIntro, Panel, ReadOnlyNote } from "@/components/ui";
import { BANK } from "@/data";
import type { AppetiteLimit } from "@/data/appetite";
import { canChangeLimits, kriDefinition, riskBand, riskScore, type Rag } from "@/lib/calc";
import { dateTime, num, pct, qar } from "@/lib/format";
import type { LimitModel } from "@/lib/model";
import { nextOf } from "@/lib/nav";
import { useDemoStore } from "@/lib/store";
import { useModel } from "@/lib/useModel";

export function formatLimit(v: number, unit: AppetiteLimit["unit"]): string {
  if (unit === "%") return pct(v, 1);
  if (unit === "QAR") return qar(v);
  if (unit === "score") return num(v, 2);
  return `${num(v, 0)} t per QAR m`;
}
const toIn = (v: number, unit: AppetiteLimit["unit"]) => (unit === "%" ? String(Math.round(v * 1000) / 10) : unit === "QAR" ? String(v / 1_000_000) : String(v));
const fromIn = (s: string, unit: AppetiteLimit["unit"]) => (unit === "%" ? Number(s) / 100 : unit === "QAR" ? Number(s) * 1_000_000 : Number(s));
const inUnit = (unit: AppetiteLimit["unit"]) => (unit === "%" ? "%" : unit === "QAR" ? "QAR m" : unit === "score" ? "score" : "t per QAR m");

function UsageBar({ l }: { l: LimitModel }) {
  const used = Math.min(l.usage, 1.25);
  const color = l.status === "breached" ? "bg-red" : l.status === "near" ? "bg-amber" : "bg-green";
  return (
    <div className="relative h-2.5 w-full rounded-full bg-line" aria-hidden>
      <div className={`h-2.5 rounded-full transition-[width] duration-700 ${color}`} style={{ width: `${(used / 1.25) * 100}%` }} />
      <span className="absolute top-[-3px] h-4 w-0.5 bg-ink" style={{ left: `${(1 / 1.25) * 100}%` }} />
    </div>
  );
}

function LimitRow({ l }: { l: LimitModel }) {
  const role = useDemoStore((s) => s.role);
  const setLimit = useDemoStore((s) => s.setLimit);
  const audit = useDemoStore((s) => s.audit);
  const toast = useToast();
  const [edit, setEdit] = useState<string | null>(null);
  const history = audit.filter((a) => a.action === "limit-change" && a.target.startsWith(l.id));
  const kri = kriDefinition(l.linkedKri);
  const v = edit === null ? NaN : fromIn(edit, l.unit);

  return (
    <li className="border-t border-line px-5 py-4 first:border-0 sm:px-6">
      <div className="grid items-center gap-4 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_auto]">
        <div>
          <div className="text-[15px] font-semibold text-ink">{l.id} {l.title}</div>
          <div className="text-sm text-ink-2">
            {l.kind === "max" ? "At most" : "At least"} {formatLimit(l.limit, l.unit)} · linked to KRI {kri.number}
          </div>
        </div>
        <div>
          <div className="text-xs text-ink-3">Current</div>
          <div className="num text-[18px] font-semibold text-ink">{formatLimit(l.value, l.unit)}</div>
        </div>
        <div>
          <div className="text-xs text-ink-3">Limit</div>
          <div className="num text-[18px] font-semibold text-ink">{formatLimit(l.limit, l.unit)}</div>
        </div>
        <div>
          <div className="mb-1 text-xs text-ink-3">{pct(l.usage, 0)} of limit used</div>
          <UsageBar l={l} />
        </div>
        <LimitBadge status={l.status} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-3">
        <span>Set by the board on {l.setOn}</span>
        {history.map((h) => (
          <span key={h.id}>Changed {dateTime(h.at)}: {h.before} → {h.after}</span>
        ))}
        {canChangeLimits(role) && edit === null && (
          <button type="button" onClick={() => setEdit(toIn(l.limit, l.unit))} className="no-print font-medium text-brand hover:underline">Change limit</button>
        )}
      </div>
      {edit !== null && (
        <div className="no-print mt-3 flex flex-wrap items-end gap-2">
          <label className="text-xs text-ink-2">
            New limit ({inUnit(l.unit)})
            <input value={edit} onChange={(e) => setEdit(e.target.value)} className={`${inputClass} w-40`} inputMode="decimal" />
          </label>
          <Button
            disabled={!(Number.isFinite(v) && v > 0)}
            onClick={() => {
              if (setLimit(l.id, l.title, l.limit, v, (x) => formatLimit(x, l.unit))) toast.show(`${l.id} limit changed and logged.`);
              setEdit(null);
            }}
          >
            Save
          </Button>
          <Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button>
        </div>
      )}
      <Toast message={toast.message} />
    </li>
  );
}

const RAG_TEXT: Record<Rag, string> = { green: "Green", amber: "Amber", red: "Red" };

export function AppetiteScreen() {
  const m = useModel();
  const role = useDemoStore((s) => s.role);
  const [board, setBoard] = useState(false);
  const breached = m.limits.filter((l) => l.status === "breached");
  const near = m.limits.filter((l) => l.status === "near");
  const next = nextOf("/risk/appetite")!;
  const topRisks = [...m.risks].sort((a, b) => riskScore(b.residualLikelihood, b.residualImpact) - riskScore(a.residualLikelihood, a.residualImpact)).slice(0, 5);

  return (
    <div>
      <PageIntro
        section="Risk appetite"
        headline={
          breached.length
            ? `${breached.length} board limit${breached.length > 1 ? "s" : ""} breached and ${near.length} near the limit.`
            : near.length
              ? `All board limits are met; ${near.length} near the limit.`
              : "All board limits are within appetite."
        }
        lead="Each limit is tied to a KRI and recalculated live. Near limit means within 10% of the limit. Only the Risk manager can change a limit, and every change is logged."
      >
        <div className="no-print flex gap-2">
          <Button variant={board ? "primary" : "secondary"} onClick={() => setBoard((b) => !b)}>{board ? "Back to limits" : "Board report view"}</Button>
          {board && (
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden /> Print
            </Button>
          )}
        </div>
      </PageIntro>

      {!board ? (
        <>
          {!canChangeLimits(role) && <div className="mb-4"><ReadOnlyNote text="Limits can be changed by the Risk manager only. Switch role in the top bar." /></div>}
          <Panel padded={false}>
            <ul>{m.limits.map((l) => <LimitRow key={l.id} l={l} />)}</ul>
          </Panel>
          <p className="mt-3 text-xs text-ink-3">Limits are illustrative values set for the demo.</p>
        </>
      ) : (
        <div className="rounded-2xl border border-line bg-white p-8 print:border-0 print:p-0">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
            <div>
              <div className="text-xs font-semibold tracking-wide text-green uppercase">Board report · climate risk appetite</div>
              <h2 className="mt-1 text-[22px] font-semibold text-ink">{BANK.name}</h2>
              <div className="text-sm text-ink-2">Position as at the latest data · demo, fictional data</div>
            </div>
            <div className="text-right text-sm text-ink-2">
              <div><span className="font-semibold text-red">{breached.length}</span> breached</div>
              <div><span className="font-semibold text-amber-text">{near.length}</span> near limit</div>
              <div><span className="font-semibold text-green">{m.limits.length - breached.length - near.length}</span> within</div>
            </div>
          </div>
          <h3 className="mt-5 text-[15px] font-semibold text-ink">Limits</h3>
          <table className="mt-2 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-3">
                <th className="py-1.5 font-medium">Limit</th>
                <th className="py-1.5 text-right font-medium">Current</th>
                <th className="py-1.5 text-right font-medium">Limit</th>
                <th className="py-1.5 pl-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {m.limits.map((l) => (
                <tr key={l.id} className="border-t border-line">
                  <td className="py-2 text-ink">{l.id} {l.title}</td>
                  <td className="num py-2 text-right">{formatLimit(l.value, l.unit)}</td>
                  <td className="num py-2 text-right">{l.kind === "max" ? "≤" : "≥"} {formatLimit(l.limit, l.unit)}</td>
                  <td className="py-2 pl-4"><LimitBadge status={l.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {breached.length > 0 && (
            <>
              <h3 className="mt-6 text-[15px] font-semibold text-ink">Breaches and actions</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-2">
                {breached.map((b) => (
                  <li key={b.id}>
                    {b.title}: {formatLimit(b.value, b.unit)} against {formatLimit(b.limit, b.unit)}.{" "}
                    {b.metric === "measured-share" || b.metric === "pcaf-score" ? "Action: connect meters at the largest emitters." : "Action: review exposures with credit risk."}
                  </li>
                ))}
              </ul>
            </>
          )}
          <h3 className="mt-6 text-[15px] font-semibold text-ink">KRIs</h3>
          <div className="mt-2 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
            {m.kris.map((k) => (
              <div key={k.def.id} className="flex justify-between gap-3 border-b border-line py-1.5">
                <span className="text-ink">KRI {k.def.number} {k.def.name}</span>
                <span className="font-semibold whitespace-nowrap">{RAG_TEXT[k.status]}</span>
              </div>
            ))}
          </div>
          <h3 className="mt-6 text-[15px] font-semibold text-ink">Top residual risks</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {topRisks.map((r) => (
              <li key={r.id} className="flex justify-between gap-3 border-b border-line py-1.5">
                <span className="text-ink">{r.id} {r.title}</span>
                <span className="num font-semibold">{riskScore(r.residualLikelihood, r.residualImpact)} ({riskBand(riskScore(r.residualLikelihood, r.residualImpact))})</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-ink-3">Demo environment: fictional data, illustrative factors, thresholds and limits.</p>
        </div>
      )}

      <NextLink href={next.href} label={next.label} text={next.teaser} />
      <FictionalNote />
    </div>
  );
}
