import { boundAgendaSince } from "@rdv/domain";
import { type NextRequest, NextResponse } from "next/server";
import {
  agendaScopeOf,
  loadAgenda,
  readAgendaRequest,
  requestLocale,
} from "../../../../server/agenda/agenda-request-context";
import { areRemindersVisible, isVideoVisible } from "../../../../server/feature-flags";
import { readReadyProForApi } from "../../../../server/pro-guard";

/** Réponse jamais gardée en cache : elle est propre au professionnel connecté et change à chaque réservation. */
const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * Données de l'agenda pour une période (ticket 016-a ; ADR 008, points 4 et 5) : `GET /api/pro/agenda?date=…&since=…`
 * (et `view=` si l'interrupteur est allumé). Sert la navigation (flèches, « Aujourd'hui », « Voir ce jour ») et la
 * mise à jour toutes les 30 s. Session obligatoire : 401 ou 403, jamais de renvoi. Ne lit que les données du
 * professionnel connecté (`forProfessional`, identifiant tiré de la session).
 */
export async function GET(request: NextRequest) {
  const access = await readReadyProForApi();
  if (!access.isAllowed) return new NextResponse(null, { status: access.status, headers: NO_STORE });

  const now = new Date();
  const { professional } = access;
  const { searchParams } = request.nextUrl;
  try {
    const [{ view, day }, locale] = await Promise.all([
      readAgendaRequest(
        { view: searchParams.get("view") ?? undefined, date: searchParams.get("date") ?? undefined },
        professional,
        now,
      ),
      requestLocale(),
    ]);
    const payload = await loadAgenda({
      scope: agendaScopeOf(professional),
      timeZone: professional.timeZone,
      locale,
      view,
      day,
      since: boundAgendaSince(searchParams.get("since"), now),
      now,
      isVideoVisible: isVideoVisible(),
      isRemindersVisible: areRemindersVisible(),
    });
    return NextResponse.json(payload, { headers: NO_STORE });
  } catch (error) {
    console.error("Agenda : lecture impossible", { name: (error as Error | null)?.name });
    return new NextResponse(null, { status: 500, headers: NO_STORE });
  }
}
