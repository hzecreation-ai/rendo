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

  it.each([
    { name: "les deux éteints", env: {}, expected: { ...WITHOUT_CLIENT, ...WITHOUT_CODES } },
    { name: "professionnel seul", env: PRO, expected: { ...WITHOUT_CLIENT, ...WITH_CODES } },
    { name: "client seul", env: CLIENT, expected: { ...WITH_CLIENT, ...WITH_CODES } },
    { name: "les deux allumés", env: { ...CLIENT, ...PRO }, expected: { ...WITH_CLIENT, ...WITH_CODES } },
  ])("$name", ({ env, expected }) => {
    expect(privacyVariants(env)).toEqual({ ...expected, googleDataKey: "data" });
  });
});
