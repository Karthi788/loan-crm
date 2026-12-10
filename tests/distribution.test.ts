import { describe, expect, it } from "vitest";
import { planDistribution } from "@/lib/distribution";

describe("planDistribution", () => {
  it("splits leads so the workload difference is at most one", () => {
    const plan = planDistribution(["a", "b"], { a: 0, b: 0 }, ["l1", "l2", "l3", "l4", "l5"]);
    expect(plan.a).toHaveLength(3);
    expect(plan.b).toHaveLength(2);
    expect(Math.abs(plan.a.length - plan.b.length)).toBeLessThanOrEqual(1);
  });

  it("respects existing load and sends new leads to the least-loaded staff", () => {
    const plan = planDistribution(["a", "b", "c"], { a: 10, b: 0, c: 5 }, ["l1", "l2"]);
    expect(plan.a).toHaveLength(0);
    expect(plan.b).toHaveLength(2);
    expect(plan.c).toHaveLength(0);
  });

  it("breaks ties using the provided staff order", () => {
    const plan = planDistribution(["first", "second"], {}, ["l1"]);
    expect(plan.first).toEqual(["l1"]);
    expect(plan.second).toEqual([]);
  });

  it("handles empty inputs safely", () => {
    expect(planDistribution([], {}, ["l1"])).toEqual({});
    const plan = planDistribution(["a", "b"], { a: 0 }, []);
    expect(plan).toEqual({ a: [], b: [] });
  });

  it("never drops or duplicates leads", () => {
    const leads = Array.from({ length: 25 }, (_, i) => `lead-${i}`);
    const plan = planDistribution(["a", "b", "c"], { a: 2, b: 4, c: 1 }, leads);
    const assigned = Object.values(plan).flat();
    expect(assigned).toHaveLength(leads.length);
    expect(new Set(assigned).size).toBe(leads.length);
    expect(assigned.sort()).toEqual([...leads].sort());
  });
});
