import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAccessLinkForJob, hashAccessToken } from "./access-links";
import {
  applyClientReplyByAccessLink,
  createJoinVideoLinkFromManageLink,
  findManagedAppointment,
} from "./client-appointment";
import { forClientAccount } from "./client-account";
import { type DbClient, createDbClient } from "./client";
import { BookingClosedError, VideoBookingClosedError } from "./errors";
import { forProfessional } from "./professional-scope";
import {
  SUBSCRIPTION_NOT_OPEN,
  SUBSCRIPTION_OPEN,
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  suspendTestProfessional,
  testPaymentData,
  withoutSubscriptionTables,
} from "./testing";
import { findAccessLinkVideoAppointment } from "./video-room";
import { recordWhatsAppEventForWebhook } from "./whatsapp-webhook";

// Ticket 059-e, CA6 et CA10 : une visio réservée avant la fermeture vit comme avant. Les tables de l'abonnement sont
// rendues illisibles pendant ces lectures et ces écritures : aucune ne peut dépendre de l'abonnement ni de la formule.
// Base à part : les autres tests ont besoin de ces tables.
let databaseUrl: string;
let db: DbClient;

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
}, 60_000);

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

/** Réservé le 10 janvier 2027 (essai) pour le 15 mars : après la fermeture dans les trois cas. */
const BOOKED_AT = new Date("2027-01-10T12:00:00Z");
const STARTS_AT = new Date("2027-03-15T10:00:00Z");
const ENDS_AT = new Date("2027-03-15T11:00:00Z");
const DURING = new Date("2027-03-15T09:55:00Z");

type Closing = "impayé" | "suspendu à la main" | "sans visio";

let phoneNumber = 0;

/** Visio réservée par un client qui a un compte, puis réservations fermées selon `closing`. */
async function bookThenClose(closing: Closing) {
  const phoneE164 = `+21261${String((phoneNumber += 1)).padStart(7, "0")}`;
  const user = await db.user.create({
    data: {
      name: "Client",
      email: `client-${randomUUID()}@example.com`,
      phoneNumber: phoneE164,
      phoneNumberVerified: true,
    },
  });
  const professional = await createTestProfessional(db);
  await db.professional.update({
    where: { id: professional.id },
    data: { createdAt: new Date("2027-01-05T12:00:00Z") },
  });
  const scope = forProfessional(db, professional.id);
  const bookingKey = randomUUID();
  const book = (key: string, opening: typeof SUBSCRIPTION_OPEN, now: Date, startsAt = STARTS_AT) =>
    scope.bookAppointment(
      {
        bookedName: "Salma",
        phoneE164,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 3_600_000),
        mode: "VIDEO",
        bookingKey: key,
        reminders: [
          {
            kind: "DAY_BEFORE",
            status: "PLANNED",
            dueAt: new Date("2027-03-14T10:00:00Z"),
            templateName: "rappel_visio",
            locale: "fr",
          },
        ],
      },
      opening,
      now,
    );
  const appointmentId = await book(bookingKey, SUBSCRIPTION_OPEN, BOOKED_AT);
  if (closing === "suspendu à la main") await suspendTestProfessional(db, professional.id);
  if (closing === "sans visio") {
    for (const receivedOn of ["2027-01-20", "2027-02-20"]) {
      await db.subscriptionEntry.create({
        data: testPaymentData(professional.id, {
          plan: "WITHOUT_VIDEO",
          receivedOn: new Date(`${receivedOn}T00:00:00Z`),
          recordedAt: new Date(`${receivedOn}T12:00:00Z`),
        }),
      });
    }
  }
  // La fermeture est réelle : une nouvelle visio est refusée au même moment.
  await expect(
    book(
      randomUUID(),
      closing === "suspendu à la main" ? SUBSCRIPTION_NOT_OPEN : SUBSCRIPTION_OPEN,
      DURING,
      new Date("2027-03-20T10:00:00Z"),
    ),
  ).rejects.toBeInstanceOf(closing === "sans visio" ? VideoBookingClosedError : BookingClosedError);

  const manage = hashAccessToken((await createAccessLinkForJob(db, appointmentId, "MANAGE")).token)!;
  const join = hashAccessToken((await createAccessLinkForJob(db, appointmentId, "JOIN_VIDEO")).token)!;
  return { user, scope, bookingKey, appointmentId, manage, join };
}

describe.each<Closing>(["impayé", "suspendu à la main", "sans visio"])(
  "professionnel %s, visio déjà réservée",
  (closing) => {
    it("lien personnel, « Je confirme », « Rejoindre », salle, « Mes rendez-vous » et agenda : inchangés", async () => {
      const booked = await bookThenClose(closing);
      const { scope, appointmentId } = booked;
      await withoutSubscriptionTables(db, async () => {
        expect(await findManagedAppointment(db, booked.manage, DURING)).toMatchObject({
          appointmentId,
          mode: "VIDEO",
          status: "BOOKED",
        });
        expect(await applyClientReplyByAccessLink(db, booked.manage, "CONFIRM", DURING)).toMatchObject({
          kind: "APPLIED",
          status: "CONFIRMED",
        });

        expect(await createJoinVideoLinkFromManageLink(db, booked.manage, DURING)).not.toBeNull();
        expect(await findAccessLinkVideoAppointment(db, booked.join, DURING)).toMatchObject({
          appointmentId,
          isProfessionalDeleting: false,
        });
        expect(await scope.findVideoRoomAppointment(appointmentId)).toMatchObject({ appointmentId });
        expect(await scope.claimVideoRoomName(appointmentId, `rdv-${appointmentId}`)).toBe(
          `rdv-${appointmentId}`,
        );

        const account = forClientAccount(db, booked.user.id);
        expect((await account.listUpcomingAppointments(DURING)).map(({ id }) => id)).toEqual([appointmentId]);
        expect(await account.findAppointment(appointmentId)).toMatchObject({ status: "CONFIRMED" });
        expect(await account.createJoinVideoLink(appointmentId, DURING)).not.toBeNull();

        const agenda = await scope.listAgendaAppointments({ from: STARTS_AT, to: ENDS_AT });
        expect(agenda.map(({ id }) => id)).toEqual([appointmentId]);
        expect(await scope.getProAppointment(appointmentId)).toMatchObject({ status: "CONFIRMED" });
      });
    });

    it("« J'annule » par le lien et réponse au rappel dans WhatsApp : appliquées", async () => {
      const byLink = await bookThenClose(closing);
      const byWhatsApp = await bookThenClose(closing);
      const waMessageId = `wamid.TEST-${randomUUID()}`;
      await db.reminder.updateMany({
        where: { appointmentId: byWhatsApp.appointmentId },
        data: { status: "SENT", waMessageId },
      });
      await withoutSubscriptionTables(db, async () => {
        expect(await applyClientReplyByAccessLink(db, byLink.manage, "CANCEL", DURING)).toMatchObject({
          kind: "APPLIED",
          status: "CANCELLED",
        });
        const event = {
          kind: "BUTTON_REPLY",
          eventId: `wamid.IN-${randomUUID()}`,
          contextMessageId: waMessageId,
          reply: "CONFIRM",
        } as const;
        expect(await recordWhatsAppEventForWebhook(db, "cle-de-test", event, DURING)).toMatchObject({
          kind: "REPLY_APPLIED",
          status: "CONFIRMED",
        });
      });
    });

    it("annulation par le professionnel : appliquée, message au client planifié", async () => {
      const { scope, appointmentId } = await bookThenClose(closing);
      await withoutSubscriptionTables(db, async () => {
        expect(await scope.cancelAppointmentAsProfessional(appointmentId, BOOKED_AT)).toBe("CANCELLED");
      });
      expect(await db.reminder.count({ where: { appointmentId, kind: "CANCELLED_BY_PROFESSIONAL" } })).toBe(
        1,
      );
    });

    it("double envoi de la réservation : toujours retrouvée par sa clé (CA3)", async () => {
      const { scope, appointmentId, bookingKey } = await bookThenClose(closing);
      await withoutSubscriptionTables(db, async () => {
        expect((await scope.findAppointmentByBookingKey(bookingKey))?.appointmentId).toBe(appointmentId);
      });
    });
  },
);
