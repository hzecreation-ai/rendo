# BUG-022 — Tâche planifiée sans `BETTER_AUTH_SECRET` : les codes WhatsApp d'un compte effacé restent, sans erreur claire

- **Statut** : en revue
- **Gravité** : mineure (la tâche planifiée n'est pas encore active ; un code dure 5 minutes et la purge quotidienne l'efface)
- **Trouvé le** : 19/12/2026, par la QA du ticket 027-c (passe sur BUG-019 ; lecture de code, non reproduit sur Render)
- **Tickets liés** : BUG-019, 036, 027-c ; ticket « Passer la recette en payant » (activation de la tâche planifiée)
- **Branche** : `fix/BUG-022-tache-planifiee-cle-empreinte`

## Étapes pour reproduire
1. Activer le bloc `rendo-recette-jobs` de `render.yaml` sans la variable `BETTER_AUTH_SECRET` (oubli, ou `fromService` mal nommé).
2. Un professionnel demande la suppression de son compte avec un code WhatsApp en attente ; laisser passer `eraseDeletedAccounts`.

## Attendu
Un refus net et lisible dans le journal (« BUG-019 : `BETTER_AUTH_SECRET` manque »), ou une variable vérifiée au démarrage de la tâche.

## Obtenu
Deux cas, selon `NODE_ENV` (lecture de code) :
- **`NODE_ENV` absent** (le bloc commenté n'en pose pas) : `scripts/run-job.mjs` crée un serveur Vite, et Vite 8 met `process.env.NODE_ENV = "development"` quand il est vide (`resolveConfig`). `verificationIdentifierHasher` prend alors la clé locale **sans rien dire** : les empreintes ne correspondent pas, les codes du numéro restent (retour de BUG-019, en silence).
- **`NODE_ENV=production`** : l'erreur « BETTER_AUTH_SECRET n'est pas définie » est levée, mais `runScheduledPass` la journalise par `describeError`, qui ne garde que le nom : « Échec de l'effacement des comptes supprimés : Error. ». Et **aucun** compte n'est plus effacé (la variable manque à chaque passage), ce qui retarde le droit d'effacement.

## Piste
Dans `apps/jobs/src/erase-deleted-accounts.ts`, lire `BETTER_AUTH_SECRET` explicitement et, s'il manque hors test, lever une erreur nommée (ex. `name = "MissingAuthSecretError"`) que `describeError` rend lisible ; ou bien passer `NODE_ENV: "production"` dans le bloc de `render.yaml`. Test : `runScheduledPass` sans la variable → journal qui nomme la variable.

## Avis PO (19/12/2026, recette du 027-c)
- Ne bloque pas 027-z (la suppression du compte client tourne dans le site, pas dans la tâche planifiée).
- **Bloque l'activation de la tâche planifiée, donc la mise en production** : avec la clé absente et `NODE_ENV=production`, plus aucun compte professionnel n'est effacé, alors que `/suppression-compte` et la page Confidentialité promettent « tout est effacé dans l'heure » (S-059 ; droit d'effacement, S-016). À ajouter aux dépendances du ticket « Passer la recette en payant ».

## Correction
19/12/2026. Choix : **vérification au démarrage** de la tâche, plutôt que `NODE_ENV: "production"` dans `render.yaml` (qui laissait un message peu lisible et faisait échouer l'effacement à chaque passage, après l'envoi des rappels).
- Nouveau `apps/jobs/src/job-environment.ts` : `REQUIRED_ENV_BY_JOB` (variables obligatoires par tâche ; `scheduled` exige `BETTER_AUTH_SECRET`) et `assertJobEnvironment(jobName, env)`, qui lève `MissingEnvironmentVariableError` (erreur nommée) si une variable manque, est vide ou n'est faite que d'espaces. Le message nomme la variable, **jamais sa valeur** : « BETTER_AUTH_SECRET manque ou est vide : la tâche ne démarre pas (BUG-022 ; voir render.yaml, bloc rendo-recette-jobs). »
- `runJob` (`apps/jobs/src/index.ts`) l'appelle **avant** de lancer la tâche et avant d'ouvrir la base : ni rappels, ni effacement, ni purge ne tournent à moitié. `scripts/run-job.mjs` journalise déjà « Échec de la tâche « scheduled » : MissingEnvironmentVariableError : … » et sort avec le code 1 (signalé par Render).
- La règle vaut quel que soit `NODE_ENV` : plus de repli silencieux sur la clé locale dans la tâche planifiée (la clé locale de `verificationIdentifierHasher` ne sert plus qu'aux tests et au poste).
- `send-reminders` et `daily-purge` (lancées à la main, sans effacement de compte) n'exigent pas la variable.
- `render.yaml` (bloc commenté `rendo-recette-jobs`) : la variable y était déjà, reprise du site par `fromService` ; commentaire ajouté (obligatoire, refus au démarrage sinon). `docs/deploiement.md` : la ligne de « Passer la recette en payant » dit que BUG-022 est corrigé et que la variable doit rester dans le bloc ; `BETTER_AUTH_SECRET` ajoutée à la liste des variables de la tâche.

## Tests
- `apps/jobs/src/job-environment.test.ts` (7 tests) : variable absente, vide, faite d'espaces → `MissingEnvironmentVariableError` qui cite `BETTER_AUTH_SECRET` ; contre-épreuve : variable posée → démarrage ; `NODE_ENV=development` ne dispense pas ; `send-reminders` et `daily-purge` sans la variable → pas de refus ; `runJob("scheduled")` avec la variable vide → refus, la tâche n'est jamais appelée.
- Essai à la main : `BETTER_AUTH_SECRET= node scripts/run-job.mjs scheduled` (dans `apps/jobs`) → « Échec de la tâche « scheduled » : MissingEnvironmentVariableError : BETTER_AUTH_SECRET manque ou est vide : la tâche ne démarre pas (BUG-022 ; voir render.yaml, bloc rendo-recette-jobs). », code de sortie 1.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/jobs test` (ou `pnpm --filter @rdv/jobs test job-environment.test.ts`)
- À la main, depuis `apps/jobs` : `BETTER_AUTH_SECRET= node scripts/run-job.mjs scheduled` → message ci-dessus, code 1, rien n'est lu ni écrit en base.
- Sur l'appareil de test : sans objet. Non vérifié sur Render (la tâche planifiée n'y est pas encore active).

Points d'attention pour la revue : le contrôle est dans `runJob` (donc aussi pour `pnpm --filter @rdv/jobs job:scheduled` en local : `.env.local` doit contenir `BETTER_AUTH_SECRET`, ce que `.env.example` prévoit déjà) ; le test `runJob` remplace `JOBS.scheduled` par un espion le temps du test.

## Fichiers modifiés
- `apps/jobs/src/job-environment.ts` (nouveau)
- `apps/jobs/src/job-environment.test.ts` (nouveau)
- `apps/jobs/src/index.ts`
- `apps/jobs/src/erase-deleted-accounts.ts` (commentaire)
- `render.yaml` (commentaire du bloc `rendo-recette-jobs`)
- `docs/deploiement.md`
- `docs/tickets/BUG-022-tache-planifiee-sans-cle-empreinte.md`

## Revue + QA (JJ/MM/AAAA)
