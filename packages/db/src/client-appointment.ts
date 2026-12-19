// Le rendez-vous vu et géré par le client, sans compte (écran C4, ticket 021-e ; réponses au rappel, ticket 021-d ;
// architecture, parties 6.1 et 9.3).
//
// Exception au cloisonnement (ticket 002, CA4), du même type que `findAccessLink…` : aucune session ici. Le lien
// personnel `MANAGE` (dont seul le hash est gardé, ticket 021-b) vaut autorisation pour **son** rendez-vous ; la
// réponse au rappel (021-d) est reliée au rendez-vous par l'identifiant du message WhatsApp. Rien n'est renvoyé du
// client (ni nom, ni numéro), ni le numéro du professionnel (ticket 009, CA6 ter).
import {
  checkVideoAccess,
  handleReminderReply,
  isAccessLinkValid,
  type ReminderReply,
  type ReminderReplyIgnoredReason,
} from "@rdv/domain";
import { type CreatedAccessLink, createAccessLinkForJob } from "./access-links";
import type { DbClient } from "./client";
import type { AppointmentMode, AppointmentStatus, CancelledBy, Theme } from "./generated/prisma/client";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ce que C4 montre d'un rendez-vous et de son professionnel. */
export type ManagedAppointment = {
  appointmentId: string;
  startsAt: Date;
  endsAt: Date;
  mode: AppointmentMode;
  /** Statut enregistré (le statut « passé » est calculé par l'écran, `getEffectiveStatus`). */
  status: AppointmentStatus;
  cancelledBy: CancelledBy | null;
  professional: {
    displayName: string;
    profession: string;
    slug: string;
    timeZone: string;
    theme: Theme;
  };
};

/**
 * Rendez-vous d'un lien `MANAGE` encore valide, ou `null` : lien inconnu, expiré, d'un autre usage, ou professionnel
 * en cours de suppression (la page ne dit pas lequel, ticket 021-b, CA3). `tokenHash` est le hash du jeton reçu
 * (`hashAccessToken`), jamais le jeton lui-même.
 *
 * `purpose` (ticket 022-c) : `JOIN_VIDEO` pour l'écran C5 « Visio » (`/visio/{jeton}`), qui montre le même en-tête du
 * professionnel et la même heure que C4 ; un lien n'ouvre jamais que la page de son propre usage.
 */
export async function findManagedAppointment(
  db: DbClient,
  tokenHash: string,
  now: Date,
  purpose: "MANAGE" | "JOIN_VIDEO" = "MANAGE",
): Promise<ManagedAppointment | null> {
  const link = await db.accessLink.findUnique({
    where: { tokenHash },
    select: {
      purpose: true,
      expiresAt: true,
      appointment: {
        select: {
          id: true,
          startsAt: true,
          endsAt: true,
          mode: true,
          status: true,
          cancelledBy: true,
          professional: {
            select: {
              displayName: true,
              profession: true,
              slug: true,
              timeZone: true,
              theme: true,
              deletionRequestedAt: true,
            },
          },
        },
      },
    },
  });
  if (!link || link.purpose !== purpose || !isAccessLinkValid(link.expiresAt, now)) return null;
  const { appointment } = link;
  const { deletionRequestedAt, ...professional } = appointment.professional;
  if (deletionRequestedAt !== null) return null;
  return {
    appointmentId: appointment.id,
    startsAt: appointment.startsAt,
    endsAt: appointment.endsAt,
    mode: appointment.mode,
    status: appointment.status,
    cancelledBy: appointment.cancelledBy,
    professional,
  };
}

/** Effet d'une réponse du client (« Je confirme » ou « J'annule »), sur C4 ou dans WhatsApp. */
export type ClientReplyResult =
  /** Écrit ; `appointmentId` et `professionalId` servent à prévenir le professionnel (ticket 024). */
  | { kind: "APPLIED"; status: "CONFIRMED" | "CANCELLED"; appointmentId: string; professionalId: string }
  /** Rien n'a changé ; `status` et `cancelledBy` disent l'état trouvé (pour le message à montrer). */
  | {
      kind: "IGNORED";
      reason: ReminderReplyIgnoredReason;
      status: AppointmentStatus;
      cancelledBy: CancelledBy | null;
    }
  | { kind: "NOT_FOUND" };

/** Nombre d'essais quand un autre envoi a changé le rendez-vous entre la lecture et l'écriture. */
export const MAX_REPLY_ATTEMPTS = 3;

/**
 * **Seule fonction « réponse du client »** (ticket 021-e, CA3 ; partagée avec le ticket 021-d) : « Je confirme »
 * → `CONFIRMED` (`confirmedAt`) ; « J'annule » → `CANCELLED` par le client, rappels encore prévus `SKIPPED`, créneau
 * de nouveau libre (un rendez-vous annulé n'occupe plus son créneau). Les règles sont celles de
 * `handleReminderReply` (`@rdv/domain`) : rendez-vous annulé ou commencé → rien ne change ; deux envois ne font
 * l'effet qu'une fois. Aucun message n'est envoyé au client.
 *
 * Réservée aux appelants qui ont déjà prouvé leur droit sur ce rendez-vous : lien personnel valide
 * (`applyClientReplyByAccessLink`) ou réponse WhatsApp reliée à son rappel (021-d).
 *
 * L'écriture n'a lieu que si le statut lu n'a pas changé entre-temps ; sinon la décision est reprise sur le
 * nouvel état (un « J'annule » et un « Je confirme » simultanés ne s'écrasent pas).
 */
export async function applyClientReply(
  db: DbClient,
  appointmentId: string,
  reply: ReminderReply,
  now: Date,
): Promise<ClientReplyResult> {
  if (!UUID_PATTERN.test(appointmentId)) return { kind: "NOT_FOUND" };
  for (let attempt = 1; attempt <= MAX_REPLY_ATTEMPTS; attempt += 1) {
    const result = await db.$transaction((tx) => writeClientReply(tx, appointmentId, reply, now));
    if (result) return result;
  }
  throw new Error("Réponse du client : le rendez-vous change sans cesse, abandon.");
}

/** Accès dont `writeClientReply` a besoin : une transaction déjà ouverte. */
export type ClientReplyTransaction = Pick<DbClient, "appointment" | "reminder">;

/**
 * Cœur de `applyClientReply`, dans une transaction déjà ouverte (partagé avec le webhook WhatsApp, ticket 021-d) :
 * lit le rendez-vous, décide (`handleReminderReply`) et écrit. Rend `null` si un autre envoi a changé le statut
 * entre la lecture et l'écriture : l'appelant recommence dans une nouvelle transaction.
 */
export async function writeClientReply(
  tx: ClientReplyTransaction,
  appointmentId: string,
  reply: ReminderReply,
  now: Date,
): Promise<ClientReplyResult | null> {
  const appointment = await tx.appointment.findUnique({
    where: { id: appointmentId },
    select: {
      status: true,
      startsAt: true,
      endsAt: true,
      cancelledBy: true,
      professionalId: true,
      reminders: { select: { kind: true, status: true } },
    },
  });
  if (!appointment) return { kind: "NOT_FOUND" };
  const outcome = handleReminderReply(appointment, reply, now, appointment.reminders);
  if (!outcome.isApplied) {
    return {
      kind: "IGNORED",
      reason: outcome.reason,
      status: appointment.status,
      cancelledBy: appointment.cancelledBy,
    };
  }
  const data =
    outcome.status === "CONFIRMED"
      ? { status: "CONFIRMED" as const, confirmedAt: outcome.confirmedAt }
      : {
          status: "CANCELLED" as const,
          cancelledAt: outcome.cancellation.cancelledAt,
          cancelledBy: outcome.cancellation.cancelledBy,
        };
  const { count } = await tx.appointment.updateMany({
    where: { id: appointmentId, status: appointment.status },
    data,
  });
  // Changé par un autre envoi depuis la lecture : on relit et on décide à nouveau.
  if (count === 0) return null;
  if (outcome.status === "CANCELLED" && outcome.cancellation.remindersToSkip.length > 0) {
    await tx.reminder.updateMany({
      where: {
        appointmentId,
        kind: { in: outcome.cancellation.remindersToSkip },
        status: "PLANNED",
      },
      data: { status: "SKIPPED" },
    });
  }
  return {
    kind: "APPLIED",
    status: outcome.status,
    appointmentId,
    professionalId: appointment.professionalId,
  };
}

/**
 * Réponse du client depuis l'écran C4 (ticket 021-e) : même effet que le bouton du rappel (`applyClientReply`),
 * pour le rendez-vous du lien `MANAGE` encore valide. Lien inconnu, expiré, d'un autre usage ou professionnel en
 * cours de suppression → `NOT_FOUND`, rien n'est écrit.
 */
export async function applyClientReplyByAccessLink(
  db: DbClient,
  tokenHash: string,
  reply: ReminderReply,
  now: Date,
): Promise<ClientReplyResult> {
  const managed = await findManagedAppointment(db, tokenHash, now);
  if (!managed) return { kind: "NOT_FOUND" };
  return applyClientReply(db, managed.appointmentId, reply, now);
}

/** Nombre de liens `JOIN_VIDEO` au plus par rendez-vous (rappels compris) : borne les lignes créées depuis C4. */
export const MAX_JOIN_VIDEO_LINKS_PER_APPOINTMENT = 30;

/**
 * « Rejoindre la visio » depuis l'écran C4 (ticket 022-d) : la page C4 n'a que le lien `MANAGE` ; l'écran C5 n'ouvre
 * qu'un lien `JOIN_VIDEO` (ticket 022-c). On crée donc, pour **le même** rendez-vous, un nouveau lien `JOIN_VIDEO`
 * (même expiration : fin + 30 min, ticket 021-b) et on rend son jeton en clair, une seule fois, pour l'adresse
 * `/visio/{jeton}`. Le lien `MANAGE` vaut déjà autorisation sur ce rendez-vous (il permet de l'annuler).
 *
 * Refus (`null`, rien n'est écrit) : lien inconnu, expiré, d'un autre usage ou professionnel en cours de suppression ;
 * rendez-vous sur place ou annulé ; fenêtre d'accès pas encore ouverte ou fermée (`checkVideoAccess`, ticket 004) ;
 * déjà `MAX_JOIN_VIDEO_LINKS_PER_APPOINTMENT` liens `JOIN_VIDEO` pour ce rendez-vous (appuis répétés). L'interrupteur
 * `VIDEO_VISIBLE` est lu par l'appelant.
 */
export async function createJoinVideoLinkFromManageLink(
  db: DbClient,
  manageTokenHash: string,
  now: Date,
): Promise<CreatedAccessLink | null> {
  const managed = await findManagedAppointment(db, manageTokenHash, now);
  return managed ? createJoinVideoLinkForVerifiedAppointment(db, managed, now) : null;
}

/**
 * Cœur de « Rejoindre la visio », pour un rendez-vous dont l'appelant a **déjà prouvé** le droit : lien `MANAGE`
 * valide (`createJoinVideoLinkFromManageLink`) ou compte client relié par son numéro prouvé (ticket 027-b,
 * `forClientAccount(…).createJoinVideoLink`). Mêmes refus : rendez-vous sur place ou annulé, fenêtre fermée, plafond
 * des liens atteint.
 */
export async function createJoinVideoLinkForVerifiedAppointment(
  db: DbClient,
  managed: Pick<ManagedAppointment, "appointmentId" | "startsAt" | "endsAt" | "mode" | "status">,
  now: Date,
): Promise<CreatedAccessLink | null> {
  if (!checkVideoAccess(managed, now).isOpen) return null;
  const { appointmentId } = managed;
  // Revue + QA, B1 : la ligne du rendez-vous est verrouillée (`FOR UPDATE`) avant de compter, pour que des appuis
  // simultanés passent l'un après l'autre et que le plafond tienne.
  return db.$transaction(async (tx): Promise<CreatedAccessLink | null> => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Appointment" WHERE "id" = ${appointmentId}::uuid FOR UPDATE`;
    if (locked.length === 0) return null;
    const existing = await tx.accessLink.count({ where: { appointmentId, purpose: "JOIN_VIDEO" } });
    if (existing >= MAX_JOIN_VIDEO_LINKS_PER_APPOINTMENT) return null;
    return createAccessLinkForJob(tx, appointmentId, "JOIN_VIDEO");
  });
}
