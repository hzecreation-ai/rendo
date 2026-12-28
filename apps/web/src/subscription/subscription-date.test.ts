import { describe, expect, it } from "vitest";
import { formatSubscriptionDate } from "./subscription-date";

describe("date de l'abonnement (ticket 059-o)", () => {
  it.each([
    { day: "2027-02-04", fr: "4 février 2027", ar: "4 فبراير 2027" },
    { day: "2027-03-01", fr: "1er mars 2027", ar: "1 مارس 2027" },
    { day: "2027-12-31", fr: "31 décembre 2027", ar: "31 دجنبر 2027" },
  ])("$day, en toutes lettres", ({ day, fr, ar }) => {
    expect(formatSubscriptionDate(Date.parse(day), "fr")).toBe(fr);
    expect(formatSubscriptionDate(Date.parse(day), "ar")).toBe(ar);
  });
});
