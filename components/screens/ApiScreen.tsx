"use client";

import { useMemo, useState } from "react";
import { FictionalNote, NextLink, PageIntro, Panel } from "@/components/ui";
import { buildEndpoints, WEBHOOK_EXAMPLE } from "@/lib/api";
import { buildEvidence } from "@/lib/evidence";
import { nextOf } from "@/lib/nav";
import { useDemoStore } from "@/lib/store";
import { useModel } from "@/lib/useModel";

export function ApiScreen() {
  const m = useModel();
  const entries = useDemoStore((s) => s.entries);
  const evidence = useMemo(() => buildEvidence(m).find((r) => r.id === "s2-HQ"), [m]);
  const endpoints = useMemo(() => buildEndpoints(m, evidence, entries), [m, evidence, entries]);
  const [sel, setSel] = useState("entity");
  const ep = endpoints.find((e) => e.id === sel)!;
  const next = nextOf("/api")!;

  return (
    <div>
      <PageIntro
        section="API"
        headline="Delivered into your reporting, risk and GRC systems."
        lead="A documented REST API with the same figures, evidence and risk data you see on screen. The sample responses below are generated from the live demo state; nothing is sent anywhere."
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel title="Endpoints" padded={false}>
          <ul className="px-2 pb-2">
            {endpoints.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => setSel(e.id)}
                  className={`w-full rounded-lg px-3 py-2.5 text-left ${sel === e.id ? "bg-brand-tint" : "hover:bg-bg"}`}
                >
                  <div className="flex items-center gap-2 font-mono text-[13px]">
                    <span className={`rounded px-1.5 py-0.5 text-xs font-bold text-white ${e.method === "GET" ? "bg-green" : "bg-brand"}`}>{e.method}</span>
                    <span className="break-all text-ink">{e.path}</span>
                  </div>
                  <div className="mt-1 text-sm text-ink-2">{e.description}</div>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <div className="space-y-6">
          <Panel title={`${ep.method} ${ep.path}`} description="Sample response, generated from live demo state">
            {ep.body !== undefined && (
              <>
                <div className="mb-1 text-xs font-semibold text-ink-3">Request body</div>
                <pre className="mb-4 overflow-x-auto rounded-xl bg-ink p-4 text-[13px] leading-relaxed text-white/90">{JSON.stringify(ep.body, null, 2)}</pre>
              </>
            )}
            <div className="mb-1 text-xs font-semibold text-ink-3">Response 200</div>
            <pre className="max-h-[440px] overflow-auto rounded-xl bg-ink p-4 text-[13px] leading-relaxed text-white/90">{JSON.stringify(ep.response, null, 2)}</pre>
          </Panel>
          <Panel title="Webhook: new monthly figures available" description="Sent to your endpoint when a month's figures are complete.">
            <pre className="overflow-x-auto rounded-xl bg-ink p-4 text-[13px] leading-relaxed text-white/90">{`POST https://your-bank.example/hooks/kuroshio\n${JSON.stringify(WEBHOOK_EXAMPLE, null, 2)}`}</pre>
          </Panel>
          <Panel title="Integration">
            <ul className="list-disc space-y-1 pl-5 text-[15px] text-ink-2">
              <li>OAuth 2.0 client credentials, scoped per system.</li>
              <li>JSON and CSV formats; every figure carries its quality flag, PCAF score and evidence link.</li>
              <li>Open data export: the bank can take all of its data at any time.</li>
            </ul>
          </Panel>
        </div>
      </div>
      <NextLink href={next.href} label={next.label} text={next.teaser} />
      <FictionalNote />
    </div>
  );
}
