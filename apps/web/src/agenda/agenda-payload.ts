import type { AgendaStatus, AgendaView, AppointmentMode } from "@rdv/domain";

/**
 * Ce que le serveur envoie pour afficher l'agenda (ticket 016-a ; ADR 008, point 4) : un seul objet sérialisable,
 * rendu par `loadAgenda` pour la page (premier affichage) et pour `GET /api/pro/agenda` (navigation, mise à jour).
 * Les heures sont déjà calculées et écrites par le serveur, dans le fuseau du professionnel (ADR 006) : le
 * navigateur ne convertit jamais d'heure. Aucun numéro de téléphone.
 */

/** Un jour et une heure déjà écrits (« Prochain rendez-vous », encadré « nouveau »). */
export interface AgendaDayTime {
  /** Jour du calendrier, `AAAA-MM-JJ` (lien « Voir ce jour »). */
  date: string;
  /** « mercredi 16 décembre » (minuscule en tête). */
  dayLabel: string;
  /** Heure de début : « 9 h 00 » (fr), « 09:00 » (ar). */
  time: string;
}

/** Une ligne de l'affichage Jour. */
export interface AgendaAppointmentItem {
  id: string;
  startTime: string;
  endTime: string;
  /** Nom de la personne attendue (seule source : la couche de données, CA3). */
  name: string;
  mode: AppointmentMode;
  status: AgendaStatus;
  /** Heure de fin passée (S-024). */
  isPast: boolean;
  /** Enregistré depuis l'ouverture de l'agenda (S-036). */
  isNew: boolean;
}

/** Nouveau rendez-vous hors de la période affichée (encadré). */
export interface AgendaNotice extends AgendaDayTime {
  id: string;
  name: string;
}

export interface AgendaPayload {
  view: AgendaView;
  /** Jour regardé, `AAAA-MM-JJ`. */
  date: string;
  /** Aujourd'hui dans le fuseau du professionnel, `AAAA-MM-JJ`. */
  today: string;
  /** Jour regardé en toutes lettres, minuscule en tête (« jeudi 17 décembre »). */
  dayLabel: string;
  /** Rendez-vous non annulés de la période (nombre du titre). */
  activeCount: number;
  /** Rendez-vous de la période, annulés compris, dans l'ordre de l'agenda. */
  appointments: AgendaAppointmentItem[];
  /** Aucun rendez-vous non annulé aujourd'hui ni plus tard (« agenda vide », S-037). */
  isAgendaEmpty: boolean;
  /** Au moins une plage horaire indiquée (sinon état « aucun créneau »). */
  hasSlots: boolean;
  /** Premier rendez-vous non annulé après la fin de la période et après maintenant (S-037). */
  nextAppointment: AgendaDayTime | null;
  /** Nouveaux rendez-vous hors de la période, par heure de début (le plus proche d'abord). */
  newElsewhere: AgendaNotice[];
  /** Ouverture de l'agenda (instant du serveur, ISO) : renvoyé tel quel à chaque mise à jour. */
  since: string;
  /** Heure de la réponse, écrite (« Dernière mise à jour »). */
  updatedAt: string;
}
