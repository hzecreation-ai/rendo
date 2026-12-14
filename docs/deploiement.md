# Build, CI et déploiement

> Tenu par l'agent `devops`. Comptes, clés et mots de passe restent gérés par le porteur uniquement.

## Builder et tester en local
**Prérequis d'environnement (OBLIGATOIRE)** : Node **24.24.0** (LTS), pnpm **10.22.0**, Docker 28. Identique à `CLAUDE.md` ; confirmé ou corrigé au ticket 001.

### Installer Node 24.24.0 sur le poste (action du porteur, avant le ticket 001)
L'outil d'installation de Windows (`winget`) ne propose que la 24.22.3 (vérifié le 2026-12-14) : on prend l'installateur officiel.
1. Télécharger `https://nodejs.org/dist/v24.24.0/node-v24.24.0-x64.msi` (site officiel de Node).
2. Facultatif, pour vérifier que le fichier est intact : `Get-FileHash $env:USERPROFILE\Downloads\node-v24.24.0-x64.msi` doit donner `50F26AD6F4EDF20C2E85800D344ADDC9C8173B174C2920CB926D4514282622C6` (empreinte publiée par nodejs.org, relevée le 2026-12-14).
3. Double-cliquer le fichier et accepter les choix proposés. Il remplace Node 22 au même endroit (`C:\Program Files\nodejs`). Kerozen n'utilise pas Node : il n'est pas touché.
4. Fermer et rouvrir le terminal, puis vérifier : `node --version` doit afficher `v24.24.0`, et `pnpm --version` `10.22.0` (pnpm est déjà installé et reste en place).

```bash
# À REMPLIR : commandes identiques à celles de CLAUDE.md
# suite complète (= ce que lance la CI)
# corriger la mise en forme
# installer sur l'appareil de test
# build de livraison
```

## Installer sur l'appareil de test
<!-- À REMPLIR : pas à pas, sans numéro de série ni identifiant personnel. -->

## Autorisations des agents (`.claude/settings.json`)
Les agents qui tournent en arrière-plan **ne peuvent pas répondre à une demande d'autorisation** : une commande non autorisée est simplement refusée (commit impossible, build impossible). Le fichier `.claude/settings.json` du dépôt autorise donc dès le premier jour les commandes courantes (git en lecture et commit, worktrees, `gh pr checks/view`, commande de build), demande confirmation pour ce qui sort du poste (`git push`, `gh pr create/merge`, `gh repo`) et interdit le reste (push forcé, `git stash`, lecture des fichiers de secrets). À tenir à jour quand les commandes changent.

**Proposition du 2026-12-14, avant le ticket 001** : `docs/proposition-settings.json`. Par rapport au fichier actuel, elle :
- remplace la ligne d'exemple `<commande de build du projet>` par les commandes du projet (`pnpm install`, `check`, `format`, `lint`, `typecheck`, `test`, `test:e2e`, `build`, `dev`, `db:*`, `--filter`, Playwright, `docker compose up -d db`, `ps`, `logs`) et par le tableau des tickets ;
- demande confirmation pour ajouter, retirer ou mettre à jour une bibliothèque (`pnpm add`, `remove`, `update`) ;
- interdit d'effacer la base locale partagée entre agents (`docker compose down -v`, `docker volume rm`).

Ce fichier règle ce que les agents peuvent faire sans demander : **c'est le porteur qui le met en place**, pas un agent. Après relecture, depuis la racine du dépôt :
`Copy-Item docs\proposition-settings.json .claude\settings.json`
puis le chef de projet enregistre le changement et supprime la proposition. Le ticket 001 complète la liste si les commandes réelles diffèrent.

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
