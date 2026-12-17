import { findAccessLinkAppointment, getAppointmentLocale, getDb, hashAccessToken } from "@rdv/db";
import { LOCALE_COOKIE } from "@rdv/i18n";
import { type NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_PREFIX } from "./auth/auth";
import { getAuth } from "./auth/server";
import { withAppointmentLocale } from "./i18n/appointment-locale-header";

/**
 * Relais qui passe avant certaines pages (`config.matcher`).
 *
 * 1. Espace du professionnel (`/pro…`) : session de 60 jours GLISSANTS (ticket 008, CA1). Une page ne peut pas
 *    écrire de cookie ; ce relais le peut : quand la session a plus d'un jour, Better Auth la prolonge en base et
 *    renvoie un nouveau cookie, recopié ici dans la réponse. Il ne décide pas de l'accès : chaque page vérifie
 *    elle-même la session (`requireSessionUser`). En cas de problème (base injoignable…), la page s'affiche comme
 *    si de rien n'était.
 * 2. Écran C4 (`/rdv/{jeton}`, ticket 021-e) : langue du rendez-vous passée à la page dans un en-tête interne,
 *    quand le client n'a pas choisi sa langue (`i18n/appointment-locale-header.ts`). La mise en page racine lit la
 *    langue (`lang`, `dir`) avant que la page ne connaisse le rendez-vous : c'est donc ici qu'elle est trouvée.
 */
export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/rdv/")) return withManageLinkLocale(request);
  return withSlidingSession(request);
}

/** Langue du rendez-vous d'un lien `MANAGE` encore valide, ou `null`. Le jeton n'est écrit dans aucun journal. */
async function lookupManageLinkLocale(token: string): Promise<string | null> {
  const tokenHash = hashAccessToken(token);
  if (!tokenHash) return null;
  const db = getDb();
  const link = await findAccessLinkAppointment(db, tokenHash, "MANAGE", new Date());
  return link ? getAppointmentLocale(db, link.appointmentId) : null;
}

async function withManageLinkLocale(request: NextRequest) {
  const headers = await withAppointmentLocale(
    request.headers,
    { pathname: request.nextUrl.pathname, cookieLocale: request.cookies.get(LOCALE_COOKIE)?.value },
    lookupManageLinkLocale,
  );
  return NextResponse.next({ request: { headers } });
}

async function withSlidingSession(request: NextRequest) {
  const hasSessionCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.endsWith(`${AUTH_COOKIE_PREFIX}.session_token`));
  if (!hasSessionCookie) return NextResponse.next();

  try {
    const { headers } = await getAuth().api.getSession({ headers: request.headers, returnHeaders: true });
    const response = NextResponse.next();
    for (const cookie of headers.getSetCookie()) response.headers.append("set-cookie", cookie);
    return response;
  } catch {
    return NextResponse.next();
  }
}

export const config = {
  matcher: ["/pro", "/pro/:path*", "/rdv/:path*"],
};
