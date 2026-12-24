import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { CloudApiWhatsAppClient, FakeWhatsAppClient, whatsAppOutboxFileName } from "@rdv/integrations";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Auth } from "../../auth/auth";
import { runWhatsAppCodeStep } from "../../auth-code/whatsapp-code-flow";
import { createWhatsAppCodeServices } from "../../auth-code/whatsapp-code-services";
import { initialWhatsAppCodeState } from "../../auth-code/whatsapp-code-state";
import { getAuthCodeWhatsAppClient } from "./auth-code-whatsapp-client";

// Ticket 027-y : client des codes de connexion choisi par `WHATSAPP_MODE`. Aucun réseau : `fetch` est simulé. Ni base
// ni Better Auth : le code, les compteurs et les écritures sont simulés.
const CODE = "048213";
const PHONE = "+212612345678";
const TOKEN = "jeton-de-test";
const PHONE_NUMBER_ID = "106540352242922";
const CONSOLE_METHODS = ["debug", "error", "info", "log", "warn"] as const;

const mocks = vi.hoisted(() => ({
  issuePhoneLoginCode: vi.fn(),
  consumeRateLimit: vi.fn(),
  recordWhatsAppAuthCodeSent: vi.fn(),
  recordAuthCodeMessage: vi.fn(),
}));
vi.mock("../../auth/auth", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  issuePhoneLoginCode: mocks.issuePhoneLoginCode,
}));
vi.mock("../rate-limit", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  consumeRateLimit: mocks.consumeRateLimit,
}));
vi.mock("@rdv/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  recordWhatsAppAuthCodeSent: mocks.recordWhatsAppAuthCodeSent,
  recordAuthCodeMessage: mocks.recordAuthCodeMessage,
}));

const fetchMock = vi.fn<typeof fetch>();
const consoleSpies = new Map<string, ReturnType<typeof vi.spyOn>>();

/** Le client est gardé par le processus : chaque test repart sans client. */
function forgetClient(): void {
  delete (globalThis as { rdvAuthCodeWhatsApp?: unknown }).rdvAuthCodeWhatsApp;
}

/** Pose les réglages du test ; `undefined` retire la variable, même posée sur le poste. */
function setSettings(settings: {
  mode?: string;
  token?: string;
  phoneNumberId?: string;
  outboxDirectory?: string;
}): void {
  vi.stubEnv("WHATSAPP_MODE", settings.mode);
  vi.stubEnv("WHATSAPP_TOKEN", settings.token);
  vi.stubEnv("WHATSAPP_PHONE_NUMBER_ID", settings.phoneNumberId);
  vi.stubEnv("FAKE_WHATSAPP_OUTBOX_DIR", settings.outboxDirectory);
}

function creationError(): Error {
  try {
    getAuthCodeWhatsAppClient();
  } catch (error) {
    return error as Error;
  }
  throw new Error("Une erreur était attendue.");
}

beforeEach(() => {
  forgetClient();
  setSettings({});
  vi.stubGlobal("fetch", fetchMock);
  for (const method of CONSOLE_METHODS) {
    consoleSpies.set(
      method,
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );
  }
  mocks.issuePhoneLoginCode.mockResolvedValue(CODE);
  mocks.consumeRateLimit.mockResolvedValue({ isAllowed: true, count: 1 });
  mocks.recordAuthCodeMessage.mockResolvedValue("0b8f1c2e-1111-4222-8333-944455556666");
});

afterEach(() => {
  forgetClient();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

describe("getAuthCodeWhatsAppClient (ticket 027-y)", () => {
  const message = {
    to: PHONE,
    templateName: "code_connexion",
    language: "fr",
    bodyVariables: [CODE],
    urlButton: { index: 0, value: CODE },
  } as const;

  it.each([undefined, "", "fake"])(
    "CA1 : mode %j → le faux, dossier de dépôt gardé, aucun réseau",
    async (mode) => {
      const outboxDirectory = mkdtempSync(path.join(tmpdir(), "rdv-codes-"));
      try {
        setSettings({ mode, token: TOKEN, phoneNumberId: PHONE_NUMBER_ID, outboxDirectory });
        const client = getAuthCodeWhatsAppClient();
        expect(client).toBeInstanceOf(FakeWhatsAppClient);
        const { messageId } = await client.sendTemplate(message);
        expect(messageId).toMatch(/^wamid\.FAKE-[0-9a-f-]{36}-1$/);
        const line = readFileSync(path.join(outboxDirectory, whatsAppOutboxFileName(PHONE)), "utf8");
        expect(JSON.parse(line)).toEqual({ ...message, messageId });
        expect(fetchMock).not.toHaveBeenCalled();
      } finally {
        rmSync(outboxDirectory, { recursive: true, force: true });
      }
    },
  );

  it("CA2 : mode real avec les deux clés → le vrai client, avec ces clés ; un seul client par processus", async () => {
    setSettings({ mode: "real", token: TOKEN, phoneNumberId: PHONE_NUMBER_ID });
    fetchMock.mockResolvedValue(Response.json({ messages: [{ id: "wamid.ABC" }] }));
    const client = getAuthCodeWhatsAppClient();
    expect(client).toBeInstanceOf(CloudApiWhatsAppClient);
    expect(await client.sendTemplate(message)).toEqual({ messageId: "wamid.ABC" });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toContain(`/${PHONE_NUMBER_ID}/messages`);
    expect(init?.headers).toMatchObject({ Authorization: `Bearer ${TOKEN}` });
    expect(getAuthCodeWhatsAppClient()).toBe(client);
  });

  it.each([
    ["WHATSAPP_TOKEN", { phoneNumberId: PHONE_NUMBER_ID }],
    ["WHATSAPP_TOKEN", { token: "", phoneNumberId: PHONE_NUMBER_ID }],
    ["WHATSAPP_PHONE_NUMBER_ID", { token: TOKEN }],
  ])("CA3 : mode real sans %s → erreur qui le nomme, sans aucune valeur", (missing, keys) => {
    setSettings({ mode: "real", ...keys });
    const { message: text } = creationError();
    expect(text).toBe(`WHATSAPP_MODE=real : réglage manquant ou vide : ${missing}.`);
    expect(text).not.toContain(TOKEN);
    expect(text).not.toContain(PHONE_NUMBER_ID);
  });

  it("CA3 : l'erreur n'est pas gardée ; le client est créé dès que les réglages sont bons", () => {
    setSettings({ mode: "real" });
    creationError();
    setSettings({ mode: "real", token: TOKEN, phoneNumberId: PHONE_NUMBER_ID });
    expect(getAuthCodeWhatsAppClient()).toBeInstanceOf(CloudApiWhatsAppClient);
  });

  it.each(["REAL", "vrai"])(
    "CA3 : mode inconnu « %s » → erreur claire, jamais le faux en silence",
    (mode) => {
      setSettings({ mode, token: TOKEN, phoneNumberId: PHONE_NUMBER_ID });
      const { message: text } = creationError();
      expect(text).toBe("WHATSAPP_MODE inconnu (valeurs possibles : fake, real).");
      expect(text).not.toContain(TOKEN);
    },
  );
});

describe("envoi d'un code en mode real (ticket 027-y)", () => {
  function requestCode() {
    setSettings({ mode: "real", token: TOKEN, phoneNumberId: PHONE_NUMBER_ID });
    return runWhatsAppCodeStep(
      initialWhatsAppCodeState(""),
      { intent: "send", phone: "0612345678", code: "", clientIp: "203.0.113.7" },
      createWhatsAppCodeServices({
        auth: {} as Auth,
        db: {} as never,
        whatsApp: getAuthCodeWhatsAppClient(),
        locale: "fr",
        requestHeaders: new Headers(),
        rateLimitHashKey: "cle-de-test",
        dailyCap: 100,
      }),
      { parsePhone: () => ({ ok: true, e164: PHONE }), formatPhone: () => "+212 6 12 34 56 78" },
    );
  }

  /** Tout ce qui a été écrit au journal, erreurs et leurs causes comprises. */
  function journal(): string {
    return [...consoleSpies.values()]
      .flatMap((spy) => spy.mock.calls)
      .flat()
      .map((value) =>
        value instanceof Error ? `${value.stack} ${String(value.cause)}` : JSON.stringify(value),
      )
      .join("\n");
  }

  function expectNoSecretInJournal(): void {
    const text = journal();
    for (const secret of [CODE, PHONE, PHONE.slice(1), "612345678", TOKEN])
      expect(text).not.toContain(secret);
  }

  /** Une seule ligne au journal, avec exactement ces détails : tout champ ajouté fait échouer le test. */
  function expectOnlySendFailureInJournal(details: { kind: string; metaCode: number | undefined }): void {
    const lines = [...consoleSpies.values()].flatMap((spy) => spy.mock.calls);
    expect(lines).toStrictEqual([["Code WhatsApp non envoyé.", details]]);
  }

  it("CA4 : le code part dans le corps puis dans le bouton n° 0 ; rien de secret au journal", async () => {
    fetchMock.mockResolvedValue(Response.json({ messages: [{ id: "wamid.ABC" }] }));
    // Comptage en panne après l'envoi : le seul cas où un envoi réussi écrit au journal.
    mocks.recordWhatsAppAuthCodeSent.mockRejectedValue(new Error(`numéro ${PHONE}`));
    const outcome = await requestCode();
    expect(outcome).toMatchObject({ kind: "state", state: { step: "code" } });
    const body = JSON.parse(fetchMock.mock.calls[0]![1]?.body as string);
    expect(body.template).toEqual({
      name: "code_connexion",
      language: { code: "fr" },
      components: [
        { type: "body", parameters: [{ type: "text", text: CODE }] },
        { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: CODE }] },
      ],
    });
    expect(journal()).toContain("non compté");
    expectNoSecretInJournal();
  });

  it.each([
    [131026, "NOT_ON_WHATSAPP", "noWhatsApp"],
    [131048, "RATE_LIMITED", "codesPaused"],
    [190, "REJECTED", "sendFailed"],
  ])(
    "CA5 : erreur %i de Meta → journal %s et ce code seulement, message existant « %s »",
    async (code, kind, error) => {
      fetchMock.mockResolvedValue(
        Response.json(
          { error: { code, message: `Échec vers ${PHONE}, code ${CODE}, jeton ${TOKEN}` } },
          { status: 400 },
        ),
      );
      expect(await requestCode()).toMatchObject({ kind: "state", state: { error } });
      expectOnlySendFailureInJournal({ kind, metaCode: code });
      expectNoSecretInJournal();
    },
  );

  it("CA5 : réseau coupé → « envoi impossible », rien de secret au journal", async () => {
    fetchMock.mockRejectedValue(new TypeError(`fetch failed ${TOKEN} ${PHONE}`));
    expect(await requestCode()).toMatchObject({ kind: "state", state: { error: "sendFailed" } });
    expectOnlySendFailureInJournal({ kind: "UNAVAILABLE", metaCode: undefined });
    expectNoSecretInJournal();
  });

  it.each([
    ["adresse IP", 1, "tooManyRequests"],
    ["plafond WA_AUTH_DAILY_CAP", 5, "codesPaused"],
  ])(
    "sécurité : refus par la limite « %s » → aucun code créé, aucun appel à Meta",
    async (_name, rank, error) => {
      // Ordre des compteurs pour un numéro marocain : deux par adresse IP, deux par numéro, puis le plafond général.
      for (let call = 1; call < rank; call += 1) {
        mocks.consumeRateLimit.mockResolvedValueOnce({ isAllowed: true, count: 1 });
      }
      mocks.consumeRateLimit.mockResolvedValueOnce({ isAllowed: false, count: 101 });
      expect(await requestCode()).toMatchObject({ kind: "state", state: { error } });
      expect(mocks.consumeRateLimit).toHaveBeenCalledTimes(rank);
      expect(mocks.issuePhoneLoginCode).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );
});
