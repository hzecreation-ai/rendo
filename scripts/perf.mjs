// `pnpm perf` (ticket 029-c) : mesure de performance locale de la page de présentation et de C1 sur un téléphone
// simulé avec un réseau lent, comparée au budget de l'architecture (partie 11). Jamais en CI ni sur un site extérieur.
//
// Déroulé : `pnpm build`, base jetable migrée avec le jeu de démonstration, site démarré sur PERF_PORT (3190 par
// défaut), trois passages de Lighthouse par page (médiane gardée), puis arrêt du site et du navigateur lancés ici et
// suppression de la base créée ici. Rien d'autre n'est arrêté ni supprimé.
//
// Variables : PERF_PORT ; PERF_SKIP_BUILD=1 (reprend le dernier `pnpm build`) ; TEST_DATABASE_URL (serveur PostgreSQL).
// Code de sortie : 0 budget tenu, 1 budget dépassé, 2 mesure impossible.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { connect, createServer as createNetServer } from "node:net";
import { cpus } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import lighthouse from "lighthouse";
import { createServer, createServerModuleRunner } from "vite";
import { buildReport, PAGE_TARGETS, readMeasure } from "./perf-budget.ts";
import { createCleanupStack } from "./perf-cleanup.ts";

const RUNS_PER_PAGE = 3;

/**
 * Réglages de Lighthouse « mobile », écrits ici pour qu'une montée de version ne les change pas en silence.
 * `simulate` : la page est chargée sans frein, puis Lighthouse calcule ses temps sur ce réseau et ce processeur
 * (150 ms d'aller-retour, 1,6 Mbit/s, processeur 4 fois plus lent). Les trois derniers réglages réseau ne servent
 * qu'à la méthode `devtools`.
 */
const LIGHTHOUSE_FLAGS = {
  onlyAudits: ["largest-contentful-paint"],
  formFactor: "mobile",
  screenEmulation: { mobile: true, width: 412, height: 823, deviceScaleFactor: 1.75, disabled: false },
  throttlingMethod: "simulate",
  throttling: {
    rttMs: 150,
    throughputKbps: 1638.4,
    cpuSlowdownMultiplier: 4,
    requestLatencyMs: 562.5,
    downloadThroughputKbps: 1474.56,
    uploadThroughputKbps: 675,
  },
  disableFullPageScreenshot: true,
  // Aucun rapport d'erreur envoyé. (Lighthouse n'en envoie que depuis sa ligne de commande, jamais utilisée ici.)
  enableErrorReporting: false,
  logLevel: "error",
};

const repositoryRoot = path.resolve(import.meta.dirname, "..");
const webRoot = path.join(repositoryRoot, "apps/web");
const dbRoot = path.join(repositoryRoot, "packages/db");
const port = Number(process.env.PERF_PORT || 3190);
const siteUrl = `http://localhost:${port}`;

/** À défaire en fin de mesure, dans l'ordre inverse : seulement ce que cette commande a lancé ou créé. */
const cleanups = createCleanupStack();
function cleanUp() {
  return cleanups.runAll((label, error) => {
    console.error(`Nettoyage incomplet (${label}) :`, error);
    process.exitCode = 2;
  });
}
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => void cleanUp().finally(() => process.exit(2)));
}

/** Arrête un processus lancé ici et attend sa fin. */
async function stopProcess(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise((resolve) => child.once("exit", resolve));
  child.kill();
  await exited;
}

/** Lance une commande et attend sa réussite. */
function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", ...options });
    child.once("error", reject);
    child.once("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`« ${[command, ...args].join(" ")} » a échoué (${code}).`)),
    );
  });
}

function isPortOpen() {
  return new Promise((resolve) => {
    const socket = connect({ port, host: "localhost" });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

async function assertPortIsFree() {
  if (await isPortOpen()) {
    throw new Error(`Le port ${port} est déjà pris : choisir un autre port avec PERF_PORT.`);
  }
}

/** Base jetable des tests (`@rdv/db/testing`), chargée comme dans `packages/db/scripts/seed.mjs`. */
async function createDatabase() {
  const server = await createServer({
    configFile: false,
    root: dbRoot,
    logLevel: "error",
    appType: "custom",
    server: { middlewareMode: true, hmr: false, ws: false },
  });
  const runner = createServerModuleRunner(server.environments.ssr, { hmr: false });
  cleanups.add("chargeur de modules", async () => {
    await runner.close();
    await server.close();
  });
  const testing = await runner.import(path.join(dbRoot, "src/testing.ts"));
  const creation = testing.createMigratedTestDatabase();
  // Enregistré avant la fin de la création : un arrêt pendant les migrations supprime aussi la base.
  cleanups.add("base jetable", async () => {
    const createdUrl = await creation.catch(() => null); // Création en échec : base déjà supprimée par l'aide.
    if (createdUrl) await testing.dropTestDatabase(createdUrl);
  });
  const databaseUrl = await creation;
  await run(process.execPath, [path.join(dbRoot, "scripts/seed.mjs")], {
    env: { ...process.env, DATABASE_URL: databaseUrl },
  });
  return databaseUrl;
}

async function startSite(databaseUrl) {
  // Le build a pris du temps : un autre worktree a pu démarrer son site entre-temps.
  await assertPortIsFree();
  const nextCli = createRequire(path.join(webRoot, "package.json")).resolve("next/dist/bin/next");
  const child = spawn(process.execPath, [nextCli, "start", "--port", String(port)], {
    cwd: webRoot,
    stdio: ["ignore", "ignore", "inherit"],
    env: {
      ...process.env,
      // Vite, chargé plus haut, pose NODE_ENV=development : le site mesuré est celui de production.
      NODE_ENV: "production",
      DATABASE_URL: databaseUrl,
      SITE_URL: siteUrl,
      BETTER_AUTH_URL: siteUrl,
      BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
      PUSH_MODE: "fake",
      // Interrupteurs à leur valeur par défaut, quoi que dise `.env.local` : même page mesurée sur tous les postes.
      CLIENT_ACCOUNT_VISIBLE: "false",
      SEARCH_INDEXING: "",
    },
  });
  cleanups.add("site", () => stopProcess(child));
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Le site s'est arrêté au démarrage (${child.exitCode}).`);
    if (await isPortOpen()) return child;
    await sleep(250);
  }
  throw new Error("Le site ne répond pas après 60 s.");
}

/**
 * Chromium installé et lancé par Playwright, le même que pour les tests de bout en bout : rien d'autre n'est téléchargé.
 */
const { chromium } = createRequire(path.join(repositoryRoot, "e2e/package.json"))("@playwright/test");

/** Port libre de cette machine, pour que Lighthouse se branche sur le navigateur. */
function findFreePort() {
  return new Promise((resolve, reject) => {
    const probe = createNetServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port: freePort } = probe.address();
      probe.close(() => resolve(freePort));
    });
  });
}

/** Un navigateur neuf (profil vide) par passage : ni cache, ni service worker, ni cookie du passage précédent. */
async function measureOnce(url) {
  const debugPort = await findFreePort();
  const browser = await chromium.launch({
    args: [`--remote-debugging-port=${debugPort}`, "--lang=fr"],
    // Sinon Playwright termine lui-même la commande au Ctrl+C, avant la suppression de la base jetable.
    handleSIGINT: false,
    handleSIGTERM: false,
    handleSIGHUP: false,
  });
  const forgetBrowser = cleanups.add("navigateur", () => browser.close());
  try {
    const result = await lighthouse(url, {
      ...LIGHTHOUSE_FLAGS,
      port: debugPort,
      extraHeaders: { "Accept-Language": "fr" },
    });
    if (!result) throw new Error("Lighthouse n'a rendu aucun résultat.");
    const { lhr, artifacts } = result;
    if (lhr.runtimeError) throw new Error(`Lighthouse : ${lhr.runtimeError.message}`);
    for (const warning of lhr.runWarnings) console.warn(`  Avertissement de Lighthouse : ${warning}`);
    return {
      measure: readMeasure(lhr.audits["largest-contentful-paint"]?.numericValue, artifacts.DevtoolsLog),
      benchmarkIndex: lhr.environment.benchmarkIndex,
    };
  } finally {
    forgetBrowser();
    await browser.close();
  }
}

async function main() {
  await assertPortIsFree();
  if (process.env.PERF_SKIP_BUILD !== "1") {
    await run("pnpm", ["build"], { cwd: repositoryRoot, shell: true });
  } else if (!existsSync(path.join(webRoot, ".next/BUILD_ID"))) {
    throw new Error("PERF_SKIP_BUILD=1, mais aucun site construit : lancer `pnpm build`.");
  }
  const site = await startSite(await createDatabase());

  const results = [];
  const benchmarks = [];
  for (const target of PAGE_TARGETS) {
    const runs = [];
    for (let index = 1; index <= RUNS_PER_PAGE; index++) {
      const { measure, benchmarkIndex } = await measureOnce(`${siteUrl}${target.path}`);
      // Site arrêté (port pris au même instant par un autre, panne) : la page mesurée n'est peut-être pas la nôtre.
      if (site.exitCode !== null) throw new Error("Le site s'est arrêté pendant la mesure.");
      runs.push(measure);
      benchmarks.push(benchmarkIndex);
      console.log(`${target.path}, passage ${index}/${RUNS_PER_PAGE} : LCP ${Math.round(measure.lcpMs)} ms`);
    }
    results.push({ target, runs });
  }

  const { table, failedPages } = buildReport(results);
  const lighthouseVersion = createRequire(import.meta.url)("lighthouse/package.json").version;
  console.log(`\n${table}\n`);
  console.log(
    `Médiane de ${RUNS_PER_PAGE} passages ; Lighthouse ${lighthouseVersion}, téléphone simulé, 150 ms, 1,6 Mbit/s, ` +
      `processeur ÷ 4. Poste : ${cpus()[0]?.model.trim()}, indice de puissance de Lighthouse ` +
      `${Math.round(Math.min(...benchmarks))} à ${Math.round(Math.max(...benchmarks))} (plus bas = poste occupé).`,
  );
  if (failedPages > 0) {
    console.error(
      `Budget dépassé sur ${failedPages} page(s) : relancer seule la commande avant de conclure.`,
    );
    process.exitCode = 1;
  } else {
    console.log("Budget tenu sur toutes les pages.");
  }
}

try {
  await main();
} catch (error) {
  console.error(error);
  process.exitCode = 2;
} finally {
  await cleanUp();
}
