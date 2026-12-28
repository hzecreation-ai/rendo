import { randomUUID } from "node:crypto";
import { createDbClient, type DbClient } from "@rdv/db";
import {
  createMigratedTestDatabase,
  createTestProfessional,
  dropTestDatabase,
  suspendTestProfessional,
} from "@rdv/db/testing";
import { SUBSCRIPTION_SETTING_NAMES } from "@rdv/domain";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { bookAction } from "./actions";

// Ticket 059-e, CA1, CA2 et CA7 : l'action serveur appelée directement, avec les vrais réglages, la vraie base et le
// vrai parcours. Seuls Next (cookies, en-têtes, redirection) et la notification du professionnel sont simulés.
const mocks = vi.hoisted(() => ({ db: undefined as unknown, notify: vi.fn(), setCookie: vi.fn() }));

vi.mock("@rdv/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getDb: () => mocks.db,
}));
vi.mock("../../../../server/push/pro-push-notifier", () => ({
  notifyProfessionalAfterResponse: mocks.notify,
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ set: mocks.setCookie }),
}));
vi.mock("next-intl/server", () => ({ getLocale: async () => "fr" }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT ${path}`);
  },
}));

const DAY_MS = 24 * 60 * 60 * 1000;
let databaseUrl: string;
let db: DbClient;

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
  mocks.db = db;
}, 60_000);

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

beforeEach(() => {
  vi.stubEnv("BETTER_AUTH_SECRET", "secret-de-test");
  vi.stubEnv("BETTER_AUTH_URL", "https://rendo.example");
  for (const setting of SUBSCRIPTION_SETTING_NAMES) vi.stubEnv(setting, "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  mocks.notify.mockClear();
  mocks.setCookie.mockClear();
});

/** Les sept réglages lisibles, ouverts depuis le 1er janvier 2026 ; `overrides` en abîme un. */
function openSubscription(overrides: Record<string, string> = {}): void {
  for (const setting of SUBSCRIPTION_SETTING_NAMES) {
    const value = setting === "SUBSCRIPTION_STARTS_ON" ? "2026-01-01" : "100";
    vi.stubEnv(setting, overrides[setting] ?? value);
  }
}

/** Profil créé il y a 60 jours, sans paiement : impayé dès que l'abonnement est ouvert. */
async function send(prepare?: (professionalId: string) => Promise<unknown>) {
  const { id } = await createTestProfessional(db);
  const professional = await db.professional.update({
    where: { id },
    data: { createdAt: new Date(Date.now() - 60 * DAY_MS) },
  });
  await db.weeklyAvailability.createMany({
    data: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
      professionalId: id,
      weekday,
      startLocal: "09:00",
      endLocal: "12:00",
      mode: "VIDEO" as const,
    })),
  });
  await prepare?.(id);
  const day = new Date(Date.now() + 3 * DAY_MS).toISOString().slice(0, 10);
  const formData = new FormData();
  formData.set("name", "Salma");
  formData.set("phone", "+212612345678");
  formData.set("startsAt", `${day}T09:00Z`);
  formData.set("mode", "VIDEO");
  formData.set("bookingKey", randomUUID());
  const previous = { values: { name: "", phone: "" }, errors: {}, formError: null };
  const answer = await bookAction(professional.slug, previous, formData).then(
    (state) => JSON.stringify(state),
    (error: Error) => error.message,
  );
  return {
    answer,
    done: `REDIRECT /${professional.slug}/merci`,
    refused: `REDIRECT /${professional.slug}?jour=${day}&erreur=creneau-indisponible`,
    appointments: await db.appointment.count({ where: { professionalId: id } }),
  };
}

describe("bookAction et l'abonnement (ticket 059-e)", () => {
  it("aucun réglage : réservée, comme avant l'abonnement (CA7)", async () => {
    const sent = await send();
    expect(sent.answer).toBe(sent.done);
    expect(sent.appointments).toBe(1);
    expect(mocks.notify).toHaveBeenCalledTimes(1);
  });

  it("un réglage illisible : réservée, personne n'est suspendu", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    openSubscription({ SUBSCRIPTION_STARTS_ON: "01/01/2026" });
    const sent = await send();
    expect(sent.answer).toBe(sent.done);
    expect(sent.appointments).toBe(1);
  });

  it("abonnement ouvert et compte impayé : la date des réglages est bien lue, réservation refusée", async () => {
    openSubscription();
    const sent = await send();
    expect(sent.answer).toBe(sent.refused);
    expect(sent.appointments).toBe(0);
    expect(mocks.notify).not.toHaveBeenCalled();
    expect(mocks.setCookie).not.toHaveBeenCalled();
  });

  it("suspendu à la main, aucun réglage : refusée, avec la même adresse de retour que pour un impayé", async () => {
    const sent = await send((professionalId) => suspendTestProfessional(db, professionalId));
    expect(sent.answer).toBe(sent.refused);
    expect(sent.appointments).toBe(0);
  });
});
