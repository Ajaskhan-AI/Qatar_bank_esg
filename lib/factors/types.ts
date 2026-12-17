export interface EmissionFactor {
  id: string;
  name: string;
  /** kgCO2e per unit, or GWP (kgCO2e per kg) for refrigerants */
  value: number;
  unit: string;
  sourceLabel: string;
  version: string;
  illustrative: true;
  /** Earlier version of this factor, for the evidence version history */
  previous?: { version: string; value: number };
}

export type RefrigerantType = "R-410A" | "R-32" | "R-134a";

export interface FactorSet {
  gridElectricity: EmissionFactor;
  /** Residual-mix factor used for market-based Scope 2 on uncovered kWh */
  residualMix: EmissionFactor;
  diesel: EmissionFactor;
  petrol: EmissionFactor;
  refrigerants: Record<RefrigerantType, EmissionFactor>;
  /** Certificate scheme used for market-based Scope 2 */
  certificateScheme: string;
}

export interface CarbonPriceSettings {
  /** EU carbon price used for CBAM views, EUR per tCO2e */
  euPriceEUR: number;
  /** Illustrative conversion rate, QAR per EUR */
  qarPerEur: number;
  version: string;
  illustrative: true;
}

export const ILLUSTRATIVE_NOTE = "Illustrative, for demo only";
