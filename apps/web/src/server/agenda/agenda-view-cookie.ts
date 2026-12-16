import { AGENDA_PATH } from "@rdv/domain";

/**
 * Cookie de préférence `agendaView` (ADR 008, point 2) : l'affichage choisi au sélecteur sur cet appareil (`day`,
 * `week` ou `month`), gardé un an, renouvelé à chaque choix. Aucune donnée personnelle. Écrit seulement par le
 * sélecteur (route `/api/pro/agenda/affichage` sans JavaScript, action `rememberAgendaView` avec), jamais par
 * l'adresse seule. Interrupteur `AGENDA_VIEWS_VISIBLE` éteint : ni lu ni écrit. À citer dans la page
 * « confidentialité » (ticket 037).
 */
export const AGENDA_VIEW_COOKIE = "agendaView";

/** Un an, comme la langue (31 536 000 s). */
const AGENDA_VIEW_COOKIE_MAX_AGE_S = 60 * 60 * 24 * 365;

/**
 * Options du cookie, les mêmes pour la route et pour l'action (une seule constante, ADR 008, point 2). `Secure`
 * quand le site est servi en HTTPS, comme le témoin de réservation du ticket 015 : l'appelant le tire de l'adresse
 * publique du site (`resolveBaseURL(process.env).startsWith("https://")`). Pas d'après `NODE_ENV` : le site
 * construit, servi en HTTP sur un poste ou en CI, poserait un cookie `Secure` que WebKit sous Linux refuse.
 */
export function agendaViewCookieOptions(isSecure: boolean) {
  return {
    path: AGENDA_PATH,
    maxAge: AGENDA_VIEW_COOKIE_MAX_AGE_S,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isSecure,
  };
}
