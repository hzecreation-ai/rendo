// Faits d'abonnement d'un professionnel (ticket 059-b, CA4 ; ADR 010, partie 2) : tout ce que lit le calcul de l'état et
// de l'échéance (`@rdv/domain`), et rien d'autre. Ni montant, ni note, ni motif : ils ne servent qu'à l'administration.
//
// Ne lit ni `Client` ni `Appointment`. L'appelant a déjà vérifié de quel professionnel il s'agit.
import {
  type CalendarDay,
  type SubscriptionFacts,
  type SubscriptionStatus,
  getSubscriptionStatus,
} from "@rdv/domain";
import type { DbClient } from "./client";
import type { Prisma, SubscriptionEntryKind, SubscriptionPlan } from "./generated/prisma/client";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ce qu'il faut pour lire les faits : le client de la base, ou une transaction en cours. */
export type SubscriptionFactsReader = Pick<DbClient, "professional">;

/** Ligne du registre, sans montant ni texte libre. */
export type SubscriptionEntryFacts = {
  id: string;
  /** Ordre dans lequel les lignes ont été notées. */
  number: number;
  recordedAt: Date;
  /** `null` si la ligne est valable. */
  voidedAt: Date | null;
} & (
  | {
      kind: "PAYMENT";
      plan: SubscriptionPlan;
      months: 1 | 12;
      /** Jour civil de réception : minuit UTC de ce jour, en millisecondes (`CalendarDay` de `@rdv/domain`). */
      receivedOn: number;
    }
  | { kind: "EXTENSION"; days: number }
  /** Visio activée en cours de période. */
  | { kind: "VIDEO_ACTIVATED" }
);

export type StoredSubscriptionFacts = {
  /** Enregistrement du profil : départ de l'essai. */
  createdAt: Date;
  /** Suppression du compte demandée ; `null` sinon. */
  deletionRequestedAt: Date | null;
  /** Toutes les lignes, annulées comprises, par numéro croissant. */
  entries: SubscriptionEntryFacts[];
  /** Suspension à la main en cours ; `null` sinon. */
  openSuspension: { id: string; suspendedAt: Date } | null;
};

type EntryRow = {
  id: string;
  number: number;
  kind: SubscriptionEntryKind;
  recordedAt: Date;
  voidedAt: Date | null;
  plan: SubscriptionPlan | null;
  months: number | null;
  receivedOn: Date | null;
  days: number | null;
};

/** Les contraintes de la base garantissent les champs de chaque genre ; une ligne incohérente arrête la lecture. */
function toEntryFacts(row: EntryRow): SubscriptionEntryFacts {
  const { id, number, recordedAt, voidedAt, plan, months, receivedOn, days } = row;
  const common = { id, number, recordedAt, voidedAt };
  if (row.kind === "PAYMENT" && plan !== null && (months === 1 || months === 12) && receivedOn !== null) {
    return { ...common, kind: "PAYMENT", plan, months, receivedOn: receivedOn.getTime() };
  }
  if (row.kind === "EXTENSION" && days !== null) {
    return { ...common, kind: "EXTENSION", days };
  }
  if (row.kind === "VIDEO_ACTIVATED") return { ...common, kind: "VIDEO_ACTIVATED" };
  throw new Error("Ligne du registre d'abonnement incohérente.");
}

/** Colonnes lues pour les faits d'un professionnel (interne au paquet : liste et fiche de l'administration). */
export const SUBSCRIPTION_FACTS_SELECT = {
  createdAt: true,
  deletionRequestedAt: true,
  subscriptionEntries: {
    orderBy: { number: "asc" },
    select: {
      id: true,
      number: true,
      kind: true,
      recordedAt: true,
      voidedAt: true,
      plan: true,
      months: true,
      receivedOn: true,
      days: true,
    },
  },
  // Une seule ouverte au plus (index unique partiel de la base).
  subscriptionSuspensions: { where: { liftedAt: null }, select: { id: true, suspendedAt: true } },
} satisfies Prisma.ProfessionalSelect;

/** Range une ligne lue avec `SUBSCRIPTION_FACTS_SELECT` (interne au paquet). */
export function toStoredSubscriptionFacts(
  row: Prisma.ProfessionalGetPayload<{ select: typeof SUBSCRIPTION_FACTS_SELECT }>,
): StoredSubscriptionFacts {
  return {
    createdAt: row.createdAt,
    deletionRequestedAt: row.deletionRequestedAt,
    entries: row.subscriptionEntries.map(toEntryFacts),
    openSuspension: row.subscriptionSuspensions[0] ?? null,
  };
}

/** Faits d'abonnement de `professionalId`, ou `null` s'il n'existe pas (ou plus). */
export async function loadSubscriptionFacts(
  db: SubscriptionFactsReader,
  professionalId: string,
): Promise<StoredSubscriptionFacts | null> {
  if (!UUID_PATTERN.test(professionalId)) return null;
  const professional = await db.professional.findUnique({
    where: { id: professionalId },
    select: SUBSCRIPTION_FACTS_SELECT,
  });
  return professional ? toStoredSubscriptionFacts(professional) : null;
}

/**
 * Ouverture de l'abonnement, telle que la rendent les réglages (`SubscriptionSettings` de `@rdv/domain` convient tel
 * quel). Pas ouvert : aucune date ne ferme rien ; seules comptent la suspension à la main et la suppression.
 */
export type SubscriptionOpening = { isOpen: true; startsOn: CalendarDay } | { isOpen: false };

/** Assemble ce que lit le calcul de `@rdv/domain`. Seul endroit qui le fait (ticket 059-e). */
export function toSubscriptionFacts(
  stored: StoredSubscriptionFacts,
  opening: SubscriptionOpening,
): SubscriptionFacts {
  return {
    profileCreatedAt: stored.createdAt,
    startsOn: opening.isOpen ? opening.startsOn : null,
    entries: stored.entries,
    isManuallySuspended: stored.openSuspension !== null,
    isDeletionRequested: stored.deletionRequestedAt !== null,
  };
}

/**
 * Abonnement de `professionalId` calculé à l'instant `now` (ticket 059-e, CA4), ou `null` s'il n'existe pas (ou plus).
 * Dans une transaction qui tient le verrou des réservations, l'état est celui qu'elle peut appliquer.
 */
export async function getProfessionalSubscription(
  db: SubscriptionFactsReader,
  professionalId: string,
  opening: SubscriptionOpening,
  now: Date,
): Promise<SubscriptionStatus | null> {
  const stored = await loadSubscriptionFacts(db, professionalId);
  return stored ? getSubscriptionStatus(toSubscriptionFacts(stored, opening), now) : null;
}
