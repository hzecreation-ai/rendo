# Build, CI et déploiement

> Tenu par l'agent `devops`. Comptes, clés et mots de passe restent gérés par le porteur uniquement.

## Builder et tester en local
**Prérequis d'environnement (OBLIGATOIRE)** : Node **24.24.0** (LTS), pnpm **10.22.0**, Docker 28 (Docker Desktop démarré pour les tests d'intégration et `pnpm dev`). Identique à `CLAUDE.md` ; confirmé au ticket 001 (2026-12-14). `package.json` impose ces deux versions (`engines`, `packageManager`) et `.npmrc` (`engine-strict=true`) refuse l'installation avec une autre version de Node ; `.nvmrc` donne la version de Node aux outils qui la lisent.

### Installer Node 24.24.0 sur le poste (action du porteur, avant le ticket 001)
L'outil d'installation de Windows (`winget`) ne propose que la 24.22.3 (vérifié le 2026-12-14) : on prend l'installateur officiel.
1. Télécharger `https://nodejs.org/dist/v24.24.0/node-v24.24.0-x64.msi` (site officiel de Node).
2. Facultatif, pour vérifier que le fichier est intact : `Get-FileHash $env:USERPROFILE\Downloads\node-v24.24.0-x64.msi` doit donner `50F26AD6F4EDF20C2E85800D344ADDC9C8173B174C2920CB926D4514282622C6` (empreinte publiée par nodejs.org, relevée le 2026-12-14).
3. Double-cliquer le fichier et accepter les choix proposés. Il remplace Node 22 au même endroit (`C:\Program Files\nodejs`). Kerozen n'utilise pas Node : il n'est pas touché.
4. Fermer et rouvrir le terminal, puis vérifier : `node --version` doit afficher `v24.24.0`, et `pnpm --version` `10.22.0` (pnpm est déjà installé et reste en place).

Commandes (vérifiées au ticket 001, 2026-12-14 ; identiques à `CLAUDE.md`), à lancer à la racine du dépôt :

```bash
# installer (fichier de verrouillage respecté à la lettre ; génère aussi le client Prisma)
pnpm install --frozen-lockfile
# navigateurs des tests de bout en bout (une fois par poste)
pnpm exec playwright install chromium webkit      # depuis le dossier e2e/
# base PostgreSQL 18 locale (port 5433 du poste ; crée aussi la base rdv_test des tests)
docker compose up -d db
# suite complète (= ce que lancera la CI) : mise en forme, lint, types, tests unitaires et d'intégration, build
pnpm check
pnpm test:e2e                                     # reconstruit le site puis lance Playwright (port 3100)
# corriger la mise en forme
pnpm format
# tests d'un seul module / d'un seul fichier
pnpm --filter @rdv/domain test
pnpm --filter @rdv/domain test time-zone.test.ts   # sans « -- » : pnpm le transmettrait tel quel et Vitest ignorerait le filtre
# lancer le produit en local (DATABASE_URL lue dans .env.local à la racine)
pnpm db:migrate
pnpm dev                                          # http://localhost:3000
# build de livraison (web)
pnpm build
```

Détail des scripts :
- `pnpm check` = `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build`.
- `pnpm test` lance les tests du dépôt (règles d'architecture, `tests/`) puis ceux de chaque paquet. Les tests `*.int.test.ts` ont besoin de la base locale (`docker compose up -d db`) : sans elle, ils échouent (ils ne sont jamais sautés en silence). Adresse de la base de test : variable `TEST_DATABASE_URL`, par défaut la base `rdv_test` du conteneur.
- `pnpm --filter @rdv/domain test` mesure aussi la couverture (seuil : 90 % des lignes).
- `pnpm test:e2e` : Chromium et WebKit, formats téléphone (Pixel 7, iPhone 15) et ordinateur. Port changeable par la variable `E2E_PORT` si deux worktrees lancent leurs tests en même temps.
- `pnpm db:migrate` = `prisma migrate dev` ; `pnpm db:deploy` = `prisma migrate deploy` (mise en ligne) ; `pnpm db:generate` regénère le client Prisma.
- Le service `db` a un nom de projet fixe (`rdv-pro`) : tous les worktrees partagent le même conteneur et le même volume. Jamais de `docker compose down -v`.

## Installer sur l'appareil de test
<!-- À REMPLIR : pas à pas, sans numéro de série ni identifiant personnel. -->

## Autorisations des agents (`.claude/settings.json`)
Les agents qui tournent en arrière-plan **ne peuvent pas répondre à une demande d'autorisation** : une commande non autorisée est simplement refusée (commit impossible, build impossible). Le fichier `.claude/settings.json` du dépôt autorise donc dès le premier jour les commandes courantes (git en lecture et commit, worktrees, `gh pr checks/view`, commande de build), demande confirmation pour ce qui sort du poste (`git push`, `gh pr create/merge`, `gh repo`) et interdit le reste (push forcé, `git stash`, lecture des fichiers de secrets). À tenir à jour quand les commandes changent.

**Mis en place par le porteur le 2026-12-14**, avant le ticket 001. Par rapport au fichier du kit, il :
- remplace la ligne d'exemple `<commande de build du projet>` par les commandes du projet (`pnpm install`, `check`, `format`, `lint`, `typecheck`, `test`, `test:e2e`, `build`, `dev`, `db:*`, `--filter`, Playwright, `docker compose up -d db`, `ps`, `logs`) et par le tableau des tickets ;
- demande confirmation pour ajouter, retirer ou mettre à jour une bibliothèque (`pnpm add`, `remove`, `update`) ;
- interdit d'effacer la base locale partagée entre agents (`docker compose down -v`, `docker volume rm`).

Ce fichier règle ce que les agents peuvent faire sans demander : il est modifié par le porteur, pas par un agent. Si les commandes réelles du ticket 001 diffèrent, le chef de projet propose au porteur les ajouts nécessaires.


## Intégration continue (GitHub Actions)
Fichiers : `.github/workflows/ci.yml` et `.github/actions/preparer/action.yml` (préparation commune : pnpm, Node, cache des paquets, `pnpm install --frozen-lockfile`). Mis en place au ticket 031 (2026-12-14).

La CI lance **exactement** les commandes de `CLAUDE.md` (« Suite complète » = `pnpm check` puis `pnpm test:e2e`), réparties en jobs parallèles pour finir plus vite. Versions d'outils lues dans le dépôt, comme en local : Node dans `.nvmrc` (24.24.0), pnpm dans `packageManager` de `package.json` (10.22.0), PostgreSQL 18.7 (même image que `docker-compose.yml`). Machine : `ubuntu-24.04` (figée, pour que les bibliothèques des navigateurs ne changent pas sans prévenir).

### Jobs
Tous partent en même temps, après `changes`.

| Job (= nom de la vérification) | Ce qu'il fait | Commandes |
|---|---|---|
| `changes` | Décide si le code doit être vérifié (filtre de chemins) | appel à l'API GitHub, aucun outil installé |
| `check` | Mise en forme, lint, types ; écrit le cache des paquets | `pnpm format:check`, `pnpm lint`, `pnpm typecheck` |
| `integration` | Tests unitaires et d'intégration sur un PostgreSQL 18.7 neuf ; migrations conformes au schéma | `pnpm test` ; `pnpm db:deploy` puis `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code` |
| `build` | Build de livraison du site | `pnpm build` |
| `e2e` | Playwright, Chromium et WebKit, téléphone et ordinateur | `pnpm exec playwright install chromium webkit` et `install-deps` (depuis `e2e/`), `pnpm test:e2e` |

- **Base de test en CI** : un service PostgreSQL 18.7 propre au job `integration`, créé vide à chaque run et détruit à la fin, publié sur le port 5433 comme en local (`TEST_DATABASE_URL=postgresql://rdv:rdv@localhost:5433/rdv_test`). Son utilisateur peut créer des bases (bases jetables du ticket 002). Ces identifiants ne protègent rien : ce ne sont pas des secrets.
- **Dérive schéma / migrations** (`docs/tests.md`, partie 5) : une modification de `schema.prisma` sans la migration qui va avec fait échouer `integration` (code 2 de Prisma ; vérifié par contre-épreuve le 2026-12-14).
- **Doublon assumé** : `pnpm test:e2e` reconstruit le site, comme `build`. Garder les deux jobs coûte environ 2 minutes par run mais sépare clairement « le site ne se construit pas » de « un parcours est cassé » (critère du ticket 031).
- **Quand les tests de bout en bout auront besoin de la base** (tickets 008 et suivants) : ajouter au job `e2e` le même service PostgreSQL que `integration`.
- Aucun secret n'est lu (les services externes passent par leurs faux). Jeton GitHub en lecture seule (`contents: read`) ; seul `changes` lit aussi la liste des fichiers d'une PR (`pull-requests: read`). Une PR venue d'une copie du dépôt (fork) reçoit un jeton en lecture seule et aucun secret ; ne jamais remplacer `pull_request` par `pull_request_target`.

### Déclenchement
- **Pull request** : à chaque push sur la branche de la PR ; un nouveau push annule le run en cours de la même PR. Un push sur une branche de travail **sans PR** ne lance rien (pas de doublon).
- **Push sur `develop` et `main`** (en pratique, la fusion d'une PR) : ces runs ne sont pas annulés et **écrivent les caches** relus par les PR.
- **À la demande** : Actions > CI > *Run workflow* (construit toujours tout).
- **Filtre de chemins** : si seuls `docs/`, `research_notes/`, `.claude/` ou des `*.md` à la racine changent, `check`, `integration`, `build` et `e2e` sont **sautés** (comptés comme réussis : la PR reste fusionnable). Tout autre fichier (code, `package.json`, `pnpm-lock.yaml`, `.github/`, `.nvmrc`, `README.md` d'un sous-dossier…) lance tout. En cas de doute (erreur d'API, nouvelle branche, plus de 300 fichiers), tout est construit.
- Pourquoi pas `paths-ignore` : un workflow non déclenché laisse ses vérifications « en attente », ce qui bloque la fusion si une protection de branche les exige.

### Caches
Restaurés par tous les runs ; **écrits seulement sur push `main`/`develop`** (une PR relit les caches de sa branche cible). Stockés à part des artefacts (10 Go par dépôt, gratuits ; un cache non relu depuis 7 jours est effacé par GitHub).

| Cache | Contenu | Clé | Écrit par | Lu par |
|---|---|---|---|---|
| Paquets pnpm | magasin de pnpm (`pnpm store path`) | OS + version de Node + empreinte de `pnpm-lock.yaml` (repli sur le cache le plus proche) | job `check`, push `main`/`develop`, si la clé a changé (après `pnpm store prune`) | les 4 jobs |
| Navigateurs Playwright | `~/.cache/ms-playwright` (Chromium, WebKit) | OS + version de `@playwright/test` (`e2e/package.json`) | job `e2e`, push `main`/`develop`, si la version a changé | `e2e` |

Les bibliothèques système des navigateurs (`install-deps`) sont réinstallées à chaque run : elles ne se mettent pas en cache simplement.

### Artefacts
Un seul : `rapport-e2e` (rapport Playwright et traces), publié **seulement si `e2e` échoue**, gardé **3 jours**. Les autres jobs n'en publient pas : leur journal suffit à lire un échec.

### Vérifications à attendre avant une fusion
Noms exacts (workflow `CI`), tels qu'affichés par `gh pr checks N` et dans la protection de branche :
- `changes`
- `check`
- `integration`
- `build`
- `e2e`

Attendre avec `gh pr checks N --watch`, puis relire la liste complète : **les cinq** doivent être présentes et `pass`, ou `skipping` pour les quatre dernières quand la PR ne touche que la documentation (`changes` est alors `pass`). **Jamais de fusion sur « aucune vérification signalée »**, ni s'il en manque une.

Si une vérification est rouge : ouvrir le run (lien dans `gh pr checks`), lire l'étape en échec ; pour `e2e`, télécharger l'artefact `rapport-e2e`. Rejouer en local la même commande (tableau des jobs) avant d'accuser le ticket.

### Protection des branches `develop` et `main` (réglage du porteur)
Une « protection de branche » est une règle de GitHub qui **refuse techniquement** la fusion d'une PR tant que les vérifications ne sont pas vertes. Sans elle, une CI rouge reste visible mais n'empêche pas de cliquer sur « Merge » : seule la règle d'équipe (les 4 conditions de `docs/git-workflow.md`) protège alors `develop`.

**Disponibilité** (documentation « GitHub's plans », relevée le 2026-12-14) : le dépôt est **public** depuis le 2026-12-14 (décision 32) : la protection de branche est donc **disponible avec GitHub Free**, sans abonnement (décision 30 : rester gratuit). Si le dépôt redevenait privé, elle demanderait **GitHub Pro** (compte personnel, 4 $/mois) ou **GitHub Team** (organisation).

Réglages proposés (Settings > Branches > *Add classic branch protection rule*, ou Settings > Rules > *Rulesets* ; une règle pour `develop`, la même pour `main`) :
- **Exiger une PR avant de fusionner** : oui ; **nombre d'approbations : 0** (le porteur est le seul compte : GitHub n'accepte pas qu'on approuve sa propre PR ; la revue est tracée dans le ticket).
- **Exiger que les vérifications passent** : oui, avec `changes`, `check`, `integration`, `build`, `e2e` (workflow `CI`, source « GitHub Actions »). Elles n'apparaissent dans la liste qu'après un premier run.
- **Exiger une branche à jour avant la fusion** : **non** (chaque mise à jour relancerait toute la CI : minutes en plus ; la règle d'équipe impose déjà `git merge develop` avant la PR).
- **Interdire les push forcés** et **interdire la suppression de la branche** : oui.
- **Ne pas permettre de contourner ces règles** (« Do not allow bypassing », y compris les administrateurs) : oui.
- **Historique linéaire** : non (le projet fusionne avec des commits de fusion, jamais en squash ni rebase).

### Réglages du dépôt à faire par le porteur
1. **Branche par défaut → `develop`** : Settings > General > *Default branch* > icône des deux flèches > `develop` > *Update*. Effets : les PR visent `develop` par défaut ; les caches de CI écrits sur `develop` sont relus par toutes les PR.
2. **Rétention des artefacts et journaux : 7 jours** : Settings > Actions > General > *Artifact and log retention* (au lieu de 90 jours).
3. **Actions autorisées** : Settings > Actions > General > *Actions permissions* : « Allow … and select non-…, actions and reusable workflows », cocher « Allow actions created by GitHub », et ajouter `pnpm/action-setup@*` dans la liste ; cocher aussi « Require actions to be pinned to a full-length commit SHA » si l'option est proposée.
4. **Droits du jeton** : Settings > Actions > General > *Workflow permissions* : « Read repository contents and packages permissions » (lecture seule), et laisser décochée l'autorisation de créer ou approuver des PR.
5. **PR venues d'une copie (fork)** : sur un dépôt public, n'importe qui peut proposer une PR depuis sa copie, et la CI la vérifie (jeton en lecture seule, aucun secret). Settings > Actions > General > *Approval for running fork pull request workflows from contributors* : choisir « **Require approval for all external contributors** » (le porteur valide d'un clic avant que la CI d'un inconnu ne tourne).
6. **Budget** : Settings (du compte) > Billing and licensing > *Budgets and alerts* : garder un budget Actions à **0 $** (filet de sécurité : rien n'est jamais facturé, même si le dépôt redevient privé) et une alerte à 75 %.
7. **Protection de `develop` et `main`** (disponible depuis que le dépôt est public) : voir ci-dessus.

### Versions des actions
Vérifiées dans le dépôt officiel de chaque action le **2026-12-14** (ticket 031) et **figées par SHA de commit** (version en commentaire) dans `ci.yml` et `.github/actions/preparer/action.yml` :

| Action | Version | SHA |
|---|---|---|
| `actions/checkout` | v7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` |
| `actions/setup-node` | v7.2.0 | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` |
| `pnpm/action-setup` | v6.1.1 | `73e46992e05b19abd31f2f3c20e0e7370d762115` |
| `actions/cache/restore`, `actions/cache/save` | v6.1.0 | `55cc8345863c7cc4c66a329aec7e433d2d1c52a9` |
| `actions/upload-artifact` | v7.0.2 | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` |

Pour mettre à jour : `git ls-remote --tags https://github.com/<propriétaire>/<action>.git` (prendre la ligne `^{}` si elle existe : c'est le commit visé par une étiquette annotée), remplacer le SHA et le commentaire, puis vérifier la syntaxe :

```bash
# depuis la racine du dépôt (Docker Desktop démarré) ; image officielle d'actionlint, version figée
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W 2>/dev/null || pwd):/repo" -w /repo rhysd/actionlint:1.7.12
```

`release.yml` : ses actions seront figées par SHA au ticket 025 (build Android), avec les mêmes versions.

## Quotas GitHub
Le dépôt est **public** depuis le 2026-12-14 (décision 32, qui remplace le « privé pour l'instant » de la décision 24). Sur un dépôt public, les **minutes de CI sur les machines standards sont gratuites et sans plafond**, et le stockage des artefacts n'est pas décompté : le run vert de la PR #1 affiche **0 minute facturée** (« Billable time », relevé le 2026-12-14). Restent les limites techniques : 10 Go de caches par dépôt, et des délais maximaux par job (`timeout-minutes`).

Conséquences d'un dépôt public pour la CI : les journaux des runs sont **visibles de tous** (n'y afficher aucune donnée personnelle ni secret ; aujourd'hui la CI n'en lit aucun) ; une PR venue d'une copie (fork) peut lancer la CI (réglage 5 ci-dessus).

Les règles de sobriété ci-dessous restent utiles (attente plus courte, CI prête si le dépôt redevenait privé). Le reste de cette partie ne vaut **que pour un dépôt privé** : quota mensuel de calcul et de stockage d'artefacts ; une fois épuisé, la CI s'arrête (ou devient payante si le porteur a fixé un budget) et plus aucune PR ne peut être vérifiée.

**Quota d'un dépôt privé** (documentation GitHub, « GitHub Actions billing » et « Actions runner pricing », relevée le 2026-12-14) : le quota s'exprime en dollars de calcul inclus par mois. Machine Linux 2 cœurs : 0,006 $ la minute ; **chaque job est arrondi à la minute supérieure**.

| Offre du compte propriétaire | Calcul inclus / mois | ≈ minutes Linux | Stockage d'artefacts |
|---|---|---|---|
| GitHub Free | 12 $ | ≈ 2 000 | 500 Mo |
| GitHub Pro (compte personnel) | 18 $ | ≈ 3 000 | 1 Go |
| GitHub Team (organisation) | 18 $ | ≈ 3 000 | 2 Go |

**Estimation d'un run** (machine de la CI à 2 cœurs, environ 2 à 3 fois plus lente que le poste ; mesuré en local le 2026-12-14 : `pnpm check` environ 30 s, `pnpm test:e2e` environ 10 s, installation 20 s) :

| Job | Durée estimée (caches chauds) | Minutes facturées |
|---|---|---|
| `changes` | 10 à 20 s | 1 |
| `check` | 1 min 30 à 2 min | 2 |
| `integration` | 2 à 2 min 30 (démarrage de PostgreSQL compris) | 3 |
| `build` | 1 min 30 à 2 min | 2 |
| `e2e` | 3 min 30 à 4 min 30 (bibliothèques des navigateurs, build, tests) | 5 |
| **Run complet** | **4 à 5 min d'attente** (jobs en parallèle) | **≈ 13** |
| Run « documentation seule » | 15 s | 1 |

Premier run, ou après un changement de `pnpm-lock.yaml` ou de version de Playwright : 2 à 3 minutes de plus (caches à refaire).

**Durées réelles** (run vert de la PR #1, 2026-12-14, caches **froids** : aucun cache n'existait encore sur `develop`) : `changes` 9 s, `check` 39 s, `integration` 53 s, `build` 27 s, `e2e` 2 min 31 s (dont 1 min 34 s pour les bibliothèques système des navigateurs, `install-deps`, non gardées en cache) ; **run complet : 2 min 49 s d'attente**. Sur un dépôt privé, cela ferait ≈ **7 minutes facturées** (1 + 1 + 1 + 1 + 3, chaque job arrondi à la minute), soit environ la moitié de l'estimation ci-dessus, qui reste une borne haute.

**Ce que permettrait le quota gratuit d'un dépôt privé** (GitHub Free, ≈ 2 000 min) : environ **150 runs complets par mois**. Une PR fusionnée coûte au moins 2 runs (celui de la PR, puis celui du push sur `develop`), plus un par nouvel envoi sur la PR (un run annulé est facturé pour le temps déjà passé) : compter **environ 3 runs, soit ≈ 40 minutes, par PR**, donc **≈ 50 PR par mois** (≈ 75 avec GitHub Pro). Au-delà, regrouper des tickets déjà verts (`integration/vagueN`, accord du porteur) ou éviter les envois inutiles sur une PR ouverte.

Règles de sobriété appliquées par `ci.yml` :
- **Filtre de chemins** : une PR de documentation seule coûte 1 minute.
- **Annulation** du run d'une PR dépassé par un nouvel envoi.
- **Caches** des paquets et des navigateurs (écrits seulement sur `main`/`develop`).
- **Artefacts seulement en cas d'échec** (`rapport-e2e`), **rétention 3 jours** au lieu de 90 par défaut.
- **Délais maximaux** par job (5 à 20 minutes) : un job bloqué ne vide pas le quota.

À surveiller (dépôt privé seulement) : Settings > Billing and plans (ou « Billing and licensing » > Usage) : minutes consommées dans le mois. Si le stockage d'artefacts approche du quota : supprimer les anciens artefacts (onglet Actions, run concerné, « Artifacts », icône corbeille).

## Versions
<!-- À REMPLIR : où se règle le numéro de version, règle d'incrément. Notes de version : CHANGELOG.md. -->

## Publication
### Build de livraison
`.github/workflows/release.yml` : lancé **à la main** (Actions > Release > Run workflow), build signé avec les secrets de CI, résultat publié en artefact gardé peu de temps. Aucun envoi automatique vers une boutique : le porteur télécharge et publie lui-même.

### Signature : secrets attendus
<!-- Noms des secrets de CI, jamais leurs valeurs. Exemple : SIGNING_KEY_BASE64, SIGNING_KEY_PASSWORD. -->

### Procédure pas à pas

### Actions réservées au porteur (dans l'ordre)
1. Créer les comptes (dépôt, boutique, services).
2. Régler le dépôt GitHub (branche par défaut, rétention, actions autorisées, budget, protection des branches) : liste dans « Réglages du dépôt à faire par le porteur » ci-dessus.
3. Autoriser chaque envoi (`git push`), ouverture et fusion de PR.
4. Créer et garder la clé de signature ; renseigner les secrets de CI.
5. Lancer le build de livraison et publier.

## Points à trancher
