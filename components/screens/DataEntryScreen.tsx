"use client";

import { Download, Upload } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { OnboardingForm } from "@/components/OnboardingForm";
import { Toast, useToast } from "@/components/Toast";
import {
  Button, Field, FictionalNote, inputClass, NextLink, PageIntro, Panel, ReadOnlyNote, SegmentedControl,
} from "@/components/ui";
import { DATA, MONTHS, SECTORS } from "@/data";
import { approvalBlockReason, canApprove, canEdit, ROLE_SHORT, type Submitter } from "@/lib/calc";
import { CSV_SAMPLE, CSV_TEMPLATE, parseEmissionsCsv, type CsvRow } from "@/lib/csv";
import { downloadCsv, downloadText } from "@/lib/download";
import { AUDIT_ACTION_LABEL, ENTRY_KIND_LABEL, type AuditAction, type Entry, type EntryKind, type EntryPayload } from "@/lib/entries";
import type { RefrigerantType } from "@/lib/factors";
import { dateTime, num } from "@/lib/format";
import { nextOf } from "@/lib/nav";
import { useDemoStore } from "@/lib/store";
import { useModel } from "@/lib/useModel";

type Tab = "queue" | "enter" | "bulk" | "audit";
const who = (s: Submitter | "system") => (s === "customer" ? "Customer (portal)" : s === "system" ? "System" : ROLE_SHORT[s]);

function useNames() {
  const m = useModel();
  return useMemo(() => new Map([...m.customers.map((c) => [c.id, c.name] as const), ...DATA.sites.map((s) => [s.id, s.name] as const)]), [m.customers]);
}

export function describeEntry(e: Entry, names: Map<string, string>): string {
  const p = e.payload;
  const n = (id: string) => names.get(id) ?? id;
  switch (p.kind) {
    case "reported-emissions":
      return `${n(p.customerId)}: ${num(p.scope12T)} tCO₂e, ${p.period}${p.verified ? ", verified" : ", unverified"}`;
    case "production-data":
      return `${n(p.customerId)}: ${num(p.output)} ${p.unit} × ${p.tPerUnit} t, ${p.period}`;
    case "fuel-log":
      return `${num(p.litres)} L ${p.fuel}, ${p.use === "generator" ? `generator at ${n(p.siteId ?? "")}` : "bank fleet"}, ${MONTHS[p.month]}`;
    case "refrigerant-event":
      return `${p.kg} kg ${p.gas} at ${n(p.siteId)}, ${p.date}`;
    case "customer-bill":
      return `${n(p.customerId)}: ${num(p.kWh)} kWh, ${num(p.dieselLitres)} L diesel, ${num(p.petrolLitres)} L petrol`;
    case "new-customer":
      return `${p.name} (${p.sector}), provisional PCAF ${p.result.provisionalPcaf}`;
  }
}

function StatusChip({ status }: { status: Entry["status"] }) {
  const s = status === "approved" ? "bg-green-tint text-green" : status === "rejected" ? "bg-red-tint text-red" : "bg-amber-tint text-amber-text";
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s}`}>{status === "pending" ? "Pending" : status === "approved" ? "Approved" : "Rejected"}</span>;
}

function Queue() {
  const role = useDemoStore((s) => s.role);
  const entries = useDemoStore((s) => s.entries);
  const review = useDemoStore((s) => s.review);
  const names = useNames();
  const toast = useToast();
  const [comments, setComments] = useState<Record<string, string>>({});
  const pending = entries.filter((e) => e.status === "pending");
  const done = entries.filter((e) => e.status !== "pending").sort((a, b) => (b.reviewedAt ?? "").localeCompare(a.reviewedAt ?? ""));

  const act = (e: Entry, d: "approved" | "rejected") => {
    if (review(e.id, d, comments[e.id] ?? "")) toast.show(`${e.id} ${d}. ${d === "approved" ? "It now counts in the calculations." : "It is excluded from the calculations."}`);
  };

  return (
    <div className="space-y-6">
      <Panel title={`Waiting for approval (${pending.length})`} description={role === "checker" ? "You are the checker. You cannot approve entries you submitted yourself." : "Only a Risk manager can approve, and never their own entry. Switch role in the top bar."}>
        {pending.length === 0 ? (
          <p className="text-[15px] text-ink-3">Nothing waiting. New entries from the forms, CSV upload, customer portal and onboarding check appear here.</p>
        ) : (
          <ul className="space-y-3">
            {pending.map((e) => {
              const reason = approvalBlockReason(e, role);
              const ok = canApprove(e, role);
              return (
                <li key={e.id} className="rounded-xl border border-line p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-ink">{e.id}</span>
                        <span className="text-sm text-ink-2">{ENTRY_KIND_LABEL[e.payload.kind]}</span>
                        <span className="rounded-full bg-bg px-2 py-0.5 text-xs font-medium text-ink-2">Tagged {e.quality}</span>
                      </div>
                      <div className="mt-1 text-[15px] text-ink">{describeEntry(e, names)}</div>
                      <div className="mt-1 text-sm text-ink-3">
                        Submitted by {who(e.submittedBy)} on {dateTime(e.submittedAt)} · Document: {e.documentName ?? "none"}
                      </div>
                    </div>
                    <StatusChip status={e.status} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <input
                      value={comments[e.id] ?? ""}
                      onChange={(x) => setComments({ ...comments, [e.id]: x.target.value })}
                      placeholder="Comment (optional)"
                      disabled={!ok}
                      className={`${inputClass} max-w-sm`}
                      aria-label={`Comment on ${e.id}`}
                    />
                    <Button variant="green" disabled={!ok} onClick={() => act(e, "approved")}>Approve</Button>
                    <Button variant="danger" disabled={!ok} onClick={() => act(e, "rejected")}>Reject</Button>
                    {reason && <span className="text-sm text-ink-2">{reason}</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <Panel title="Reviewed" padded={false}>
        <div className="overflow-x-auto px-2 pb-2">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-3">
                <th className="px-3 py-2 font-medium">Entry</th>
                <th className="px-3 py-2 font-medium">Details</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Reviewed</th>
              </tr>
            </thead>
            <tbody>
              {done.map((e) => (
                <tr key={e.id} className="border-t border-line align-top">
                  <td className="px-3 py-2.5">
                    <div className="font-medium text-ink">{e.id}</div>
                    <div className="text-xs text-ink-3">{ENTRY_KIND_LABEL[e.payload.kind]}</div>
                  </td>
                  <td className="px-3 py-2.5 text-ink">
                    {describeEntry(e, names)}
                    {(e.payload.kind === "refrigerant-event" || e.payload.kind === "fuel-log") && (
                      <Link href={`/evidence/entry-${e.id}`} className="ml-2 text-brand hover:underline">Evidence</Link>
                    )}
                  </td>
                  <td className="px-3 py-2.5"><StatusChip status={e.status} /></td>
                  <td className="px-3 py-2.5 text-ink-2">
                    {e.reviewedBy && ROLE_SHORT[e.reviewedBy]}, {e.reviewedAt && dateTime(e.reviewedAt)}
                    {e.reviewComment && <div className="text-xs text-ink-3">“{e.reviewComment}”</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Toast message={toast.message} />
    </div>
  );
}

const FORM_KINDS: { value: EntryKind | "questionnaire"; label: string }[] = [
  { value: "reported-emissions", label: "Reported emissions" },
  { value: "production-data", label: "Production data" },
  { value: "fuel-log", label: "Fuel log" },
  { value: "refrigerant-event", label: "Refrigerant event" },
  { value: "questionnaire", label: "Customer questionnaire" },
];

function EntryForms() {
  const role = useDemoStore((s) => s.role);
  const submitEntry = useDemoStore((s) => s.submitEntry);
  const m = useModel();
  const toast = useToast();
  const [kind, setKind] = useState<EntryKind | "questionnaire">("reported-emissions");
  const [customerId, setCustomerId] = useState("C014");
  const [period, setPeriod] = useState("FY2025");
  const [value, setValue] = useState("");
  const [verified, setVerified] = useState(false);
  const [use, setUse] = useState<"generator" | "fleet">("generator");
  const [siteId, setSiteId] = useState("HQ");
  const [fuel, setFuel] = useState<"diesel" | "petrol">("diesel");
  const [month, setMonth] = useState(11);
  const [gas, setGas] = useState<RefrigerantType>("R-410A");
  const [date, setDate] = useState("2026-12-10");
  const [doc, setDoc] = useState<string | null>(null);
  const [fileKey, setFileKey] = useState(0);

  if (!canEdit(role)) return <ReadOnlyNote />;

  const customer = m.customers.find((c) => c.id === customerId)!;
  const physical = SECTORS[customer.sector as keyof typeof SECTORS]?.physical ?? { unit: "units", t: 1 };
  const v = Number(value);
  const valid = Number.isFinite(v) && v > 0;

  const submit = () => {
    if (!valid || kind === "questionnaire") return;
    let payload: EntryPayload;
    if (kind === "reported-emissions") payload = { kind, customerId, scope12T: v, verified, period };
    else if (kind === "production-data") payload = { kind, customerId, output: v, unit: physical.unit, tPerUnit: physical.t, period };
    else if (kind === "fuel-log") payload = { kind, use, siteId: use === "generator" ? siteId : undefined, fuel: use === "generator" ? "diesel" : fuel, litres: v, month };
    else if (kind === "refrigerant-event") payload = { kind, siteId, gas, kg: v, date };
    else return;
    const id = submitEntry(payload, doc);
    if (id) {
      toast.show(`${id} submitted. It waits for a Risk manager to approve.`);
      setValue("");
      setDoc(null);
      setFileKey((k) => k + 1);
    }
  };

  const customerSelect = (
    <Field label="Customer">
      <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className={inputClass}>
        {m.customers.map((c) => (
          <option key={c.id} value={c.id}>{c.id} {c.name}</option>
        ))}
      </select>
    </Field>
  );
  const siteSelect = (
    <Field label="Site">
      <select value={siteId} onChange={(e) => setSiteId(e.target.value)} className={inputClass}>
        {DATA.sites.map((s) => (
          <option key={s.id} value={s.id}>{s.id} {s.name}</option>
        ))}
      </select>
    </Field>
  );

  return (
    <Panel>
      <div className="mb-5">
        <SegmentedControl label="Entry type" value={kind} onChange={setKind} options={FORM_KINDS} />
      </div>
      {kind === "questionnaire" ? (
        <OnboardingForm compact />
      ) : (
        <div className="max-w-3xl space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {kind === "reported-emissions" && (
              <>
                {customerSelect}
                <Field label="Reporting period"><input value={period} onChange={(e) => setPeriod(e.target.value)} className={inputClass} /></Field>
                <Field label="Scope 1 + 2 (tCO₂e)"><input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} placeholder="e.g. 46200" /></Field>
                <label className="flex items-center gap-2 self-end pb-2 text-[15px] text-ink">
                  <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} className="h-4 w-4" /> Third-party verified
                </label>
              </>
            )}
            {kind === "production-data" && (
              <>
                {customerSelect}
                <Field label="Reporting period"><input value={period} onChange={(e) => setPeriod(e.target.value)} className={inputClass} /></Field>
                <Field label={`Output (${physical.unit})`} hint={`Sector intensity ${physical.t} tCO₂e per unit (illustrative)`}>
                  <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} />
                </Field>
              </>
            )}
            {kind === "fuel-log" && (
              <>
                <Field label="Use">
                  <select value={use} onChange={(e) => setUse(e.target.value as "generator" | "fleet")} className={inputClass}>
                    <option value="generator">Standby generator</option>
                    <option value="fleet">Bank vehicles</option>
                  </select>
                </Field>
                {use === "generator" ? siteSelect : (
                  <Field label="Fuel">
                    <select value={fuel} onChange={(e) => setFuel(e.target.value as "diesel" | "petrol")} className={inputClass}>
                      <option value="diesel">Diesel</option>
                      <option value="petrol">Petrol</option>
                    </select>
                  </Field>
                )}
                <Field label="Litres"><input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} /></Field>
                <Field label="Month (2026)">
                  <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className={inputClass}>
                    {MONTHS.map((mo, i) => <option key={mo} value={i}>{mo}</option>)}
                  </select>
                </Field>
              </>
            )}
            {kind === "refrigerant-event" && (
              <>
                {siteSelect}
                <Field label="Gas">
                  <select value={gas} onChange={(e) => setGas(e.target.value as RefrigerantType)} className={inputClass}>
                    <option>R-410A</option><option>R-32</option><option>R-134a</option>
                  </select>
                </Field>
                <Field label="Kilograms added (assumed leaked)"><input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} /></Field>
                <Field label="Date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} /></Field>
              </>
            )}
          </div>
          <Field label="Attach a document" hint="Any file. Only the file name is stored in this demo.">
            <input key={fileKey} type="file" onChange={(e) => setDoc(e.target.files?.[0]?.name ?? null)} className="block w-full text-sm" />
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={submit} disabled={!valid}>Submit for approval</Button>
            <span className="text-sm text-ink-2">Quality tag: {kind === "production-data" ? "estimated" : "reported"}. Manual data is never tagged measured.</span>
          </div>
        </div>
      )}
      <Toast message={toast.message} />
    </Panel>
  );
}

function BulkUpload() {
  const role = useDemoStore((s) => s.role);
  const submitEntries = useDemoStore((s) => s.submitEntries);
  const m = useModel();
  const toast = useToast();
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsed, setParsed] = useState<{ headerError: string | null; rows: CsvRow[] } | null>(null);

  if (!canEdit(role)) return <ReadOnlyNote />;

  const load = (text: string, name: string) => {
    setFileName(name);
    setParsed(parseEmissionsCsv(text, m.customers));
  };
  const valid = parsed?.rows.filter((r) => r.payload) ?? [];

  return (
    <Panel title="Bulk upload of reported emissions" description="One row per customer. Rows are validated before anything is submitted.">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => downloadText("reported-emissions-template.csv", CSV_TEMPLATE, "text/csv")}>
          <Download className="h-4 w-4" aria-hidden /> Download template
        </Button>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-strong">
          <Upload className="h-4 w-4" aria-hidden /> Upload CSV
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) f.text().then((t) => load(t, f.name));
              e.target.value = "";
            }}
          />
        </label>
        <Button variant="ghost" onClick={() => load(CSV_SAMPLE, "sample_upload.csv")}>Use a sample file with errors</Button>
      </div>
      {parsed && (
        <div className="mt-5">
          <div className="text-sm text-ink-2">{fileName}</div>
          {parsed.headerError ? (
            <p className="mt-2 rounded-lg bg-red-tint px-3 py-2 text-sm text-red">{parsed.headerError}</p>
          ) : (
            <>
              <div className="mt-2 overflow-x-auto rounded-xl border border-line">
                <table className="w-full min-w-[700px] text-sm">
                  <thead>
                    <tr className="bg-bg text-left text-xs text-ink-3">
                      <th className="px-3 py-2 font-medium">Line</th>
                      <th className="px-3 py-2 font-medium">Row</th>
                      <th className="px-3 py-2 font-medium">Validation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.rows.map((r) => (
                      <tr key={r.line} className="border-t border-line">
                        <td className="num px-3 py-2 text-ink-3">{r.line}</td>
                        <td className="num px-3 py-2 text-ink">{r.raw.join(", ")}</td>
                        <td className="px-3 py-2">
                          {r.errors.length === 0 ? <span className="font-medium text-green">Valid</span> : <span className="text-red">{r.errors.join("; ")}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button
                  disabled={valid.length === 0}
                  onClick={() => {
                    const ids = submitEntries(valid.map((r) => ({ payload: r.payload!, documentName: r.documentName })));
                    toast.show(`${ids.length} entries submitted for approval (${ids.join(", ")}).`);
                    setParsed(null);
                  }}
                >
                  Submit {valid.length} valid row{valid.length === 1 ? "" : "s"}
                </Button>
                <span className="text-sm text-ink-2">{parsed.rows.length - valid.length} row(s) with errors will be skipped.</span>
              </div>
            </>
          )}
        </div>
      )}
      <Toast message={toast.message} />
    </Panel>
  );
}

function AuditLog() {
  const audit = useDemoStore((s) => s.audit);
  const [action, setAction] = useState<AuditAction | "all">("all");
  const [actor, setActor] = useState<string>("all");
  const [q, setQ] = useState("");
  const rows = [...audit]
    .reverse()
    .filter((a) => (action === "all" || a.action === action) && (actor === "all" || a.actor === actor))
    .filter((a) => !q || `${a.target} ${a.before ?? ""} ${a.after ?? ""} ${a.comment ?? ""}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <Panel
      title={`Audit log (${rows.length} of ${audit.length})`}
      description="Every submission, approval, rejection, meter connection, risk edit and limit change, with before and after values."
      padded={false}
      aside={
        <Button
          variant="secondary"
          onClick={() => downloadCsv("audit-log.csv", [["id", "timestamp", "role", "action", "target", "before", "after", "comment"], ...rows.map((a) => [a.id, a.at, who(a.actor), AUDIT_ACTION_LABEL[a.action], a.target, a.before, a.after, a.comment])])}
        >
          Export CSV
        </Button>
      }
    >
      <div className="flex flex-wrap gap-3 px-5 pb-3 sm:px-6">
        <select value={action} onChange={(e) => setAction(e.target.value as AuditAction | "all")} className={`${inputClass} w-56`} aria-label="Filter by action">
          <option value="all">All actions</option>
          {(Object.keys(AUDIT_ACTION_LABEL) as AuditAction[]).map((a) => <option key={a} value={a}>{AUDIT_ACTION_LABEL[a]}</option>)}
        </select>
        <select value={actor} onChange={(e) => setActor(e.target.value)} className={`${inputClass} w-56`} aria-label="Filter by role">
          <option value="all">All roles</option>
          <option value="maker">Sustainability analyst</option>
          <option value="checker">Risk manager</option>
          <option value="board">Board viewer</option>
          <option value="customer">Customer (portal)</option>
          <option value="system">System</option>
        </select>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className={`${inputClass} w-56`} aria-label="Search the audit log" />
      </div>
      <div className="overflow-x-auto px-2 pb-2">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="text-left text-xs text-ink-3">
              <th className="px-3 py-2 font-medium">Time</th>
              <th className="px-3 py-2 font-medium">Role</th>
              <th className="px-3 py-2 font-medium">Action</th>
              <th className="px-3 py-2 font-medium">Target</th>
              <th className="px-3 py-2 font-medium">Before</th>
              <th className="px-3 py-2 font-medium">After</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id} className="border-t border-line align-top">
                <td className="num px-3 py-2 whitespace-nowrap text-ink-3">{dateTime(a.at)}</td>
                <td className="px-3 py-2 text-ink-2">{who(a.actor)}</td>
                <td className="px-3 py-2 font-medium text-ink">{AUDIT_ACTION_LABEL[a.action]}</td>
                <td className="px-3 py-2 text-ink">{a.target}</td>
                <td className="px-3 py-2 text-ink-2">{a.before ?? "–"}</td>
                <td className="px-3 py-2 text-ink">
                  {a.after ?? "–"}
                  {a.comment && <div className="text-xs text-ink-3">“{a.comment}”</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

export function DataEntryScreen() {
  const [tab, setTab] = useState<Tab>("queue");
  const pending = useDemoStore((s) => s.entries.filter((e) => e.status === "pending").length);
  const next = nextOf("/data-entry")!;
  return (
    <div>
      <PageIntro
        section="Data entry and approvals"
        headline="Manual figures are allowed, but never unchecked: the person who submits cannot approve."
        lead="Approved entries flow into the calculations at once; rejected ones never do. Every action lands in the audit log."
      />
      <div className="mb-5">
        <SegmentedControl<Tab>
          label="Section"
          value={tab}
          onChange={setTab}
          options={[
            { value: "queue", label: `Approvals queue (${pending})` },
            { value: "enter", label: "Enter data" },
            { value: "bulk", label: "Bulk upload (CSV)" },
            { value: "audit", label: "Audit log" },
          ]}
        />
      </div>
      {tab === "queue" && <Queue />}
      {tab === "enter" && <EntryForms />}
      {tab === "bulk" && <BulkUpload />}
      {tab === "audit" && <AuditLog />}
      <NextLink href={next.href} label={next.label} text={next.teaser} />
      <FictionalNote />
    </div>
  );
}
