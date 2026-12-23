import { describe, expect, it } from "vitest";
import {
  buildContentSecurityPolicy,
  buildSecurityHeaders,
  STRICT_TRANSPORT_SECURITY,
  LIVEKIT_CLOUD_CONNECT_SOURCES,
  LOCAL_VIDEO_CONNECT_SOURCES,
  videoConnectSources,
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

  it("ticket 013 : formulaires vers notre site, et la redirection vers la page de connexion de Google", () => {
    expect(buildContentSecurityPolicy({ isDev: false })).toContain(
      "form-action 'self' https://accounts.google.com;",
    );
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

  describe("visio (ticket 022-c) : serveurs que la page peut joindre", () => {
    function connectSources(options: Parameters<typeof buildContentSecurityPolicy>[0]): string[] {
      return /connect-src ([^;]+)/.exec(buildContentSecurityPolicy(options))![1]!.split(" ");
    }

    it("production avec LIVEKIT_URL : ce seul hôte, en WebSocket chiffré et en HTTPS, rien de local", () => {
      expect(connectSources({ isDev: false, videoServerUrl: "wss://rendo-abc123.livekit.cloud" })).toEqual([
        "'self'",
        "wss://rendo-abc123.livekit.cloud",
        "https://rendo-abc123.livekit.cloud",
      ]);
    });

    it("production sans LIVEKIT_URL ou avec une adresse illisible : LiveKit Cloud seulement", () => {
      for (const videoServerUrl of [
        undefined,
        "",
        "pas une adresse",
        "https://exemple.ma",
        "ws://exemple.ma",
      ]) {
        expect(connectSources({ isDev: false, videoServerUrl })).toEqual([
          "'self'",
          ...LIVEKIT_CLOUD_CONNECT_SOURCES,
        ]);
      }
    });

    it("production : jamais d'adresse locale, même si LIVEKIT_URL en donne une", () => {
      const sources = connectSources({ isDev: false, videoServerUrl: "ws://localhost:7880" });
      expect(sources.some((source) => /localhost|127\.0\.0\.1/.test(source))).toBe(false);
    });

    it("développement et build des tests : en plus, le serveur LiveKit local (tout port)", () => {
      expect(videoConnectSources({ isDev: true })).toEqual([
        ...LIVEKIT_CLOUD_CONNECT_SOURCES,
        ...LOCAL_VIDEO_CONNECT_SOURCES,
      ]);
      expect(
        videoConnectSources({
          isDev: false,
          allowsLocalVideoServer: true,
          videoServerUrl: "ws://127.0.0.1:7880",
        }),
      ).toEqual(["ws://127.0.0.1:7880", "http://127.0.0.1:7880", ...LOCAL_VIDEO_CONNECT_SOURCES]);
    });
  });
});
