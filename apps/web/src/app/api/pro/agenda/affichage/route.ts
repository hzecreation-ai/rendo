import { AGENDA_PATH, type AgendaView, buildAgendaHref, isAgendaView, parseAgendaDate } from "@rdv/domain";
import { type NextRequest, NextResponse } from "next/server";
import { resolveBaseURL } from "../../../../../auth/auth";
import { areAgendaViewsVisible } from "../../../../../server/feature-flags";
import { AGENDA_VIEW_COOKIE, agendaViewCookieOptions } from "../../../../../server/agenda/agenda-view-cookie";

/** Pose le cookie `agendaView`, avec les mêmes options pour les deux méthodes. */
function rememberView(response: NextResponse, view: AgendaView): void {
  const isSecure = resolveBaseURL(process.env).startsWith("https://");
  response.cookies.set(AGENDA_VIEW_COOKIE, view, agendaViewCookieOptions(isSecure));
}

/**
 * Choix de l'affichage au sélecteur, avec JavaScript (BUG-060) : `?view=week` retient l'affichage et répond sans
 * contenu ; l'écran charge ensuite la période lui-même. Valeur inconnue ou interrupteur éteint : aucun cookie.
 */
export function POST(request: NextRequest) {
  const view = request.nextUrl.searchParams.get("view");
  const response = new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  if (areAgendaViewsVisible() && isAgendaView(view)) rememberView(response, view);
  return response;
}

/**
 * Choix de l'affichage au sélecteur, sans JavaScript (ADR 008, point 2) : `?view=week&date=AAAA-MM-JJ` retient
 * l'affichage dans le cookie `agendaView` puis renvoie (303) vers `/pro?view=week&date=…`, comme le lien de langue.
 * Valeur inconnue, ou interrupteur `AGENDA_VIEWS_VISIBLE` éteint : renvoi vers `/pro`, sans cookie. Adresse
 * relative : derrière l'hébergeur, l'adresse interne du serveur n'est pas la bonne.
 */
export function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const view = searchParams.get("view");
  const isAccepted = areAgendaViewsVisible() && isAgendaView(view);
  const location = isAccepted
    ? buildAgendaHref({ view, day: parseAgendaDate(searchParams.get("date")), viewsVisible: true })
    : AGENDA_PATH;
  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: location, "Cache-Control": "no-store" },
  });
  if (isAccepted) rememberView(response, view);
  return response;
}
