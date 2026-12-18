import { describe, expect, it } from "vitest";
import { readContactEmail } from "./contact-email";

// Ticket 036 : adresse de contact de la page `/suppression-compte`, réglage du site (jamais écrite dans le dépôt).
describe("adresse de contact (CONTACT_EMAIL)", () => {
  it("rend l'adresse réglée, en minuscules sans espaces autour", () => {
    expect(readContactEmail({ CONTACT_EMAIL: "  Contact@Example.INVALID " })).toBe("contact@example.invalid");
  });

  it("absente, vide ou mal écrite : rien (la phrase n'est pas affichée)", () => {
    expect(readContactEmail({})).toBeNull();
    expect(readContactEmail({ CONTACT_EMAIL: "" })).toBeNull();
    expect(readContactEmail({ CONTACT_EMAIL: "pas-une-adresse" })).toBeNull();
  });
});
