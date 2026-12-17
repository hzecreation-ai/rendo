// Build des tests de bout en bout (ticket 022-c) : le même `next build` que la production, avec en plus, dans la
// CSP, les adresses du serveur LiveKit local (`CSP_ALLOWS_LOCAL_VIDEO_SERVER`, lue par `next.config.ts`). Jamais
// utilisé pour la recette ni la production. Script Node plutôt qu'une variable dans package.json : même écriture
// sous Windows et sous Linux.
import { spawnSync } from "node:child_process";

const result = spawnSync("next", ["build"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, CSP_ALLOWS_LOCAL_VIDEO_SERVER: "1" },
});
process.exit(result.status ?? 1);
