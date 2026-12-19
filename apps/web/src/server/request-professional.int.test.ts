import { randomBytes, randomUUID } from "node:crypto";
import { type DbClient, createDbClient, generateAccessToken, hashAccessToken } from "@rdv/db";
import {
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  testAppointmentData,
} from "@rdv/db/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolvePageTheme } from "./page-theme";
import { createPageThemeLookups } from "./request-professional";

// Ticket 032-b, CA1, CA3 et CA4 : le jeu de chaque page, lu dans une vraie base (jetable, migrée).
const NOW = new Date("2027-01-10T10:00:00Z");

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

const lookups = () => createPageThemeLookups(db, () => NOW);

/** Professionnel avec un rendez-vous et un lien personnel ; renvoie le jeton en clair. */
async function professionalWithLink(
  theme: "CLAY" | "NIGHT_SAFFRON" | "INK",
  purpose: "MANAGE" | "JOIN_VIDEO",
) {
  const pro = await createTestProfessional(db);
  await db.professional.update({ where: { id: pro.id }, data: { theme } });
  const client = await db.client.create({
    data: { professionalId: pro.id, displayName: "Client test", phoneE164: "+212600000998" },
  });
  const appointment = await db.appointment.create({
    data: testAppointmentData(pro.id, client.id, new Date("2027-01-12T09:00:00Z")),
  });
  const token = generateAccessToken();
  await db.accessLink.create({
    data: {
      appointmentId: appointment.id,
      purpose,
      tokenHash: hashAccessToken(token)!,
      expiresAt: new Date("2027-01-12T11:00:00Z"),
    },
  });
  return { pro, token };
}

describe("jeu des pages, d'après la base", () => {
  it("nouveau compte : la base lui donne CLAY, son espace est en Argile dès P2 (CA4)", async () => {
    const user = await db.user.create({
      data: { name: "Nouveau", email: `pro-${randomUUID()}@example.com` },
    });
    // Profil pas encore rempli : thème A.
    expect(await resolvePageTheme({ kind: "pro-space", userId: user.id }, lookups())).toBe("clay");
    // Profil créé sans thème donné : la valeur par défaut de la base, A.
    await db.professional.create({
      data: { userId: user.id, displayName: "Nouveau", profession: "Coach", slug: `test-${randomUUID()}` },
    });
    expect(await resolvePageTheme({ kind: "pro-space", userId: user.id }, lookups())).toBe("clay");
  });

  it("espace du professionnel connecté : son thème", async () => {
    const pro = await createTestProfessional(db);
    await db.professional.update({ where: { id: pro.id }, data: { theme: "INK" } });
    expect(await resolvePageTheme({ kind: "pro-space", userId: pro.userId }, lookups())).toBe("ink");
  });

  it("pages du lien : thème du professionnel ; lien inconnu ou suppression en cours : produit", async () => {
    const pro = await createTestProfessional(db);
    await db.professional.update({ where: { id: pro.id }, data: { theme: "NIGHT_SAFFRON" } });
    expect(await resolvePageTheme({ kind: "booking-link", slug: pro.slug }, lookups())).toBe("night-saffron");
    expect(await resolvePageTheme({ kind: "booking-link", slug: `x-${randomUUID()}` }, lookups())).toBe(
      "brand",
    );
    await db.professional.update({ where: { id: pro.id }, data: { deletionRequestedAt: NOW } });
    expect(await resolvePageTheme({ kind: "booking-link", slug: pro.slug }, lookups())).toBe("brand");
  });

  it("lien personnel valide : thème du professionnel du rendez-vous, pour son usage seulement", async () => {
    const { token } = await professionalWithLink("INK", "JOIN_VIDEO");
    const area = { kind: "appointment-link", token } as const;
    expect(await resolvePageTheme({ ...area, purpose: "JOIN_VIDEO" }, lookups())).toBe("ink");
    expect(await resolvePageTheme({ ...area, purpose: "MANAGE" }, lookups())).toBe("brand");
  });

  it("lien personnel expiré, inconnu ou mal formé : identité du produit (CA3)", async () => {
    const { token } = await professionalWithLink("NIGHT_SAFFRON", "MANAGE");
    const expired = createPageThemeLookups(db, () => new Date("2027-01-12T11:00:00Z"));
    expect(await resolvePageTheme({ kind: "appointment-link", token, purpose: "MANAGE" }, expired)).toBe(
      "brand",
    );
    for (const other of [randomBytes(16).toString("base64url"), "mal formé", ""]) {
      expect(
        await resolvePageTheme({ kind: "appointment-link", token: other, purpose: "MANAGE" }, lookups()),
      ).toBe("brand");
    }
  });

  it("professionnel du rendez-vous en cours de suppression : identité du produit", async () => {
    const { pro, token } = await professionalWithLink("INK", "MANAGE");
    await db.professional.update({ where: { id: pro.id }, data: { deletionRequestedAt: NOW } });
    expect(await resolvePageTheme({ kind: "appointment-link", token, purpose: "MANAGE" }, lookups())).toBe(
      "brand",
    );
  });
});

describe("C4 ouvert depuis « Mes rendez-vous » (ticket 027-b)", () => {
  it("thème du professionnel du rendez-vous pour son client ; identité du produit pour un autre compte", async () => {
    const pro = await createTestProfessional(db);
    await db.professional.update({ where: { id: pro.id }, data: { theme: "NIGHT_SAFFRON" } });
    const phone = `+21266${String(Date.now()).slice(-7)}`;
    const owner = await db.user.create({
      data: {
        name: "",
        email: `c-${randomUUID()}@example.com`,
        phoneNumber: phone,
        phoneNumberVerified: true,
      },
    });
    const client = await db.client.create({
      data: { professionalId: pro.id, displayName: "Client", phoneE164: phone, userId: owner.id },
    });
    const appointment = await db.appointment.create({
      data: testAppointmentData(pro.id, client.id, new Date("2027-01-12T09:00:00Z")),
    });
    const area = { kind: "client-account-appointment", appointmentId: appointment.id } as const;
    expect(await resolvePageTheme({ ...area, userId: owner.id }, lookups())).toBe("night-saffron");
    expect(await resolvePageTheme({ ...area, userId: randomUUID() }, lookups())).toBe("brand");
  });
});
