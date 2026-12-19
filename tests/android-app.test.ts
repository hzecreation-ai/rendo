import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Garde-fous sur l'appli Android (ticket 025) : projet Bubblewrap (`apps/android`) et workflow `release.yml`.
// Lecture du texte des fichiers, sans outil de plus. Le dépôt est public : ni clé, ni mot de passe, ni adresse fixe.
const repositoryRoot = path.resolve(import.meta.dirname, "..");
const androidDir = path.join(repositoryRoot, "apps", "android");
const read = (relativePath: string) => readFileSync(path.join(repositoryRoot, relativePath), "utf8");

const twaManifest = JSON.parse(read("apps/android/twa-manifest.json")) as Record<string, unknown>;
const buildScript = read("apps/android/fabriquer.sh");
const dockerfile = read("apps/android/Dockerfile");
const release = read(".github/workflows/release.yml");

/** Crème de l'identité du produit (maquette site-installable.md, partie 2.3). */
const CREAM = "#F6F1E9";

describe("projet de l'appli Android (apps/android/twa-manifest.json)", () => {
  it("identifiant ma.rendo.app, nom « Rendo », s'ouvre sur l'agenda sans barre d'adresse (CA1)", () => {
    expect(twaManifest.packageId).toBe("ma.rendo.app");
    expect(twaManifest.name).toBe("Rendo");
    expect(twaManifest.launcherName).toBe("Rendo");
    expect(twaManifest.startUrl).toBe("/pro");
    expect(twaManifest.display).toBe("standalone");
  });

  it("couleurs : le crème du produit partout, y compris en mode sombre (une seule identité)", () => {
    for (const key of [
      "themeColor",
      "themeColorDark",
      "navigationColor",
      "navigationColorDark",
      "navigationDividerColor",
      "navigationDividerColorDark",
      "backgroundColor",
    ]) {
      expect(twaManifest[key], key).toBe(CREAM);
    }
  });

  it("notifications déléguées à l'appli (essai 006) ; aucun envoi de statistiques ni fonction ajoutée", () => {
    expect(twaManifest.enableNotifications).toBe(true);
    expect(twaManifest.shortcuts).toEqual([]);
    expect(twaManifest.features).toEqual({});
  });

  it("raccourci « paramètres du site » gardé : sans lui, Bubblewrap 1.28.1 fabrique une appli qui plante au démarrage", () => {
    // Constaté le 2026-12-19 sur Android 16 : « Component class … does not exist » (LauncherActivity).
    expect(twaManifest.enableSiteSettingsShortcut).toBe(true);
  });

  it("icônes du site (ticket 023), servies le temps de la fabrication", () => {
    const iconFiles = ["iconUrl", "maskableIconUrl", "monochromeIconUrl"].map((key) => {
      const url = String(twaManifest[key]);
      expect(url, key).toMatch(/^http:\/\/127\.0\.0\.1:8099\/[a-z0-9-]+\.png$/);
      return path.basename(url);
    });
    expect(iconFiles).toEqual(["rendo-512.png", "rendo-maskable-512.png", "rendo-monochrome-512.png"]);
    for (const file of iconFiles) {
      expect(existsSync(path.join(repositoryRoot, "apps", "web", "public", "icons", file)), file).toBe(true);
    }
  });

  it("ni adresse du site ni secret dans le dépôt : l'adresse est remplacée à la fabrication, la clé est montée à part", () => {
    expect(twaManifest.host).toBe("ADRESSE-DU-SITE");
    expect(twaManifest.signingKey).toEqual({ path: "/cle/rendo.keystore", alias: "rendo" });
    const text = read("apps/android/twa-manifest.json");
    expect(text).not.toMatch(/password|storepass|keypass/i);
  });

  it("aucune clé de signature ni appli fabriquée dans apps/android", () => {
    const files = readdirSync(androidDir, { recursive: true, encoding: "utf8" });
    expect(files.filter((file) => /\.(keystore|jks|p12|pem|key|apk|aab)$/i.test(file))).toEqual([]);
  });
});

describe("fabrication (apps/android/fabriquer.sh, Dockerfile)", () => {
  it("remplace l'écran de démarrage de Bubblewrap par le nôtre, pour chaque densité, à chaque fabrication", () => {
    const update = buildScript.indexOf("bubblewrap update");
    const replace = buildScript.indexOf('cp "$SRC/splash/drawable-$density/splash.png" "$target"');
    const build = buildScript.indexOf("bubblewrap build");
    expect(update).toBeGreaterThan(-1);
    expect(replace).toBeGreaterThan(update);
    expect(build).toBeGreaterThan(replace);
    expect(buildScript).toContain("for density in mdpi hdpi xhdpi xxhdpi xxxhdpi; do");
    for (const density of ["mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"]) {
      expect(existsSync(path.join(androidDir, "splash", `drawable-${density}`, "splash.png")), density).toBe(
        true,
      );
    }
  });

  it("ne met jamais le mot de passe de la clé sur une ligne de commande ni dans le journal", () => {
    expect(buildScript).not.toMatch(/-storepass "\$/);
    expect(buildScript).toMatch(/-storepass:env BUBBLEWRAP_KEYSTORE_PASSWORD/);
    expect(buildScript).not.toMatch(/echo[^\n]*PASSWORD/);
  });

  it("atelier figé : JDK 17 par empreinte, build-tools 36.1.0, Android 36, Bubblewrap 1.28.1 (versions de CLAUDE.md)", () => {
    expect(dockerfile).toMatch(/^FROM eclipse-temurin:17\.[\w.-]+@sha256:[0-9a-f]{64}$/m);
    expect(dockerfile).toContain("ARG BUILD_TOOLS_VERSION=36.1.0");
    expect(dockerfile).toContain("ARG PLATFORM_VERSION=android-36");
    expect(dockerfile).toContain("ARG BUBBLEWRAP_VERSION=1.28.1");
    expect(dockerfile).toContain("ARG NODE_VERSION=24.24.0");
  });
});

describe("workflow release.yml (CA3)", () => {
  it("lancé à la main seulement", () => {
    const triggers = release.slice(release.indexOf("\non:"), release.indexOf("\npermissions:"));
    expect(triggers).toMatch(/^\s+workflow_dispatch:/m);
    expect(triggers).not.toMatch(/^\s+(push|pull_request|pull_request_target|schedule|release):/m);
  });

  it("actions figées par SHA de commit", () => {
    const uses = [...release.matchAll(/uses:\s*(\S+)/g)].map((match) => match[1]!);
    expect(uses.length).toBeGreaterThan(0);
    for (const action of uses) expect(action, action).toMatch(/^[\w.-]+\/[\w.-]+@[0-9a-f]{40}$/);
  });

  it("lit la clé et son mot de passe dans les secrets du dépôt, l'adresse du site dans une variable", () => {
    expect(release).toContain("${{ secrets.ANDROID_KEYSTORE_BASE64 }}");
    expect(release).toContain("${{ secrets.ANDROID_KEYSTORE_PASSWORD }}");
    expect(release).toContain("${{ vars.ANDROID_SITE_HOST }}");
    const secrets = new Set([...release.matchAll(/secrets\.([A-Z0-9_]+)/g)].map((match) => match[1]));
    expect([...secrets].sort()).toEqual(["ANDROID_KEYSTORE_BASE64", "ANDROID_KEYSTORE_PASSWORD"]);
  });

  it("efface la clé du runner même en cas d'échec ; artefact gardé 3 jours au plus ; aucun envoi au Play Store", () => {
    expect(release).toMatch(/- name: Effacer la clé de signature du runner\r?\n\s+if: always\(\)/);
    const retention = Number(/retention-days:\s*(\d+)/.exec(release)?.[1]);
    expect(retention).toBeGreaterThan(0);
    expect(retention).toBeLessThanOrEqual(3);
    expect(release).not.toMatch(/upload-google-play|r0adkll|play-publisher|androidpublisher/i);
  });

  it("droits du jeton en lecture seule", () => {
    expect(release).toMatch(/^permissions:\r?\n\s+contents: read\r?$/m);
  });
});
