/** La langue choisie est retenue un an. */
const LOCALE_COOKIE_MAX_AGE_S = 60 * 60 * 24 * 365;

/**
 * Réglages du cookie de langue (ticket 007), partagés par le lien de langue `/langue` et par le changement de
 * langue des Réglages du professionnel (ticket 020) : les deux posent le même cookie.
 */
export const LOCALE_COOKIE_OPTIONS = {
  path: "/",
  maxAge: LOCALE_COOKIE_MAX_AGE_S,
  sameSite: "lax",
  httpOnly: true,
} as const;
