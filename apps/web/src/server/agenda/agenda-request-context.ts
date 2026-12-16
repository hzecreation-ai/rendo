import { type ProfessionalScope, forProfessional, getDb } from "@rdv/db";
import {
  type AgendaView,
  type CalendarDay,
  type Locale,
  getCalendarDay,
  resolveAgendaRequest,
} from "@rdv/domain";
import { DEFAULT_LOCALE, isLocale } from "@rdv/i18n";
import { cookies, headers } from "next/headers";
import { getLocale } from "next-intl/server";
import { isMobileDevice } from "../device-class";
import { areAgendaViewsVisible } from "../feature-flags";
import { AGENDA_VIEW_COOKIE } from "./agenda-view-cookie";
import { loadAgenda } from "./load-agenda";

/** Professionnel connecté, tel que l'agenda en a besoin (identifiant tiré de la session, jamais de l'adresse). */
export interface AgendaOwner {
  id: string;
  timeZone: string;
}

/** Paramètres de l'adresse de l'agenda, tels que reçus (une valeur, plusieurs, ou rien). */
export interface AgendaSearchParams {
  view?: string | string[];
  date?: string | string[];
}

/**
 * Affichage et jour demandés, lus de la même façon par la page et par la route de l'agenda (ADR 008, points 1 et
 * 3). Le cookie `agendaView` et la classe d'appareil ne sont lus que si l'interrupteur est allumé.
 */
export async function readAgendaRequest(
  params: AgendaSearchParams,
  owner: AgendaOwner,
  now: Date,
): Promise<{ view: AgendaView; day: CalendarDay; viewsVisible: boolean }> {
  const viewsVisible = areAgendaViewsVisible();
  const [cookieStore, headerStore] = viewsVisible ? await Promise.all([cookies(), headers()]) : [null, null];
  const request = resolveAgendaRequest({
    viewParam: params.view,
    dateParam: params.date,
    storedView: cookieStore?.get(AGENDA_VIEW_COOKIE)?.value,
    isMobileDevice: headerStore ? isMobileDevice(headerStore) : false,
    viewsVisible,
    today: getCalendarDay(now, owner.timeZone),
  });
  return { ...request, viewsVisible };
}

/** Langue de la requête (cookie, sinon navigateur), pour écrire dates et heures. */
export async function requestLocale(): Promise<Locale> {
  const locale = await getLocale();
  return isLocale(locale) ? locale : DEFAULT_LOCALE;
}

/** Couche d'accès du professionnel connecté (identifiant tiré de la session). */
export function agendaScopeOf(owner: AgendaOwner): ProfessionalScope {
  return forProfessional(getDb(), owner.id);
}

export { loadAgenda };
