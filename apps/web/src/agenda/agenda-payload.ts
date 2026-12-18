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

/** Un rendez-vous de la période (ligne de l'affichage Jour, bloc ou ligne de l'affichage Semaine). */
export interface AgendaAppointmentItem {
  id: string;
  /** Jour du rendez-vous, `AAAA-MM-JJ` (colonne de la semaine). */
  date: string;
  /** Son jour en toutes lettres, minuscule en tête (nom lu des blocs de la semaine, 016-b). */
  dayLabel: string;
  startTime: string;
  endTime: string;
  /** Début et fin en minutes depuis minuit, heure du professionnel (place et hauteur du bloc, 016-b). */
  startMinute: number;
  endMinute: number;
  /** Nom de la personne attendue (seule source : la couche de données, CA3). */
  name: string;
  mode: AppointmentMode;
  status: AgendaStatus;
  /** Heure de fin passée (S-024). */
  isPast: boolean;
  /** Enregistré depuis l'ouverture de l'agenda (S-036). */
  isNew: boolean;
  /**
   * Visio dont la fenêtre d'accès est ouverte (15 min avant le début → fin + 30 min) : étiquette « Visio ouverte »
   * (ticket 022-d). Toujours faux quand l'interrupteur `VIDEO_VISIBLE` est éteint.
   */
  isVideoOpen: boolean;
  /**
   * Un message WhatsApp de ce rendez-vous à venir et non annulé est en échec : étiquette « Message en échec »
   * (ticket 021-f). Toujours faux quand l'interrupteur `REMINDERS_VISIBLE` est éteint.
   */
  isMessageFailed: boolean;
}

/** Un jour de la grille de la semaine (en-tête de colonne). */
export interface AgendaWeekDay {
  /** `AAAA-MM-JJ`. */
  date: string;
  /** « mardi 15 décembre » (titre lu de la colonne, minuscule en tête). */
  dayLabel: string;
  /** « mar. » */
  weekday: string;
  /** « 15 » */
  dayNumber: string;
}

/** Place d'un bloc parmi ceux qui se chevauchent le même jour (CA5 du 016-b). */
export interface AgendaWeekColumn {
  column: number;
  columnCount: number;
}

/** Grille de l'affichage Semaine (ticket 016-b), calculée par le serveur. */
export interface AgendaWeekGrid {
  /** Bornes de la grille, en minutes depuis minuit (heures entières). */
  startMinute: number;
  endMinute: number;
  /** Hauteur d'une heure, en em (4, ou 8 si un rendez-vous de moins de 30 min). */
  hourHeightEm: number;
  /** Heures de la colonne des heures (« 9 h », « 09:00 »), une par heure de la grille. */
  hours: string[];
  /** Les sept jours, du lundi au dimanche. */
  days: AgendaWeekDay[];
  /** Colonne de chaque bloc, par identifiant de rendez-vous. */
  columns: Record<string, AgendaWeekColumn>;
}

/** Nouveau rendez-vous hors de la période affichée (encadré). */
export interface AgendaNotice extends AgendaDayTime {
  id: string;
  name: string;
}

/** Un jour du mois (case de la grille, ligne du mois en liste ; ticket 016-c). */
export interface AgendaMonthDay {
  /** `AAAA-MM-JJ` (lien vers l'affichage Jour). */
  date: string;
  /** « 15 » */
  dayNumber: string;
  /** « mardi 15 décembre » (nom lu de la case, minuscule en tête). */
  dayLabel: string;
  /** « mardi 15 » (ligne du mois en liste, minuscule en tête). */
  listLabel: string;
  /** Rendez-vous non annulés de ce jour, passés compris (S-035). */
  count: number;
}

/** Affichage Mois (ticket 016-c), calculé par le serveur : des nombres par jour, aucun nom de client. */
export interface AgendaMonthGrid {
  /** En-têtes des sept colonnes, du lundi au dimanche : nom entier (lu) et court (écrit sur téléphone). */
  weekdays: { long: string; short: string }[];
  /** Semaines de la grille ; `null` pour une case hors du mois. */
  weeks: (AgendaMonthDay | null)[][];
  /** Nouveaux rendez-vous dans le mois : annoncés au lecteur d'écran, sans étiquette dans la case (CA6). */
  newInPeriod: AgendaNotice[];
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
  /** Rendez-vous de la période, annulés compris, dans l'ordre de l'agenda (vide en Mois : des nombres seulement). */
  appointments: AgendaAppointmentItem[];
  /** Grille de la semaine : seulement pour l'affichage Semaine, sinon `null`. */
  week: AgendaWeekGrid | null;
  /** Nombres du mois : seulement pour l'affichage Mois, sinon `null`. */
  month: AgendaMonthGrid | null;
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
