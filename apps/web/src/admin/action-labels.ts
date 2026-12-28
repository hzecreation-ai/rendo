import type { AdminActionEffect, AdminJournalAction } from "@rdv/db";
import { type SubscriptionPlanFacts, getPlanSummary } from "@rdv/domain";
import { formatAdminDate } from "./admin-format";
import { ADMIN_TEXTS } from "./admin-texts";

/**
 * Mots communs à l'historique d'une fiche (A3) et au journal (A4), ticket 059-l : chaque ligne dit ce qui a été fait.
 * Et la formule de l'abonnement (CA10).
 */

/** « Paiement · 1 mois · sans visio », « Prolongation · 7 jours ». */
export function entryLabel({
  kind,
  plan,
  months,
  days,
}: Pick<NonNullable<AdminJournalAction["entry"]>, "kind" | "plan" | "months" | "days">): string {
  const { entry, plan: plans } = ADMIN_TEXTS;
  switch (kind) {
    case "PAYMENT":
      return [
        months === 12 ? entry.paymentOneYear : entry.paymentOneMonth,
        ...(plan === null ? [] : [plans[plan].toLowerCase()]),
      ].join(" · ");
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

/** Effet d'une activation de la visio ; `isVoided` : celui de son annulation. */
export function videoActivationText({ isVoided }: { isVoided: boolean }): string {
  const { WITHOUT_VIDEO, WITH_VIDEO } = ADMIN_TEXTS.plan;
  return (isVoided ? [WITH_VIDEO, WITHOUT_VIDEO] : [WITHOUT_VIDEO, WITH_VIDEO]).join(" → ");
}

/** Formule du jour et changement à venir, calculés par `@rdv/domain` ; `null` s'il n'y a rien à en dire. */
export function planText(status: SubscriptionPlanFacts): string | null {
  const { plan: plans, record } = ADMIN_TEXTS;
  const summary = getPlanSummary(status);
  if (summary === null) return null;
  if (summary.kind === "TRIAL") return record.planTrial;
  const { plan, next } = summary;
  return next === null
    ? record.plan(plans[plan])
    : record.planThen(plans[plan], formatAdminDate(next.planEndsOn), plans[next.plan]);
}
