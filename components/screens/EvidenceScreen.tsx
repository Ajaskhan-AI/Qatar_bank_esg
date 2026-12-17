"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button, FictionalNote, IllustrativeTag, Panel, QualityTag } from "@/components/ui";
import { buildEvidence, type EvidenceRecord } from "@/lib/evidence";
import { downloadCsv, downloadText } from "@/lib/download";
import { num, tonnes } from "@/lib/format";
import { useDemoStore } from "@/lib/store";
import { useModel } from "@/lib/useModel";

const NOTICE = "Demo environment: fictional data, illustrative factors. Not for reporting use.";

function downloadJson(r: EvidenceRecord) {
  const pack = {
    generatedBy: "Kuroshio Climate Data and Risk Platform (demo)",
    bank: "Al Bidda Bank (Demo)",
    notice: NOTICE,
    record: {
      id: r.id, title: r.title, scope: r.scope, tCO2e: r.tCO2e, qualityFlag: r.flag, source: r.source,
      readings: r.readings, emissionFactors: r.factors, calculationSteps: r.steps, versionHistory: r.history,
    },
  };
  downloadText(`evidence-pack-${r.id}.json`, JSON.stringify(pack, null, 2), "application/json");
}

function downloadCsvPack(r: EvidenceRecord) {
  downloadCsv(`evidence-pack-${r.id}.csv`, [
    ["section", "label", "value", "note"],
    ["notice", "", NOTICE, ""],
    ["record", r.id, r.title, r.scope],
    ["result", "tCO2e", r.tCO2e.toFixed(3), r.flag],
    ...r.source.map((s) => ["source", s.label, s.value, ""]),
    ...r.readings.map((x) => ["reading", x.timestamp, x.value, x.note ?? ""]),
    ...r.factors.map((f) => ["factor", f.name, `${f.value} ${f.unit}`, `${f.sourceLabel}, v${f.version}, illustrative`]),
    ...r.steps.map((s, i) => ["step", String(i + 1), s, ""]),
    ...r.history.map((h) => ["history", h.version, h.description, h.tCO2e === null ? "" : h.tCO2e.toFixed(3)]),
  ]);
}

function Stage({ n, title, last, children }: { n: number; title: string; last?: boolean; children: React.ReactNode }) {
  return (
    <li className="relative grid grid-cols-[2.25rem_minmax(0,1fr)] gap-4">
      <div className="flex flex-col items-center">
        <span className="num flex h-9 w-9 items-center justify-center rounded-full border-2 border-green bg-white text-sm font-semibold text-green">{n}</span>
        {!last && <span aria-hidden className="mt-1 w-[2px] flex-1 bg-green/25" />}
      </div>
      <div className="pb-8">
        <h2 className="pt-1.5 text-base font-semibold text-ink">{title}</h2>
        <div className="mt-3">{children}</div>
      </div>
    </li>
  );
}

export function EvidenceScreen({ recordId }: { recordId: string }) {
  const model = useModel();
  const audit = useDemoStore((s) => s.audit);
  const entries = useDemoStore((s) => s.entries);
  const record = useMemo(() => buildEvidence(model, audit, entries).find((r) => r.id === recordId), [model, audit, entries, recordId]);
  const [all, setAll] = useState(false);

  if (!record) {
    return (
      <Panel>
        <p className="text-[15px] text-ink-2">
          This record does not exist in the current demo state.{" "}
          <Link href="/evidence" className="font-medium text-brand underline">
            See all records
          </Link>
          .
        </p>
      </Panel>
    );
  }

  const readings = all ? record.readings : record.readings.slice(0, 4);

  return (
    <div className="max-w-4xl">
      <Link href={record.backHref} className="text-sm text-ink-2 hover:text-brand">
        Back
      </Link>
      <header className="mt-3 mb-9 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-sm font-semibold tracking-wide text-green uppercase">Evidence · {record.scope} · {record.id}</p>
          <h1 className="mt-2 text-[28px] leading-tight font-semibold tracking-[-0.015em] text-ink">{record.title}</h1>
          <div className="mt-3 flex flex-wrap items-baseline gap-4">
            <span className="num text-[40px] leading-none font-semibold tracking-[-0.02em] text-ink">{tonnes(record.tCO2e)}</span>
            <QualityTag flag={record.flag} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => downloadJson(record)}>
            <Download className="h-4 w-4" aria-hidden /> Evidence pack (JSON)
          </Button>
          <Button variant="secondary" onClick={() => downloadCsvPack(record)}>
            CSV
          </Button>
        </div>
      </header>

      <ol>
        <Stage n={1} title="Source">
          <dl className="grid gap-x-8 gap-y-3 text-[15px] sm:grid-cols-2">
            {record.source.map((s) => (
              <div key={s.label}>
                <dt className="text-xs text-ink-3">{s.label}</dt>
                <dd className="text-ink">{s.value}</dd>
              </div>
            ))}
          </dl>
        </Stage>

        <Stage n={2} title={record.readingsTitle}>
          <div className="overflow-x-auto rounded-xl border border-line bg-white">
            <table className="w-full text-sm">
              <tbody>
                {readings.map((r, i) => (
                  <tr key={i} className="border-b border-line last:border-0">
                    <td className="num w-44 px-4 py-2 text-ink-3">{r.timestamp}</td>
                    <td className="num px-4 py-2 text-ink">{r.value}</td>
                    <td className={`px-4 py-2 ${r.note?.startsWith("Missing") ? "font-medium text-amber-text" : "text-ink-2"}`}>{r.note ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {record.readings.length > 4 && (
            <button type="button" onClick={() => setAll((v) => !v)} className="mt-2 text-sm font-medium text-brand hover:underline">
              {all ? "Show fewer" : `Show all ${record.readings.length}`}
            </button>
          )}
        </Stage>

        <Stage n={3} title="Factor used">
          {record.factors.length === 0 ? (
            <p className="text-[15px] text-ink-2">
              None at this step: the customer&apos;s emissions are an input, and the bank&apos;s share comes from the attribution factor below.
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {record.factors.map((f) => (
                <li key={f.id} className="rounded-xl border border-line bg-white p-4">
                  <div className="text-sm text-ink">{f.name}</div>
                  <div className="num mt-1 text-[20px] font-semibold text-ink">
                    {f.value} <span className="text-sm font-normal text-ink-2">{f.unit}</span>
                  </div>
                  <div className="mt-1 text-xs text-ink-3">
                    {f.sourceLabel} · version {f.version} · id {f.id}
                  </div>
                  <div className="mt-2">
                    <IllustrativeTag />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Stage>

        <Stage n={4} title="Calculation, step by step">
          <div className="rounded-xl bg-ink p-4 font-mono text-[14px] leading-relaxed text-white/90">
            {record.steps.map((s, i) =>
              s.endsWith(":") ? (
                <div key={i} className="mt-3 font-sans text-xs text-white/60 first:mt-0">
                  {s.slice(0, -1)}
                </div>
              ) : (
                <div key={i}>{s}</div>
              ),
            )}
          </div>
        </Stage>

        <Stage n={5} title="Version history and approvals" last>
          <ul className="space-y-2 text-[15px]">
            {record.history.map((h, i) => (
              <li key={i} className="flex items-baseline justify-between gap-4 border-b border-line pb-2 last:border-0">
                <span className="text-ink">
                  <span className="mr-2 font-medium">{h.version}</span>
                  <span className="text-ink-2">{h.description}</span>
                </span>
                {h.tCO2e !== null && <span className="num shrink-0 text-ink">{num(h.tCO2e, 2)} t</span>}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-ink-2">Records are never overwritten. New data or a new factor version creates a new version, so past reports can be reproduced.</p>
        </Stage>
      </ol>
      <FictionalNote />
    </div>
  );
}

export function EvidenceIndexScreen() {
  const model = useModel();
  const audit = useDemoStore((s) => s.audit);
  const entries = useDemoStore((s) => s.entries);
  const records = useMemo(() => buildEvidence(model, audit, entries), [model, audit, entries]);
  const groups = ["Own operations", "Financing book", "Manual entries"] as const;
  return (
    <div>
      <p className="text-sm font-semibold tracking-wide text-green uppercase">Evidence</p>
      <h1 className="mt-2 mb-6 text-[28px] font-semibold text-ink">Every figure has a trail an auditor can follow.</h1>
      <div className="space-y-6">
        {groups.map((g) => (
          <Panel key={g} title={g} padded={false}>
            <ul className="px-2 pb-2">
              {records.filter((r) => r.group === g).map((r) => (
                <li key={r.id}>
                  <Link href={`/evidence/${r.id}`} className="flex items-center justify-between gap-4 rounded-lg px-3 py-2 text-[15px] hover:bg-bg">
                    <span className="text-ink">
                      {r.title} <span className="text-xs text-ink-3">{r.scope}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-3">
                      <QualityTag flag={r.flag} />
                      <span className="num w-28 text-right text-ink">{tonnes(r.tCO2e)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
      <FictionalNote />
    </div>
  );
}
