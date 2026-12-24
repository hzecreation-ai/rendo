import { describe, expect, it } from "vitest";
import { buildEmailHtml } from "./email-html";

// Ticket 012-b (CA1, CA2) : version HTML minimale des e-mails.
describe("version HTML d'un e-mail", () => {
  it("français : de gauche à droite, retours à la ligne en <br>", () => {
    expect(buildEmailHtml({ locale: "fr", text: "Bonjour,\nVoici votre code\u00A0: 482915" })).toBe(
      '<div dir="ltr" lang="fr">Bonjour,<br>Voici votre code\u00A0: 482915</div>',
    );
  });

  it("arabe : de droite à gauche", () => {
    expect(buildEmailHtml({ locale: "ar", text: "مرحبًا،\nالرمز: 482915" })).toBe(
      '<div dir="rtl" lang="ar">مرحبًا،<br>الرمز: 482915</div>',
    );
  });

  it("tout le texte est échappé, une seule fois", () => {
    const text = `<img src="https://example.com/x.png" onerror='alert(1)'> & &lt; </div>`;
    expect(buildEmailHtml({ locale: "fr", text })).toBe(
      '<div dir="ltr" lang="fr">&lt;img src=&quot;https://example.com/x.png&quot; ' +
        "onerror=&#39;alert(1)&#39;&gt; &amp; &amp;lt; &lt;/div&gt;</div>",
    );
  });

  it("lignes vides et retours à la ligne de Windows gardés", () => {
    expect(buildEmailHtml({ locale: "fr", text: "a\r\nb\n\nc" })).toBe(
      '<div dir="ltr" lang="fr">a<br>b<br><br>c</div>',
    );
  });
});
