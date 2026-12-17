import { describe, expect, it } from "vitest";
import {
  MAX_VIDEO_ENTRY_BODY_LENGTH,
  httpRefusal,
  isJsonContentType,
  readVideoEntryBody,
  toVideoEntryHttpResponse,
} from "./video-entry-http";
import { videoTokenTtlSec } from "./video-entry";

describe("corps de POST /api/visio/entree (ticket 022-b)", () => {
  it("client : un jeton ; professionnel : un identifiant de rendez-vous", () => {
    expect(readVideoEntryBody('{"token":"abc"}')).toEqual({ kind: "client", token: "abc" });
    expect(readVideoEntryBody('{"appointmentId":"id-1"}')).toEqual({
      kind: "professional",
      appointmentId: "id-1",
    });
  });

  it("refuse l'illisible, le vide, les deux à la fois, les mauvais types et le démesuré", () => {
    for (const raw of [
      "",
      "pas du json",
      "null",
      "[]",
      "{}",
      '{"token":""}',
      '{"token":12}',
      '{"token":"a","appointmentId":"b"}',
      JSON.stringify({ token: "a".repeat(MAX_VIDEO_ENTRY_BODY_LENGTH) }),
    ]) {
      expect(readVideoEntryBody(raw)).toBeNull();
    }
  });

  it("n'accepte que du JSON annoncé comme tel (un formulaire d'un autre site ne passe pas)", () => {
    expect(isJsonContentType("application/json")).toBe(true);
    expect(isJsonContentType("application/json; charset=utf-8")).toBe(true);
    expect(isJsonContentType("application/x-www-form-urlencoded")).toBe(false);
    expect(isJsonContentType("text/plain")).toBe(false);
    expect(isJsonContentType(null)).toBe(false);
  });
});

describe("réponse de POST /api/visio/entree (ticket 022-b)", () => {
  it("entrée accordée : 200 avec le jeton, le rôle et l'adresse du serveur", () => {
    expect(
      toVideoEntryHttpResponse({
        kind: "granted",
        role: "client",
        token: "jeton",
        serverUrl: "wss://visio.invalid",
        expiresAt: new Date("2027-01-01T10:10:00Z"),
      }),
    ).toEqual({
      status: 200,
      body: {
        ok: true,
        role: "client",
        token: "jeton",
        serverUrl: "wss://visio.invalid",
        expiresAt: "2027-01-01T10:10:00.000Z",
      },
    });
  });

  it("refus : un code de raison et un statut HTTP, sans texte affichable", () => {
    expect(toVideoEntryHttpResponse({ kind: "refused", reason: "LINK_INVALID" })).toEqual({
      status: 404,
      body: { ok: false, reason: "LINK_INVALID" },
    });
    expect(toVideoEntryHttpResponse({ kind: "refused", reason: "ROOM_FULL" }).status).toBe(409);
    expect(toVideoEntryHttpResponse({ kind: "refused", reason: "ENDED" }).status).toBe(409);
    expect(toVideoEntryHttpResponse({ kind: "refused", reason: "VIDEO_UNAVAILABLE" }).status).toBe(503);
    expect(httpRefusal("UNAUTHENTICATED")).toEqual({
      status: 401,
      body: { ok: false, reason: "UNAUTHENTICATED" },
    });
    expect(httpRefusal("PRO_NOT_READY").status).toBe(403);
    expect(httpRefusal("BAD_REQUEST").status).toBe(400);
  });

  it("trop tôt : l'heure d'ouverture est rendue", () => {
    expect(
      toVideoEntryHttpResponse({
        kind: "refused",
        reason: "TOO_EARLY",
        opensAt: "2027-01-01T14:45:00.000Z",
        opensOnDate: "2027-01-01",
        opensAtTime: "14:45",
      }),
    ).toEqual({
      status: 409,
      body: {
        ok: false,
        reason: "TOO_EARLY",
        opensAt: "2027-01-01T14:45:00.000Z",
        opensOnDate: "2027-01-01",
        opensAtTime: "14:45",
      },
    });
  });

  it("trop de demandes : 429 avec l'attente en secondes (arrondie au-dessus)", () => {
    expect(toVideoEntryHttpResponse({ kind: "refused", reason: "RATE_LIMITED", retryAfterMs: 1500 })).toEqual(
      {
        status: 429,
        body: { ok: false, reason: "RATE_LIMITED", retryAfterSec: 2 },
        retryAfterSec: 2,
      },
    );
  });
});

describe("durée du jeton d'accès (ticket 022-b, CA3)", () => {
  const now = new Date("2027-01-01T10:00:00Z");

  it("10 minutes, jamais au-delà de la fermeture de l'accès, au moins 1 seconde", () => {
    expect(videoTokenTtlSec(now, new Date("2027-01-01T12:00:00Z"))).toBe(600);
    expect(videoTokenTtlSec(now, new Date("2027-01-01T10:02:00Z"))).toBe(120);
    expect(videoTokenTtlSec(now, new Date("2027-01-01T10:00:00.200Z"))).toBe(1);
    expect(videoTokenTtlSec(now, now)).toBe(1);
  });
});
