# BUG-002 — Le test e2e « nouveau compte : Argile dès P2, puis le thème enregistré » dépasse 30 s quand la machine est chargée

- **Statut** : en revue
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

## Revue + QA (JJ/MM/AAAA)
