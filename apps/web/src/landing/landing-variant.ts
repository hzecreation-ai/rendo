import { LANDING_PATHS } from "../seo/site";

/**
 * Page de présentation avec le lien « Conditions de l'abonnement » au pied (ticket 059-p). La page est rendue à l'avance
 * (ADR 007), alors que les réglages de l'abonnement sont lus sur le serveur en marche : deux variantes sont donc
 * préparées, et le relais (`proxy.ts`) sert l'une ou l'autre à la même adresse, `/` ou `/ar`.
 */
export const LANDING_VARIANTS = [
  { path: LANDING_PATHS.fr, withTerms: "/conditions/presentation" },
  { path: LANDING_PATHS.ar, withTerms: "/ar/conditions/presentation" },
] as const;
