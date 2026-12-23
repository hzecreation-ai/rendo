# Ticket 057 — CI : tests de bout en bout plus rapides (12 parties équilibrées, site construit une fois)

- **Statut** : revue + QA verte, à fusionner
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
- [x] CA2 : **aucun test perdu** : `pnpm exec playwright test --list` (depuis `e2e/`) donne le même total avant et après (4992 tests dans 102 fichiers au commit `e0ed982`) ; `node scripts/split-tests.mjs --check 12` montre que les 12 parties réunies redonnent exactement cette liste (0 perdu, 0 en double) ; la somme des « passed » et « skipped » des parties sur la CI égale le total.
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
- 23/12/2026, chef de projet, après la revue + QA (réserve 1) : **CA1 accepté tel quel, tenu en médiane** (partie médiane ≈ 6 min 50 à 7 min ; la plus longue dépasse 8 min seulement quand le miroir apt est lent).
- 23/12/2026, chef de projet, après la revue + QA (réserves 2 et 3) : partie relancée après l'expiration de l'artefact → arrêt immédiat avec « relancer tous les jobs », rétention portée à 3 jours ; `split-tests.mjs --check` dans `build-e2e`.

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
3. **Site construit une fois** : nouveau job « e2e build du site » (`pnpm --filter @rdv/web build:e2e`), artefact `site-e2e` (`apps/web/.next` sans son cache, gardé 3 jours depuis la correction de la revue, 1 jour avant). Les parties n'attendent pas ce job pour démarrer : elles préparent leur machine pendant qu'il tourne, puis téléchargent l'artefact dès qu'il existe (contrôle toutes les 5 s, arrêt immédiat si le build échoue). Elles lancent ensuite `pnpm test:e2e` avec `E2E_SKIP_BUILD=1`.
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
| après, idem, commit de la fiche (51416077634) | 12 | 5 min 37 / 9 min 23 (bibliothèques système : 2 min 32) | ≈ 6 min 57 | 9 min 44 |
| après, idem (51418203202) | 12 | jusqu'à 9 min 39 ; **partie 6/12 rouge** (test instable, ci-dessous), verte à la relance (5 min 07 de tests) | — | — |
| après, idem (51422284686) | 12 | 5 min 13 / **7 min 34** | ≈ 6 min 50 | **7 min 52** |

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

### Corrections après la revue + QA (devops, 23/12/2026)
1. **Artefact expiré** (réserve 2) : l'étape « Attendre le site construit » ne compte que les artefacts `site-e2e` non expirés. Si `e2e build du site` est vert mais qu'aucun artefact n'est disponible après 15 s de grâce, la partie s'arrête aussitôt : « Artefact du site expiré (gardé 3 jours) : relancer tous les jobs (Re-run all jobs), pas seulement les jobs en échec. » (ou « absent » s'il n'y en a jamais eu). Rétention passée de 1 à 3 jours. Règle de relance écrite dans `docs/deploiement.md`, « Artefacts ». Expression `jq` essayée sur l'API : `1 0` pour le run 51422284686 (artefact disponible), `0 0` pour un run sans artefact.
2. **Découpage complet vérifié sur la CI** (réserve 3) : étape « Découpage complet des tests de bout en bout » dans `build-e2e`, après l'envoi de l'artefact (`split-tests.mjs --check "$E2E_PARTIES"`). Nouvelle variable de workflow `E2E_PARTIES: "12"` ; chaque partie s'arrête si la matrice n'a pas ce nombre de parties.
3. Médianes corrigées : 6 min 57 (51416077634) et 6 min 50 (51422284686).
4. `actionlint` : seuls les deux avertissements SC2034 déjà présents.

**Run de vérification** (51428252403, commit `5240e64`) : **vert du premier coup**, 18 vérifications `pass` et `captures-022c` sautée. Parties de 5 min 41 à 8 min 57, médiane ≈ 6 min 32, **attente totale 9 min 10**. Le job `e2e build du site` dure 1 min 15 (52 s avant), à cause de l'étape « Découpage complet » qui donne « Liste complète : 5040 tests ; perdus : 0 ; en double : 0 ». Cette étape passe après l'envoi de l'artefact : les parties reçoivent toujours le site sans attente.

## Revue + QA (23/12/2026)

**Verdict : vert** (aucun bloquant). Aucun test perdu, garde de chaque partie et agrégateur `e2e` corrects, artefact sans secret. Deux réserves à trancher par le chef de projet : le CA1 n'est tenu qu'en médiane (point « Important » 1), et la relance d'une partie après un jour n'est ni gérée ni documentée (point « Important » 2).

Worktree `rdv-pro-057-qa`, branche `qa/057` partie de `9b3d5da`.

### Suite complète
- `pnpm check` : vert. Prettier conforme, lint et types sans erreur, tests : racine 94, i18n 219, domain 580, integrations 166, db 335, web 1241, jobs 56 (2691 tests, 0 échec), build réussi.
- `pnpm test:e2e` complet : **non relancé en local**, à la demande du chef de projet. Le ticket ne touche à aucun test ni au code du site (`git diff origin/develop...HEAD -- e2e/tests e2e/playwright.config.ts apps packages` vide). Ce sont les six runs CI de la PR #113 qui font foi (voir CA2).
- actionlint 1.7.7 (image Docker) : seulement les deux SC2034 (`attente`) des boucles LiveKit, déjà présents tels quels sur `develop`. La variable `attente` de la nouvelle boucle sert, elle.

### Critères d'acceptation
- CA1 : ⚠️ **tenu en médiane, pas à la lettre**. Durées relues par `gh run view <id> --json jobs` : toutes celles de la fiche sont exactes à la seconde (parties la plus courte et la plus longue, attente totale des runs 51398413831, 51400340785 au 1er essai, 51409248225, 51411495842, 51413645396, 51416077634 et 51422284686). Deux médianes sont arrondies un peu haut : 6 min 57 et non 7 min 05 (51416077634), 6 min 50 et non 6 min 55 (51422284686). Le critère demande « 8 min ou moins pour la plus longue, sur au moins deux runs verts » : **un seul run** le tient (51422284686, 7 min 34). Les autres vont de 8 min 23 à 9 min 39. Le gain réel est net : attente d'une PR de 19 à 26 min avant, 7 min 52 à 9 min 44 après.
- CA2 : ✅ `playwright test --list` donne 5040 tests dans 104 fichiers (merge-base `09cf6e2`). `node scripts/split-tests.mjs --check 12` donne 12 × 420, « perdus : 0 ; en double : 0 ». Contre-vérification **indépendante du script** : les 12 fichiers `--part N/12`, relus par `playwright test --list --test-list=…`, réunis et triés, sont identiques à `--list` (5040 = 5040, aucun doublon). Sur la CI (journaux complets des runs 51413645396 et 51422284686) : 3299 réussis + 1741 sautés = 5040, avec « Vérifié : Playwright retient exactement ces 420 tests » dans les 12 parties.
- CA3 : ✅ par lecture et par simulation. `e2e` dépend de `changes`, `build-e2e` et `e2e-partie` et n'est vert que si les deux résultats valent `success`. Une partie rouge, annulée ou sautée la fait passer au rouge. Build rouge ou artefact absent : l'étape d'attente de chaque partie échoue (voir les contre-épreuves), donc les parties échouent aussi.
- CA4 : ✅ un seul `build:e2e` par run. Les 12 parties affichent « Site reçu après 0 s » et aucune ne reconstruit le site (runs 51413645396 et 51422284686). Cohérence avec les 4 serveurs : la seule variable lue au build, `next.config.ts`, prend `LIVEKIT_URL` et `CSP_ALLOWS_LOCAL_VIDEO_SERVER`. `LIVEKIT_URL` n'était posée ni dans l'ancien build fait dans chaque partie, ni dans le nouveau : aucun `env` au niveau du job, aucun `GITHUB_ENV`. Le build est donc le même qu'avant. Dans l'artefact téléchargé, la CSP contient bien `ws://127.0.0.1:*`.
- CA5 : ✅ en local, `E2E_SKIP_BUILD=1 pnpm test:e2e` sans build donne le message clair et le code 1. Le script lancé sans la variable fait `build:e2e`. Avec `E2E_SKIP_BUILD=1 E2E_PORT=3175` sur `adresse-inconnue.spec.ts` (chromium-phone) : « build sauté », 18 réussis, 1 sauté, `BUILD_ID` inchangé. `--test-list` traverse bien les deux `pnpm` : la partie 1 compte 420 tests. Le cas est documenté dans `deploiement.md`.
- CA6 : ✅ délais 15 min par partie, 10 min pour l'attente, 15 min pour le build. `format:check`, `lint` et actionlint sont conformes (voir plus haut).

### Conditions de vérification
Sans objet (rien de visible).

### Revue de code
Sécurité : ✅ pas de `pull_request_target`. Les permissions restent minimales : `actions: read` en plus sur les seules parties, pour lire les artefacts du run. `upload-artifact` est figé par le même SHA que l'existant. Aucun `${{ }}` dans les `run:` : `REPO`, `RUN_ID` et `GH_TOKEN` passent par `env`. Une partie ne télécharge que l'artefact de **son** run : une PR venue d'une copie ne peut pas en glisser un dans un autre run. Artefact `site-e2e` public, fouillé (run 51422284686, 126 Mo) : aucun `.env`, aucune clé ni aucun jeton (les seules correspondances viennent du base64 du WASM de Prisma), `config.env` vide, seulement des chemins `/home/runner/...`. Aucun secret n'est lu par le workflow, donc aucun ne peut s'y trouver.

Bloquant :
- (aucun)

Important :
1. **CA1** : à accepter tel quel (médiane) ou à ajuster par le chef de projet ou le porteur. Le devops l'a signalé lui-même dans la fiche. Ce n'est pas un défaut du code.
2. `ci.yml`, étape « Attendre le site construit », et `deploiement.md`, « Artefacts » : **relance d'une partie plus d'un jour après le run**. *Re-run failed jobs* ne relance pas `e2e build du site`, qui est vert, et l'artefact (gardé 1 jour) a expiré. Selon que l'API liste encore l'artefact expiré ou non, la partie retente le téléchargement, ou attend un build déjà vert (cas `completed success` accepté par le `case`). Dans les deux cas, elle tourne environ 9 à 10 min puis échoue avec « Site construit non reçu… voir le job « e2e build du site » », alors que ce job est vert. Correction proposée : quand le build est `completed success` sans artefact téléchargeable, échouer tout de suite avec « artefact expiré (plus d'un jour) : relancer tout le run (Re-run all jobs) » ; et écrire cette règle dans `deploiement.md`. Autre solution : passer la rétention à 3 jours, comme les rapports.

Mineur :
3. `split-tests.mjs --check` ne tourne pas sur la CI. Chaque partie vérifie seulement **sa** liste. L'union complète repose sur le modulo de `pickPart` et sur une liste `--list` identique sur les 12 machines (vrai aujourd'hui : même configuration, aucun test généré selon la machine). Le lancer dans `build-e2e`, en environ 30 s et en parallèle de la préparation des parties, fermerait ce point.
4. Pas de `needs` sur le build : si les 20 machines simultanées du plan gratuit sont prises par des parties (plusieurs PR en même temps) pendant que `build-e2e` attend une machine, ces parties échouent au bout de 9 min. Le cas est improbable (`build-e2e` est déclaré avant les parties) et l'échec reste clair.
5. La branche a pris du retard sur `develop` (PR #112 fusionnée : `compte-client-*.spec.ts`, `helpers/client-login.ts`). Il faut faire `git merge develop` avant la fusion. `git merge-tree` ne montre aucun conflit.

### Petites corrections faites par la QA (commit séparé `b90134f`)
- Fiche, CA2 : « les 10 parties réunies » corrigé en « les 12 parties ».
- `deploiement.md`, « Durée de la CI (ticket 057) » : « 3 runs verts… 8 min 43 au dernier run » remplacé par « six runs… 7 min 52 à 9 min 44 ».

### Tests ajoutés par la QA
- Aucun test automatique (CI seulement). Cas CI-P01 à CI-P08 ajoutés dans `docs/tests.md`, partie 6.2, ainsi que la commande « sans reconstruire ».

### Contre-épreuves
- `split-tests.mjs --part 3/12` avec une ligne altérée dans la liste écrite : Playwright **ignore en silence** une ligne qui ne correspond à rien. La garde affiche alors « non retenu : … » puis « Playwright retient 419 tests au lieu de 420 », code 1. Annulé, `git diff` vide.
- `pickPart` qui saute l'indice 7 : `--check 12` affiche « perdus : 1 », avec le test cité, code 1. Annulé, `git diff` vide.
- Boucle « Attendre le site construit » extraite du YAML, faux `gh`, 3 tours au lieu de 110 :
  - build `completed failure`, `cancelled` ou `skipped` : `::error::` « a fini sans site », code 1, au 1er tour ;
  - `in_progress` ou `completed success` sans artefact : `::error::` « non reçu », code 1 ;
  - artefact présent : « Site reçu après 0 s », code 0 ;
  - téléchargement en échec : code 1.

### Test instable `etat-des-rappels.spec.ts:322` → **BUG-027**
Vrai défaut de **test**, sans lien avec le découpage. La barre du bas de P6 est collante à 40 em de haut. Juste après la police à 200 %, elle l'est encore, le temps que `ResizeObserver` et React la décollent (20 em). Le test mesure sans attendre. Le mécanisme est reproduit en local par une sonde (mesure dans la même tâche après hydratation : lien y = 452 à 608 sur le `h1` à y = 145 à 505), et la capture du rapport CI le confirme. Le test lui-même ne se reproduit pas en local : 200 répétitions vertes. Fiche : `docs/tickets/BUG-027-e2e-police-200-barre-collante-mesuree-trop-tot.md`. Pas de test reproducteur désactivé : le défaut est une course, et la sonde est décrite dans la fiche.

### Non vérifié
- `pnpm test:e2e` complet en local (les six runs CI en tiennent lieu).
- Relance d'une partie après l'expiration de l'artefact, et forme exacte de l'échec (artefact expiré encore listé ou non) : impossible à provoquer à la demande.
- Comportement réel de la CI quand le build échoue : simulé avec un faux `gh`, pas provoqué sur GitHub (il aurait fallu pousser).
- Essai sur appareil : sans objet.

## Recette PO (JJ/MM/AAAA)
Sans objet.

## PR
