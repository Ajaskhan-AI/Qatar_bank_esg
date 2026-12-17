import type { CustomerInput } from "@/lib/calc/pcaf";
import type { RefrigerantType } from "@/lib/factors/types";

export type SiteType = "hq" | "branch" | "datacentre";
export type MeterType = "main" | "hvac" | "ups-it" | "lighting" | "generator";

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
export const REPORTING_YEAR = 2026;
/** The month the demo treats as "this month" for monthly KRIs (December 2026). */
export const CURRENT_MONTH_INDEX = 11;

export interface Meter {
  id: string;
  siteId: string;
  type: MeterType;
  label: string;
  /** Monthly kWh, Jan–Dec. null = reading missing (gap). */
  monthlyKWh: (number | null)[];
}

export interface Site {
  id: string;
  name: string;
  type: SiteType;
  city: string;
  areaM2: number;
  meters: Meter[];
  /** Generator diesel per month, litres (from tank-level sensor) */
  generatorDieselLitres: number[];
  /** kWh covered by renewable certificates for the year */
  certifiedKWh: number;
}

export interface RefrigerantEvent {
  id: string;
  siteId: string;
  date: string;
  gas: RefrigerantType;
  kg: number;
}

export interface FleetFuel {
  dieselLitres: number[];
  petrolLitres: number[];
}

export interface Customer extends CustomerInput {
  revenue: number;
  ebitda: number;
  /** Share of output exported to the EU, 0–1 (relevant for CBAM sectors) */
  euExportShare: number;
  /** What Kuroshio meters measure once "connected" (tCO2e) */
  meteredScope12T: number;
  /** Starting PCAF data source */
  originalSource: CustomerInput["dataSource"];
  originalScope12T: number;
}

export interface Dataset {
  sites: Site[];
  refrigerantEvents: RefrigerantEvent[];
  fleet: FleetFuel;
  customers: Customer[];
}
