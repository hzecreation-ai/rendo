import { AGENDA_PATH, buildAgendaHref, isAgendaView, parseAgendaDate } from "@rdv/domain";
import { type NextRequest, NextResponse } from "next/server";
import { resolveBaseURL } from "../../../../../auth/auth";
import { areAgendaViewsVisible } from "../../../../../server/feature-flags";
import { AGENDA_VIEW_COOKIE, agendaViewCookieOptions } from "../../../../../server/agenda/agenda-view-cookie";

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
  if (isAccepted) {
    const isSecure = resolveBaseURL(process.env).startsWith("https://");
    response.cookies.set(AGENDA_VIEW_COOKIE, view, agendaViewCookieOptions(isSecure));
  }
  return response;
}
