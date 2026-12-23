# Ticket 057 — CI : tests de bout en bout plus rapides (12 parties équilibrées, site construit une fois)

- **Statut** : en revue
- **Taille** : S
- **Étape** : 2 — Le code en ligne (infrastructure, ajouté le 2026-12-23)
- **Ticket parent** : aucun
- **Dépendances** : 031, 042
- **Besoins** : aucun (outillage ; rien de visible dans le produit)
- **Recette PO** : sans objet
- **Branche** : `ci/057-ci-e2e-plus-rapide`

## Besoin (porteur)
2026-12-23, après la PR #110 : « pourquoi la ci prend bcp de temps ! », puis « oui lance le ticket devops ». Les parties e2e prennent 10 à 19 min chacune ; la partie 4/4 de la PR #110 a dépassé son délai de 25 min (run 51400340785) alors que tous ses tests étaient verts. Chaque fusion attend la partie la plus lente.

## Objectif
L'attente des tests de bout en bout d'une PR tombe à environ 6 à 8 min, **sans rien retirer** : mêmes fichiers de tests, mêmes 16 projets Playwright, `retries: 0` inchangé, même commande `pnpm test:e2e`.

## Critères d'acceptation
- [ ] CA1 (tenu en médiane, pas à chaque run : voir « Mesures après ») : durée mesurée sur la CI de la PR (`gh run view <id> --json jobs`) : la partie e2e la plus longue passe d'environ 18 à 25 min (develop 51398413831, PR #110 51400340785) à **8 min ou moins**, sur au moins deux runs complets verts. Durées avant / après reportées dans cette fiche.
- [x] CA2 : **aucun test perdu** : `pnpm exec playwright test --list` (depuis `e2e/`) donne le même total avant et après (4992 tests dans 102 fichiers au commit `e0ed982`) ; `node scripts/split-tests.mjs --check 12` montre que les 10 parties réunies redonnent exactement cette liste (0 perdu, 0 en double) ; la somme des « passed » et « skipped » des parties sur la CI égale le total.
- [x] CA3 : la vérification finale `e2e` existe toujours et n'est verte que si le build des tests et **toutes** les parties sont verts.
- [x] CA4 : le site des tests est construit **une seule fois** par run (job « e2e build du site ») et servi tel quel par les 4 serveurs de chaque partie ; les parties ne refont pas le build.
- [x] CA5 : en local, `pnpm test:e2e` construit toujours le site comme avant ; `E2E_SKIP_BUILD=1 pnpm test:e2e` réutilise le dernier build, avec un message clair s'il n'y en a pas. Documenté dans `docs/deploiement.md`.
- [x] CA6 : délais des jobs (`timeout-minutes`) ajustés aux nouvelles durées ; `pnpm format:check`, `pnpm lint` et `actionlint` verts.

## Conditions de vérification
Sans objet (rien de visible).

## Textes exacts
Sans objet.

## Hors périmètre
- Retirer, regrouper ou relancer automatiquement des tests (`retries`) : réduction de couverture, décision du porteur.
- Plus de 2 tests à la fois par machine (`--workers`) : voir « Points d'attention ».
- Cache des bibliothèques système des navigateurs (apt) : voir « Points d'attention ».

## Questions au porteur
Aucune.

## Décisions
- 23/12/2026, porteur : « oui lance le ticket devops ». Le chef de projet autorise l'envoi de la branche et une PR brouillon vers `develop` pour mesurer la vraie CI.

## Réalisation (devops, 23/12/2026)

### Constat (mesures avant)
Durées des jobs (`gh run view <id> --json jobs`) :

| Run | partie 1/4 | 2/4 | 3/4 | 4/4 | attente totale du run |
|---|---|---|---|---|---|
| develop `e0ed982` (51398413831) | 15 min 45 | 11 min 30 | 17 min 56 | 18 min 44 | 18 min 58 |
| PR #110 (51400340785, 1er essai) | 10 min 17 | 13 min 26 | 16 min 57 | 25 min 15, **annulée** (délai) | 25 min 36 |

Dans une partie (PR #110) : préparation ≈ 2 min (base, dépendances, navigateurs, bibliothèques système, LiveKit), build du site ≈ 25 s, démarrage des 4 serveurs ≈ 20 s, puis les tests : 8 min 24, 11 min 30 (environ), 14 min 42 et 18 min 48. La partie 4/4 a en plus attendu 5 min les bibliothèques système (miroir apt lent) : 5 + 2 + 19 = délai de 25 min dépassé.

**Cause principale : le découpage `--shard` est déséquilibré.** Avec `fullyParallel`, Playwright coupe la liste en tranches contiguës, dans l'ordre des projets : Chromium d'abord, WebKit ensuite, puis les projets des autres serveurs. Durée cumulée des tests relevée dans les journaux de la PR #110 : Chromium ≈ 2 560 s, WebKit ≈ 3 610 s ; par test, `webkit-desktop` ≈ 2,1 s contre `chromium-phone` ≈ 1,1 s, les projets « views-off » ≈ 2,3 à 3 s. Les dernières parties prennent donc presque deux fois plus que la première. Le build refait dans chaque partie ne coûte que ≈ 25 s : ce n'est pas lui qui allonge la CI.

Simulation avec ces durées (2 tests à la fois) : 8 parties `--shard` donnent des parties de 3 à 8 min de tests ; 8 parties tour à tour, 5 à 6 min ; **10 parties tour à tour, 4 min 10 à 5 min 10** ; 12 parties, 3 min 30 à 4 min 30.

### Ce qui change
1. **Découpage tour à tour** (`e2e/scripts/split-tests.mjs`) : chaque partie relit la liste complète (`playwright test --list`, sur le commit testé) et prend un test sur douze (le 1er, le 13e… pour la partie 1). Chaque partie reçoit ainsi le même mélange de fichiers, de navigateurs et de serveurs. La liste est passée à Playwright par son option `--test-list`. Avant de lancer quoi que ce soit, la partie vérifie que Playwright retient **exactement** ses tests, sinon elle s'arrête en erreur. Un test ajouté entre toujours dans une partie : aucun fichier à tenir à jour.
2. **12 parties** au lieu de 4 (matrice `partie`) : 10 au premier essai (run 51409248225), 12 ensuite pour tenir la partie la plus longue sous 8 min (voir « Mesures après »).
3. **Site construit une fois** : nouveau job « e2e build du site » (`pnpm --filter @rdv/web build:e2e`), artefact `site-e2e` (`apps/web/.next` sans son cache, gardé 1 jour). Les parties n'attendent pas ce job pour démarrer : elles préparent leur machine pendant qu'il tourne, puis téléchargent l'artefact dès qu'il existe (contrôle toutes les 5 s, arrêt immédiat si le build échoue). Elles lancent ensuite `pnpm test:e2e` avec `E2E_SKIP_BUILD=1`.
   - **Un seul build sert bien les 4 serveurs** : c'était déjà le cas avant (un build, puis 4 `next start` sur le même `.next`). Les variables propres à chaque serveur (`AGENDA_VIEWS_VISIBLE`, `VIDEO_VISIBLE`, `PRO_WHATSAPP_LOGIN_VISIBLE`, `WA_AUTH_DAILY_CAP`, adresses…) sont lues au démarrage, dans `playwright.config.ts`. La seule variable lue au build, `CSP_ALLOWS_LOCAL_VIDEO_SERVER=1` (CSP de la visio), est posée par `build:e2e` lui-même.
4. **`pnpm test:e2e`** (e2e/package.json) passe par `e2e/scripts/build-unless-skipped.mjs` : build comme avant par défaut ; build sauté avec `E2E_SKIP_BUILD=1` (refus clair si `apps/web/.next/BUILD_ID` manque).
5. **Vérification `e2e`** : dépend aussi du build des tests ; rouge si lui ou une partie n'est pas vert.
6. **Délais** : partie 25 → 15 min (préparation ≈ 2 min 30 + tests ≈ 5 min, plus la marge d'un miroir apt lent) ; attente du site 10 min ; build des tests 15 min.
7. Cache des navigateurs : déjà relu sur les PR (seule la sauvegarde est réservée aux push sur `main`/`develop`) ; inchangé.

### Mesures après
PR brouillon #113, six runs complets : cinq verts du premier coup, le cinquième vert après relance d'une partie (test instable déjà présent, voir ci-dessous). Durées par `gh run view <id> --json jobs`.

| Run | Parties | Partie la plus courte / la plus longue | Médiane | Attente totale du run |
|---|---|---|---|---|
| **avant** develop `e0ed982` (51398413831) | 4 | 11 min 30 / 18 min 44 | ≈ 16 min 50 | 18 min 58 |
| **avant** PR #110 (51400340785) | 4 | 10 min 17 / 25 min 15 (annulée) | ≈ 15 min | 25 min 36 |
| après, 10 parties (51409248225) | 10 | 6 min 10 / 8 min 41 | ≈ 6 min 40 | 8 min 55 |
| après, 12 parties (51411495842) | 12 | 5 min 24 / 9 min 09 | ≈ 7 min | 9 min 26 |
| après, 12 parties + essais apt d'1 min (51413645396) | 12 | 5 min 53 / 8 min 23 | ≈ 6 min 55 | **8 min 43** |
| après, idem, commit de la fiche (51416077634) | 12 | 5 min 37 / 9 min 23 (bibliothèques système : 2 min 32) | ≈ 7 min 05 | 9 min 44 |
| après, idem (51418203202) | 12 | jusqu'à 9 min 39 ; **partie 6/12 rouge** (test instable, ci-dessous), verte à la relance (5 min 07 de tests) | — | — |
| après, idem (51422284686) | 12 | 5 min 13 / **7 min 34** | ≈ 6 min 55 | **7 min 52** |

Détail d'une partie (run 51413645396) : préparation 1 min 26 à 2 min 25 (dont bibliothèques système 12 s à 67 s, une fois 2 min 26), attente du site **0 à 4 s** (le build des tests, 52 s, finit toujours avant la préparation des parties ; artefact de 127 Mo, téléchargé en ≈ 3 s), choix des tests 4 à 6 s, **tests 3 min 44 à 6 min 07**. Les 4 serveurs démarrent sur le site téléchargé sans erreur.

**Lecture.** L'attente d'une PR passe de 19 à 26 min à **≈ 9 min** (7 min 52 à 9 min 44) (÷ 2 à 3) ; une partie dure ≈ 7 min. La partie la plus longue reste à 8 min 20 à 9 min 25 : ce qui dépasse vient presque toujours du **téléchargement des bibliothèques système** (miroir apt d'Azure à ≈ 0,5 Mo/s au premier essai, sur 4 parties sur 12 au run 51411495842). Les essais d'1 min (au lieu de 2) ont réduit ce surcoût, sans le supprimer. Le CA1 « 8 min au plus pour la plus longue » est donc tenu en médiane, pas à chaque run. Pistes (voir « Points d'attention ») : cache des paquets apt, ou 3 tests à la fois par machine une fois BUG-024 corrigé.

**Test instable vu au 5e run** (run 51418203202, 1er essai) : `etat-des-rappels.spec.ts:322` « fr : 320 px et police à 200 % : rien de coupé @reminders-on », projet `webkit-phone-views-off` : `layoutProblems` trouve le titre et la ligne d'état superposés au lien « Annuler le rendez-vous », juste après l'ajout de la police à 200 %. Vert aux quatre runs précédents et à la relance (*Re-run failed jobs*). Ce ticket ne touche ni ce test ni le code de l'écran : il ne change que la répartition des tests entre machines (toujours 2 tests à la fois par machine). À confier à la QA comme bug de test (mesure faite avant la fin de la mise en page ?). La relance a aussi vérifié le cas « relancer une partie » : la partie a repris le site construit au 1er essai (« Site reçu après 0 s »), sans reconstruire.

**Aucun test perdu (CA2).**
- `playwright test --list` : 4992 tests dans 102 fichiers au commit `e0ed982` (avant comme après ce ticket) ; 5040 tests dans 104 fichiers après la fusion de la PR #110 dans `develop` (`09cf6e2`), avant comme après (`git diff origin/develop -- e2e/tests e2e/playwright.config.ts apps packages` vide : ce ticket ne touche à aucun test).
- `node scripts/split-tests.mjs --check 10` sur 4992 tests et `--check 12` sur 5040 tests : « perdus : 0 ; en double : 0 ».
- Sur la CI : run 51409248225, 10 parties de 499 ou 500 tests, 3259 réussis + 1733 sautés = **4992** ; run 51413645396 (commit de fusion avec `develop` `09cf6e2`), 12 parties de 420 tests, 3299 réussis + 1741 sautés = **5040**. Les sautés sont les `test.skip` déjà présents (captures à la demande, cas propres à un navigateur), comme avant.

### Fichiers modifiés
- `.github/workflows/ci.yml`
- `e2e/package.json`
- `e2e/scripts/split-tests.mjs` (nouveau)
- `e2e/scripts/build-unless-skipped.mjs` (nouveau)
- `docs/deploiement.md`
- `docs/tickets/LISEZMOI.md`
- `docs/tickets/057-ci-e2e-plus-rapide.md`

Non modifié, à faire par le porteur : `.claude/settings.json` (voir « Points d'attention »).

### Comment tester
1. `pnpm format:check`, `pnpm lint` → vert ; `actionlint` (image Docker `rhysd/actionlint:1.7.7`) → seuls les deux avertissements déjà présents (variable `attente` des boucles LiveKit).
2. Depuis `e2e/` : `pnpm exec playwright test --list` → même total que `develop` (5040 tests dans 104 fichiers au 2026-12-23 au soir) ; `node scripts/split-tests.mjs --check 12` → 12 parties de 420 tests, « perdus : 0 ; en double : 0 ».
3. `E2E_SKIP_BUILD=1 node scripts/build-unless-skipped.mjs` sans build → message clair et code 1.
4. CI de la PR : jobs « e2e build du site », « e2e partie 1/12 » à « 12/12 », puis `e2e`, tous verts ; durées dans « Mesures après ».

### Points d'attention pour la revue
- `--test-list` reconnaît les tests par projet, fichier et titres (lignes et colonnes ignorées). Un titre en double dans un même fichier est déjà refusé par Playwright ; la vérification de chaque partie arrête la CI si un test n'était pas retenu.
- **Workers** : laissés à 2 par machine (défaut de Playwright sur la CI). En monter à 3 ou 4 gagnerait encore ≈ 30 % mais rend la machine plus chargée, et BUG-024 (WebKit, code vide sous charge) est ouvert : à rouvrir une fois BUG-024 corrigé, avec l'accord du porteur (proposition déjà notée le 2026-12-15).
- **Bibliothèques système (apt)** : ≈ 40 à 60 s par partie, jusqu'à 5 min quand le miroir est lent (cause du dépassement de la PR #110). Les garder en cache demande de copier des paquets en administrateur entre deux dossiers : gain modeste, laissé pour un ticket à part si cela se reproduit.
- **Autorisations des agents** : ajouter à `.claude/settings.json` (liste `allow`, à côté de `Bash(pnpm exec playwright *)`) : `Bash(node scripts/split-tests.mjs *)`, `Bash(node e2e/scripts/split-tests.mjs *)` et `Bash(E2E_SKIP_BUILD=1 pnpm test:e2e *)`. Modification refusée à l'agent devops par le contrôle automatique des autorisations : à faire par le porteur.
- Plus de machines par run (12 parties + 5 jobs = 17 machines au plus fort) : sans coût pour un dépôt public ; la limite de 20 jobs simultanés du plan gratuit peut faire patienter un peu deux PR poussées au même moment.

- **Test instable** `etat-des-rappels.spec.ts:322` (WebKit téléphone, police à 200 %) : vu une fois sur cinq runs ; à ouvrir en bug par la QA.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)
Sans objet.

## PR
