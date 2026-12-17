"use client";

import Link from "next/link";
import { useState } from "react";
import { MonthSpark, SiteMonthlyChart } from "@/components/charts";
import { FictionalNote, NextLink, PageIntro, Panel, QualityTag, Stat, StatRow } from "@/components/ui";
import { gapFill } from "@/lib/calc";
import { kWh, num, pct, tonnes } from "@/lib/format";
import { nextOf } from "@/lib/nav";
import { useModel } from "@/lib/useModel";

export function OperationsScreen() {
  const m = useModel();
  const [siteId, setSiteId] = useState("HQ");
  const [showAll, setShowAll] = useState(false);
  const sm = m.sites.find((s) => s.site.id === siteId)!;
  const meter = (t: string) => sm.site.meters.find((x) => x.type === t)!;
  const fill = (t: string) => gapFill(meter(t).monthlyKWh).values;
  const hvac = fill("hvac");
  const it = fill("ups-it");
  const lighting = fill("lighting");
  const hvacShare = hvac.reduce((a, b) => a + b, 0) / sm.annualKWh;
  const sites = showAll ? m.sites : m.sites.slice(0, 6);
  const next = nextOf("/operations")!;

  return (
    <div>
      <PageIntro
        section="Own operations"
        headline={`Cooling is ${pct(hvacShare, 0)} of electricity at ${sm.site.name}, and every kWh is metered.`}
        lead="Head office in West Bay, the data centre and ten branches across Doha, Lusail, Al Wakrah, Al Rayyan, Al Khor and Umm Salal. Each site has meters on the main incomer, HVAC, UPS/IT, lighting and the standby generator."
      />

      <StatRow>
        <Stat label="Scope 1 (generators, fleet, refrigerants)" value={num(m.scope1.total.tCO2e, 1)} unit="tCO₂e" flag="measured" />
        <Stat label="Scope 2, location-based" value={num(m.scope2LocationT, 0)} unit="tCO₂e" flag="measured" note={`${m.factors.gridElectricity.value} kgCO₂e/kWh`} />
        <Stat label="Scope 2, market-based" value={num(m.scope2MarketT, 0)} unit="tCO₂e" note={`${m.factors.residualMix.value} kgCO₂e/kWh residual`} />
        <Stat label="Certificate coverage" value={pct(m.certificateCoverage, 1)} note="of all electricity (HQ only)" />
      </StatRow>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel title="Sites" description="Select a site to see its meters." padded={false}>
          <div className="overflow-x-auto px-2 pb-2">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="px-3 py-2 font-medium">Site</th>
                  <th className="px-3 py-2 text-right font-medium">Scope 1</th>
                  <th className="px-3 py-2 text-right font-medium">Scope 2 (loc.)</th>
                  <th className="px-3 py-2 font-medium">Data</th>
                </tr>
              </thead>
              <tbody>
                {sites.map((s) => {
                  const active = s.site.id === siteId;
                  return (
                    <tr
                      key={s.site.id}
                      onClick={() => setSiteId(s.site.id)}
                      className={`cursor-pointer border-t border-line ${active ? "bg-brand-tint" : "hover:bg-bg"}`}
                    >
                      <td className="px-3 py-2.5">
                        <button type="button" onClick={() => setSiteId(s.site.id)} className={`text-left font-medium ${active ? "text-brand" : "text-ink"}`}>
                          {s.site.name}
                        </button>
                        <div className="text-xs text-ink-2">{s.site.city}</div>
                      </td>
                      <td className="num px-3 py-2.5 text-right">{num(s.scope1Total.tCO2e, 1)}</td>
                      <td className="num px-3 py-2.5 text-right">{num(s.scope2.locationBased.tCO2e, 0)}</td>
                      <td className="px-3 py-2.5">
                        <MonthSpark values={s.monthlyKWh} filled={s.filledMonths} />
                        <div className={`text-xs ${s.completeness < 1 ? "font-medium text-amber-text" : "text-ink-3"}`}>
                          {num(s.completeness * 12, 0)} of 12 months
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-1 w-full rounded-xl py-2.5 text-sm font-medium text-brand hover:bg-bg">
              {showAll ? "Show fewer" : `Show all ${m.sites.length} sites`}
            </button>
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel
            title={`${sm.site.name}, ${sm.site.city}`}
            description={`${num(sm.site.areaM2)} m² · ${kWh(sm.annualKWh)} in 2026`}
            aside={<Link href={`/evidence/s2-${sm.site.id}`} className="text-sm font-medium text-brand hover:underline">Evidence</Link>}
          >
            <SiteMonthlyChart rows={hvac.map((h, i) => ({ month: i, hvac: h, it: it[i], lighting: lighting[i], filled: sm.filledMonths.includes(i) }))} />
            <ul className="mt-5 grid gap-2 sm:grid-cols-2">
              {sm.site.meters.map((mt) => {
                const total = gapFill(mt.monthlyKWh).values.reduce((a, b) => a + b, 0);
                return (
                  <li key={mt.id} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-sm">
                    <span>
                      <span className="text-ink">{mt.label}</span>
                      <span className="block text-xs text-ink-3">{mt.id}</span>
                    </span>
                    <span className="num text-right text-ink">{kWh(total)}</span>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <div className="grid gap-6 md:grid-cols-2">
            <Panel title="Scope 2, both methods" description={`Certificates cover ${pct(sm.scope2.certificateCoverage, 0)} of this site's electricity.`}>
              <dl className="space-y-3 text-sm">
                <div className="flex items-baseline justify-between">
                  <dt className="text-ink-2">Location-based</dt>
                  <dd className="num text-[18px] font-semibold text-ink">{tonnes(sm.scope2.locationBased.tCO2e)}</dd>
                </div>
                <div className="flex items-baseline justify-between">
                  <dt className="text-ink-2">Market-based</dt>
                  <dd className="num text-[18px] font-semibold text-ink">{tonnes(sm.scope2.marketBased.tCO2e)}</dd>
                </div>
              </dl>
              <p className="mt-3 text-xs text-ink-3">
                Market-based: kWh covered by certificates count as zero; the rest uses the residual mix factor. Factors illustrative.
              </p>
            </Panel>
            <Panel title="Scope 1 on site" description="Generator diesel and refrigerant top-ups">
              <dl className="space-y-2 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-ink-2">Generator diesel, {num(sm.generatorLitres)} L</dt>
                  <dd className="num text-ink">
                    {sm.generatorLitres > 0 ? <Link href={`/evidence/gen-${sm.site.id}`} className="hover:text-brand hover:underline">{tonnes(sm.scope1Generator.tCO2e)}</Link> : "–"}
                  </dd>
                </div>
                {sm.refrigerantEvents.map((r) => (
                  <div key={r.id} className="flex items-baseline justify-between gap-3">
                    <dt className="text-ink-2">
                      {r.kg} kg {r.gas} <span className="text-xs text-ink-3">{r.date}</span>{" "}
                      {r.entryId && <QualityTag flag="calculated" label="Manual entry" />}
                    </dt>
                    <dd className="num shrink-0 text-ink">
                      <Link href={r.entryId ? `/evidence/entry-${r.entryId}` : `/evidence/ref-${r.id}`} className="hover:text-brand hover:underline">
                        {tonnes(r.result.tCO2e)}
                      </Link>
                    </dd>
                  </div>
                ))}
                {sm.refrigerantEvents.length === 0 && <p className="text-ink-3">No refrigerant top-ups this year.</p>}
              </dl>
            </Panel>
          </div>
        </div>
      </div>

      <NextLink href={next.href} label={next.label} text={next.teaser} />
      <FictionalNote />
    </div>
  );
}
