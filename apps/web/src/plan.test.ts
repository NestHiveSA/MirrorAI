import { describe, expect, it } from "vitest";
import { FREE_DAILY_CHECKS, type PlanStore, TRIAL_DAYS, canCheck, checksLeft, isPro, loadPlan, recordCheck, startTrial, trialDaysLeft } from "./plan";

const memory = (): PlanStore => {
  const m = new Map<string, string>();
  return { get: (k) => m.get(k) ?? null, set: (k, v) => void m.set(k, v) };
};
const T0 = Date.UTC(2026, 11, 22, 9);
const DAY = 86_400_000;

describe("plan", () => {
  it("starts free with the full daily allowance", () => {
    const s = loadPlan(T0, memory());
    expect(isPro(s, T0)).toBe(false);
    expect(checksLeft(s, T0)).toBe(FREE_DAILY_CHECKS);
  });

  it("counts checks and stops at the daily limit", () => {
    const store = memory();
    let s = loadPlan(T0, store);
    for (let i = 0; i < FREE_DAILY_CHECKS; i++) s = recordCheck(s, T0, store);
    expect(canCheck(s, T0)).toBe(false);
    expect(checksLeft(loadPlan(T0, store), T0)).toBe(0);
  });

  it("gives the allowance back the next day", () => {
    const store = memory();
    let s = loadPlan(T0, store);
    for (let i = 0; i < FREE_DAILY_CHECKS; i++) s = recordCheck(s, T0, store);
    expect(checksLeft(loadPlan(T0 + DAY, store), T0 + DAY)).toBe(FREE_DAILY_CHECKS);
  });

  it("opens Pro with one trial only, which then expires", () => {
    const store = memory();
    let s = startTrial(loadPlan(T0, store), T0, store);
    expect(isPro(s, T0)).toBe(true);
    expect(trialDaysLeft(s, T0)).toBe(TRIAL_DAYS);
    expect(canCheck(recordCheck(s, T0, store), T0)).toBe(true);
    const later = T0 + (TRIAL_DAYS + 1) * DAY;
    s = loadPlan(later, store);
    expect(isPro(s, later)).toBe(false);
    expect(startTrial(s, later, store).plan).toBe("trial");
    expect(isPro(startTrial(s, later, store), later)).toBe(false);
  });
});
