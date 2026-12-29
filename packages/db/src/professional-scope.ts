// Couche d'accès « par professionnel » (architecture, partie 9.3 ; ticket 002, CA4).
//
// Toute lecture ou écriture des données d'un professionnel passe par `forProfessional(db, professionalId)`,
// où `professionalId` vient de la session (jamais d'un paramètre envoyé par le navigateur). Chaque requête
// ci-dessous filtre sur cet identifiant : un professionnel ne peut ni lire ni modifier les données d'un autre.
// Un identifiant d'un autre professionnel se comporte exactement comme un identifiant inexistant
// (`null` en lecture, `RecordNotFoundError` en écriture), pour ne rien révéler.
//
// Les tickets suivants ajoutent ici les fonctions dont ils ont besoin, avec le même filtre et le même test
// « A ne voit ni ne modifie rien de B ». Les rares fonctions sans ce filtre (tâche planifiée, webhooks)
// vivront dans des fichiers à part, nommés comme tels.
import {
  type ClientActivity,
  type ClientTotals,
  type InstantPeriod,
  type ProCancellationRefusal,
  decideProCancellation,
  isBookingOpen,
  isVideoBookingOpen,
  selectReminderTemplate,
} from "@rdv/domain";
import { getAppointmentLocale } from "./appointment-locale";
import { findProvenPhoneOwnerId } from "./client-account";
import type { DbClient } from "./client";
import {
  BookingClosedError,
  BookingKeyTakenError,
  RecordNotFoundError,
  SlotTakenError,
  UpcomingAppointmentsChangedError,
  VideoBookingClosedError,
  isSlotOverlapError,
  isUniqueViolationError,
  translateSlotOverlap,
} from "./errors";
import type {
  Appointment,
  AppointmentMode,
  AppointmentStatus,
  CancelledBy,
  Client,
  Locale,
  Prisma,
  Professional,
  ReminderKind,
  ReminderStatus,
  Theme,
  WeeklyAvailability,
} from "./generated/prisma/client";
import { type SubscriptionOpening, getProfessionalSubscription } from "./subscription-facts";
import { retryOnTransactionConflict } from "./transaction-retry";
import {
  VIDEO_ROOM_APPOINTMENT_SELECT,
  type VideoRoomAppointment,
  toVideoRoomAppointment,
} from "./video-room";

/**
 * Premier nombre du verrou consultatif des réservations (BUG-004) ; le second est tiré de l'identifiant du
 * professionnel. Valeur arbitraire, propre à ce verrou, pour ne croiser aucun autre verrou consultatif.
 *
 * Exporté pour `@rdv/db` seulement : ce qui ferme les réservations (suspension, registre de l'abonnement) prend le
 * même verrou, pour passer avant ou après une réservation, jamais pendant (tickets 059-e et 059-f).
 */
export const BOOKING_LOCK_NAMESPACE = 15_004;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ce que le professionnel peut corriger dans son profil ; le lien (`slug`) ne change jamais (partie 5.5). */
export type ProfessionalProfileChanges = {
  displayName?: string;
  profession?: string;
  timeZone?: string;
  appointmentDurationMin?: number;
  theme?: Theme;
  locale?: Locale;
};

export type NewWeeklyAvailability = {
  weekday: number;
  startLocal: string;
  endLocal: string;
  mode: AppointmentMode;
};

export type ClientIdentity = {
  displayName: string;
  phoneE164: string;
};

export type NewAppointment = {
  clientId: string;
  /** Nom donné pour ce rendez-vous (1 à 60 caractères) ; la fiche du client garde le sien. */
  bookedName: string;
  startsAt: Date;
  endsAt: Date;
  mode: AppointmentMode;
};

/** Rappel planifié à la réservation (calculé par `@rdv/domain`). */
export type NewBookingReminder = {
  kind: ReminderKind;
  status: ReminderStatus;
  dueAt: Date;
  templateName: string;
  locale: Locale;
};

/** Réservation faite par un client sur C2 (ticket 015) : déjà vérifiée par l'appelant. */
export type NewBooking = {
  /** Nom tapé (gardé sur le rendez-vous ; donne aussi son nom à une fiche nouvelle). */
  bookedName: string;
  phoneE164: string;
  startsAt: Date;
  endsAt: Date;
  mode: AppointmentMode;
  /** Clé de réservation tirée au rendu de C2 (UUID). */
  bookingKey: string;
  reminders: readonly NewBookingReminder[];
};

/** Rendez-vous retrouvé par sa clé de réservation : de quoi reconnaître un double envoi. */
export type BookingByKey = { appointmentId: string; phoneE164: string };

/** Nouveau statut et instants associés ; les transitions permises sont décidées dans `@rdv/domain`. */
export type AppointmentStatusChange = {
  status: AppointmentStatus;
  confirmedAt?: Date | null;
  cancelledAt?: Date | null;
  cancelledBy?: CancelledBy | null;
};

/** Période [from, to) sur l'heure de début des rendez-vous. */
export type InstantRange = { from?: Date; to?: Date };

/**
 * Rendez-vous tel que l'agenda le lit (ticket 016-a ; ADR 008, point 4) : champs limités, jamais le numéro de
 * téléphone. `displayName` est le nom de la personne attendue, fourni par `agendaDisplayNameOf` seulement.
 */
export type AgendaAppointment = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  mode: AppointmentMode;
  status: AppointmentStatus;
  cancelledBy: CancelledBy | null;
  createdAt: Date;
  displayName: string;
  /** Au moins un message WhatsApp de ce rendez-vous est `FAILED` (étiquette « Message en échec », ticket 021-f). */
  hasFailedMessage: boolean;
};

/** Un message WhatsApp d'un rendez-vous, tel que la carte « Messages WhatsApp » de P6 le montre (ticket 021-f). */
export type ProAppointmentMessage = {
  kind: ReminderKind;
  status: ReminderStatus;
  dueAt: Date;
  sentAt: Date | null;
  /** Cause d'un échec (`NOT_ON_WHATSAPP`, code de Meta…) ; jamais montrée telle quelle. */
  errorCode: string | null;
};

/**
 * Rendez-vous tel que l'écran P6 le montre à son professionnel (ticket 018) : celui de l'agenda, plus le numéro du
 * client (CA5 : en entier, pour son professionnel seulement), l'instant de l'annulation, la fiche du client, la
 * langue du rendez-vous ; et (ticket 021-f) l'instant de la confirmation et ses messages WhatsApp.
 */
export type ProAppointmentDetail = AgendaAppointment & {
  cancelledAt: Date | null;
  confirmedAt: Date | null;
  clientId: string;
  phoneE164: string;
  /** Langue du rendez-vous (`getAppointmentLocale`) ; `null` si elle est inconnue. */
  locale: Locale | null;
  /** Messages enregistrés, dans l'ordre de la base (l'écran les range avec `sortProMessages`). */
  messages: ProAppointmentMessage[];
};

/**
 * Issue d'une annulation demandée sur P6 : `CANCELLED` (faite maintenant), une raison de refus de `@rdv/domain`
 * (`ALREADY_CANCELLED_BY_PROFESSIONAL` pour un double envoi), ou `NOT_FOUND` (inconnu, ou d'un autre professionnel).
 */
export type ProCancellationOutcome = "CANCELLED" | ProCancellationRefusal | "NOT_FOUND";

/** Rendez-vous d'une ligne de la fiche P8 (ticket 019) : `bookedName` brut, comparé au nom de la fiche à l'écran. */
export type ClientAppointment = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  mode: AppointmentMode;
  status: AppointmentStatus;
  cancelledBy: CancelledBy | null;
  bookedName: string;
};

/** Trois nombres de la fiche P8 (ticket 019). */
export type ClientAppointmentCounts = { upcoming: number; past: number; cancelled: number };

/** Ce que dit l'encadré « Supprimer votre compte ? » de P11 (ticket 036, CA1), lu à son ouverture. */
export type AccountDeletionSummary = {
  /** Rendez-vous non annulés qui n'ont pas commencé : ceux que le « Oui » annulera. */
  upcomingCount: number;
  /** Début du plus proche d'entre eux (`deleteConfirm.soon`), ou `null`. */
  nextUpcomingStartsAt: Date | null;
  /** Fiches clients effacées avec le compte. */
  clientCount: number;
};

/** Issue du premier temps de la suppression du compte (ticket 036, CA2). */
export type AccountDeletionRequestOutcome = {
  /** Rendez-vous annulés par cette demande (0 au second envoi d'un double appui). */
  cancelledCount: number;
  /** Messages d'annulation planifiés par cette demande. */
  plannedMessageCount: number;
  /** La demande avait déjà été faite (double envoi) : rien de plus n'a été annulé. */
  wasAlreadyRequested: boolean;
};

const CLIENT_APPOINTMENT_SELECT = {
  id: true,
  startsAt: true,
  endsAt: true,
  mode: true,
  status: true,
  cancelledBy: true,
  bookedName: true,
} as const;

/** Ligne lue par `countAppointmentTotals`. */
type TotalsRow = {
  thisCount: number;
  thisUpcoming: number;
  thisCancelled: number;
  lastCount: number;
  lastUpcoming: number;
  lastCancelled: number;
  allCount: number;
  allUpcoming: number;
  allCancelled: number;
};

/** Colonnes lues pour l'agenda : celles d'`AgendaAppointment`, plus ce qu'il faut pour le nom affiché. */
const AGENDA_APPOINTMENT_SELECT = {
  id: true,
  startsAt: true,
  endsAt: true,
  mode: true,
  status: true,
  cancelledBy: true,
  createdAt: true,
  bookedName: true,
  // Un seul message en échec suffit à l'étiquette (ticket 021-f).
  reminders: { where: { status: "FAILED" as const }, select: { status: true }, take: 1 },
} as const;

type AgendaAppointmentRow = Omit<AgendaAppointment, "displayName" | "hasFailedMessage"> & {
  bookedName: string;
  reminders: readonly { status: ReminderStatus }[];
};

/**
 * Nom affiché d'un rendez-vous dans l'agenda : **seule** fonction qui le choisit (ticket 016-a, CA3 ; S-037).
 * La règle est le nom tapé pour ce rendez-vous (`Appointment.bookedName`, ticket 015), jamais le nom de la fiche
 * du client (`Client.displayName`), qui garde le premier nom donné.
 */
function agendaDisplayNameOf(row: AgendaAppointmentRow): string {
  return row.bookedName;
}

function toAgendaAppointment(row: AgendaAppointmentRow): AgendaAppointment {
  const { id, startsAt, endsAt, mode, status, cancelledBy, createdAt, reminders } = row;
  return {
    id,
    startsAt,
    endsAt,
    mode,
    status,
    cancelledBy,
    createdAt,
    displayName: agendaDisplayNameOf(row),
    hasFailedMessage: reminders.some((reminder) => reminder.status === "FAILED"),
  };
}

/** Rendez-vous non annulé (même définition que la contrainte anti-chevauchement). */
const ACTIVE = { status: { not: "CANCELLED" as const } };

/** Identifiant valide (UUID) ; sinon rien ne peut lui appartenir. */
function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

/** Durée maximale de la transaction du premier temps de la suppression du compte (ticket 036). */
const ACCOUNT_DELETION_TRANSACTION_TIMEOUT_MS = 30_000;

/**
 * Annule, pour la suppression du compte (ticket 036, CA2), chaque rendez-vous de ce professionnel qui n'a pas commencé
 * à `now`, avec la règle de P6 (`decideProCancellation`). Appelée dans la transaction de `requestAccountDeletion`,
 * après le verrou des réservations et celui du professionnel. Les rendez-vous sont verrouillés (`FOR UPDATE`) avant
 * que leurs messages ne soient touchés.
 */
async function cancelUpcomingForDeletion(
  tx: Prisma.TransactionClient,
  professionalId: string,
  professionalLocale: Locale,
  now: Date,
): Promise<{ cancelledCount: number; plannedMessageCount: number }> {
  const lockedIds = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Appointment"
    WHERE "professionalId" = ${professionalId}::uuid AND "status" <> 'CANCELLED' AND "startsAt" > ${now}
    ORDER BY "id"
    FOR UPDATE`;
  if (lockedIds.length === 0) return { cancelledCount: 0, plannedMessageCount: 0 };

  const appointments = await tx.appointment.findMany({
    where: { id: { in: lockedIds.map((row) => row.id) }, professionalId },
    select: {
      id: true,
      status: true,
      startsAt: true,
      endsAt: true,
      mode: true,
      cancelledBy: true,
      reminders: { select: { kind: true, status: true, locale: true } },
    },
  });

  const cancelledIds: string[] = [];
  const toSkip: { appointmentId: string; kinds: ReminderKind[] }[] = [];
  const messages: {
    appointmentId: string;
    kind: ReminderKind;
    status: ReminderStatus;
    dueAt: Date;
    templateName: string;
    locale: Locale;
  }[] = [];
  for (const appointment of appointments) {
    const decision = decideProCancellation(appointment, now, appointment.reminders);
    if (!decision.isAllowed) continue;
    const { plan } = decision;
    cancelledIds.push(appointment.id);
    if (plan.remindersToSkip.length > 0)
      toSkip.push({ appointmentId: appointment.id, kinds: plan.remindersToSkip });
    if (plan.cancellationMessage) {
      // Langue du rendez-vous : celle du rappel de la veille (même règle que `getAppointmentLocale`).
      const locale =
        appointment.reminders.find((reminder) => reminder.kind === "DAY_BEFORE")?.locale ??
        professionalLocale;
      const { kind, dueAt, status } = plan.cancellationMessage;
      const { templateName } = selectReminderTemplate({ kind, mode: appointment.mode, locale });
      messages.push({ appointmentId: appointment.id, kind, status, dueAt, templateName, locale });
    }
  }

  if (cancelledIds.length > 0) {
    await tx.appointment.updateMany({
      where: { id: { in: cancelledIds }, professionalId },
      data: { status: "CANCELLED", cancelledBy: "PROFESSIONAL", cancelledAt: now },
    });
  }
  for (const { appointmentId, kinds } of toSkip) {
    await tx.reminder.updateMany({
      where: { appointmentId, kind: { in: kinds }, status: "PLANNED" },
      data: { status: "SKIPPED" },
    });
  }
  if (messages.length > 0) {
    await tx.reminder.createMany({ data: messages, skipDuplicates: true });
  }
  return { cancelledCount: cancelledIds.length, plannedMessageCount: messages.length };
}

/** Retrouve le professionnel lié à un compte de connexion (après lecture de la session). */
export async function findProfessionalByUserId(db: DbClient, userId: string): Promise<Professional | null> {
  if (!isUuid(userId)) {
    return null;
  }
  return db.professional.findUnique({ where: { userId } });
}

/**
 * Accès aux données d'UN professionnel. `professionalId` doit venir de la session du professionnel
 * connecté (ou du lien de réservation, pour les pages publiques).
 */
export function forProfessional(db: DbClient, professionalId: string) {
  if (!isUuid(professionalId)) {
    throw new Error("Identifiant de professionnel invalide.");
  }
  const owned = { professionalId };

  /** Lève `RecordNotFoundError` si aucune ligne de ce professionnel n'a été touchée. */
  function ensureTouched(count: number, entity: string): void {
    if (count === 0) {
      throw new RecordNotFoundError(entity);
    }
  }

  return {
    professionalId,

    // --- Profil -------------------------------------------------------------------------------------

    getProfile(): Promise<Professional | null> {
      return db.professional.findUnique({ where: { id: professionalId } });
    },

    async updateProfile(changes: ProfessionalProfileChanges): Promise<Professional> {
      const { displayName, profession, timeZone, appointmentDurationMin, theme, locale } = changes;
      const { count } = await db.professional.updateMany({
        where: { id: professionalId },
        data: { displayName, profession, timeZone, appointmentDurationMin, theme, locale },
      });
      ensureTouched(count, "Professionnel");
      return db.professional.findUniqueOrThrow({ where: { id: professionalId } });
    },

    /**
     * Lien de réservation **à montrer au professionnel** (P4, P9, P11) : le fige pour toujours et le rend, en une
     * seule instruction (ticket 060). Un écran ne montre jamais le lien lu par la garde : il pourrait encore changer.
     */
    async freezeSlug(): Promise<string> {
      const [frozen] = await db.professional.updateManyAndReturn({
        where: { id: professionalId, isSlugFollowingName: true },
        data: { isSlugFollowingName: false },
        select: { slug: true },
      });
      if (frozen) return frozen.slug;
      // Déjà figé : rien à écrire, le lien lu est définitif.
      const professional = await db.professional.findUnique({
        where: { id: professionalId },
        select: { slug: true },
      });
      if (!professional) throw new RecordNotFoundError("Professionnel");
      return professional.slug;
    },

    // --- Plages hebdomadaires -----------------------------------------------------------------------

    listWeeklyAvailabilities(): Promise<WeeklyAvailability[]> {
      return db.weeklyAvailability.findMany({
        where: owned,
        orderBy: [{ weekday: "asc" }, { startLocal: "asc" }],
      });
    },

    /** Ajoute une plage et fige le lien, comme `replaceWeeklySchedule` (ticket 060). */
    createWeeklyAvailability(availability: NewWeeklyAvailability): Promise<WeeklyAvailability> {
      // Champs recopiés un à un : un champ en trop (id, professionalId…) n'atteint jamais la base.
      const { weekday, startLocal, endLocal, mode } = availability;
      return db.$transaction(async (tx) => {
        await tx.professional.updateMany({
          where: { id: professionalId },
          data: { isSlugFollowingName: false },
        });
        return tx.weeklyAvailability.create({
          data: { weekday, startLocal, endLocal, mode, professionalId },
        });
      });
    },

    /**
     * Écran P3 « Vos créneaux » (ticket 010) : remplace **toute** la semaine type et la durée d'un rendez-vous, en
     * une seule transaction (jamais une semaine à moitié enregistrée). Les rendez-vous déjà pris ne sont pas
     * touchés : ils gardent leurs heures et leur mode (CA3). Plages déjà vérifiées par `@rdv/domain`.
     */
    async replaceWeeklySchedule(schedule: {
      appointmentDurationMin: number;
      availabilities: readonly NewWeeklyAvailability[];
    }): Promise<void> {
      const data = schedule.availabilities.map(({ weekday, startLocal, endLocal, mode }) => ({
        weekday,
        startLocal,
        endLocal,
        mode,
        professionalId,
      }));
      await db.$transaction(async (tx) => {
        const { count } = await tx.professional.updateMany({
          where: { id: professionalId },
          // Premiers créneaux : le lien ne suit plus le nom (ticket 060).
          data: { appointmentDurationMin: schedule.appointmentDurationMin, isSlugFollowingName: false },
        });
        ensureTouched(count, "Professionnel");
        await tx.weeklyAvailability.deleteMany({ where: owned });
        if (data.length > 0) await tx.weeklyAvailability.createMany({ data });
      });
    },

    async deleteWeeklyAvailability(availabilityId: string): Promise<void> {
      if (!isUuid(availabilityId)) {
        throw new RecordNotFoundError("Plage");
      }
      const { count } = await db.weeklyAvailability.deleteMany({ where: { id: availabilityId, ...owned } });
      ensureTouched(count, "Plage");
    },

    // --- Clients ------------------------------------------------------------------------------------

    listClients(): Promise<Client[]> {
      return db.client.findMany({ where: owned, orderBy: { displayName: "asc" } });
    },

    getClient(clientId: string): Promise<Client | null> {
      if (!isUuid(clientId)) {
        return Promise.resolve(null);
      }
      return db.client.findFirst({ where: { id: clientId, ...owned } });
    },

    /**
     * Fiche du client chez ce professionnel, retrouvée par son numéro, sinon créée (architecture, 6.1).
     * Une fiche existante garde son nom.
     *
     * `upsert` n'est pas atomique ici (Prisma lit, puis insère) : si plusieurs appels créent la même
     * fiche en même temps, un seul insère et les autres butent sur l'unicité (`professionalId`,
     * `phoneE164`). Ceux-là relisent alors la fiche créée par le premier et la renvoient (BUG-001).
     */
    async findOrCreateClient(identity: ClientIdentity): Promise<Client> {
      const { displayName, phoneE164 } = identity;
      const where = { professionalId_phoneE164: { professionalId, phoneE164 } };
      // Ticket 027-a, CA3 : une fiche de ce numéro est reliée au compte qui l'a **prouvé** par un code WhatsApp
      // (`client-account.ts`, seule règle de rattachement). Une course avec la preuve est rattrapée à la session.
      const userId = (await findProvenPhoneOwnerId(db, phoneE164)) ?? undefined;
      try {
        return await db.client.upsert({
          where,
          create: { displayName, phoneE164, professionalId, userId },
          update: userId ? { userId } : {},
        });
      } catch (error) {
        if (!isUniqueViolationError(error)) {
          throw error;
        }
        const existing = await db.client.findUnique({ where });
        if (!existing) {
          throw error;
        }
        return existing;
      }
    },

    /**
     * Supprime la fiche et, en cascade, tous ses rendez-vous (annulés compris), leurs messages (`Reminder`) et
     * leurs liens personnels (`AccessLink`) : une seule instruction `DELETE`, dans une transaction (partie 5.5 ;
     * ticket 035, CA2 et CA3). Aucun message n'est envoyé ; les rendez-vous à venir disparaissent, leurs créneaux
     * redeviennent libres. Les `UsageEvent` restent (aucune clé étrangère) ; le compte du client (`User`), s'il
     * existe, n'est pas touché : seul le lien avec ce professionnel disparaît avec la fiche.
     *
     * Le verrou des réservations de ce professionnel (BUG-004) est pris d'abord : une réservation du même client au
     * même moment passe avant (son rendez-vous est effacé avec la fiche) ou après (elle crée une fiche neuve, sans
     * historique, CA6). Un message en cours d'envoi par la tâche planifiée tient la ligne du rendez-vous : la
     * suppression l'attend ; un message pas encore pris n'est jamais envoyé.
     *
     * Rend le nom de la fiche supprimée (message de P7). `RecordNotFoundError` si la fiche est inconnue, déjà
     * supprimée (double envoi : un seul effet) ou d'un autre professionnel (CA4).
     *
     * `shownUpcoming` (ticket 048) : nombre de rendez-vous à venir annoncé par l'encadré de confirmation. Il est
     * recompté sous le verrou, dans la même transaction (non annulés, début après `now`, comme
     * `countClientAppointments`) ; s'il a augmenté (une réservation est arrivée entre l'affichage et « Oui »), rien
     * n'est supprimé : `UpcomingAppointmentsChangedError`. Un rendez-vous devenu passé ou annulé entre-temps fait
     * baisser le nombre et ne bloque pas.
     */
    async deleteClient(
      clientId: string,
      shownUpcoming?: { count: number; now: Date },
    ): Promise<{ displayName: string }> {
      if (!isUuid(clientId)) {
        throw new RecordNotFoundError("Client");
      }
      const deleted = await retryOnTransactionConflict(() =>
        db.$transaction(async (tx) => {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(${BOOKING_LOCK_NAMESPACE}::int, hashtext(${professionalId}::text))`;
          if (shownUpcoming) {
            const [row] = await tx.$queryRaw<{ upcoming: number }[]>`
              SELECT count(*)::int AS "upcoming"
              FROM "Appointment"
              WHERE "professionalId" = ${professionalId}::uuid AND "clientId" = ${clientId}::uuid
                AND "status" <> 'CANCELLED' AND "startsAt" > ${shownUpcoming.now}`;
            if ((row?.upcoming ?? 0) > shownUpcoming.count) {
              throw new UpcomingAppointmentsChangedError();
            }
          }
          return tx.$queryRaw<{ displayName: string }[]>`
            DELETE FROM "Client"
            WHERE "id" = ${clientId}::uuid AND "professionalId" = ${professionalId}::uuid
            RETURNING "displayName"`;
        }),
      );
      const row = deleted[0];
      ensureTouched(row ? 1 : 0, "Client");
      return { displayName: row?.displayName ?? "" };
    },

    // --- Suppression du compte (ticket 036) ------------------------------------------------------------

    /**
     * Nombres de l'encadré de confirmation de P11 (CA1) : rendez-vous à venir (non annulés, début après `now`, comme
     * `countClientAppointments`), début du plus proche, nombre de fiches clients. En une requête.
     */
    async getAccountDeletionSummary(now: Date): Promise<AccountDeletionSummary> {
      const [row] = await db.$queryRaw<AccountDeletionSummary[]>`
        SELECT
          (SELECT count(*)::int FROM "Appointment"
            WHERE "professionalId" = ${professionalId}::uuid AND "status" <> 'CANCELLED' AND "startsAt" > ${now})
            AS "upcomingCount",
          (SELECT min("startsAt") FROM "Appointment"
            WHERE "professionalId" = ${professionalId}::uuid AND "status" <> 'CANCELLED' AND "startsAt" > ${now})
            AS "nextUpcomingStartsAt",
          (SELECT count(*)::int FROM "Client" WHERE "professionalId" = ${professionalId}::uuid) AS "clientCount"`;
      return row ?? { upcomingCount: 0, nextUpcomingStartsAt: null, clientCount: 0 };
    },

    /**
     * Premier temps de la suppression du compte (ticket 036, CA2 ; architecture, partie 5.5 ; règle [P] S-059), en
     * **une seule transaction** :
     * - `Professional.deletionRequestedAt` posé à `now` ;
     * - chaque rendez-vous qui n'a pas commencé à `now` est annulé par le professionnel, avec les mêmes effets qu'au
     *   ticket 018 (`decideProCancellation` : rappels prévus passés à `SKIPPED`, message `CANCELLED_BY_PROFESSIONAL`
     *   planifié, dû maintenant, dans la langue du rendez-vous, sinon celle du professionnel). Une réservation faite
     *   après l'ouverture de l'encadré est annulée aussi ; un rendez-vous déjà commencé ne l'est pas (pas de message) ;
     * - toutes les sessions du compte et ses abonnements aux notifications sont supprimés.
     *
     * Le verrou des réservations de ce professionnel (BUG-004) est pris d'abord : une réservation simultanée passe
     * avant (son rendez-vous est annulé ici) ou après (elle voit la suppression en cours et est refusée). Les
     * rendez-vous sont verrouillés avant leurs messages, dans le même ordre que l'envoi par la tâche planifiée.
     *
     * Double envoi : le second trouve la demande déjà posée, supprime de nouveau les sessions (sans effet) et
     * n'annule rien de plus (CA7). `RecordNotFoundError` si le professionnel n'existe plus.
     */
    async requestAccountDeletion(now: Date): Promise<AccountDeletionRequestOutcome> {
      return retryOnTransactionConflict(() =>
        db.$transaction(
          async (tx): Promise<AccountDeletionRequestOutcome> => {
            await tx.$executeRaw`SELECT pg_advisory_xact_lock(${BOOKING_LOCK_NAMESPACE}::int, hashtext(${professionalId}::text))`;
            const locked = await tx.$queryRaw<
              { userId: string; locale: Locale; deletionRequestedAt: Date | null }[]
            >`
              SELECT "userId", "locale", "deletionRequestedAt" FROM "Professional"
              WHERE "id" = ${professionalId}::uuid
              FOR UPDATE`;
            const professional = locked[0];
            if (!professional) throw new RecordNotFoundError("Professionnel");
            const { userId } = professional;

            let outcome: AccountDeletionRequestOutcome = {
              cancelledCount: 0,
              plannedMessageCount: 0,
              wasAlreadyRequested: professional.deletionRequestedAt !== null,
            };
            if (!outcome.wasAlreadyRequested) {
              await tx.professional.update({
                where: { id: professionalId },
                data: { deletionRequestedAt: now },
              });
              outcome = {
                ...outcome,
                ...(await cancelUpcomingForDeletion(tx, professionalId, professional.locale, now)),
              };
              // Ticket 054 : plus aucun rappel pendant l'effacement, y compris ceux d'un rendez-vous déjà
              // commencé (qui n'est pas annulé). Les messages d'annulation planifiés ci-dessus partent.
              await tx.reminder.updateMany({
                where: {
                  appointment: { professionalId },
                  kind: { in: ["DAY_BEFORE", "HOUR_BEFORE"] },
                  status: "PLANNED",
                },
                data: { status: "SKIPPED", errorCode: null },
              });
            }
            await tx.session.deleteMany({ where: { userId } });
            await tx.pushSubscription.deleteMany({ where: { userId } });
            return outcome;
          },
          // Jusqu'à quelques dizaines de rendez-vous à annuler (50 dans les conditions de vérification).
          { timeout: ACCOUNT_DELETION_TRANSACTION_TIMEOUT_MS },
        ),
      );
    },

    // --- Rendez-vous --------------------------------------------------------------------------------

    listAppointments(range: InstantRange = {}): Promise<Appointment[]> {
      return db.appointment.findMany({
        where: { ...owned, startsAt: { gte: range.from, lt: range.to } },
        orderBy: { startsAt: "asc" },
      });
    },

    // --- Agenda (ticket 016-a ; ADR 008, point 4) -----------------------------------------------------

    /** Rendez-vous de la période (annulés compris), par heure de début ; l'ordre final est fait par `@rdv/domain`. */
    async listAgendaAppointments(range: { from: Date; to: Date }): Promise<AgendaAppointment[]> {
      const rows = await db.appointment.findMany({
        where: { ...owned, startsAt: { gte: range.from, lt: range.to } },
        select: AGENDA_APPOINTMENT_SELECT,
        orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      });
      return rows.map(toAgendaAppointment);
    },

    /**
     * Heures de début des rendez-vous non annulés de la période, passés compris (affichage Mois, ticket 016-c ;
     * ADR 008, point 4). Rien d'autre : le regroupement par jour se fait dans Node, dans le fuseau du professionnel
     * (jamais `AT TIME ZONE` en SQL).
     */
    async listActiveAppointmentStarts(range: { from: Date; to: Date }): Promise<Date[]> {
      const rows = await db.appointment.findMany({
        where: { ...owned, ...ACTIVE, startsAt: { gte: range.from, lt: range.to } },
        select: { startsAt: true },
        orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      });
      return rows.map((row) => row.startsAt);
    },

    /** Un rendez-vous de ce professionnel, tel que l'agenda le montre (écran provisoire du rendez-vous). */
    async getAgendaAppointment(appointmentId: string): Promise<AgendaAppointment | null> {
      if (!isUuid(appointmentId)) return null;
      const row = await db.appointment.findFirst({
        where: { id: appointmentId, ...owned },
        select: AGENDA_APPOINTMENT_SELECT,
      });
      return row ? toAgendaAppointment(row) : null;
    },

    // --- Écran P6 (ticket 018) ------------------------------------------------------------------------

    /** Un rendez-vous de ce professionnel, tel que l'écran P6 le montre ; `null` s'il est inconnu ou d'un autre. */
    async getProAppointment(appointmentId: string): Promise<ProAppointmentDetail | null> {
      if (!isUuid(appointmentId)) return null;
      const row = await db.appointment.findFirst({
        where: { id: appointmentId, ...owned },
        select: {
          ...AGENDA_APPOINTMENT_SELECT,
          cancelledAt: true,
          confirmedAt: true,
          clientId: true,
          client: { select: { phoneE164: true } },
          // Tous les messages (ticket 021-f) ; l'étiquette d'échec est tirée de la même liste.
          reminders: { select: { kind: true, status: true, dueAt: true, sentAt: true, errorCode: true } },
        },
      });
      if (!row) return null;
      const { cancelledAt, confirmedAt, clientId, client, ...agendaRow } = row;
      return {
        ...toAgendaAppointment(agendaRow),
        cancelledAt,
        confirmedAt,
        clientId,
        phoneE164: client.phoneE164,
        locale: await getAppointmentLocale(db, appointmentId),
        messages: agendaRow.reminders.map(({ kind, status, dueAt, sentAt, errorCode }) => ({
          kind,
          status,
          dueAt,
          sentAt,
          errorCode,
        })),
      };
    },

    /**
     * Annulation par le professionnel depuis P6 (ticket 018, CA3), en une seule transaction : statut `CANCELLED`,
     * `cancelledBy` = professionnel, `cancelledAt` = `now` ; rappels encore prévus passés à `SKIPPED` ; message
     * `CANCELLED_BY_PROFESSIONAL` créé `PLANNED` (dû maintenant, dans la langue du rendez-vous, sinon celle du
     * professionnel), envoyé ensuite par la tâche planifiée (021-c). Le créneau redevient libre : un rendez-vous
     * annulé n'entre plus dans la contrainte anti-chevauchement.
     *
     * La ligne du rendez-vous est verrouillée (`FOR UPDATE`) puis relue : un double envoi, ou le client qui annule
     * au même moment, passe après, voit l'état déjà changé, et n'a aucun effet de plus. La décision vient de
     * `decideProCancellation` (`@rdv/domain`) : refus dès l'heure de début.
     */
    async cancelAppointmentAsProfessional(appointmentId: string, now: Date): Promise<ProCancellationOutcome> {
      if (!isUuid(appointmentId)) return "NOT_FOUND";
      return retryOnTransactionConflict(() =>
        db.$transaction(async (tx): Promise<ProCancellationOutcome> => {
          const locked = await tx.$queryRaw<{ id: string }[]>`
            SELECT "id" FROM "Appointment"
            WHERE "id" = ${appointmentId}::uuid AND "professionalId" = ${professionalId}::uuid
            FOR UPDATE`;
          if (locked.length === 0) return "NOT_FOUND";
          const appointment = await tx.appointment.findUniqueOrThrow({
            where: { id: appointmentId },
            select: {
              status: true,
              startsAt: true,
              endsAt: true,
              mode: true,
              cancelledBy: true,
              professional: { select: { locale: true } },
              reminders: { select: { kind: true, status: true } },
            },
          });
          const decision = decideProCancellation(appointment, now, appointment.reminders);
          if (!decision.isAllowed) return decision.reason;

          const { plan } = decision;
          await tx.appointment.update({
            where: { id: appointmentId },
            data: { status: plan.status, cancelledBy: plan.cancelledBy, cancelledAt: plan.cancelledAt },
          });
          if (plan.remindersToSkip.length > 0) {
            await tx.reminder.updateMany({
              where: { appointmentId, kind: { in: plan.remindersToSkip }, status: "PLANNED" },
              data: { status: "SKIPPED" },
            });
          }
          if (plan.cancellationMessage) {
            const locale = (await getAppointmentLocale(tx, appointmentId)) ?? appointment.professional.locale;
            const { kind, dueAt, status } = plan.cancellationMessage;
            const { templateName } = selectReminderTemplate({ kind, mode: appointment.mode, locale });
            await tx.reminder.createMany({
              data: [{ appointmentId, kind, status, dueAt, templateName, locale }],
              skipDuplicates: true,
            });
          }
          return "CANCELLED";
        }),
      );
    },

    /** Existe-t-il un rendez-vous non annulé qui commence à partir de cet instant ? (« agenda vide », S-037) */
    async hasActiveAppointmentFrom(from: Date): Promise<boolean> {
      const found = await db.appointment.findFirst({
        where: { ...owned, ...ACTIVE, startsAt: { gte: from } },
        select: { id: true },
      });
      return found !== null;
    },

    /** Premier rendez-vous non annulé qui commence à partir de cet instant (« Prochain rendez-vous », S-037). */
    async findNextActiveAppointment(after: Date): Promise<{ startsAt: Date } | null> {
      return db.appointment.findFirst({
        where: { ...owned, ...ACTIVE, startsAt: { gte: after } },
        select: { startsAt: true },
        orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      });
    },

    /**
     * Rendez-vous non annulés enregistrés après `createdAfter` et qui commencent à partir de `startsFrom`
     * (encadré « nouveau » hors de la période affichée, S-036), par heure de début.
     */
    async listNewActiveAppointments(query: {
      createdAfter: Date;
      startsFrom: Date;
      take: number;
    }): Promise<AgendaAppointment[]> {
      const rows = await db.appointment.findMany({
        where: {
          ...owned,
          ...ACTIVE,
          createdAt: { gt: query.createdAfter },
          startsAt: { gte: query.startsFrom },
        },
        select: AGENDA_APPOINTMENT_SELECT,
        orderBy: [{ startsAt: "asc" }, { id: "asc" }],
        take: query.take,
      });
      return rows.map(toAgendaAppointment);
    },

    // --- Écrans P7 et P8 (ticket 019) : nombres calculés par requête, sans table dédiée (architecture 5.2) ---

    /**
     * Trois cases de « Vos rendez-vous » (P7), en une requête : pour le mois en cours, le mois dernier et depuis le
     * début, les rendez-vous non annulés dont le début tombe dans la période, ceux d'entre eux qui commencent après
     * `now`, et les annulés à part (règles de `@rdv/domain`, `client-list.ts`). Les bornes des mois sont calculées
     * dans Node, dans le fuseau du professionnel.
     */
    async countAppointmentTotals(
      periods: { thisMonth: InstantPeriod; lastMonth: InstantPeriod },
      now: Date,
    ): Promise<ClientTotals> {
      const { thisMonth: tm, lastMonth: lm } = periods;
      const [row] = await db.$queryRaw<TotalsRow[]>`
        SELECT
          count(*) FILTER (WHERE "status" <> 'CANCELLED' AND "startsAt" >= ${tm.from} AND "startsAt" < ${tm.to})::int AS "thisCount",
          count(*) FILTER (WHERE "status" <> 'CANCELLED' AND "startsAt" >= ${tm.from} AND "startsAt" < ${tm.to} AND "startsAt" > ${now})::int AS "thisUpcoming",
          count(*) FILTER (WHERE "status" = 'CANCELLED' AND "startsAt" >= ${tm.from} AND "startsAt" < ${tm.to})::int AS "thisCancelled",
          count(*) FILTER (WHERE "status" <> 'CANCELLED' AND "startsAt" >= ${lm.from} AND "startsAt" < ${lm.to})::int AS "lastCount",
          count(*) FILTER (WHERE "status" <> 'CANCELLED' AND "startsAt" >= ${lm.from} AND "startsAt" < ${lm.to} AND "startsAt" > ${now})::int AS "lastUpcoming",
          count(*) FILTER (WHERE "status" = 'CANCELLED' AND "startsAt" >= ${lm.from} AND "startsAt" < ${lm.to})::int AS "lastCancelled",
          count(*) FILTER (WHERE "status" <> 'CANCELLED')::int AS "allCount",
          count(*) FILTER (WHERE "status" <> 'CANCELLED' AND "startsAt" > ${now})::int AS "allUpcoming",
          count(*) FILTER (WHERE "status" = 'CANCELLED')::int AS "allCancelled"
        FROM "Appointment"
        WHERE "professionalId" = ${professionalId}::uuid`;
      const value = (key: keyof TotalsRow) => row?.[key] ?? 0;
      return {
        thisMonth: {
          count: value("thisCount"),
          upcoming: value("thisUpcoming"),
          cancelled: value("thisCancelled"),
        },
        lastMonth: {
          count: value("lastCount"),
          upcoming: value("lastUpcoming"),
          cancelled: value("lastCancelled"),
        },
        allTime: {
          count: value("allCount"),
          upcoming: value("allUpcoming"),
          cancelled: value("allCancelled"),
        },
      };
    },

    /**
     * Tous les clients de ce professionnel avec ce que la liste P7 en montre (nombres, prochain et dernier
     * rendez-vous), en une requête groupée ; l'ordre, la recherche et les pages sont faits par `@rdv/domain`.
     * Mille clients de deux cents rendez-vous restent une seule lecture par l'index `clientId`.
     */
    async listClientActivities(now: Date): Promise<ClientActivity[]> {
      return db.$queryRaw<ClientActivity[]>`
        SELECT
          c."id"::text AS "id",
          c."displayName",
          c."phoneE164",
          count(a."id") FILTER (WHERE a."status" <> 'CANCELLED')::int AS "activeCount",
          count(a."id") FILTER (WHERE a."status" = 'CANCELLED')::int AS "cancelledCount",
          min(a."startsAt") FILTER (WHERE a."status" <> 'CANCELLED' AND a."startsAt" > ${now}) AS "nextStartsAt",
          max(a."startsAt") FILTER (WHERE a."status" <> 'CANCELLED' AND a."startsAt" <= ${now}) AS "lastStartedAt",
          max(a."startsAt") FILTER (WHERE a."status" = 'CANCELLED') AS "lastCancelledStartsAt",
          max(a."startsAt") FILTER (WHERE a."status" = 'CANCELLED' AND a."startsAt" <= ${now}) AS "lastPastCancelledStartsAt"
        FROM "Client" c
        LEFT JOIN "Appointment" a
          ON a."clientId" = c."id" AND a."professionalId" = ${professionalId}::uuid
        WHERE c."professionalId" = ${professionalId}::uuid
        GROUP BY c."id"`;
    },

    /**
     * Trois nombres de la fiche P8 : à venir (non annulés, début après `now`), passés (non annulés déjà commencés :
     * `COMPLETED` calculé) et annulés (tous). Client inconnu ou d'un autre : zéros.
     */
    async countClientAppointments(clientId: string, now: Date): Promise<ClientAppointmentCounts> {
      if (!isUuid(clientId)) return { upcoming: 0, past: 0, cancelled: 0 };
      const [row] = await db.$queryRaw<ClientAppointmentCounts[]>`
        SELECT
          count(*) FILTER (WHERE "status" <> 'CANCELLED' AND "startsAt" > ${now})::int AS "upcoming",
          count(*) FILTER (WHERE "status" <> 'CANCELLED' AND "startsAt" <= ${now})::int AS "past",
          count(*) FILTER (WHERE "status" = 'CANCELLED')::int AS "cancelled"
        FROM "Appointment"
        WHERE "professionalId" = ${professionalId}::uuid AND "clientId" = ${clientId}::uuid`;
      return row ?? { upcoming: 0, past: 0, cancelled: 0 };
    },

    /** « À venir » de la fiche P8 : tous les rendez-vous non annulés qui commencent après `now`, le plus proche d'abord. */
    async listClientUpcomingAppointments(clientId: string, now: Date): Promise<ClientAppointment[]> {
      if (!isUuid(clientId)) return [];
      return db.appointment.findMany({
        where: { ...owned, ...ACTIVE, clientId, startsAt: { gt: now } },
        select: CLIENT_APPOINTMENT_SELECT,
        orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      });
    },

    /**
     * « Historique » de la fiche P8 : rendez-vous non annulés déjà commencés et **tous** les annulés, du plus récent
     * au plus ancien, les `take` premiers (« Voir les rendez-vous plus anciens » en demande davantage).
     */
    async listClientHistory(clientId: string, now: Date, take: number): Promise<ClientAppointment[]> {
      if (!isUuid(clientId)) return [];
      return db.appointment.findMany({
        where: { ...owned, clientId, OR: [{ status: "CANCELLED" }, { startsAt: { lte: now } }] },
        select: CLIENT_APPOINTMENT_SELECT,
        orderBy: [{ startsAt: "desc" }, { id: "desc" }],
        take,
      });
    },

    /** Historique d'un client chez ce professionnel (point 6 du périmètre). */
    listClientAppointments(clientId: string): Promise<Appointment[]> {
      if (!isUuid(clientId)) {
        return Promise.resolve([]);
      }
      return db.appointment.findMany({ where: { clientId, ...owned }, orderBy: { startsAt: "asc" } });
    },

    getAppointment(appointmentId: string): Promise<Appointment | null> {
      if (!isUuid(appointmentId)) {
        return Promise.resolve(null);
      }
      return db.appointment.findFirst({ where: { id: appointmentId, ...owned } });
    },

    /**
     * Enregistre un rendez-vous. `SlotTakenError` si un rendez-vous non annulé de ce professionnel
     * chevauche déjà ce créneau (contrainte de la base) ; `RecordNotFoundError` si le client n'est pas
     * le sien.
     */
    async createAppointment(appointment: NewAppointment): Promise<Appointment> {
      if (!isUuid(appointment.clientId)) {
        throw new RecordNotFoundError("Client");
      }
      const client = await db.client.findFirst({
        where: { id: appointment.clientId, ...owned },
        select: { id: true },
      });
      if (!client) {
        throw new RecordNotFoundError("Client");
      }
      const { clientId, bookedName, startsAt, endsAt, mode } = appointment;
      try {
        return await db.appointment.create({
          data: { clientId, bookedName, startsAt, endsAt, mode, professionalId },
        });
      } catch (error) {
        throw translateSlotOverlap(error);
      }
    },

    /**
     * Réservation d'un client sur C2 (ticket 015, CA2 à CA6), en une seule transaction : fiche du client retrouvée
     * par son numéro, sinon créée avec le nom tapé (une fiche existante garde son nom, CA4) ; rendez-vous avec le
     * nom tapé et sa clé de réservation ; ses rappels. Rien n'est écrit si une étape échoue.
     *
     * La fiche passe par une insertion qui ignore le doublon (`ON CONFLICT DO NOTHING`), puis une lecture : une
     * erreur d'unicité interromprait la transaction (leçon du BUG-001, code `25P02`).
     *
     * Réservations simultanées (BUG-004) : un verrou consultatif par professionnel les fait passer une par une,
     * et une transaction annulée par la base pour conflit (interblocage avec une autre écriture) est rejouée,
     * au plus trois essais en tout.
     *
     * Abonnement (ticket 059-e ; ADR 010, partie 3) : seul endroit qui refuse une réservation. L'état est relu sous
     * le verrou, à l'instant `now` ; `opening` vient des réglages du site et n'a pas de valeur par défaut, pour
     * qu'aucun appel ne l'oublie.
     *
     * Erreurs : `BookingClosedError` (réservations fermées) ; `VideoBookingClosedError` (fermées en visio, rendez-vous
     * en visio) ; `SlotTakenError` (un autre rendez-vous non annulé chevauche ce créneau) ; `BookingKeyTakenError`
     * (la clé a déjà servi : double envoi). Dans tous ces cas, l'appelant relit par la clé, hors de la transaction.
     */
    async bookAppointment(booking: NewBooking, opening: SubscriptionOpening, now: Date): Promise<string> {
      const { bookedName, phoneE164, startsAt, endsAt, mode, bookingKey, reminders } = booking;
      if (!isUuid(bookingKey)) throw new Error("Clé de réservation invalide.");
      try {
        return await retryOnTransactionConflict(() =>
          db.$transaction(async (tx) => {
            // BUG-004 : les réservations d'un même professionnel passent une par une. Sans ce verrou, deux
            // insertions simultanées sur la contrainte d'exclusion peuvent s'attendre l'une l'autre (40P01) ;
            // avec lui, la seconde attend la fin de la première et tombe proprement sur 23P01 ou 23505.
            // Verrou de transaction : relâché tout seul au COMMIT ou au ROLLBACK.
            await tx.$executeRaw`SELECT pg_advisory_xact_lock(${BOOKING_LOCK_NAMESPACE}::int, hashtext(${professionalId}::text))`;
            // Ticket 036 : la suppression du compte prend le même verrou. Une réservation qui passe après elle
            // (page C2 ouverte avant la demande) est refusée : aucun rendez-vous ne s'ajoute à un compte qui s'efface.
            const subscription = await getProfessionalSubscription(tx, professionalId, opening, now);
            if (!subscription || subscription.state === "DELETING") {
              throw new RecordNotFoundError("Professionnel");
            }
            if (!isBookingOpen(subscription.state)) throw new BookingClosedError();
            if (mode === "VIDEO" && !isVideoBookingOpen(subscription)) throw new VideoBookingClosedError();
            // Ticket 027-a, CA3 : fiche reliée au compte qui a **prouvé** ce numéro (`client-account.ts`).
            const ownerId = await findProvenPhoneOwnerId(tx, phoneE164);
            await tx.client.createMany({
              data: [{ professionalId, phoneE164, displayName: bookedName, userId: ownerId }],
              skipDuplicates: true,
            });
            const client = await tx.client.findUniqueOrThrow({
              where: { professionalId_phoneE164: { professionalId, phoneE164 } },
              select: { id: true, userId: true },
            });
            if (ownerId && client.userId !== ownerId) {
              await tx.client.update({ where: { id: client.id }, data: { userId: ownerId } });
            }
            const appointment = await tx.appointment.create({
              data: {
                professionalId,
                clientId: client.id,
                bookedName,
                startsAt,
                endsAt,
                mode,
                bookingKey,
              },
              select: { id: true },
            });
            await tx.reminder.createMany({
              data: reminders.map(({ kind, status, dueAt, templateName, locale }) => ({
                appointmentId: appointment.id,
                kind,
                status,
                dueAt,
                templateName,
                locale,
              })),
            });
            return appointment.id;
          }),
        );
      } catch (error) {
        if (isSlotOverlapError(error)) throw new SlotTakenError();
        if (isUniqueViolationError(error)) throw new BookingKeyTakenError();
        throw error;
      }
    },

    /** Rendez-vous de ce professionnel qui porte cette clé de réservation, avec le numéro de sa fiche, ou `null`. */
    async findAppointmentByBookingKey(bookingKey: string): Promise<BookingByKey | null> {
      if (!isUuid(bookingKey)) return null;
      const found = await db.appointment.findFirst({
        where: { bookingKey, ...owned },
        select: { id: true, client: { select: { phoneE164: true } } },
      });
      return found ? { appointmentId: found.id, phoneE164: found.client.phoneE164 } : null;
    },

    /** Change le statut d'un rendez-vous de ce professionnel (remettre un créneau occupé peut échouer). */
    async updateAppointmentStatus(
      appointmentId: string,
      change: AppointmentStatusChange,
    ): Promise<Appointment> {
      if (!isUuid(appointmentId)) {
        throw new RecordNotFoundError("Rendez-vous");
      }
      let count: number;
      try {
        const { status, confirmedAt, cancelledAt, cancelledBy } = change;
        ({ count } = await db.appointment.updateMany({
          where: { id: appointmentId, ...owned },
          data: { status, confirmedAt, cancelledAt, cancelledBy },
        }));
      } catch (error) {
        throw translateSlotOverlap(error);
      }
      ensureTouched(count, "Rendez-vous");
      return db.appointment.findUniqueOrThrow({ where: { id: appointmentId } });
    },

    // --- Salle de visio (ticket 022-b) -----------------------------------------------------------------

    /** Un rendez-vous de ce professionnel, vu par l'entrée dans la salle de visio ; `null` s'il n'est pas à lui. */
    async findVideoRoomAppointment(appointmentId: string): Promise<VideoRoomAppointment | null> {
      if (!isUuid(appointmentId)) return null;
      const row = await db.appointment.findFirst({
        where: { id: appointmentId, ...owned },
        select: VIDEO_ROOM_APPOINTMENT_SELECT,
      });
      return row ? toVideoRoomAppointment(row) : null;
    },

    /**
     * Garde le nom de la salle créée à la première entrée (CA2) et rend le nom **en vigueur** : si une autre
     * entrée simultanée a déjà posé le sien, c'est le sien (la salle créée en trop, vide, est fermée par le
     * serveur de visio au bout de quelques minutes). Lève `RecordNotFoundError` si le rendez-vous n'est pas à
     * ce professionnel.
     */
    async claimVideoRoomName(appointmentId: string, roomName: string): Promise<string> {
      if (!isUuid(appointmentId)) {
        throw new RecordNotFoundError("Rendez-vous");
      }
      await db.appointment.updateMany({
        where: { id: appointmentId, ...owned, videoRoomName: null },
        data: { videoRoomName: roomName },
      });
      const row = await db.appointment.findFirst({
        where: { id: appointmentId, ...owned },
        select: { videoRoomName: true },
      });
      if (!row?.videoRoomName) throw new RecordNotFoundError("Rendez-vous");
      return row.videoRoomName;
    },
  };
}

/** Accès aux données d'un professionnel (type renvoyé par `forProfessional`). */
export type ProfessionalScope = ReturnType<typeof forProfessional>;
