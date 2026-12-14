import { createPublicKey, generateKeyPairSync, verify } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  areVapidKeysWellFormed,
  buildVapidJwt,
  fromBase64Url,
  isAllowedPushEndpoint,
  isTrialDelaySec,
  toBase64Url,
  type VapidKeys,
} from "./web-push-trial";

/** Clés VAPID tirées au hasard pour le test (jamais écrites nulle part). */
function makeVapidKeys(): VapidKeys {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const jwk = privateKey.export({ format: "jwk" });
  const raw = publicKey.export({ format: "der", type: "spki" }).subarray(-65);
  return { publicKey: toBase64Url(raw), privateKey: String(jwk.d) };
}

const FCM_ENDPOINT = "https://fcm.googleapis.com/fcm/send/abc:def";

describe("essai 006 : adresses de notification acceptées", () => {
  it.each([
    FCM_ENDPOINT,
    "https://updates.push.services.mozilla.com/wpush/v2/xyz",
    "https://web.push.apple.com/QGx",
    "https://wns2-par02p.notify.windows.com/w/?token=1",
  ])("accepte %s", (endpoint) => {
    expect(isAllowedPushEndpoint(endpoint)).toBe(true);
  });

  it.each([
    "http://fcm.googleapis.com/fcm/send/abc",
    "https://fcm.googleapis.com:8443/fcm/send/abc",
    "https://user:pass@fcm.googleapis.com/fcm/send/abc",
    "https://fcm.googleapis.com.example.com/x",
    "https://localhost/x",
    "https://169.254.169.254/latest",
    "pas une adresse",
  ])("refuse %s", (endpoint) => {
    expect(isAllowedPushEndpoint(endpoint)).toBe(false);
  });
});

describe("essai 006 : délais", () => {
  it("n'accepte que 0, 30 et 120 secondes", () => {
    expect([0, 30, 120].every(isTrialDelaySec)).toBe(true);
    expect([5, -1, "30", null, 120.5].some(isTrialDelaySec)).toBe(false);
  });
});

describe("essai 006 : jeton VAPID", () => {
  it("reconnaît des clés bien formées et refuse les autres", () => {
    const keys = makeVapidKeys();
    expect(areVapidKeysWellFormed(keys)).toBe(true);
    expect(areVapidKeysWellFormed({ ...keys, privateKey: "abc" })).toBe(false);
    expect(areVapidKeysWellFormed({ publicKey: keys.privateKey, privateKey: keys.privateKey })).toBe(false);
  });

  it("signe un JWT ES256 vérifiable avec la clé publique, pour l'origine du service", () => {
    const keys = makeVapidKeys();
    const nowSec = 1_800_000_000;
    const jwt = buildVapidJwt(keys, FCM_ENDPOINT, "https://example.org", nowSec);
    const [header, payload, signature] = jwt.split(".");
    expect(JSON.parse(fromBase64Url(header!).toString())).toEqual({ typ: "JWT", alg: "ES256" });
    expect(JSON.parse(fromBase64Url(payload!).toString())).toEqual({
      aud: "https://fcm.googleapis.com",
      exp: nowSec + 12 * 60 * 60,
      sub: "https://example.org",
    });
    const publicKey = createPublicKey({
      format: "jwk",
      key: {
        kty: "EC",
        crv: "P-256",
        x: toBase64Url(fromBase64Url(keys.publicKey).subarray(1, 33)),
        y: toBase64Url(fromBase64Url(keys.publicKey).subarray(33, 65)),
      },
    });
    const isValid = verify(
      "sha256",
      Buffer.from(`${header}.${payload}`),
      { key: publicKey, dsaEncoding: "ieee-p1363" },
      fromBase64Url(signature!),
    );
    expect(isValid).toBe(true);
    expect(fromBase64Url(signature!)).toHaveLength(64);
  });
});
