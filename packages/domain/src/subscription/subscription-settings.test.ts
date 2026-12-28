import { describe, expect, it } from "vitest";
import {
  MAX_SUBSCRIPTION_AMOUNT_CENTIMES,
  SUBSCRIPTION_SETTING_NAMES,
  type SubscriptionSettingName,
  areSubscriptionSettingsComplete,
  readSubscriptionSettings,
} from "./subscription-settings";

// Ticket 059-c. Montants quelconques et consignes sans coordonnées : aucune valeur réelle dans le dépôt.
const complete: Record<SubscriptionSettingName, string> = {
  SUBSCRIPTION_STARTS_ON: "2027-02-04",
  SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES: "123",
  SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES: "456",
  SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES: "789",
  SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES: "1011",
  SUBSCRIPTION_INSTRUCTIONS_FR: "[consignes de paiement]",
  SUBSCRIPTION_INSTRUCTIONS_AR: "[consignes de paiement en arabe]",
};
const completePrices = {
  WITHOUT_VIDEO: { 1: 123, 12: 456 },
  WITH_VIDEO: { 1: 789, 12: 1011 },
};
const openingDay = Date.UTC(2027, 1, 4);

const unreadablePrices = [
  "0",
  "000",
  "-5",
  "+5",
  "1,5",
  "1.5",
  "1 000",
  "1\u00a0000",
  "1e3",
  "0x10",
  "١٢٣",
  "12 DH",
  "10000001",
  "2147483648",
  "9".repeat(20),
];

describe("areSubscriptionSettingsComplete (ticket 059-o)", () => {
  it("complets dès la veille de l'ouverture, incomplets dès qu'un réglage manque", () => {
    for (const today of [Date.UTC(2027, 1, 3), openingDay]) {
      expect(areSubscriptionSettingsComplete(readSubscriptionSettings(complete, today))).toBe(true);
      for (const setting of SUBSCRIPTION_SETTING_NAMES) {
        const settings = readSubscriptionSettings({ ...complete, [setting]: "" }, today);
        expect(areSubscriptionSettingsComplete(settings), setting).toBe(false);
      }
    }
  });
});

describe("readSubscriptionSettings", () => {
  it("réglages complets, jour de l'ouverture : ouvert, avec date, prix et consignes", () => {
    expect(readSubscriptionSettings(complete, openingDay)).toEqual({
      isOpen: true,
      startsOn: openingDay,
      pricesCentimes: completePrices,
      instructions: { fr: "[consignes de paiement]", ar: "[consignes de paiement en arabe]" },
    });
  });

  it("veille de l'ouverture : pas ouvert et rien ne manque ; lendemain : ouvert", () => {
    expect(readSubscriptionSettings(complete, Date.UTC(2027, 1, 3))).toEqual({
      isOpen: false,
      problems: [],
      startsOn: openingDay,
      pricesCentimes: completePrices,
    });
    expect(readSubscriptionSettings(complete, Date.UTC(2027, 1, 5)).isOpen).toBe(true);
  });

  it("aucun réglage : pas ouvert, les sept sont nommés, aucun prix", () => {
    expect(readSubscriptionSettings({}, openingDay)).toEqual({
      isOpen: false,
      problems: SUBSCRIPTION_SETTING_NAMES.map((setting) => ({ setting, problem: "MISSING" })),
      startsOn: null,
      pricesCentimes: { WITHOUT_VIDEO: { 1: null, 12: null }, WITH_VIDEO: { 1: null, 12: null } },
    });
  });

  it.each(SUBSCRIPTION_SETTING_NAMES)(
    "%s absent, vide ou fait d'espaces : nommé comme manquant",
    (setting) => {
      for (const value of [undefined, "", " \n "]) {
        expect(readSubscriptionSettings({ ...complete, [setting]: value }, openingDay)).toMatchObject({
          isOpen: false,
          problems: [{ setting, problem: "MISSING" }],
        });
      }
    },
  );

  it.each([
    [
      "SUBSCRIPTION_STARTS_ON",
      [
        "04/02/2027",
        "2027-2-4",
        "2027-02-30",
        "2027-02-31",
        "2027-02-29",
        "2027-00-10",
        "2027-13-01",
        "0027-02-04",
        "2019-12-31",
        "2100-01-01",
        "2027 -02-04",
        "2027-02-04T00:00",
        "2027-02-04 00:00",
        "٢٠٢٧-٠٢-٠٤",
        "demain",
      ],
    ],
    ...[
      "SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES",
      "SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES",
      "SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES",
      "SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES",
    ].map((setting): [string, string[]] => [setting, unreadablePrices]),
  ])("%s mal écrit : nommé comme illisible", (setting, values) => {
    for (const value of values) {
      expect(readSubscriptionSettings({ ...complete, [setting]: value }, openingDay), value).toMatchObject({
        isOpen: false,
        problems: [{ setting, problem: "UNREADABLE" }],
      });
    }
  });

  it("date réglée mais un autre réglage manque : la date est rendue, l'abonnement reste fermé", () => {
    expect(
      readSubscriptionSettings({ ...complete, SUBSCRIPTION_INSTRUCTIONS_AR: "" }, openingDay),
    ).toMatchObject({ isOpen: false, startsOn: openingDay });
  });

  it("29 février d'une année bissextile : une vraie date", () => {
    const leapDay = Date.UTC(2028, 1, 29);
    expect(
      readSubscriptionSettings({ ...complete, SUBSCRIPTION_STARTS_ON: "2028-02-29" }, leapDay),
    ).toMatchObject({ isOpen: true, startsOn: leapDay });
  });

  it("plusieurs problèmes à la fois : tous nommés, dans l'ordre, sans aucune valeur, même avant l'ouverture", () => {
    const settings = readSubscriptionSettings(
      {
        ...complete,
        SUBSCRIPTION_STARTS_ON: "VALEUR-date",
        SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES: "VALEUR-prix",
        SUBSCRIPTION_INSTRUCTIONS_FR: "VALEUR-consignes",
        SUBSCRIPTION_INSTRUCTIONS_AR: "",
      },
      Date.UTC(2027, 0, 1),
    );
    expect(settings).toEqual({
      isOpen: false,
      problems: [
        { setting: "SUBSCRIPTION_STARTS_ON", problem: "UNREADABLE" },
        { setting: "SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES", problem: "UNREADABLE" },
        { setting: "SUBSCRIPTION_INSTRUCTIONS_AR", problem: "MISSING" },
      ],
      startsOn: null,
      pricesCentimes: { WITHOUT_VIDEO: { 1: 123, 12: null }, WITH_VIDEO: { 1: 789, 12: 1011 } },
    });
    expect(JSON.stringify(settings)).not.toContain("VALEUR-");
  });

  it("espaces autour ignorés ; consignes sur plusieurs lignes gardées, fins de ligne ramenées à \\n", () => {
    const settings = readSubscriptionSettings(
      {
        ...complete,
        SUBSCRIPTION_STARTS_ON: " 2027-02-04\n",
        SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES: " 123 ",
        SUBSCRIPTION_INSTRUCTIONS_FR: "\r\nPremière ligne\r\n\r\nDeuxième ligne\n",
      },
      openingDay,
    );
    expect(settings).toMatchObject({
      isOpen: true,
      startsOn: openingDay,
      pricesCentimes: { WITHOUT_VIDEO: { 1: 123 } },
      instructions: { fr: "Première ligne\n\nDeuxième ligne" },
    });
  });

  it("prix le plus élevé : admis à la borne, illisible juste après", () => {
    const atLimit = {
      ...complete,
      SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES: String(MAX_SUBSCRIPTION_AMOUNT_CENTIMES),
    };
    expect(MAX_SUBSCRIPTION_AMOUNT_CENTIMES).toBe(10_000_000);
    expect(readSubscriptionSettings(atLimit, openingDay)).toMatchObject({
      isOpen: true,
      pricesCentimes: { WITH_VIDEO: { 12: 10_000_000 } },
    });
    expect(
      readSubscriptionSettings(
        { ...complete, SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES: "10000001" },
        openingDay,
      ),
    ).toMatchObject({
      isOpen: false,
      problems: [{ setting: "SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES", problem: "UNREADABLE" }],
      pricesCentimes: { WITH_VIDEO: { 12: null } },
    });
  });
});
