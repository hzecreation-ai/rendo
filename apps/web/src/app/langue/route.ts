import { isLocale, LOCALE_COOKIE } from "@rdv/i18n";
import { type NextRequest, NextResponse } from "next/server";
import { resolveBaseURL } from "../../auth/auth";
import { localeCookieOptions } from "../../i18n/locale-cookie";
import { safeReturnPath } from "../../i18n/return-path";

/**
 * Lien de langue (ticket 007) : `/langue?vers=ar&retour=/chemin` retient la langue dans un cookie puis
 * renvoie à la page d'où l'on vient, sans JavaScript. Une langue inconnue ne change rien.
 * Le renvoi utilise une adresse relative : derrière l'hébergeur, l'adresse interne du serveur n'est pas la bonne.
 */
export function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const targetLocale = searchParams.get("vers");
  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: safeReturnPath(searchParams.get("retour")), "Cache-Control": "no-store" },
  });
  if (isLocale(targetLocale)) {
    const isSecure = resolveBaseURL(process.env).startsWith("https://");
    response.cookies.set(LOCALE_COOKIE, targetLocale, localeCookieOptions(isSecure));
  }
  return response;
}
