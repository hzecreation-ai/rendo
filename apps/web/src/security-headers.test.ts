import { describe, expect, it } from "vitest";
import {
  buildContentSecurityPolicy,
  buildSecurityHeaders,
  STRICT_TRANSPORT_SECURITY,
  VIDEO_CONNECT_SOURCES,
} from "./security-headers";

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

  it("impose le HTTPS pendant deux ans (HSTS), sauf en développement", () => {
    expect(STRICT_TRANSPORT_SECURITY).toBe("max-age=63072000");
    expect(headersAsMap(false).get("Strict-Transport-Security")).toBe(STRICT_TRANSPORT_SECURITY);
    expect(headersAsMap(true).has("Strict-Transport-Security")).toBe(false);
  });

  it("n'autorise 'unsafe-eval' qu'en développement", () => {
    expect(buildContentSecurityPolicy({ isDev: false })).not.toContain("'unsafe-eval'");
    expect(buildContentSecurityPolicy({ isDev: true })).toContain("'unsafe-eval'");
  });

  it("visio (ticket 022-c) : la page ne joint que LiveKit Cloud et le serveur LiveKit local, rien d'autre", () => {
    const connect = /connect-src ([^;]+)/.exec(buildContentSecurityPolicy({ isDev: false }))![1]!.split(" ");
    expect(connect).toEqual(["'self'", ...VIDEO_CONNECT_SOURCES]);
    for (const source of VIDEO_CONNECT_SOURCES) {
      expect(source).toMatch(
        /^(wss|https):\/\/\*\.livekit\.cloud$|^(ws|http):\/\/(localhost|127\.0\.0\.1):\*$/,
      );
    }
  });
});
