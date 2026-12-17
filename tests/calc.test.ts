import { describe, expect, it } from "vitest";
import {
  activityEmissions,
  applyLiveLink,
  attributionFactor,
  canApprove,
  carbonCost,
  carbonCostRating,
  carbonCostShare,
  cbamExposure,
  emissionsIntensity,
  financedEmissions,
  gapFill,
  kriDefinition,
  kriStatus,
  likelihoodFromMeasuredShare,
  limitStatus,
  onboardingCheck,
  pcafScoreFor,
  portfolio,
  ragStatus,
  riskBand,
  riskScore,
  runScenario,
  scenarioById,
  scope1,
  scope2,
  transitionPortfolio,
  transitionRisk,
  validThresholds,
  weightedPcafScore,
  type CustomerInput,
  type Risk,
} from "@/lib/calc";
import { QATAR_FACTORS as F, euPriceQAR } from "@/lib/factors";

const customer = (over: Partial<CustomerInput> = {}): CustomerInput => ({
  id: "X",
  name: "Test Co",
  sector: "Steel",
  amountOutstanding: 10_000_000,
  equity: 20_000_000,
  debt: 30_000_000,
  scope12T: 5_000,
  dataSource: "revenue-intensity",
  ...over,
});

describe("core and scopes", () => {
  it("emissions = activity × factor, reported in tonnes", () => {
    const r = activityEmissions(1000, "kWh", F.gridElectricity);
    expect(r.kgCO2e).toBeCloseTo(450);
    expect(r.tCO2e).toBeCloseTo(0.45);
    expect(r.steps.length).toBe(2);
  });

  it("Scope 1 adds diesel, fleet and refrigerant leaks", () => {
    const s = scope1(
      { generatorDieselLitres: 1000, fleetDieselLitres: 0, fleetPetrolLitres: 1000, refrigerantLeaks: [{ gas: "R-410A", kg: 1 }] },
      F,
    );
    expect(s.generators.tCO2e).toBeCloseTo(2.68);
    expect(s.fleet.tCO2e).toBeCloseTo(2.31);
    expect(s.refrigerants.tCO2e).toBeCloseTo(2.088);
    expect(s.total.tCO2e).toBeCloseTo(7.078);
  });

  it("Scope 2 market-based counts certificate kWh as zero", () => {
    const s = scope2(100_000, 40_000, F);
    expect(s.locationBased.tCO2e).toBeCloseTo(45);
    expect(s.marketBased.tCO2e).toBeCloseTo(60_000 * 0.46 / 1000);
    expect(s.certificateCoverage).toBeCloseTo(0.4);
  });

  it("gap-fills a missing month from its neighbours", () => {
    const g = gapFill([10, null, 30]);
    expect(g.values).toEqual([10, 20, 30]);
    expect(g.filled).toEqual([1]);
  });
});

describe("PCAF", () => {
  it("QAR 10M on QAR 50M equity+debt with 5,000 tCO2e gives 1,000 tCO2e financed", () => {
    expect(attributionFactor(10_000_000, 20_000_000, 30_000_000)).toBeCloseTo(0.2);
    expect(financedEmissions(customer()).financedT).toBeCloseTo(1000);
  });

  it("caps attribution at 100%", () => {
    expect(attributionFactor(80, 20, 30)).toBe(1);
  });

  it("scores data sources 1 to 5", () => {
    expect(pcafScoreFor("verified-report")).toBe(1);
    expect(pcafScoreFor("kuroshio-metered")).toBe(2);
    expect(pcafScoreFor("physical-activity")).toBe(3);
    expect(pcafScoreFor("revenue-intensity")).toBe(4);
    expect(pcafScoreFor("asset-average")).toBe(5);
  });

  it("upgrading a customer from score 4 to 2 lowers the portfolio score", () => {
    const book = [customer({ id: "A" }), customer({ id: "B", dataSource: "asset-average" })];
    const before = portfolio(book).weightedScore!;
    const after = portfolio([{ ...book[0], dataSource: "kuroshio-metered" }, book[1]]).weightedScore!;
    expect(before).toBeCloseTo(4.5);
    expect(after).toBeLessThan(before);
    expect(after).toBeCloseTo(3.5);
  });

  it("portfolio score is weighted by financed emissions", () => {
    expect(weightedPcafScore([{ financedT: 300, score: 2 }, { financedT: 100, score: 4 }])).toBeCloseTo(2.5);
    expect(weightedPcafScore([])).toBeNull();
  });
});

describe("transition risk", () => {
  it("carbon cost and share of EBITDA", () => {
    expect(carbonCost(1000, 50)).toBe(50_000);
    expect(carbonCostShare(50_000, 1_000_000)).toBeCloseTo(0.05);
  });

  it("rates green below 5%, amber 5 to 10%, red above 10%", () => {
    expect(carbonCostRating(0.049)).toBe("green");
    expect(carbonCostRating(0.05)).toBe("amber");
    expect(carbonCostRating(0.1)).toBe("amber");
    expect(carbonCostRating(0.1001)).toBe("red");
    expect(carbonCostRating(0.07, { amber: 0.08, red: 0.2 })).toBe("green");
  });

  it("CBAM exposure applies only to CBAM sectors", () => {
    expect(cbamExposure("Aluminium", 1000, 0.5, 300)).toBe(150_000);
    expect(cbamExposure("Retail", 1000, 0.5, 300)).toBe(0);
    expect(euPriceQAR()).toBe(300);
  });

  it("portfolio sums amount by rating", () => {
    const r = [
      transitionRisk({ id: "a", sector: "Steel", amountOutstanding: 10, ebitda: 100, scope12T: 1, euExportShare: 0 }, 1, 300),
      transitionRisk({ id: "b", sector: "Steel", amountOutstanding: 5, ebitda: 100, scope12T: 20, euExportShare: 0 }, 1, 300),
    ];
    const p = transitionPortfolio(r);
    expect(p.amountByRating).toEqual({ green: 10, amber: 0, red: 5 });
  });

  it("scenarios: a higher price never lowers the amount at risk", () => {
    const book = [
      { id: "a", sector: "Cement", amountOutstanding: 100, ebitda: 1_000_000, scope12T: 2000, euExportShare: 0 },
      { id: "b", sector: "Retail", amountOutstanding: 50, ebitda: 1_000_000, scope12T: 50, euExportShare: 0 },
    ];
    const nz = scenarioById("netzero");
    const low = runScenario(book, scenarioById("current"), 2030, 300);
    const high = runScenario(book, nz, 2050, 300);
    expect(high.priceQAR).toBeGreaterThan(low.priceQAR);
    expect(high.amountAtRiskQAR).toBeGreaterThanOrEqual(low.amountAtRiskQAR);
    expect(high.amountAtRiskQAR).toBe(100);
  });
});

describe("KRIs and risk appetite", () => {
  it("RAG status in both directions", () => {
    expect(ragStatus(2, 3, 4, "lower-better")).toBe("green");
    expect(ragStatus(3.5, 3, 4, "lower-better")).toBe("amber");
    expect(ragStatus(5, 3, 4, "lower-better")).toBe("red");
    expect(ragStatus(0.5, 0.4, 0.2, "higher-better")).toBe("green");
    expect(ragStatus(0.1, 0.4, 0.2, "higher-better")).toBe("red");
  });

  it("KRI thresholds and validation", () => {
    const d = kriDefinition("measured-share");
    expect(kriStatus(d, 0)).toBe("red");
    expect(kriStatus(d, 0.3)).toBe("amber");
    expect(validThresholds(d, { amber: 0.2, red: 0.4 })).toBe(false);
    expect(emissionsIntensity(1000, 2_000_000)).toBe(500);
  });

  it("a limit at 95% of its threshold shows near limit", () => {
    expect(limitStatus(95, 100, "max")).toBe("near");
    expect(limitStatus(80, 100, "max")).toBe("within");
    expect(limitStatus(101, 100, "max")).toBe("breached");
    expect(limitStatus(0.26, 0.25, "min")).toBe("near");
    expect(limitStatus(0.2, 0.25, "min")).toBe("breached");
    expect(limitStatus(0.5, 0.25, "min")).toBe("within");
  });
});

describe("maker-checker", () => {
  it("maker cannot approve their own entry", () => {
    expect(canApprove({ status: "pending", submittedBy: "maker" }, "maker")).toBe(false);
  });
  it("checker approves others' pending entries but not their own", () => {
    expect(canApprove({ status: "pending", submittedBy: "maker" }, "checker")).toBe(true);
    expect(canApprove({ status: "pending", submittedBy: "customer" }, "checker")).toBe(true);
    expect(canApprove({ status: "pending", submittedBy: "checker" }, "checker")).toBe(false);
    expect(canApprove({ status: "approved", submittedBy: "maker" }, "checker")).toBe(false);
    expect(canApprove({ status: "pending", submittedBy: "maker" }, "board")).toBe(false);
  });
});

describe("onboarding and risk register", () => {
  it("verified reporter gets PCAF 1; no data gets 4 or 5 and a meter recommendation", () => {
    const base = { sector: "Retail", energyKnown: "no", emissionsReported: "no", verified: "no", euExports: "no", transitionPlan: "no", financialsAvailable: "yes" } as const;
    const weak = onboardingCheck(base);
    expect(weak.provisionalPcaf).toBe(4);
    expect(weak.recommendation).toBe("connect-meters");
    expect(onboardingCheck({ ...base, financialsAvailable: "no" }).provisionalPcaf).toBe(5);
    expect(onboardingCheck({ ...base, energyKnown: "yes" }).recommendation).toBe("request-bills");
    const strong = onboardingCheck({ ...base, emissionsReported: "yes", verified: "yes", energyKnown: "yes", transitionPlan: "yes" });
    expect(strong.provisionalPcaf).toBe(1);
    expect(strong.climateDataScore).toBeGreaterThan(weak.climateDataScore);
    expect(onboardingCheck({ ...base, emissionsReported: "yes" }).recommendation).toBe("request-report");
  });

  it("estimated-data risk becomes less likely as the measured share rises", () => {
    expect(likelihoodFromMeasuredShare(0)).toBe(5);
    expect(likelihoodFromMeasuredShare(0.8)).toBe(1);
    const r = { liveLink: "estimated-data", residualLikelihood: 4 } as Risk;
    expect(applyLiveLink(r, { measuredShare: 0.6, cbamExposureQAR: 0, outageMinutes: 0, redShare: 0 }).residualLikelihood).toBe(2);
    expect(riskScore(4, 5)).toBe(20);
    expect(riskBand(20)).toBe("high");
    expect(riskBand(4)).toBe("low");
  });
});
