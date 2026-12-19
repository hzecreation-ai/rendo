// Variables d'environnement vérifiées au démarrage d'une tâche, avant tout travail (BUG-022).
//
// La tâche planifiée `scheduled` efface les comptes supprimés ; pour retrouver les codes WhatsApp en attente, elle
// recalcule leur empreinte avec `BETTER_AUTH_SECRET`, la **même** clé que le site (BUG-019). Sans elle, la clé
// locale serait prise en silence (Vite pose `NODE_ENV=development` quand il est vide) et les codes resteraient en
// base. La tâche refuse donc de démarrer : un message qui nomme la variable (jamais sa valeur), puis un code de
// sortie non nul (`scripts/run-job.mjs`), visible chez l'hébergeur. Aucune partie du passage ne tourne à moitié.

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

/** Lève `MissingEnvironmentVariableError` si une variable obligatoire de la tâche manque ou est vide. */
export function assertJobEnvironment(jobName: string, environment: Environment = process.env): void {
  const required = REQUIRED_ENV_BY_JOB[jobName] ?? [];
  const missing = required.filter((name) => !environment[name]?.trim());
  if (missing.length > 0) {
    throw new MissingEnvironmentVariableError(missing);
  }
}
