/**
 * Turns the mock data and the current demo state into every figure the screens show,
 * using /lib/calc only. Components read from here; they never compute or type results.
 */
import { SEED_LIMITS, type AppetiteLimit, type LimitMetric } from "@/data/appetite";
import { CURRENT_MONTH_INDEX, DATA, REPORTING_YEAR, SECTORS, type Customer, type Site } from "@/data";
import { SEED_INCIDENTS, type IctIncident } from "@/data/ict";
import { kriHistory } from "@/data/kriHistory";
import { SEED_RISKS } from "@/data/risks";
import { SEED_ENTRIES } from "@/data/seed";
import {
  applyLiveLink,
  emissionsIntensity,
  evaluateKris,
  fuelEmissions,
  gapFill,
  HIGH_CARBON_SECTORS,
  INTENSITY_LIMIT_T_PER_QAR_M,
  limitStatus,
  limitUsage,
  portfolio,
  qualityShares,
  refrigerantEmissions,
  scope2,
  scope2LocationBased,
  scope2MarketBased,
  sumResults,
  transitionPortfolio,
  transitionRisk,
  DEFAULT_CARBON_THRESHOLDS,
  type CalcResult,
  type CarbonCostThresholds,
  type DataSource,
  type KriId,
  type KriThresholds,
  type KriValue,
  type LimitStatus,
  type PortfolioResult,
  type QualityFlag,
  type Risk,
  type Scope2Pair,
  type TransitionPortfolio,
  dataSourceForScore,
} from "./calc";
import type { Entry } from "./entries";
import { DEFAULT_CARBON_PRICE_QAR, euPriceQAR, QATAR_FACTORS, type FactorSet } from "./factors";

export interface ModelInput {
  upgraded: string[];
  entries: Entry[];
  carbonPriceQAR: number;
  carbonThresholds: CarbonCostThresholds;
  kriThresholds: Partial<Record<KriId, KriThresholds>>;
  limitOverrides: Record<string, number>;
  riskEdits: Record<string, Risk>;
  addedRisks: Risk[];
  extraIncidents: IctIncident[];
}

export const DEFAULT_INPUT: ModelInput = {
  upgraded: [],
  entries: [],
  carbonPriceQAR: DEFAULT_CARBON_PRICE_QAR,
  carbonThresholds: DEFAULT_CARBON_THRESHOLDS,
  kriThresholds: {},
  limitOverrides: {},
  riskEdits: {},
  addedRisks: [],
  extraIncidents: [],
};

export type CustomerStatus = "original" | "metered" | "entry";

export interface CustomerModel extends Customer {
  status: CustomerStatus;
  /** Approved entry the current figure comes from, if any */
  entry?: Entry;
  entryCalc?: CalcResult;
  isNew: boolean;
}

export interface SiteModel {
  site: Site;
  monthlyKWh: number[];
  filledMonths: number[];
  completeness: number;
  annualKWh: number;
  generatorLitres: number;
  scope1Generator: CalcResult;
  scope1Refrigerant: CalcResult;
  scope1Total: CalcResult;
  scope2: Scope2Pair;
  refrigerantEvents: { id: string; date: string; gas: string; kg: number; result: CalcResult; entryId?: string }[];
}

export interface MonthPoint {
  month: number;
  scope1T: number;
  scope2LocationT: number;
  scope2MarketT: number;
}

export interface LimitModel extends AppetiteLimit {
  value: number;
  status: LimitStatus;
  usage: number;
}

export interface IncidentModel extends IctIncident {
  thisMonth: boolean;
}

export interface Model {
  factors: FactorSet;
  euPriceQAR: number;
  sites: SiteModel[];
  scope1: { generators: CalcResult; fleet: CalcResult; refrigerants: CalcResult; total: CalcResult };
  scope2LocationT: number;
  scope2MarketT: number;
  certificateCoverage: number;
  monthly: MonthPoint[];
  customers: CustomerModel[];
  portfolio: PortfolioResult;
  financedShares: Record<QualityFlag, number>;
  /** Share of the total footprint (own S1 + S2 location + financed) by quality flag */
  footprintShares: Record<QualityFlag, number>;
  totalAmount: number;
  transition: TransitionPortfolio;
  carbonPriceQAR: number;
  carbonThresholds: CarbonCostThresholds;
  kris: KriValue[];
  kriValues: Record<KriId, number>;
  limits: LimitModel[];
  breaches: LimitModel[];
  risks: Risk[];
  incidents: IncidentModel[];
  outageMinutes: number;
  pendingEntries: Entry[];
  ownOpsFlags: { scope1: QualityFlag; scope2: QualityFlag };
}

const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);

function approved(entries: Entry[]) {
  return entries
    .filter((e) => e.status === "approved")
    .sort((a, b) => (a.reviewedAt ?? "").localeCompare(b.reviewedAt ?? ""));
}

/** Scope 1+2 for a customer from an approved bill entry: electricity × grid factor + fuels. */
export function billEmissions(p: Extract<Entry["payload"], { kind: "customer-bill" }>, f: FactorSet): CalcResult {
  return sumResults([scope2LocationBased(p.kWh, f), fuelEmissions(p.dieselLitres, f.diesel), fuelEmissions(p.petrolLitres, f.petrol)]);
}

/** Applies meter connections and approved entries. Precedence: meters > latest approved entry > original. */
function resolveCustomers(base: Customer[], input: ModelInput, f: FactorSet): CustomerModel[] {
  const ok = approved(input.entries);
  const list: CustomerModel[] = base.map((c) => {
    if (input.upgraded.includes(c.id)) {
      return { ...c, dataSource: "kuroshio-metered", scope12T: c.meteredScope12T, status: "metered", isNew: false };
    }
    const latest = [...ok].reverse().find((e) => "customerId" in e.payload && e.payload.customerId === c.id);
    if (latest) {
      const p = latest.payload;
      if (p.kind === "reported-emissions") {
        const source: DataSource = p.verified ? "verified-report" : "reported";
        return { ...c, dataSource: source, scope12T: p.scope12T, status: "entry", entry: latest, isNew: false };
      }
      if (p.kind === "production-data") {
        const calc = sumResults([
          {
            kgCO2e: p.output * p.tPerUnit * 1000,
            tCO2e: p.output * p.tPerUnit,
            steps: [`${p.output.toLocaleString("en-US")} ${p.unit} × ${p.tPerUnit} tCO2e per unit = ${(p.output * p.tPerUnit).toLocaleString("en-US", { maximumFractionDigits: 1 })} tCO2e`],
            factorIds: [],
          },
        ]);
        return { ...c, dataSource: "physical-activity", scope12T: calc.tCO2e, status: "entry", entry: latest, entryCalc: calc, isNew: false };
      }
      if (p.kind === "customer-bill") {
        const calc = billEmissions(p, f);
        return { ...c, dataSource: "energy-bills", scope12T: calc.tCO2e, status: "entry", entry: latest, entryCalc: calc, isNew: false };
      }
    }
    return { ...c, status: "original", isNew: false };
  });

  // Customers added through the onboarding check, once approved
  for (const e of ok) {
    if (e.payload.kind !== "new-customer") continue;
    const p = e.payload;
    const s = SECTORS[p.sector as keyof typeof SECTORS] ?? SECTORS["Light manufacturing"];
    const totalCapital = p.revenue * s.capital;
    const equity = Math.round(totalCapital * 0.45);
    const debt = Math.round(Math.max(totalCapital - equity, p.amountOutstanding));
    const scope12T = Math.round((p.revenue / 1_000_000) * s.intensity);
    const id = `N${e.id.replace(/\D/g, "")}`;
    const source = dataSourceForScore(p.result.provisionalPcaf);
    list.push({
      id,
      name: p.name,
      sector: p.sector,
      amountOutstanding: p.amountOutstanding,
      equity,
      debt,
      revenue: p.revenue,
      ebitda: Math.round(p.revenue * s.margin),
      euExportShare: p.answers.euExports === "yes" ? 0.2 : 0,
      scope12T,
      dataSource: source,
      meteredScope12T: scope12T,
      originalSource: source,
      originalScope12T: scope12T,
      status: input.upgraded.includes(id) ? "metered" : "entry",
      entry: e,
      isNew: true,
    });
  }
  return list.map((c) =>
    c.isNew && input.upgraded.includes(c.id) ? { ...c, dataSource: "kuroshio-metered" as const, status: "metered" as const } : c,
  );
}

function computeCore(input: ModelInput) {
  const f = QATAR_FACTORS;
  const ok = approved(input.entries);

  // ----- Own operations -----
  const refrigerantEntries = ok.flatMap((e) => (e.payload.kind === "refrigerant-event" ? [{ e, p: e.payload }] : []));
  const fuelEntries = ok.flatMap((e) => (e.payload.kind === "fuel-log" ? [e.payload] : []));

  const sites: SiteModel[] = DATA.sites.map((site) => {
    const main = site.meters.find((m) => m.type === "main")!;
    const gf = gapFill(main.monthlyKWh);
    const annualKWh = sum(gf.values);
    const extraGen = sum(fuelEntries.filter((x) => x.use === "generator" && x.siteId === site.id && x.fuel === "diesel").map((x) => x.litres));
    const generatorLitres = sum(site.generatorDieselLitres) + extraGen;
    const events = [
      ...DATA.refrigerantEvents.filter((r) => r.siteId === site.id).map((r) => ({ id: r.id, date: r.date, gas: r.gas, kg: r.kg })),
      ...refrigerantEntries
        .filter((x) => x.p.siteId === site.id)
        .map((x) => ({ id: x.e.id, date: x.p.date, gas: x.p.gas, kg: x.p.kg, entryId: x.e.id })),
    ].map((r) => ({ ...r, result: refrigerantEmissions(r.kg, f.refrigerants[r.gas]) }));
    const scope1Generator = fuelEmissions(generatorLitres, f.diesel);
    const scope1Refrigerant = sumResults(events.map((r) => r.result));
    return {
      site,
      monthlyKWh: gf.values,
      filledMonths: gf.filled,
      completeness: gf.completeness,
      annualKWh,
      generatorLitres,
      scope1Generator,
      scope1Refrigerant,
      scope1Total: sumResults([scope1Generator, scope1Refrigerant]),
      scope2: scope2(annualKWh, site.certifiedKWh, f),
      refrigerantEvents: events,
    };
  });

  const fleetDiesel = sum(DATA.fleet.dieselLitres) + sum(fuelEntries.filter((x) => x.use === "fleet" && x.fuel === "diesel").map((x) => x.litres));
  const fleetPetrol = sum(DATA.fleet.petrolLitres) + sum(fuelEntries.filter((x) => x.use === "fleet" && x.fuel === "petrol").map((x) => x.litres));
  const generators = sumResults(sites.map((s) => s.scope1Generator));
  const fleet = sumResults([fuelEmissions(fleetDiesel, f.diesel), fuelEmissions(fleetPetrol, f.petrol)]);
  const refrigerants = sumResults(sites.map((s) => s.scope1Refrigerant));
  const scope1Total = sumResults([generators, fleet, refrigerants]);

  const scope2LocationT = sum(sites.map((s) => s.scope2.locationBased.tCO2e));
  const scope2MarketT = sum(sites.map((s) => s.scope2.marketBased.tCO2e));
  const totalKWh = sum(sites.map((s) => s.annualKWh));
  const certified = sum(sites.map((s) => Math.min(s.site.certifiedKWh, s.annualKWh)));

  const monthly: MonthPoint[] = Array.from({ length: 12 }, (_, m) => {
    const gen = sum(DATA.sites.map((s) => s.generatorDieselLitres[m])) +
      sum(fuelEntries.filter((x) => x.use === "generator" && x.month === m).map((x) => x.litres));
    const fd = DATA.fleet.dieselLitres[m] + sum(fuelEntries.filter((x) => x.use === "fleet" && x.fuel === "diesel" && x.month === m).map((x) => x.litres));
    const fp = DATA.fleet.petrolLitres[m] + sum(fuelEntries.filter((x) => x.use === "fleet" && x.fuel === "petrol" && x.month === m).map((x) => x.litres));
    const refr = sites.flatMap((s) => s.refrigerantEvents).filter((r) => Number(r.date.slice(5, 7)) - 1 === m).map((r) => r.result);
    const s1 = sumResults([fuelEmissions(gen, f.diesel), fuelEmissions(fd, f.diesel), fuelEmissions(fp, f.petrol), ...refr]);
    let loc = 0;
    let mkt = 0;
    for (const sm of sites) {
      const kWh = sm.monthlyKWh[m];
      loc += scope2LocationBased(kWh, f).tCO2e;
      mkt += scope2MarketBased(kWh, kWh * sm.scope2.certificateCoverage, f).tCO2e;
    }
    return { month: m, scope1T: s1.tCO2e, scope2LocationT: loc, scope2MarketT: mkt };
  });

  // ----- Financing book -----
  const customers = resolveCustomers(DATA.customers, input, f);
  const pf = portfolio(customers);
  const financedShares = qualityShares(pf.customers.map((r) => ({ tCO2e: r.financedT, flag: r.flag })));
  const totalAmount = sum(customers.map((c) => c.amountOutstanding));

  // Bank's own data: fleet and refrigerants come from statements and service logs (calculated)
  const footprintShares = qualityShares([
    { tCO2e: scope2LocationT, flag: sites.some((s) => s.filledMonths.length) ? "measured" : "measured" },
    { tCO2e: generators.tCO2e, flag: "measured" },
    { tCO2e: fleet.tCO2e, flag: "calculated" },
    { tCO2e: refrigerants.tCO2e, flag: "calculated" },
    ...pf.customers.map((r) => ({ tCO2e: r.financedT, flag: r.flag })),
  ]);

  // ----- Transition risk -----
  const eu = euPriceQAR();
  const transition = transitionPortfolio(
    customers.map((c) => transitionRisk(c, input.carbonPriceQAR, eu, input.carbonThresholds)),
  );

  // ----- ICT -----
  const currentMonth = `${REPORTING_YEAR}-${String(CURRENT_MONTH_INDEX + 1).padStart(2, "0")}`;
  const incidents: IncidentModel[] = [...SEED_INCIDENTS, ...input.extraIncidents]
    .map((i) => ({ ...i, thisMonth: i.at.startsWith(currentMonth) }))
    .sort((a, b) => b.at.localeCompare(a.at));
  const outageMinutes = sum(incidents.filter((i) => i.thisMonth && i.outage).map((i) => i.minutes));

  // ----- KRIs -----
  const highCarbonT = sum(pf.customers.filter((r) => HIGH_CARBON_SECTORS.includes(r.sector)).map((r) => r.financedT));
  const pendingEntries = input.entries.filter((e) => e.status === "pending");
  const kriValues: Record<KriId, number> = {
    "measured-share": financedShares.measured,
    "pcaf-score": pf.weightedScore ?? 0,
    "high-carbon-share": pf.totalFinancedT > 0 ? highCarbonT / pf.totalFinancedT : 0,
    "red-amount": transition.amountByRating.red,
    "intensity-breaches": customers.filter((c) => emissionsIntensity(c.scope12T, c.revenue) > INTENSITY_LIMIT_T_PER_QAR_M).length,
    "cbam-exposure": transition.cbamTotalQAR,
    "dc-outage": outageMinutes,
    "pending-entries": pendingEntries.length,
  };

  return {
    f, eu, sites, generators, fleet, refrigerants, scope1Total, scope2LocationT, scope2MarketT, totalKWh, certified, monthly,
    customers, pf, financedShares, footprintShares, totalAmount, transition, incidents, outageMinutes, kriValues, pendingEntries,
  };
}

let historyCache: Record<KriId, number[]> | null = null;
function history(): Record<KriId, number[]> {
  if (!historyCache) historyCache = kriHistory(computeCore({ ...DEFAULT_INPUT, entries: SEED_ENTRIES }).kriValues);
  return historyCache;
}

export function computeModel(input: ModelInput = DEFAULT_INPUT): Model {
  const c = computeCore(input);

  const metric: Record<LimitMetric, number> = {
    "financed-intensity": c.totalAmount > 0 ? c.pf.totalFinancedT / (c.totalAmount / 1_000_000) : 0,
    "red-share": c.totalAmount > 0 ? c.transition.amountByRating.red / c.totalAmount : 0,
    "pcaf-score": c.kriValues["pcaf-score"],
    "measured-share": c.kriValues["measured-share"],
    "cbam-exposure": c.kriValues["cbam-exposure"],
  };
  const limits: LimitModel[] = SEED_LIMITS.map((l) => {
    const limit = input.limitOverrides[l.id] ?? l.limit;
    const value = metric[l.metric];
    return { ...l, limit, value, status: limitStatus(value, limit, l.kind), usage: limitUsage(value, limit, l.kind) };
  });

  const live = {
    measuredShare: c.financedShares.measured,
    cbamExposureQAR: c.transition.cbamTotalQAR,
    outageMinutes: c.outageMinutes,
    redShare: metric["red-share"],
  };
  const risks = [...SEED_RISKS.map((r) => input.riskEdits[r.id] ?? r), ...input.addedRisks].map((r) => applyLiveLink(r, live));

  return {
    factors: c.f,
    euPriceQAR: c.eu,
    sites: c.sites,
    scope1: { generators: c.generators, fleet: c.fleet, refrigerants: c.refrigerants, total: c.scope1Total },
    scope2LocationT: c.scope2LocationT,
    scope2MarketT: c.scope2MarketT,
    certificateCoverage: c.totalKWh > 0 ? c.certified / c.totalKWh : 0,
    monthly: c.monthly,
    customers: c.customers,
    portfolio: c.pf,
    financedShares: c.financedShares,
    footprintShares: c.footprintShares,
    totalAmount: c.totalAmount,
    transition: c.transition,
    carbonPriceQAR: input.carbonPriceQAR,
    carbonThresholds: input.carbonThresholds,
    kris: evaluateKris(c.kriValues, history(), input.kriThresholds),
    kriValues: c.kriValues,
    limits,
    breaches: limits.filter((l) => l.status !== "within"),
    risks,
    incidents: c.incidents,
    outageMinutes: c.outageMinutes,
    pendingEntries: c.pendingEntries,
    ownOpsFlags: { scope1: "measured", scope2: c.sites.some((s) => s.filledMonths.length) ? "measured" : "measured" },
  };
}
