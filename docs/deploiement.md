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
Fichier : `.github/workflows/ci.yml`.

### Jobs
1. `changes` (« Filtrer les chemins ») : décide si le code doit être construit.
2. `build` : suite complète. Rapports publiés en artefact **seulement en cas d'échec**.
<!-- À ADAPTER : séparer tôt les jobs longs (ex. build de livraison, tests lents) en jobs parallèles :
     une CI qui passe de 10 à 25 minutes ralentit chaque fusion. -->

### Déclenchement
- **Pull request** : à chaque push ; un nouveau push annule le run en cours de la même PR.
- **Push sur `develop` et `main`** (en pratique, la fusion d'une PR) : ces runs ne sont pas annulés et **écrivent le cache** relu par les PR.
- **À la demande** : Actions > CI > *Run workflow*.
- **Filtre de chemins** : si seuls `docs/` ou des `*.md` à la racine changent, `build` est **sauté** (compté comme réussi, la PR reste fusionnable). En cas de doute, tout est construit.
- Pourquoi pas `paths-ignore` : un workflow non déclenché laisse ses vérifications « en attente », ce qui bloque la fusion si une protection de branche les exige.

### Caches
| Cache | Contenu | Écrit par | Lu par |
|---|---|---|---|
| | | push `main`/`develop` | PR |

### Vérifications à attendre avant une fusion
<!-- À REMPLIR : noms exacts des vérifications de CI. -->
- `Filtrer les chemins`
- `build`

Attendre avec `gh pr checks N --watch`, puis relire la liste complète : chacune doit être `pass` ou `skipping`. **Jamais de fusion sur « aucune vérification signalée ».**

### Versions des actions
- Au premier ticket CI : vérifier la dernière version majeure de chaque action (dépôt officiel de l'action) et mettre à jour `ci.yml`.
- `release.yml` : actions **figées par SHA de commit** (avec la version en commentaire), car ce workflow manipule les secrets de signature.

## Quotas GitHub
Un dépôt **privé** a un quota mensuel de minutes de CI et de stockage d'artefacts ; une fois épuisé, la CI s'arrête et plus aucune PR ne peut être vérifiée.
- **Artefacts seulement en cas d'échec** (rapports) ou à la demande ; jamais à chaque run.
- **Rétention courte** : 3 à 7 jours (`retention-days`), au lieu des 90 jours par défaut.
- **Purge** des anciens artefacts si le stockage approche du quota (Settings > Actions, ou suppression par l'API).
- **Filtre de chemins** : une PR de documentation seule ne lance pas le build.
- Un dépôt **public** a des minutes de CI gratuites sur les runners standards : à proposer au porteur si le code peut être public (attention alors à ne jamais rien publier de sensible, même dans l'historique).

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
2. Créer et garder la clé de signature ; renseigner les secrets de CI.
3. Lancer le build de livraison et publier.

## Points à trancher
