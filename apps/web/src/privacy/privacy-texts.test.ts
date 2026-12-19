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
      "data.client": 5,
      "data.pro": 5,
      "data.never": 3,
      purposes: 7,
      "recipients.video": 3,
      retention: 6,
      cookies: 5,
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

  it.each(["fr", "ar"] as const)("%s : le lien « cndp.ma » est dans la phrase de la CNDP", (locale) => {
    expect(MESSAGES[locale].privacy.section.rights.cndp).toContain("cndp.ma");
  });
});
