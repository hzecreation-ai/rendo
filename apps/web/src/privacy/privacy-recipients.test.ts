import { readSubscriptionSettings } from "@rdv/domain";
import { describe, expect, it } from "vitest";
import { googleRecipientDataKey, privacyVariants } from "./privacy-recipients";

// Ticket 027-g, CA10 (remarque de la revue + QA du 2026-12-23) : la ligne Google « professionnel ou client » dépend
// du compte client ouvert **et** des clés Google.

const KEYS = { GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret" };

describe("googleRecipientDataKey", () => {
  it("compte client ouvert et clés Google : professionnel ou client", () => {
    expect(googleRecipientDataKey({ ...KEYS, CLIENT_ACCOUNT_VISIBLE: "true" })).toBe("dataWithClientAccount");
  });

  it("compte client ouvert sans clés Google : texte du professionnel seul", () => {
    expect(googleRecipientDataKey({ CLIENT_ACCOUNT_VISIBLE: "true" })).toBe("data");
    expect(googleRecipientDataKey({ CLIENT_ACCOUNT_VISIBLE: "true", GOOGLE_CLIENT_ID: "id" })).toBe("data");
  });

  it("clés Google, compte client éteint : texte du professionnel seul", () => {
    expect(googleRecipientDataKey({ ...KEYS, CLIENT_ACCOUNT_VISIBLE: "false" })).toBe("data");
    expect(googleRecipientDataKey(KEYS)).toBe("data");
  });
});

// Ticket 027-x, CA8, CA9 et CA12 : les quatre combinaisons des deux interrupteurs.
describe("privacyVariants", () => {
  const CLIENT = { CLIENT_ACCOUNT_VISIBLE: "true" };
  const PRO = { PRO_WHATSAPP_LOGIN_VISIBLE: "true" };
  const WITHOUT_CODES = { metaDataKey: "data", loginCodesRetentionKey: "4" };
  const WITH_CODES = { metaDataKey: "dataWithLoginCodes", loginCodesRetentionKey: "4WithLoginCodes" };
  const WITHOUT_CLIENT = { hasClientAccount: false, updatedOnKey: "updatedOn", resendDataKey: "data" };
  const WITH_CLIENT = {
    hasClientAccount: true,
    updatedOnKey: "updatedOnWithClientAccount",
    resendDataKey: "dataWithClientAccount",
  };
  const COMPLETE = {
    SUBSCRIPTION_STARTS_ON: "2027-02-04",
    SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES: "123",
    SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES: "456",
    SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES: "789",
    SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES: "1011",
    SUBSCRIPTION_INSTRUCTIONS_FR: "[consignes]",
    SUBSCRIPTION_INSTRUCTIONS_AR: "[consignes en arabe]",
  };
  const DAY_BEFORE = Date.parse("2027-02-03");
  const OPENING_DAY = Date.parse("2027-02-04");
  const NOT_SET = readSubscriptionSettings({}, OPENING_DAY);
  const COMBINATIONS = [
    { name: "les deux éteints", env: {}, expected: { ...WITHOUT_CLIENT, ...WITHOUT_CODES } },
    { name: "professionnel seul", env: PRO, expected: { ...WITHOUT_CLIENT, ...WITH_CODES } },
    { name: "client seul", env: CLIENT, expected: { ...WITH_CLIENT, ...WITH_CODES } },
    { name: "les deux allumés", env: { ...CLIENT, ...PRO }, expected: { ...WITH_CLIENT, ...WITH_CODES } },
  ];

  it.each(COMBINATIONS)("$name", ({ env, expected }) => {
    expect(privacyVariants(env, NOT_SET)).toEqual({
      ...expected,
      hasSubscription: false,
      proPhoneKey: "2",
      googleDataKey: "data",
    });
  });

  // Ticket 059-o, CA3 : l'abonnement ne change que ses lignes, la date, le texte de Resend et l'usage du numéro.
  it.each(COMBINATIONS)("$name, abonnement réglé", ({ env, expected }) => {
    // La veille de l'ouverture comme le jour même : la page informe avant.
    for (const today of [DAY_BEFORE, OPENING_DAY]) {
      expect(privacyVariants(env, readSubscriptionSettings(COMPLETE, today))).toEqual({
        ...expected,
        hasSubscription: true,
        proPhoneKey: "2WithSubscription",
        updatedOnKey: "updatedOnWithSubscription",
        resendDataKey: "dataWithSubscription",
        googleDataKey: "data",
      });
    }
  });

  it("un seul réglage absent ou illisible, date passée : page inchangée", () => {
    for (const name of Object.keys(COMPLETE)) {
      const incomplete = readSubscriptionSettings({ ...COMPLETE, [name]: "" }, OPENING_DAY);
      expect(privacyVariants({}, incomplete), name).toEqual(privacyVariants({}, NOT_SET));
    }
    const unreadable = { ...COMPLETE, SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES: "7,89" };
    expect(privacyVariants({}, readSubscriptionSettings(unreadable, OPENING_DAY))).toEqual(
      privacyVariants({}, NOT_SET),
    );
  });
});
