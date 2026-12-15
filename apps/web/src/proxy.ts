import { type NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_PREFIX } from "./auth/auth";
import { getAuth } from "./auth/server";

/**
 * Session de 60 jours GLISSANTS (ticket 008, CA1). Une page ne peut pas écrire de cookie ; ce relais, qui
 * passe avant chaque page de l'espace du professionnel, le peut : quand la session a plus d'un jour,
 * Better Auth la prolonge en base et renvoie un nouveau cookie, recopié ici dans la réponse.
 *
 * Il ne décide pas de l'accès : chaque page vérifie elle-même la session (`requireSessionUser`).
 * En cas de problème (base injoignable…), la page s'affiche comme si de rien n'était.
 */
export async function proxy(request: NextRequest) {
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
  matcher: ["/pro", "/pro/:path*"],
};
