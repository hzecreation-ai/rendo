import { randomInt, randomUUID } from "node:crypto";
import { type DbClient, createDbClient } from "@rdv/db";
import { createMigratedTestDatabase, createTestProfessional, dropTestDatabase } from "@rdv/db/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  deletePushSubscriptionAction,
  isPushSubscriptionKnownAction,
  savePushSubscriptionAction,
} from "./push-subscription-actions";

// Ticket 029-d : cloisonnement des trois actions de l'écran « Notifications ». La garde (`readReadyProForApi`) et les
// lectures sont les vraies, sur une base jetable ; seules la session et la présence des clés VAPID sont simulées.
const mocks = vi.hoisted(() => ({ getSessionUser: vi.fn(), db: { current: null as unknown } }));

vi.mock("@rdv/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getDb: () => mocks.db.current,
}));
vi.mock("../auth/server", () => ({ getSessionUser: mocks.getSessionUser }));
vi.mock("../server/push/push-setup", () => ({ getPushSetup: () => ({ sender: {} }) }));

let databaseUrl: string;
let db: DbClient;

beforeAll(async () => {
  databaseUrl = await createMigratedTestDatabase();
  db = createDbClient(databaseUrl);
  mocks.db.current = db;
}, 60_000);

afterAll(async () => {
  await db?.$disconnect();
  if (databaseUrl) await dropTestDatabase(databaseUrl);
});

beforeEach(() => {
  mocks.getSessionUser.mockReset().mockResolvedValue(null);
});

/** Abonnement tel que le navigateur l'envoie, vers une adresse neuve. */
function device() {
  return {
    endpoint: `https://fcm.googleapis.com/fcm/send/${randomUUID()}`,
    expirationTime: null,
    keys: {
      p256dh: Buffer.alloc(65, 4).toString("base64url"),
      auth: Buffer.alloc(16, 1).toString("base64url"),
    },
  };
}

/** Professionnel qui a fini sa mise en route (nom et numéro déclaré) ; rend l'identifiant du compte. */
async function readyProfessional(): Promise<string> {
  const pro = await createTestProfessional(db);
  await db.professional.update({
    where: { id: pro.id },
    data: { declaredPhoneE164: `+21261${randomInt(1_000_000, 9_999_999)}` },
  });
  return pro.userId;
}

const signInAs = (userId: string) => mocks.getSessionUser.mockResolvedValue({ id: userId });
const ownerOf = async (endpoint: string) =>
  (await db.pushSubscription.findUnique({ where: { endpoint } }))?.userId ?? null;

describe("actions des notifications : qui a le droit (ticket 029-d)", () => {
  it("professionnel prêt : enregistre, retrouve puis retire son appareil", async () => {
    const userId = await readyProfessional();
    const mine = device();
    signInAs(userId);
    expect(await savePushSubscriptionAction(mine)).toBe("saved");
    expect(await ownerOf(mine.endpoint)).toBe(userId);
    expect(await isPushSubscriptionKnownAction(mine.endpoint)).toBe(true);
    expect(await deletePushSubscriptionAction(mine.endpoint)).toBe(true);
    expect(await ownerOf(mine.endpoint)).toBeNull();
  });

  it("appareil d'un autre compte : inconnu pour A, et A ne le retire pas", async () => {
    const [a, b] = [await readyProfessional(), await readyProfessional()];
    const theirs = device();
    signInAs(b);
    expect(await savePushSubscriptionAction(theirs)).toBe("saved");

    signInAs(a);
    expect(await isPushSubscriptionKnownAction(theirs.endpoint)).toBe(false);
    await deletePushSubscriptionAction(theirs.endpoint);
    expect(await ownerOf(theirs.endpoint)).toBe(b);
  });

  it.each([
    ["sans session", async () => null],
    [
      "compte seulement client",
      async () =>
        (
          await db.user.create({
            data: {
              name: "",
              email: `c-${randomUUID()}@example.com`,
              phoneNumber: `+21267${randomInt(1_000_000, 9_999_999)}`,
              phoneNumberVerified: true,
            },
          })
        ).id,
    ],
    ["mise en route pas finie", async () => (await createTestProfessional(db)).userId],
    [
      "compte en cours de suppression",
      async () => {
        const userId = await readyProfessional();
        await db.professional.update({ where: { userId }, data: { deletionRequestedAt: new Date() } });
        return userId;
      },
    ],
  ])("%s : rien n'est enregistré, lu ni retiré", async (_label, prepare) => {
    const userId = await prepare();
    if (userId) signInAs(userId);

    const fresh = device();
    expect(await savePushSubscriptionAction(fresh)).toBe("refused");
    expect(await ownerOf(fresh.endpoint)).toBeNull();

    // Appareil déjà en base (au nom de ce compte s'il existe) : le refus vient de la garde, pas d'un appareil absent.
    const owner = userId ?? (await readyProfessional());
    const known = device();
    await db.pushSubscription.create({
      data: { userId: owner, endpoint: known.endpoint, p256dh: known.keys.p256dh, auth: known.keys.auth },
    });
    expect(await isPushSubscriptionKnownAction(known.endpoint)).toBe(false);
    expect(await deletePushSubscriptionAction(known.endpoint)).toBe(false);
    expect(await ownerOf(known.endpoint)).toBe(owner);
  });
});
