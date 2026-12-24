// Variables d'environnement vérifiées au démarrage d'une tâche, avant tout travail (BUG-022).
//
// La tâche planifiée `scheduled` efface les comptes supprimés ; pour retrouver les codes WhatsApp en attente, elle
// recalcule leur empreinte avec `BETTER_AUTH_SECRET`, la **même** clé que le site (BUG-019). Sans elle, la clé
// locale serait prise en silence (Vite pose `NODE_ENV=development` quand il est vide) et les codes resteraient en
// base. La tâche refuse donc de démarrer : un message qui nomme la variable (jamais sa valeur), puis un code de
// sortie non nul (`scripts/run-job.mjs`), visible chez l'hébergeur. Aucune partie du passage ne tourne à moitié.
//
// En production (`SEARCH_INDEXING=1`, le même marqueur que le site, à poser aussi sur la tâche), les tâches qui
// envoient des messages exigent en plus le vrai WhatsApp et la visio visible (ticket 028-a) : sinon des rappels
// seraient marqués « envoyés » sans partir. Garde du site : `apps/web/src/server/production-config.ts`. Sans ce
// marqueur, les mêmes tâches refusent de tourner si Render sert la branche `main` (BUG-042).

type Environment = Readonly<Record<string, string | undefined>>;

/** Variables obligatoires, par nom de tâche (`JOBS` de `index.ts`). */
export const REQUIRED_ENV_BY_JOB: Readonly<Record<string, readonly string[]>> = {
  scheduled: ["BETTER_AUTH_SECRET"],
};

/** Erreur nommée : `run-job.mjs` journalise son nom et son message. */
export class MissingEnvironmentVariableError extends Error {
  constructor(readonly variableNames: readonly string[]) {
    super(
      `${variableNames.join(", ")} manque ou est vide : la tâche ne démarre pas (BUG-022 ; voir render.yaml, ` +
        `bloc rendo-recette-jobs).`,
    );
    this.name = "MissingEnvironmentVariableError";
  }
}

/** Tâches qui envoient des messages aux clients : contrôlées en production. */
const MESSAGE_SENDING_JOBS: readonly string[] = ["scheduled", "send-reminders"];

/** Réglages exigés en production pour envoyer (avec `WHATSAPP_MODE=real` et `VIDEO_VISIBLE=true`). */
export const PRODUCTION_REQUIRED_ENV = ["WHATSAPP_TOKEN", "WHATSAPP_PHONE_NUMBER_ID"] as const;

/** Réglages de production refusés, tous cités d'un coup, sans aucune valeur (ticket 028-a). */
export class ProductionJobConfigError extends Error {
  constructor(readonly variableNames: readonly string[]) {
    super(
      `configuration de production refusée, la tâche ne démarre pas (ticket 028-a). À corriger : ` +
        `${variableNames.join(", ")}. Attendu : WHATSAPP_MODE à « real », VIDEO_VISIBLE à « true », les autres remplis.`,
    );
    this.name = "ProductionJobConfigError";
  }
}

/** Marqueur de production absent alors que Render sert la branche `main` (BUG-042) : lui seul est nommé. */
export class MissingProductionMarkerError extends Error {
  constructor() {
    super(
      "configuration de production refusée, la tâche ne démarre pas (BUG-042). Marqueur de production absent : " +
        "SEARCH_INDEXING doit valoir « 1 ».",
    );
    this.name = "MissingProductionMarkerError";
  }
}

/** Production reconnue sans le marqueur, pour une tâche d'envoi : même règle que le site. */
function isProductionMarkerMissing(jobName: string, environment: Environment): boolean {
  return (
    environment.SEARCH_INDEXING !== "1" &&
    MESSAGE_SENDING_JOBS.includes(jobName) &&
    environment.RENDER === "true" &&
    environment.RENDER_GIT_BRANCH === "main"
  );
}

/** Réglages qui empêchent une tâche d'envoi de tourner en production ; vide hors production. */
function findProductionJobProblems(jobName: string, environment: Environment): string[] {
  if (environment.SEARCH_INDEXING !== "1" || !MESSAGE_SENDING_JOBS.includes(jobName)) return [];
  const problems: string[] = [];
  // Mêmes lectures que le code : espaces admis pour le mode (`readWhatsAppMode`), valeur exacte pour l'interrupteur.
  if (environment.WHATSAPP_MODE?.trim() !== "real") problems.push("WHATSAPP_MODE");
  problems.push(...PRODUCTION_REQUIRED_ENV.filter((name) => !environment[name]?.trim()));
  if (environment.VIDEO_VISIBLE !== "true") problems.push("VIDEO_VISIBLE");
  return problems;
}

/**
 * Lève `MissingEnvironmentVariableError` si une variable obligatoire de la tâche manque ou est vide ; en production,
 * `ProductionJobConfigError`, qui cite aussi les variables obligatoires manquantes, ou `MissingProductionMarkerError`
 * si le marqueur lui-même manque.
 */
export function assertJobEnvironment(jobName: string, environment: Environment = process.env): void {
  if (isProductionMarkerMissing(jobName, environment)) throw new MissingProductionMarkerError();
  const required = REQUIRED_ENV_BY_JOB[jobName] ?? [];
  const missing = required.filter((name) => !environment[name]?.trim());
  const productionProblems = findProductionJobProblems(jobName, environment);
  if (productionProblems.length > 0) {
    throw new ProductionJobConfigError([...missing, ...productionProblems]);
  }
  if (missing.length > 0) {
    throw new MissingEnvironmentVariableError(missing);
  }
}
