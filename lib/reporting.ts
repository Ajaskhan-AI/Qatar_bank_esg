/** Reporting milestones for the timeline (simplified, illustrative). */
export const MILESTONES = [
  {
    id: "fy2026",
    title: "FY2026 IFRS S1/S2-style report",
    scope: "Scope 1 and 2, governance, strategy, risk management",
    // Assumes a 31 March publication after a calendar financial year
    due: new Date(2027, 2, 31),
    dueLabel: "Q1 2027",
  },
  {
    id: "fy2028",
    title: "FY2028 report including Scope 3",
    scope: "Financed emissions (Scope 3 Category 15) after transition relief for FY2026 and FY2027",
    due: new Date(2029, 2, 31),
    dueLabel: "Q1 2029",
  },
];
