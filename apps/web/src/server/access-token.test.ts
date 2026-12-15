import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hashAccessToken } from "./access-token";

describe("hash d'un jeton de lien personnel (ticket 032-b)", () => {
  it("SHA-256 en base64url : toujours le même pour le même jeton, jamais le jeton lui-même", () => {
    const token = "AbCdEfGhIjKlMnOpQrStUv";
    const hash = hashAccessToken(token);
    expect(hash).toBe(createHash("sha256").update(token).digest("base64url"));
    expect(hash).toBe(hashAccessToken(token));
    expect(hash).not.toContain(token);
  });

  it("texte qui ne peut pas être un jeton : null (la base n'est pas interrogée)", () => {
    for (const text of [
      "",
      "court",
      "x".repeat(129),
      "avec espace et accents é",
      "../../etc",
      "a%2Fb".repeat(5),
    ]) {
      expect(hashAccessToken(text), text).toBeNull();
    }
  });
});
