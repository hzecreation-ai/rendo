// Lectures des pages publiques (ticket 032-b) : retrouver le professionnel d'une page vue par ses clients,
// d'après le lien de réservation (`/{slug}`) ou un lien personnel de rendez-vous (`/rdv/{jeton}`,
// `/visio/{jeton}`). Aucune session ici : c'est le lien lui-même qui désigne le professionnel.
//
// Cloisonnement (ticket 002, CA4) : ces fonctions ne renvoient que des données du **professionnel**, jamais
// celles d'un client ni d'un rendez-vous. `findAccessLinkProfessional` traverse le rendez-vous pour atteindre son
// professionnel, sans rien en renvoyer : le jeton (dont seul le hash est gardé) vaut autorisation.
import { isAccessLinkValid, isWellFormedSlug } from "@rdv/domain";
import type { DbClient } from "./client";
import type { AccessLinkPurpose, Professional } from "./generated/prisma/client";

/**
 * Ce que les pages du lien savent du professionnel : tout le profil **sauf son numéro déclaré** (ticket 009,
 * CA6 ter : il sert seulement à se connecter, jamais montré aux clients).
 */
export type PublicProfessional = Omit<Professional, "declaredPhoneE164">;

/** Professionnel d'un lien de réservation, ou `null`. Les règles d'affichage (suppression en cours) sont à l'appelant. */
export async function findProfessionalBySlug(db: DbClient, slug: string): Promise<PublicProfessional | null> {
  // Ce qui ne peut pas être un lien (`favicon.ico`, texte démesuré…) n'interroge pas la base.
  if (!isWellFormedSlug(slug)) {
    return null;
  }
  return db.professional.findUnique({ where: { slug }, omit: { declaredPhoneE164: true } });
}

/** Ce qu'une page ouverte par un lien personnel sait du professionnel du rendez-vous. */
export type AccessLinkProfessional = Pick<Professional, "theme" | "deletionRequestedAt">;

/**
 * Professionnel du rendez-vous d'un lien personnel encore valide pour cet usage, ou `null` (lien inconnu,
 * expiré ou d'un autre usage : la page ne dit pas lequel). `tokenHash` est le hash du jeton reçu, jamais le
 * jeton lui-même.
 */
export async function findAccessLinkProfessional(
  db: DbClient,
  tokenHash: string,
  purpose: AccessLinkPurpose,
  now: Date,
): Promise<AccessLinkProfessional | null> {
  const link = await db.accessLink.findUnique({
    where: { tokenHash },
    select: {
      purpose: true,
      expiresAt: true,
      appointment: { select: { professional: { select: { theme: true, deletionRequestedAt: true } } } },
    },
  });
  if (!link || link.purpose !== purpose || !isAccessLinkValid(link.expiresAt, now)) {
    return null;
  }
  return link.appointment.professional;
}
