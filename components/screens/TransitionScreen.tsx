"use client";

import Link from "next/link";
import { useState } from "react";
import { Toast, useToast } from "@/components/Toast";
import { Button, FictionalNote, IllustrativeTag, inputClass, NextLink, PageIntro, Panel, RagBadge, Stat, StatRow } from "@/components/ui";
import { canEdit, CBAM_SECTORS, isCbamSector, type Rag } from "@/lib/calc";
import { CARBON_PRICE, DEFAULT_CARBON_PRICE_QAR } from "@/lib/factors";
import { num, pct, qar } from "@/lib/format";
import { nextOf } from "@/lib/nav";
import { useDemoStore } from "@/lib/store";
import { useModel } from "@/lib/useModel";

const RAGS: Rag[] = ["red", "amber", "green"];
const RAG_BG: Record<Rag, (a: number) => string> = {
  red: (a) => `rgba(198,40,40,${0.12 + a * 0.7})`,
  amber: (a) => `rgba(217,142,4,${0.12 + a * 0.7})`,
  green: (a) => `rgba(14,138,95,${0.12 + a * 0.7})`,
};

export function TransitionScreen() {
  const m = useModel();
  const role = useDemoStore((s) => s.role);
  const setCarbonPrice = useDemoStore((s) => s.setCarbonPrice);
  const setCarbonThresholds = useDemoStore((s) => s.setCarbonThresholds);
  const toast = useToast();
  const [showAll, setShowAll] = useState(false);
  const [th, setTh] = useState<{ amber: string; red: string } | null>(null);
  const price = m.carbonPriceQAR;
  const t = m.transition;
  const names = new Map(m.customers.map((c) => [c.id, c]));
  const rows = [...t.results].sort((a, b) => b.shareOfEbitda - a.shareOfEbitda);
  const visible = showAll ? rows : rows.slice(0, 10);
  const maxCell = Math.max(...t.heatmap.flatMap((h) => RAGS.map((r) => h.cells[r].amount)), 1);
  const cbam = t.results.filter((r) => isCbamSector(r.sector)).sort((a, b) => b.cbamQAR - a.cbamQAR);
  const next = nextOf("/risk/transition")!;
  const amberIn = th ? Number(th.amber) / 100 : 0;
  const redIn = th ? Number(th.red) / 100 : 0;
  const thValid = th !== null && amberIn > 0 && redIn > amberIn;

  return (
    <div>
      <PageIntro
        section="Transition risk and CBAM"
        headline={`At QAR ${num(price)} per tonne, ${qar(t.amountByRating.red)} of financing sits with customers whose carbon cost is above ${pct(m.carbonThresholds.red, 0)} of EBITDA.`}
        lead="Carbon cost = customer Scope 1+2 × carbon price, compared with EBITDA. CBAM exposure = Scope 1+2 × share of output exported to the EU × EU carbon price, for CBAM sectors only."
      />

      <Panel>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div>
            <label htmlFor="price" className="flex items-baseline justify-between gap-4">
              <span className="text-base font-semibold text-ink">Carbon price</span>
              <span className="num text-[28px] font-semibold text-ink">
                QAR {num(price)} <span className="text-sm font-normal text-ink-2">per tCO₂e (≈ EUR {num(price / CARBON_PRICE.qarPerEur)})</span>
              </span>
            </label>
            <input
              id="price"
              type="range"
              min={0}
              max={600}
              step={10}
              value={price}
              onChange={(e) => setCarbonPrice(Number(e.target.value))}
              className="mt-3 w-full accent-[#0E8A5F]"
            />
            <div className="flex justify-between text-xs text-ink-3">
              <span>QAR 0</span>
              <button type="button" onClick={() => setCarbonPrice(DEFAULT_CARBON_PRICE_QAR)} className="text-brand hover:underline">
                Reset to QAR {DEFAULT_CARBON_PRICE_QAR} default
              </button>
              <span>QAR 600</span>
            </div>
            <div className="mt-2"><IllustrativeTag text="Illustrative carbon prices and exchange rate, for demo only" /></div>
          </div>
          <div className="rounded-xl bg-bg p-4 text-sm">
            <div className="font-semibold text-ink">Rating thresholds (carbon cost ÷ EBITDA)</div>
            <div className="mt-2 space-y-1 text-ink-2">
              <div><RagBadge rag="green" /> below {pct(m.carbonThresholds.amber, 0)}</div>
              <div><RagBadge rag="amber" /> {pct(m.carbonThresholds.amber, 0)} to {pct(m.carbonThresholds.red, 0)}</div>
              <div><RagBadge rag="red" /> above {pct(m.carbonThresholds.red, 0)}</div>
            </div>
            {canEdit(role) && th === null && (
              <button type="button" onClick={() => setTh({ amber: String(m.carbonThresholds.amber * 100), red: String(m.carbonThresholds.red * 100) })} className="mt-2 font-medium text-brand hover:underline">
                Edit thresholds
              </button>
            )}
            {th && (
              <div className="mt-3 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs">Amber from (%)<input value={th.amber} onChange={(e) => setTh({ ...th, amber: e.target.value })} className={inputClass} /></label>
                  <label className="text-xs">Red above (%)<input value={th.red} onChange={(e) => setTh({ ...th, red: e.target.value })} className={inputClass} /></label>
                </div>
                <div className="flex gap-2">
                  <Button
                    disabled={!thValid}
                    onClick={() => {
                      setCarbonThresholds({ amber: amberIn, red: redIn });
                      setTh(null);
                      toast.show("Rating thresholds changed and logged.");
                    }}
                  >
                    Save
                  </Button>
                  <Button variant="ghost" onClick={() => setTh(null)}>Cancel</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </Panel>

      <div className="mt-6">
        <StatRow>
          <Stat label="Red-rated financing" value={qar(t.amountByRating.red)} note={`${t.countByRating.red} customers · ${pct(t.amountByRating.red / m.totalAmount, 0)} of book`} />
          <Stat label="Amber-rated financing" value={qar(t.amountByRating.amber)} note={`${t.countByRating.amber} customers`} />
          <Stat label="Green-rated financing" value={qar(t.amountByRating.green)} note={`${t.countByRating.green} customers`} />
          <Stat label="CBAM exposure (customers)" value={qar(t.cbamTotalQAR)} note={`at EUR ${CARBON_PRICE.euPriceEUR}/t = QAR ${num(m.euPriceQAR)}/t`} href="#cbam" />
        </StatRow>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel title="Sector × rating" description="Amount outstanding in each cell">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-ink-3">
                  <th className="py-1.5 text-left font-medium">Sector</th>
                  {RAGS.map((r) => <th key={r} className="py-1.5 font-medium capitalize">{r}</th>)}
                </tr>
              </thead>
              <tbody>
                {t.heatmap.map((h) => (
                  <tr key={h.sector}>
                    <td className="py-1 pr-2 text-ink">{h.sector}</td>
                    {RAGS.map((r) => {
                      const c = h.cells[r];
                      return (
                        <td key={r} className="p-0.5">
                          <div
                            className="num flex h-10 min-w-20 items-center justify-center rounded-md text-xs font-semibold"
                            style={{ background: c.amount ? RAG_BG[r](c.amount / maxCell) : "#F3F6FA", color: c.amount / maxCell > 0.5 ? "#fff" : "#0B1F3A" }}
                            title={`${h.sector}, ${r}: ${c.count} customers`}
                          >
                            {c.amount ? `${num(c.amount / 1e6, 0)}M` : "–"}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Carbon cost by customer" description="Highest share of EBITDA first" padded={false}>
          <div className="overflow-x-auto px-2 pb-2">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="px-3 py-2 font-medium">Customer</th>
                  <th className="px-3 py-2 text-right font-medium">Scope 1+2</th>
                  <th className="px-3 py-2 text-right font-medium">Carbon cost</th>
                  <th className="px-3 py-2 text-right font-medium">% of EBITDA</th>
                  <th className="px-3 py-2 font-medium">Rating</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => {
                  const c = names.get(r.customerId)!;
                  return (
                    <tr key={r.customerId} className="border-t border-line">
                      <td className="px-3 py-2">
                        <Link href={`/evidence/fin-${c.id}`} className="font-medium text-ink hover:text-brand hover:underline">{c.name}</Link>
                        <div className="text-xs text-ink-2">{c.sector}</div>
                      </td>
                      <td className="num px-3 py-2 text-right">{num(c.scope12T)} t</td>
                      <td className="num px-3 py-2 text-right">{qar(r.carbonCostQAR)}</td>
                      <td className="num px-3 py-2 text-right font-semibold">{pct(r.shareOfEbitda, 1)}</td>
                      <td className="px-3 py-2"><RagBadge rag={r.rating} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-1 w-full rounded-xl py-2.5 text-sm font-medium text-brand hover:bg-bg">
              {showAll ? "Show top 10 only" : `Show all ${rows.length}`}
            </button>
          </div>
        </Panel>
      </div>

      <Panel id="cbam" className="mt-6" title="EU CBAM exposure of exporters" description={`CBAM sectors in this demo: ${CBAM_SECTORS.join(", ")}. Exposure uses the EU price of EUR ${CARBON_PRICE.euPriceEUR}/t at an illustrative QAR ${CARBON_PRICE.qarPerEur} per EUR.`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-3">
                <th className="py-2 font-medium">Customer</th>
                <th className="py-2 text-right font-medium">Scope 1+2</th>
                <th className="py-2 text-right font-medium">EU export share</th>
                <th className="py-2 text-right font-medium">CBAM exposure / year</th>
                <th className="py-2 text-right font-medium">% of EBITDA</th>
              </tr>
            </thead>
            <tbody>
              {cbam.map((r) => {
                const c = names.get(r.customerId)!;
                return (
                  <tr key={r.customerId} className="border-t border-line">
                    <td className="py-2 font-medium text-ink">{c.name} <span className="text-xs font-normal text-ink-2">{c.sector}</span></td>
                    <td className="num py-2 text-right">{num(c.scope12T)} t</td>
                    <td className="num py-2 text-right">{pct(c.euExportShare, 0)}</td>
                    <td className="num py-2 text-right font-semibold">{qar(r.cbamQAR)}</td>
                    <td className="num py-2 text-right">{pct(c.ebitda > 0 ? r.cbamQAR / c.ebitda : 0, 1)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-ink-2">Measured emissions matter here: EU importers pay on the declared embedded emissions, and default values are usually higher than measured ones.</p>
      </Panel>

      <NextLink href={next.href} label={next.label} text={next.teaser} />
      <FictionalNote />
      <Toast message={toast.message} />
    </div>
  );
}
