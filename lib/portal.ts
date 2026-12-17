import type { Customer } from "@/data";
import { QATAR_FACTORS } from "./factors";

/** Illustrative commercial electricity tariff used to simulate the bill amount, QAR per kWh. */
export const ILLUSTRATIVE_TARIFF_QAR = 0.18;

/** Customers offered in the portal demo: smaller companies outside heavy industry. */
export function portalCustomers(customers: Customer[]): Customer[] {
  const heavy = ["Aluminium", "Fertilisers", "Steel", "Cement", "Petrochemicals", "Utilities", "Shipping"];
  return customers.filter((c) => !heavy.includes(c.sector) && c.amountOutstanding < 200_000_000);
}

export interface ExtractedBill {
  period: string;
  kWh: number;
  accountMasked: string;
  amountQAR: number;
  suggestedDieselLitres: number;
  suggestedPetrolLitres: number;
}

/**
 * Simulated bill reading: no OCR, the "extracted" values are derived deterministically
 * from the customer's fictional energy profile.
 */
export function simulateBillReading(c: Customer): ExtractedBill {
  const kWh = Math.round(((c.meteredScope12T * 0.85) / QATAR_FACTORS.gridElectricity.value) * 1000 / 1000) * 1000;
  const digits = String(1000 + ((Number(c.id.replace(/\D/g, "")) * 7919) % 9000));
  return {
    period: "Dec 2025 – Nov 2026 (12-month statement)",
    kWh,
    accountMasked: `•••• •••• ${digits}`,
    amountQAR: Math.round(kWh * ILLUSTRATIVE_TARIFF_QAR),
    suggestedDieselLitres: Math.round(((c.meteredScope12T * 0.1) / QATAR_FACTORS.diesel.value) * 1000 / 100) * 100,
    suggestedPetrolLitres: Math.round(((c.meteredScope12T * 0.05) / QATAR_FACTORS.petrol.value) * 1000 / 100) * 100,
  };
}
