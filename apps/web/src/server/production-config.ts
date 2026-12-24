import { PRODUCT_DOMAIN } from "../seo/site";

/**
 * Garde de configuration de production du site (ticket 028-a), appelée par `next.config.ts` à côté de
 * `assertProductionPrivacySettings`, donc à la construction **et** au démarrage. En production (`SEARCH_INDEXING=1`,
 * seul marqueur du projet), un réglage obligatoire absent ou resté en mode faux bloque la mise en ligne : chez
 * Render, l'ancienne version reste en ligne. Ailleurs (poste, tests, recette) : des avertissements, jamais de refus.
 *
 * Second contrôle (BUG-042 ; décision de l'architecte du 2026-12-24) : sans le marqueur, une configuration qui est
 * pourtant celle de la production (adresse du produit, ou branche `main` servie par Render) est refusée elle aussi.
 *
 * Les messages citent le nom du réglage et une raison écrite ici, **jamais une valeur** : le journal de construction
 * est lisible chez l'hébergeur. Imports relatifs seulement : `next.config.ts` ne charge pas les paquets `@rdv/*`
 * (donc pas `feature-flags.ts`). La tâche planifiée a sa propre garde (`apps/jobs/src/job-environment.ts`).
 */
type Environment = Readonly<Record<string, string | undefined>>;

/** Un réglage refusé (ou signalé) et sa raison, sans valeur. */
export type ConfigProblem = { setting: string; reason: string };

/** Moment du contrôle : `build` = construction ; `start` = démarrage du serveur. */
export type ConfigPhase = "build" | "start";

/** Services qui ont un faux : `real` obligatoire en production. */
export const REAL_MODE_SETTINGS = ["EMAIL_MODE", "WHATSAPP_MODE", "LIVEKIT_MODE"] as const;

/** Réglages qui doivent être remplis, à la construction comme au démarrage. */
export const REQUIRED_SETTINGS = [
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "WHATSAPP_TOKEN",
  "WHATSAPP_PHONE_NUMBER_ID",
  "WHATSAPP_APP_SECRET",
  "WHATSAPP_VERIFY_TOKEN",
  "LIVEKIT_URL",
  "LIVEKIT_API_KEY",
  "LIVEKIT_API_SECRET",
] as const;

/** Réglages dont la construction du site n'a pas besoin : exigés au démarrage seulement (CA3). */
export const REQUIRED_AT_START_SETTINGS = ["BETTER_AUTH_SECRET", "DATABASE_URL"] as const;

/** Interrupteurs des fonctions du périmètre : tous allumés en production. */
export const VISIBLE_SETTINGS = [
  "REMINDERS_VISIBLE",
  "VIDEO_VISIBLE",
  "CLIENT_ACCOUNT_VISIBLE",
  "PRO_WHATSAPP_LOGIN_VISIBLE",
] as const;

/** Réglages de recette ou de test : jamais posés en production, quelle que soit leur valeur. */
export const FORBIDDEN_SETTINGS = [
  "STAGING_MANAGE_LINK_VISIBLE",
  "FAKE_EMAIL_OUTBOX_DIR",
  "FAKE_WHATSAPP_OUTBOX_DIR",
  "FAKE_PUSH_OUTBOX_DIR",
  "ENABLE_SAMPLE_PAGES",
  "CSP_ALLOWS_LOCAL_VIDEO_SERVER",
  "DEMO_DATA",
] as const;

/** Longueur minimale de `BETTER_AUTH_SECRET`, celle que Better Auth recommande (BUG-041). Render en tire 44. */
const AUTH_SECRET_MIN_LENGTH = 32;

/** Adresse du serveur de visio, chiffrée. Sans espace autour : le service de visio lit la valeur telle quelle. */
const SECURE_VIDEO_SERVER_URL = /^wss:\/\/[^\s/]+\S*$/;

/** Paires de clés : les deux ou aucune. */
export const KEY_PAIRS = [
  ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
  ["VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY"],
] as const;

/**
 * Seule adresse admise (décision du 2026-12-15, ticket 028). Pas de `www` : les messages WhatsApp portent
 * `https://rendo.ma/…` en toutes lettres et les cookies de session ne valent que pour un hôte.
 */
const PRODUCTION_SITE_URL = `https://${PRODUCT_DOMAIN}`;

/** Valeur sans espaces autour ; absente, vide ou faite d'espaces : chaîne vide. */
function read(environment: Environment, name: string): string {
  return environment[name]?.trim() ?? "";
}

function isProduction(environment: Environment): boolean {
  return environment.SEARCH_INDEXING === "1";
}

/**
 * Adresse sans la barre finale, tolérée. Les espaces autour ne sont **pas** retirés : `resolveBaseURL` lit la valeur
 * telle quelle, et les cookies de session ne seraient plus « Secure » avec un espace devant `https://`.
 */
function withoutTrailingSlash(url: string | undefined): string {
  return (url ?? "").replace(/\/$/, "");
}

/** Expéditeur `Nom <adresse>` ou `adresse`, sur le domaine du produit ou l'un de ses sous-domaines. */
function isProductSender(sender: string): boolean {
  const address = /<([^<>]*)>$/.exec(sender)?.[1] ?? sender;
  const domain = /^[^\s@<>]+@([^\s@<>]+)$/.exec(address)?.[1]?.toLowerCase();
  return domain === PRODUCT_DOMAIN || (domain?.endsWith(`.${PRODUCT_DOMAIN}`) ?? false);
}

/** L'adresse désigne-t-elle le domaine du produit, avec ou sans `www` ? Lue largement : protocole, port, chemin. */
function isProductAddress(url: string | undefined): boolean {
  const [host = ""] = (url ?? "")
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .split(/[:/?#]/);
  return host.replace(/\.$/, "").replace(/^www\./, "") === PRODUCT_DOMAIN;
}

/**
 * Production reconnue autrement que par le marqueur (BUG-042). La recette (branche `develop`, aucune des deux
 * adresses), un poste et la CI, même lancée sur `main`, ne sont pas concernés : `RENDER` n'est posé que par Render.
 */
function looksLikeProduction(environment: Environment): boolean {
  return (
    isProductAddress(environment.SITE_URL) ||
    isProductAddress(environment.BETTER_AUTH_URL) ||
    (environment.RENDER === "true" && environment.RENDER_GIT_BRANCH === "main")
  );
}

/**
 * Tous les réglages qui empêchent la production de se construire ou de démarrer ; vide hors production. Marqueur
 * oublié : lui seul est nommé, les autres réglages sont contrôlés une fois qu'il est posé.
 */
export function findProductionConfigProblems(
  environment: Environment = process.env,
  phase: ConfigPhase = "start",
): ConfigProblem[] {
  if (!isProduction(environment)) {
    if (!looksLikeProduction(environment)) return [];
    return [{ setting: "SEARCH_INDEXING", reason: "marqueur de production absent, doit valoir « 1 »" }];
  }
  const problems: ConfigProblem[] = [];
  const refuse = (setting: string, reason: string) => problems.push({ setting, reason });

  const siteUrl = withoutTrailingSlash(environment.SITE_URL);
  if (siteUrl !== PRODUCTION_SITE_URL) {
    refuse("SITE_URL", "absent, ou pas l'adresse https:// du domaine du produit (sans www)");
  }
  const authUrl = withoutTrailingSlash(environment.BETTER_AUTH_URL);
  if (authUrl === "" || authUrl !== siteUrl) refuse("BETTER_AUTH_URL", "différent de SITE_URL");

  const required =
    phase === "start" ? [...REQUIRED_AT_START_SETTINGS, ...REQUIRED_SETTINGS] : REQUIRED_SETTINGS;
  for (const name of required) {
    if (read(environment, name) === "") refuse(name, "absent ou vide");
  }
  const authSecret = read(environment, "BETTER_AUTH_SECRET");
  if (phase === "start" && authSecret !== "" && authSecret.length < AUTH_SECRET_MIN_LENGTH) {
    refuse("BETTER_AUTH_SECRET", `trop court : ${AUTH_SECRET_MIN_LENGTH} caractères au moins`);
  }
  if (
    read(environment, "LIVEKIT_URL") !== "" &&
    !SECURE_VIDEO_SERVER_URL.test(environment.LIVEKIT_URL ?? "")
  ) {
    refuse("LIVEKIT_URL", "doit être une adresse wss://, sans espace");
  }
  // Même lecture que les fabriques de services (`readWhatsAppMode`, `readVideoServiceMode`) : espaces autour admis.
  for (const name of REAL_MODE_SETTINGS) {
    if (read(environment, name) !== "real") refuse(name, "doit valoir « real »");
  }
  const sender = read(environment, "EMAIL_FROM");
  if (sender !== "" && !isProductSender(sender)) {
    refuse("EMAIL_FROM", "expéditeur mal écrit ou hors du domaine du produit");
  }
  for (const [first, second] of KEY_PAIRS) {
    const hasFirst = read(environment, first) !== "";
    const hasSecond = read(environment, second) !== "";
    if (hasFirst && !hasSecond) refuse(second, `absent alors que ${first} est posé`);
    if (hasSecond && !hasFirst) refuse(first, `absent alors que ${second} est posé`);
  }
  // Valeur exacte, comme `feature-flags.ts` : avec un espace, l'interrupteur serait lu éteint.
  for (const name of VISIBLE_SETTINGS) {
    if (environment[name] !== "true") refuse(name, "doit valoir « true »");
  }
  for (const name of FORBIDDEN_SETTINGS) {
    if (read(environment, name) !== "") refuse(name, "réservé à la recette ou aux tests : à retirer");
  }
  if (read(environment, "PUSH_MODE") === "fake") {
    refuse("PUSH_MODE", "le mode faux est réservé aux tests : à retirer");
  }
  return problems;
}

/** Interrupteurs qui promettent un service réel, et le mode dont ils dépendent. */
const SWITCHES_NEEDING_REAL_MODE = [
  ["REMINDERS_VISIBLE", "WHATSAPP_MODE"],
  ["CLIENT_ACCOUNT_VISIBLE", "WHATSAPP_MODE"],
  ["PRO_WHATSAPP_LOGIN_VISIBLE", "WHATSAPP_MODE"],
  ["VIDEO_VISIBLE", "LIVEKIT_MODE"],
] as const;

/** Réglages à signaler sans bloquer, en production (réglages facultatifs absents) comme ailleurs (incohérences). */
export function findConfigWarnings(environment: Environment = process.env): ConfigProblem[] {
  if (isProduction(environment)) {
    const warnings: ConfigProblem[] = [];
    if (read(environment, "VAPID_PUBLIC_KEY") === "" && read(environment, "VAPID_PRIVATE_KEY") === "") {
      warnings.push({
        setting: "VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY",
        reason: "absents : pas de notifications au professionnel",
      });
    }
    if (read(environment, "ANDROID_CERT_SHA256") === "") {
      warnings.push({
        setting: "ANDROID_CERT_SHA256",
        reason: "absent : l'appli Android ne sera pas reconnue par le site",
      });
    }
    return warnings;
  }
  return SWITCHES_NEEDING_REAL_MODE.filter(
    ([name, mode]) => environment[name] === "true" && read(environment, mode) !== "real",
  ).map(([name, mode]) => ({
    setting: name,
    reason: `allumé alors que ${mode} est en faux : rien ne part vraiment`,
  }));
}

/** Écrit les avertissements au journal, puis lève **une** erreur qui liste tous les réglages refusés. */
export function assertProductionConfig(
  environment: Environment = process.env,
  phase: ConfigPhase = "start",
  warn: (message: string) => void = console.warn,
): void {
  for (const { setting, reason } of findConfigWarnings(environment)) {
    warn(`Réglage ${setting} : ${reason}.`);
  }
  const problems = findProductionConfigProblems(environment, phase);
  if (problems.length === 0) return;
  const lines = problems.map(({ setting, reason }) => `- ${setting} : ${reason}`);
  throw new Error(`Configuration de production refusée (ticket 028-a) :\n${lines.join("\n")}`);
}
