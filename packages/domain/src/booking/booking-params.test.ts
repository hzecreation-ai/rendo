import { describe, expect, it } from "vitest";
import {
  BOOKING_ERROR_PARAMS,
  formatSlotParam,
  parseBookingErrorParam,
  parseDateParam,
  parseSlotParam,
} from "./booking-params";

describe("?creneau= (C1 → C2)", () => {
  it("écrit l'instant de début en UTC, à la minute : « 2026-12-16T09:00Z »", () => {
    expect(formatSlotParam(new Date("2026-12-16T09:00:00Z"))).toBe("2026-12-16T09:00Z");
    expect(formatSlotParam(new Date("2027-01-04T15:45:59.999Z"))).toBe("2027-01-04T15:45Z");
  });

  it("relit ce qu'il écrit", () => {
    const instant = new Date("2026-12-31T23:15:00Z");
    expect(parseSlotParam(formatSlotParam(instant))).toEqual(instant);
  });

  it("refuse toute autre forme ou une date impossible", () => {
    for (const value of [
      "2026-12-16T09:00",
      "2026-12-16T09:00:00Z",
      "2026-12-16 09:00Z",
      "2026-02-30T09:00Z",
      "2026-12-16T24:00Z",
      "2026-12-16T09:60Z",
      "",
      undefined,
      ["2026-12-16T09:00Z"],
    ]) {
      expect(parseSlotParam(value), String(value)).toBeNull();
    }
  });
});

describe("?jour= (jour choisi)", () => {
  it("garde une date du calendrier « AAAA-MM-JJ »", () => {
    expect(parseDateParam("2026-12-16")).toBe("2026-12-16");
    expect(parseDateParam("2028-02-29")).toBe("2028-02-29");
  });

  it("refuse une date impossible ou mal écrite, et un paramètre répété", () => {
    for (const value of [
      "2027-02-29",
      "2026-13-01",
      "2026-12-32",
      "16-12-2026",
      "2026-12-6",
      "",
      null,
      ["2026-12-16"],
    ]) {
      expect(parseDateParam(value), String(value)).toBeNull();
    }
  });
});

describe("?erreur= (retour de C2, CA5 bis)", () => {
  it("creneau-pris et creneau-indisponible ; valeur inconnue ignorée", () => {
    expect(parseBookingErrorParam("creneau-pris")).toBe("SLOT_TAKEN");
    expect(parseBookingErrorParam("creneau-indisponible")).toBe("SLOT_UNAVAILABLE");
    expect(parseBookingErrorParam("autre")).toBeNull();
    expect(parseBookingErrorParam(undefined)).toBeNull();
    expect(parseBookingErrorParam(["creneau-pris"])).toBeNull();
    expect(BOOKING_ERROR_PARAMS).toEqual({
      SLOT_TAKEN: "creneau-pris",
      SLOT_UNAVAILABLE: "creneau-indisponible",
    });
  });
});
