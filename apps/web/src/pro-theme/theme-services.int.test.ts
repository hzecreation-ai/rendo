import { type DbClient, createDbClient } from "@rdv/db";
import { createMigratedTestDatabase, dropTestDatabase } from "@rdv/db/testing";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { INITIAL_THEME_APPLY_STATE, runThemeApply } from "./theme-flow";
import { createThemeServices } from "./theme-services";

// Ticket 032-z (CA2, CA4, CA6) : l'enregistrement de P10 branché sur une vraie base jetable. Ces tests
// remplacent la règle « aucune route ne modifie le thème » de la fiche parent 032 : le thème se change désormais,
// mais seulement par le professionnel lui-même et seulement le thème.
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

/** Un professionnel prêt, avec son lien, une plage et un rendez-vous. */
async function createProfessional(displayName: string) {
  const user = await db.user.create({
    data: { name: "", email: `pro-${randomUUID()}@example.com`, emailVerified: true },
  });
  const professional = await db.professional.create({
    data: { userId: user.id, displayName, profession: "Coach", slug: `pro-${randomUUID()}` },
  });
  await db.weeklyAvailability.create({
    data: {
      professionalId: professional.id,
      weekday: 2,
      startLocal: "09:00",
      endLocal: "12:00",
      mode: "VIDEO",
    },
  });
  return professional;
}

/** Tout ce qu'un changement de thème ne doit pas toucher (CA4). */
async function snapshotOf(professionalId: string) {
  return {
    availabilities: await db.weeklyAvailability.findMany({
      where: { professionalId },
      orderBy: { id: "asc" },
    }),
    appointments: await db.appointment.findMany({ where: { professionalId }, orderBy: { id: "asc" } }),
    clients: await db.client.findMany({ where: { professionalId }, orderBy: { id: "asc" } }),
  };
}

describe("P10 de bout en bout côté serveur", () => {
  it("A change son thème : seul `theme` change ; B n'est pas touché (CA2, CA4)", async () => {
    const a = await createProfessional("Nadia Tazi");
    const b = await createProfessional("Omar Kettani");
    const before = await snapshotOf(a.id);
    const refreshPages = vi.fn();

    const state = await runThemeApply(
      INITIAL_THEME_APPLY_STATE,
      "NIGHT_SAFFRON",
      "CLAY",
      createThemeServices({ db, professionalId: a.id, refreshPages, log: () => {} }),
    );
    expect(state).toEqual({ kind: "applied", theme: "NIGHT_SAFFRON", count: 1 });
    expect(refreshPages).toHaveBeenCalledOnce();

    const savedA = await db.professional.findUniqueOrThrow({ where: { id: a.id } });
    expect(savedA).toEqual({ ...a, theme: "NIGHT_SAFFRON" });
    expect(await snapshotOf(a.id)).toEqual(before);
    expect(await db.professional.findUniqueOrThrow({ where: { id: b.id } })).toEqual(b);
  });

  it("A ne peut pas changer le thème de B : seul le professionnel de la session est écrit", async () => {
    const a = await createProfessional("Salma Idrissi");
    const b = await createProfessional("Karim Benali");
    // Les services ne reçoivent que l'identifiant de la session ; le formulaire n'a qu'un champ, le thème.
    await runThemeApply(
      INITIAL_THEME_APPLY_STATE,
      "INK",
      "CLAY",
      createThemeServices({ db, professionalId: a.id, refreshPages: () => {}, log: () => {} }),
    );
    expect((await db.professional.findUniqueOrThrow({ where: { id: a.id } })).theme).toBe("INK");
    expect(await db.professional.findUniqueOrThrow({ where: { id: b.id } })).toEqual(b);
  });

  it("valeur hors liste : rien n'est écrit", async () => {
    const a = await createProfessional("Yasmine Alaoui");
    const state = await runThemeApply(
      INITIAL_THEME_APPLY_STATE,
      null,
      "CLAY",
      createThemeServices({ db, professionalId: a.id, refreshPages: () => {}, log: () => {} }),
    );
    expect(state.kind).toBe("failed");
    expect(await db.professional.findUniqueOrThrow({ where: { id: a.id } })).toEqual(a);
  });

  it("professionnel disparu entre-temps : échec signalé, pages non recalculées", async () => {
    const refreshPages = vi.fn();
    const state = await runThemeApply(
      INITIAL_THEME_APPLY_STATE,
      "INK",
      "CLAY",
      createThemeServices({ db, professionalId: randomUUID(), refreshPages, log: () => {} }),
    );
    expect(state.kind).toBe("failed");
    expect(refreshPages).not.toHaveBeenCalled();
  });
});
