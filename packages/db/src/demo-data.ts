// Jeu de données de démonstration (ticket 002, CA8) : trois professionnels fictifs, un par thème,
// avec des plages en visio et sur place, des clients et des rendez-vous fictifs. Utilisé par
// `pnpm db:seed`, les tests de bout en bout et les captures. AUCUNE donnée réelle :
// - e-mails sur `example.com` (domaine réservé aux exemples) ;
// - numéros marocains en +212 6 00 00 0x xx (fictifs) ; numéros déclarés des professionnels +212 6 00 00 00 0N,
//   jamais prouvés (`User.phoneNumber` reste vide), numéro français dans la plage réservée
//   à la fiction (06 39 98 …), numéro canadien en 555-01xx (réservé à la fiction).
import type { DbClient } from "./client";
import type {
  AppointmentMode,
  AppointmentStatus,
  CancelledBy,
  Locale,
  Theme,
} from "./generated/prisma/client";

type DemoAvailability = { weekday: number; startLocal: string; endLocal: string; mode: AppointmentMode };

type DemoAppointment = {
  /** Index du client dans `clients`. */
  client: number;
  weekday: number;
  timeLocal: string;
  /** 0 : la prochaine occurrence de ce jour (au moins demain) ; -2 : deux semaines avant (toujours passé). */
  weekOffset: number;
  mode: AppointmentMode;
  status: AppointmentStatus;
  cancelledBy?: CancelledBy;
};

type DemoProfessional = {
  email: string;
  /** Numéro WhatsApp **déclaré** (jamais prouvé) : il n'ouvre aucun compte (ADR 005, complément 2, point 9). */
  declaredPhoneE164: string;
  displayName: string;
  profession: string;
  slug: string;
  theme: Theme;
  locale: Locale;
  availabilities: DemoAvailability[];
  clients: { displayName: string; phoneE164: string; timeZone: string }[];
  appointments: DemoAppointment[];
};

/** Les trois professionnels : A (Argile), B (Nuit et safran), C (Encre). */
export const DEMO_PROFESSIONALS: readonly DemoProfessional[] = [
  {
    email: "demo-a@example.com",
    declaredPhoneE164: "+212600000001",
    displayName: "Salma Idrissi",
    profession: "Professeure de mathématiques",
    slug: "demo-salma",
    theme: "CLAY",
    locale: "fr",
    availabilities: [
      { weekday: 1, startLocal: "09:00", endLocal: "12:00", mode: "VIDEO" },
      { weekday: 1, startLocal: "14:00", endLocal: "18:00", mode: "IN_PERSON" },
      { weekday: 3, startLocal: "17:00", endLocal: "20:00", mode: "VIDEO" },
      { weekday: 6, startLocal: "10:00", endLocal: "13:00", mode: "IN_PERSON" },
    ],
    clients: [
      { displayName: "Omar Benjelloun", phoneE164: "+212600000101", timeZone: "Africa/Casablanca" },
      { displayName: "Ilyas Chraibi", phoneE164: "+212600000102", timeZone: "Africa/Casablanca" },
      { displayName: "Léa Martin", phoneE164: "+33639980101", timeZone: "Europe/Paris" },
    ],
    appointments: [
      { client: 0, weekday: 1, timeLocal: "09:00", weekOffset: -2, mode: "VIDEO", status: "CONFIRMED" },
      { client: 0, weekday: 1, timeLocal: "09:00", weekOffset: 0, mode: "VIDEO", status: "CONFIRMED" },
      { client: 1, weekday: 1, timeLocal: "14:00", weekOffset: 0, mode: "IN_PERSON", status: "BOOKED" },
      { client: 2, weekday: 3, timeLocal: "18:00", weekOffset: 0, mode: "VIDEO", status: "BOOKED" },
      {
        client: 1,
        weekday: 6,
        timeLocal: "10:00",
        weekOffset: 0,
        mode: "IN_PERSON",
        status: "CANCELLED",
        cancelledBy: "CLIENT",
      },
    ],
  },
  {
    email: "demo-b@example.com",
    declaredPhoneE164: "+212600000002",
    displayName: "Karim Alaoui",
    profession: "Coach sportif",
    slug: "demo-karim",
    theme: "NIGHT_SAFFRON",
    locale: "fr",
    availabilities: [
      { weekday: 2, startLocal: "07:00", endLocal: "10:00", mode: "IN_PERSON" },
      { weekday: 4, startLocal: "18:00", endLocal: "21:00", mode: "VIDEO" },
    ],
    clients: [
      { displayName: "Hind Berrada", phoneE164: "+212600000201", timeZone: "Africa/Casablanca" },
      { displayName: "Mehdi Lahlou", phoneE164: "+212600000202", timeZone: "Africa/Casablanca" },
      {
        // Nom très long, pour les mises en page.
        displayName: "Fatima-Zahra Bennani El Idrissi Alaoui Mernissi Benkirane",
        phoneE164: "+212600000203",
        timeZone: "Africa/Casablanca",
      },
    ],
    appointments: [
      { client: 0, weekday: 2, timeLocal: "07:00", weekOffset: -2, mode: "IN_PERSON", status: "BOOKED" },
      { client: 0, weekday: 2, timeLocal: "07:00", weekOffset: 0, mode: "IN_PERSON", status: "CONFIRMED" },
      { client: 1, weekday: 4, timeLocal: "19:00", weekOffset: 0, mode: "VIDEO", status: "BOOKED" },
      {
        client: 2,
        weekday: 4,
        timeLocal: "18:00",
        weekOffset: 0,
        mode: "VIDEO",
        status: "CANCELLED",
        cancelledBy: "PROFESSIONAL",
      },
    ],
  },
  {
    email: "demo-c@example.com",
    declaredPhoneE164: "+212600000003",
    displayName: "ياسمين التازي",
    profession: "مستشارة في التوجيه الدراسي",
    slug: "demo-yasmine",
    theme: "INK",
    locale: "ar",
    availabilities: [
      { weekday: 0, startLocal: "10:00", endLocal: "14:00", mode: "VIDEO" },
      { weekday: 3, startLocal: "15:00", endLocal: "19:00", mode: "IN_PERSON" },
    ],
    clients: [
      { displayName: "عبد الرحمن الصقلي", phoneE164: "+212600000301", timeZone: "Africa/Casablanca" },
      { displayName: "سلمى", phoneE164: "+212600000302", timeZone: "Africa/Casablanca" },
      { displayName: "Nour Haddad", phoneE164: "+15145550101", timeZone: "America/Toronto" },
    ],
    appointments: [
      { client: 0, weekday: 0, timeLocal: "10:00", weekOffset: -2, mode: "VIDEO", status: "CONFIRMED" },
      { client: 0, weekday: 0, timeLocal: "11:00", weekOffset: 0, mode: "VIDEO", status: "BOOKED" },
      { client: 1, weekday: 3, timeLocal: "15:00", weekOffset: 0, mode: "IN_PERSON", status: "CONFIRMED" },
      { client: 2, weekday: 0, timeLocal: "13:00", weekOffset: 0, mode: "VIDEO", status: "BOOKED" },
    ],
  },
];

/** Fuseau de tous les professionnels de démonstration. */
const DEMO_TIME_ZONE = "Africa/Casablanca";
const DEMO_DURATION_MIN = 60;
const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

/**
 * Instant du rendez-vous : prochaine occurrence du jour `weekday` à partir de demain, décalée de
 * `weekOffset` semaines. Le Maroc est à UTC+0 sans changement d'heure depuis le 2026-09-20 (ADR 006) :
 * l'heure locale de Casablanca est donc l'heure UTC.
 */
function demoInstant(now: Date, weekday: number, timeLocal: string, weekOffset: number): Date {
  const tomorrow = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  const daysAhead = (weekday - tomorrow.getUTCDay() + 7) % 7;
  const [hours = 0, minutes = 0] = timeLocal.split(":").map(Number);
  return new Date(
    tomorrow.getTime() + (daysAhead + 7 * weekOffset) * DAY_MS + (hours * 60 + minutes) * MINUTE_MS,
  );
}

/**
 * Remet le jeu de démonstration à neuf : supprime les comptes de démonstration (et, en cascade, toutes
 * leurs données), puis les recrée. Ne touche à aucune autre donnée. Les dates sont calculées à partir
 * de `now`, pour avoir toujours des rendez-vous passés et à venir.
 */
export async function seedDemoData(db: DbClient, now: Date = new Date()): Promise<void> {
  await db.$transaction(async (tx) => {
    await tx.user.deleteMany({ where: { email: { in: DEMO_PROFESSIONALS.map((pro) => pro.email) } } });

    for (const demo of DEMO_PROFESSIONALS) {
      const user = await tx.user.create({
        data: { name: demo.displayName, email: demo.email, emailVerified: true },
      });
      const professional = await tx.professional.create({
        data: {
          userId: user.id,
          displayName: demo.displayName,
          profession: demo.profession,
          slug: demo.slug,
          timeZone: DEMO_TIME_ZONE,
          locale: demo.locale,
          appointmentDurationMin: DEMO_DURATION_MIN,
          theme: demo.theme,
          declaredPhoneE164: demo.declaredPhoneE164,
        },
      });
      await tx.weeklyAvailability.createMany({
        data: demo.availabilities.map((availability) => ({
          ...availability,
          professionalId: professional.id,
        })),
      });

      const clients = [];
      for (const client of demo.clients) {
        clients.push(
          await tx.client.create({
            data: {
              professionalId: professional.id,
              displayName: client.displayName,
              phoneE164: client.phoneE164,
            },
          }),
        );
      }

      for (const appointment of demo.appointments) {
        const client = clients[appointment.client];
        const clientDemo = demo.clients[appointment.client];
        if (!client || !clientDemo) {
          throw new Error(`Jeu de démonstration incohérent : client ${appointment.client} absent.`);
        }
        const startsAt = demoInstant(now, appointment.weekday, appointment.timeLocal, appointment.weekOffset);
        const isCancelled = appointment.status === "CANCELLED";
        await tx.appointment.create({
          data: {
            professionalId: professional.id,
            clientId: client.id,
            startsAt,
            endsAt: new Date(startsAt.getTime() + DEMO_DURATION_MIN * MINUTE_MS),
            mode: appointment.mode,
            status: appointment.status,
            bookedName: client.displayName,
            clientTimeZone: clientDemo.timeZone,
            confirmedAt: appointment.status === "CONFIRMED" ? new Date(startsAt.getTime() - DAY_MS) : null,
            cancelledAt: isCancelled ? now : null,
            cancelledBy: isCancelled ? (appointment.cancelledBy ?? "CLIENT") : null,
          },
        });
      }
    }
  });
}
