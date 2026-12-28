import { randomInt, randomUUID } from "node:crypto";
import { type DbClient, createDbClient } from "@rdv/db";
import { createMigratedTestDatabase, dropTestDatabase } from "@rdv/db/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProfileFormState } from "../../../../../pro-profile/profile-flow";
import { requireProfileStep } from "../../../../../server/pro-guard";
import { PRO_REQUEST_METHOD_HEADER, withProRequestPath } from "../../../../../server/pro-request-path";
import { saveProfileAction } from "./actions";

// BUG-058 : garde et action de P2 sur une vraie base, session et navigation simulées. Aucun réseau : le client WhatsApp
// est un témoin, qui ne doit jamais être appelé ici (la preuve elle-même : `phone-proof.int.test.ts`).
const mocks = vi.hoisted(() => ({
  db: undefined as unknown,
  user: { id: "", email: "", provenPhoneE164: null as string | null },
  sendWhatsApp: vi.fn(),
  revalidatePath: vi.fn(),
  headers: new Headers(),
}));

vi.mock("@rdv/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getDb: () => mocks.db,
}));
vi.mock("../../../../../auth/server", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getAuth: () => ({}),
  getSessionUser: async () => mocks.user,
  requireSessionUser: async () => mocks.user,
}));
vi.mock("../../../../../server/whatsapp/auth-code-whatsapp-client", () => ({
  getAuthCodeWhatsAppClient: () => ({ sendTemplate: mocks.sendWhatsApp }),
}));
vi.mock("next-intl/server", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getLocale: async () => "fr",
}));
vi.mock("next/headers", () => ({ cookies: async () => ({}), headers: async () => mocks.headers }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  redirect: (path: string) => {
    throw new Error(`REDIRECT ${path}`);
  },
}));

let databaseUrl: string;
let db: DbClient;

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
  mocks.db = db;
}, 60_000);

afterAll(async () => {
  vi.unstubAllEnvs();
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

beforeEach(() => {
  mocks.headers = new Headers();
  vi.clearAllMocks();
  vi.stubEnv("BETTER_AUTH_SECRET", "test-only-secret-not-used-anywhere-else-0123456789");
  vi.stubEnv("PRO_WHATSAPP_LOGIN_VISIBLE", "false");
});

const uniquePhone = () => `+21266${String(randomInt(1_000_000, 9_999_999))}`;
const typed = (e164: string) => `0${e164.slice(4)}`;
const EMPTY: ProfileFormState = {
  values: { displayName: "", profession: "", phone: "" },
  errors: {},
  isSaveFailed: false,
};

/** Compte connecté avec son profil complet (« Nadia Tasi », « Coach »). */
async function signedInPro({ proven = false, hasSlots = false } = {}) {
  const phone = uniquePhone();
  const user = await db.user.create({
    data: {
      name: "",
      email: `pro-${randomUUID()}@example.com`,
      emailVerified: true,
      ...(proven ? { phoneNumber: phone, phoneNumberVerified: true } : {}),
    },
  });
  const slug = `nadia-tasi-${randomUUID().slice(0, 8)}`;
  const professional = await db.professional.create({
    data: {
      userId: user.id,
      displayName: "Nadia Tasi",
      profession: "Coach",
      slug,
      declaredPhoneE164: proven ? null : phone,
      locale: "fr",
    },
  });
  if (hasSlots) {
    await db.weeklyAvailability.create({
      data: {
        professionalId: professional.id,
        weekday: 1,
        startLocal: "09:00",
        endLocal: "12:00",
        mode: "VIDEO",
      },
    });
  }
  mocks.user = { id: user.id, email: user.email, provenPhoneE164: proven ? phone : null };
  const read = async () => {
    const row = await db.user.findUniqueOrThrow({ where: { id: user.id }, include: { professional: true } });
    return {
      name: row.professional?.displayName,
      profession: row.professional?.profession,
      declared: row.professional?.declaredPhoneE164,
      slug: row.professional?.slug,
      proven: row.phoneNumber,
    };
  };
  return { phone, slug, read };
}

function form(fields: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [name, value] of Object.entries(fields)) formData.set(name, value);
  return formData;
}
const save = (fields: Record<string, string>) =>
  saveProfileAction(EMPTY, form({ intent: "save", ...fields }));

const openP2 = (query: { isFromSlotsLink?: boolean; returnPath?: string } = {}) =>
  requireProfileStep({ isFromSlotsLink: false, returnPath: undefined, ...query });

describe("garde de P2, profil complet (BUG-058)", () => {
  it("aucun créneau : P2 s'ouvre, comme par « Retour » de P3", async () => {
    await signedInPro();
    await expect(openP2()).resolves.toMatchObject({ isBackFromSlots: true, isClosed: false });
  });

  it("créneaux enregistrés : l'agenda ; « Retour » de P3 ouvre toujours P2", async () => {
    await signedInPro({ hasSlots: true });
    await expect(openP2()).rejects.toThrow(/^REDIRECT \/pro$/);
    await expect(openP2({ isFromSlotsLink: true })).resolves.toMatchObject({ isClosed: false });
  });

  it("page demandée au départ : rouverte, avec ou sans créneaux ; adresse hors de l'espace ignorée", async () => {
    for (const hasSlots of [true, false]) {
      await signedInPro({ hasSlots });
      await expect(openP2({ returnPath: "/pro/clients" })).rejects.toThrow(/^REDIRECT \/pro\/clients$/);
    }
    await signedInPro({ hasSlots: true });
    await expect(openP2({ returnPath: "//evil.example/x" })).rejects.toThrow(/^REDIRECT \/pro$/);
  });
});

describe("page de P2 affichée en réponse à un envoi (BUG-058)", () => {
  const requestOf = (method: string) =>
    withProRequestPath(
      new Headers({ [PRO_REQUEST_METHOD_HEADER]: "POST" }),
      { pathname: "/pro/profil", search: "" },
      method,
    );

  it("aucune redirection : le message et la saisie restent à l'écran", async () => {
    await signedInPro({ hasSlots: true });
    mocks.headers = requestOf("POST");
    await expect(openP2()).resolves.toMatchObject({ isClosed: true });
    await expect(openP2({ returnPath: "/pro/clients" })).resolves.toMatchObject({ isClosed: true });
  });

  it("simple ouverture : redirigée, même si le navigateur envoie lui-même l'en-tête interne", async () => {
    await signedInPro({ hasSlots: true });
    mocks.headers = requestOf("GET");
    await expect(openP2()).rejects.toThrow(/^REDIRECT \/pro$/);
  });
});

describe("envoi de P2, mise en route pas finie (BUG-058)", () => {
  it("nom, métier et numéro déclaré corrigés, lien inchangé, puis P3", async () => {
    const pro = await signedInPro();
    const phone = uniquePhone();
    await expect(
      save({ displayName: "Nadia Tazi", profession: "Pianiste", phone: typed(phone) }),
    ).rejects.toThrow(/^REDIRECT \/pro\/creneaux$/);
    expect(await pro.read()).toEqual({
      name: "Nadia Tazi",
      profession: "Pianiste",
      declared: phone,
      slug: pro.slug,
      proven: null,
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/pro/profil");
  });

  it("numéro d'un autre compte, prouvé ou déclaré : refusé, rien n'est changé", async () => {
    for (const proven of [true, false]) {
      const other = await signedInPro({ proven });
      const pro = await signedInPro();
      const state = await save({ displayName: "Nadia Tazi", profession: "", phone: typed(other.phone) });
      expect(state.errors).toEqual({ phone: "phoneTaken" });
      expect(await pro.read()).toMatchObject({ name: "Nadia Tasi", declared: pro.phone });
    }
  });

  it("deux envois simultanés : l'un des deux en entier, jamais un mélange ; un seul profil", async () => {
    const pro = await signedInPro();
    const [first, second] = [uniquePhone(), uniquePhone()];
    const results = await Promise.allSettled([
      save({ displayName: "Premier Envoi", profession: "Un", phone: typed(first) }),
      save({ displayName: "Second Envoi", profession: "Deux", phone: typed(second) }),
    ]);
    for (const result of results)
      expect(String(result.status === "rejected" && result.reason)).toContain("/pro/creneaux");
    const saved = await pro.read();
    expect([
      { name: "Premier Envoi", profession: "Un", declared: first, slug: pro.slug, proven: null },
      { name: "Second Envoi", profession: "Deux", declared: second, slug: pro.slug, proven: null },
    ]).toContainEqual(saved);
  });

  it("deux comptes corrigent au même instant vers le même numéro : un seul l'obtient", async () => {
    const one = await signedInPro();
    const firstUser = mocks.user;
    const other = await signedInPro();
    const secondUser = mocks.user;
    const phone = uniquePhone();
    const fields = { displayName: "Nadia Tazi", profession: "", phone: typed(phone) };
    mocks.user = firstUser;
    const sentByFirst = save(fields).catch((error: Error) => error);
    mocks.user = secondUser;
    const sentBySecond = save(fields).catch((error: Error) => error);
    await Promise.all([sentByFirst, sentBySecond]);
    const declared = [(await one.read()).declared, (await other.read()).declared];
    expect(declared.filter((value) => value === phone)).toHaveLength(1);
  });

  it("numéro prouvé : le nom change, le numéro jamais, aucun code", async () => {
    vi.stubEnv("PRO_WHATSAPP_LOGIN_VISIBLE", "true");
    const pro = await signedInPro({ proven: true });
    await expect(save({ displayName: "Nadia Tazi", profession: "Coach" })).rejects.toThrow(
      /^REDIRECT \/pro\/creneaux$/,
    );
    expect(await pro.read()).toMatchObject({ name: "Nadia Tazi", proven: pro.phone, declared: null });

    // Autre numéro ou autre adresse, envoyés par une page périmée ou une requête fabriquée.
    const extras: Record<string, string>[] = [
      { phone: typed(uniquePhone()) },
      { email: "autre@example.com" },
    ];
    for (const extra of extras) {
      for (const intent of ["save", "verify", "resend"]) {
        const state = await save({
          intent,
          displayName: "Autre Nom",
          profession: "",
          code: "123456",
          ...extra,
        });
        expect(state).toMatchObject({ isSaveFailed: true, values: { displayName: "Autre Nom", ...extra } });
      }
    }
    expect(await pro.read()).toMatchObject({ name: "Nadia Tazi", proven: pro.phone, declared: null });
    expect(mocks.sendWhatsApp).not.toHaveBeenCalled();
  });

  it("second temps envoyé deux fois, numéro déjà prouvé par le premier : P3, sans erreur", async () => {
    vi.stubEnv("PRO_WHATSAPP_LOGIN_VISIBLE", "true");
    const pro = await signedInPro({ proven: true });
    await expect(save({ intent: "verify", phone: typed(pro.phone), code: "123456" })).rejects.toThrow(
      /^REDIRECT \/pro\/creneaux$/,
    );
    expect(await pro.read()).toMatchObject({ name: "Nadia Tasi" });
  });
});

describe("envoi de P2, mise en route finie (ticket 009, CA6 ; BUG-058)", () => {
  it("saisie différente : rien n'est réécrit, encadré d'échec, saisie gardée", async () => {
    const pro = await signedInPro({ hasSlots: true });
    const before = await pro.read();
    const values = { displayName: "Nadia Tazi", profession: "Pianiste", phone: typed(uniquePhone()) };
    expect(await save(values)).toEqual({ values, errors: {}, isSaveFailed: true });
    expect(await pro.read()).toEqual(before);
  });

  it("rien de différent : l'agenda, ou la page demandée au départ", async () => {
    const pro = await signedInPro({ hasSlots: true });
    const same = { displayName: "Nadia Tasi", profession: "Coach", phone: typed(pro.phone) };
    await expect(save(same)).rejects.toThrow(/^REDIRECT \/pro$/);
    await expect(save({ ...same, retour: "/pro/clients" })).rejects.toThrow(/^REDIRECT \/pro\/clients$/);
  });
});
