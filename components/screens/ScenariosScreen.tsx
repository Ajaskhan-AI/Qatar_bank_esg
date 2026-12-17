"use client";

import { useMemo, useState } from "react";
import { ScenarioChart } from "@/components/charts";
import { FictionalNote, IllustrativeTag, NextLink, PageIntro, Panel, RagBadge, SegmentedControl, Stat, StatRow } from "@/components/ui";
import { runScenario, scenarioById, SCENARIO_YEARS, SCENARIOS, type ScenarioId, type ScenarioYear } from "@/lib/calc";
import { num, pct, qar } from "@/lib/format";
import { nextOf } from "@/lib/nav";
import { useModel } from "@/lib/useModel";

export const SCENARIO_LABEL = "Simplified, illustrative scenarios inspired by NGFS-style pathways; not official NGFS data.";

export function ScenariosScreen() {
  const m = useModel();
  const [sid, setSid] = useState<ScenarioId>("delayed");
  const [year, setYear] = useState<ScenarioYear>(2040);
  const scenario = scenarioById(sid);
  const res = useMemo(() => runScenario(m.customers, scenario, year, m.euPriceQAR, m.carbonThresholds), [m, scenario, year]);
  const grid = useMemo(
    () => SCENARIOS.map((s) => ({ s, byYear: SCENARIO_YEARS.map((y) => runScenario(m.customers, s, y, m.euPriceQAR, m.carbonThresholds)) })),
    [m],
  );
  const chartRows = grid.find((g) => g.s.id === sid)!.byYear.map((r) => ({ label: String(r.year), ...r.amountByRating }));
  const names = new Map(m.customers.map((c) => [c.id, c]));
  const top = [...res.results].sort((a, b) => b.shareOfEbitda - a.shareOfEbitda).slice(0, 10);
  const next = nextOf("/risk/scenarios")!;

  return (
    <div>
      <PageIntro
        section="Scenario analysis"
        headline={`${scenario.name}, ${year}: ${qar(res.amountAtRiskQAR)} of financing would sit with red-rated customers.`}
        lead={<>{scenario.description} Customers&apos; current Scope 1 and 2 are held constant, a simplification. <span className="mt-2 block"><IllustrativeTag text={SCENARIO_LABEL} /></span></>}
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <SegmentedControl<ScenarioId> label="Scenario" value={sid} onChange={setSid} options={SCENARIOS.map((s) => ({ value: s.id, label: s.name }))} />
        <SegmentedControl<ScenarioYear> label="Year" value={year} onChange={setYear} options={SCENARIO_YEARS.map((y) => ({ value: y, label: String(y) }))} />
      </div>

      <StatRow>
        <Stat label="Carbon price" value={`QAR ${num(res.priceQAR)}`} note="per tCO₂e, illustrative" />
        <Stat label="Amount at risk (red)" value={qar(res.amountAtRiskQAR)} note={`${pct(res.amountAtRiskQAR / m.totalAmount, 0)} of financing`} />
        <Stat label="Customers rated red" value={String(res.countByRating.red)} note={`of ${res.results.length}`} />
        <Stat label="Total customer carbon cost" value={qar(res.totalCarbonCostQAR)} note="per year" />
      </StatRow>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title={`Financing by rating, ${scenario.name}`} description="Amount outstanding by carbon-cost rating in each year">
          <ScenarioChart rows={chartRows} />
        </Panel>
        <Panel title="All scenarios: amount at risk" description="Red-rated financing, QAR">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-3">
                <th className="py-1.5 font-medium">Scenario</th>
                {SCENARIO_YEARS.map((y) => <th key={y} className="py-1.5 text-right font-medium">{y}</th>)}
              </tr>
            </thead>
            <tbody>
              {grid.map((g) => (
                <tr key={g.s.id} className={`border-t border-line ${g.s.id === sid ? "bg-brand-tint/60" : ""}`}>
                  <td className="py-2 pl-1 text-ink">{g.s.name}</td>
                  {g.byYear.map((r) => (
                    <td key={r.year} className={`num py-2 text-right ${r.year === year && g.s.id === sid ? "font-semibold text-brand" : ""}`}>{num(r.amountAtRiskQAR / 1e6, 0)}M</td>
                  ))}
                </tr>
              ))}
              <tr className="border-t border-line text-xs text-ink-3">
                <td className="py-2 pl-1">Price path (QAR/t)</td>
                {SCENARIO_YEARS.map((y) => <td key={y} className="py-2 text-right">{scenario.priceQAR[y]}</td>)}
              </tr>
            </tbody>
          </table>
        </Panel>
      </div>

      <Panel className="mt-6" title={`Top 10 most affected customers, ${scenario.name} ${year}`} padded={false}>
        <div className="overflow-x-auto px-2 pb-2">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-3">
                <th className="px-3 py-2 font-medium">Customer</th>
                <th className="px-3 py-2 text-right font-medium">Amount outstanding</th>
                <th className="px-3 py-2 text-right font-medium">Carbon cost</th>
                <th className="px-3 py-2 text-right font-medium">% of EBITDA</th>
                <th className="px-3 py-2 font-medium">Rating</th>
              </tr>
            </thead>
            <tbody>
              {top.map((r) => {
                const c = names.get(r.customerId)!;
                return (
                  <tr key={r.customerId} className="border-t border-line">
                    <td className="px-3 py-2"><div className="font-medium text-ink">{c.name}</div><div className="text-xs text-ink-2">{c.sector}</div></td>
                    <td className="num px-3 py-2 text-right">{qar(c.amountOutstanding)}</td>
                    <td className="num px-3 py-2 text-right">{qar(r.carbonCostQAR)}</td>
                    <td className="num px-3 py-2 text-right font-semibold">{pct(r.shareOfEbitda, 0)}</td>
                    <td className="px-3 py-2"><RagBadge rag={r.rating} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <NextLink href={next.href} label={next.label} text={next.teaser} />
      <FictionalNote extra={SCENARIO_LABEL} />
    </div>
  );
}
