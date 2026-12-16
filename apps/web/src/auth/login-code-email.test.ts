import { describe, expect, it } from "vitest";
import { buildLoginCodeEmail } from "./login-code-email";

// Ticket 008 : e-mail du code de connexion, en français et en arabe, au vouvoiement.
describe("e-mail du code de connexion", () => {
  it("en français : le code dans l'objet et dans le corps", () => {
    const email = buildLoginCodeEmail("fr", "nadia@example.com", "482915");
    expect(email).toEqual({
      to: "nadia@example.com",
      subject: "Votre code de connexion\u00A0: 482915",
      text:
        "Bonjour,\nVoici votre code pour entrer dans votre espace Rendo\u00A0: 482915\n" +
        "Il est valable 5 minutes.\nNe communiquez ce code à personne.\nSi vous n'avez rien demandé, ignorez ce message.",
    });
  });

  it("en arabe : le code dans l'objet et dans le corps", () => {
    const email = buildLoginCodeEmail("ar", "nadia@example.com", "482915");
    expect(email.subject).toBe("رمز الدخول الخاص بكم: 482915");
    expect(email.text).toContain("Rendo: 482915");
    expect(email.text).toContain("الرمز صالح لمدة 5 دقائق.\nلا تشاركوا هذا الرمز مع أي شخص.");
  });
});
