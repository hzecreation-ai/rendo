// Lectures des pages publiques (ticket 032-b) : retrouver le professionnel d'une page vue par ses clients,
// d'après le lien de réservation (`/{slug}`) ou un lien personnel de rendez-vous (`/rdv/{jeton}`,
// `/visio/{jeton}`). Aucune session ici : c'est le lien lui-même qui désigne le professionnel.
//
// Cloisonnement (ticket 002, CA4) : ces fonctions ne renvoient que des données du **professionnel**, jamais
// celles d'un client ni d'un rendez-vous. `findAccessLinkProfessional` traverse le rendez-vous pour atteindre son
// professionnel, sans rien en renvoyer : le jeton (dont seul le hash est gardé) vaut autorisation.
import type { DbClient } from "./client";
import type { AccessLinkPurpose, Professional } from "./generated/prisma/client";

/** Au-delà, ce n'est pas un lien de professionnel : inutile d'interroger la base. */
const SLUG_MAX_LENGTH = 100;

/** Professionnel d'un lien de réservation, ou `null`. Les règles d'affichage (suppression en cours) sont à l'appelant. */
export async function findProfessionalBySlug(db: DbClient, slug: string): Promise<Professional | null> {
  if (slug.length === 0 || slug.length > SLUG_MAX_LENGTH) {
    return null;
  }
  return db.professional.findUnique({ where: { slug } });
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
  if (!link || link.purpose !== purpose || link.expiresAt.getTime() <= now.getTime()) {
    return null;
  }
  return link.appointment.professional;
}
