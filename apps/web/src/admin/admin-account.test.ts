import { describe, expect, it } from "vitest";
import { ADMIN_ACCESS_MS, ADMIN_WRITE_MS, isSecondFactorFresh } from "./admin-account";

const NOW = new Date("2026-12-28T12:00:00Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms);

describe("fraîcheur du second facteur (ticket 059-g, CA3 et CA4)", () => {
  it("durées décidées : 2 heures d'accès, 15 minutes pour écrire", () => {
    expect(ADMIN_ACCESS_MS).toBe(2 * 60 * 60 * 1000);
    expect(ADMIN_WRITE_MS).toBe(15 * 60 * 1000);
  });

  it.each([
    ["READ", 2 * 60 * 60 * 1000, true],
    ["READ", 2 * 60 * 60 * 1000 + 1, false],
    ["WRITE", 15 * 60 * 1000, true],
    ["WRITE", 15 * 60 * 1000 + 1, false],
  ] as const)("%s, code vieux de %i ms : %s", (purpose, ageMs, expected) => {
    const account = { secondFactor: "ACTIVE", adminVerifiedAt: ago(ageMs) } as const;
    expect(isSecondFactorFresh(account, purpose, NOW)).toBe(expected);
  });

  it("aucun code sur cette session : refusé", () => {
    expect(isSecondFactorFresh({ secondFactor: "ACTIVE", adminVerifiedAt: null }, "READ", NOW)).toBe(false);
  });

  it.each(["MISSING", "PENDING"] as const)(
    "second facteur %s : refusé, même avec une date récente",
    (state) => {
      expect(isSecondFactorFresh({ secondFactor: state, adminVerifiedAt: NOW }, "READ", NOW)).toBe(false);
    },
  );
});
