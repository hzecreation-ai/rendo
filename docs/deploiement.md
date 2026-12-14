# Build, CI et déploiement

> Tenu par l'agent `devops`. Comptes, clés et mots de passe restent gérés par le porteur uniquement.

## Builder et tester en local
**Prérequis d'environnement (OBLIGATOIRE)** : <!-- À REMPLIR : version exacte de chaque outil (ex. « JDK 21 », « Node 22.x »)
et variables d'environnement à poser. Identique à CLAUDE.md. -->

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
