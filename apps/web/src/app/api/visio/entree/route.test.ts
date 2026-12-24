import type { ProAccount, Professional } from "@rdv/db";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "../../../../auth/server";
import type { VideoEntryOutcome } from "../../../../server/video/video-entry";
import { POST } from "./route";

// BUG-040 : la route d'entrée en visio, sans base ni réseau. La garde du professionnel est la vraie ; seuls la
// session, le compte et le parcours d'entrée (testé à part, `video-entry.int.test.ts`) sont remplacés.
const { getDbMock, getSessionUserMock, getProAccountMock, enterVideoRoomMock } = vi.hoisted(() => ({
  getDbMock: vi.fn(() => ({})),
  getSessionUserMock: vi.fn(async (): Promise<unknown> => null),
  getProAccountMock: vi.fn(async (): Promise<unknown> => null),
  enterVideoRoomMock: vi.fn(async (): Promise<unknown> => null),
}));
vi.mock("@rdv/db", async (importOriginal) => ({ ...(await importOriginal<object>()), getDb: getDbMock }));
vi.mock("next-intl/server", () => ({ getLocale: async () => "fr" }));
vi.mock("../../../../auth/server", () => ({
  getSessionUser: getSessionUserMock,
  requireSessionUser: vi.fn(),
}));
vi.mock("../../../../server/request-professional", () => ({ getProAccount: getProAccountMock }));
vi.mock("../../../../server/video/video-entry", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  enterVideoRoom: enterVideoRoomMock,
}));

const MAX_BYTES = 1024;
const PRO_BODY = JSON.stringify({ appointmentId: "0b8f1c2e-1111-4222-8333-944455556666" });
const LINK_INVALID: VideoEntryOutcome = { kind: "refused", reason: "LINK_INVALID" };
const USER = { id: "0b8f1c2e-1111-4222-8333-944455550000" } as SessionUser;
const READY_ACCOUNT: ProAccount = {
  userName: "",
  hasProvenEmail: true,
  hasProvenPhone: false,
  provenPhoneE164: null,
  professional: { id: "pro-1", declaredPhoneE164: "+212600000000" } as Professional,
};

beforeEach(() => {
  vi.stubEnv("VIDEO_VISIBLE", "true");
  vi.stubEnv("PRO_WHATSAPP_LOGIN_VISIBLE", "false");
  vi.stubEnv("LIVEKIT_MODE", "fake");
  getSessionUserMock.mockResolvedValue(null);
  getProAccountMock.mockResolvedValue(null);
  enterVideoRoomMock.mockResolvedValue(LINK_INVALID);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

function post(body: BodyInit, headers: Record<string, string> = {}) {
  return POST(
    new NextRequest("http://localhost/api/visio/entree", {
      method: "POST",
      body,
      headers: new Headers({ "content-type": "application/json", ...headers }),
      duplex: "half",
    } as ConstructorParameters<typeof NextRequest>[1]),
  );
}

/** Flux de 100 morceaux au plus (sans borne, un échec reste une assertion), avec le compte des morceaux tirés. */
function countedStream(chunkBytes: number) {
  const counter = { pulled: 0 };
  const stream = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        if (counter.pulled === 100) return controller.close();
        counter.pulled += 1;
        controller.enqueue(new Uint8Array(chunkBytes).fill(32));
      },
    },
    { highWaterMark: 0 },
  );
  return { stream, counter };
}

/** Corps JSON valable du client, d'exactement `size` octets grâce à des espaces à la fin. */
const clientBodyOfSize = (size: number) => JSON.stringify({ token: "jeton-de-test" }).padEnd(size, " ");

async function expectTooLarge(response: Response) {
  expect(response.status).toBe(413);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(await response.json()).toEqual({ ok: false, reason: "BODY_TOO_LARGE" });
  expect(getSessionUserMock).not.toHaveBeenCalled();
  expect(enterVideoRoomMock).not.toHaveBeenCalled();
  expect(getDbMock).not.toHaveBeenCalled();
}

describe("POST /api/visio/entree : taille du corps (BUG-040)", () => {
  it("longueur annoncée au-delà de la borne : 413, sans lire le corps", async () => {
    const { stream, counter } = countedStream(256);
    await expectTooLarge(await post(stream, { "content-length": String(1024 * 1024) }));
    expect(counter.pulled).toBe(0);
  });

  it("longueur non annoncée : 413, lecture arrêtée au premier morceau qui dépasse", async () => {
    const { stream, counter } = countedStream(256);
    await expectTooLarge(await post(stream));
    expect(counter.pulled).toBe(5);
  });

  it("longueur annoncée plus petite que l'envoi réel : 413, lecture arrêtée au même endroit", async () => {
    const { stream, counter } = countedStream(256);
    await expectTooLarge(await post(stream, { "content-length": "60" }));
    expect(counter.pulled).toBe(5);
  });

  it("un octet de plus que la borne : 413 ; exactement la borne : lu normalement", async () => {
    await expectTooLarge(await post(clientBodyOfSize(MAX_BYTES + 1)));
    const response = await post(clientBodyOfSize(MAX_BYTES));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ ok: false, reason: "LINK_INVALID" });
    expect(enterVideoRoomMock).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "client", token: "jeton-de-test" }),
      expect.anything(),
    );
  });
});

describe("POST /api/visio/entree : accès du professionnel (BUG-040)", () => {
  it("sans session : 401, le parcours d'entrée n'est pas lancé", async () => {
    const response = await post(PRO_BODY);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ ok: false, reason: "UNAUTHENTICATED" });
    expect(enterVideoRoomMock).not.toHaveBeenCalled();
  });

  it("mise en route pas finie : 403, le parcours d'entrée n'est pas lancé", async () => {
    getSessionUserMock.mockResolvedValue(USER);
    getProAccountMock.mockResolvedValue({ ...READY_ACCOUNT, professional: null });
    const response = await post(PRO_BODY);
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ ok: false, reason: "PRO_NOT_READY" });
    expect(enterVideoRoomMock).not.toHaveBeenCalled();
  });

  it("professionnel prêt : l'identifiant vient de la session", async () => {
    getSessionUserMock.mockResolvedValue(USER);
    getProAccountMock.mockResolvedValue(READY_ACCOUNT);
    await post(PRO_BODY);
    expect(enterVideoRoomMock).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "professional", professionalId: "pro-1" }),
      expect.anything(),
    );
  });
});
