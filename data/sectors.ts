/**
 * Illustrative sector profiles, QAR basis.
 * intensity: tCO2e (Scope 1+2) per QAR million revenue.
 * capital: (equity + debt) ÷ revenue. margin: EBITDA ÷ revenue.
 * physical: production unit and tCO2e per unit, used for production-data entries (PCAF score 3).
 */
export const SECTORS = {
  Aluminium: { intensity: 1000, capital: 1.6, margin: 0.24, eu: [0.25, 0.45], physical: { unit: "t aluminium", t: 8.5 } },
  Fertilisers: { intensity: 620, capital: 1.4, margin: 0.34, eu: [0.15, 0.3], physical: { unit: "t urea", t: 0.75 } },
  Steel: { intensity: 520, capital: 1.3, margin: 0.18, eu: [0.1, 0.35], physical: { unit: "t steel", t: 1.1 } },
  Cement: { intensity: 1900, capital: 1.7, margin: 0.26, eu: [0.0, 0.08], physical: { unit: "t cement", t: 0.72 } },
  Petrochemicals: { intensity: 430, capital: 1.5, margin: 0.3, eu: [0, 0], physical: { unit: "t product", t: 1.0 } },
  Utilities: { intensity: 1350, capital: 3.2, margin: 0.4, eu: [0, 0], physical: { unit: "MWh supplied", t: 0.45 } },
  Construction: { intensity: 38, capital: 0.8, margin: 0.08, eu: [0, 0], physical: { unit: "m² built", t: 0.05 } },
  "Real estate": { intensity: 24, capital: 6, margin: 0.5, eu: [0, 0], physical: { unit: "m² managed", t: 0.09 } },
  Hospitality: { intensity: 52, capital: 3, margin: 0.26, eu: [0, 0], physical: { unit: "room-nights", t: 0.045 } },
  Logistics: { intensity: 120, capital: 1.1, margin: 0.12, eu: [0, 0], physical: { unit: "tonne-km (thousand)", t: 0.11 } },
  Shipping: { intensity: 300, capital: 2.2, margin: 0.28, eu: [0, 0], physical: { unit: "tonne-nm (thousand)", t: 0.012 } },
  Retail: { intensity: 12, capital: 0.6, margin: 0.08, eu: [0, 0], physical: { unit: "m² of stores", t: 0.16 } },
  "Food and beverage": { intensity: 50, capital: 0.9, margin: 0.12, eu: [0, 0], physical: { unit: "t produced", t: 0.35 } },
  Healthcare: { intensity: 25, capital: 1.3, margin: 0.18, eu: [0, 0], physical: { unit: "bed-days", t: 0.06 } },
  "Light manufacturing": { intensity: 80, capital: 1.1, margin: 0.14, eu: [0, 0], physical: { unit: "t produced", t: 0.6 } },
} as const;

export type Sector = keyof typeof SECTORS;
export const SECTOR_NAMES = Object.keys(SECTORS) as Sector[];
