import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { createAccessLinkForJob, findAccessLinkAppointment, hashAccessToken } from "./access-links";
import { createDbClient } from "./client";
import {
  MAX_JOIN_VIDEO_LINKS_PER_APPOINTMENT,
  applyClientReply,
  applyClientReplyByAccessLink,
  createJoinVideoLinkFromManageLink,
  findManagedAppointment,
} from "./client-appointment";
import type { Professional } from "./generated/prisma/client";
import { createTestProfessional, testAppointmentData } from "./testing";

// Ticket 021-e : rendez-vous lu par le lien `MANAGE` (écran C4) et réponse du client (CA3, partagée avec 021-d),
// dans une vraie base (jetable, migrée).
const db = createDbClient(inject("migratedDatabaseUrl"));

const NOW = new Date("2027-03-01T10:00:00Z");
const MINUTE_MS = 60_000;

let pro: Professional;
let clientId: string;
let nextDay = 0;

beforeAll(async () => {
  pro = await createTestProfessional(db, { displayName: "Nadia Tazi", profession: "Professeure" });
  await db.professional.update({
    where: { id: pro.id },
    data: { theme: "INK", declaredPhoneE164: "+212612345678" },
  });
  const client = await db.client.create({
    data: { professionalId: pro.id, displayName: "Client secret", phoneE164: "+212600000961" },
  });
  clientId = client.id;
});

afterAll(async () => {
  await db.$disconnect();
});

/** Rendez-vous d'une heure (par défaut le lendemain de `NOW`, à un jour différent à chaque appel), avec ses rappels. */
async function createAppointment(
  options: { startsAt?: Date; status?: "BOOKED" | "CONFIRMED"; mode?: "VIDEO" | "IN_PERSON" } = {},
) {
  nextDay += 1;
  const startsAt = options.startsAt ?? new Date(Date.UTC(2027, 3, nextDay, 9));
  const appointment = await db.appointment.create({
    data: {
      ...testAppointmentData(pro.id, clientId, startsAt),
      status: options.status ?? "BOOKED",
      mode: options.mode ?? "IN_PERSON",
    },
  });
  await db.reminder.createMany({
    data: [
      { kind: "DAY_BEFORE" as const, status: "SENT" as const },
      { kind: "HOUR_BEFORE" as const, status: "PLANNED" as const },
    ].map(({ kind, status }) => ({
      appointmentId: appointment.id,
      kind,
      status,
      locale: "fr" as const,
      templateName: "rappel_sur_place",
      dueAt: startsAt,
    })),
  });
  return appointment;
}

/**
 * Client de base dont les `parties` premières lectures d'un rendez-vous, dans une transaction, attendent que
 * toutes aient eu lieu avant de rendre leur résultat (les lectures suivantes, celles des reprises, passent).
 */
function withReadBarrier(parties: number): typeof db {
  const waiting: (() => void)[] = [];
  const afterRead = (): Promise<void> => {
    if (waiting.length >= parties) return Promise.resolve();
    return new Promise((resolve) => {
      waiting.push(resolve);
      if (waiting.length === parties) for (const release of waiting) release();
    });
  };
  const wrapTx = (tx: object) =>
    new Proxy(tx, {
      get(target, property, receiver) {
        const value: unknown = Reflect.get(target, property, receiver);
        if (property !== "appointment" || typeof value !== "object" || value === null) return value;
        return new Proxy(value, {
          get(model, method, modelReceiver) {
            const original: unknown = Reflect.get(model, method, modelReceiver);
            if (method !== "findUnique" || typeof original !== "function") return original;
            return async (...args: unknown[]) => {
              const found: unknown = await (original as (...a: unknown[]) => Promise<unknown>).apply(
                model,
                args,
              );
              await afterRead();
              return found;
            };
          },
        });
      },
    });
  return new Proxy(db, {
    get(target, property, receiver) {
      if (property !== "$transaction") return Reflect.get(target, property, receiver);
      return (callback: (tx: object) => Promise<unknown>, options?: unknown) =>
        (target.$transaction as (cb: (tx: object) => Promise<unknown>, o?: unknown) => Promise<unknown>)(
          (tx) => callback(wrapTx(tx)),
          options,
        );
    },
  });
}

/** Hash du jeton d'un nouveau lien `MANAGE` de ce rendez-vous. */
async function manageLinkHash(appointmentId: string, purpose: "MANAGE" | "JOIN_VIDEO" = "MANAGE") {
  const { token } = await createAccessLinkForJob(db, appointmentId, purpose);
  const hash = hashAccessToken(token);
  if (!hash) throw new Error("jeton mal formé");
  return hash;
}

describe("rendez-vous lu par le lien MANAGE (C4)", () => {
  it("donne le rendez-vous et le professionnel, sans rien du client ni le numéro du professionnel", async () => {
    const appointment = await createAppointment();
    const managed = await findManagedAppointment(db, await manageLinkHash(appointment.id), NOW);
    expect(managed).toEqual({
      appointmentId: appointment.id,
      startsAt: appointment.startsAt,
      endsAt: appointment.endsAt,
      mode: "IN_PERSON",
      status: "BOOKED",
      cancelledBy: null,
      professional: {
        displayName: "Nadia Tazi",
        profession: "Professeure",
        slug: pro.slug,
        timeZone: "Africa/Casablanca",
        theme: "INK",
      },
    });
    const text = JSON.stringify(managed);
    expect(text).not.toContain("+212");
    expect(text).not.toContain("Client secret");
  });

  it("refuse un lien d'un autre usage, expiré ou inconnu", async () => {
    const appointment = await createAppointment();
    expect(
      await findManagedAppointment(db, await manageLinkHash(appointment.id, "JOIN_VIDEO"), NOW),
    ).toBeNull();
    const hash = await manageLinkHash(appointment.id);
    // Le lien expire 30 minutes après la fin (ticket 021-b).
    const expiry = new Date(appointment.endsAt.getTime() + 30 * MINUTE_MS);
    expect(await findManagedAppointment(db, hash, new Date(expiry.getTime() - 1))).not.toBeNull();
    expect(await findManagedAppointment(db, hash, expiry)).toBeNull();
    expect(await findManagedAppointment(db, "hash-inconnu", NOW)).toBeNull();
  });

  it("usage JOIN_VIDEO (écran C5, ticket 022-c) : lit le rendez-vous de son lien, jamais celui d'un lien MANAGE", async () => {
    const appointment = await createAppointment({ mode: "VIDEO" });
    const videoHash = await manageLinkHash(appointment.id, "JOIN_VIDEO");
    const managed = await findManagedAppointment(db, videoHash, NOW, "JOIN_VIDEO");
    expect(managed?.appointmentId).toBe(appointment.id);
    expect(managed?.mode).toBe("VIDEO");
    expect(managed?.professional.displayName).toBe("Nadia Tazi");
    expect(JSON.stringify(managed)).not.toContain("Client secret");
    expect(
      await findManagedAppointment(db, await manageLinkHash(appointment.id), NOW, "JOIN_VIDEO"),
    ).toBeNull();
    const expiry = new Date(appointment.endsAt.getTime() + 30 * MINUTE_MS);
    expect(await findManagedAppointment(db, videoHash, expiry, "JOIN_VIDEO")).toBeNull();
  });

  it("refuse le lien d'un professionnel en cours de suppression", async () => {
    const other = await createTestProfessional(db);
    const client = await db.client.create({
      data: { professionalId: other.id, displayName: "Client", phoneE164: "+212600000962" },
    });
    const appointment = await db.appointment.create({
      data: testAppointmentData(other.id, client.id, new Date("2027-05-01T09:00:00Z")),
    });
    const hash = await manageLinkHash(appointment.id);
    expect(await findManagedAppointment(db, hash, NOW)).not.toBeNull();
    await db.professional.update({ where: { id: other.id }, data: { deletionRequestedAt: NOW } });
    expect(await findManagedAppointment(db, hash, NOW)).toBeNull();
    expect(await applyClientReplyByAccessLink(db, hash, "CANCEL", NOW)).toEqual({ kind: "NOT_FOUND" });
    expect((await db.appointment.findUniqueOrThrow({ where: { id: appointment.id } })).status).toBe("BOOKED");
  });
});

describe("réponse du client (CA3, mêmes effets que le bouton du rappel)", () => {
  it("« Je confirme » : CONFIRMED avec l'instant ; un second envoi ne confirme qu'une fois", async () => {
    const appointment = await createAppointment();
    const hash = await manageLinkHash(appointment.id);
    expect(await applyClientReplyByAccessLink(db, hash, "CONFIRM", NOW)).toEqual({
      kind: "APPLIED",
      status: "CONFIRMED",
      appointmentId: appointment.id,
      professionalId: appointment.professionalId,
    });
    const later = new Date(NOW.getTime() + MINUTE_MS);
    expect(await applyClientReplyByAccessLink(db, hash, "CONFIRM", later)).toMatchObject({
      kind: "IGNORED",
      reason: "ALREADY_CONFIRMED",
    });
    const stored = await db.appointment.findUniqueOrThrow({ where: { id: appointment.id } });
    expect(stored).toMatchObject({ status: "CONFIRMED", confirmedAt: NOW, cancelledAt: null });
  });

  it("« J'annule » : CANCELLED par le client, rappels prévus SKIPPED, rappel déjà envoyé inchangé", async () => {
    const appointment = await createAppointment({ status: "CONFIRMED" });
    const hash = await manageLinkHash(appointment.id);
    expect(await applyClientReplyByAccessLink(db, hash, "CANCEL", NOW)).toEqual({
      kind: "APPLIED",
      status: "CANCELLED",
      appointmentId: appointment.id,
      professionalId: appointment.professionalId,
    });
    const stored = await db.appointment.findUniqueOrThrow({
      where: { id: appointment.id },
      include: { reminders: { orderBy: { kind: "asc" } } },
    });
    expect(stored).toMatchObject({ status: "CANCELLED", cancelledBy: "CLIENT", cancelledAt: NOW });
    expect(stored.reminders.map(({ kind, status }) => ({ kind, status }))).toEqual([
      { kind: "DAY_BEFORE", status: "SENT" },
      { kind: "HOUR_BEFORE", status: "SKIPPED" },
    ]);
    // Aucun message n'est créé pour le client.
    expect(stored.reminders).toHaveLength(2);
  });

  it("après l'annulation, le créneau est de nouveau libre : un autre rendez-vous peut le prendre", async () => {
    const appointment = await createAppointment();
    await applyClientReplyByAccessLink(db, await manageLinkHash(appointment.id), "CANCEL", NOW);
    await expect(
      db.appointment.create({ data: testAppointmentData(pro.id, clientId, appointment.startsAt) }),
    ).resolves.toMatchObject({ status: "BOOKED" });
  });

  it("« Je confirme » après « J'annule » : rien ne change, l'état annulé est rendu", async () => {
    const appointment = await createAppointment();
    const hash = await manageLinkHash(appointment.id);
    await applyClientReplyByAccessLink(db, hash, "CANCEL", NOW);
    expect(await applyClientReplyByAccessLink(db, hash, "CONFIRM", NOW)).toEqual({
      kind: "IGNORED",
      reason: "APPOINTMENT_CANCELLED",
      status: "CANCELLED",
      cancelledBy: "CLIENT",
    });
    expect(
      (await db.appointment.findUniqueOrThrow({ where: { id: appointment.id } })).confirmedAt,
    ).toBeNull();
  });

  it("annulé par le professionnel : la réponse est ignorée et le dit", async () => {
    const appointment = await createAppointment();
    await db.appointment.update({
      where: { id: appointment.id },
      data: { status: "CANCELLED", cancelledBy: "PROFESSIONAL", cancelledAt: NOW },
    });
    expect(
      await applyClientReplyByAccessLink(db, await manageLinkHash(appointment.id), "CANCEL", NOW),
    ).toMatchObject({ kind: "IGNORED", reason: "APPOINTMENT_CANCELLED", cancelledBy: "PROFESSIONAL" });
  });

  it("annulation possible 1 minute avant le début, refusée à l'heure de début (CA6 de la maquette)", async () => {
    const before = await createAppointment();
    expect(
      await applyClientReplyByAccessLink(
        db,
        await manageLinkHash(before.id),
        "CANCEL",
        new Date(before.startsAt.getTime() - MINUTE_MS),
      ),
    ).toMatchObject({ kind: "APPLIED", status: "CANCELLED" });

    const started = await createAppointment();
    expect(
      await applyClientReplyByAccessLink(db, await manageLinkHash(started.id), "CANCEL", started.startsAt),
    ).toMatchObject({ kind: "IGNORED", reason: "APPOINTMENT_PAST", status: "BOOKED" });
    expect((await db.appointment.findUniqueOrThrow({ where: { id: started.id } })).status).toBe("BOOKED");
  });

  it("deux annulations simultanées : une seule est appliquée, l'autre trouve le rendez-vous annulé", async () => {
    const appointment = await createAppointment();
    const results = await Promise.all([
      applyClientReply(db, appointment.id, "CANCEL", NOW),
      applyClientReply(db, appointment.id, "CANCEL", NOW),
    ]);
    expect(results.filter((result) => result.kind === "APPLIED")).toHaveLength(1);
    expect(results.filter((result) => result.kind === "IGNORED")).toHaveLength(1);
  });

  // Revue + QA : les deux envois lisent le rendez-vous AVANT que l'un d'eux n'écrive (barrière après la lecture),
  // ce qui force le cas que l'écriture conditionnée doit régler. Sans barrière, les deux transactions se suivent
  // souvent sans se chevaucher et le test ci-dessus passerait même sans la condition.
  it("deux annulations lues en même temps : une seule est appliquée", async () => {
    const appointment = await createAppointment();
    const racingDb = withReadBarrier(2);
    const results = await Promise.all([
      applyClientReply(racingDb, appointment.id, "CANCEL", NOW),
      applyClientReply(racingDb, appointment.id, "CANCEL", NOW),
    ]);
    expect(results.filter((result) => result.kind === "APPLIED")).toHaveLength(1);
    expect(results.filter((result) => result.kind === "IGNORED")).toHaveLength(1);
  });

  it("« Je confirme » et « J'annule » lus en même temps : l'annulation n'est jamais écrasée", async () => {
    const appointment = await createAppointment();
    const racingDb = withReadBarrier(2);
    const [, cancelResult] = await Promise.all([
      applyClientReply(racingDb, appointment.id, "CONFIRM", NOW),
      applyClientReply(racingDb, appointment.id, "CANCEL", NOW),
    ]);
    expect(cancelResult).toMatchObject({ kind: "APPLIED", status: "CANCELLED" });
    const stored = await db.appointment.findUniqueOrThrow({
      where: { id: appointment.id },
      include: { reminders: true },
    });
    expect(stored).toMatchObject({ status: "CANCELLED", cancelledBy: "CLIENT" });
    expect(stored.reminders.find((reminder) => reminder.kind === "HOUR_BEFORE")?.status).toBe("SKIPPED");
  });

  it("lien de visio ou lien MANAGE expiré : NOT_FOUND, le rendez-vous à venir n'est pas annulé", async () => {
    const appointment = await createAppointment();
    const videoHash = await manageLinkHash(appointment.id, "JOIN_VIDEO");
    expect(await applyClientReplyByAccessLink(db, videoHash, "CANCEL", NOW)).toEqual({ kind: "NOT_FOUND" });
    const manageHash = await manageLinkHash(appointment.id);
    await db.accessLink.update({ where: { tokenHash: manageHash }, data: { expiresAt: NOW } });
    expect(await applyClientReplyByAccessLink(db, manageHash, "CANCEL", NOW)).toEqual({ kind: "NOT_FOUND" });
    expect((await db.appointment.findUniqueOrThrow({ where: { id: appointment.id } })).status).toBe("BOOKED");
  });

  it("lien inconnu ou identifiant mal formé : NOT_FOUND, rien n'est écrit", async () => {
    expect(await applyClientReplyByAccessLink(db, "hash-inconnu", "CONFIRM", NOW)).toEqual({
      kind: "NOT_FOUND",
    });
    expect(await applyClientReply(db, "pas-un-identifiant", "CONFIRM", NOW)).toEqual({ kind: "NOT_FOUND" });
  });
});

// Ticket 022-d : « Rejoindre la visio » depuis C4 (nouveau lien `JOIN_VIDEO` pour le rendez-vous du lien `MANAGE`).
describe("lien de visio créé depuis C4 (ticket 022-d)", () => {
  // Un jour différent pour chaque rendez-vous (un professionnel n'a pas deux rendez-vous en même temps).
  let videoDay = 0;
  async function videoAppointment(options: { mode?: "VIDEO" | "IN_PERSON" } = {}) {
    videoDay += 1;
    const startsAt = new Date(Date.UTC(2027, 4, videoDay, 9));
    const appointment = await createAppointment({ startsAt, mode: options.mode ?? "VIDEO" });
    return {
      appointment,
      startsAt,
      opensAt: new Date(startsAt.getTime() - 15 * MINUTE_MS),
      closesAt: new Date(startsAt.getTime() + 90 * MINUTE_MS),
    };
  }

  it("fenêtre ouverte : un lien JOIN_VIDEO du même rendez-vous, valable jusqu'à la fermeture", async () => {
    const { appointment, opensAt, closesAt } = await videoAppointment();
    const manageHash = await manageLinkHash(appointment.id);
    const created = await createJoinVideoLinkFromManageLink(db, manageHash, opensAt);
    expect(created?.expiresAt).toEqual(closesAt);
    const videoHash = hashAccessToken(created!.token)!;
    expect(await findAccessLinkAppointment(db, videoHash, "JOIN_VIDEO", opensAt)).toEqual({
      appointmentId: appointment.id,
    });
    // Le lien de C4 reste un lien MANAGE : il n'ouvre pas la visio lui-même.
    expect(await findAccessLinkAppointment(db, manageHash, "JOIN_VIDEO", opensAt)).toBeNull();
    // Rejoindre ne vaut pas confirmation : le statut ne change pas (décision 46, avis du PO).
    expect((await db.appointment.findUniqueOrThrow({ where: { id: appointment.id } })).status).toBe("BOOKED");
  });

  it("avant l'ouverture, à la fermeture, sur place ou annulé : refus, aucun lien créé", async () => {
    const video = await videoAppointment();
    const videoHash = await manageLinkHash(video.appointment.id);
    expect(
      await createJoinVideoLinkFromManageLink(db, videoHash, new Date(video.opensAt.getTime() - MINUTE_MS)),
    ).toBeNull();
    // À la fermeture, le lien MANAGE lui-même a expiré (même échéance).
    expect(await createJoinVideoLinkFromManageLink(db, videoHash, video.closesAt)).toBeNull();
    const inPerson = await videoAppointment({ mode: "IN_PERSON" });
    expect(
      await createJoinVideoLinkFromManageLink(
        db,
        await manageLinkHash(inPerson.appointment.id),
        inPerson.startsAt,
      ),
    ).toBeNull();
    const cancelled = await videoAppointment();
    await db.appointment.update({
      where: { id: cancelled.appointment.id },
      data: { status: "CANCELLED", cancelledBy: "CLIENT", cancelledAt: NOW },
    });
    expect(
      await createJoinVideoLinkFromManageLink(
        db,
        await manageLinkHash(cancelled.appointment.id),
        cancelled.startsAt,
      ),
    ).toBeNull();
    const ids = [video, inPerson, cancelled].map(({ appointment }) => appointment.id);
    expect(await db.accessLink.count({ where: { appointmentId: { in: ids }, purpose: "JOIN_VIDEO" } })).toBe(
      0,
    );
  });

  it("lien JOIN_VIDEO ou inconnu à la place du lien MANAGE : refus", async () => {
    const { appointment, startsAt } = await videoAppointment();
    const videoHash = await manageLinkHash(appointment.id, "JOIN_VIDEO");
    expect(await createJoinVideoLinkFromManageLink(db, videoHash, startsAt)).toBeNull();
    expect(await createJoinVideoLinkFromManageLink(db, "hash-inconnu", startsAt)).toBeNull();
  });

  it(`appuis répétés : ${MAX_JOIN_VIDEO_LINKS_PER_APPOINTMENT} liens JOIN_VIDEO au plus par rendez-vous`, async () => {
    const { appointment, startsAt, closesAt } = await videoAppointment();
    const manageHash = await manageLinkHash(appointment.id);
    await db.accessLink.createMany({
      data: Array.from({ length: MAX_JOIN_VIDEO_LINKS_PER_APPOINTMENT - 1 }, (_, index) => ({
        appointmentId: appointment.id,
        purpose: "JOIN_VIDEO" as const,
        tokenHash: `hash-test-022d-${appointment.id}-${index}`,
        expiresAt: closesAt,
      })),
    });
    expect(await createJoinVideoLinkFromManageLink(db, manageHash, startsAt)).not.toBeNull();
    expect(await createJoinVideoLinkFromManageLink(db, manageHash, startsAt)).toBeNull();
  });

  // Revue + QA 022-d : lien MANAGE expiré alors que la fenêtre de visio est ouverte (c'est le contrôle de l'échéance
  // du lien, et non celui de la fenêtre, qui fait le refus).
  it("lien MANAGE expiré, fenêtre encore ouverte : refus, aucun lien créé", async () => {
    const { appointment, startsAt } = await videoAppointment();
    const manageHash = await manageLinkHash(appointment.id);
    await db.accessLink.update({ where: { tokenHash: manageHash }, data: { expiresAt: startsAt } });
    expect(await createJoinVideoLinkFromManageLink(db, manageHash, startsAt)).toBeNull();
    expect(
      await db.accessLink.count({ where: { appointmentId: appointment.id, purpose: "JOIN_VIDEO" } }),
    ).toBe(0);
  });

  // Revue + QA 022-d (17/12/2026) : appuis simultanés, le plafond doit tenir (défaut B1, corrigé par le verrou).
  it("appuis simultanés : jamais plus de MAX_JOIN_VIDEO_LINKS_PER_APPOINTMENT liens", async () => {
    const { appointment, startsAt, closesAt } = await videoAppointment();
    const manageHash = await manageLinkHash(appointment.id);
    await db.accessLink.createMany({
      data: Array.from({ length: MAX_JOIN_VIDEO_LINKS_PER_APPOINTMENT - 2 }, (_, index) => ({
        appointmentId: appointment.id,
        purpose: "JOIN_VIDEO" as const,
        tokenHash: `hash-test-022d-simultane-${appointment.id}-${index}`,
        expiresAt: closesAt,
      })),
    });
    const results = await Promise.all(
      Array.from({ length: 10 }, () => createJoinVideoLinkFromManageLink(db, manageHash, startsAt)),
    );
    expect(
      await db.accessLink.count({ where: { appointmentId: appointment.id, purpose: "JOIN_VIDEO" } }),
    ).toBe(MAX_JOIN_VIDEO_LINKS_PER_APPOINTMENT);
    expect(results.filter((result) => result !== null)).toHaveLength(2);
  });
});
