import { describe, expect, it } from "vitest";
import { googleRecipientDataKey } from "./privacy-recipients";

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
