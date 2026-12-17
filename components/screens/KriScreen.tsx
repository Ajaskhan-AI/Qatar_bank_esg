"use client";

import { useState } from "react";
import { P, TrendSpark } from "@/components/charts";
import { Toast, useToast } from "@/components/Toast";
import { Button, FictionalNote, inputClass, NextLink, PageIntro, Panel, RagBadge } from "@/components/ui";
import { canEdit, ROLE_SHORT, validThresholds, type KriValue } from "@/lib/calc";
import { formatKri, fromInput, inputUnit, toInput } from "@/lib/kriFormat";
import { nextOf } from "@/lib/nav";
import { useDemoStore } from "@/lib/store";
import { useModel } from "@/lib/useModel";

const RAG_COLOR = { green: P.green, amber: P.amber, red: P.red };

function KriCard({ k, editable }: { k: KriValue; editable: boolean }) {
  const setKriThresholds = useDemoStore((s) => s.setKriThresholds);
  const toast = useToast();
  const [edit, setEdit] = useState(false);
  const [amber, setAmber] = useState("");
  const [red, setRed] = useState("");
  const u = k.def.unit;
  const dir = k.def.direction === "lower-better" ? "≤" : "≥";
  const t = { amber: fromInput(amber, u), red: fromInput(red, u) };
  const valid = amber !== "" && red !== "" && validThresholds(k.def, t);

  return (
    <div className="flex flex-col rounded-2xl border border-line bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-green">KRI {k.def.number}</div>
          <h3 className="text-[15px] leading-snug font-semibold text-ink">{k.def.name}</h3>
        </div>
        <RagBadge rag={k.status} />
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="num text-[26px] leading-none whitespace-nowrap font-semibold tracking-[-0.02em] text-ink">{formatKri(k.value, u)}</div>
        <TrendSpark values={k.trend} color={RAG_COLOR[k.status]} />
      </div>
      <p className="mt-2 text-sm text-ink-2">{k.def.description}</p>
      <div className="mt-auto pt-3 text-xs text-ink-3">
        Green {dir} {formatKri(k.thresholds.amber, u)} · Red beyond {formatKri(k.thresholds.red, u)} · Owner: {ROLE_SHORT[k.def.owner]} · 12-month trend
      </div>
      {editable && !edit && (
        <button
          type="button"
          onClick={() => {
            setAmber(toInput(k.thresholds.amber, u));
            setRed(toInput(k.thresholds.red, u));
            setEdit(true);
          }}
          className="mt-2 self-start text-sm font-medium text-brand hover:underline"
        >
          Edit thresholds
        </button>
      )}
      {edit && (
        <div className="mt-3 space-y-2 rounded-xl bg-bg p-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-ink-2">
              Amber from ({inputUnit(u)})
              <input value={amber} onChange={(e) => setAmber(e.target.value)} className={inputClass} inputMode="decimal" />
            </label>
            <label className="text-xs text-ink-2">
              Red beyond ({inputUnit(u)})
              <input value={red} onChange={(e) => setRed(e.target.value)} className={inputClass} inputMode="decimal" />
            </label>
          </div>
          {!valid && <p className="text-xs text-red">{k.def.direction === "lower-better" ? "Amber must be at or below red." : "Amber must be at or above red."}</p>}
          <div className="flex gap-2">
            <Button
              disabled={!valid}
              onClick={() => {
                setKriThresholds(k.def.id, `KRI ${k.def.number} ${k.def.name}`, k.thresholds, t);
                setEdit(false);
                toast.show(`KRI ${k.def.number} thresholds changed and logged.`);
              }}
            >
              Save
            </Button>
            <Button variant="ghost" onClick={() => setEdit(false)}>Cancel</Button>
          </div>
        </div>
      )}
      <Toast message={toast.message} />
    </div>
  );
}

export function KriScreen() {
  const m = useModel();
  const role = useDemoStore((s) => s.role);
  const red = m.kris.filter((k) => k.status === "red").length;
  const amber = m.kris.filter((k) => k.status === "amber").length;
  const next = nextOf("/risk/kris")!;
  return (
    <div>
      <PageIntro
        section="Key risk indicators"
        headline={`${red} KRI${red === 1 ? "" : "s"} red, ${amber} amber, ${m.kris.length - red - amber} green, all computed from today's data.`}
        lead="Each KRI is recalculated whenever data changes: a meter connection, an approved entry, a carbon price move or a new ICT incident. Thresholds are illustrative and editable; every change is logged."
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {m.kris.map((k) => <KriCard key={k.def.id} k={k} editable={canEdit(role)} />)}
      </div>
      <Panel className="mt-6" title="How the KRIs connect">
        <p className="text-[15px] text-ink-2">
          KRIs 1 and 2 move with the upgrade moment on the Financing book screen. KRIs 4 and 6 follow the carbon prices on the Transition screen. KRI 7 comes from the ICT incident log, and KRI 8 from the approvals queue.
          Board limits on the Risk appetite screen are tied to these KRIs.
        </p>
      </Panel>
      <NextLink href={next.href} label={next.label} text={next.teaser} />
      <FictionalNote extra="Trend history before this month is seeded demo data." />
    </div>
  );
}
