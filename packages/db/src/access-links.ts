// Liens personnels du rendez-vous (ticket 021-b ; architecture, parties 5.2 et 9.3 ; ADR 005) :
// `MANAGE` vers `/rdv/{jeton}` (écran C4), `JOIN_VIDEO` vers `/visio/{jeton}` (écran C5).
//
// Sécurité :
// - le jeton est tiré au hasard (128 bits, `randomBytes`), encodé en base64url (22 caractères, sûrs dans une
//   adresse) ; il ne contient aucune donnée du rendez-vous ni du client ;
// - seul son hash (SHA-256 en base64url) est enregistré : une fuite de la base ne donne aucun lien utilisable ;
// - comparaison en temps constant (CA1) : le jeton n'est jamais comparé caractère par caractère par notre code.
//   On cherche son hash dans l'index unique `AccessLink.tokenHash` ; ce qu'un attaquant pourrait mesurer porte
//   sur le hash, qu'il ne maîtrise pas, et non sur le jeton (décision de l'architecte du 2026-12-15) ;
// - le jeton en clair n'est rendu qu'une fois, à la création, pour être mis dans le message ; aucune fonction
//   de ce fichier ne l'écrit dans un journal (CA5).
//
// Le hash est le même pour la page web et pour la tâche planifiée (`apps/jobs`) : il vit donc ici.
import { createHash, randomBytes } from "node:crypto";
import { getAccessLinkExpiresAt, isAccessLinkValid } from "@rdv/domain";
import type { DbClient } from "./client";
import { RecordNotFoundError } from "./errors";
import type { AccessLinkPurpose } from "./generated/prisma/client";

/** Nombre d'octets aléatoires d'un jeton : 128 bits (CA1). */
const ACCESS_TOKEN_BYTES = 16;

/**
 * Forme d'un jeton reçu dans l'adresse : caractères base64url, longueur raisonnable. Un jeton de ce fichier fait
 * 22 caractères ; la marge laisse la place à un jeton plus long plus tard sans changer la lecture. Au-delà
 * (jeton démesuré, caractères d'adresse encodés, accents), la base n'est pas interrogée.
 */
const ACCESS_TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;

/** Tire un nouveau jeton de lien personnel : 128 bits aléatoires en base64url (22 caractères). */
export function generateAccessToken(): string {
  return randomBytes(ACCESS_TOKEN_BYTES).toString("base64url");
}

/**
 * Hash d'un jeton, tel qu'il est rangé dans `AccessLink.tokenHash`, ou `null` si le texte reçu ne peut pas être
 * un jeton (la base n'est alors pas interrogée).
 */
export function hashAccessToken(token: string): string | null {
  if (!ACCESS_TOKEN_PATTERN.test(token)) return null;
  return createHash("sha256").update(token, "utf8").digest("base64url");
}

/** Lien personnel tout juste créé : le jeton en clair, à mettre dans le message, n'est gardé nulle part. */
export type CreatedAccessLink = {
  token: string;
  expiresAt: Date;
};

/**
 * **Réservé à la tâche planifiée** (envoi des rappels, ticket 021-c) et à `createJoinVideoLinkForVerifiedAppointment`
 * (bouton « Rejoindre la visio » de C4, ticket 022-d, après contrôle du lien `MANAGE` ou, ticket 027-b, du compte
 * client) : crée un lien personnel pour ce
 * rendez-vous et cet usage. Exception au cloisonnement (ticket 002, CA4) : le rendez-vous est lu par son seul
 * identifiant, pris dans un rappel dû, sans session de professionnel.
 *
 * Le lien expire à la fin de la fenêtre d'accès du rendez-vous (CA3). Chaque appel crée un nouveau jeton (le
 * précédent ne peut pas être relu : seul son hash est gardé) ; les anciens liens restent valides jusqu'à leur
 * expiration. Lève `RecordNotFoundError` si le rendez-vous n'existe pas.
 */
export async function createAccessLinkForJob(
  // Accepte aussi une transaction (ticket 021-c : lien créé dans la transaction de l'envoi du rappel).
  db: Pick<DbClient, "appointment" | "accessLink">,
  appointmentId: string,
  purpose: AccessLinkPurpose,
): Promise<CreatedAccessLink> {
  const appointment = await db.appointment.findUnique({
    where: { id: appointmentId },
    select: { id: true, startsAt: true, endsAt: true },
  });
  if (!appointment) {
    throw new RecordNotFoundError("Rendez-vous");
  }
  return insertAccessLink(db, appointment, purpose);
}

/**
 * Partie commune de la création d'un lien personnel (tickets 021-b et 044) : tire un jeton, enregistre son seul
 * hash avec l'échéance de la fenêtre d'accès du rendez-vous, et rend le jeton en clair (jamais journalisé).
 */
async function insertAccessLink(
  db: Pick<DbClient, "accessLink">,
  appointment: { id: string; startsAt: Date; endsAt: Date },
  purpose: AccessLinkPurpose,
): Promise<CreatedAccessLink> {
  const token = generateAccessToken();
  const tokenHash = hashAccessToken(token);
  if (!tokenHash) {
    // Impossible avec `generateAccessToken` ; le message ne cite jamais le jeton (CA5).
    throw new Error("Jeton de lien personnel mal formé.");
  }
  const expiresAt = getAccessLinkExpiresAt(appointment);
  await db.accessLink.create({ data: { appointmentId: appointment.id, purpose, tokenHash, expiresAt } });
  return { token, expiresAt };
}

/**
 * **Recette seulement** (ticket 044, décision 49) : nouveau lien `MANAGE` pour le rendez-vous que le client vient
 * de réserver, demandé depuis l'écran C3 quand l'interrupteur `STAGING_MANAGE_LINK_VISIBLE` est allumé et autorisé
 * (contrôle fait par l'appelant). Cloisonné (ticket 002, CA4) : le rendez-vous doit appartenir à **ce**
 * professionnel (connu par son lien public ; le rendez-vous, par le témoin signé de C3) et ne pas être annulé ;
 * sinon `null`, sans rien créer. Même tirage, même hash et même échéance qu'un lien de rappel.
 */
export async function createManageLinkForBookedAppointment(
  db: DbClient,
  professionalId: string,
  appointmentId: string,
): Promise<CreatedAccessLink | null> {
  const appointment = await db.appointment.findFirst({
    where: { id: appointmentId, professionalId, status: { not: "CANCELLED" } },
    select: { id: true, startsAt: true, endsAt: true },
  });
  if (!appointment) return null;
  return insertAccessLink(db, appointment, "MANAGE");
}

/** Ce que donne un lien personnel valide : l'identifiant de **son** rendez-vous, rien d'autre. */
export type AccessLinkAppointment = {
  appointmentId: string;
};

/**
 * Rendez-vous d'un lien personnel encore valide **pour cet usage** (CA2), ou `null` : lien inconnu, expiré ou
 * d'un autre usage (la réponse ne dit pas lequel, CA3). `tokenHash` est le hash du jeton reçu
 * (`hashAccessToken`), jamais le jeton lui-même. Exception au cloisonnement : architecture, partie 9.3.
 */
export async function findAccessLinkAppointment(
  db: DbClient,
  tokenHash: string,
  purpose: AccessLinkPurpose,
  now: Date,
): Promise<AccessLinkAppointment | null> {
  const link = await db.accessLink.findUnique({
    where: { tokenHash },
    select: { purpose: true, expiresAt: true, appointmentId: true },
  });
  if (!link || link.purpose !== purpose || !isAccessLinkValid(link.expiresAt, now)) {
    return null;
  }
  return { appointmentId: link.appointmentId };
}

/**
 * **Purge quotidienne** (tâche planifiée, CA4) : efface les liens expirés (`expiresAt` passé ou égal à `now`).
 * Ne lit ni rendez-vous ni client. Renvoie le nombre de liens effacés (seule information à journaliser).
 */
export async function deleteExpiredAccessLinks(db: DbClient, now: Date): Promise<number> {
  const { count } = await db.accessLink.deleteMany({ where: { expiresAt: { lte: now } } });
  return count;
}
