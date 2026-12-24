// Compte du client (ticket 027-a ; ADR 005 ; avis de l'architecte du 2026-12-19, partie 8).
//
// Troisième exception au cloisonnement « par professionnel » (architecture, partie 9.3) : un compte client voit ses
// fiches `Client` chez **tous** les professionnels. Deux règles, tenues ici et nulle part ailleurs :
// 1. une fiche n'est reliée à un compte (`Client.userId`) que par un numéro **prouvé** par un code WhatsApp
//    (`User.phoneNumber` avec `phoneNumberVerified`), jamais par une adresse e-mail ni par un numéro tapé sans code :
//    `findProvenPhoneOwnerId` (création d'une fiche) et `syncClientAccountLinks` (preuve, nouvelle session) ;
// 2. la lecture passe par une seule porte, `forClientAccount(db, userId)`, qui filtre **à la fois** sur
//    `Client.userId` et sur le numéro prouvé du compte : un lien resté par erreur ne montre rien.
//
// Ticket 027-b : l'écran C7 « Mes rendez-vous » et C4 ouvert depuis C7 (`/mes-rendez-vous/{id}`) passent par la même
// porte, y compris pour confirmer, annuler et rejoindre la visio (mêmes fonctions que le lien `MANAGE`).
import type { ReminderReply } from "@rdv/domain";
import type { CreatedAccessLink } from "./access-links";
import type { DbClient } from "./client";
import {
  type ClientReplyResult,
  type ManagedAppointment,
  applyClientReply,
  createJoinVideoLinkForVerifiedAppointment,
} from "./client-appointment";
import type { AppointmentMode, AppointmentStatus, CancelledBy, Prisma } from "./generated/prisma/client";
import { hashWhatsAppMessageId } from "./whatsapp-message-id";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type DbOrTransaction = DbClient | Prisma.TransactionClient;

/** Compte dont ce numéro est prouvé, ou `null` (aucun compte, ou numéro seulement déclaré). */
export async function findProvenPhoneOwnerId(db: DbOrTransaction, phoneE164: string): Promise<string | null> {
  const owner = await db.user.findFirst({
    where: { phoneNumber: phoneE164, phoneNumberVerified: true },
    select: { id: true },
  });
  return owner?.id ?? null;
}

/** Ce que `syncClientAccountLinks` a changé (pour les tests et le journal ; aucun numéro). */
export type ClientAccountLinkChanges = {
  linked: number;
  detached: number;
  clearedDeclaredPhones: number;
};

/**
 * Remet les liens d'un compte en accord avec son numéro prouvé, en une transaction. Idempotente : appelée quand le
 * numéro est prouvé ou change (crochets `user.create.after` / `user.update.after` de Better Auth) et à chaque
 * nouvelle session (`session.create.after`, rattrape une fiche créée pendant la preuve).
 * - les fiches portant ce numéro, chez tous les professionnels, sont reliées au compte (CA3) ;
 * - celles reliées au compte mais portant un autre numéro (ancien numéro, 040-c) sont détachées ;
 * - « la preuve l'emporte » (R14) : un **autre** professionnel qui n'avait que **déclaré** ce numéro le perd
 *   (`declaredPhoneE164` effacé ; P2 le lui redemandera). Le professionnel du compte lui-même garde le sien.
 * Sans numéro prouvé : toutes les fiches du compte sont détachées.
 */
export async function syncClientAccountLinks(
  db: DbClient,
  userId: string,
): Promise<ClientAccountLinkChanges> {
  if (!UUID_PATTERN.test(userId)) return { linked: 0, detached: 0, clearedDeclaredPhones: 0 };
  return db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { phoneNumber: true, phoneNumberVerified: true },
    });
    const provenPhone = user?.phoneNumberVerified === true ? user.phoneNumber : null;
    if (!provenPhone) {
      const { count: detached } = await tx.client.updateMany({ where: { userId }, data: { userId: null } });
      return { linked: 0, detached, clearedDeclaredPhones: 0 };
    }
    const { count: linked } = await tx.client.updateMany({
      where: { phoneE164: provenPhone, OR: [{ userId: null }, { userId: { not: userId } }] },
      data: { userId },
    });
    const { count: detached } = await tx.client.updateMany({
      where: { userId, phoneE164: { not: provenPhone } },
      data: { userId: null },
    });
    const { count: clearedDeclaredPhones } = await tx.professional.updateMany({
      where: { declaredPhoneE164: provenPhone, userId: { not: userId } },
      data: { declaredPhoneE164: null },
    });
    return { linked, detached, clearedDeclaredPhones };
  });
}

/** Un rendez-vous de la liste C7 « Mes rendez-vous » (ticket 027-b) : de quoi écrire la ligne, rien du client. */
export type ClientAccountAppointment = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  mode: AppointmentMode;
  status: AppointmentStatus;
  cancelledBy: CancelledBy | null;
  professionalDisplayName: string;
  /** Métier du professionnel, vide s'il n'en a pas donné. */
  professionalProfession: string;
  /** Fuseau du professionnel (heure du Maroc en V1, décision 25). */
  professionalTimeZone: string;
};

/** Moyens de connexion prouvés du compte (groupe « Votre compte » de C7). */
export type ClientAccountSummary = {
  provenPhoneE164: string | null;
  provenEmail: string | null;
};

/** Nombre de rendez-vous passés lus d'un coup, au plus (une adresse trafiquée ne demande pas une liste sans fin). */
const MAX_PAST_APPOINTMENTS_READ = 10_001;

/** Accès aux données d'un compte client, `userId` venant toujours de la session. */
export type ClientAccountScope = {
  /** Rendez-vous des fiches reliées au compte **et** portant son numéro prouvé, du plus récent au plus ancien. */
  listAppointments(): Promise<ClientAccountAppointment[]>;
  /**
   * « À venir » de C7 : rendez-vous pas encore finis à `now` (fin après `now`), **annulés compris** (S-069 : un
   * rendez-vous à venir annulé reste à sa place jusqu'à son heure de fin), du plus proche au plus lointain. Tous.
   */
  listUpcomingAppointments(now: Date): Promise<ClientAccountAppointment[]>;
  /**
   * « Passés » de C7 : rendez-vous finis à `now`, annulés compris, du plus récent au plus ancien, `take` au plus
   * (l'appelant demande une ligne de plus pour savoir s'il en reste, avis de l'architecte, partie 4).
   */
  listPastAppointments(now: Date, take: number): Promise<ClientAccountAppointment[]>;
  /**
   * Rendez-vous ouvert depuis C7 (`/mes-rendez-vous/{id}`, écran C4), ou `null` : identifiant mal formé, rendez-vous
   * inconnu, d'un autre compte, d'une fiche qui ne porte pas le numéro prouvé du compte, ou professionnel en cours de
   * suppression (même règle que le lien `MANAGE`). La page répond alors « introuvable » sans dire pourquoi.
   */
  findAppointment(appointmentId: string): Promise<ManagedAppointment | null>;
  /** « Je confirme » / « Oui, annuler » depuis C4 ouvert par le compte : `applyClientReply` après `findAppointment`. */
  applyReply(appointmentId: string, reply: ReminderReply, now: Date): Promise<ClientReplyResult>;
  /** « Rejoindre la visio » depuis C4 ouvert par le compte : nouveau lien `JOIN_VIDEO`, mêmes refus que C4. */
  createJoinVideoLink(appointmentId: string, now: Date): Promise<CreatedAccessLink | null>;
  /** Numéro prouvé et adresse prouvée du compte (une adresse provisoire, non prouvée, n'est jamais rendue). */
  getAccountSummary(): Promise<ClientAccountSummary>;
};

const CLIENT_ACCOUNT_APPOINTMENT_SELECT = {
  id: true,
  startsAt: true,
  endsAt: true,
  mode: true,
  status: true,
  cancelledBy: true,
  professional: { select: { displayName: true, profession: true, timeZone: true } },
} satisfies Prisma.AppointmentSelect;

type ClientAccountAppointmentRow = Prisma.AppointmentGetPayload<{
  select: typeof CLIENT_ACCOUNT_APPOINTMENT_SELECT;
}>;

function toClientAccountAppointment({
  professional,
  ...appointment
}: ClientAccountAppointmentRow): ClientAccountAppointment {
  return {
    ...appointment,
    professionalDisplayName: professional.displayName,
    professionalProfession: professional.profession,
    professionalTimeZone: professional.timeZone,
  };
}

/**
 * Seule porte de lecture des rendez-vous d'un compte client. Compte sans numéro prouvé : rien. Un professionnel en
 * cours de suppression n'apparaît plus (ses pages ne montrent plus rien aux clients, ticket 036).
 */
export function forClientAccount(db: DbClient, userId: string): ClientAccountScope {
  /** Filtre de chaque lecture : fiche reliée au compte **et** portant son numéro prouvé ; `null` : rien à lire. */
  async function ownedWhere(): Promise<Prisma.AppointmentWhereInput | null> {
    if (!UUID_PATTERN.test(userId)) return null;
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { phoneNumber: true, phoneNumberVerified: true },
    });
    const provenPhone = user?.phoneNumberVerified === true ? user.phoneNumber : null;
    if (!provenPhone) return null;
    return { client: { userId, phoneE164: provenPhone }, professional: { deletionRequestedAt: null } };
  }

  async function list(
    where: Prisma.AppointmentWhereInput,
    orderBy: Prisma.AppointmentOrderByWithRelationInput[],
    take?: number,
  ): Promise<ClientAccountAppointment[]> {
    const owned = await ownedWhere();
    if (!owned) return [];
    const rows = await db.appointment.findMany({
      where: { AND: [owned, where] },
      orderBy,
      select: CLIENT_ACCOUNT_APPOINTMENT_SELECT,
      ...(take === undefined ? {} : { take }),
    });
    return rows.map(toClientAccountAppointment);
  }

  async function findAppointment(appointmentId: string): Promise<ManagedAppointment | null> {
    if (!UUID_PATTERN.test(appointmentId)) return null;
    const owned = await ownedWhere();
    if (!owned) return null;
    const appointment = await db.appointment.findFirst({
      where: { AND: [owned, { id: appointmentId }] },
      select: {
        id: true,
        startsAt: true,
        endsAt: true,
        mode: true,
        status: true,
        cancelledBy: true,
        professional: {
          select: { displayName: true, profession: true, slug: true, timeZone: true, theme: true },
        },
      },
    });
    if (!appointment) return null;
    const { id, professional, ...rest } = appointment;
    return { appointmentId: id, ...rest, professional };
  }

  return {
    listAppointments: () => list({}, [{ startsAt: "desc" }, { id: "asc" }]),

    listUpcomingAppointments: (now) => list({ endsAt: { gt: now } }, [{ startsAt: "asc" }, { id: "asc" }]),

    async listPastAppointments(now, take) {
      const bounded = Math.min(Math.max(Math.trunc(take), 0), MAX_PAST_APPOINTMENTS_READ);
      if (bounded === 0) return [];
      return list({ endsAt: { lte: now } }, [{ startsAt: "desc" }, { id: "desc" }], bounded);
    },

    findAppointment,

    async applyReply(appointmentId, reply, now) {
      const appointment = await findAppointment(appointmentId);
      if (!appointment) return { kind: "NOT_FOUND" };
      return applyClientReply(db, appointment.appointmentId, reply, now);
    },

    async createJoinVideoLink(appointmentId, now) {
      const appointment = await findAppointment(appointmentId);
      return appointment ? createJoinVideoLinkForVerifiedAppointment(db, appointment, now) : null;
    },

    async getAccountSummary() {
      if (!UUID_PATTERN.test(userId)) return { provenPhoneE164: null, provenEmail: null };
      const user = await db.user.findUnique({
        where: { id: userId },
        select: { email: true, emailVerified: true, phoneNumber: true, phoneNumberVerified: true },
      });
      return {
        provenPhoneE164: user?.phoneNumberVerified === true ? user.phoneNumber : null,
        provenEmail: user?.emailVerified === true ? user.email : null,
      };
    },
  };
}

/**
 * Code de connexion accepté par WhatsApp : compté en `UsageEvent` `WA_AUTH` (ticket 027-a, CA1), avec le
 * professionnel du compte dont ce numéro est prouvé s'il en a un, sinon celui du compte qui demande le code pour
 * prouver son numéro (`requesterUserId`, P2 du ticket 040-a, CA8), vide sinon. `refId` : l'empreinte de
 * l'identifiant du message chez Meta, qui contient un numéro en base64 (BUG-031) ; aucun numéro n'est gardé.
 */
export async function recordWhatsAppAuthCodeSent(
  db: DbClient,
  hashKey: string,
  sent: { phoneE164: string; messageId: string; occurredAt: Date; requesterUserId?: string },
): Promise<void> {
  const owner = await db.user.findFirst({
    where: { phoneNumber: sent.phoneE164, phoneNumberVerified: true },
    select: { professional: { select: { id: true } } },
  });
  const requester =
    owner?.professional || !sent.requesterUserId || !UUID_PATTERN.test(sent.requesterUserId)
      ? null
      : await db.professional.findUnique({ where: { userId: sent.requesterUserId }, select: { id: true } });
  await db.usageEvent.create({
    data: {
      kind: "WA_AUTH",
      quantity: 1,
      occurredAt: sent.occurredAt,
      refId: hashWhatsAppMessageId(hashKey, sent.messageId),
      professionalId: owner?.professional?.id ?? requester?.id ?? null,
    },
  });
}
