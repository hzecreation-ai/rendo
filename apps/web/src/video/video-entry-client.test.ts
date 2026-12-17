import { describe, expect, it, vi } from "vitest";
import {
  VIDEO_ENTRY_PATH,
  entryRefusalScreen,
  readVideoEntryResponse,
  requestVideoEntry,
} from "./video-entry-client";

// Ticket 022-c : demande du jeton d'accès à la salle depuis l'écran C5 (route du ticket 022-b).
describe("lecture de la réponse de la route d'entrée", () => {
  it("accord : jeton et adresse du serveur de visio", () => {
    expect(
      readVideoEntryResponse(200, {
        ok: true,
        role: "client",
        token: "jwt",
        serverUrl: "ws://127.0.0.1:7880",
        expiresAt: "2027-01-01T00:00:00.000Z",
      }),
    ).toEqual({ kind: "GRANTED", token: "jwt", serverUrl: "ws://127.0.0.1:7880" });
  });

  it("un accord incomplet est un refus", () => {
    expect(readVideoEntryResponse(200, { ok: true, token: "", serverUrl: "ws://x" }).kind).toBe("REFUSED");
    expect(readVideoEntryResponse(200, { ok: true, token: "jwt" }).kind).toBe("REFUSED");
    expect(readVideoEntryResponse(500, { ok: true, token: "jwt", serverUrl: "ws://x" }).kind).toBe("REFUSED");
  });

  it("lien plus valable : la page sera rechargée (« lien plus valable » de C4)", () => {
    expect(readVideoEntryResponse(404, { ok: false, reason: "LINK_INVALID" })).toEqual({
      kind: "LINK_INVALID",
    });
  });

  it.each(["TOO_EARLY", "ENDED", "CANCELLED", "ROOM_FULL", "VIDEO_UNAVAILABLE", "RATE_LIMITED", "NOT_FOUND"])(
    "refus %s : gardé tel quel",
    (reason) => {
      expect(readVideoEntryResponse(409, { ok: false, reason })).toEqual({ kind: "REFUSED", reason });
    },
  );

  it("corps illisible : refus nommé par le statut HTTP", () => {
    expect(readVideoEntryResponse(502, null)).toEqual({ kind: "REFUSED", reason: "HTTP_502" });
  });
});

describe("demande d'entrée", () => {
  it("envoie le corps en JSON à la route d'entrée", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(JSON.stringify({ ok: true, token: "jwt", serverUrl: "ws://x" }), { status: 200 }),
    );
    const result = await requestVideoEntry({ token: "abc" }, fetchImpl as unknown as typeof fetch);
    expect(result).toEqual({ kind: "GRANTED", token: "jwt", serverUrl: "ws://x" });
    expect(fetchImpl).toHaveBeenCalledWith(
      VIDEO_ENTRY_PATH,
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: "abc" }),
      }),
    );
  });

  it("réseau coupé : refus NETWORK, sans exception", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    expect(await requestVideoEntry({ appointmentId: "id" }, fetchImpl as unknown as typeof fetch)).toEqual({
      kind: "REFUSED",
      reason: "NETWORK",
    });
  });

  it("réponse qui n'est pas du JSON : refus nommé par le statut", async () => {
    const fetchImpl = vi.fn(async () => new Response("<html>", { status: 502 }));
    expect(await requestVideoEntry({ token: "abc" }, fetchImpl as unknown as typeof fetch)).toEqual({
      kind: "REFUSED",
      reason: "HTTP_502",
    });
  });
});

// Ticket 022-e, CA3 : chaque refus avec ce qu'il faut faire.
describe("écran après un refus d'entrer", () => {
  it.each([
    "LINK_INVALID",
    "NOT_FOUND",
    "NOT_VIDEO",
    "CANCELLED",
    "TOO_EARLY",
    "ENDED",
    "UNAUTHENTICATED",
    "PRO_NOT_READY",
  ])("%s : la page est rechargée (le serveur montre la bonne page)", (reason) => {
    expect(entryRefusalScreen(reason)).toBe("RELOAD");
  });

  it("salle pleine : page « déjà deux personnes »", () => {
    expect(entryRefusalScreen("ROOM_FULL")).toBe("ROOM_FULL");
  });

  it.each(["VIDEO_UNAVAILABLE", "RATE_LIMITED", "NETWORK", "HTTP_502", "BAD_REQUEST", "INCONNU"])(
    "%s : « Le service de visio ne répond pas », on peut réessayer",
    (reason) => {
      expect(entryRefusalScreen(reason)).toBe("SERVER_UNAVAILABLE");
    },
  );
});
