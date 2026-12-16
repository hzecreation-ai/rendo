"use server";

import { isAgendaView } from "@rdv/domain";
import { cookies } from "next/headers";
import { resolveBaseURL } from "../../../../../auth/auth";
import { AGENDA_VIEW_COOKIE, agendaViewCookieOptions } from "../../../../../server/agenda/agenda-view-cookie";
import { areAgendaViewsVisible } from "../../../../../server/feature-flags";

/**
 * Choix de l'affichage au sélecteur, avec JavaScript (ADR 008, point 2) : retient l'affichage dans le cookie
 * `agendaView`, avec les mêmes options que la route sans JavaScript ; la période est ensuite chargée comme pour une
 * flèche. Interrupteur éteint ou valeur inconnue : rien n'est écrit.
 */
export async function rememberAgendaView(view: unknown): Promise<void> {
  if (!areAgendaViewsVisible() || !isAgendaView(view)) return;
  const isSecure = resolveBaseURL(process.env).startsWith("https://");
  (await cookies()).set(AGENDA_VIEW_COOKIE, view, agendaViewCookieOptions(isSecure));
}
