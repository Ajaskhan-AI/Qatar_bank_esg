"use client";

import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { computeModel } from "./model";
import { useDemoStore } from "./store";

/** The live model, recomputed whenever the state that feeds calculations changes. */
export function useModel() {
  const input = useDemoStore(
    useShallow((s) => ({
      upgraded: s.upgraded,
      entries: s.entries,
      carbonPriceQAR: s.carbonPriceQAR,
      carbonThresholds: s.carbonThresholds,
      kriThresholds: s.kriThresholds,
      limitOverrides: s.limitOverrides,
      riskEdits: s.riskEdits,
      addedRisks: s.addedRisks,
      extraIncidents: s.extraIncidents,
    })),
  );
  return useMemo(() => computeModel(input), [input]);
}
