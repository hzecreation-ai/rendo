import { describe, expect, it } from "vitest";
import { formatDirhams } from "./money";

// Ticket 059-h : prix des e-mails d'abonnement. Montants d'essai, sans rapport avec un vrai prix.
describe("montant en dirhams", () => {
  it.each([
    [100, "1\u00A0DH", "1\u00A0درهم"],
    [12_300, "123\u00A0DH", "123\u00A0درهم"],
    [12_350, "123,50\u00A0DH", "123,50\u00A0درهم"],
    [5, "0,05\u00A0DH", "0,05\u00A0درهم"],
    [123_400, "1\u00A0234\u00A0DH", "1\u00A0234\u00A0درهم"],
    [10_000_000, "100\u00A0000\u00A0DH", "100\u00A0000\u00A0درهم"],
  ])("%i centimes", (centimes, fr, ar) => {
    expect(formatDirhams(centimes, "fr")).toBe(fr);
    expect(formatDirhams(centimes, "ar")).toBe(ar);
  });
});
