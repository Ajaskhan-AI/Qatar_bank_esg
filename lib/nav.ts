export type NavGroup = "Measure" | "Manage risk" | "Report and connect";

export interface NavItem {
  href: string;
  label: string;
  group: NavGroup;
  icon: string;
  /** One line used on the "Next" link at the end of the previous page */
  teaser: string;
}

// Demo order (CLAUDE.md §8).
export const NAV: NavItem[] = [
  { href: "/overview", label: "Overview", group: "Measure", icon: "gauge", teaser: "The whole footprint, how much is measured, and what is at risk." },
  { href: "/operations", label: "Own operations", group: "Measure", icon: "building", teaser: "Every site's meters, month by month, with summer cooling peaks." },
  { href: "/financing", label: "Financing book", group: "Measure", icon: "landmark", teaser: "Connect meters at customers and watch data quality improve live." },
  { href: "/customer-portal", label: "Customer portal", group: "Measure", icon: "store", teaser: "How a smaller customer sends its energy data." },
  { href: "/data-entry", label: "Data entry", group: "Measure", icon: "clipboard", teaser: "Manual entries, maker-checker approval and the audit log." },
  { href: "/risk/register", label: "Risk register", group: "Manage risk", icon: "shield", teaser: "Climate risks, scored and linked to live data." },
  { href: "/risk/kris", label: "KRIs", group: "Manage risk", icon: "activity", teaser: "Key risk indicators computed from the data, with thresholds." },
  { href: "/risk/appetite", label: "Risk appetite", group: "Manage risk", icon: "target", teaser: "Board limits and how close the bank is to each." },
  { href: "/risk/transition", label: "Transition and CBAM", group: "Manage risk", icon: "factory", teaser: "Carbon cost against each customer's EBITDA, and EU CBAM exposure." },
  { href: "/risk/scenarios", label: "Scenarios", group: "Manage risk", icon: "trending", teaser: "Three carbon-price pathways to 2050." },
  { href: "/onboarding", label: "Onboarding check", group: "Manage risk", icon: "userCheck", teaser: "A climate data check for new corporate customers." },
  { href: "/reports", label: "Reports", group: "Report and connect", icon: "file", teaser: "An IFRS S2-style view built from the same data." },
  { href: "/api", label: "API", group: "Report and connect", icon: "code", teaser: "How figures reach reporting, risk and GRC systems." },
  { href: "/ict", label: "ICT resilience", group: "Report and connect", icon: "server", teaser: "Data-centre power and temperature monitoring." },
  { href: "/security", label: "Security and hosting", group: "Report and connect", icon: "lock", teaser: "Where the platform runs and how data is protected." },
];

export const GROUPS: NavGroup[] = ["Measure", "Manage risk", "Report and connect"];

export function nextOf(href: string): NavItem | null {
  const i = NAV.findIndex((n) => n.href === href);
  return i >= 0 && i < NAV.length - 1 ? NAV[i + 1] : null;
}
