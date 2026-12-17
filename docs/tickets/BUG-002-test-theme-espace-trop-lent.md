# BUG-002 — Le test e2e « nouveau compte : Argile dès P2, puis le thème enregistré » dépasse 30 s quand la machine est chargée

- **Statut** : corrigé — fusionné dans develop (2026-12-17, PR #46)
- **Gravité** : mineure (test instable, pas de défaut du produit)
- **Trouvé le** : 15/12/2026, par QA du ticket 009 (contre-vérification)
- **Tickets liés** : 032-b (test d'origine), 009
- **Branche** : `fix/BUG-002-test-theme-espace-trop-lent`

## Étapes pour reproduire
1. Lancer `E2E_PORT=3162 pnpm test:e2e` pendant que d'autres agents compilent ou testent (la suite prend alors 2,9 min au lieu de 1,6).
2. Regarder `e2e/tests/theme-du-professionnel.spec.ts`, « nouveau compte : Argile dès P2, puis le thème enregistré, quel qu'il soit ».

## Attendu
Le test passe quelle que soit la charge de la machine.

## Obtenu
Deux suites complètes de suite sur la branche `qa/009` : 1 puis 2 échecs (webkit-phone, puis chromium-desktop et webkit-phone), « Test timeout of 30000ms exceeded » pendant un `page.goto`. Le format qui passe met 29,5 s, juste sous la limite. Rejoué seul 5 × 4 formats : 20 sur 20 réussis (environ 8 s chacun). Le test n'a pas été modifié par le ticket 009. Pas rejoué sur `develop` (il aurait fallu reconstruire le site dans un autre worktree).

## Piste
Le test enchaîne une connexion, trois appels à `runSql` (`e2e/tests/helpers/database.ts`, qui lance à chaque fois `pnpm --filter @rdv/db exec prisma db execute` : plusieurs secondes par appel sous charge) et cinq navigations, sous la limite de 30 s par défaut. Correction possible : `test.slow()` pour ce test, ou faire les écritures en base par une seule connexion PostgreSQL ouverte une fois (client `pg`) au lieu d'un processus Prisma par requête. Cette deuxième piste accélère aussi tous les tests qui utilisent `runSql`.

## Correction
(17/12/2026, développeur)

**Cause** : chaque appel aux aides SQL des tests (`runSql`, `readJson`, et toutes les aides qui s'en servent :
`createProfessionalProfile`, `setProfessionalTheme`, `addAppointments`…) lançait
`pnpm --filter @rdv/db exec prisma db execute --stdin`, c'est-à-dire pnpm puis tout l'outil Prisma, qui cherche en
plus une mise à jour en ligne à chaque fois. Mesuré sur le poste au repos : 3,4 à 4,4 s par requête (`SELECT 1`),
bien plus sous charge. Le test visé en fait trois, d'où 16 à 17 s au repos et le dépassement des 30 s sous charge.

**Correction** (la cause, pas la limite : `test.slow()` n'a pas été ajouté, le test est inchangé) :
- Nouveau `e2e/tests/helpers/sql-runner.mjs` : petit processus Node qui lit la requête sur l'entrée standard, se
  connecte directement à PostgreSQL avec le pilote `pg` et rend en JSON les lignes de la dernière requête. Une
  erreur SQL fait sortir le processus en erreur avec le message de PostgreSQL. Environ 0,14 s par appel.
- Aucune nouvelle dépendance : `pg` est celui que le dépôt installe déjà pour `@rdv/db` (par `@prisma/adapter-pg`),
  retrouvé à partir de ce paquet (`createRequire`).
- `e2e/tests/helpers/database.ts` : `runSql` et `readJson` passent par cet exécuteur (fonction interne
  `querySql`, appel synchrone comme avant, donc aucun test à réécrire). `readJson` lit maintenant la valeur
  directement, au lieu de la faire passer par une erreur PostgreSQL (`RAISE EXCEPTION`) que `prisma db execute`
  était le seul moyen de lire. Comportement inchangé : même requête `coalesce(to_json(…))`, même résultat.
- Toutes les aides de `database.ts` en profitent : 15 fichiers de tests (hors captures) les utilisent, environ 170
  appels.

Pistes écartées : une connexion ouverte une fois par processus de test aurait demandé de rendre les aides
asynchrones (170 appels à réécrire) ou une astuce de blocage entre fils d'exécution ; le gain restant (0,14 s par
appel) ne le justifie pas. Regrouper les trois requêtes du test en une seule n'était plus utile.

**Point d'attention pour la revue** : `sql-runner.mjs` dépend de l'organisation des paquets de pnpm (`pg` trouvé à
côté de `@prisma/adapter-pg`). Si `@rdv/db` change de pilote un jour, cet exécuteur échouera au premier appel avec
un message clair (« Cannot find module 'pg' ») ; il faudra alors l'adapter.

## Tests
(17/12/2026, développeur, poste seul, `E2E_PORT=3440`)
- `pnpm install --frozen-lockfile` puis `pnpm check` : vert (format, lint, types, tests unitaires et d'intégration
  — 55 + 104 + 419 + 82 + 159 + 2 + 338 —, build).
- Test visé, `--repeat-each=3` sur les 4 projets (12 passages) :
  - **avant** (aide d'origine de `develop`) : 12 réussis, **16,4 à 17,4 s** chacun (36,2 s en tout) ;
  - **après** : 12 réussis, **3,7 à 4,2 s** chacun (14,3 s en tout).
- Les 15 fichiers de tests qui utilisent les aides SQL (hors captures), une fois sur les 8 projets : 1 101
  réussis, 198 sautés, 1 échec, en 8,4 min. L'échec : `vos-creneaux.spec.ts`, « « Retour » : P2 avec le profil
  rempli… », webkit-desktop, le bouton « Continuer » jamais « stable » pour le clic (étape d'écran, après les
  écritures en base, qui avaient réussi). Rejoué seul `--repeat-each=3` sur les 4 projets : 12 sur 12 réussis
  (15,3 s). Instabilité d'écran sous charge, sans lien avec cette correction ; à surveiller si elle revient.
- Suite de bout en bout complète : laissée à la CI (décision 43).

## Comment tester
- Test ciblé : `pnpm exec playwright test tests/theme-du-professionnel.spec.ts -g "nouveau compte" --repeat-each 5`, depuis `e2e/`, pendant une autre compilation.

## Fichiers modifiés
- `e2e/tests/helpers/sql-runner.mjs` (nouveau) : exécuteur SQL par connexion PostgreSQL directe.
- `e2e/tests/helpers/database.ts` : `runSql` et `readJson` passent par cet exécuteur.
- `docs/tickets/BUG-002-test-theme-espace-trop-lent.md` : cette fiche.

## Revue + QA (17/12/2026)

**Verdict : vert**. La cause est corrigée (plus de `prisma db execute` par requête) : le test visé passe en 3 s environ au lieu de 16 à 17 s, `readJson` rend exactement les mêmes valeurs, les erreurs remontent, aucune dépendance ajoutée.

### Suite complète
- Commande : `pnpm install --frozen-lockfile` puis `pnpm check` (vert : 55 + 104 + 419 + 82 + 159 + 2 + 338 tests, format, lint, types, build). Suite de bout en bout complète laissée à la CI (décision 43).
- Bout en bout, `E2E_PORT=3470`, 4 projets (chromium et webkit, téléphone et ordinateur) :
  - test visé (`theme-du-professionnel.spec.ts`, « nouveau compte… »), `--repeat-each=2` : 8 sur 8, **2,9 à 3,4 s** chacun ;
  - `agenda-jour.spec.ts` (le plus gros utilisateur des aides), `reserver-sans-compte.spec.ts` (`bookedAppointments`, donc `readJson`), `vos-creneaux.spec.ts`, `theme-du-professionnel.spec.ts`, `--repeat-each=2` : **474 réussis, 78 sautés, 0 échec**, 2,6 min.

### Critères (attendu de la fiche)
- Le test passe quelle que soit la charge : ✅ marge large (3 s pour une limite de 30 s) ; la cause, et non la limite, est traitée (pas de `test.slow()`).
- `readJson` inchangé : ✅ comparaison directe ancienne méthode (`prisma db execute` + `RAISE EXCEPTION`) / nouvelle, sur 7 valeurs (entier, `NULL`, texte avec apostrophe, guillemets, barre oblique inverse, arabe et « », `bigint`, objet JSON, tableau, `count(*)`) : identiques.

### Revue de code
`e2e/tests/helpers/sql-runner.mjs` et `database.ts` :
- Injection : le SQL vient des tests seulement, comme avant ; il passe par l'entrée standard et l'adresse par l'environnement, avec `execFileSync` sans interpréteur de commandes (plus sûr que l'ancien `execSync` d'une ligne de commande). Rien de nouveau ouvert.
- Erreurs : SQL faux → code 1, le test échoue avec le message de PostgreSQL (« relation … does not exist ») ; mot de passe faux, base absente, variable non posée → code 1 avec message. Un lot de plusieurs requêtes en erreur est annulé en entier (transaction implicite de PostgreSQL), vérifié.
- Connexion fermée : `client.end()` dans `finally` ; après plusieurs appels, `pg_stat_activity` ne montre que la connexion de la requête en cours.
- Dépendances : aucune (ni `package.json` ni fichier de verrouillage modifiés) ; `pg` retrouvé depuis `@prisma/adapter-pg` de `@rdv/db`, même organisation de pnpm en CI ; la CI e2e utilise la même adresse `rdv_e2e_<port>` sur `localhost:5433`. Preuve définitive : la CI de la PR.

Bloquant :
- (aucun)
Important :
- (aucun)
Mineur :
- Base injoignable (Docker arrêté) : `pg` lève une `AggregateError` au message vide, l'exécuteur écrivait « sql-runner : » sans rien. **Corrigé par la QA** (voir ci-dessous).
- Dépendance à l'organisation de pnpm (`pg` à côté de `@prisma/adapter-pg`) : bien signalée par le développeur ; échec clair au premier appel si `@rdv/db` change de pilote.
- Pas de test automatique propre à `sql-runner.mjs` (le dossier `e2e/` n'a pas de Vitest) : il est exercé par chaque test de bout en bout qui prépare la base.

### Petites corrections faites par la QA (commit séparé `c4aba31`)
- `sql-runner.mjs` : message lisible quand la base est injoignable (« sql-runner : ECONNREFUSED » au lieu de « sql-runner : »). Une ligne, vérifiée (base injoignable et SQL faux), lint et format verts.

### Contre-épreuves
- `process.exitCode = 1` retiré de l'exécuteur : `runSql` lève quand même une erreur (sortie vide → lecture JSON impossible) ; double protection, mais message moins clair. Annulée, `git status` sans changement de code.
- Avant / après mesuré par le développeur (16,4 à 17,4 s → 3,7 à 4,2 s) ; mesure QA après : 2,9 à 3,4 s.

### Échec isolé signalé dans `vos-creneaux.spec.ts` (« « Retour » : P2 avec le profil rempli… », webkit-desktop)
- Sur `develop` (worktree détaché à `a95aa5e`, `E2E_PORT=3471`) : ce test seul `--repeat-each=10` sur webkit-desktop → 20 sur 20 (les deux tests « Retour ») ; tout `vos-creneaux.spec.ts` `--repeat-each=3` sur les 4 projets → 330 réussis, 0 échec (4,3 min, contre environ 2,6 min pour 4 fichiers avec la correction).
- Sur la branche : même test seul `--repeat-each=10` → 20 sur 20 ; dans le lot de 4 fichiers → aucun échec.
- **Conclusion** : non reproduit, ni sur `develop` ni sur la branche. L'échec du développeur est un clic sur un bouton « pas stable » sous charge, après les écritures en base réussies : sans lien avec la correction. Pas de fiche de bug ouverte faute de reproduction ; à ouvrir s'il revient.

### Non vérifié
- Exécution en CI (à lire sur la PR #46 avant fusion) ; suite de bout en bout complète (laissée à la CI, décision 43).
- Comportement sous forte charge simultanée d'autres agents : non provoqué volontairement ; la marge (3 s pour 30 s) rend le dépassement très improbable.
