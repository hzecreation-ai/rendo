import { isLocale } from "@rdv/i18n";

/**
 * Langue du rendez-vous passée par le relais (`proxy.ts`) aux pages ouvertes par un lien du client : C4
 * (`/rdv/{jeton}`, ticket 021-e ; décision de l'architecte du 2026-12-16, S-044) et C5 (`/visio/{jeton}`, BUG-013).
 * En-tête **interne** : le relais l'efface toujours s'il arrive du navigateur, puis le pose lui-même ;
 * `i18n/request.ts` le lit entre le cookie de langue et la langue du navigateur.
 *
 * Hors de `/rdv/…` et `/visio/…`, le relais ne passe pas : un navigateur qui enverrait cet en-tête ailleurs ne
 * choisirait que la langue de sa propre page, comme il le peut déjà par `Accept-Language`.
 */
export const APPOINTMENT_LOCALE_HEADER = "x-appointment-locale";

/** Usage du lien attendu pour chaque page : `MANAGE` pour C4, `JOIN_VIDEO` pour C5. */
export type AppointmentLinkPurpose = "MANAGE" | "JOIN_VIDEO";

/** Jeton d'un lien du client et son usage. */
export type AppointmentLink = { token: string; purpose: AppointmentLinkPurpose };

const LINK_PATHS: readonly { pattern: RegExp; purpose: AppointmentLinkPurpose }[] = [
  { pattern: /^\/rdv\/([^/]+)\/?$/, purpose: "MANAGE" },
  { pattern: /^\/visio\/([^/]+)\/?$/, purpose: "JOIN_VIDEO" },
];

/** Jeton et usage d'une adresse de C4 ou de C5 (avec ou sans barre finale), ou `null`. */
export function appointmentLinkFromPath(pathname: string): AppointmentLink | null {
  for (const { pattern, purpose } of LINK_PATHS) {
    const token = pattern.exec(pathname)?.[1];
    if (token) return { token, purpose };
  }
  return null;
}

/**
 * En-têtes de la requête vue par la page : l'en-tête interne venu du navigateur est retiré ; s'il n'y a pas de
 * cookie de langue valide (le choix exprès du client l'emporte) et que l'adresse est celle de C4 ou de C5, la
 * langue du rendez-vous est lue par `lookupLocale` (lien valide de l'usage de la page) et ajoutée. Lien inconnu ou
 * expiré, base injoignable : pas d'en-tête, la page suit le navigateur.
 */
export async function withAppointmentLocale(
  incoming: Headers,
  { pathname, cookieLocale }: { pathname: string; cookieLocale: string | undefined },
  lookupLocale: (link: AppointmentLink) => Promise<string | null>,
): Promise<Headers> {
  const headers = new Headers(incoming);
  headers.delete(APPOINTMENT_LOCALE_HEADER);
  if (isLocale(cookieLocale)) return headers;
  const link = appointmentLinkFromPath(pathname);
  if (!link) return headers;
  try {
    const locale = await lookupLocale(link);
    if (isLocale(locale)) headers.set(APPOINTMENT_LOCALE_HEADER, locale);
  } catch {
    // Base injoignable : la page suit la langue du navigateur.
  }
  return headers;
}
