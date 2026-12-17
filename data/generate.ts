/**
 * Deterministic mock-data generator. Same seed → same numbers on every load,
 * so the server render and the browser always agree. All names are fictional.
 */
import type { DataSource } from "@/lib/calc/quality";
import { SECTORS, type Sector } from "./sectors";
import type { Customer, Dataset, Meter, RefrigerantEvent, Site } from "./types";

/** Small seeded PRNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (r: () => number, min: number, max: number) => min + r() * (max - min);
const roundTo = (v: number, step: number) => Math.round(v / step) * step;

/** Relative cooling load by month in Qatar: strong peak June to September. */
export const COOLING_SEASON = [0.62, 0.66, 0.8, 0.98, 1.18, 1.36, 1.46, 1.48, 1.3, 1.04, 0.8, 0.66];

interface SitePlan {
  id: string;
  name: string;
  type: Site["type"];
  city: string;
  areaM2: number;
  annualKWh: number;
  hvacShare: number;
  itShare: number;
  monthlyDieselLitres: number;
  certifiedShare: number;
  gaps: number[];
}

function makeSite(p: SitePlan, r: () => number): Site {
  const seasonSum = COOLING_SEASON.reduce((a, b) => a + b, 0);
  const main: (number | null)[] = [];
  const hvac: (number | null)[] = [];
  const it: (number | null)[] = [];
  const light: (number | null)[] = [];
  COOLING_SEASON.forEach((s, m) => {
    const h = roundTo(((p.annualKWh * p.hvacShare * s) / seasonSum) * between(r, 0.96, 1.04), 10);
    const i = roundTo(((p.annualKWh * p.itShare) / 12) * between(r, 0.98, 1.02), 10);
    const l = roundTo(((p.annualKWh * (1 - p.hvacShare - p.itShare)) / 12) * between(r, 0.95, 1.05), 10);
    const missing = p.gaps.includes(m);
    hvac.push(missing ? null : h);
    it.push(missing ? null : i);
    light.push(missing ? null : l);
    main.push(missing ? null : h + i + l);
  });
  const meters: Meter[] = [
    { id: `${p.id}-M01`, siteId: p.id, type: "main", label: "Main incomer", monthlyKWh: main },
    { id: `${p.id}-M02`, siteId: p.id, type: "hvac", label: "HVAC / chillers", monthlyKWh: hvac },
    { id: `${p.id}-M03`, siteId: p.id, type: "ups-it", label: "UPS / IT load", monthlyKWh: it },
    { id: `${p.id}-M04`, siteId: p.id, type: "lighting", label: "Lighting and small power", monthlyKWh: light },
  ];
  // Branch generators draw from their own stream so they don't shift the rest of the seeded data.
  const dr = p.type === "branch" ? rng([...p.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7)) : r;
  const diesel = COOLING_SEASON.map(() => (p.monthlyDieselLitres > 0 ? roundTo(p.monthlyDieselLitres * between(dr, 0.6, 1.5), 5) : 0));
  meters.push({
    id: `${p.id}-G01`,
    siteId: p.id,
    type: "generator",
    label: "Standby generator",
    // about 3.3 kWh generated per litre of diesel
    monthlyKWh: diesel.map((l) => roundTo(l * 3.3, 5)),
  });
  const annualMain = main.reduce<number>((s, v) => s + (v ?? 0), 0);
  return {
    id: p.id,
    name: p.name,
    type: p.type,
    city: p.city,
    areaM2: p.areaM2,
    meters,
    generatorDieselLitres: diesel,
    certifiedKWh: roundTo(annualMain * p.certifiedShare, 1000),
  };
}

const BRANCHES: [string, string][] = [
  ["Doha", "Msheireb"],
  ["Doha", "Al Sadd"],
  ["Doha", "Old Airport"],
  ["Lusail", "Marina District"],
  ["Lusail", "Fox Hills"],
  ["Al Wakrah", "Al Wakrah Souq"],
  ["Al Rayyan", "Education City"],
  ["Al Rayyan", "Muaither"],
  ["Al Khor", "Al Khor Corniche"],
  ["Umm Salal", "Umm Salal Mohammed"],
];

function makeSites(r: () => number): Site[] {
  const plans: SitePlan[] = [
    {
      id: "HQ", name: "Head Office", type: "hq", city: "West Bay, Doha", areaM2: 24_000,
      annualKWh: 8_200_000, hvacShare: 0.6, itShare: 0.1, monthlyDieselLitres: 280, certifiedShare: 0.4, gaps: [],
    },
    {
      id: "DC1", name: "Primary Data Centre", type: "datacentre", city: "Lusail", areaM2: 1_900,
      annualKWh: 4_300_000, hvacShare: 0.34, itShare: 0.58, monthlyDieselLitres: 450, certifiedShare: 0, gaps: [],
    },
  ];
  BRANCHES.forEach(([city, area], i) => {
    const m2 = roundTo(between(r, 450, 950), 10);
    plans.push({
      id: `BR${String(i + 1).padStart(2, "0")}`,
      name: `${area} Branch`,
      type: "branch",
      city,
      areaM2: m2,
      annualKWh: roundTo(m2 * between(r, 360, 460), 100),
      hvacShare: 0.62,
      itShare: 0.08,
      // small standby generators, run for monthly tests
      monthlyDieselLitres: 22,
      certifiedShare: 0,
      // Two branches each miss one monthly reading, to show gap handling
      gaps: i === 2 ? [7] : i === 8 ? [3] : [],
    });
  });
  return plans.map((p) => makeSite(p, r));
}

const REFRIGERANT_EVENTS: RefrigerantEvent[] = [
  { id: "RF-001", siteId: "HQ", date: "2026-05-12", gas: "R-410A", kg: 7.5 },
  { id: "RF-002", siteId: "DC1", date: "2026-07-21", gas: "R-134a", kg: 10 },
  { id: "RF-003", siteId: "BR04", date: "2026-08-05", gas: "R-410A", kg: 3 },
  { id: "RF-004", siteId: "BR09", date: "2026-09-16", gas: "R-32", kg: 2.2 },
];

// [id, name, sector, revenue QAR m, starting data source]
const CUSTOMERS: [string, Sector, number, DataSource, number?][] = [
  ["Silverdune Aluminium", "Aluminium", 6800, "revenue-intensity", 0.6],
  ["Sandgrove Fertilisers", "Fertilisers", 4200, "revenue-intensity"],
  ["Ironpalm Steel", "Steel", 3100, "asset-average"],
  ["Greystone Cement", "Cement", 950, "revenue-intensity"],
  ["Coralstone Cement", "Cement", 620, "asset-average"],
  ["Northwind Petrochemicals", "Petrochemicals", 3800, "physical-activity"],
  ["Bluewave Polymers", "Petrochemicals", 1500, "revenue-intensity"],
  ["Clearwater Power and Water", "Utilities", 2600, "reported"],
  ["Coolbay District Cooling", "Utilities", 480, "revenue-intensity"],
  ["Skyline Contracting", "Construction", 1900, "asset-average"],
  ["Saltmarsh Builders", "Construction", 720, "revenue-intensity"],
  ["Pearlgate Properties", "Real estate", 1100, "revenue-intensity"],
  ["Harbour Lane Estates", "Real estate", 540, "asset-average"],
  ["Mirage Hospitality Group", "Hospitality", 860, "revenue-intensity"],
  ["Falconcrest Hotels", "Hospitality", 310, "asset-average"],
  ["Dune Route Logistics", "Logistics", 640, "revenue-intensity"],
  ["Swiftsand Freight", "Logistics", 280, "asset-average"],
  ["Dhow Star Shipping", "Shipping", 1250, "revenue-intensity"],
  ["Bluefin Marine Services", "Shipping", 430, "asset-average"],
  ["Lantern Souq Retail", "Retail", 1400, "reported"],
  ["Palm Grove Hypermarkets", "Retail", 900, "revenue-intensity"],
  ["Oryx Valley Dairy", "Food and beverage", 1050, "physical-activity"],
  ["Clearspring Bottling", "Food and beverage", 380, "revenue-intensity"],
  ["Golden Crust Bakeries", "Food and beverage", 160, "asset-average"],
  ["Sunbird Medical Centres", "Healthcare", 520, "revenue-intensity"],
  ["Crescent Care Hospital", "Healthcare", 690, "verified-report"],
  ["Desertline Plastics", "Light manufacturing", 260, "revenue-intensity"],
  ["Bayside Packaging", "Light manufacturing", 190, "asset-average"],
  ["Steelreach Pipe Mills", "Steel", 820, "revenue-intensity"],
  ["Brightsand Glassworks", "Light manufacturing", 340, "asset-average"],
];

function makeCustomers(r: () => number): Customer[] {
  return CUSTOMERS.map(([name, sector, revM, source, scale = 1], i) => {
    const s = SECTORS[sector];
    const revenue = roundTo(revM * 1_000_000 * between(r, 0.94, 1.06), 100_000);
    const ebitda = roundTo(revenue * s.margin * between(r, 0.85, 1.15), 100_000);
    const capital = revenue * s.capital * between(r, 0.85, 1.15);
    const equity = roundTo(capital * between(r, 0.38, 0.6), 1_000_000);
    const debt = roundTo(capital - equity, 1_000_000);
    const amountOutstanding = roundTo(debt * between(r, 0.12, 0.4) * scale, 1_000_000);
    // "True" emissions, as meters would measure them
    const metered = Math.round(revM * s.intensity * between(r, 0.85, 1.15));
    // Estimates miss by more the weaker the method
    const err = source === "asset-average" ? 0.3 : source === "revenue-intensity" ? 0.2 : 0.08;
    const estimate = Math.round(metered * between(r, 1 - err, 1 + err));
    const scope12T = source === "reported" || source === "verified-report" ? Math.round(metered * between(r, 0.97, 1.03)) : estimate;
    const euExportShare = Math.round(between(r, s.eu[0], s.eu[1]) * 100) / 100;
    return {
      id: `C${String(i + 1).padStart(3, "0")}`,
      name,
      sector,
      amountOutstanding,
      equity,
      debt,
      revenue,
      ebitda,
      euExportShare,
      scope12T,
      dataSource: source,
      meteredScope12T: metered,
      originalSource: source,
      originalScope12T: scope12T,
    };
  });
}

function fleetFuel(r: () => number) {
  return {
    dieselLitres: Array.from({ length: 12 }, () => roundTo(2_100 * between(r, 0.85, 1.15), 10)),
    petrolLitres: Array.from({ length: 12 }, () => roundTo(3_800 * between(r, 0.85, 1.15), 10)),
  };
}

export function generateDataset(seed = 974): Dataset {
  const r = rng(seed);
  const sites = makeSites(r);
  const fleet = fleetFuel(r);
  const customers = makeCustomers(r);
  return { sites, refrigerantEvents: REFRIGERANT_EVENTS, fleet, customers };
}
