import { describe, expect, it } from "vitest";
import {
  MONTHLY_USAGE_CAP,
  aggregateMonthlyUsage,
  getUsageMonth,
  isOverMonthlyCap,
  type MonthlyUsage,
  type UsageEventInput,
} from "./usage-counters";

const event = (
  professionalId: string | null,
  kind: UsageEventInput["kind"],
  quantity: number,
  iso: string,
): UsageEventInput => ({ professionalId, kind, quantity, occurredAt: new Date(iso) });

describe("compteurs d'usage", () => {
  it("mois UTC au format AAAA-MM, bornes comprises", () => {
    expect(getUsageMonth(new Date("2026-12-31T23:59:59.999Z"))).toBe("2026-12");
    expect(getUsageMonth(new Date("2027-01-01T00:00:00Z"))).toBe("2027-01");
  });

  it("additionne par professionnel et par mois, trié", () => {
    const events = [
      event("pro-b", "WA_UTILITY", 1, "2026-12-05T10:00:00Z"),
      event("pro-a", "WA_UTILITY", 1, "2026-12-01T00:00:00Z"),
      event("pro-a", "WA_UTILITY", 1, "2026-12-31T23:59:59Z"),
      event("pro-a", "VIDEO_PARTICIPANT_MINUTES", 90, "2026-12-10T10:00:00Z"),
      event("pro-a", "WA_UTILITY", 1, "2027-01-01T00:00:00Z"),
      event(null, "WA_AUTH", 1, "2026-12-02T09:00:00Z"),
    ];
    expect(aggregateMonthlyUsage(events)).toEqual([
      {
        professionalId: null,
        month: "2026-12",
        totals: { WA_UTILITY: 0, WA_AUTH: 1, VIDEO_PARTICIPANT_MINUTES: 0 },
      },
      {
        professionalId: "pro-a",
        month: "2026-12",
        totals: { WA_UTILITY: 2, WA_AUTH: 0, VIDEO_PARTICIPANT_MINUTES: 90 },
      },
      {
        professionalId: "pro-a",
        month: "2027-01",
        totals: { WA_UTILITY: 1, WA_AUTH: 0, VIDEO_PARTICIPANT_MINUTES: 0 },
      },
      {
        professionalId: "pro-b",
        month: "2026-12",
        totals: { WA_UTILITY: 1, WA_AUTH: 0, VIDEO_PARTICIPANT_MINUTES: 0 },
      },
    ]);
  });

  it("aucun événement : aucun total", () => {
    expect(aggregateMonthlyUsage([])).toEqual([]);
  });
});

describe("plafond mensuel", () => {
  const huge: MonthlyUsage = {
    professionalId: "pro-a",
    month: "2026-12",
    totals: { WA_UTILITY: 1_000_000, WA_AUTH: 1_000_000, VIDEO_PARTICIPANT_MINUTES: 10_000_000 },
  };

  it("aucun plafond fixé : répond toujours « non », même pour un usage énorme", () => {
    expect(MONTHLY_USAGE_CAP).toBeNull();
    expect(isOverMonthlyCap(huge)).toBe(false);
  });

  it("avec un plafond donné : « oui » seulement au-delà", () => {
    expect(isOverMonthlyCap(huge, { WA_UTILITY: 1_000_000 })).toBe(false);
    expect(isOverMonthlyCap(huge, { WA_UTILITY: 999_999 })).toBe(true);
    expect(isOverMonthlyCap(huge, {})).toBe(false);
  });
});
