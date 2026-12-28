import { randomInt, randomUUID } from "node:crypto";
import { afterAll, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import { forClientAccount, recordWhatsAppAuthCodeSent, syncClientAccountLinks } from "./client-account";
import { type NewBooking, forProfessional } from "./professional-scope";
import { SUBSCRIPTION_NOT_OPEN, createTestProfessional, testAppointmentData } from "./testing";
import { hashWhatsAppMessageId } from "./whatsapp-message-id";

// Ticket 027-a (CA3, CA4) : rattachement des fiches `Client` par un numéro **prouvé** seulement, et lecture par une
// seule porte filtrée par le compte et son numéro prouvé (avis de l'architecte du 2026-12-19, partie 8).
const db = createDbClient(inject("migratedDatabaseUrl"));

afterAll(async () => {
  await db.$disconnect();
});

/** Mobile marocain fictif, différent à chaque appel (les fichiers de tests partagent la base). */
const uniquePhone = () => `+21266${String(randomInt(1_000_000, 9_999_999))}`;

/**
 * Compte client créé par un code WhatsApp (numéro prouvé), comme le fait Better Auth ; `null` : compte sans numéro
 * (par e-mail, 027-d). Un numéro non prouvé ne peut pas exister en base (contrainte `CHECK` du ticket 009).
 */
async function provenAccount(phone: string | null) {
  return db.user.create({
    data: {
      name: "",
      email: `u-${randomUUID()}@rendo.invalid`,
      phoneNumber: phone,
      phoneNumberVerified: phone ? true : null,
    },
  });
}

async function clientAt(phone: string, name = "Client") {
  const pro = await createTestProfessional(db, { displayName: `Pro de ${name}` });
  const scope = forProfessional(db, pro.id);
  const client = await scope.findOrCreateClient({ displayName: name, phoneE164: phone });
  return { pro, scope, client };
}

function booking(phoneE164: string, startsAt = new Date("2031-04-04T10:00:00Z")): NewBooking {
  return {
    bookedName: "Salma Bennani",
    phoneE164,
    startsAt,
    endsAt: new Date(startsAt.getTime() + 60 * 60 * 1000),
    mode: "IN_PERSON",
    bookingKey: randomUUID(),
    reminders: [],
  };
}

describe("rattachement des fiches à la preuve du numéro (CA3)", () => {
  it("relie toutes les fiches de ce numéro, chez tous les professionnels, et rien d'autre", async () => {
    const phone = uniquePhone();
    const sides = await Promise.all(Array.from({ length: 10 }, (_, index) => clientAt(phone, `C${index}`)));
    const other = await clientAt(uniquePhone(), "Autre");
    const user = await provenAccount(phone);

    const changes = await syncClientAccountLinks(db, user.id);
    expect(changes.linked).toBe(10);
    const linked = await db.client.findMany({ where: { userId: user.id } });
    expect(linked.map((client) => client.id).sort()).toEqual(sides.map((side) => side.client.id).sort());
    expect((await db.client.findUniqueOrThrow({ where: { id: other.client.id } })).userId).toBeNull();

    // Idempotente : rien de plus au second appel (nouvelle session).
    expect(await syncClientAccountLinks(db, user.id)).toEqual({
      linked: 0,
      detached: 0,
      clearedDeclaredPhones: 0,
    });
  });

  it("un numéro seulement déclaré, ou un compte sans numéro, ne relie rien", async () => {
    const phone = uniquePhone();
    const { client } = await clientAt(phone);
    const declaring = await createTestProfessional(db);
    await db.professional.update({ where: { id: declaring.id }, data: { declaredPhoneE164: phone } });
    expect((await syncClientAccountLinks(db, declaring.userId)).linked).toBe(0);
    const withoutPhone = await provenAccount(null);
    expect((await syncClientAccountLinks(db, withoutPhone.id)).linked).toBe(0);
    expect((await db.client.findUniqueOrThrow({ where: { id: client.id } })).userId).toBeNull();
  });

  it("une fiche créée plus tard avec ce numéro est reliée aussitôt (réservation et ajout par le professionnel)", async () => {
    const phone = uniquePhone();
    const user = await provenAccount(phone);
    const { client } = await clientAt(phone, "Ajoutée");
    expect(client.userId).toBe(user.id);

    const pro = await createTestProfessional(db);
    const appointmentId = await forProfessional(db, pro.id).bookAppointment(
      booking(phone),
      SUBSCRIPTION_NOT_OPEN,
      new Date(),
    );
    const booked = await db.appointment.findUniqueOrThrow({
      where: { id: appointmentId },
      select: { client: { select: { userId: true } } },
    });
    expect(booked.client.userId).toBe(user.id);
  });

  it("une réservation sur une fiche existante pas encore reliée la relie", async () => {
    const phone = uniquePhone();
    const { pro, client } = await clientAt(phone);
    const user = await provenAccount(phone);
    await forProfessional(db, pro.id).bookAppointment(booking(phone), SUBSCRIPTION_NOT_OPEN, new Date());
    expect((await db.client.findUniqueOrThrow({ where: { id: client.id } })).userId).toBe(user.id);
  });

  it("changement de numéro : les fiches de l'ancien numéro sont détachées, celles du nouveau reliées", async () => {
    const oldPhone = uniquePhone();
    const newPhone = uniquePhone();
    const old = await clientAt(oldPhone, "Ancien");
    const fresh = await clientAt(newPhone, "Nouveau");
    const user = await provenAccount(oldPhone);
    await syncClientAccountLinks(db, user.id);

    await db.user.update({ where: { id: user.id }, data: { phoneNumber: newPhone } });
    expect(await syncClientAccountLinks(db, user.id)).toMatchObject({ linked: 1, detached: 1 });
    expect((await db.client.findUniqueOrThrow({ where: { id: old.client.id } })).userId).toBeNull();
    expect((await db.client.findUniqueOrThrow({ where: { id: fresh.client.id } })).userId).toBe(user.id);
  });

  it("« la preuve l'emporte » : un autre professionnel perd le numéro qu'il avait seulement déclaré", async () => {
    const phone = uniquePhone();
    const declaring = await createTestProfessional(db);
    await db.professional.update({ where: { id: declaring.id }, data: { declaredPhoneE164: phone } });
    // Le professionnel du compte lui-même garde son numéro déclaré.
    const ownPro = await createTestProfessional(db);
    const ownPhone = uniquePhone();
    await db.professional.update({ where: { id: ownPro.id }, data: { declaredPhoneE164: ownPhone } });
    await db.user.update({
      where: { id: ownPro.userId },
      data: { phoneNumber: ownPhone, phoneNumberVerified: true },
    });
    expect((await syncClientAccountLinks(db, ownPro.userId)).clearedDeclaredPhones).toBe(0);

    const user = await provenAccount(phone);
    expect((await syncClientAccountLinks(db, user.id)).clearedDeclaredPhones).toBe(1);
    expect(
      (await db.professional.findUniqueOrThrow({ where: { id: declaring.id } })).declaredPhoneE164,
    ).toBeNull();
    expect((await db.professional.findUniqueOrThrow({ where: { id: ownPro.id } })).declaredPhoneE164).toBe(
      ownPhone,
    );
  });

  it("identifiant mal formé ou inconnu : rien ne change", async () => {
    expect(await syncClientAccountLinks(db, "pas-un-uuid")).toEqual({
      linked: 0,
      detached: 0,
      clearedDeclaredPhones: 0,
    });
    expect((await syncClientAccountLinks(db, randomUUID())).linked).toBe(0);
  });
});

describe("lecture par le compte client (CA4)", () => {
  it("A ne voit que les rendez-vous de son numéro prouvé, jamais ceux de B", async () => {
    const phoneA = uniquePhone();
    const phoneB = uniquePhone();
    const a = await clientAt(phoneA, "A");
    const b = await clientAt(phoneB, "B");
    const appointmentA = await db.appointment.create({
      data: testAppointmentData(a.pro.id, a.client.id, new Date("2031-05-01T09:00:00Z")),
    });
    await db.appointment.create({
      data: testAppointmentData(b.pro.id, b.client.id, new Date("2031-05-01T09:00:00Z")),
    });
    const userA = await provenAccount(phoneA);
    const userB = await provenAccount(phoneB);
    await syncClientAccountLinks(db, userA.id);
    await syncClientAccountLinks(db, userB.id);

    const seenByA = await forClientAccount(db, userA.id).listAppointments();
    expect(seenByA.map((appointment) => appointment.id)).toEqual([appointmentA.id]);
    expect(seenByA[0]?.professionalDisplayName).toBe("Pro de A");
    expect(await forClientAccount(db, randomUUID()).listAppointments()).toEqual([]);
    expect(await forClientAccount(db, "pas-un-uuid").listAppointments()).toEqual([]);
  });

  it("un lien resté par erreur (fiche d'un autre numéro) ne montre rien", async () => {
    const phone = uniquePhone();
    const stray = await clientAt(uniquePhone(), "Égarée");
    await db.appointment.create({
      data: testAppointmentData(stray.pro.id, stray.client.id, new Date("2031-05-02T09:00:00Z")),
    });
    const user = await provenAccount(phone);
    await db.client.update({ where: { id: stray.client.id }, data: { userId: user.id } });
    expect(await forClientAccount(db, user.id).listAppointments()).toEqual([]);
  });

  it("un compte sans numéro prouvé ne voit rien, même relié", async () => {
    const phone = uniquePhone();
    const side = await clientAt(phone);
    await db.appointment.create({
      data: testAppointmentData(side.pro.id, side.client.id, new Date("2031-05-03T09:00:00Z")),
    });
    const user = await provenAccount(null);
    await db.client.update({ where: { id: side.client.id }, data: { userId: user.id } });
    expect(await forClientAccount(db, user.id).listAppointments()).toEqual([]);
  });

  it("un compte qui a aussi un espace professionnel ne voit que les rendez-vous où il est client", async () => {
    const pro = await createTestProfessional(db);
    const phone = uniquePhone();
    await db.user.update({
      where: { id: pro.userId },
      data: { phoneNumber: phone, phoneNumberVerified: true },
    });
    // Un client de son agenda…
    const ownClient = await forProfessional(db, pro.id).findOrCreateClient({
      displayName: "Client du pro",
      phoneE164: uniquePhone(),
    });
    await db.appointment.create({
      data: testAppointmentData(pro.id, ownClient.id, new Date("2031-05-04T09:00:00Z")),
    });
    // … et un rendez-vous qu'il a pris lui-même chez un autre professionnel.
    const elsewhere = await clientAt(phone, "Pro client");
    const asClient = await db.appointment.create({
      data: testAppointmentData(elsewhere.pro.id, elsewhere.client.id, new Date("2031-05-05T09:00:00Z")),
    });
    await syncClientAccountLinks(db, pro.userId);
    const seen = await forClientAccount(db, pro.userId).listAppointments();
    expect(seen.map((appointment) => appointment.id)).toEqual([asClient.id]);
  });
});

describe("code de connexion compté (CA1)", () => {
  it("un `UsageEvent` WA_AUTH par code accepté, avec le professionnel du compte s'il en a un", async () => {
    const HASH_KEY = "cle-de-test-des-empreintes";
    const occurredAt = new Date("2031-06-01T08:00:00Z");
    const clientPhone = uniquePhone();
    await recordWhatsAppAuthCodeSent(db, HASH_KEY, {
      phoneE164: clientPhone,
      messageId: "wamid.T-1",
      occurredAt,
    });
    const pro = await createTestProfessional(db);
    const proPhone = uniquePhone();
    await db.user.update({
      where: { id: pro.userId },
      data: { phoneNumber: proPhone, phoneNumberVerified: true },
    });
    await recordWhatsAppAuthCodeSent(db, HASH_KEY, {
      phoneE164: proPhone,
      messageId: "wamid.T-2",
      occurredAt,
    });

    const events = await db.usageEvent.findMany({
      where: { refId: { in: ["wamid.T-1", "wamid.T-2"].map((id) => hashWhatsAppMessageId(HASH_KEY, id)) } },
    });
    // L'identifiant de Meta contient un numéro : rangé par son empreinte seulement (BUG-031).
    expect(await db.usageEvent.count({ where: { refId: { in: ["wamid.T-1", "wamid.T-2"] } } })).toBe(0);
    events.sort((a, b) => Number(a.professionalId !== null) - Number(b.professionalId !== null));
    expect(events.map(({ kind, quantity, professionalId }) => ({ kind, quantity, professionalId }))).toEqual([
      { kind: "WA_AUTH", quantity: 1, professionalId: null },
      { kind: "WA_AUTH", quantity: 1, professionalId: pro.id },
    ]);
  });
});

describe("écran C7 et C4 ouvert depuis C7 (ticket 027-b)", () => {
  const now = new Date("2031-07-10T12:00:00Z");
  const hours = (count: number) => new Date(now.getTime() + count * 60 * 60 * 1000);

  /** Compte prouvé et fiche reliée chez un nouveau professionnel. */
  async function linkedAccount(name = "Client") {
    const phone = uniquePhone();
    const side = await clientAt(phone, name);
    const user = await provenAccount(phone);
    await syncClientAccountLinks(db, user.id);
    return { ...side, phone, user, scope: forClientAccount(db, user.id) };
  }

  it("« À venir » : pas encore finis, annulés compris, du plus proche au plus lointain ; « Passés » : l'inverse", async () => {
    const { pro, client, scope } = await linkedAccount();
    const create = (startsAt: Date, data: Record<string, unknown> = {}) =>
      db.appointment.create({ data: { ...testAppointmentData(pro.id, client.id, startsAt), ...data } });
    const later = await create(hours(48));
    const cancelledSoon = await create(hours(5), {
      status: "CANCELLED",
      cancelledBy: "CLIENT",
      cancelledAt: now,
    });
    // Commencé il y a 30 min, fini dans 30 min : encore « à venir ».
    const ongoing = await create(hours(-0.5));
    const pastOne = await create(hours(-3));
    const pastCancelled = await create(hours(-24), {
      status: "CANCELLED",
      cancelledBy: "PROFESSIONAL",
      cancelledAt: hours(-30),
    });

    const upcoming = await scope.listUpcomingAppointments(now);
    expect(upcoming.map((appointment) => appointment.id)).toEqual([ongoing.id, cancelledSoon.id, later.id]);
    expect(upcoming[1]).toMatchObject({
      status: "CANCELLED",
      cancelledBy: "CLIENT",
      professionalDisplayName: "Pro de Client",
      professionalProfession: "Coach",
      professionalTimeZone: "Africa/Casablanca",
    });
    const past = await scope.listPastAppointments(now, 10);
    expect(past.map((appointment) => appointment.id)).toEqual([pastOne.id, pastCancelled.id]);
    expect(await scope.listPastAppointments(now, 1)).toHaveLength(1);
    expect(await scope.listPastAppointments(now, 0)).toEqual([]);
  });

  it("A ne voit rien de B, ni dans la liste, ni par l'identifiant (introuvable), ni pour agir", async () => {
    const a = await linkedAccount("A");
    const b = await linkedAccount("B");
    const ofB = await db.appointment.create({ data: testAppointmentData(b.pro.id, b.client.id, hours(24)) });

    expect(await a.scope.listUpcomingAppointments(now)).toEqual([]);
    expect(await a.scope.findAppointment(ofB.id)).toBeNull();
    expect(await a.scope.applyReply(ofB.id, "CANCEL", now)).toEqual({ kind: "NOT_FOUND" });
    expect(await a.scope.createJoinVideoLink(ofB.id, hours(24))).toBeNull();
    expect((await db.appointment.findUniqueOrThrow({ where: { id: ofB.id } })).status).toBe("BOOKED");
    expect(await a.scope.findAppointment("pas-un-uuid")).toBeNull();
    expect(await a.scope.findAppointment(randomUUID())).toBeNull();
    // Revue + QA : aucun lien n'a été créé pour le rendez-vous de B.
    expect(await db.accessLink.count({ where: { appointmentId: ofB.id } })).toBe(0);
  });

  it("revue + QA : fiche reliée sans le numéro prouvé (lien égaré, compte sans numéro) : introuvable, aucune action", async () => {
    // Lien resté par erreur : la fiche reliée au compte porte un autre numéro que le numéro prouvé.
    const stray = await clientAt(uniquePhone(), "Égarée");
    const strayAppointment = await db.appointment.create({
      data: testAppointmentData(stray.pro.id, stray.client.id, hours(24)),
    });
    const withPhone = await provenAccount(uniquePhone());
    await db.client.update({ where: { id: stray.client.id }, data: { userId: withPhone.id } });
    // Compte sans numéro prouvé (par e-mail) relié par erreur à une fiche.
    const side = await clientAt(uniquePhone(), "Sans numéro");
    const sideAppointment = await db.appointment.create({
      data: testAppointmentData(side.pro.id, side.client.id, hours(24)),
    });
    const withoutPhone = await provenAccount(null);
    await db.client.update({ where: { id: side.client.id }, data: { userId: withoutPhone.id } });

    for (const [userId, appointmentId] of [
      [withPhone.id, strayAppointment.id],
      [withoutPhone.id, sideAppointment.id],
    ] as const) {
      const scope = forClientAccount(db, userId);
      expect(await scope.listUpcomingAppointments(now)).toEqual([]);
      expect(await scope.listPastAppointments(hours(48), 20)).toEqual([]);
      expect(await scope.findAppointment(appointmentId)).toBeNull();
      expect(await scope.applyReply(appointmentId, "CANCEL", now)).toEqual({ kind: "NOT_FOUND" });
      expect(await scope.createJoinVideoLink(appointmentId, hours(24))).toBeNull();
      expect((await db.appointment.findUniqueOrThrow({ where: { id: appointmentId } })).status).toBe(
        "BOOKED",
      );
      expect(await db.accessLink.count({ where: { appointmentId } })).toBe(0);
    }
  });

  it("C4 ouvert depuis C7 : même contenu que le lien `MANAGE`, réponse et visio par les mêmes fonctions", async () => {
    const { pro, client, scope } = await linkedAccount();
    const appointment = await db.appointment.create({
      data: testAppointmentData(pro.id, client.id, hours(24)),
    });
    expect(await scope.findAppointment(appointment.id)).toEqual({
      appointmentId: appointment.id,
      startsAt: appointment.startsAt,
      endsAt: appointment.endsAt,
      mode: "VIDEO",
      status: "BOOKED",
      cancelledBy: null,
      professional: {
        displayName: pro.displayName,
        profession: pro.profession,
        slug: pro.slug,
        timeZone: pro.timeZone,
        theme: pro.theme,
      },
    });

    // Visio : refusée avant la fenêtre, un lien `JOIN_VIDEO` dans la fenêtre.
    expect(await scope.createJoinVideoLink(appointment.id, now)).toBeNull();
    const created = await scope.createJoinVideoLink(appointment.id, hours(24));
    expect(created?.token).toEqual(expect.any(String));
    expect(
      await db.accessLink.count({ where: { appointmentId: appointment.id, purpose: "JOIN_VIDEO" } }),
    ).toBe(1);

    const confirmed = await scope.applyReply(appointment.id, "CONFIRM", now);
    expect(confirmed).toEqual({
      kind: "APPLIED",
      status: "CONFIRMED",
      appointmentId: appointment.id,
      professionalId: pro.id,
    });
    expect((await scope.findAppointment(appointment.id))?.status).toBe("CONFIRMED");
  });

  it("numéro changé : les rendez-vous de l'ancienne fiche disparaissent de C7", async () => {
    const { pro, client, user, scope } = await linkedAccount();
    const appointment = await db.appointment.create({
      data: testAppointmentData(pro.id, client.id, hours(24)),
    });
    expect(await scope.listUpcomingAppointments(now)).toHaveLength(1);
    await db.user.update({ where: { id: user.id }, data: { phoneNumber: uniquePhone() } });
    expect(await scope.listUpcomingAppointments(now)).toEqual([]);
    expect(await scope.findAppointment(appointment.id)).toBeNull();
  });

  it("un professionnel en cours de suppression n'apparaît plus", async () => {
    const { pro, client, scope } = await linkedAccount();
    const appointment = await db.appointment.create({
      data: testAppointmentData(pro.id, client.id, hours(24)),
    });
    await db.professional.update({ where: { id: pro.id }, data: { deletionRequestedAt: now } });
    expect(await scope.listUpcomingAppointments(now)).toEqual([]);
    expect(await scope.findAppointment(appointment.id)).toBeNull();
  });

  it("« Votre compte » : seulement les moyens prouvés", async () => {
    const { phone, scope } = await linkedAccount();
    expect(await scope.getAccountSummary()).toEqual({ provenPhoneE164: phone, provenEmail: null });
    const withEmail = await db.user.create({
      data: {
        name: "",
        email: `c-${randomUUID()}@example.com`,
        emailVerified: true,
        phoneNumber: uniquePhone(),
        phoneNumberVerified: true,
      },
    });
    expect((await forClientAccount(db, withEmail.id).getAccountSummary()).provenEmail).toBe(withEmail.email);
    expect(await forClientAccount(db, "pas-un-uuid").getAccountSummary()).toEqual({
      provenPhoneE164: null,
      provenEmail: null,
    });
  });
});
