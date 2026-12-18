import { NextResponse } from "next/server";
import { resolveBaseURL } from "../../../../../auth/auth";
import {
  DELETED_CLIENT_COOKIE,
  deletedClientCookieOptions,
} from "../../../../../pro-clients/delete-client-flow";

/**
 * Efface le témoin `rdv_client_deleted` une fois « La fiche de {client} est supprimée. » affiché sur P7 (ticket 035,
 * revue + QA du 18/12/2026) : recharger « Vos clients » ne remontre pas le message, et le nom ne reste pas sur
 * l'appareil. Appelé par le navigateur (`DeletedNotice`) ; ne lit rien et ne touche qu'à ce témoin : aucune session
 * n'est nécessaire. Sans JavaScript, le témoin s'éteint seul au bout d'une minute.
 */
export function POST() {
  const response = new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  const isSecure = resolveBaseURL(process.env).startsWith("https://");
  response.cookies.set(DELETED_CLIENT_COOKIE, "", { ...deletedClientCookieOptions(isSecure), maxAge: 0 });
  return response;
}
