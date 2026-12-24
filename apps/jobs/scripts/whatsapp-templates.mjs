// Commandes des modèles WhatsApp (ticket 021-y), lancées à la main par le porteur ; jamais en CI.
// Usage : `pnpm --filter @rdv/jobs wa:templates:print` (ou `:submit`, `:status`, `wa:hello`) ; mode d'emploi dans
// docs/deploiement.md, « Modèles WhatsApp ».
//
// Contrairement à `run-job.mjs`, `.env.local` n'est pas lu : le jeton de Meta vient du terminal et n'est écrit dans
// aucun fichier. Le module chargé n'importe pas `@rdv/db` : la base n'est jamais ouverte.
import path from "node:path";
import { createInterface } from "node:readline";
import { createServer, createServerModuleRunner } from "vite";

const [command = "", ...extraArguments] = process.argv.slice(2);
const packageRoot = path.resolve(import.meta.dirname, "..");

/** Pose une question ; réponse vide si l'entrée se ferme (Ctrl+D, ou aucun clavier). */
function ask(question) {
  return new Promise((resolve) => {
    const terminal = createInterface({ input: process.stdin, output: process.stdout });
    terminal.on("close", () => resolve(""));
    terminal.question(question, (answer) => {
      resolve(answer);
      terminal.close();
    });
  });
}

// Serveur Vite sans réseau (aucun port ouvert) ni fichier `.env`, seulement pour charger le TypeScript.
const server = await createServer({
  configFile: false,
  envDir: false,
  root: packageRoot,
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true, hmr: false, ws: false },
});
const runner = createServerModuleRunner(server.environments.ssr, { hmr: false });
try {
  const { runWhatsAppTemplatesCommand } = await runner.import(
    path.join(packageRoot, "src/whatsapp-templates-command.ts"),
  );
  const isSuccess = await runWhatsAppTemplatesCommand(command, extraArguments, {
    environment: process.env,
    print: (text) => console.log(text),
    ask,
  });
  if (!isSuccess) process.exitCode = 1;
} catch (error) {
  // Seulement le message : les erreurs de ces commandes n'y mettent ni jeton, ni identifiant, ni numéro.
  console.error(`Échec : ${error instanceof Error ? error.message : "erreur inconnue"}`);
  process.exitCode = 1;
} finally {
  await runner.close();
  await server.close();
}
