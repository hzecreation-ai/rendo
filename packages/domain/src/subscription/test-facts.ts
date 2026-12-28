import type { SubscriptionEntry, SubscriptionFacts, SubscriptionPayment } from "./subscription-status";

/** Outils des tests de l'abonnement : dates lisibles et registre construit ligne par ligne. */

/** Jour du calendrier écrit « AAAA-MM-JJ ». */
export const day = (isoDate: string): number => Date.parse(`${isoDate}T00:00:00Z`);

/** Instant dans la journée, à l'heure du Maroc (GMT toute l'année) : midi par défaut. */
export const at = (isoDate: string, time = "12:00"): Date => new Date(`${isoDate}T${time}:00Z`);

/** Date « AAAA-MM-JJ » d'un jour du calendrier, pour des échecs de test lisibles. */
export const iso = (value: number | null): string | null =>
  value === null ? null : new Date(value).toISOString().slice(0, 10);

/** Paiement « Avec visio » reçu un jour donné, noté le même jour sauf indication contraire. */
export function payment(
  number: number,
  months: 1 | 12,
  receivedOn: string,
  recordedOn: string = receivedOn,
): SubscriptionPayment {
  return {
    id: `entry-${number}`,
    number,
    kind: "PAYMENT",
    plan: "WITH_VIDEO",
    months,
    receivedOn: day(receivedOn),
    recordedAt: at(recordedOn),
    voidedAt: null,
  };
}

/** Le même paiement, « Sans visio ». */
export function paymentWithoutVideo(...args: Parameters<typeof payment>): SubscriptionPayment {
  return { ...payment(...args), plan: "WITHOUT_VIDEO" };
}

/** Visio activée en cours de période, un jour donné. */
export function videoActivated(number: number, recordedOn: string): SubscriptionEntry {
  return {
    id: `entry-${number}`,
    number,
    kind: "VIDEO_ACTIVATED",
    recordedAt: at(recordedOn),
    voidedAt: null,
  };
}

/** Prolongation notée un jour donné. */
export function extension(number: number, days: number, recordedOn: string): SubscriptionEntry {
  return {
    id: `entry-${number}`,
    number,
    kind: "EXTENSION",
    days,
    recordedAt: at(recordedOn),
    voidedAt: null,
  };
}

/** La même ligne, annulée. */
export function voided(entry: SubscriptionEntry, voidedOn: string): SubscriptionEntry {
  return { ...entry, voidedAt: at(voidedOn) };
}

/** Compte créé le 5 janvier 2027 (échéance de l'essai : 4 février 2027), abonnement ouvert depuis longtemps. */
export function facts(overrides: Partial<SubscriptionFacts> = {}): SubscriptionFacts {
  return {
    profileCreatedAt: at("2027-01-05"),
    startsOn: day("2026-12-01"),
    entries: [],
    isManuallySuspended: false,
    isDeletionRequested: false,
    ...overrides,
  };
}
