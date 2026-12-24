import { describe, expect, it } from "vitest";
import { buildAddEmailCodeEmail, buildLoginCodeEmail } from "./login-code-email";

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
    expect(email.text).toContain("Rendo: 482915");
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
      text: "مرحبًا،\nهذا هو رمز إضافة هذا البريد الإلكتروني إلى حسابكم في Rendo: 482915\nالرمز صالح لمدة 5 دقائق.\nلا تشاركوا هذا الرمز مع أي شخص.\nإذا لم تطلبوا أي شيء، تجاهلوا هذه الرسالة: لن يُضاف هذا البريد الإلكتروني.",
    });
  });
});
