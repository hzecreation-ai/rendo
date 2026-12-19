import { DEFAULT_THEME_SET, professionalThemeSet, type ThemeSet } from "../styles/themes/theme-sets";

/**
 * Jeu de valeurs de chaque page (ticket 032-b, CA1 ; ADR 007 ; themes.md, partie 5). Règle unique : le thème
 * suit le professionnel connu ; si aucun professionnel précis n'est concerné, c'est l'identité du produit.
 *
 * - `pro-space` : espace du professionnel connecté (`/pro/…` à partir de P2) ; tant que son profil n'existe pas
 *   (P2, premier passage), thème A « Argile », celui qu'il aura (CA4) ;
 * - `booking-link` : pages de son lien (`/{slug}` et ses sous-pages), d'après le professionnel du lien ;
 * - `appointment-link` : pages d'un lien personnel (`/rdv/{jeton}`, `/visio/{jeton}`), d'après le professionnel
 *   du rendez-vous ;
 * - `client-account-appointment` : C4 ouvert depuis « Mes rendez-vous » (`/mes-rendez-vous/{id}`, ticket 027-b),
 *   d'après le professionnel du rendez-vous lu par le compte client connecté (`forClientAccount`) ;
 * - `product` : tout le reste (P1, pages communes, « introuvable », « lien expiré »…).
 *
 * Lien inconnu, jeton invalide ou expiré, professionnel en cours de suppression : identité du produit, pour ne
 * rien révéler (CA3). Les pages du lien répondent alors « introuvable » (mise en page `[slug]`).
 */
export type PageArea =
  | { kind: "product" }
  | { kind: "pro-space"; userId: string }
  | { kind: "booking-link"; slug: string }
  | { kind: "appointment-link"; token: string; purpose: AccessLinkPurpose }
  | { kind: "client-account-appointment"; userId: string; appointmentId: string };

/** Usage d'un lien personnel : gérer son rendez-vous (`/rdv/…`) ou entrer dans la visio (`/visio/…`). */
export type AccessLinkPurpose = "MANAGE" | "JOIN_VIDEO";

/** Ce que la règle a besoin de savoir d'un professionnel. */
export interface ThemedProfessional {
  theme: string;
  deletionRequestedAt: Date | null;
}

/**
 * Lectures du professionnel concerné. En production, ce sont les lectures **déjà faites par la page** (profil
 * lu une fois par requête, `server/request-professional.ts`) : le thème ne coûte aucune requête de plus (CA5).
 */
export interface PageThemeLookups {
  professionalOfUser(userId: string): Promise<ThemedProfessional | null>;
  professionalOfSlug(slug: string): Promise<ThemedProfessional | null>;
  professionalOfAccessLink(token: string, purpose: AccessLinkPurpose): Promise<ThemedProfessional | null>;
  /** Professionnel d'un rendez-vous du compte client connecté, ou `null` (pas le sien, inconnu…). */
  professionalOfClientAccountAppointment(
    userId: string,
    appointmentId: string,
  ): Promise<ThemedProfessional | null>;
}

/** Professionnel dont les clients peuvent encore voir les pages (pas de suppression en cours). */
export function isPubliclyVisible(
  professional: ThemedProfessional | null,
): professional is ThemedProfessional {
  return professional !== null && professional.deletionRequestedAt === null;
}

export async function resolvePageTheme(area: PageArea, lookups: PageThemeLookups): Promise<ThemeSet> {
  switch (area.kind) {
    case "product":
      return "brand";
    case "pro-space": {
      const professional = await lookups.professionalOfUser(area.userId);
      return professional ? professionalThemeSet(professional.theme) : DEFAULT_THEME_SET;
    }
    case "booking-link": {
      const professional = await lookups.professionalOfSlug(area.slug);
      return isPubliclyVisible(professional) ? professionalThemeSet(professional.theme) : "brand";
    }
    case "appointment-link": {
      const professional = await lookups.professionalOfAccessLink(area.token, area.purpose);
      return isPubliclyVisible(professional) ? professionalThemeSet(professional.theme) : "brand";
    }
    case "client-account-appointment": {
      const professional = await lookups.professionalOfClientAccountAppointment(
        area.userId,
        area.appointmentId,
      );
      return isPubliclyVisible(professional) ? professionalThemeSet(professional.theme) : "brand";
    }
  }
}
