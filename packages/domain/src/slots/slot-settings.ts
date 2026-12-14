/**
 * Valeurs par défaut des créneaux, fixées par le PO le 2026-12-14 (ticket 003, `docs/sources.md`).
 * Elles sont regroupées ici pour être retrouvées et changées en un seul endroit.
 */

/** Durée d'un rendez-vous pour un nouveau professionnel (S-001). */
export const DEFAULT_APPOINTMENT_DURATION_MIN = 60;

/** Durées proposées au professionnel (S-002). */
export const APPOINTMENT_DURATION_CHOICES_MIN = [15, 30, 45, 60, 90, 120] as const;

/**
 * Délai minimal entre maintenant et le début d'un créneau réservable : 4 heures (S-003).
 * Même valeur en recette et en production (décision de l'architecte du 2026-12-14).
 */
export const MIN_BOOKING_NOTICE_MIN = 4 * 60;

/** Horizon de réservation : 30 jours glissants à partir de maintenant (S-004). */
export const BOOKING_HORIZON_DAYS = 30;

/** Fuseau d'un nouveau professionnel (architecture, partie 5.2). */
export const DEFAULT_PROFESSIONAL_TIME_ZONE = "Africa/Casablanca";

/**
 * Jours de la semaine dans l'ordre d'affichage, du lundi au dimanche (`docs/design/principes.md`, partie 5),
 * avec la numérotation de `WeeklyAvailability.weekday` (0 = dimanche … 6 = samedi).
 */
export const WEEKDAYS_FROM_MONDAY = [1, 2, 3, 4, 5, 6, 0] as const;
