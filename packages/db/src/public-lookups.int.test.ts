import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { createDbClient } from "./client";
import type { Professional } from "./generated/prisma/client";
import { findAccessLinkProfessional, findProfessionalBySlug } from "./public-lookups";
import { createTestProfessional, testAppointmentData } from "./testing";

// Ticket 032-b (CA1) : retrouver le professionnel d'une page publique, par son lien ou par un lien personnel.
const db = createDbClient(inject("migratedDatabaseUrl"));

const NOW = new Date("2027-01-10T10:00:00Z");
const LATER = new Date("2027-01-20T10:00:00Z");

let pro: Professional;
let manageHash: string;

beforeAll(async () => {
  pro = await createTestProfessional(db);
  await db.professional.update({ where: { id: pro.id }, data: { theme: "NIGHT_SAFFRON" } });
  const client = await db.client.create({
    data: { professionalId: pro.id, displayName: "Client test", phoneE164: "+212600000999" },
  });
  const appointment = await db.appointment.create({
    data: testAppointmentData(pro.id, client.id, new Date("2027-01-12T09:00:00Z")),
  });
  manageHash = `hash-${randomUUID()}`;
  await db.accessLink.create({
    data: { appointmentId: appointment.id, purpose: "MANAGE", tokenHash: manageHash, expiresAt: LATER },
  });
});

afterAll(async () => {
  await db.$disconnect();
});

describe("findProfessionalBySlug", () => {
  it("retrouve le professionnel de son lien, avec son thème", async () => {
    const found = await findProfessionalBySlug(db, pro.slug);
    expect(found?.id).toBe(pro.id);
    expect(found?.theme).toBe("NIGHT_SAFFRON");
  });

  it("lien inconnu, vide ou démesuré : null", async () => {
    expect(await findProfessionalBySlug(db, `inconnu-${randomUUID()}`)).toBeNull();
    expect(await findProfessionalBySlug(db, "")).toBeNull();
    expect(await findProfessionalBySlug(db, "x".repeat(101))).toBeNull();
  });
});

describe("findAccessLinkProfessional", () => {
  it("lien valide pour cet usage : thème du professionnel du rendez-vous, et rien d'autre", async () => {
    const found = await findAccessLinkProfessional(db, manageHash, "MANAGE", NOW);
    expect(found).toEqual({ theme: "NIGHT_SAFFRON", deletionRequestedAt: null });
  });

  it("lien d'un autre usage, expiré ou inconnu : null, sans dire lequel", async () => {
    expect(await findAccessLinkProfessional(db, manageHash, "JOIN_VIDEO", NOW)).toBeNull();
    expect(await findAccessLinkProfessional(db, manageHash, "MANAGE", LATER)).toBeNull();
    expect(await findAccessLinkProfessional(db, `hash-${randomUUID()}`, "MANAGE", NOW)).toBeNull();
  });
});
