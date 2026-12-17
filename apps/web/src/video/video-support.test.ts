import { describe, expect, it } from "vitest";
import { isKnownInAppBrowser, isVideoSupported } from "./video-support";

// Ticket 022-e, CA2 : navigateur qui ne permet pas la visio, détecté avant toute demande d'accès.
const CHROME_ANDROID =
  "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const SAFARI_IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const INSTAGRAM_ANDROID = `${CHROME_ANDROID} Instagram 357.0.0.25.101 Android (34/14; 420dpi; 1080x2400; Google; Pixel 7)`;
const INSTAGRAM_IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 357.0.0 (iPhone14,5; iOS 18_1; fr_FR)";
const FACEBOOK_IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/490.0.0.38.109;FBBV/1;FBDV/iPhone14,5;FBMD/iPhone;FBSN/iOS]";
const FACEBOOK_ANDROID = `${CHROME_ANDROID} [FB_IAB/FB4A;FBAV/490.0.0.38.109;]`;
const WHATSAPP_CUSTOM_TAB = CHROME_ANDROID;

const fullFeatures = { hasPeerConnection: true, hasGetUserMedia: true };

describe("navigateurs intégrés connus", () => {
  it.each([
    ["Instagram (Android)", INSTAGRAM_ANDROID],
    ["Instagram (iPhone)", INSTAGRAM_IPHONE],
    ["Facebook (iPhone)", FACEBOOK_IPHONE],
    ["Facebook (Android)", FACEBOOK_ANDROID],
  ])("%s : ne permet pas la visio", (_, userAgent) => {
    expect(isKnownInAppBrowser(userAgent)).toBe(true);
    expect(isVideoSupported({ userAgent, ...fullFeatures })).toBe(false);
  });

  it.each([
    ["Chrome (Android)", CHROME_ANDROID],
    ["Safari (iPhone)", SAFARI_IPHONE],
    ["lien ouvert depuis WhatsApp (Chrome)", WHATSAPP_CUSTOM_TAB],
  ])("%s : permet la visio", (_, userAgent) => {
    expect(isKnownInAppBrowser(userAgent)).toBe(false);
    expect(isVideoSupported({ userAgent, ...fullFeatures })).toBe(true);
  });

  it("nom absent : rien n'est conclu du nom", () => {
    expect(isKnownInAppBrowser(null)).toBe(false);
    expect(isKnownInAppBrowser("")).toBe(false);
  });
});

describe("fonctions disponibles (navigateur inconnu)", () => {
  it("sans connexion directe (WebRTC) : pas de visio", () => {
    expect(
      isVideoSupported({ userAgent: CHROME_ANDROID, hasPeerConnection: false, hasGetUserMedia: true }),
    ).toBe(false);
  });

  it("sans accès à la caméra et au micro : pas de visio", () => {
    expect(
      isVideoSupported({ userAgent: CHROME_ANDROID, hasPeerConnection: true, hasGetUserMedia: false }),
    ).toBe(false);
  });
});
