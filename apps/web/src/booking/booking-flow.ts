import {
  type AppointmentMode,
  BOOKING_RATE_LIMITS,
  type BookingReturnError,
  CLIENT_NAME_MAX_LENGTH,
  CLIENT_PHONE_INPUT_MAX_LENGTH,
  type ClientNameError,
  type Locale,
  type RateLimitDecision,
  type RateLimitRule,
  checkClientName,
  maskPhoneNumber,
  normalizeClientName,
  parseClientPhone,
  planReminders,
  selectReminderTemplate,
} from "@rdv/domain";
import type { SlotCheck } from "./free-slots-loader";

/**
 * Envoi de l'écran C2 « Vos coordonnées » (ticket 015) : ce module décide de la réponse ; les services (base,
 * limitation de débit, journal) lui sont fournis, pour être testé sans base (`booking-flow.test.ts`). L'action
 * serveur de la page le branche sur les vrais services (`app/(app)/[slug]/reserver/actions.ts`).
 *
 * Ordre (réponse de l'architecte du 2026-12-15, questions 2 et 3) : clé de réservation déjà connue → C3 sans rien
 * compter (double appui, renvoi après coupure, « Retour ») ; limites par adresse IP ; champs ; créneau revérifié, et
 * clé relue s'il n'est plus libre (BUG-053) ; limites par numéro et par professionnel ; enregistrement. Après un
 * conflit à l'enregistrement, relecture par la clé, hors de la transaction qui a échoué.
 */

/** Ce que le client a tapé (gardé à l'écran en cas d'erreur). */
export interface BookingFormValues {
  name: string;
  phone: string;
}

export interface BookingFieldErrors {
  name?: ClientNameError;
  phone?: "invalidPhone";
}

/** Erreur de tout le formulaire (encadré en haut, `role="alert"`). */
export type BookingFormError = "failed" | "tooManyAttempts";

export interface BookingFormState {
  values: BookingFormValues;
  errors: BookingFieldErrors;
  formError: BookingFormError | null;
}

/** Taille maximale de ce que le serveur accepte d'un champ, avant toute vérification. */
export const BOOKING_FIELD_LIMITS = {
  name: CLIENT_NAME_MAX_LENGTH * 4,
  phone: CLIENT_PHONE_INPUT_MAX_LENGTH * 2,
  startsAt: 32,
  mode: 16,
  bookingKey: 64,
} as const;

/** Un envoi du formulaire de C2. */
export interface BookingRequest {
  values: BookingFormValues;
  /** Instant de début du créneau (champ caché `startsAt`, déjà lu comme dans l'adresse de C2). */
  startsAt: Date;
  /** Mode affiché sur C2 (champ caché) : refusé s'il n'est plus celui de la plage. */
  mode: string;
  /** Clé de réservation tirée au rendu de C2 (champ caché). */
  bookingKey: string;
  /** Langue de l'interface du client : celle de ses rappels. */
  locale: Locale;
  /** Professionnel du lien (limite par professionnel). */
  professionalId: string;
  /** Adresse IP du navigateur (limitation de débit seulement, jamais gardée en clair). */
  ip: string;
}

export interface BookingByKey {
  appointmentId: string;
  phoneE164: string;
}

export interface NewBookingReminder {
  kind: "DAY_BEFORE" | "HOUR_BEFORE";
  status: "PLANNED" | "SKIPPED";
  dueAt: Date;
  templateName: string;
  locale: Locale;
}

/** Réservation prête à enregistrer. */
export interface ValidBooking {
  bookedName: string;
  phoneE164: string;
  startsAt: Date;
  endsAt: Date;
  mode: AppointmentMode;
  bookingKey: string;
  reminders: NewBookingReminder[];
}

/**
 * Erreurs d'enregistrement que le parcours sait reconnaître (les autres sont imprévues). `SLOT_UNAVAILABLE` : les
 * réservations, ou celles en visio, ont fermé depuis l'affichage (ticket 059-e) ; la raison s'arrête aux services.
 */
export type BookConflict = "SLOT_TAKEN" | "SLOT_UNAVAILABLE" | "BOOKING_KEY_TAKEN";

export interface BookingServices {
  now(): Date;
  /** Rendez-vous de ce professionnel qui porte déjà cette clé, avec le numéro de sa fiche. */
  findByBookingKey(bookingKey: string): Promise<BookingByKey | null>;
  consumeRateLimit(rule: RateLimitRule, subject: string): Promise<RateLimitDecision>;
  /** L'heure est-elle libre maintenant (recalcul sur le serveur) ? */
  checkSlot(startsAt: Date): Promise<SlotCheck>;
  /** Enregistre ; renvoie l'identifiant du rendez-vous, ou le conflit reconnu. */
  book(booking: ValidBooking): Promise<{ appointmentId: string } | { conflict: BookConflict }>;
  /**
   * Réservation **nouvelle** enregistrée (ticket 024, CA4) : prévenir le professionnel, après la réponse. Jamais
   * appelée pour un double envoi du même formulaire. Ne doit ni attendre ni lever d'erreur.
   */
  onBooked(appointmentId: string): void;
  /** Journal du serveur : jamais de numéro en entier, jamais d'adresse IP, jamais le message d'une erreur. */
  log(level: "warn" | "error", message: string, details: Record<string, string>): void;
}

export type BookingOutcome =
  | { kind: "booked"; appointmentId: string }
  | { kind: "state"; state: BookingFormState }
  | { kind: "backToSlots"; reason: BookingReturnError };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MODES: readonly string[] = ["VIDEO", "IN_PERSON"];

/** Vérifie le nom et le numéro (mêmes règles que le navigateur pour le nom ; le numéro seulement ici). */
export function validateBookingDetails(
  values: BookingFormValues,
): { ok: true; name: string; phoneE164: string } | { ok: false; errors: BookingFieldErrors } {
  const name = normalizeClientName(values.name);
  const phone = parseClientPhone(values.phone);
  const errors: BookingFieldErrors = {};
  const nameError = checkClientName(name);
  if (nameError) errors.name = nameError;
  if (!phone.ok) errors.phone = "invalidPhone";
  if (nameError || !phone.ok) return { ok: false, errors };
  return { ok: true, name, phoneE164: phone.e164 };
}

function formState(
  values: BookingFormValues,
  formError: BookingFormError | null,
  errors = {},
): BookingOutcome {
  return { kind: "state", state: { values, errors, formError } };
}

/** Rappels du rendez-vous : la veille et une heure avant, `SKIPPED` si leur heure est passée (ticket 004). */
function remindersFor(
  startsAt: Date,
  mode: AppointmentMode,
  locale: Locale,
  now: Date,
): NewBookingReminder[] {
  return planReminders(startsAt, now).map(({ kind, dueAt, status }) => ({
    kind,
    dueAt,
    status,
    ...selectReminderTemplate({ kind, mode, locale }),
  }));
}

/** Première règle refusée parmi celles-ci (toutes sont comptées, dans l'ordre), ou `null`. */
async function firstDeniedRule(
  services: BookingServices,
  checks: readonly [RateLimitRule, string][],
): Promise<RateLimitRule | null> {
  for (const [rule, subject] of checks) {
    const decision = await services.consumeRateLimit(rule, subject);
    if (!decision.isAllowed) return rule;
  }
  return null;
}

/** Un envoi de C2 : du formulaire à la réservation enregistrée. */
export async function runBooking(
  request: BookingRequest,
  services: BookingServices,
): Promise<BookingOutcome> {
  const { values, startsAt, bookingKey } = request;
  let phoneForLog = "";
  try {
    if (!UUID_PATTERN.test(bookingKey)) {
      services.log("warn", "C2 : clé de réservation absente ou mal formée", {});
      return formState(values, "failed");
    }
    const checked = validateBookingDetails(values);

    // Même formulaire déjà enregistré (double appui, renvoi, « Retour » du navigateur) : rien de plus, ni compté.
    if (checked.ok) {
      phoneForLog = maskPhoneNumber(checked.phoneE164);
      const existing = await services.findByBookingKey(bookingKey);
      if (existing) {
        if (existing.phoneE164 === checked.phoneE164)
          return { kind: "booked", appointmentId: existing.appointmentId };
        services.log("warn", "C2 : clé de réservation déjà utilisée avec un autre numéro", {
          phone: phoneForLog,
        });
        return formState(values, "failed");
      }
    }

    const deniedByIp = await firstDeniedRule(services, [
      [BOOKING_RATE_LIMITS.perIp, request.ip],
      [BOOKING_RATE_LIMITS.perIpDay, request.ip],
    ]);
    if (deniedByIp) {
      services.log("warn", "C2 : limite de débit atteinte", { rule: deniedByIp.name });
      return formState(values, "tooManyAttempts");
    }

    if (!checked.ok) return formState(values, null, checked.errors);

    const slotCheck = await services.checkSlot(startsAt);
    if (slotCheck.status !== "FREE") {
      // BUG-053 : l'heure a pu être prise par un autre envoi de ce même formulaire, enregistré depuis la première lecture.
      const ownBooking = await services.findByBookingKey(bookingKey);
      if (ownBooking?.phoneE164 === checked.phoneE164)
        return { kind: "booked", appointmentId: ownBooking.appointmentId };
      const reason = slotCheck.status === "TAKEN" ? "SLOT_TAKEN" : "SLOT_UNAVAILABLE";
      return { kind: "backToSlots", reason };
    }
    // Mode qui n'est plus celui de la plage : le professionnel l'a changé entre l'affichage et l'envoi.
    if (!MODES.includes(request.mode) || slotCheck.slot.mode !== request.mode) {
      return { kind: "backToSlots", reason: "SLOT_UNAVAILABLE" };
    }
    const { slot } = slotCheck;

    const deniedAfter = await firstDeniedRule(services, [
      [BOOKING_RATE_LIMITS.perPhone, checked.phoneE164],
      [BOOKING_RATE_LIMITS.perPhoneDay, checked.phoneE164],
      [BOOKING_RATE_LIMITS.perProfessional, request.professionalId],
    ]);
    if (deniedAfter) {
      services.log("warn", "C2 : limite de débit atteinte", { rule: deniedAfter.name });
      return formState(values, "tooManyAttempts");
    }

    const now = services.now();
    const result = await services.book({
      bookedName: checked.name,
      phoneE164: checked.phoneE164,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      mode: slot.mode,
      bookingKey,
      reminders: remindersFor(slot.startsAt, slot.mode, request.locale, now),
    });
    if ("appointmentId" in result) {
      services.onBooked(result.appointmentId);
      return { kind: "booked", appointmentId: result.appointmentId };
    }

    // Conflit : relu hors de la transaction qui a échoué. La clé a gagné → double envoi ; sinon, pris ou fermé.
    const winner = await services.findByBookingKey(bookingKey);
    if (winner?.phoneE164 === checked.phoneE164)
      return { kind: "booked", appointmentId: winner.appointmentId };
    if (result.conflict !== "BOOKING_KEY_TAKEN") return { kind: "backToSlots", reason: result.conflict };
    services.log("warn", "C2 : clé de réservation déjà utilisée avec un autre numéro", {
      phone: phoneForLog,
    });
    return formState(values, "failed");
  } catch (error) {
    services.log("error", "C2 : réservation non enregistrée", {
      error: error instanceof Error ? error.name : "inconnue",
      phone: phoneForLog,
    });
    return formState(values, "failed");
  }
}
