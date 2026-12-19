import { createECDH, randomBytes, randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { expect, type Page } from "@playwright/test";
import { readJson, runSql } from "./database";

// Aides des tests des notifications (ticket 024). Le navigateur des tests n'a pas de vrai service de notification :
// l'autorisation, le service worker et l'abonnement sont simulés dans la page (`installFakePush`), et le site envoie
// par son faux service (`PUSH_MODE=fake`), qui dépose chaque notification dans `E2E_PUSH_OUTBOX_DIR`.

/** Clés d'un appareil fictif : vraie clé publique P-256 (65 octets) et secret de 16 octets. */
export function fakeDeviceKeys(): { p256dh: string; auth: string } {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return { p256dh: ecdh.getPublicKey().toString("base64url"), auth: randomBytes(16).toString("base64url") };
}

/** Adresse d'abonnement fictive chez le service de Google (seuls les services connus sont acceptés). */
export function fakeEndpoint(host = "fcm.googleapis.com"): string {
  return `https://${host}/fcm/send/e2e-${randomUUID()}`;
}

export interface FakePushOptions {
  /** Réponse à la question du navigateur. */
  answer?: NotificationPermission;
  /** La question reste ouverte (aucune réponse) : état « En attente de votre réponse… » (captures). */
  isAnswerHeld?: boolean;
  /** Autorisation déjà donnée (ou refusée) avant l'ouverture de la page. */
  initialPermission?: NotificationPermission;
  /** `PushManager` présent (absent : iPhone hors écran d'accueil, navigateur sans notifications). */
  hasPushManager?: boolean;
  /** Ouvert depuis l'écran d'accueil (affichage autonome). */
  isStandalone?: boolean;
  /** Adresse d'abonnement que le navigateur donnera. */
  endpoint?: string;
}

/** Ce que la page simulée a vu : questions posées, notifications d'essai, désabonnements. */
export interface FakePushRecord {
  requestPermission: number;
  shown: { title: string; options: Record<string, unknown> }[];
  unsubscribed: number;
  permission: NotificationPermission;
  endpoint: string | null;
}

/**
 * Simule dans la page, avant tout script du site, l'API des notifications : `Notification` (question comptée),
 * `navigator.permissions`, `navigator.serviceWorker` (inscription, `ready`, `showNotification`) et `PushManager`.
 * L'état (autorisation, abonnement) survit aux rechargements de l'onglet (stockage de session **du test**).
 */
export async function installFakePush(
  page: Page,
  options: FakePushOptions = {},
): Promise<{ endpoint: string }> {
  const endpoint = options.endpoint ?? fakeEndpoint();
  const config = {
    answer: options.answer ?? "granted",
    isAnswerHeld: options.isAnswerHeld ?? false,
    initialPermission: options.initialPermission ?? "default",
    hasPushManager: options.hasPushManager ?? true,
    isStandalone: options.isStandalone ?? false,
    endpoint,
    keys: fakeDeviceKeys(),
  };
  await page.addInitScript((settings) => {
    const STORE = "__e2eFakePush";
    type Saved = { permission: NotificationPermission; endpoint: string | null; record: FakePushRecord };
    const load = (): Saved => {
      const saved = sessionStorage.getItem(STORE);
      if (saved) return JSON.parse(saved) as Saved;
      return {
        permission: settings.initialPermission,
        endpoint: null,
        record: { requestPermission: 0, shown: [], unsubscribed: 0, permission: "default", endpoint: null },
      };
    };
    const state = load();
    const save = () => {
      state.record.permission = state.permission;
      state.record.endpoint = state.endpoint;
      sessionStorage.setItem(STORE, JSON.stringify(state));
    };
    save();

    class FakeNotification {
      static get permission() {
        return state.permission;
      }
      static async requestPermission() {
        state.record.requestPermission += 1;
        save();
        if (settings.isAnswerHeld) return await new Promise<NotificationPermission>(() => undefined);
        if (state.permission === "default") state.permission = settings.answer;
        save();
        return state.permission;
      }
    }
    Object.defineProperty(window, "Notification", { value: FakeNotification, configurable: true });

    const subscriptionOf = (address: string) => ({
      endpoint: address,
      expirationTime: null,
      toJSON: () => ({ endpoint: address, expirationTime: null, keys: settings.keys }),
      unsubscribe: async () => {
        state.endpoint = null;
        state.record.unsubscribed += 1;
        save();
        return true;
      },
    });
    const pushManager = {
      getSubscription: async () => (state.endpoint ? subscriptionOf(state.endpoint) : null),
      subscribe: async () => {
        if (state.permission !== "granted") throw new DOMException("refusé", "NotAllowedError");
        state.endpoint = settings.endpoint;
        save();
        return subscriptionOf(settings.endpoint);
      },
    };
    const registration = {
      scope: location.origin + "/",
      pushManager: settings.hasPushManager ? pushManager : undefined,
      showNotification: async (title: string, notificationOptions: Record<string, unknown>) => {
        state.record.shown.push({ title, options: notificationOptions });
        save();
      },
    };
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: {
        register: async () => registration,
        getRegistration: async () => registration,
        ready: Promise.resolve(registration),
        controller: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      },
    });
    if (settings.hasPushManager) {
      Object.defineProperty(window, "PushManager", { value: function PushManager() {}, configurable: true });
    } else {
      // Retiré : navigateur sans notifications, ou iPhone hors écran d'accueil.
      Object.defineProperty(window, "PushManager", { value: undefined, configurable: true });
    }
    Object.defineProperty(navigator, "permissions", {
      configurable: true,
      value: {
        query: async () => ({
          get state() {
            return state.permission === "default" ? "prompt" : state.permission;
          },
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        }),
      },
    });
    if (settings.isStandalone) {
      const original = window.matchMedia.bind(window);
      window.matchMedia = (query: string) =>
        query.includes("display-mode: standalone")
          ? ({ ...original(query), matches: true } as MediaQueryList)
          : original(query);
    }
    (window as unknown as { __e2ePushRecord: () => FakePushRecord }).__e2ePushRecord = () => state.record;
    (
      window as unknown as { __e2eSetPermission: (value: NotificationPermission) => void }
    ).__e2eSetPermission = (value) => {
      state.permission = value;
      save();
    };
  }, config);
  return { endpoint };
}

/** Ce que la page simulée a vu jusqu'ici. */
export async function fakePushRecord(page: Page): Promise<FakePushRecord> {
  return await page.evaluate(() =>
    (window as unknown as { __e2ePushRecord: () => FakePushRecord }).__e2ePushRecord(),
  );
}

/** Change l'autorisation « dans les réglages du navigateur » (entre deux visites de l'écran). */
export async function setFakePermission(page: Page, permission: NotificationPermission): Promise<void> {
  await page.evaluate((value) => {
    (window as unknown as { __e2eSetPermission: (value: NotificationPermission) => void }).__e2eSetPermission(
      value,
    );
  }, permission);
}

/** Appareils enregistrés pour le compte de cette adresse e-mail. */
export function storedEndpoints(email: string): string[] {
  return (
    readJson<string[] | null>(
      `SELECT json_agg(s."endpoint" ORDER BY s."createdAt") FROM "PushSubscription" s ` +
        `JOIN "User" u ON u."id" = s."userId" WHERE u."email" = '${email.replace(/'/g, "''")}'`,
    ) ?? []
  );
}

/** Enregistre un appareil (fictif) pour le professionnel de ce lien, sans passer par l'écran. */
export function addPushSubscription(slug: string, endpoint: string): void {
  const keys = fakeDeviceKeys();
  runSql(
    `INSERT INTO "PushSubscription" ("id", "userId", "endpoint", "p256dh", "auth") ` +
      `SELECT gen_random_uuid(), "userId", '${endpoint}', '${keys.p256dh}', '${keys.auth}' ` +
      `FROM "Professional" WHERE "slug" = '${slug}';`,
  );
}

/** Notification déposée par le faux service pour cet appareil. */
export interface SentPush {
  endpoint: string;
  topic: string;
  message: { title: string; body: string; url: string; tag: string; lang: string };
}

function pushOutbox(): string {
  const directory = process.env.E2E_PUSH_OUTBOX_DIR;
  if (!directory) throw new Error("E2E_PUSH_OUTBOX_DIR n'est pas posée (voir playwright.config.ts).");
  return directory;
}

/** Notifications envoyées à cet appareil, dans l'ordre d'envoi. */
export function sentPushesTo(endpoint: string): SentPush[] {
  let files: string[];
  try {
    files = readdirSync(pushOutbox()).filter((name) => name.startsWith("push-"));
  } catch {
    return [];
  }
  return files
    .sort()
    .map((name) => JSON.parse(readFileSync(path.join(pushOutbox(), name), "utf8")) as SentPush)
    .filter((push) => push.endpoint === endpoint);
}

/** Attend la `count`-ième notification envoyée à cet appareil (elle part après la réponse, `after()`). */
export async function waitForPush(endpoint: string, count = 1): Promise<SentPush> {
  await expect.poll(() => sentPushesTo(endpoint).length, { timeout: 10_000 }).toBeGreaterThanOrEqual(count);
  return sentPushesTo(endpoint)[count - 1]!;
}
