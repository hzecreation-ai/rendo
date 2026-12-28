import { findAccessLinkAppointment, getAppointmentLocale, getDb, hashAccessToken } from "@rdv/db";
import { LOCALE_COOKIE } from "@rdv/i18n";
import { type NextRequest, NextResponse } from "next/server";
import { findAdminAccount } from "./admin/admin-account";
import { isAdminPath, withAdminVisibility } from "./admin/admin-address";
import { AUTH_COOKIE_PREFIX } from "./auth/auth";
import { describeAuthError } from "./auth/auth-journal";
import { getAuth } from "./auth/server";
import { type AppointmentLink, withAppointmentLocale } from "./i18n/appointment-locale-header";
import { LANDING_VARIANTS } from "./landing/landing-variant";
import { readAdminSettings } from "./server/admin-config";
import { withProRequestPath } from "./server/pro-request-path";
import { areTermsPublished } from "./terms/terms-links";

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
 *    interne (`server/pro-request-path.ts`), pour revenir à cette page après la preuve du numéro sur P2 ; la méthode
 *    aussi (BUG-058).
 * 4. Administration (`/admin…`, ticket 059-k, CA6) : pour toute autre personne que l'administrateur, la réponse est
 *    celle d'une adresse inconnue (`admin/admin-address.ts`), sans prolonger la session ni écrire de cookie : rien ne
 *    distingue ces adresses. L'accès lui-même reste décidé par `requireAdmin`, dans chaque page et chaque action.
 * 5. Page de présentation (`/`, `/ar`, ticket 059-p) : sa variante avec le lien vers les conditions de l'abonnement,
 *    dès que celui-ci est réglé (`landing/landing-variant.ts`). Ni base, ni session.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/rdv/") || pathname.startsWith("/visio/")) return withLinkLocale(request);
  const variant = LANDING_VARIANTS.find(({ path, withTerms }) => pathname === path || pathname === withTerms);
  if (variant) return withLandingVariant(request, variant);
  if (isAdminPath(pathname)) return withAdminHidden(request);
  return withSlidingSession(request);
}

/** La variante n'a pas d'adresse à elle : demandée directement, elle renvoie à la page de présentation. */
function withLandingVariant(request: NextRequest, { path, withTerms }: (typeof LANDING_VARIANTS)[number]) {
  const url = request.nextUrl.clone();
  if (url.pathname === withTerms) {
    url.pathname = path;
    return NextResponse.redirect(url);
  }
  if (!areTermsPublished()) return NextResponse.next();
  url.pathname = withTerms;
  return NextResponse.rewrite(url);
}

async function withAdminHidden(request: NextRequest) {
  const isAdmin = await isAdministrator(request);
  const headers = withAdminVisibility(request.headers, isAdmin);
  return isAdmin ? withSlidingSession(request, headers) : NextResponse.next({ request: { headers } });
}

/** En cas de panne : non, sans détail à l'écran. */
async function isAdministrator(request: NextRequest): Promise<boolean> {
  if (!hasSessionCookie(request)) return false;
  try {
    const settings = readAdminSettings();
    if (settings.adminEmail === null) return false;
    const deps = { auth: getAuth(), db: getDb(), requestHeaders: request.headers, settings };
    return (await findAdminAccount(deps)) !== null;
  } catch (error) {
    console.error("Administration : compte illisible, adresse cachée.", describeAuthError([error]));
    return false;
  }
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

/**
 * Suite de la requête ; pour `/pro…`, avec l'adresse demandée dans l'en-tête interne (point 3) ; pour l'administration,
 * avec les en-têtes déjà préparés (`headers`, point 4).
 */
function next(request: NextRequest, headers?: Headers) {
  if (headers) return NextResponse.next({ request: { headers } });
  const { pathname, search } = request.nextUrl;
  if (pathname !== "/pro" && !pathname.startsWith("/pro/")) return NextResponse.next();
  return NextResponse.next({
    request: { headers: withProRequestPath(request.headers, { pathname, search }, request.method) },
  });
}

function hasSessionCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some((cookie) => cookie.name.endsWith(`${AUTH_COOKIE_PREFIX}.session_token`));
}

async function withSlidingSession(request: NextRequest, forwarded?: Headers) {
  if (!hasSessionCookie(request)) return next(request, forwarded);

  try {
    const { headers } = await getAuth().api.getSession({ headers: request.headers, returnHeaders: true });
    const response = next(request, forwarded);
    for (const cookie of headers.getSetCookie()) response.headers.append("set-cookie", cookie);
    return response;
  } catch {
    return next(request, forwarded);
  }
}

export const config = {
  matcher: [
    "/",
    "/ar",
    "/conditions/presentation",
    "/ar/conditions/presentation",
    "/pro",
    "/pro/:path*",
    "/admin",
    "/admin/:path*",
    "/connexion",
    "/mes-rendez-vous",
    "/mes-rendez-vous/:path*",
    "/rdv/:path*",
    "/visio/:path*",
  ],
};
