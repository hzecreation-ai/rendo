// Build du site des tests de bout en bout, lancé par `pnpm test:e2e` avant Playwright (ticket 057).
// Par défaut : `pnpm --filter @rdv/web build:e2e`, comme avant. Avec `E2E_SKIP_BUILD=1`, le build est sauté et le
// site déjà construit (`apps/web/.next`) est servi tel quel : c'est le cas de la CI, où le job « e2e build du site »
// construit une seule fois et passe le site aux parties. En local, utile pour relancer les tests sans reconstruire
// (à condition que le dernier build soit bien celui de `build:e2e` : un `pnpm build` ordinaire fait échouer la visio).
// Script Node plutôt qu'une condition dans package.json : même écriture sous Windows et sous Linux.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const buildId = path.resolve(import.meta.dirname, "../../apps/web/.next/BUILD_ID");

if (process.env.E2E_SKIP_BUILD === "1") {
  if (!existsSync(buildId)) {
    console.error(
      "E2E_SKIP_BUILD=1, mais aucun site construit (apps/web/.next/BUILD_ID absent) : lancer d'abord",
    );
    console.error("`pnpm --filter @rdv/web build:e2e`, ou retirer E2E_SKIP_BUILD.");
    process.exit(1);
  }
  console.log("E2E_SKIP_BUILD=1 : build sauté, site déjà construit servi tel quel (apps/web/.next).");
  process.exit(0);
}

const result = spawnSync("pnpm", ["--filter", "@rdv/web", "build:e2e"], { stdio: "inherit", shell: true });
process.exit(result.status ?? 1);
