import { describe, expect, it } from "vitest";
import { bookingDayPath, bookingSlotPath } from "./booking-paths";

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
