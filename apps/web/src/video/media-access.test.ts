import { describe, expect, it } from "vitest";
import {
  accessAfterFailure,
  classifyMediaError,
  entryOptionOf,
  shouldTryMicAlone,
  toMicPermission,
} from "./media-access";

// Ticket 022-c, CA1 (une seule demande) et CA4 (caméra refusée → audio seul) ; maquette C5, planches 1a à 1f.
describe("nature d'un échec de la caméra ou du micro", () => {
  it.each(["NotAllowedError", "SecurityError", "PermissionDeniedError"])("%s : refus", (name) => {
    expect(classifyMediaError(new DOMException("x", name))).toBe("DENIED");
    expect(classifyMediaError({ name })).toBe("DENIED");
  });

  it.each(["NotReadableError", "NotFoundError", "OverconstrainedError", "AbortError", "TypeError"])(
    "%s : l'appareil ne répond pas",
    (name) => {
      expect(classifyMediaError({ name })).toBe("UNAVAILABLE");
    },
  );

  it("une erreur sans nom (ou pas une erreur) : l'appareil ne répond pas", () => {
    expect(classifyMediaError(new Error("x"))).toBe("UNAVAILABLE");
    expect(classifyMediaError(undefined)).toBe("UNAVAILABLE");
    expect(classifyMediaError("NotAllowedError")).toBe("UNAVAILABLE");
  });
});

describe("état du micro donné par le navigateur", () => {
  it("lit les trois états connus, sinon « inconnu »", () => {
    expect(toMicPermission("granted")).toBe("GRANTED");
    expect(toMicPermission("denied")).toBe("DENIED");
    expect(toMicPermission("prompt")).toBe("PROMPT");
    expect(toMicPermission(undefined)).toBe("UNKNOWN");
    expect(toMicPermission("autre")).toBe("UNKNOWN");
  });
});

describe("une seule demande d'autorisation (CA1)", () => {
  it("refus de la demande commune, micro pas encore accordé : on ne redemande rien (pas de seconde fenêtre)", () => {
    expect(shouldTryMicAlone("DENIED", "PROMPT")).toBe(false);
    expect(shouldTryMicAlone("DENIED", "DENIED")).toBe(false);
  });

  it("refus, micro déjà accordé (caméra seule bloquée) : le micro seul est ouvert sans nouvelle fenêtre", () => {
    expect(shouldTryMicAlone("DENIED", "GRANTED")).toBe(true);
  });

  it("refus, navigateur qui ne dit rien de l'état du micro : on essaie le micro seul", () => {
    expect(shouldTryMicAlone("DENIED", "UNKNOWN")).toBe(true);
  });

  it("appareil qui ne répond pas : on essaie le micro seul, sauf s'il est refusé", () => {
    expect(shouldTryMicAlone("UNAVAILABLE", "GRANTED")).toBe(true);
    expect(shouldTryMicAlone("UNAVAILABLE", "PROMPT")).toBe(true);
    expect(shouldTryMicAlone("UNAVAILABLE", "UNKNOWN")).toBe(true);
    expect(shouldTryMicAlone("UNAVAILABLE", "DENIED")).toBe(false);
  });
});

describe("état de l'écran d'entrée et action principale", () => {
  it("caméra refusée, micro accordé → « Entrer sans caméra » (CA4)", () => {
    const access = accessAfterFailure("DENIED", true);
    expect(access).toEqual({ kind: "CAMERA_DENIED" });
    expect(entryOptionOf(access)).toBe("AUDIO_ONLY");
  });

  it("micro et caméra refusés → « Réessayer »", () => {
    const access = accessAfterFailure("DENIED", false);
    expect(access).toEqual({ kind: "ALL_DENIED" });
    expect(entryOptionOf(access)).toBe("RETRY");
  });

  it("appareil occupé : « Réessayer », ou « Entrer sans caméra » si le micro seul répond", () => {
    expect(entryOptionOf(accessAfterFailure("UNAVAILABLE", false))).toBe("RETRY");
    expect(accessAfterFailure("UNAVAILABLE", true)).toEqual({ kind: "UNAVAILABLE", hasMic: true });
    expect(entryOptionOf(accessAfterFailure("UNAVAILABLE", true))).toBe("AUDIO_ONLY");
  });

  it("en attente de la réponse : on ne peut pas encore entrer ; accordé : « Entrer dans la visio »", () => {
    expect(entryOptionOf({ kind: "WAITING" })).toBe("WAIT");
    expect(entryOptionOf({ kind: "READY" })).toBe("ENTER");
  });
});
