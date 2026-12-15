import { describe, expect, it } from "vitest";
import {
  SESSION_EXPIRES_IN_S,
  SESSION_UPDATE_AGE_S,
  resolveBaseURL,
  shouldUseSecureCookies,
  withNormalizedEmail,
} from "./auth";

describe("réglages de la connexion (ticket 008, CA1)", () => {
  it("session de 60 jours, prolongée au plus une fois par jour", () => {
    expect(SESSION_EXPIRES_IN_S).toBe(60 * 24 * 3600);
    expect(SESSION_UPDATE_AGE_S).toBe(24 * 3600);
  });

  it.each([
    ["https://rendo.ma", true],
    ["https://rendo-recette.onrender.com", true],
    ["http://rendo.ma", true],
    ["http://localhost:3160", false],
    ["http://127.0.0.1:3000", false],
  ])("cookies « Secure » pour %s : %s", (baseURL, expected) => {
    expect(shouldUseSecureCookies(baseURL)).toBe(expected);
  });

  it("adresse du site : BETTER_AUTH_URL, sinon celle de Render, sinon le poste local", () => {
    expect(resolveBaseURL({ BETTER_AUTH_URL: "https://rendo.ma", RENDER_EXTERNAL_URL: "https://x" })).toBe(
      "https://rendo.ma",
    );
    expect(resolveBaseURL({ RENDER_EXTERNAL_URL: "https://rendo-recette.onrender.com" })).toBe(
      "https://rendo-recette.onrender.com",
    );
    expect(resolveBaseURL({})).toBe("http://localhost:3000");
  });
});

describe("adresse e-mail toujours en minuscules, sans espaces autour (ticket 009, CA6 quater)", () => {
  it("le crochet de Better Auth remet l'adresse en forme, sans toucher au reste", () => {
    expect(withNormalizedEmail({ email: "  Nadia.Tazi@Example.COM ", name: "Nadia" })).toEqual({
      email: "nadia.tazi@example.com",
      name: "Nadia",
    });
    expect(withNormalizedEmail({ name: "Nadia" })).toEqual({ name: "Nadia" });
  });
});
