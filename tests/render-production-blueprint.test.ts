import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  PRODUCTION_REQUIRED_ENV,
  REQUIRED_ENV_BY_JOB,
  assertJobEnvironment,
} from "../apps/jobs/src/job-environment";
import { findMissingProductionPrivacySettings } from "../apps/web/src/server/privacy-settings";
import {
  FORBIDDEN_SETTINGS,
  KEY_PAIRS,
  REAL_MODE_SETTINGS,
  REQUIRED_AT_START_SETTINGS,
  REQUIRED_SETTINGS,
  VISIBLE_SETTINGS,
  findConfigWarnings,
  findProductionConfigProblems,
} from "../apps/web/src/server/production-config";
import { SUBSCRIPTION_SETTING_NAMES } from "../packages/domain/src/subscription/subscription-settings";

// Garde-fous sur le plan de production (ticket 028-b). Dépôt public : aucune valeur secrète ne doit y entrer.
// Lecture du texte, sans analyseur YAML (aucune bibliothèque de plus) : toute écriture d'une variable que ce lecteur
// ne connaît pas fait échouer le test, au lieu d'être ignorée.
const repositoryRoot = path.resolve(import.meta.dirname, "..");
const blueprint = readFileSync(path.join(repositoryRoot, "render.production.yaml"), "utf8");
const lines = blueprint.split(/\r?\n/).filter((line) => line.trim() !== "" && !/^\s*#/.test(line));
const plan = lines.join("\n");

/** Les blocs du plan, un par service ou base, par nom. */
const blocks = new Map(
  plan
    .split(/\n(?= {2}- |databases:)/)
    .filter((block) => block.startsWith("  - "))
    .map((block) => [/^ {2}(?:- | {2})name: (\S+)$/m.exec(block)?.[1] ?? "", block]),
);

function blockOf(name: string): string {
  const block = blocks.get(name);
  if (block === undefined) throw new Error(`Bloc ${name} introuvable dans render.production.yaml`);
  return block;
}

/** Valeur d'un champ de premier niveau du service ou de la base, sans guillemets ; `undefined` s'il est absent. */
function field(name: string, key: string): string | undefined {
  return new RegExp(`^ {2}(?:- | {2})${key}: (.+)$`, "m").exec(blockOf(name))?.[1]?.replace(/^"(.*)"$/, "$1");
}

/** Origine de chaque variable : `{ value }` en clair, sinon la source, réduite à un texte sur une ligne. */
function envOf(name: string): Map<string, { value?: string; source: string }> {
  const section = blockOf(name).split(/^ {4}envVars:$/m)[1] ?? "";
  const entries = section.split(/^ {6}- /m).slice(1);
  const variables = new Map<string, { value?: string; source: string }>();
  for (const entry of entries) {
    const [first = "", ...rest] = entry.split("\n").map((line) => line.trim());
    const key = /^key: ([A-Z][A-Z0-9_]*)$/.exec(first)?.[1];
    const source = rest.filter((line) => line !== "").join(" ");
    if (!key || variables.has(key)) throw new Error(`Variable illisible ou en double : ${first}`);
    const value = /^value: (.+)$/.exec(source)?.[1]?.replace(/^"(.*)"$/, "$1");
    variables.set(key, value === undefined ? { source } : { value, source: "value" });
  }
  return variables;
}

const site = envOf("rendo");
const job = envOf("rendo-jobs");

/** Valeurs en clair admises : des réglages publics, à leur valeur exacte. */
const SITE_PUBLIC_VALUES = {
  PORT: "10000",
  COREPACK_ENABLE_DOWNLOAD_PROMPT: "0",
  NEXT_TELEMETRY_DISABLED: "1",
  SEARCH_INDEXING: "1",
  SITE_URL: "https://rendo.ma",
  BETTER_AUTH_URL: "https://rendo.ma",
  EMAIL_MODE: "real",
  WHATSAPP_MODE: "real",
  LIVEKIT_MODE: "real",
  REMINDERS_VISIBLE: "true",
  VIDEO_VISIBLE: "true",
  CLIENT_ACCOUNT_VISIBLE: "true",
  PRO_WHATSAPP_LOGIN_VISIBLE: "true",
};
const JOB_PUBLIC_VALUES = {
  COREPACK_ENABLE_DOWNLOAD_PROMPT: "0",
  SEARCH_INDEXING: "1",
  WHATSAPP_MODE: "real",
  VIDEO_VISIBLE: "true",
  EMAIL_MODE: "real",
  SITE_URL: "https://rendo.ma",
};

/** Réglages techniques de l'hébergement, que les gardes ne contrôlent pas. */
const HOSTING_SETTINGS = ["PORT", "COREPACK_ENABLE_DOWNLOAD_PROMPT", "NEXT_TELEMETRY_DISABLED"];
/** Contrôlés un par un dans le code des gardes, sans liste exportée. */
const SITE_ADDRESS_SETTINGS = ["SEARCH_INDEXING", "SITE_URL", "BETTER_AUTH_URL"];
const PRIVACY_SETTINGS = ["PRIVACY_CONTROLLER_NAME", "CONTACT_EMAIL"];
/** Absents : un avertissement ou une ligne en moins, jamais un refus. */
const OPTIONAL_SETTINGS = [
  "CNDP_RECEIPT",
  "ANDROID_CERT_SHA256",
  ...SUBSCRIPTION_SETTING_NAMES,
  "ADMIN_EMAIL",
  "ADMIN_SETUP_ALLOWED",
];
/** Tâche : e-mails et réglages de l'abonnement (ticket 059-c). Leur absence n'arrête pas les rappels. */
const JOB_OPTIONAL_SETTINGS = [
  "EMAIL_MODE",
  "EMAIL_FROM",
  "RESEND_API_KEY",
  "CONTACT_EMAIL",
  "SITE_URL",
  ...SUBSCRIPTION_SETTING_NAMES,
];

/**
 * Valeurs factices de ce que Render ou le porteur fournit, avec la forme que les gardes exigent (BUG-041 : longueur
 * de la clé de connexion, adresse de visio en `wss://`) ; un texte quelconque pour les autres réglages.
 */
const SAMPLE_VALUES: Record<string, string> = {
  BETTER_AUTH_SECRET: "valeur-factice-de-plus-de-32-caracteres",
  LIVEKIT_URL: "wss://visio.example.invalid",
  EMAIL_FROM: "Exemple <exemple@rendo.ma>",
  CONTACT_EMAIL: "contact@example.invalid",
  PRIVACY_CONTROLLER_NAME: "Exemple SARL",
};

/** L'environnement que verrait le service, une fois les réglages `sync: false` saisis. */
function environmentOf(variables: Map<string, { value?: string }>): Record<string, string> {
  return Object.fromEntries(
    [...variables].map(([key, { value }]) => [key, value ?? SAMPLE_VALUES[key] ?? "valeur-factice"]),
  );
}

function without(environment: Record<string, string>, name: string): Record<string, string> {
  return Object.fromEntries(Object.entries(environment).filter(([key]) => key !== name));
}

/** Noms des réglages que les gardes du site refusent, au démarrage (le contrôle le plus complet). */
function siteRefusals(environment: Record<string, string>): string[] {
  return [
    ...findProductionConfigProblems(environment, "start").map(({ setting }) => setting),
    ...findMissingProductionPrivacySettings(environment),
  ];
}

const publicValuesOf = (variables: Map<string, { value?: string }>) =>
  Object.fromEntries(
    [...variables].flatMap(([key, { value }]) => (value === undefined ? [] : [[key, value]])),
  );
const sorted = (names: Iterable<string>) => [...new Set(names)].sort();

describe("render.production.yaml : services", () => {
  it("décrit le site, la tâche planifiée et la base, rien d'autre", () => {
    expect([...blocks.keys()]).toEqual(["rendo", "rendo-jobs", "rendo-db"]);
    expect(field("rendo", "type")).toBe("web");
    expect(field("rendo-jobs", "type")).toBe("cron");
    expect(plan.match(/^\S.*$/gm)).toEqual(["services:", "databases:"]);
  });

  it("déploie depuis main seulement", () => {
    expect(plan.match(/^\s*branch: .*$/gm)?.map((line) => line.trim())).toEqual([
      "branch: main",
      "branch: main",
    ]);
    expect([field("rendo", "branch"), field("rendo-jobs", "branch")]).toEqual(["main", "main"]);
  });

  it("place les trois en région Francfort, sur les offres payantes chiffrées en tête du fichier", () => {
    for (const name of blocks.keys()) expect(field(name, "region")).toBe("frankfurt");
    expect([...blocks.keys()].map((name) => field(name, "plan"))).toEqual([
      "0.5c-512mb",
      "0.5c-512mb",
      "0.1c-256mb",
    ]);
    expect(field("rendo-db", "diskSizeGB")).toBe("5");
    expect(field("rendo-db", "storageAutoscalingEnabled")).toBe("false");
    expect(blueprint).toMatch(/^# COÛT MENSUEL TOTAL : 15,50 \$ .*\d{4}-\d{2}-\d{2}/m);
    expect(blueprint).toMatch(/^# ESPACE RENDER À GARDER EN HOBBY/m);
  });

  it("applique les migrations entre la construction et la bascule, sans pnpm", () => {
    expect(field("rendo", "buildCommand")?.split(" && ")).toEqual([
      "mkdir -p .bin",
      "corepack enable --install-directory .bin",
      'export PATH="$PWD/.bin:$PATH"',
      "pnpm install --frozen-lockfile",
      "pnpm --filter @rdv/web build",
    ]);
    // La commande doit rester celle du script `db:deploy`.
    const db = JSON.parse(readFileSync(path.join(repositoryRoot, "packages/db/package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };
    expect(field("rendo", "preDeployCommand")).toBe(
      `cd packages/db && node_modules/.bin/${db.scripts["db:deploy"]}`,
    );
    expect(field("rendo", "healthCheckPath")).toBe("/api/health");
    // Render n'accepte pas cette commande sur une tâche planifiée.
    expect(field("rendo-jobs", "preDeployCommand")).toBeUndefined();
  });

  it("lance la tâche planifiée toutes les 5 minutes", () => {
    expect(field("rendo-jobs", "schedule")).toBe("*/5 * * * *");
    expect(field("rendo-jobs", "startCommand")).toBe("cd apps/jobs && node scripts/run-job.mjs scheduled");
  });

  it("ferme la base, en PostgreSQL 18, à Internet", () => {
    expect(field("rendo-db", "ipAllowList")).toBe("[]");
    expect(field("rendo-db", "postgresMajorVersion")).toBe("18");
  });
});

describe("render.production.yaml : aucun secret, rien de la recette", () => {
  it("n'écrit en clair que des réglages publics, à leur valeur attendue", () => {
    expect(publicValuesOf(site)).toEqual(SITE_PUBLIC_VALUES);
    expect(publicValuesOf(job)).toEqual(JOB_PUBLIC_VALUES);
    // Aucune valeur écrite d'une façon que le lecteur ci-dessus ne verrait pas.
    expect(plan.match(/\bvalue:/g)).toHaveLength(
      Object.keys(SITE_PUBLIC_VALUES).length + Object.keys(JOB_PUBLIC_VALUES).length,
    );
    expect(plan.match(/\bkey:/g)).toHaveLength(site.size + job.size);
  });

  it("prend la base et la clé de connexion chez Render, et demande tout le reste au porteur", () => {
    const database = "fromDatabase: name: rendo-db property: connectionString";
    const provided = (variables: Map<string, { source: string }>) =>
      Object.fromEntries(
        [...variables].flatMap(([key, { source }]) =>
          source === "value" || source === "sync: false" ? [] : [[key, source]],
        ),
      );
    expect(provided(site)).toEqual({ DATABASE_URL: database, BETTER_AUTH_SECRET: "generateValue: true" });
    expect(provided(job)).toEqual({
      DATABASE_URL: database,
      BETTER_AUTH_SECRET: "fromService: type: web name: rendo envVarKey: BETTER_AUTH_SECRET",
    });
  });

  it("ne contient ni adresse de base, ni adresse e-mail, ni jeu de démonstration, ni réglage de recette", () => {
    expect(blueprint).not.toMatch(/postgres(ql)?:\/\//);
    // Seul le modèle d'expéditeur du commentaire ressemble à une adresse.
    expect(blueprint.match(/[\w.+-]+@[\w-]+\.[a-z]{2,}/gi)).toEqual(["adresse@rendo.ma"]);
    expect(plan).not.toMatch(/seed|DEMO_DATA|FAKE_|STAGING_|\bfake\b|recette/);
    for (const name of [...FORBIDDEN_SETTINGS, "PUSH_MODE"]) {
      expect(site.has(name)).toBe(false);
      expect(job.has(name)).toBe(false);
    }
  });
});

describe("render.production.yaml : réglages exigés par les gardes du ticket 028-a", () => {
  const siteEnvironment = environmentOf(site);
  const jobEnvironment = environmentOf(job);
  const requiredOnSite = sorted([
    ...SITE_ADDRESS_SETTINGS.filter((name) => name !== "SEARCH_INDEXING"),
    ...PRIVACY_SETTINGS,
    ...REAL_MODE_SETTINGS,
    ...REQUIRED_SETTINGS,
    ...REQUIRED_AT_START_SETTINGS,
    ...VISIBLE_SETTINGS,
  ]);
  const requiredOnJob = sorted([
    ...(REQUIRED_ENV_BY_JOB.scheduled ?? []),
    ...PRODUCTION_REQUIRED_ENV,
    "WHATSAPP_MODE",
    "VIDEO_VISIBLE",
  ]);

  it("site : déclare exactement les réglages des gardes, les facultatifs et ceux de l'hébergement", () => {
    expect(sorted(site.keys())).toEqual(
      sorted([
        ...requiredOnSite,
        "SEARCH_INDEXING",
        ...KEY_PAIRS.flat(),
        ...OPTIONAL_SETTINGS,
        ...HOSTING_SETTINGS,
      ]),
    );
  });

  it("tâche : déclare exactement les réglages de sa garde, ceux de l'abonnement, la base et ceux de l'hébergement", () => {
    expect(sorted(job.keys())).toEqual(
      sorted([
        ...requiredOnJob,
        ...JOB_OPTIONAL_SETTINGS,
        "SEARCH_INDEXING",
        "DATABASE_URL",
        "COREPACK_ENABLE_DOWNLOAD_PROMPT",
      ]),
    );
  });

  it("une fois les réglages saisis, les gardes laissent démarrer le site et la tâche", () => {
    expect(siteRefusals(siteEnvironment)).toEqual([]);
    expect(findProductionConfigProblems(siteEnvironment, "build")).toEqual([]);
    expect(findConfigWarnings(siteEnvironment)).toEqual([]);
    expect(() => assertJobEnvironment("scheduled", jobEnvironment)).not.toThrow();
  });

  it.each(requiredOnSite)("site sans %s : refus", (name) => {
    expect(siteRefusals(without(siteEnvironment, name)).join("\n")).toContain(name);
  });

  it.each(requiredOnJob)("tâche sans %s : refus", (name) => {
    expect(() => assertJobEnvironment("scheduled", without(jobEnvironment, name))).toThrow(name);
  });

  // Ticket 059-c, CA5 et CA8 : ni l'abonnement, ni l'administration, ni les e-mails n'arrêtent un service.
  it("sans les réglages facultatifs, le site et la tâche démarrent", () => {
    const strip = (environment: Record<string, string>, names: string[]) =>
      names.reduce((rest, name) => without(rest, name), environment);
    expect(siteRefusals(strip(siteEnvironment, OPTIONAL_SETTINGS))).toEqual([]);
    expect(() =>
      assertJobEnvironment("scheduled", strip(jobEnvironment, JOB_OPTIONAL_SETTINGS)),
    ).not.toThrow();
  });

  it("le marqueur de production active les gardes des deux services", () => {
    expect(siteRefusals({ SEARCH_INDEXING: siteEnvironment.SEARCH_INDEXING ?? "" })).not.toEqual([]);
    expect(() =>
      assertJobEnvironment("scheduled", {
        SEARCH_INDEXING: jobEnvironment.SEARCH_INDEXING,
        BETTER_AUTH_SECRET: "valeur-factice",
      }),
    ).toThrow("WHATSAPP_MODE");
  });
});
