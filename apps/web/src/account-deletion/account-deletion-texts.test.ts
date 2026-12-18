import { HOST_BACKUP_RETENTION_DAYS } from "@rdv/domain";
import { MESSAGES } from "@rdv/i18n";
import { describe, expect, it } from "vitest";

// Ticket 036, CA8 : la durée des copies de secours de l'hébergeur vient d'une seule source, partagée avec la page
// « Confidentialité » (ticket 037) : la clé `common.hostBackupDuration`, qui dit le nombre de jours du domaine.
describe("durée des copies de secours (ticket 036, CA8)", () => {
  it.each(["fr", "ar"] as const)("%s : le texte dit %s jours", (locale) => {
    expect(HOST_BACKUP_RETENTION_DAYS).toBe(7);
    expect(MESSAGES[locale].common.hostBackupDuration).toMatch(
      new RegExp(`^${HOST_BACKUP_RETENTION_DAYS}\\s`),
    );
  });
});
