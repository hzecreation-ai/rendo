import { describe, expect, it } from "vitest";
import { rateLimitHashKey, rateLimitKey } from "./rate-limit";

const rule = { name: "pro-login-send-email", limit: 3, windowMs: 900_000 };

describe("clé des compteurs de limitation de débit", () => {
  it("ne contient jamais le sujet en clair", () => {
    const key = rateLimitKey("cle", rule, "nadia.tazi@example.com");
    expect(key.startsWith("pro-login-send-email:")).toBe(true);
    expect(key).not.toContain("nadia");
  });

  it("dépend de la clé du serveur et du sujet", () => {
    expect(rateLimitKey("cle", rule, "a@example.com")).toBe(rateLimitKey("cle", rule, "a@example.com"));
    expect(rateLimitKey("cle", rule, "a@example.com")).not.toBe(rateLimitKey("autre", rule, "a@example.com"));
    expect(rateLimitKey("cle", rule, "a@example.com")).not.toBe(rateLimitKey("cle", rule, "b@example.com"));
  });

  it("prend la clé de la connexion, une clé fixe en local, et refuse d'en inventer une en production", () => {
    expect(rateLimitHashKey({ BETTER_AUTH_SECRET: "x" })).toBe("x");
    expect(rateLimitHashKey({ NODE_ENV: "development" })).toBe("rdv-local-rate-limit-key");
    expect(() => rateLimitHashKey({ NODE_ENV: "production" })).toThrow(/BETTER_AUTH_SECRET/);
  });
});
