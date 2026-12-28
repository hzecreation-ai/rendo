import { beforeEach, describe, expect, it, vi } from "vitest";
import { assertJobEnvironment } from "./job-environment";

// Ticket 059-c. Valeurs repérables, jamais réelles.
const complete = {
  SUBSCRIPTION_STARTS_ON: "2027-02-04",
  SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES: "123",
  SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES: "456",
  SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES: "789",
  SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES: "1011",
  SUBSCRIPTION_INSTRUCTIONS_FR: "VALEUR-fr",
  SUBSCRIPTION_INSTRUCTIONS_AR: "VALEUR-ar",
};
const now = new Date("2027-02-04T12:00:00Z");

describe("readSubscriptionConfig (tâche planifiée)", () => {
  let readSubscriptionConfig: typeof import("./subscription-config").readSubscriptionConfig;
  const warn = vi.fn<(message: string) => void>();

  // Module rechargé : la mémoire des réglages déjà signalés repart de zéro à chaque test.
  beforeEach(async () => {
    vi.resetModules();
    warn.mockClear();
    ({ readSubscriptionConfig } = await import("./subscription-config"));
  });

  it("aucun réglage : pas ouvert, rien au journal", () => {
    expect(readSubscriptionConfig({}, now, warn).isOpen).toBe(false);
    expect(warn).not.toHaveBeenCalled();
  });

  it("ouvre à minuit, heure du Maroc", () => {
    expect(readSubscriptionConfig(complete, new Date("2027-02-03T23:59:59Z"), warn)).toMatchObject({
      isOpen: false,
      problems: [],
    });
    expect(readSubscriptionConfig(complete, new Date("2027-02-04T00:00:00Z"), warn).isOpen).toBe(true);
    expect(warn).not.toHaveBeenCalled();
  });

  it("ouvre aussi à minuit GMT en été : plus d'heure d'avance au Maroc", () => {
    const summer = { ...complete, SUBSCRIPTION_STARTS_ON: "2027-07-01" };
    expect(readSubscriptionConfig(summer, new Date("2027-06-30T23:59:59Z"), warn).isOpen).toBe(false);
    expect(readSubscriptionConfig(summer, new Date("2027-07-01T00:00:00Z"), warn).isOpen).toBe(true);
  });

  it("valeurs illisibles : pas d'erreur ; chacune nommée une seule fois au journal, sans sa valeur", () => {
    const environment = {
      ...complete,
      SUBSCRIPTION_STARTS_ON: "VALEUR-date",
      SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES: "VALEUR-prix",
      SUBSCRIPTION_INSTRUCTIONS_AR: "",
    };
    expect(readSubscriptionConfig(environment, now, warn).isOpen).toBe(false);
    readSubscriptionConfig(environment, now, warn);
    expect(warn.mock.calls.flat()).toEqual([
      "Réglage SUBSCRIPTION_STARTS_ON illisible : l'abonnement reste fermé.",
      "Réglage SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES illisible : l'abonnement reste fermé.",
    ]);
  });

  // CA5 : les rappels passent avant tout. C'est la partie « e-mails d'abonnement » qui échouera (059-h).
  it("production, abonnement ouvert, e-mails en faux : la tâche démarre quand même, les rappels partent", () => {
    const production = {
      ...complete,
      SEARCH_INDEXING: "1",
      BETTER_AUTH_SECRET: "VALEUR-auth",
      WHATSAPP_MODE: "real",
      WHATSAPP_TOKEN: "VALEUR-jeton",
      WHATSAPP_PHONE_NUMBER_ID: "VALEUR-numero",
      VIDEO_VISIBLE: "true",
    };
    expect(readSubscriptionConfig(production, now, warn).isOpen).toBe(true);
    for (const mode of [undefined, "", "fake"]) {
      expect(() => assertJobEnvironment("scheduled", { ...production, EMAIL_MODE: mode })).not.toThrow();
    }
  });
});
