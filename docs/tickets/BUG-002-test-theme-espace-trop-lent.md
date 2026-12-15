# BUG-002 — Le test e2e « nouveau compte : Argile dès P2, puis le thème enregistré » dépasse 30 s quand la machine est chargée

- **Statut** : à corriger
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

## Tests

## Comment tester
- Test ciblé : `pnpm exec playwright test tests/theme-du-professionnel.spec.ts -g "nouveau compte" --repeat-each 5`, depuis `e2e/`, pendant une autre compilation.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
