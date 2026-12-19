import {
  type DbClient,
  findAccessLinkProfessional,
  findProAccountByUserId,
  findProfessionalBySlug,
  findProfessionalByUserId,
  forClientAccount,
  getDb,
  hashAccessToken,
  type ProAccount,
  type PublicProfessional,
} from "@rdv/db";
import { cache } from "react";
import type { ThemeSet } from "../styles/themes/theme-sets";
import { getClientAccountAppointment } from "./client-account-appointment";
import {
  type AccessLinkPurpose,
  isPubliclyVisible,
  type PageArea,
  type PageThemeLookups,
  resolvePageTheme,
} from "./page-theme";

/**
 * Lectures du professionnel d'une page, depuis la base (ticket 032-b, CA1 et CA5).
 * `now` : heure de la requête, pour l'expiration des liens personnels.
 */
export function createPageThemeLookups(db: DbClient, now: () => Date = () => new Date()): PageThemeLookups {
  return {
    professionalOfUser: (userId) => findProfessionalByUserId(db, userId),
    professionalOfSlug: (slug) => findProfessionalBySlug(db, slug),
    async professionalOfAccessLink(token, purpose) {
      const tokenHash = hashAccessToken(token);
      return tokenHash ? findAccessLinkProfessional(db, tokenHash, purpose, now()) : null;
    },
    async professionalOfClientAccountAppointment(userId, appointmentId) {
      const appointment = await forClientAccount(db, userId).findAppointment(appointmentId);
      return appointment ? { theme: appointment.professional.theme, deletionRequestedAt: null } : null;
    },
  };
}

/*
 * Les mêmes lectures, faites **une seule fois par requête** (`cache` de React) : la mise en page qui pose le
 * thème et la page qui affiche le profil (nom, métier, créneaux…) partagent le même résultat. Le thème est donc
 * lu avec le reste du profil, sans requête de plus (CA5). Les écrans de l'espace du professionnel et des pages
 * de ses clients lisent le professionnel par ces fonctions, jamais directement dans la base.
 */

/**
 * Compte connecté et son profil, en une seule requête (ticket 009) : la garde de la mise en route (adresse et
 * numéro prouvés, numéro déclaré) et le thème de la mise en page partagent cette lecture.
 */
export const getProAccount = cache((userId: string): Promise<ProAccount | null> =>
  findProAccountByUserId(getDb(), userId),
);

/** Profil du professionnel connecté (`null` tant qu'il n'a pas rempli P2), tiré de la même lecture. */
export async function getProfessionalOfUser(userId: string) {
  return (await getProAccount(userId))?.professional ?? null;
}

/** Professionnel d'un lien de réservation (`/{slug}`), suppression en cours comprise. */
export const getProfessionalOfSlug = cache((slug: string) => findProfessionalBySlug(getDb(), slug));

/**
 * Professionnel dont les pages du lien peuvent être montrées, ou `null` (lien inconnu, suppression en cours) :
 * la mise en page `[slug]`, chaque page et chaque `generateMetadata` de ce groupe passent par lui et répondent
 * alors « introuvable », sans rien révéler (pas même le nom dans le titre de l'onglet). Même lecture que
 * `getProfessionalOfSlug`, sans requête de plus.
 */
export async function getVisibleProfessionalOfSlug(slug: string): Promise<PublicProfessional | null> {
  const professional = await getProfessionalOfSlug(slug);
  return isPubliclyVisible(professional) ? professional : null;
}

/** Professionnel du rendez-vous d'un lien personnel valide pour cet usage. */
export const getProfessionalOfAccessLink = cache((token: string, purpose: AccessLinkPurpose) =>
  createPageThemeLookups(getDb()).professionalOfAccessLink(token, purpose),
);

/**
 * Professionnel d'un rendez-vous ouvert depuis « Mes rendez-vous » (ticket 027-b), tiré de la lecture que la page
 * fait aussi (`getClientAccountAppointment`) : le thème ne coûte aucune requête de plus. Un professionnel en cours de
 * suppression n'est jamais rendu par cette lecture.
 */
async function getProfessionalOfClientAccountAppointment(userId: string, appointmentId: string) {
  const appointment = await getClientAccountAppointment(userId, appointmentId);
  return appointment ? { theme: appointment.professional.theme, deletionRequestedAt: null } : null;
}

const REQUEST_LOOKUPS: PageThemeLookups = {
  professionalOfUser: getProfessionalOfUser,
  professionalOfSlug: getProfessionalOfSlug,
  professionalOfAccessLink: getProfessionalOfAccessLink,
  professionalOfClientAccountAppointment: getProfessionalOfClientAccountAppointment,
};

/** Jeu de valeurs de la page en cours (fonction unique, CA1) : appelée par la mise en page de chaque groupe. */
export function getPageTheme(area: PageArea): Promise<ThemeSet> {
  return resolvePageTheme(area, REQUEST_LOOKUPS);
}
