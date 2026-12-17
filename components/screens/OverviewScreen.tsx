"use client";

import Link from "next/link";
import { EmissionsTrendChart } from "@/components/charts";
import { LiveTile } from "@/components/LiveTile";
import { FictionalNote, LimitBadge, NextLink, PageIntro, Panel, QualityBar, QualityLegend, Stat } from "@/components/ui";
import { averageKW } from "@/lib/simulate/live";
import { num, pct, tonnes, tShort } from "@/lib/format";
import { nextOf } from "@/lib/nav";
import { MILESTONES } from "@/lib/reporting";
import { monthsBetween, useNow } from "@/lib/useNow";
import { useModel } from "@/lib/useModel";

export function OverviewScreen() {
  const m = useModel();
  const now = useNow();
  const ownT = m.scope1.total.tCO2e + m.scope2LocationT;
  const total = ownT + m.portfolio.totalFinancedT;
  const hq = m.sites.find((s) => s.site.id === "HQ")!;
  const dc = m.sites.find((s) => s.site.id === "DC1")!;
  const breached = m.limits.filter((l) => l.status === "breached").length;
  const near = m.limits.filter((l) => l.status === "near").length;
  const next = nextOf("/overview")!;

  return (
    <div>
      <PageIntro
        section="Overview"
        headline={`Financed emissions are ${pct(m.portfolio.totalFinancedT / total, 1)} of the footprint, and only ${pct(m.financedShares.measured, 0)} of that are measured.`}
        lead="From estimates to evidence: measured climate data and risk tools for Al Bidda Bank (Demo). Every figure below is calculated live from meter data, customer data and illustrative factors."
      />

      <Panel>
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <div className="text-sm text-ink-2">Total footprint, FY2026 (own operations + financed)</div>
            <div className="num text-[40px] leading-tight font-semibold tracking-[-0.02em] text-ink">{tonnes(total)}</div>
          </div>
          <QualityLegend />
        </div>
        <QualityBar shares={m.footprintShares} className="mt-4 h-4" />
        <div className="mt-3 flex flex-wrap gap-x-8 gap-y-1 text-sm text-ink-2">
          <span>Measured {pct(m.footprintShares.measured)}</span>
          <span>Calculated {pct(m.footprintShares.calculated)}</span>
          <span>Estimated {pct(m.footprintShares.estimated)}</span>
        </div>
      </Panel>

      <div className="mt-6 grid grid-cols-1 gap-y-6 rounded-2xl border border-line bg-white px-5 py-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 xl:grid-cols-6 xl:divide-x xl:divide-line [&>*]:xl:px-4 [&>*:first-child]:xl:pl-0">
        <Stat label="Own Scope 1" value={num(m.scope1.total.tCO2e, 0)} unit="tCO₂e" flag="measured" href="/operations" />
        <Stat label="Scope 2, location" value={num(m.scope2LocationT, 0)} unit="tCO₂e" flag="measured" href="/evidence/s2-HQ" />
        <Stat label="Scope 2, market" value={num(m.scope2MarketT, 0)} unit="tCO₂e" note={`${pct(m.certificateCoverage, 0)} certificates`} href="/operations" />
        <Stat label="Financed emissions" value={tShort(m.portfolio.totalFinancedT)} unit="CO₂e" note="PCAF, Scope 3 Cat. 15" href="/financing" />
        <Stat label="Portfolio PCAF score" value={num(m.portfolio.weightedScore ?? 0, 2)} note="1 best, 5 weakest" href="/financing" />
        <Stat label="Measured share" value={pct(m.financedShares.measured, 0)} note="of financed emissions" href="/risk/kris" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Own operations by month" description="Scope 1 and 2, tCO₂e. Cooling drives the summer peak." aside={<Link href="/operations" className="text-sm font-medium text-brand hover:underline">Own operations</Link>}>
          <EmissionsTrendChart data={m.monthly} />
        </Panel>

        <div className="space-y-6">
          <Panel
            title="Risk appetite"
            description={breached ? `${breached} limit${breached > 1 ? "s" : ""} breached, ${near} near limit` : near ? `${near} near limit` : "All limits within appetite"}
            aside={<Link href="/risk/appetite" className="text-sm font-medium text-brand hover:underline">Details</Link>}
          >
            <ul className="space-y-2.5">
              {m.limits.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-ink">{l.title}</span>
                  <LimitBadge status={l.status} />
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Reporting timeline" description="Months remaining are counted from today's date.">
            <ol className="space-y-4">
              {MILESTONES.map((ms) => {
                const months = now ? monthsBetween(now, ms.due) : null;
                return (
                  <li key={ms.id} className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-[15px] font-medium text-ink">{ms.title}</div>
                      <div className="text-sm text-ink-2">{ms.scope}</div>
                      <div className="text-xs text-ink-3">Due {ms.dueLabel} (illustrative)</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="num text-[24px] font-semibold text-green">{months === null ? "–" : Math.max(months, 0)}</div>
                      <div className="text-xs text-ink-3">months left</div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Panel>
        </div>
      </div>

      <h2 className="mt-8 mb-3 text-base font-semibold text-ink">Live power, simulated every 15 seconds</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <LiveTile label="Head Office, total" meterId="HQ-M01" base={averageKW(hq.annualKWh / 12, 30.4)} />
        <LiveTile label="Head Office, cooling" meterId="HQ-M02" base={averageKW(hq.annualKWh / 12, 30.4) * 0.6} />
        <LiveTile label="Data centre, total" meterId="DC1-M01" base={averageKW(dc.annualKWh / 12, 30.4)} />
        <LiveTile label="Data centre, IT load" meterId="DC1-M03" base={averageKW(dc.annualKWh / 12, 30.4) * 0.58} />
      </div>

      <NextLink href={next.href} label={next.label} text={next.teaser} />
      <FictionalNote />
    </div>
  );
}
