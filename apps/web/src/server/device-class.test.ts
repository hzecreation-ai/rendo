import { describe, expect, it } from "vitest";
import { isMobileDevice } from "./device-class";

// Ticket 016-a, CA7 ; ADR 008, point 1 : vrais agents utilisateurs, avec et sans l'indice `Sec-CH-UA-Mobile`.
const USER_AGENTS = {
  iPhone:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1",
  iPhoneHomeScreen:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
  pixel:
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36",
  firefoxAndroid: "Mozilla/5.0 (Android 15; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0",
  androidTablet:
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  iPad: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15",
  windows:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  macSafari:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15",
};

function headers(values: Record<string, string>) {
  return new Headers(values);
}

describe("isMobileDevice", () => {
  it.each([
    ["Safari d'iPhone (sans l'indice)", USER_AGENTS.iPhone],
    ["site ajouté à l'écran d'accueil d'un iPhone", USER_AGENTS.iPhoneHomeScreen],
    ["Chrome d'Android et l'appli Android", USER_AGENTS.pixel],
    ["Firefox d'Android", USER_AGENTS.firefoxAndroid],
  ])("téléphone : %s", (_label, userAgent) => {
    expect(isMobileDevice(headers({ "user-agent": userAgent }))).toBe(true);
  });

  it.each([
    ["iPad (se présente comme un Mac)", USER_AGENTS.iPad],
    ["tablette Android", USER_AGENTS.androidTablet],
    ["ordinateur Windows", USER_AGENTS.windows],
    ["Mac", USER_AGENTS.macSafari],
  ])("pas un téléphone : %s", (_label, userAgent) => {
    expect(isMobileDevice(headers({ "user-agent": userAgent }))).toBe(false);
  });

  it("l'indice ?1 suffit, ?0 ne change rien à l'agent utilisateur", () => {
    expect(isMobileDevice(headers({ "sec-ch-ua-mobile": "?1", "user-agent": USER_AGENTS.windows }))).toBe(
      true,
    );
    expect(isMobileDevice(headers({ "sec-ch-ua-mobile": "?0", "user-agent": USER_AGENTS.windows }))).toBe(
      false,
    );
    expect(isMobileDevice(headers({ "sec-ch-ua-mobile": "?0", "user-agent": USER_AGENTS.pixel }))).toBe(true);
  });

  it("sans en-têtes : ordinateur", () => {
    expect(isMobileDevice(headers({}))).toBe(false);
  });
});
