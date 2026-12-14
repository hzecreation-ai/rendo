import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy, buildSecurityHeaders } from "./security-headers";

function headersAsMap(isDev: boolean): Map<string, string> {
  return new Map(buildSecurityHeaders({ isDev }).map(({ key, value }) => [key, value]));
}

describe("en-têtes de sécurité", () => {
  it("pose la CSP, X-Content-Type-Options et Referrer-Policy", () => {
    const headers = headersAsMap(false);
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Content-Security-Policy")).toBe(buildContentSecurityPolicy({ isDev: false }));
  });

  it("interdit l'affichage du site dans un cadre (frame-ancestors 'none')", () => {
    expect(buildContentSecurityPolicy({ isDev: false })).toContain("frame-ancestors 'none'");
  });

  it("limite les sources au site lui-même et bloque les objets embarqués", () => {
    const csp = buildContentSecurityPolicy({ isDev: false });
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
  });

  it("n'autorise 'unsafe-eval' qu'en développement", () => {
    expect(buildContentSecurityPolicy({ isDev: false })).not.toContain("'unsafe-eval'");
    expect(buildContentSecurityPolicy({ isDev: true })).toContain("'unsafe-eval'");
  });
});
