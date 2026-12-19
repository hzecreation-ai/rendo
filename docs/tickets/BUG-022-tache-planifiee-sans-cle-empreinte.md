# BUG-022 — Tâche planifiée sans `BETTER_AUTH_SECRET` : les codes WhatsApp d'un compte effacé restent, sans erreur claire

- **Statut** : à corriger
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

## Tests

## Comment tester
- Test ciblé : `pnpm --filter @rdv/jobs test`
- Sur l'appareil de test : sans objet.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
