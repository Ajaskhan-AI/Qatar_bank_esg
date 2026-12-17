import type { EmissionFactor, FactorSet, RefrigerantType } from "../factors/types";
import { activityEmissions, sumResults, type CalcResult } from "./core";

/** Fuel burned on site or in company vehicles: litres × fuel factor. */
export function fuelEmissions(litres: number, factor: EmissionFactor): CalcResult {
  return activityEmissions(litres, "litres", factor);
}

/** Refrigerant leaks: kg leaked × GWP. */
export function refrigerantEmissions(kgLeaked: number, gwp: EmissionFactor): CalcResult {
  return activityEmissions(kgLeaked, "kg", gwp);
}

export interface Scope1Inputs {
  generatorDieselLitres: number;
  fleetDieselLitres: number;
  fleetPetrolLitres: number;
  refrigerantLeaks: { gas: RefrigerantType; kg: number }[];
}

export interface Scope1Breakdown {
  generators: CalcResult;
  fleet: CalcResult;
  refrigerants: CalcResult;
  total: CalcResult;
}

export function scope1(inputs: Scope1Inputs, factors: FactorSet): Scope1Breakdown {
  const generators = fuelEmissions(inputs.generatorDieselLitres, factors.diesel);
  const fleet = sumResults([
    fuelEmissions(inputs.fleetDieselLitres, factors.diesel),
    fuelEmissions(inputs.fleetPetrolLitres, factors.petrol),
  ]);
  const refrigerants = sumResults(
    inputs.refrigerantLeaks.map((l) => refrigerantEmissions(l.kg, factors.refrigerants[l.gas])),
  );
  return {
    generators,
    fleet,
    refrigerants,
    total: sumResults([generators, fleet, refrigerants]),
  };
}
