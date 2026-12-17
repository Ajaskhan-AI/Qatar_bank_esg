"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { Button, FictionalNote, IllustrativeTag, LimitBadge, NextLink, PageIntro, Panel, QualityBar, RagBadge, ScoreBadge } from "@/components/ui";
import { BANK } from "@/data";
import { qualityShares, riskBand, riskScore, runScenario, SCENARIOS, weightedPcafScore, type PcafScore } from "@/lib/calc";
import { downloadCsv } from "@/lib/download";
import { num, pct, qar } from "@/lib/format";
import { nextOf } from "@/lib/nav";
import { useModel } from "@/lib/useModel";
import { formatLimit } from "./AppetiteScreen";

const LABEL = "Simplified view inspired by IFRS S2 and the QCB Sustainability Reporting Framework; not an official template.";

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <Panel className="mt-6" title={<span><span className="mr-2 text-green">{n}.</span>{title}</span>}>
      {children}
    </Panel>
  );
}

export function ReportsScreen() {
  const m = useModel();
  const sectors = useMemo(
    () =>
      m.portfolio.bySector.map((s) => {
        const items = m.portfolio.customers.filter((c) => c.sector === s.sector);
        return {
          ...s,
          score: weightedPcafScore(items.map((c) => ({ financedT: c.financedT, score: c.score as PcafScore }))) ?? 0,
          shares: qualityShares(items.map((c) => ({ tCO2e: c.financedT, flag: c.flag }))),
        };
      }),
    [m],
  );
  const scen = useMemo(() => SCENARIOS.map((s) => ({ s, r2030: runScenario(m.customers, s, 2030, m.euPriceQAR, m.carbonThresholds), r2050: runScenario(m.customers, s, 2050, m.euPriceQAR, m.carbonThresholds) })), [m]);
  const topRisks = [...m.risks].sort((a, b) => riskScore(b.residualLikelihood, b.residualImpact) - riskScore(a.residualLikelihood, a.residualImpact)).slice(0, 6);
  const next = nextOf("/reports")!;

  const exportCsv = () =>
    downloadCsv("ifrs-s2-style-metrics.csv", [
      ["notice", LABEL],
      ["bank", BANK.name],
      [],
      ["metric", "value_tco2e", "pcaf_score", "measured_share", "note"],
      ["Scope 1", m.scope1.total.tCO2e.toFixed(1), "", "", "Measured and calculated"],
      ["Scope 2 location-based", m.scope2LocationT.toFixed(1), "", "1", "Measured"],
      ["Scope 2 market-based", m.scope2MarketT.toFixed(1), "", "", `Certificates cover ${pct(m.certificateCoverage)}`],
      ["Scope 3 Cat. 15 financed, total", m.portfolio.totalFinancedT.toFixed(1), (m.portfolio.weightedScore ?? 0).toFixed(2), m.financedShares.measured.toFixed(3), "PCAF"],
      ...sectors.map((s) => [`Scope 3 Cat. 15 financed, ${s.sector}`, s.financedT.toFixed(1), s.score.toFixed(2), s.shares.measured.toFixed(3), qar(s.amount)]),
    ]);

  return (
    <div>
      <PageIntro
        section="Reports"
        headline="One dataset, structured the way an IFRS S2-style climate report expects it."
        lead={<>Four sections: governance, strategy, risk management, and metrics and targets. Every figure links back to its evidence. <span className="mt-2 block"><IllustrativeTag text={LABEL} /></span></>}
      >
        <Button onClick={exportCsv}>
          <Download className="h-4 w-4" aria-hidden /> Export CSV
        </Button>
      </PageIntro>

      <Section n={1} title="Governance">
        <ul className="list-disc space-y-1.5 pl-5 text-[15px] text-ink-2">
          <li>The board sets climate risk appetite limits ({m.limits.length} limits) and receives the board report view each quarter.</li>
          <li>The risk manager owns {m.kris.filter((k) => k.def.owner === "checker").length} KRIs and approves all manual climate data (maker-checker).</li>
          <li>The sustainability team owns data collection, customer engagement and the onboarding climate check.</li>
          <li>Every submission, approval, meter connection and limit change is held in a full audit log.</li>
        </ul>
      </Section>

      <Section n={2} title="Strategy">
        <p className="text-[15px] text-ink-2">
          Transition risk is concentrated in heavy industry. At the current illustrative carbon price, {qar(m.transition.amountByRating.red)} of financing is with red-rated customers; EU CBAM exposure of exporting customers is {qar(m.transition.cbamTotalQAR)} a year.
        </p>
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-ink-3">
              <th className="py-1.5 font-medium">Scenario (illustrative)</th>
              <th className="py-1.5 text-right font-medium">Amount at risk 2030</th>
              <th className="py-1.5 text-right font-medium">Amount at risk 2050</th>
            </tr>
          </thead>
          <tbody>
            {scen.map(({ s, r2030, r2050 }) => (
              <tr key={s.id} className="border-t border-line">
                <td className="py-2 text-ink">{s.name}</td>
                <td className="num py-2 text-right">{qar(r2030.amountAtRiskQAR)}</td>
                <td className="num py-2 text-right">{qar(r2050.amountAtRiskQAR)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-ink-3">Simplified, illustrative scenarios inspired by NGFS-style pathways; not official NGFS data.</p>
      </Section>

      <Section n={3} title="Risk management">
        <div className="grid gap-6 lg:grid-cols-3">
          <div>
            <h3 className="text-sm font-semibold text-ink">Top residual risks</h3>
            <ul className="mt-2 space-y-1.5 text-sm">
              {topRisks.map((r) => (
                <li key={r.id} className="flex justify-between gap-2">
                  <span className="text-ink">{r.id} {r.title}</span>
                  <span className="num shrink-0 font-semibold text-ink-2">{riskScore(r.residualLikelihood, r.residualImpact)} {riskBand(riskScore(r.residualLikelihood, r.residualImpact))}</span>
                </li>
              ))}
            </ul>
            <Link href="/risk/register" className="mt-2 inline-block text-sm font-medium text-brand hover:underline">Risk register</Link>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">KRIs</h3>
            <ul className="mt-2 space-y-1.5 text-sm">
              {m.kris.map((k) => (
                <li key={k.def.id} className="flex items-center justify-between gap-2">
                  <span className="text-ink">KRI {k.def.number} {k.def.name}</span>
                  <RagBadge rag={k.status} />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">Risk appetite</h3>
            <ul className="mt-2 space-y-1.5 text-sm">
              {m.limits.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-2">
                  <span className="text-ink">{l.title}: {formatLimit(l.value, l.unit)}</span>
                  <LimitBadge status={l.status} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section n={4} title="Metrics and targets">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-3">
                <th className="py-2 font-medium">Metric</th>
                <th className="py-2 text-right font-medium">tCO₂e</th>
                <th className="py-2 text-center font-medium">PCAF</th>
                <th className="w-48 py-2 pl-6 font-medium">Measured share</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-line">
                <td className="py-2 text-ink"><Link href="/operations" className="hover:text-brand hover:underline">Scope 1</Link></td>
                <td className="num py-2 text-right">{num(m.scope1.total.tCO2e, 1)}</td>
                <td />
                <td className="py-2 pl-6 text-ink-2">Meters, fuel cards, service logs</td>
              </tr>
              <tr className="border-t border-line">
                <td className="py-2 text-ink"><Link href="/evidence/s2-HQ" className="hover:text-brand hover:underline">Scope 2, location-based</Link></td>
                <td className="num py-2 text-right">{num(m.scope2LocationT, 1)}</td>
                <td />
                <td className="py-2 pl-6"><QualityBar shares={{ measured: 1, calculated: 0, estimated: 0 }} /></td>
              </tr>
              <tr className="border-t border-line">
                <td className="py-2 text-ink">Scope 2, market-based</td>
                <td className="num py-2 text-right">{num(m.scope2MarketT, 1)}</td>
                <td />
                <td className="py-2 pl-6 text-ink-2">Certificates cover {pct(m.certificateCoverage)}</td>
              </tr>
              <tr className="border-t-2 border-line bg-bg">
                <td className="py-2 pl-1 font-semibold text-ink"><Link href="/financing" className="hover:text-brand hover:underline">Scope 3 Cat. 15, financed emissions</Link></td>
                <td className="num py-2 text-right font-semibold">{num(m.portfolio.totalFinancedT, 0)}</td>
                <td className="py-2 text-center"><span className="num font-semibold">{num(m.portfolio.weightedScore ?? 0, 2)}</span></td>
                <td className="py-2 pl-6"><QualityBar shares={m.financedShares} /><span className="text-xs text-ink-2">{pct(m.financedShares.measured, 0)} measured</span></td>
              </tr>
              {sectors.map((s) => (
                <tr key={s.sector} className="border-t border-line">
                  <td className="py-2 pl-4 text-ink-2">{s.sector}</td>
                  <td className="num py-2 text-right">{num(s.financedT, 0)}</td>
                  <td className="py-2 text-center"><ScoreBadge score={Math.round(s.score) as PcafScore} /></td>
                  <td className="py-2 pl-6"><QualityBar shares={s.shares} /><span className="text-xs text-ink-2">{pct(s.shares.measured, 0)} measured</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 rounded-lg bg-brand-tint px-4 py-3 text-sm text-ink">
          Note: Scope 3 financed emissions may use transition relief for FY2026 and FY2027, so first required disclosure is expected for FY2028. They are shown here early, with their PCAF scores and measured share, so the bank can test its data in advance.
        </p>
        <h3 className="mt-5 text-sm font-semibold text-ink">Targets (illustrative)</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-2">
          {m.limits.map((l) => (
            <li key={l.id}>{l.title}: {l.kind === "max" ? "at most" : "at least"} {formatLimit(l.limit, l.unit)} (now {formatLimit(l.value, l.unit)})</li>
          ))}
        </ul>
      </Section>

      <NextLink href={next.href} label={next.label} text={next.teaser} />
      <FictionalNote extra={LABEL} />
    </div>
  );
}
