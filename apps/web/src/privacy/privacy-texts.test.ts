import { HOST_BACKUP_RETENTION_DAYS } from "@rdv/domain";
import { MESSAGES } from "@rdv/i18n";
import { describe, expect, it } from "vitest";

// Ticket 037 : textes de la page « Confidentialité » (fiche, « Textes exacts »). Une clé par élément de liste, dans
// l'ordre ; la page affiche toutes les clés numérotées de chaque liste (`privacy-page.tsx`, `LIST_ITEMS`).
const NUMBERED_KEY = /^\d+$/;

function numberedKeysOf(group: object): string[] {
  return Object.keys(group).filter((key) => NUMBERED_KEY.test(key));
}

describe("textes de la page « Confidentialité »", () => {
  it.each(["fr", "ar"] as const)("%s : listes numérotées sans trou, de la taille affichée", (locale) => {
    const { section } = MESSAGES[locale].privacy;
    const expected = {
      "data.client": 4,
      "data.pro": 5,
      "data.never": 3,
      purposes: 7,
      "recipients.video": 3,
      retention: 6,
      // Dont la ligne 7, affichée seulement avec le compte client (ticket 027-x).
      cookies: 7,
      "controller.proRole": 2,
    };
    const groups: Record<keyof typeof expected, object> = {
      "data.client": section.data.client,
      "data.pro": section.data.pro,
      "data.never": section.data.never,
      purposes: section.purposes,
      "recipients.video": section.recipients.video,
      retention: section.retention,
      cookies: section.cookies,
      "controller.proRole": section.controller.proRole,
    };
    for (const [name, count] of Object.entries(expected)) {
      expect(numberedKeysOf(groups[name as keyof typeof expected]), name).toEqual(
        Array.from({ length: count }, (_, index) => String(index + 1)),
      );
    }
  });

  it.each(["fr", "ar"] as const)(
    "%s : copies de secours tirées de la clé commune (7 jours, ticket 036)",
    (locale) => {
      expect(HOST_BACKUP_RETENTION_DAYS).toBe(7);
      expect(MESSAGES[locale].privacy.section.retention["6"]).toContain("{duration}");
    },
  );

  it("date de mise à jour écrite avec le texte, la même dans les deux langues", () => {
    expect(MESSAGES.fr.privacy.updatedOn).toMatch(/^\d{1,2} \S+ \d{4}$/);
    const [frDay, , frYear] = MESSAGES.fr.privacy.updatedOn.split(" ");
    const [arDay, , arYear] = MESSAGES.ar.privacy.updatedOn.split(" ");
    expect([arDay, arYear]).toEqual([frDay, frYear]);
  });

  // BUG-026 (réponse du PO du 2026-12-23) : la ligne du cookie d'origine de Google change la page dans les deux états
  // de l'interrupteur ; les deux dates passent à la date de sa fusion, et peuvent donc être égales.
  it("ticket 027-g, CA10 : date de la page avec le compte client, la même dans les deux langues", () => {
    const { fr, ar } = { fr: MESSAGES.fr.privacy, ar: MESSAGES.ar.privacy };
    expect(fr.updatedOnWithClientAccount).toMatch(/^\d{1,2} \S+ \d{4}$/);
    const [frDay, , frYear] = fr.updatedOnWithClientAccount.split(" ");
    const [arDay, , arYear] = ar.updatedOnWithClientAccount.split(" ");
    expect([arDay, arYear]).toEqual([frDay, frYear]);
  });

  it.each(["fr", "ar"] as const)(
    "%s : ticket 027-g, CA10 : Google pour le client, et son nom jamais gardé",
    (locale) => {
      const { section } = MESSAGES[locale].privacy;
      expect(section.recipients.google.dataWithClientAccount).not.toBe(section.recipients.google.data);
      expect(section.recipients.google.dataWithClientAccount).toContain("Google");
      expect(section.data.client.account).toContain("Google");
    },
  );

  it("ticket 059-o, CA3 : date de la page avec l'abonnement, la même dans les deux langues", () => {
    const { fr, ar } = { fr: MESSAGES.fr.privacy, ar: MESSAGES.ar.privacy };
    expect(fr.updatedOnWithSubscription).toMatch(/^\d{1,2} \S+ \d{4}$/);
    expect(fr.updatedOnWithSubscription).not.toBe(fr.updatedOnWithClientAccount);
    const [frDay, , frYear] = fr.updatedOnWithSubscription.split(" ");
    const [arDay, , arYear] = ar.updatedOnWithSubscription.split(" ");
    expect([arDay, arYear]).toEqual([frDay, frYear]);
  });

  it.each(["fr", "ar"] as const)("%s : ticket 058, le fuseau horaire n'est plus cité", (locale) => {
    expect(JSON.stringify(MESSAGES[locale].privacy)).not.toMatch(/fuseau|المنطقة الزمنية/i);
  });

  it.each(["fr", "ar"] as const)("%s : le lien « cndp.ma » est dans la phrase de la CNDP", (locale) => {
    expect(MESSAGES[locale].privacy.section.rights.cndp).toContain("cndp.ma");
  });
});
