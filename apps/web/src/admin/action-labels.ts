import type { AdminActionEffect, AdminJournalAction } from "@rdv/db";
import { formatAdminDate } from "./admin-format";
import { ADMIN_TEXTS } from "./admin-texts";

/**
 * Mots communs à l'historique d'une fiche (A3) et au journal (A4), ticket 059-l : chaque ligne dit ce qui a été fait.
 */

/** « Paiement · 1 mois », « Prolongation · 7 jours ». La formule (CA10) attend l'accord du porteur. */
export function entryLabel({
  kind,
  months,
  days,
}: Pick<NonNullable<AdminJournalAction["entry"]>, "kind" | "months" | "days">): string {
  const { entry } = ADMIN_TEXTS;
  switch (kind) {
    case "PAYMENT":
      return months === 12 ? entry.paymentOneYear : entry.paymentOneMonth;
    case "EXTENSION":
      return entry.extension(days);
    case "VIDEO_ACTIVATED":
      return entry.videoActivated;
  }
}

type DueDates = Pick<AdminActionEffect, "dueBefore" | "dueAfter">;

export const hasDueChanged = ({ dueBefore, dueAfter }: DueDates) => dueBefore !== dueAfter;

/** « Échéance : 4 février 2027 → 4 mars 2027 » ; une seule date si elle n'a pas bougé ; `null` avant l'ouverture. */
export function dueChangeText(effect: DueDates | null): string | null {
  if (effect === null) return null;
  const { dueBefore, dueAfter } = effect;
  const dates = [dueBefore, ...(hasDueChanged(effect) ? [dueAfter] : [])].filter((day) => day !== null);
  return dates.length === 0 ? null : ADMIN_TEXTS.record.dueDate(dates.map(formatAdminDate).join(" → "));
}
