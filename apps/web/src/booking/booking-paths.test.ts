import { describe, expect, it } from "vitest";
import { bookingDayPath, bookingDonePath, bookingReturnPath, bookingSlotPath } from "./booking-paths";

describe("adresses de C1 et C2 (ticket 014)", () => {
  it("jour choisi : /{slug}?jour=AAAA-MM-JJ", () => {
    expect(bookingDayPath("nadia-tazi", "2026-12-16")).toBe("/nadia-tazi?jour=2026-12-16");
  });

  it("heure : /{slug}/reserver?creneau=…Z, instant UTC à la minute, sans mode", () => {
    expect(bookingSlotPath("nadia-tazi", new Date("2026-12-16T09:00:00Z"))).toBe(
      "/nadia-tazi/reserver?creneau=2026-12-16T09:00Z",
    );
  });
});

describe("adresses de retour et de C3 (ticket 015)", () => {
  it("retour d'échec vers C1 : jour du créneau et raison, aucune donnée du client", () => {
    expect(bookingReturnPath("nadia-tazi", "2026-12-16", "SLOT_TAKEN")).toBe(
      "/nadia-tazi?jour=2026-12-16&erreur=creneau-pris",
    );
    expect(bookingReturnPath("nadia-tazi", "2026-12-16", "SLOT_UNAVAILABLE")).toBe(
      "/nadia-tazi?jour=2026-12-16&erreur=creneau-indisponible",
    );
  });

  it("C3 : /{slug}/merci, sans paramètre", () => {
    expect(bookingDonePath("nadia-tazi")).toBe("/nadia-tazi/merci");
  });
});
