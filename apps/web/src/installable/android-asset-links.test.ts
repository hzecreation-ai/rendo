import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  ANDROID_PACKAGE_ID,
  buildAssetLinks,
  buildAssetLinksResponse,
  readAndroidFingerprints,
} from "./android-asset-links";

// Ticket 025, CA2 : lien vérifié entre le site et l'appli Android (ADR 009).
const KEY_A =
  "AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89";
const KEY_B =
  "00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF";
const TWA_MANIFEST = path.join(import.meta.dirname, "..", "..", "..", "android", "twa-manifest.json");

describe("empreintes de l'appli Android (ANDROID_CERT_SHA256)", () => {
  it("lit une empreinte, en majuscules, sans espaces autour", () => {
    expect(readAndroidFingerprints({ ANDROID_CERT_SHA256: `  ${KEY_A.toLowerCase()} ` })).toEqual({
      fingerprints: [KEY_A],
      invalidCount: 0,
    });
  });

  it("lit plusieurs empreintes séparées par des virgules (clé du porteur puis du Play Store), sans doublon", () => {
    expect(readAndroidFingerprints({ ANDROID_CERT_SHA256: `${KEY_A}, ${KEY_B},${KEY_A},` })).toEqual({
      fingerprints: [KEY_A, KEY_B],
      invalidCount: 0,
    });
  });

  it("écarte les empreintes mal écrites (trop courte, SHA-1, sans « : », lettre hors hexadécimal)", () => {
    const wrong = [
      KEY_A.slice(0, -3),
      "AB:CD:EF:01:23:45:67:89:AB:CD:EF:01:23:45:67:89:AB:CD:EF:01",
      KEY_A.replaceAll(":", ""),
      KEY_A.replace("AB", "GZ"),
    ];
    expect(readAndroidFingerprints({ ANDROID_CERT_SHA256: [...wrong, KEY_B].join(",") })).toEqual({
      fingerprints: [KEY_B],
      invalidCount: 4,
    });
  });

  it("absent ou vide : aucune empreinte", () => {
    expect(readAndroidFingerprints({})).toEqual({ fingerprints: [], invalidCount: 0 });
    expect(readAndroidFingerprints({ ANDROID_CERT_SHA256: " , " })).toEqual({
      fingerprints: [],
      invalidCount: 0,
    });
  });
});

describe("/.well-known/assetlinks.json", () => {
  it("déclare l'appli ma.rendo.app et la délégation de toutes les adresses", () => {
    expect(buildAssetLinks([KEY_A])).toEqual([
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: { namespace: "android_app", package_name: "ma.rendo.app", sha256_cert_fingerprints: [KEY_A] },
      },
    ]);
  });

  it("répond le fichier en JSON, sans avertissement, quand le réglage est correct", async () => {
    const warn = vi.fn();
    const response = buildAssetLinksResponse({ ANDROID_CERT_SHA256: `${KEY_A},${KEY_B}` }, warn);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toMatch(/^application\/json/);
    expect(await response.json()).toEqual(buildAssetLinks([KEY_A, KEY_B]));
    expect(warn).not.toHaveBeenCalled();
  });

  it("réglage absent ou invalide : 404 et un avertissement au journal, sans la valeur du réglage", () => {
    for (const environment of [{}, { ANDROID_CERT_SHA256: "pas-une-empreinte" }]) {
      const warn = vi.fn();
      expect(buildAssetLinksResponse(environment, warn).status).toBe(404);
      expect(warn).toHaveBeenCalled();
      expect(warn.mock.calls.flat().join(" ")).not.toContain("pas-une-empreinte");
    }
  });

  it("une empreinte mal écrite à côté d'une bonne : le fichier avec la bonne, et un avertissement", async () => {
    const warn = vi.fn();
    const response = buildAssetLinksResponse({ ANDROID_CERT_SHA256: `${KEY_A},XX` }, warn);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(buildAssetLinks([KEY_A]));
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("l'identifiant est celui du projet de l'appli (apps/android/twa-manifest.json)", () => {
    const twaManifest = JSON.parse(readFileSync(TWA_MANIFEST, "utf8")) as { packageId: string };
    expect(twaManifest.packageId).toBe(ANDROID_PACKAGE_ID);
  });
});
