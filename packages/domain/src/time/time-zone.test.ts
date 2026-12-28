import { afterEach, describe, expect, it, vi } from "vitest";
import { MAX_CACHED_TIME_ZONES, getUtcOffsetMinutes } from "./time-zone";

// Garde-fou de l'ADR 006 : le Maroc est revenu définitivement à l'heure GMT le 2026-09-20
// (base IANA 2026c et suivantes). Si ce test échoue, la base de fuseaux de Node.js est périmée :
// les heures affichées aux clients seraient fausses d'une heure.
describe("garde-fou des fuseaux (ADR 006)", () => {
  it("Africa/Casablanca est à UTC+0 le 2027-02-15 (pendant le ramadan prévu)", () => {
    expect(getUtcOffsetMinutes("Africa/Casablanca", new Date("2027-02-15T12:00:00Z"))).toBe(0);
  });

  it("Africa/Casablanca est à UTC+0 le 2027-07-01 (en été)", () => {
    expect(getUtcOffsetMinutes("Africa/Casablanca", new Date("2027-07-01T12:00:00Z"))).toBe(0);
  });
});

describe("getUtcOffsetMinutes", () => {
  it("donne +60 pour Paris en hiver et +120 en été", () => {
    expect(getUtcOffsetMinutes("Europe/Paris", new Date("2027-01-15T12:00:00Z"))).toBe(60);
    expect(getUtcOffsetMinutes("Europe/Paris", new Date("2027-07-01T12:00:00Z"))).toBe(120);
  });

  it("donne un décalage négatif à l'ouest (Montréal en hiver : -300)", () => {
    expect(getUtcOffsetMinutes("America/Toronto", new Date("2027-01-15T12:00:00Z"))).toBe(-300);
  });

  it("gère les décalages avec minutes (Inde : +330)", () => {
    expect(getUtcOffsetMinutes("Asia/Kolkata", new Date("2027-01-15T12:00:00Z"))).toBe(330);
  });

  it("donne 0 pour UTC", () => {
    expect(getUtcOffsetMinutes("UTC", new Date("2027-01-15T12:00:00Z"))).toBe(0);
  });

  it("refuse un fuseau inconnu", () => {
    expect(() => getUtcOffsetMinutes("Mars/Olympus", new Date())).toThrow(RangeError);
  });
});

describe("calculateurs gardés par fuseau (BUG-054)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
  });

  /** Module neuf, sans aucun fuseau gardé, et compteur des créations de `Intl.DateTimeFormat`. */
  async function loadFresh() {
    vi.resetModules();
    const fresh = await import("./time-zone");
    const created = vi.spyOn(Intl, "DateTimeFormat");
    return { getOffset: fresh.getUtcOffsetMinutes, created };
  }

  const winter = new Date("2027-01-15T12:00:00Z");
  const summer = new Date("2027-07-01T12:00:00Z");

  it("une seule création pour plusieurs appels sur le même fuseau, une par fuseau", async () => {
    const { getOffset, created } = await loadFresh();
    expect([getOffset("Europe/Paris", winter), getOffset("Europe/Paris", summer)]).toEqual([60, 120]);
    expect(created).toHaveBeenCalledTimes(1);
    expect(getOffset("Asia/Kolkata", winter)).toBe(330);
    expect(getOffset("Europe/Paris", winter)).toBe(60);
    expect(created).toHaveBeenCalledTimes(2);
  });

  it("un fuseau inconnu lève une `RangeError` à chaque appel", async () => {
    const { getOffset } = await loadFresh();
    expect(() => getOffset("Mars/Olympus", winter)).toThrow(RangeError);
    expect(() => getOffset("Mars/Olympus", winter)).toThrow(RangeError);
  });

  it("le nombre de fuseaux gardés est borné : le plus ancien sort, et reste juste s'il revient", async () => {
    const { getOffset, created } = await loadFresh();
    const others = Intl.supportedValuesOf("timeZone").filter((timeZone) => timeZone !== "Europe/Paris");
    getOffset("Europe/Paris", winter);
    for (const timeZone of others.slice(0, MAX_CACHED_TIME_ZONES - 1)) getOffset(timeZone, winter);
    getOffset("Europe/Paris", winter);
    expect(created).toHaveBeenCalledTimes(MAX_CACHED_TIME_ZONES);
    getOffset(others[MAX_CACHED_TIME_ZONES - 1]!, winter); // Un de trop : Paris, le plus ancien, sort.
    expect(getOffset("Europe/Paris", summer)).toBe(120);
    expect(created).toHaveBeenCalledTimes(MAX_CACHED_TIME_ZONES + 2);
  });

  it.each([
    ["Europe/Paris", "2027-03-28T01:00:00Z", 60, 120],
    ["Europe/Paris", "2027-10-31T01:00:00Z", 120, 60],
    ["America/New_York", "2027-03-14T07:00:00Z", -300, -240],
    ["Australia/Lord_Howe", "2027-04-03T15:00:00Z", 660, 630],
    ["Africa/Casablanca", "2026-09-20T01:00:00Z", 60, 0],
  ])(
    "%s : change d'heure exactement le %s, dans les deux sens de lecture",
    (timeZone, change, before, after) => {
      const at = Date.parse(change);
      const read = (shiftMs: number) => getUtcOffsetMinutes(timeZone, new Date(at + shiftMs));
      expect([read(-1), read(0), read(-1)]).toEqual([before, after, before]);
    },
  );
});
