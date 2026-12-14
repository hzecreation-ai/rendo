// Créneaux libres, fuseaux horaires et affichage des heures (ticket 003).
export {
  APPOINTMENT_DURATION_CHOICES_MIN,
  BOOKING_HORIZON_DAYS,
  DEFAULT_APPOINTMENT_DURATION_MIN,
  DEFAULT_PROFESSIONAL_TIME_ZONE,
  MIN_BOOKING_NOTICE_MIN,
  WEEKDAYS_FROM_MONDAY,
} from "./slot-settings";
export { computeFreeSlots } from "./free-slots";
export type {
  AvailabilityMode,
  ExistingAppointment,
  FreeSlot,
  FreeSlotsInput,
  WeeklyAvailabilityRange,
} from "./free-slots";
export { normalizeTimeZone, resolveClientTimeZone } from "./client-time-zone";
export { formatTimeForClient, formatTimeOfDay, formatTimeZoneLabel } from "./format-time";
export type { ClientTimeDisplay, DisplayLocale, ZonedTimeText } from "./format-time";
