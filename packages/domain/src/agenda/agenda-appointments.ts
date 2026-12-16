import type { AppointmentStatus, CancelledBy } from "../appointments/appointment-status";
import type { Locale } from "../locale/locale";
import type { CalendarDay } from "../slots/zoned-time";

/**
 * Rendez-vous dans l'agenda du professionnel (écran P5, ticket 016-a) : statut affiché, ordre, « passé »,
 * « nouveau », et date en toutes lettres. Fonctions pures.
 */

/** Statut tel que l'agenda l'écrit (mot et icône), annulation détaillée par auteur (S-024). */
export type AgendaStatus = "BOOKED" | "CONFIRMED" | "CANCELLED_BY_CLIENT" | "CANCELLED_BY_PRO";

/** Statut affiché d'un statut enregistré. */
export function agendaStatusOf(status: AppointmentStatus, cancelledBy: CancelledBy | null): AgendaStatus {
  if (status === "CANCELLED")
    return cancelledBy === "PROFESSIONAL" ? "CANCELLED_BY_PRO" : "CANCELLED_BY_CLIENT";
  if (status === "CONFIRMED") return "CONFIRMED";
  // `NO_SHOW` n'est jamais produit en V1 (architecture, partie 13.4) ; `COMPLETED` n'est jamais enregistré.
  return "BOOKED";
}

export function isCancelledAgendaStatus(status: AgendaStatus): boolean {
  return status === "CANCELLED_BY_CLIENT" || status === "CANCELLED_BY_PRO";
}

/**
 * Ordre de l'agenda (CA1 du 016-a) : heure de début ; à heure égale, le rendez-vous actif avant l'annulé (un
 * annulé et une nouvelle réservation sur le créneau libéré) ; puis l'heure de fin, puis l'identifiant, pour un
 * ordre toujours le même. Ne dépend pas de l'ordre de l'énumération en base.
 */
export function sortAgendaAppointments<
  T extends { id: string; startsAt: Date; endsAt: Date; status: AppointmentStatus },
>(appointments: readonly T[]): T[] {
  return [...appointments].sort(
    (a, b) =>
      a.startsAt.getTime() - b.startsAt.getTime() ||
      Number(a.status === "CANCELLED") - Number(b.status === "CANCELLED") ||
      a.endsAt.getTime() - b.endsAt.getTime() ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}

/** Passé (S-024) : l'heure de fin est atteinte. Vaut aussi pour un annulé (texte pâle, mot « Passé »). */
export function isPastAppointment(appointment: { endsAt: Date }, now: Date): boolean {
  return now.getTime() >= appointment.endsAt.getTime();
}

/** Nouveau (S-036) : enregistré après l'ouverture de l'agenda (`since`, instant du serveur). */
export function isNewAppointment(appointment: { createdAt: Date }, since: Date): boolean {
  return appointment.createdAt.getTime() > since.getTime();
}

/** Ancienneté maximale de `since` accepté par la route de l'agenda (ADR 008, point 4). */
const MAX_SINCE_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * Instant d'ouverture de l'agenda envoyé par le navigateur (`?since=`), borné (ADR 008, point 4) : absent, illisible
 * ou dans le futur → maintenant ; plus vieux que 24 h → maintenant moins 24 h. Jamais l'horloge du téléphone : la
 * valeur vient de la page rendue par le serveur.
 */
export function boundAgendaSince(value: unknown, now: Date): Date {
  const parsed = typeof value === "string" && value !== "" ? new Date(value) : null;
  if (!parsed || Number.isNaN(parsed.getTime()) || parsed.getTime() > now.getTime()) return now;
  return new Date(Math.max(parsed.getTime(), now.getTime() - MAX_SINCE_AGE_MS));
}

/** Langue passée à `Intl` : arabe du Maroc (mois « دجنبر ») avec chiffres occidentaux. */
const INTL_LOCALES: Record<Locale, string> = { fr: "fr", ar: "ar-MA-u-nu-latn" };

/**
 * Date en toutes lettres, sans année : « mardi 15 décembre », « الثلاثاء 15 دجنبر » (textes du ticket 016-a).
 * Un jour du calendrier n'a pas de fuseau : la mise en forme se fait en UTC (ADR 008, point 4), le même résultat
 * sur le serveur et dans le navigateur, quel que soit le fuseau du téléphone. Assemblée à partir des morceaux de
 * `Intl` (jour de la semaine, numéro, mois) pour une forme stable dans les deux langues.
 */
export function formatAgendaDay(day: CalendarDay, locale: Locale): string {
  const parts = new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).formatToParts(day);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("weekday")} ${part("day")} ${part("month")}`;
}

/** Première lettre en majuscule (français : la date qui ouvre un titre, « Jeudi 17 décembre »). */
export function capitalizeFirst(text: string): string {
  return text.charAt(0).toLocaleUpperCase("fr") + text.slice(1);
}
