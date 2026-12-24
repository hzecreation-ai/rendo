/** La langue choisie est retenue un an. */
const LOCALE_COOKIE_MAX_AGE_S = 60 * 60 * 24 * 365;

/**
 * Réglages du cookie de langue (ticket 007), partagés par le lien de langue `/langue` et par le changement de
 * langue des Réglages du professionnel (ticket 020) : les deux posent le même cookie. `Secure` quand le site est servi
 * en HTTPS (BUG-041) : l'appelant le tire de l'adresse publique du site, comme pour `agendaViewCookieOptions`.
 */
export function localeCookieOptions(isSecure: boolean) {
  return {
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE_S,
    sameSite: "lax" as const,
    httpOnly: true,
    secure: isSecure,
  };
}
