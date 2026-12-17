"use client";

import { ArrowDown, Cloud, Database, KeyRound, Lock, ShieldCheck, Users } from "lucide-react";
import Link from "next/link";
import { FictionalNote, PageIntro, Panel } from "@/components/ui";

const LAYERS = [
  { title: "Data sources", items: ["Bank site meters", "Customer meters", "Energy bills and fuel logs", "Customer reports", "Core banking exposures"] },
  { title: "Data collection", items: ["Kuroshio edge gateways (Modbus, RS-485)", "Encrypted MQTT", "Customer portal", "CSV and API upload"] },
  { title: "Kuroshio core platform", items: ["Validation and gap filling", "Versioned factor library", "Calculation engine", "Evidence store", "Audit log"] },
  { title: "Applications", items: ["Emissions and PCAF", "Risk register, KRIs, appetite", "Transition, CBAM, scenarios", "Reports", "ICT resilience"] },
  { title: "Bank teams and systems", items: ["Sustainability", "Risk and compliance", "Finance and board", "Reporting, risk and GRC systems"] },
];

const CONTROLS = [
  { icon: Cloud, title: "Hosting in Qatar", text: "Hosted in a Qatar data centre region, or on the bank's own servers." },
  { icon: Lock, title: "Encryption", text: "Encryption in transit (TLS) and at rest, with keys under bank control where required." },
  { icon: KeyRound, title: "Single sign-on", text: "Single sign-on with the bank's identity provider, and role-based access (maker, checker, read-only)." },
  { icon: ShieldCheck, title: "Full audit log", text: "Every submission, approval, meter connection, risk edit and limit change is recorded with before and after values." },
  { icon: Database, title: "Open data export", text: "All data, evidence and calculations can be exported at any time in open formats." },
  { icon: Users, title: "Segregation of duties", text: "Maker-checker approval on manual data and limit changes." },
];

export function SecurityScreen() {
  return (
    <div>
      <PageIntro
        section="Security and hosting"
        headline="Data stays in Qatar, under the bank's control, with a full audit trail."
        lead="Designed to support QCB data handling and cloud rules. The bank chooses where the platform runs."
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Layered architecture">
          <ol className="space-y-1">
            {LAYERS.map((l, i) => (
              <li key={l.title}>
                <div className={`rounded-xl border p-4 ${i === 2 ? "border-brand bg-brand-tint" : "border-line bg-white"}`}>
                  <div className={`text-sm font-semibold ${i === 2 ? "text-brand" : "text-green"}`}>
                    {i + 1}. {l.title}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {l.items.map((x) => (
                      <span key={x} className="rounded-md bg-bg px-2.5 py-1 text-sm text-ink">{x}</span>
                    ))}
                  </div>
                </div>
                {i < LAYERS.length - 1 && (
                  <div className="flex justify-center py-1 text-ink-3" aria-hidden>
                    <ArrowDown className="h-5 w-5" />
                  </div>
                )}
              </li>
            ))}
          </ol>
        </Panel>
        <Panel title="Security">
          <ul className="space-y-4">
            {CONTROLS.map((c) => (
              <li key={c.title} className="flex gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-green-tint text-green">
                  <c.icon className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <div className="text-[15px] font-semibold text-ink">{c.title}</div>
                  <div className="text-sm text-ink-2">{c.text}</div>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-5 rounded-lg bg-bg px-3 py-2 text-sm text-ink-2">
            Designed to support QCB data handling and cloud rules. Not a statement of regulatory approval.
          </p>
        </Panel>
      </div>
      <Link href="/overview" className="no-print mt-10 flex items-center justify-between gap-6 rounded-2xl border border-line bg-white px-6 py-5 hover:border-green/50">
        <div>
          <div className="text-sm font-medium text-green">End of the demo</div>
          <div className="text-[17px] font-semibold text-ink">Back to the overview</div>
          <div className="text-sm text-ink-2">From estimates to evidence: we measure, the bank proves it, the auditor trusts it.</div>
        </div>
      </Link>
      <FictionalNote />
    </div>
  );
}
