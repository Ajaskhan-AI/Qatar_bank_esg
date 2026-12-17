import type { CarbonPriceSettings, EmissionFactor, FactorSet, RefrigerantType } from "./types";

// Qatar factor library. Every value here is illustrative and for demo use only.

const gwp = (id: string, name: string, value: number): EmissionFactor => ({
  id,
  name: `${name} (GWP)`,
  value,
  unit: "kgCO2e/kg",
  sourceLabel: "Global warming potential, 100-year (illustrative)",
  version: "2026",
  illustrative: true,
});

const REFRIGERANTS: Record<RefrigerantType, EmissionFactor> = {
  "R-410A": gwp("gwp-r410a-2026", "R-410A", 2088),
  "R-32": gwp("gwp-r32-2026", "R-32", 675),
  "R-134a": gwp("gwp-r134a-2026", "R-134a", 1430),
};

export const QATAR_FACTORS: FactorSet = {
  gridElectricity: {
    id: "grid-qa-2026",
    name: "Qatar grid electricity (location-based)",
    value: 0.45,
    unit: "kgCO2e/kWh",
    sourceLabel: "Qatar grid average (illustrative)",
    version: "2026",
    illustrative: true,
    previous: { version: "2025", value: 0.47 },
  },
  residualMix: {
    id: "residual-qa-2026",
    name: "Qatar residual mix (market-based)",
    value: 0.46,
    unit: "kgCO2e/kWh",
    sourceLabel: "Qatar residual mix (illustrative)",
    version: "2026",
    illustrative: true,
  },
  diesel: {
    id: "fuel-diesel-2026",
    name: "Diesel (combustion)",
    value: 2.68,
    unit: "kgCO2e/litre",
    sourceLabel: "Generic fuel factor (illustrative)",
    version: "2026",
    illustrative: true,
  },
  petrol: {
    id: "fuel-petrol-2026",
    name: "Petrol (combustion)",
    value: 2.31,
    unit: "kgCO2e/litre",
    sourceLabel: "Generic fuel factor (illustrative)",
    version: "2026",
    illustrative: true,
  },
  refrigerants: REFRIGERANTS,
  certificateScheme: "renewable energy certificates",
};

export const CARBON_PRICE: CarbonPriceSettings = {
  euPriceEUR: 75,
  qarPerEur: 4.0,
  version: "2026",
  illustrative: true,
};

/** EU carbon price in QAR per tCO2e, at the illustrative rate. */
export function euPriceQAR(settings: CarbonPriceSettings = CARBON_PRICE): number {
  return settings.euPriceEUR * settings.qarPerEur;
}

/** Default carbon price for the transition view, QAR per tCO2e. Illustrative shadow price, adjustable in the UI. */
export const DEFAULT_CARBON_PRICE_QAR = 50;
