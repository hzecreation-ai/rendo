import { describe, expect, it, vi } from "vitest";
import {
  areTermsPublished,
  isOpenedFromSubscription,
  termsPathFromSubscription,
  termsPathOf,
} from "./terms-links";

// Ticket 059-p : adresses de la page « Conditions de l'abonnement », retour à « Votre abonnement », publication.
const COMPLETE = {
  NODE_ENV: "test",
  SUBSCRIPTION_STARTS_ON: "2099-01-01",
  SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES: "100",
  SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES: "200",
  SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES: "300",
  SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES: "400",
  SUBSCRIPTION_INSTRUCTIONS_FR: "[consignes]",
  SUBSCRIPTION_INSTRUCTIONS_AR: "[consignes]",
} as const;

describe("liens de la page « Conditions de l'abonnement »", () => {
  it("une adresse par langue, avec ou sans le retour à « Votre abonnement »", () => {
    expect(termsPathOf("fr")).toBe("/conditions");
    expect(termsPathOf("ar")).toBe("/ar/conditions");
    expect(termsPathFromSubscription("fr")).toBe("/conditions?depuis=abonnement");
    expect(termsPathFromSubscription("ar")).toBe("/ar/conditions?depuis=abonnement");
  });

  it("seule la valeur « abonnement » ouvre le retour", () => {
    expect(isOpenedFromSubscription("abonnement")).toBe(true);
    for (const value of [undefined, "", "Abonnement", "reglages", "https://exemple.invalid"]) {
      expect(isOpenedFromSubscription(value)).toBe(false);
    }
    expect(isOpenedFromSubscription(["abonnement", "abonnement"])).toBe(false);
  });
});

describe("publication (CA3)", () => {
  it("sept réglages complets : publiée, même avant la date d'ouverture", () => {
    expect(areTermsPublished(COMPLETE)).toBe(true);
    expect(areTermsPublished({ ...COMPLETE, SUBSCRIPTION_STARTS_ON: "2026-12-14" })).toBe(true);
  });

  it("aucun réglage, ou un seul absent ou illisible : pas publiée", () => {
    const journal = [vi.spyOn(console, "error"), vi.spyOn(console, "warn")];
    for (const spy of journal) spy.mockImplementation(() => {});
    expect(areTermsPublished({ NODE_ENV: "test" })).toBe(false);
    for (const name of Object.keys(COMPLETE).filter((key) => key.startsWith("SUBSCRIPTION_"))) {
      expect(areTermsPublished({ ...COMPLETE, [name]: "" }), name).toBe(false);
    }
    expect(areTermsPublished({ ...COMPLETE, SUBSCRIPTION_STARTS_ON: "bientôt" })).toBe(false);
    for (const spy of journal) spy.mockRestore();
  });
});
