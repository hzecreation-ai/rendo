// Captures de la fiche Play Store (ticket 026-b) : `pnpm --filter @rdv/e2e play-store:captures`.
// Construit le site, puis lance `captures-play-store.spec.ts` avec l'horloge arrêtée (`fixed-clock.cjs`). Les images
// vont dans `docs/play-store/visuels/`, ou dans le dossier donné par `CAPTURES_DIR` (essai, comparaison de deux
// lancements). `E2E_PORT` et `E2E_SKIP_BUILD=1` marchent comme pour `pnpm test:e2e`.
import { spawnSync } from "node:child_process";
import path from "node:path";

/** Mardi 16 mars 2027, 9 h 50 au Maroc (GMT) : le premier rendez-vous finit, le deuxième commence dans 10 minutes. */
const CAPTURE_INSTANT = "2027-03-16T09:50:00.000Z";

const e2eRoot = path.resolve(import.meta.dirname, "..");
const clockModule = path.join(import.meta.dirname, "fixed-clock.cjs").replaceAll("\\", "/");
const env = {
  ...process.env,
  CAPTURES_DIR: path.resolve(process.env.CAPTURES_DIR ?? path.join(e2eRoot, "../docs/play-store/visuels")),
  PLAY_STORE_CLOCK: CAPTURE_INSTANT,
};

function run(command, extraEnv = {}) {
  const { status } = spawnSync(command, {
    cwd: e2eRoot,
    env: { ...env, ...extraEnv },
    shell: true,
    stdio: "inherit",
  });
  if (status !== 0) process.exit(status ?? 1);
}

run("node scripts/build-unless-skipped.mjs");
run("pnpm exec playwright test captures-play-store --project=chromium-phone-all-on", {
  NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --require "${clockModule}"`.trim(),
});
