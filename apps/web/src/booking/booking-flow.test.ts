import type { RateLimitRule } from "@rdv/domain";
import { describe, expect, it } from "vitest";
import {
  type BookingByKey,
  type BookingRequest,
  type BookingServices,
  type ValidBooking,
  runBooking,
  validateBookingDetails,
} from "./booking-flow";
import type { SlotCheck } from "./free-slots-loader";

const KEY = "6f1c1d2e-3a4b-4c5d-8e6f-7a8b9c0d1e2f";
// Mercredi 16 décembre 2026, 9 h au Maroc ; réservé le lundi 14 à 8 h (les deux rappels sont à venir).
const STARTS_AT = new Date("2026-12-16T09:00:00Z");
const NOW = new Date("2026-12-14T08:00:00Z");

function request(overrides: Partial<BookingRequest> = {}): BookingRequest {
  return {
    values: { name: "  Salma   Bennani ", phone: "+212 6 12 34 56 78" },
    startsAt: STARTS_AT,
    mode: "VIDEO",
    bookingKey: KEY,
    locale: "ar",
    professionalId: "pro-1",
    ip: "203.0.113.7",
    ...overrides,
  };
}

/** Services en mémoire : ce que le parcours a demandé est noté. */
function fakeServices(
  options: {
    existing?: BookingByKey | null;
    afterConflict?: BookingByKey | null;
    slot?: SlotCheck;
    deniedRule?: string;
    bookResult?: Awaited<ReturnType<BookingServices["book"]>> | Error;
  } = {},
) {
  const calls = {
    rules: [] as string[],
    booked: [] as ValidBooking[],
    logs: [] as string[],
    keyReads: 0,
    notified: [] as string[],
  };
  const services: BookingServices = {
    now: () => NOW,
    async findByBookingKey() {
      calls.keyReads += 1;
      return calls.keyReads === 1 ? (options.existing ?? null) : (options.afterConflict ?? null);
    },
    async consumeRateLimit(rule: RateLimitRule, subject: string) {
      calls.rules.push(`${rule.name}:${subject}`);
      return { isAllowed: rule.name !== options.deniedRule, retryAfterMs: 0 };
    },
    async checkSlot() {
      return (
        options.slot ?? {
          status: "FREE",
          slot: { startsAt: STARTS_AT, endsAt: new Date(STARTS_AT.getTime() + 3_600_000), mode: "VIDEO" },
        }
      );
    },
    async book(booking) {
      calls.booked.push(booking);
      if (options.bookResult instanceof Error) throw options.bookResult;
      return options.bookResult ?? { appointmentId: "rdv-1" };
    },
    onBooked(appointmentId) {
      calls.notified.push(appointmentId);
    },
    log(level, message, details) {
      calls.logs.push(`${level} ${message} ${JSON.stringify(details)}`);
    },
  };
  return { services, calls };
}

describe("vérification du nom et du numéro (ticket 015, CA1 ter, CA1 quater)", () => {
  it("nettoie le nom et rend le numéro au format international", () => {
    expect(validateBookingDetails({ name: " Salma  Bennani ", phone: "0612345678" })).toEqual({
      ok: true,
      name: "Salma Bennani",
      phoneE164: "+212612345678",
    });
  });

  it("nom vide et numéro laissé à « +212 » : les deux erreurs", () => {
    expect(validateBookingDetails({ name: "  ", phone: "+212 " })).toEqual({
      ok: false,
      errors: { name: "nameRequired", phone: "invalidPhone" },
    });
    expect(validateBookingDetails({ name: "a".repeat(61), phone: "+212 5 22 12 34 56" })).toEqual({
      ok: false,
      errors: { name: "nameTooLong", phone: "invalidPhone" },
    });
  });
});

describe("envoi de C2 (ticket 015)", () => {
  it("ticket 024 (CA4) : une réservation nouvelle prévient le professionnel, une seule fois", async () => {
    const { services, calls } = fakeServices();
    await runBooking(request(), services);
    expect(calls.notified).toEqual(["rdv-1"]);
    const refused = fakeServices({ bookResult: { conflict: "SLOT_TAKEN" } });
    await runBooking(request(), refused.services);
    expect(refused.calls.notified).toEqual([]);
  });

  it("réservation enregistrée : nom tapé, E.164, mode et heures de la plage, rappels dans la langue du client", async () => {
    const { services, calls } = fakeServices();
    expect(await runBooking(request(), services)).toEqual({ kind: "booked", appointmentId: "rdv-1" });
    expect(calls.booked).toEqual([
      {
        bookedName: "Salma Bennani",
        phoneE164: "+212612345678",
        startsAt: STARTS_AT,
        endsAt: new Date("2026-12-16T10:00:00Z"),
        mode: "VIDEO",
        bookingKey: KEY,
        reminders: [
          {
            kind: "DAY_BEFORE",
            status: "PLANNED",
            dueAt: new Date("2026-12-15T09:00:00Z"),
            templateName: "rappel_sur_place",
            locale: "ar",
          },
          {
            kind: "HOUR_BEFORE",
            status: "PLANNED",
            dueAt: new Date("2026-12-16T08:00:00Z"),
            templateName: "rappel_sur_place",
            locale: "ar",
          },
        ],
      },
    ]);
    // Limites comptées dans l'ordre de l'architecte : IP, puis numéro et professionnel.
    expect(calls.rules).toEqual([
      "booking-ip:203.0.113.7",
      "booking-ip-day:203.0.113.7",
      "booking-phone:+212612345678",
      "booking-phone-day:+212612345678",
      "booking-professional:pro-1",
    ]);
  });

  it("réservé moins de 24 h avant : rappel de la veille SKIPPED (CA6)", async () => {
    const { services, calls } = fakeServices();
    await runBooking(request(), { ...services, now: () => new Date("2026-12-15T20:00:00Z") });
    expect(calls.booked[0]?.reminders.map((reminder) => reminder.status)).toEqual(["SKIPPED", "PLANNED"]);
  });

  it("champs en erreur : saisie renvoyée, rien d'enregistré, seules les limites par IP comptées", async () => {
    const { services, calls } = fakeServices();
    const values = { name: "", phone: "abc" };
    expect(await runBooking(request({ values }), services)).toEqual({
      kind: "state",
      state: { values, errors: { name: "nameRequired", phone: "invalidPhone" }, formError: null },
    });
    expect(calls.booked).toEqual([]);
    expect(calls.rules).toEqual(["booking-ip:203.0.113.7", "booking-ip-day:203.0.113.7"]);
  });

  it("créneau pris entre l'affichage et l'envoi : retour à C1 avec « créneau pris » (CA2)", async () => {
    const { services, calls } = fakeServices({ slot: { status: "TAKEN" } });
    expect(await runBooking(request(), services)).toEqual({ kind: "backToSlots", reason: "SLOT_TAKEN" });
    expect(calls.booked).toEqual([]);
  });

  it("créneau plus proposé, ou mode changé par le professionnel : « plus disponible » (CA2)", async () => {
    const unavailable = fakeServices({ slot: { status: "UNAVAILABLE" } });
    expect(await runBooking(request(), unavailable.services)).toEqual({
      kind: "backToSlots",
      reason: "SLOT_UNAVAILABLE",
    });
    for (const mode of ["IN_PERSON", "AUTRE", ""]) {
      const { services, calls } = fakeServices();
      expect(await runBooking(request({ mode }), services), mode).toEqual({
        kind: "backToSlots",
        reason: "SLOT_UNAVAILABLE",
      });
      expect(calls.booked).toEqual([]);
    }
  });

  it("conflit à l'enregistrement, clé gagnée par un autre envoi du même formulaire : C3 (CA3)", async () => {
    const { services, calls } = fakeServices({
      bookResult: { conflict: "SLOT_TAKEN" },
      afterConflict: { appointmentId: "rdv-1", phoneE164: "+212612345678" },
    });
    expect(await runBooking(request(), services)).toEqual({ kind: "booked", appointmentId: "rdv-1" });
    // Ticket 024 : le professionnel est prévenu par l'envoi qui a enregistré, pas une seconde fois.
    expect(calls.notified).toEqual([]);
  });

  it("conflit à l'enregistrement, créneau pris par un autre client : « créneau pris » (CA2)", async () => {
    const { services } = fakeServices({ bookResult: { conflict: "SLOT_TAKEN" } });
    expect(await runBooking(request(), services)).toEqual({ kind: "backToSlots", reason: "SLOT_TAKEN" });
  });

  it("réservations fermées depuis l'affichage : « plus disponible », sans la raison, personne n'est prévenu (059-e)", async () => {
    const { services, calls } = fakeServices({ bookResult: { conflict: "SLOT_UNAVAILABLE" } });
    expect(await runBooking(request(), services)).toEqual({
      kind: "backToSlots",
      reason: "SLOT_UNAVAILABLE",
    });
    expect(calls.notified).toEqual([]);
    expect(calls.logs).toEqual([]);
  });

  it("fermées juste après l'enregistrement du même formulaire : C3 (059-e, CA3)", async () => {
    const { services } = fakeServices({
      bookResult: { conflict: "SLOT_UNAVAILABLE" },
      afterConflict: { appointmentId: "rdv-1", phoneE164: "+212612345678" },
    });
    expect(await runBooking(request(), services)).toEqual({ kind: "booked", appointmentId: "rdv-1" });
  });

  // BUG-053 : le premier envoi est enregistré entre la lecture de la clé et la vérification du créneau du second.
  it.each<SlotCheck>([{ status: "TAKEN" }, { status: "UNAVAILABLE" }])(
    "BUG-053 : premier envoi enregistré pendant le second, créneau revérifié $status : C3",
    async (slot) => {
      const { services } = fakeServices({
        slot,
        afterConflict: { appointmentId: "rdv-1", phoneE164: "+212612345678" },
      });
      expect(await runBooking(request(), services)).toEqual({ kind: "booked", appointmentId: "rdv-1" });
    },
  );

  it("BUG-053 : clé enregistrée entre-temps avec un autre numéro : « créneau pris », jamais sa confirmation", async () => {
    const { services } = fakeServices({
      slot: { status: "TAKEN" },
      afterConflict: { appointmentId: "rdv-1", phoneE164: "+212700000000" },
    });
    expect(await runBooking(request(), services)).toEqual({ kind: "backToSlots", reason: "SLOT_TAKEN" });
  });

  it("clé déjà enregistrée avec le même numéro (double appui, « Retour ») : C3, rien de compté ni d'écrit", async () => {
    const { services, calls } = fakeServices({
      existing: { appointmentId: "rdv-0", phoneE164: "+212612345678" },
    });
    expect(await runBooking(request(), services)).toEqual({ kind: "booked", appointmentId: "rdv-0" });
    expect(calls.rules).toEqual([]);
    expect(calls.booked).toEqual([]);
    expect(calls.notified).toEqual([]);
  });

  it("clé déjà enregistrée avec un autre numéro : « La réservation n'a pas abouti »", async () => {
    const { services, calls } = fakeServices({
      existing: { appointmentId: "rdv-0", phoneE164: "+212700000000" },
    });
    const outcome = await runBooking(request(), services);
    expect(outcome).toMatchObject({ kind: "state", state: { formError: "failed" } });
    expect(calls.booked).toEqual([]);
  });

  it("clé absente ou mal formée : « La réservation n'a pas abouti »", async () => {
    const { services, calls } = fakeServices();
    expect(await runBooking(request({ bookingKey: "" }), services)).toMatchObject({
      kind: "state",
      state: { formError: "failed" },
    });
    expect(calls.booked).toEqual([]);
  });

  for (const rule of [
    "booking-ip",
    "booking-ip-day",
    "booking-phone",
    "booking-phone-day",
    "booking-professional",
  ]) {
    it(`limite « ${rule} » dépassée : « trop d'essais », saisie gardée, rien d'écrit, journal sans numéro ni IP (CA8, CA9)`, async () => {
      const { services, calls } = fakeServices({ deniedRule: rule });
      const outcome = await runBooking(request(), services);
      expect(outcome).toEqual({
        kind: "state",
        state: { values: request().values, errors: {}, formError: "tooManyAttempts" },
      });
      expect(calls.booked).toEqual([]);
      expect(calls.logs.join("\n")).toContain(rule);
      expect(calls.logs.join("\n")).not.toMatch(/612345678|203\.0\.113/);
    });
  }

  it("erreur imprévue : « La réservation n'a pas abouti », journal avec le numéro masqué seulement (CA8, CA9)", async () => {
    const error = new Error("détail de la base avec +212612345678");
    const { services, calls } = fakeServices({ bookResult: error });
    expect(await runBooking(request(), services)).toMatchObject({
      kind: "state",
      state: { formError: "failed" },
    });
    const journal = calls.logs.join("\n");
    expect(journal).toContain("+2126••••78");
    expect(journal).not.toContain("612345678");
  });
});
