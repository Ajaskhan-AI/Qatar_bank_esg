import { describe, expect, it } from "vitest";
import { DATA } from "@/data";
import { SEED_ENTRIES } from "@/data/seed";
import { computeModel, DEFAULT_INPUT } from "@/lib/model";
import type { Entry } from "@/lib/entries";

const base = { ...DEFAULT_INPUT, entries: SEED_ENTRIES };

describe("seeded data", () => {
  it("is deterministic and has 30 customers, 12 sites", () => {
    expect(DATA.customers).toHaveLength(30);
    expect(DATA.sites).toHaveLength(12);
    expect(new Set(DATA.customers.map((c) => c.name)).size).toBe(30);
  });

  it("cooling load peaks in June to September", () => {
    const hq = DATA.sites[0].meters.find((m) => m.type === "hvac")!.monthlyKWh as number[];
    const summer = Math.min(...hq.slice(5, 9));
    const winter = Math.max(hq[0], hq[1], hq[11]);
    expect(summer).toBeGreaterThan(winter);
  });

  it("most customers start at PCAF 4 or 5", () => {
    const m = computeModel(base);
    const weak = m.portfolio.customers.filter((c) => c.score >= 4).length;
    expect(weak).toBeGreaterThanOrEqual(20);
  });
});

describe("demo state flows into calculations", () => {
  it("connecting meters lowers the portfolio score and raises the measured share", () => {
    const before = computeModel(base);
    const after = computeModel({ ...base, upgraded: ["C001", "C002", "C003"] });
    expect(after.portfolio.weightedScore!).toBeLessThan(before.portfolio.weightedScore!);
    expect(after.kriValues["measured-share"]).toBeGreaterThan(before.kriValues["measured-share"]);
  });

  it("approved entries count; pending and rejected do not", () => {
    const pending = computeModel(base);
    const c16 = (m: ReturnType<typeof computeModel>) => m.customers.find((c) => c.id === "C016")!;
    expect(c16(pending).dataSource).toBe("revenue-intensity");
    const approve = (e: Entry): Entry => (e.id === "E-0002" ? { ...e, status: "approved", reviewedBy: "checker", reviewedAt: "2026-12-17T10:00:00Z" } : e);
    const ok = computeModel({ ...base, entries: SEED_ENTRIES.map(approve) });
    expect(c16(ok).dataSource).toBe("reported");
    expect(c16(ok).scope12T).toBe(74_800);
    expect(ok.kriValues["pending-entries"]).toBe(pending.kriValues["pending-entries"] - 1);
    const rejected = computeModel({ ...base, entries: SEED_ENTRIES.map((e) => (e.id === "E-0002" ? { ...e, status: "rejected" } : e)) });
    expect(c16(rejected).dataSource).toBe("revenue-intensity");
  });

  it("a higher carbon price never reduces red-rated financing", () => {
    const low = computeModel({ ...base, carbonPriceQAR: 50 });
    const high = computeModel({ ...base, carbonPriceQAR: 300 });
    expect(high.kriValues["red-amount"]).toBeGreaterThanOrEqual(low.kriValues["red-amount"]);
  });

  it("starts with appetite breaches that the upgrade moment clears", () => {
    const before = computeModel(base);
    expect(before.limits.find((l) => l.id === "RA-4")!.status).toBe("breached");
    const after = computeModel({ ...base, upgraded: ["C001", "C002", "C006", "C004", "C003"] });
    expect(after.limits.find((l) => l.id === "RA-4")!.status).toBe("within");
    expect(after.limits.find((l) => l.id === "RA-3")!.status).toBe("within");
  });

  it("KRI trend has 12 points ending at the current value", () => {
    const m = computeModel(base);
    for (const k of m.kris) {
      expect(k.trend).toHaveLength(12);
      expect(k.trend[11]).toBe(k.value);
    }
  });
});
