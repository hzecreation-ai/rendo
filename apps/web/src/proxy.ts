import { findAccessLinkAppointment, getAppointmentLocale, getDb, hashAccessToken } from "@rdv/db";
import { LOCALE_COOKIE } from "@rdv/i18n";
import { type NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_PREFIX } from "./auth/auth";
import { getAuth } from "./auth/server";
import { type AppointmentLink, withAppointmentLocale } from "./i18n/appointment-locale-header";
import { withProRequestPath } from "./server/pro-request-path";

/**
 * Relais qui passe avant certaines pages (`config.matcher`).
 *
 * 1. Espace du professionnel (`/pro…`) et pages du compte client (`/connexion`, `/mes-rendez-vous…`, ticket 027-a,
 *    CA7) : session de 60 jours GLISSANTS (ticket 008, CA1 ; ADR 005). Une page ne peut pas
 *    écrire de cookie ; ce relais le peut : quand la session a plus d'un jour, Better Auth la prolonge en base et
 *    renvoie un nouveau cookie, recopié ici dans la réponse. Il ne décide pas de l'accès : chaque page vérifie
 *    elle-même la session (`requireSessionUser`). En cas de problème (base injoignable…), la page s'affiche comme
 *    si de rien n'était.
 * 2. Écrans C4 (`/rdv/{jeton}`, ticket 021-e) et C5 (`/visio/{jeton}`, BUG-013) : langue du rendez-vous passée à
 *    la page dans un en-tête interne, quand le client n'a pas choisi sa langue
 *    (`i18n/appointment-locale-header.ts`). La mise en page racine lit la langue (`lang`, `dir`) avant que la page
 *    ne connaisse le rendez-vous : c'est donc ici qu'elle est trouvée.
 * 3. Espace du professionnel (`/pro…`, ticket 040-a, CA5) : l'adresse demandée est passée à la page dans un en-tête
 *    interne (`server/pro-request-path.ts`), pour revenir à cette page après la preuve du numéro sur P2.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/rdv/") || pathname.startsWith("/visio/")) return withLinkLocale(request);
  return withSlidingSession(request);
}

/**
 * Langue du rendez-vous d'un lien encore valide de l'usage de la page (`MANAGE` pour C4, `JOIN_VIDEO` pour C5), ou
 * `null`. Le jeton n'est écrit dans aucun journal.
 */
async function lookupLinkLocale({ token, purpose }: AppointmentLink): Promise<string | null> {
  const tokenHash = hashAccessToken(token);
  if (!tokenHash) return null;
  const db = getDb();
  const link = await findAccessLinkAppointment(db, tokenHash, purpose, new Date());
  return link ? getAppointmentLocale(db, link.appointmentId) : null;
}

async function withLinkLocale(request: NextRequest) {
  const headers = await withAppointmentLocale(
    request.headers,
    { pathname: request.nextUrl.pathname, cookieLocale: request.cookies.get(LOCALE_COOKIE)?.value },
    lookupLinkLocale,
  );
  return NextResponse.next({ request: { headers } });
}

/** Suite de la requête ; pour `/pro…`, avec l'adresse demandée dans l'en-tête interne (point 3). */
function next(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname !== "/pro" && !pathname.startsWith("/pro/")) return NextResponse.next();
  return NextResponse.next({
    request: { headers: withProRequestPath(request.headers, { pathname, search }) },
  });
}

async function withSlidingSession(request: NextRequest) {
  const hasSessionCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.endsWith(`${AUTH_COOKIE_PREFIX}.session_token`));
  if (!hasSessionCookie) return next(request);

  try {
    const { headers } = await getAuth().api.getSession({ headers: request.headers, returnHeaders: true });
    const response = next(request);
    for (const cookie of headers.getSetCookie()) response.headers.append("set-cookie", cookie);
    return response;
  } catch {
    return next(request);
  }
}

export const config = {
  matcher: [
    "/pro",
    "/pro/:path*",
    "/connexion",
    "/mes-rendez-vous",
    "/mes-rendez-vous/:path*",
    "/rdv/:path*",
    "/visio/:path*",
  ],
};
