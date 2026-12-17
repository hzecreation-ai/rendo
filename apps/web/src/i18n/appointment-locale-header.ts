import { isLocale } from "@rdv/i18n";

/**
 * Langue du rendez-vous passée par le relais (`proxy.ts`) à la page C4 (ticket 021-e ; décision de l'architecte du
 * 2026-12-16, S-044). En-tête **interne** : le relais l'efface toujours s'il arrive du navigateur, puis le pose
 * lui-même ; `i18n/request.ts` le lit entre le cookie de langue et la langue du navigateur.
 *
 * Hors de `/rdv/…`, le relais ne passe pas : un navigateur qui enverrait cet en-tête ailleurs ne choisirait que la
 * langue de sa propre page, comme il le peut déjà par `Accept-Language`.
 */
export const APPOINTMENT_LOCALE_HEADER = "x-appointment-locale";

/** Jeton d'une adresse de C4 (`/rdv/{jeton}`, avec ou sans barre finale), ou `null`. */
export function manageTokenFromPath(pathname: string): string | null {
  const match = /^\/rdv\/([^/]+)\/?$/.exec(pathname);
  return match?.[1] ?? null;
}

/**
 * En-têtes de la requête vue par la page : l'en-tête interne venu du navigateur est retiré ; s'il n'y a pas de
 * cookie de langue valide (le choix exprès du client l'emporte) et que l'adresse est celle de C4, la langue du
 * rendez-vous est lue par `lookupLocale` (lien `MANAGE` valide) et ajoutée. Lien inconnu ou expiré, base
 * injoignable : pas d'en-tête, la page suit le navigateur.
 */
export async function withAppointmentLocale(
  incoming: Headers,
  { pathname, cookieLocale }: { pathname: string; cookieLocale: string | undefined },
  lookupLocale: (token: string) => Promise<string | null>,
): Promise<Headers> {
  const headers = new Headers(incoming);
  headers.delete(APPOINTMENT_LOCALE_HEADER);
  if (isLocale(cookieLocale)) return headers;
  const token = manageTokenFromPath(pathname);
  if (!token) return headers;
  try {
    const locale = await lookupLocale(token);
    if (isLocale(locale)) headers.set(APPOINTMENT_LOCALE_HEADER, locale);
  } catch {
    // Base injoignable : la page suit la langue du navigateur.
  }
  return headers;
}
