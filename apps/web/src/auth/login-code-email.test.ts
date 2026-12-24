import { describe, expect, it } from "vitest";
import { buildAddEmailCodeEmail, buildLoginCodeEmail } from "./login-code-email";

/** « Rendo » isolé dans une phrase arabe (U+2068 … U+2069), sinon les deux-points passent à sa droite (BUG-048). */
const ISOLATED_PRODUCT = "\u2068Rendo\u2069";
/** Caractères invisibles de direction ou de largeur nulle. */
const INVISIBLE = /[\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;

// Ticket 008 : e-mail du code de connexion, en français et en arabe, au vouvoiement.
describe("e-mail du code de connexion", () => {
  it("en français : le code dans l'objet et dans le corps", () => {
    const email = buildLoginCodeEmail("fr", "nadia@example.com", "482915");
    expect(email).toEqual({
      to: "nadia@example.com",
      locale: "fr",
      subject: "Votre code de connexion\u00A0: 482915",
      text:
        "Bonjour,\nVoici votre code pour entrer dans votre espace Rendo\u00A0: 482915\n" +
        "Il est valable 5 minutes.\nNe communiquez ce code à personne.\nSi vous n'avez rien demandé, ignorez ce message.",
    });
  });

  it("en arabe : le code dans l'objet et dans le corps", () => {
    const email = buildLoginCodeEmail("ar", "nadia@example.com", "482915");
    expect(email.locale).toBe("ar");
    expect(email.subject).toBe("رمز الدخول الخاص بكم: 482915");
    expect(email.text).toContain(`${ISOLATED_PRODUCT}: 482915\n`);
    expect(email.text).toContain("الرمز صالح لمدة 5 دقائق.\nلا تشاركوا هذا الرمز مع أي شخص.");
  });
});

// Ticket 012-b : textes du PO (fiche 027-e, recette du 19/12/2026).
describe("e-mail du code d'ajout d'une adresse", () => {
  it("en français : son propre texte, espaces insécables comprises", () => {
    expect(buildAddEmailCodeEmail("fr", "nadia@example.com", "482915")).toEqual({
      to: "nadia@example.com",
      locale: "fr",
      subject: "Votre code pour ajouter cette adresse\u00A0: 482915",
      text:
        "Bonjour,\nVoici votre code pour ajouter cette adresse e-mail à votre compte Rendo\u00A0: 482915\n" +
        "Il est valable 5 minutes.\nNe communiquez ce code à personne.\n" +
        "Si vous n'avez rien demandé, ignorez ce message\u00A0: cette adresse ne sera pas ajoutée.",
    });
  });

  it("en arabe : son propre texte", () => {
    expect(buildAddEmailCodeEmail("ar", "nadia@example.com", "482915")).toEqual({
      to: "nadia@example.com",
      locale: "ar",
      subject: "رمز إضافة هذا البريد الإلكتروني: 482915",
      text: `مرحبًا،\nهذا هو رمز إضافة هذا البريد الإلكتروني إلى حسابكم في ${ISOLATED_PRODUCT}: 482915\nالرمز صالح لمدة 5 دقائق.\nلا تشاركوا هذا الرمز مع أي شخص.\nإذا لم تطلبوا أي شيء، تجاهلوا هذه الرسالة: لن يُضاف هذا البريد الإلكتروني.`,
    });
  });
});

describe("caractères invisibles des e-mails (BUG-048)", () => {
  it.each([
    ["connexion", buildLoginCodeEmail],
    ["ajout d'une adresse", buildAddEmailCodeEmail],
  ])("%s : autour du nom seulement en arabe, jamais dans l'objet ni contre le code", (_name, build) => {
    const arabic = build("ar", "nadia@example.com", "482915");
    expect(arabic.subject).not.toMatch(INVISIBLE);
    expect(arabic.text.match(INVISIBLE)).toEqual(["\u2068", "\u2069"]);
    // Le code est entre une espace ordinaire et la fin de la ligne : copié seul, il n'emporte rien.
    expect(arabic.text).toContain(": 482915\n");

    const french = build("fr", "nadia@example.com", "482915");
    expect(french.subject + french.text).not.toMatch(INVISIBLE);
  });
});
