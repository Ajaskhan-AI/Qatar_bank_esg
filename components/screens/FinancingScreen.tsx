"use client";

import { Plug, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ScoreDistributionChart, SectorQualityChart } from "@/components/charts";
import { Toast, useToast } from "@/components/Toast";
import {
  Button, FictionalNote, NextLink, PageIntro, Panel, QualityBar, QualityLegend, RagBadge, ScoreBadge, Swatch,
} from "@/components/ui";
import { canEdit, DATA_SOURCE_SHORT, isCbamSector, scoreDistribution, type PcafScore } from "@/lib/calc";
import { downloadCsv } from "@/lib/download";
import { num, pct, qar, tShort } from "@/lib/format";
import { nextOf } from "@/lib/nav";
import { useDemoStore } from "@/lib/store";
import { useModel } from "@/lib/useModel";

function PcafScale({ score }: { score: number }) {
  const pos = ((score - 1) / 4) * 100;
  return (
    <div>
      <div className="relative h-3 rounded-full bg-[linear-gradient(90deg,#0E8A5F_0%,#6FAF4F_30%,#D9B23A_55%,#D98E04_75%,#C62828_100%)]">
        <div
          className="absolute top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-ink shadow-[0_2px_8px_rgba(11,31,58,0.35)] transition-[left] duration-1000 ease-out"
          style={{ left: `${pos}%` }}
        />
      </div>
      <div className="mt-2 flex justify-between text-xs text-ink-3">
        <span>1 verified</span>
        <span>2 measured</span>
        <span>3</span>
        <span>4</span>
        <span>5 rough estimate</span>
      </div>
    </div>
  );
}

export function FinancingScreen() {
  const m = useModel();
  const role = useDemoStore((s) => s.role);
  const connectMeters = useDemoStore((s) => s.connectMeters);
  const resetDemo = useDemoStore((s) => s.resetDemo);
  const toast = useToast();
  const [flash, setFlash] = useState<{ ids: string[]; key: number }>({ ids: [], key: 0 });
  const [showAll, setShowAll] = useState(false);
  const editable = canEdit(role);

  const results = useMemo(() => new Map(m.portfolio.customers.map((r) => [r.customerId, r])), [m]);
  const trans = useMemo(() => new Map(m.transition.results.map((r) => [r.customerId, r])), [m]);
  const rows = [...m.customers].sort((a, b) => results.get(b.id)!.financedT - results.get(a.id)!.financedT);
  const canUpgrade = (id: string) => results.get(id)!.score >= 3;
  const top5 = rows.filter((c) => canUpgrade(c.id)).slice(0, 5);
  const score = m.portfolio.weightedScore ?? 0;
  const metered = m.customers.filter((c) => c.status === "metered").length;

  function connect(list: typeof rows) {
    if (!editable || list.length === 0) return;
    const before = score;
    const items = list.map((c) => ({ id: c.id, name: c.name, fromScore: results.get(c.id)!.score }));
    connectMeters(items);
    setFlash({ ids: items.map((i) => i.id), key: Date.now() });
    if (items.length === 1) toast.show(`${items[0].name}: data quality improved from ${items[0].fromScore} to 2`);
    else {
      const from = [...new Set(items.map((i) => i.fromScore))].sort().join(", ");
      toast.show(`Data quality improved from ${from} to 2 at ${items.length} customers (portfolio was ${num(before, 2)})`);
    }
  }

  const sectorRows = m.portfolio.bySector.map((s) => {
    const items = m.portfolio.customers.filter((c) => c.sector === s.sector);
    const by = (f: string) => items.filter((c) => c.flag === f).reduce((a, c) => a + c.financedT, 0);
    return { sector: s.sector, measured: by("measured"), calculated: by("calculated"), estimated: by("estimated") };
  });

  const visible = showAll ? rows : rows.slice(0, 10);
  const next = nextOf("/financing")!;

  const exportCsv = () =>
    downloadCsv("financing-book.csv", [
      ["id", "customer", "sector", "amount_outstanding_qar", "attribution_factor", "financed_tco2e", "pcaf_score", "data_source", "carbon_cost_rating", "cbam_sector"],
      ...rows.map((c) => {
        const r = results.get(c.id)!;
        return [c.id, c.name, c.sector, c.amountOutstanding, r.attributionFactor.toFixed(4), r.financedT.toFixed(1), r.score, DATA_SOURCE_SHORT[c.dataSource], trans.get(c.id)!.rating, isCbamSector(c.sector) ? "yes" : "no"];
      }),
    ]);

  return (
    <div>
      <PageIntro
        section="Financing book"
        headline={
          metered === 0
            ? "Most financed emissions are estimated. Connect meters and watch the score move."
            : `With ${metered} customer${metered > 1 ? "s" : ""} metered, ${pct(m.financedShares.measured, 0)} of financed emissions is now measured.`
        }
        lead="Financed emissions follow the PCAF method: the bank's share of each customer's Scope 1 and 2, scored 1 to 5 for data quality. Sector estimates score 4 or 5; Kuroshio meter data scores 2."
      />

      <Panel>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-base font-semibold text-ink">Portfolio PCAF data quality score</h2>
              <span className="text-xs text-ink-3">Weighted by financed emissions</span>
            </div>
            <div className="num mt-2 text-[56px] leading-none font-semibold tracking-[-0.03em] text-ink">{num(score, 2)}</div>
            <div className="mt-5">
              <PcafScale score={score} />
            </div>
          </div>
          <div className="flex flex-col justify-between gap-5 lg:border-l lg:border-line lg:pl-8">
            <div>
              <div className="text-sm text-ink-2">Financed emissions backed by measured data</div>
              <div className="num mt-1 text-[32px] font-semibold tracking-[-0.02em] text-brand">{pct(m.financedShares.measured, 0)}</div>
              <QualityBar shares={m.financedShares} className="mt-3 h-3" />
              <QualityLegend className="mt-2" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="green" onClick={() => connect(top5)} disabled={!editable || top5.length === 0} title={editable ? undefined : "Board viewer is read-only"}>
                <Plug className="h-4 w-4" aria-hidden /> Connect Kuroshio meters at 5 largest emitters
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  resetDemo();
                  toast.show("Demo reset to the starting data.");
                }}
              >
                <RotateCcw className="h-4 w-4" aria-hidden /> Reset demo
              </Button>
            </div>
          </div>
        </div>
      </Panel>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Financed emissions by sector" description={`Total ${tShort(m.portfolio.totalFinancedT)} CO₂e. Hatched is estimated.`}>
          <SectorQualityChart rows={sectorRows} />
        </Panel>
        <Panel title="PCAF score distribution" description="Number of customers at each score">
          <ScoreDistributionChart dist={scoreDistribution(m.portfolio.customers.map((c) => c.score as PcafScore))} />
        </Panel>
      </div>

      <Panel
        title={`Customers (${rows.length})`}
        description="Largest financed emissions first. Click a figure for its evidence."
        className="mt-6"
        padded={false}
        aside={<Button variant="secondary" onClick={exportCsv}>Export CSV</Button>}
      >
        <div className="overflow-x-auto px-2 pb-2">
          <table className="w-full min-w-[960px] text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-3">
                <th className="px-3 py-2 font-medium">Customer</th>
                <th className="px-3 py-2 text-right font-medium">Amount outstanding</th>
                <th className="px-3 py-2 text-right font-medium">Attribution</th>
                <th className="px-3 py-2 text-right font-medium">Financed tCO₂e</th>
                <th className="px-3 py-2 text-center font-medium">PCAF</th>
                <th className="px-3 py-2 font-medium">Data source</th>
                <th className="px-3 py-2 font-medium">Carbon cost</th>
                <th className="px-3 py-2 font-medium">CBAM</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {visible.map((c) => {
                const r = results.get(c.id)!;
                const t = trans.get(c.id)!;
                const flashing = flash.ids.includes(c.id);
                return (
                  <tr key={flashing ? `${c.id}-${flash.key}` : c.id} className={`border-t border-line ${flashing ? "row-flash" : ""}`}>
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-ink">{c.name}</div>
                      <div className="text-xs text-ink-2">{c.sector}</div>
                    </td>
                    <td className="num px-3 py-2.5 text-right">{qar(c.amountOutstanding)}</td>
                    <td className="num px-3 py-2.5 text-right">{pct(r.attributionFactor, 1)}</td>
                    <td className="num px-3 py-2.5 text-right">
                      <Link href={`/evidence/fin-${c.id}`} className="font-medium text-ink hover:text-brand hover:underline">
                        {num(r.financedT, 0)}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <ScoreBadge score={r.score} />
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-flex items-center gap-1.5 text-ink-2">
                        <Swatch flag={r.flag} />
                        {DATA_SOURCE_SHORT[c.dataSource]}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <RagBadge rag={t.rating} />
                    </td>
                    <td className="px-3 py-2.5 text-ink-2">{isCbamSector(c.sector) ? `Yes, ${pct(c.euExportShare, 0)} EU` : "–"}</td>
                    <td className="px-3 py-2.5 text-right">
                      {canUpgrade(c.id) ? (
                        <button
                          type="button"
                          disabled={!editable}
                          onClick={() => connect([c])}
                          className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-ink hover:border-green hover:text-green disabled:opacity-40"
                        >
                          Connect meters
                        </button>
                      ) : (
                        <span className="text-xs whitespace-nowrap text-ink-3">{c.status === "metered" ? "Metered" : c.status === "entry" ? "Entry approved" : "Reported"}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-1 w-full rounded-xl py-2.5 text-sm font-medium text-brand hover:bg-bg">
            {showAll ? "Show the 10 largest only" : `Show all ${rows.length} customers`}
          </button>
        </div>
      </Panel>

      <NextLink href={next.href} label={next.label} text={next.teaser} />
      <FictionalNote />
      <Toast message={toast.message} />
    </div>
  );
}
