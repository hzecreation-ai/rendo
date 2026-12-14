import { generateKeyPairSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  buildAssetLinks,
  readAndroidFingerprints,
  readVapidKeys,
  TRIAL_ANDROID_PACKAGE,
} from "./trial-config";

const FINGERPRINT = Array.from({ length: 32 }, (_, i) => i.toString(16).padStart(2, "0").toUpperCase()).join(
  ":",
);

describe("essai 006 : réglages", () => {
  it("n'active rien sans clés VAPID", () => {
    expect(readVapidKeys({})).toBeNull();
    expect(readVapidKeys({ VAPID_PUBLIC_KEY: "x" })).toBeNull();
    expect(readVapidKeys({ VAPID_PUBLIC_KEY: "abc", VAPID_PRIVATE_KEY: "def" })).toBeNull();
  });

  it("lit des clés VAPID bien formées (espaces autour tolérés, collage depuis un fichier)", () => {
    const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
    const raw = publicKey.export({ format: "der", type: "spki" }).subarray(-65).toString("base64url");
    const d = String(privateKey.export({ format: "jwk" }).d);
    expect(readVapidKeys({ VAPID_PUBLIC_KEY: ` ${raw}\n`, VAPID_PRIVATE_KEY: d })).toEqual({
      publicKey: raw,
      privateKey: d,
    });
  });

  it("lit les empreintes Android valides et ignore le reste", () => {
    expect(readAndroidFingerprints({})).toEqual([]);
    expect(
      readAndroidFingerprints({ ESSAI_ANDROID_SHA256: `${FINGERPRINT.toLowerCase()} , n'importe quoi` }),
    ).toEqual([FINGERPRINT]);
  });

  it("produit le fichier assetlinks.json attendu par Android", () => {
    expect(buildAssetLinks([FINGERPRINT])).toEqual([
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: TRIAL_ANDROID_PACKAGE,
          sha256_cert_fingerprints: [FINGERPRINT],
        },
      },
    ]);
  });
});
