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
export type { ExistingAppointment, FreeSlot, FreeSlotsInput, WeeklyAvailabilityRange } from "./free-slots";
export { normalizeTimeZone, resolveClientTimeZone } from "./client-time-zone";
export { formatTimeForClient, formatTimeOfDay, formatTimeZoneLabel } from "./format-time";
export type { ClientTimeDisplay, ZonedTimeText } from "./format-time";

// Ticket 010 : semaine type de l'écran P3 « Vos créneaux » (contrôles, propositions, écriture des plages).
export {
  DEFAULT_NEW_RANGE,
  END_OF_DAY,
  MAX_WEEKLY_RANGES,
  MINUTES_PER_DAY,
  NEW_RANGE_LENGTH_MIN,
  QUARTER_HOUR_MIN,
  SLOT_PRESET_IDS,
  WEEKDAY_KEYS,
  applyPreset,
  checkWeeklySchedule,
  findChangedVideoRanges,
  formatClockTime,
  formatTimeChoice,
  formatTimeRange,
  isQuarterHour,
  isRangeShorterThan,
  matchPresets,
  nextRangeTimes,
  parseTimeInput,
  presetTimes,
  rangeMinutes,
  removePreset,
  setAllModes,
  sortDraftRanges,
  timeChoices,
  toTimeInput,
} from "./weekly-schedule";
export type {
  CheckedRange,
  DraftRange,
  RangeErrorCode,
  RangeIssue,
  SlotPresetId,
  WeekdayKey,
  WeeklyScheduleCheck,
} from "./weekly-schedule";
