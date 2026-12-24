import { describe, expect, it, vi } from "vitest";
import {
  FORBIDDEN_SETTINGS,
  REAL_MODE_SETTINGS,
  REQUIRED_AT_START_SETTINGS,
  REQUIRED_SETTINGS,
  VISIBLE_SETTINGS,
  assertProductionConfig,
  findConfigWarnings,
  findProductionConfigProblems,
} from "./production-config";

type Env = Record<string, string | undefined>;

// Ticket 028-a : valeurs factices et repérables (« VALEUR- »), jamais une vraie valeur dans le dépôt.
/** Secret factice d'exactement 32 caractères, le minimum admis (BUG-041). */
const SECRET = "VALEUR-auth".padEnd(32, "-");
const PRODUCTION: Env = {
  SEARCH_INDEXING: "1",
  SITE_URL: "https://rendo.ma",
  BETTER_AUTH_URL: "https://rendo.ma",
  BETTER_AUTH_SECRET: SECRET,
  DATABASE_URL: "VALEUR-base",
  EMAIL_MODE: "real",
  WHATSAPP_MODE: "real",
  LIVEKIT_MODE: "real",
  RESEND_API_KEY: "VALEUR-resend",
  EMAIL_FROM: "Rendo <VALEUR-expediteur@rendo.ma>",
  WHATSAPP_TOKEN: "VALEUR-jeton",
  WHATSAPP_PHONE_NUMBER_ID: "VALEUR-numero",
  WHATSAPP_APP_SECRET: "VALEUR-appli",
  WHATSAPP_VERIFY_TOKEN: "VALEUR-verification",
  LIVEKIT_URL: "wss://VALEUR-visio.example.invalid",
  LIVEKIT_API_KEY: "VALEUR-visio-cle",
  LIVEKIT_API_SECRET: "VALEUR-visio-secret",
  GOOGLE_CLIENT_ID: "VALEUR-google",
  GOOGLE_CLIENT_SECRET: "VALEUR-google-secret",
  VAPID_PUBLIC_KEY: "VALEUR-vapid-publique",
  VAPID_PRIVATE_KEY: "VALEUR-vapid-privee",
  ANDROID_CERT_SHA256: "VALEUR-empreinte",
  REMINDERS_VISIBLE: "true",
  VIDEO_VISIBLE: "true",
  CLIENT_ACCOUNT_VISIBLE: "true",
  PRO_WHATSAPP_LOGIN_VISIBLE: "true",
};

/** Réglages de la recette au 2026-12-24 (docs/deploiement.md) : visio réelle, lien d'essai du 044, reste en faux. */
const STAGING: Env = {
  RENDER: "true",
  RENDER_GIT_BRANCH: "develop",
  BETTER_AUTH_SECRET: SECRET,
  DATABASE_URL: "VALEUR-base",
  DEMO_DATA: "allowed",
  LIVEKIT_MODE: "real",
  LIVEKIT_URL: "wss://VALEUR-visio.example.invalid",
  LIVEKIT_API_KEY: "VALEUR-visio-cle",
  LIVEKIT_API_SECRET: "VALEUR-visio-secret",
  VIDEO_VISIBLE: "true",
  STAGING_MANAGE_LINK_VISIBLE: "true",
};

const refusedSettings = (changes: Env, phase?: "build" | "start") =>
  findProductionConfigProblems({ ...PRODUCTION, ...changes }, phase).map(({ setting }) => setting);

describe("garde de production du site (ticket 028-a)", () => {
  it("production complète : aucun problème, aucun avertissement", () => {
    expect(findProductionConfigProblems(PRODUCTION)).toEqual([]);
    expect(findConfigWarnings(PRODUCTION)).toEqual([]);
    expect(() => assertProductionConfig(PRODUCTION)).not.toThrow();
  });

  it.each([
    ["absente", undefined],
    ["vide", ""],
    ["pas en HTTPS", "http://rendo.ma"],
    ["hors du domaine", "https://exemple.invalid"],
    ["domaine qui contient celui du produit", "https://rendo.ma.exemple.invalid"],
    ["avec un chemin", "https://rendo.ma/pro"],
    ["avec des espaces autour", " https://rendo.ma "],
    ["illisible", "rendo.ma"],
  ])("SITE_URL %s : refus", (_label, url) => {
    expect(refusedSettings({ SITE_URL: url })).toContain("SITE_URL");
  });

  it("SITE_URL en www, même avec BETTER_AUTH_URL identique : refus (une seule adresse, ticket 028)", () => {
    const www = "https://www.rendo.ma";
    expect(refusedSettings({ SITE_URL: www, BETTER_AUTH_URL: www })).toEqual(["SITE_URL"]);
    expect(refusedSettings({ SITE_URL: www })).toEqual(["SITE_URL", "BETTER_AUTH_URL"]);
  });

  it("SITE_URL et BETTER_AUTH_URL : barre finale acceptée", () => {
    expect(refusedSettings({ SITE_URL: "https://rendo.ma/" })).toEqual([]);
    expect(refusedSettings({ BETTER_AUTH_URL: "https://rendo.ma/" })).toEqual([]);
  });

  it.each([
    ["absente", undefined],
    ["sur un autre hôte", "https://www.rendo.ma"],
    ["pas en HTTPS", "http://rendo.ma"],
    ["avec un espace devant", " https://rendo.ma"],
  ])("BETTER_AUTH_URL %s : refus", (_label, url) => {
    expect(refusedSettings({ BETTER_AUTH_URL: url })).toEqual(["BETTER_AUTH_URL"]);
  });

  it.each([...REQUIRED_SETTINGS, ...REQUIRED_AT_START_SETTINGS])(
    "%s absent, vide ou blanc : refus",
    (name) => {
      for (const value of [undefined, "", "   "]) expect(refusedSettings({ [name]: value })).toEqual([name]);
    },
  );

  it("BETTER_AUTH_SECRET et DATABASE_URL : exigés au démarrage, pas à la construction (CA3)", () => {
    const changes = { BETTER_AUTH_SECRET: undefined, DATABASE_URL: undefined };
    expect(refusedSettings(changes, "start")).toEqual(["BETTER_AUTH_SECRET", "DATABASE_URL"]);
    expect(refusedSettings(changes, "build")).toEqual([]);
    expect(refusedSettings({ RESEND_API_KEY: undefined }, "build")).toEqual(["RESEND_API_KEY"]);
  });

  it("BETTER_AUTH_SECRET trop court : refus au démarrage, sans la valeur (BUG-041)", () => {
    expect(refusedSettings({ BETTER_AUTH_SECRET: SECRET })).toEqual([]);
    expect(refusedSettings({ BETTER_AUTH_SECRET: SECRET.slice(1) })).toEqual(["BETTER_AUTH_SECRET"]);
    expect(refusedSettings({ BETTER_AUTH_SECRET: ` ${SECRET.slice(1)} ` })).toEqual(["BETTER_AUTH_SECRET"]);
    expect(refusedSettings({ BETTER_AUTH_SECRET: SECRET.slice(1) }, "build")).toEqual([]);
    expect(() => assertProductionConfig({ ...PRODUCTION, BETTER_AUTH_SECRET: SECRET.slice(1) })).toThrow(
      /BETTER_AUTH_SECRET : (?!.*VALEUR-)/,
    );
  });

  it.each([
    "ws://VALEUR-visio.example.invalid",
    "https://VALEUR-visio.example.invalid",
    "VALEUR-visio.example.invalid",
    " wss://VALEUR-visio.example.invalid",
    "wss://",
  ])("LIVEKIT_URL qui n'est pas une adresse wss:// (%s) : refus (BUG-041)", (url) => {
    expect(refusedSettings({ LIVEKIT_URL: url })).toEqual(["LIVEKIT_URL"]);
    expect(refusedSettings({ LIVEKIT_URL: url }, "build")).toEqual(["LIVEKIT_URL"]);
  });

  it.each([...REAL_MODE_SETTINGS])("%s différent de real : refus", (name) => {
    for (const value of [undefined, "", "fake", "REAL"]) {
      expect(refusedSettings({ [name]: value })).toEqual([name]);
    }
    expect(refusedSettings({ [name]: " real " })).toEqual([]);
  });

  it.each([
    "contact@exemple.invalid",
    "Rendo <contact@exemple.invalid>",
    "contact@faux-rendo.ma",
    "Rendo",
    "rendo.ma",
    "contact@rendo.ma <contact@exemple.invalid>",
    "Rendo <contact@rendo.ma",
  ])("EMAIL_FROM hors du domaine ou mal écrit (%s) : refus", (sender) => {
    expect(refusedSettings({ EMAIL_FROM: sender })).toEqual(["EMAIL_FROM"]);
  });

  it.each(["contact@rendo.ma", " Rendo <contact@rendo.ma> ", "Rendo <contact@envoi.rendo.ma>"])(
    "EMAIL_FROM sur le domaine du produit (%s) : accepté",
    (sender) => {
      expect(refusedSettings({ EMAIL_FROM: sender })).toEqual([]);
    },
  );

  it.each([
    ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
    ["VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY"],
  ])("%s et %s : une seule des deux est refusée, aucune des deux est admise", (first, second) => {
    expect(refusedSettings({ [first]: undefined })).toEqual([first]);
    expect(refusedSettings({ [second]: "  " })).toEqual([second]);
    expect(refusedSettings({ [first]: undefined, [second]: undefined })).toEqual([]);
  });

  it.each([...VISIBLE_SETTINGS])("%s différent de true : refus", (name) => {
    for (const value of [undefined, "", "false", "1", " true "]) {
      expect(refusedSettings({ [name]: value })).toEqual([name]);
    }
  });

  it.each([...FORBIDDEN_SETTINGS])("%s présent : refus, quelle que soit la valeur", (name) => {
    expect(refusedSettings({ [name]: "VALEUR-interdite" })).toEqual([name]);
    expect(refusedSettings({ [name]: "false" })).toEqual([name]);
    expect(refusedSettings({ [name]: "" })).toEqual([]);
  });

  it("PUSH_MODE=fake : refus ; real ou absent : accepté", () => {
    expect(refusedSettings({ PUSH_MODE: "fake" })).toEqual(["PUSH_MODE"]);
    expect(refusedSettings({ PUSH_MODE: " fake " })).toEqual(["PUSH_MODE"]);
    expect(refusedSettings({ PUSH_MODE: "real" })).toEqual([]);
  });

  // Listes écrites en clair : retirer un nom des constantes du module fait échouer ce test.
  it("sans aucun réglage : tout ce qui manque est listé d'un coup", () => {
    const names = findProductionConfigProblems({ SEARCH_INDEXING: "1" }).map(({ setting }) => setting);
    expect(names.sort()).toEqual(
      [
        "SITE_URL",
        "BETTER_AUTH_URL",
        "BETTER_AUTH_SECRET",
        "DATABASE_URL",
        "EMAIL_MODE",
        "WHATSAPP_MODE",
        "LIVEKIT_MODE",
        "RESEND_API_KEY",
        "EMAIL_FROM",
        "WHATSAPP_TOKEN",
        "WHATSAPP_PHONE_NUMBER_ID",
        "WHATSAPP_APP_SECRET",
        "WHATSAPP_VERIFY_TOKEN",
        "LIVEKIT_URL",
        "LIVEKIT_API_KEY",
        "LIVEKIT_API_SECRET",
        "REMINDERS_VISIBLE",
        "VIDEO_VISIBLE",
        "CLIENT_ACCOUNT_VISIBLE",
        "PRO_WHATSAPP_LOGIN_VISIBLE",
      ].sort(),
    );
    expect([...FORBIDDEN_SETTINGS].sort()).toEqual([
      "CSP_ALLOWS_LOCAL_VIDEO_SERVER",
      "DEMO_DATA",
      "ENABLE_SAMPLE_PAGES",
      "FAKE_EMAIL_OUTBOX_DIR",
      "FAKE_PUSH_OUTBOX_DIR",
      "FAKE_WHATSAPP_OUTBOX_DIR",
      "STAGING_MANAGE_LINK_VISIBLE",
    ]);
  });

  it("l'erreur nomme tous les réglages refusés, jamais une valeur (CA2)", () => {
    const badValues = Object.fromEntries(
      [...Object.keys(PRODUCTION), ...FORBIDDEN_SETTINGS].map((name) => [
        name,
        `VALEUR-${name.toLowerCase()}`,
      ]),
    );
    const warn = vi.fn();
    let message = "";
    try {
      assertProductionConfig(
        { ...badValues, SEARCH_INDEXING: "1", PUSH_MODE: "fake", GOOGLE_CLIENT_ID: "" },
        "start",
        warn,
      );
    } catch (error) {
      message = (error as Error).message;
    }
    for (const name of ["SITE_URL", "BETTER_AUTH_URL", "EMAIL_MODE", "EMAIL_FROM", "GOOGLE_CLIENT_ID"]) {
      expect(message).toContain(`- ${name} : `);
    }
    for (const name of [...VISIBLE_SETTINGS, ...FORBIDDEN_SETTINGS, "PUSH_MODE"]) {
      expect(message).toContain(`- ${name} : `);
    }
    expect(message).not.toContain("VALEUR-");
    expect(JSON.stringify(warn.mock.calls)).not.toContain("VALEUR-");
  });
});

describe("second contrôle : production reconnue sans le marqueur (BUG-042)", () => {
  /** Réglages refusés, à la construction et au démarrage (les mêmes dans les deux cas). */
  function refusedWithoutMarker(environment: Env): string[] {
    const names = findProductionConfigProblems(environment, "start").map(({ setting }) => setting);
    expect(findProductionConfigProblems(environment, "build").map(({ setting }) => setting)).toEqual(names);
    return names;
  }

  it.each([
    "https://rendo.ma",
    "https://rendo.ma/",
    "https://www.rendo.ma",
    "http://rendo.ma",
    "https://RENDO.ma:443/pro",
    " https://rendo.ma ",
    "rendo.ma",
    "https://rendo.ma.",
  ])("SITE_URL ou BETTER_AUTH_URL sur le domaine du produit (%s) : refus", (url) => {
    expect(refusedWithoutMarker({ SITE_URL: url })).toEqual(["SEARCH_INDEXING"]);
    expect(refusedWithoutMarker({ BETTER_AUTH_URL: url })).toEqual(["SEARCH_INDEXING"]);
  });

  it("Render sert la branche main : refus, même sans aucune adresse réglée", () => {
    expect(refusedWithoutMarker({ RENDER: "true", RENDER_GIT_BRANCH: "main" })).toEqual(["SEARCH_INDEXING"]);
  });

  it("marqueur écrit autrement que « 1 » : refus, comme absent", () => {
    for (const marker of [undefined, "", "0", "true", " 1 "]) {
      expect(refusedWithoutMarker({ ...PRODUCTION, SEARCH_INDEXING: marker })).toEqual(["SEARCH_INDEXING"]);
    }
  });

  it("l'erreur ne nomme que le marqueur, sans aucune valeur", () => {
    const environment = {
      ...PRODUCTION,
      SEARCH_INDEXING: undefined,
      RENDER: "true",
      RENDER_GIT_BRANCH: "main",
    };
    let message = "";
    try {
      assertProductionConfig(environment, "start", () => {});
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message.match(/^- .*$/gm)).toHaveLength(1);
    expect(message).toContain("- SEARCH_INDEXING : ");
    expect(message).not.toMatch(/VALEUR-|rendo\.ma/);
  });

  it("avec le marqueur, sur Render et la branche main : production complète acceptée", () => {
    expect(refusedSettings({ RENDER: "true", RENDER_GIT_BRANCH: "main" })).toEqual([]);
  });

  it.each<[string, Env]>([
    ["recette (Render, branche develop, sans adresse réglée)", STAGING],
    [
      "recette, avec l'adresse donnée par Render",
      { ...STAGING, RENDER_EXTERNAL_URL: "https://exemple.onrender.com" },
    ],
    ["poste local, sans réglage", {}],
    [
      "poste local, adresses locales",
      { SITE_URL: "http://localhost:3000", BETTER_AUTH_URL: "http://localhost:3000" },
    ],
    ["CI sur develop", { CI: "true", GITHUB_ACTIONS: "true", GITHUB_REF_NAME: "develop" }],
    [
      "CI sur main",
      { CI: "true", GITHUB_ACTIONS: "true", GITHUB_REF_NAME: "main", GITHUB_REF: "refs/heads/main" },
    ],
    ["branche main hors de Render", { RENDER_GIT_BRANCH: "main" }],
    ["autre domaine qui contient celui du produit", { SITE_URL: "https://rendo.ma.exemple.invalid" }],
    ["autre domaine qui finit comme celui du produit", { SITE_URL: "https://faux-rendo.ma" }],
    ["domaine du produit ailleurs que dans l'hôte", { SITE_URL: "https://exemple.invalid/rendo.ma" }],
  ])("%s : ni refus à la construction, ni refus au démarrage", (_label, environment) => {
    expect(refusedWithoutMarker(environment)).toEqual([]);
    expect(() => assertProductionConfig(environment, "build", () => {})).not.toThrow();
    expect(() => assertProductionConfig(environment, "start", () => {})).not.toThrow();
  });
});

describe("avertissements, sans refus (ticket 028-a)", () => {
  it("en production : clés VAPID et empreinte Android absentes", () => {
    const warn = vi.fn();
    const environment = {
      ...PRODUCTION,
      VAPID_PUBLIC_KEY: undefined,
      VAPID_PRIVATE_KEY: undefined,
      ANDROID_CERT_SHA256: undefined,
    };
    expect(() => assertProductionConfig(environment, "start", warn)).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls[0]?.[0]).toContain("VAPID_PUBLIC_KEY");
    expect(warn.mock.calls[1]?.[0]).toContain("ANDROID_CERT_SHA256");
  });

  it("sans le marqueur : jamais de refus, même sans aucun réglage (CA5)", () => {
    for (const environment of [{}, { SEARCH_INDEXING: "0" }, { ...STAGING, SEARCH_INDEXING: "" }]) {
      expect(findProductionConfigProblems(environment, "build")).toEqual([]);
      expect(findProductionConfigProblems(environment, "start")).toEqual([]);
    }
  });

  it("réglages actuels de la recette : ni refus ni avertissement (CA5)", () => {
    const warn = vi.fn();
    expect(() => assertProductionConfig(STAGING, "build", warn)).not.toThrow();
    expect(() => assertProductionConfig(STAGING, "start", warn)).not.toThrow();
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([
    ["REMINDERS_VISIBLE", "WHATSAPP_MODE"],
    ["CLIENT_ACCOUNT_VISIBLE", "WHATSAPP_MODE"],
    ["PRO_WHATSAPP_LOGIN_VISIBLE", "WHATSAPP_MODE"],
    ["VIDEO_VISIBLE", "LIVEKIT_MODE"],
  ])("hors production, %s allumé avec %s en faux : un avertissement", (name, mode) => {
    expect(findConfigWarnings({ [name]: "true" }).map(({ setting }) => setting)).toEqual([name]);
    expect(findConfigWarnings({ [name]: "true", [mode]: "real" })).toEqual([]);
    expect(findConfigWarnings({ [name]: "false" })).toEqual([]);
  });
});
