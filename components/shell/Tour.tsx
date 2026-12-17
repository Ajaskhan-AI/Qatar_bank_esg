"use client";

import { useRouter } from "next/navigation";
import { useDemoStore } from "@/lib/store";

/** One caption per key screen, in demo order. About 30 seconds each, 7 minutes end to end. */
export const TOUR_STEPS: { href: string; title: string; text: string; tip?: string }[] = [
  {
    href: "/overview",
    title: "From estimates to evidence",
    text: "Al Bidda Bank's own offices are a sliver of its footprint. Financed emissions are almost all of it, and nearly all of that is estimated today (the hatched part).",
    tip: "Watch the measured meter in the top bar and the alert bell: two board limits are breached.",
  },
  {
    href: "/operations",
    title: "The bank's own sites, fully metered",
    text: "Head office, data centre and ten branches. Cooling dominates, peaking June to September. Scope 2 is shown location-based and market-based.",
    tip: "Two branches each miss one month: the gap is filled and shown hatched.",
  },
  {
    href: "/evidence/s2-HQ",
    title: "We measure, the bank proves it, the auditor trusts it",
    text: "Any figure opens to its meter, raw readings, the factor and version used, the calculation with real numbers, and its history.",
    tip: "Download the evidence pack: that is what goes to the auditor.",
  },
  {
    href: "/financing",
    title: "The upgrade moment",
    text: "Most customers sit at PCAF score 4 or 5. Connect Kuroshio meters at the five largest emitters and watch the portfolio score, measured share and KRIs change live.",
    tip: "Reset demo puts everything back.",
  },
  {
    href: "/customer-portal",
    title: "Smaller customers send bills",
    text: "An SME uploads its electricity statement and confirms fuel use. It arrives at the bank as reported data, waiting for approval.",
  },
  {
    href: "/data-entry",
    title: "Maker-checker on every manual figure",
    text: "The analyst who submits cannot approve. Switch role to Risk manager, approve an entry, and see it flow into the numbers and the audit log.",
    tip: "Role switcher is in the top bar.",
  },
  {
    href: "/risk/register",
    title: "A climate risk register linked to data",
    text: "Twelve climate risks scored for likelihood and impact. Some move with live data: more measured data lowers the risk of disclosure errors.",
  },
  {
    href: "/risk/kris",
    title: "KRIs computed, not typed",
    text: "Eight key risk indicators with thresholds, owners and a 12-month trend, all recalculated from the same data.",
  },
  {
    href: "/risk/appetite",
    title: "Board risk appetite",
    text: "Each limit is tied to a KRI. Breaches raise alerts. The board report view prints on one page.",
  },
  {
    href: "/risk/transition",
    title: "Carbon cost and EU CBAM",
    text: "Move the carbon price and see each customer's carbon cost as a share of EBITDA, and the CBAM exposure of exporters of aluminium, fertilisers, steel and cement.",
  },
  {
    href: "/risk/scenarios",
    title: "Three simplified scenarios",
    text: "Current policies, delayed transition and net zero 2050, for 2030, 2040 and 2050. Illustrative, inspired by NGFS-style pathways.",
  },
  {
    href: "/reports",
    title: "An IFRS S2-style report",
    text: "Governance, strategy, risk management, metrics and targets, built from the same data. Simplified view inspired by IFRS S2 and the QCB framework.",
  },
  {
    href: "/api",
    title: "Delivered into the bank's systems",
    text: "Figures, evidence and risk data through a documented API, into reporting, risk and GRC systems.",
  },
  {
    href: "/ict",
    title: "The same meters cover ICT resilience",
    text: "Data-centre power, UPS and temperature with an automatic incident log that feeds the outage KRI.",
  },
  {
    href: "/security",
    title: "Hosted in Qatar, or on the bank's servers",
    text: "Layered architecture, encryption, single sign-on, role-based access and a full audit log. Designed to support QCB data handling and cloud rules.",
  },
];

export function TourCard() {
  const router = useRouter();
  const step = useDemoStore((s) => s.tourStep);
  const setStep = useDemoStore((s) => s.setTourStep);
  if (step === null) return null;
  const s = TOUR_STEPS[step];
  const last = step === TOUR_STEPS.length - 1;

  const go = (next: number) => {
    setStep(next);
    router.push(TOUR_STEPS[next].href);
  };

  return (
    <div
      role="dialog"
      aria-label="Guided tour"
      className="no-print fixed right-4 bottom-4 z-40 w-[min(380px,calc(100vw-2rem))] rounded-2xl bg-ink p-5 text-white shadow-[0_20px_50px_rgba(11,31,58,0.4)] sm:right-6 sm:bottom-6"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-white/70">
          Guided tour · step {step + 1} of {TOUR_STEPS.length} · about 30 s
        </span>
        <button type="button" onClick={() => setStep(null)} className="text-xs text-white/70 hover:text-white">
          Close
        </button>
      </div>
      <h3 className="mt-2 text-[17px] leading-snug font-semibold">{s.title}</h3>
      <p className="mt-1.5 text-[15px] text-white/85">{s.text}</p>
      {s.tip && <p className="mt-3 border-l-2 border-[#6EE0B4] pl-3 text-sm text-white/90">{s.tip}</p>}
      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1" aria-hidden>
          {TOUR_STEPS.map((_, i) => (
            <span key={i} className={`h-1 w-3 rounded-full ${i <= step ? "bg-[#6EE0B4]" : "bg-white/20"}`} />
          ))}
        </div>
        <div className="flex shrink-0 gap-2">
          {step > 0 && (
            <button type="button" onClick={() => go(step - 1)} className="rounded-lg px-3 py-1.5 text-sm text-white/75 hover:text-white">
              Back
            </button>
          )}
          <button
            type="button"
            onClick={() => (last ? setStep(null) : go(step + 1))}
            className="rounded-lg bg-white px-3.5 py-1.5 text-sm font-semibold text-ink hover:bg-green-tint"
          >
            {last ? "Finish tour" : "Next step"}
          </button>
        </div>
      </div>
    </div>
  );
}
