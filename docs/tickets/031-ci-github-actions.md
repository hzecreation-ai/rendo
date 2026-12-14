# Ticket 031 — Vérifications automatiques sur GitHub (intégration continue)

- **Statut** : en revue
- **Taille** : S
- **Étape** : 2 — Le code en ligne et premier essai sur ton téléphone
- **Ticket parent** : aucun
- **Dépendances** : 001 ; 030 (relecture faite et accord du porteur) ; dépôt GitHub privé créé par le porteur (décision 24) et premier envoi autorisé par lui ; réalisé par le `devops`
- **Besoins** : périmètre point 7 ; architecture parties 11, 12.1 ; ADR 001, 002
- **Recette PO** : sans objet
- **Branche** : `ci/031-ci-github-actions`

## Besoin (porteur)
« Je valide tout » (décision 17, architecture) ; « Public » (décision 20.1). Chaque changement doit être vérifié automatiquement avant d'être ajouté au produit. Ce travail faisait partie du ticket 001 ; il en est séparé parce qu'il dépend du dépôt distant (avis du PO du 2026-12-14).

## Objectif
À chaque demande de fusion (PR) et à chaque envoi sur `develop` et `main`, GitHub lance les mêmes vérifications que `pnpm check` et `pnpm test:e2e` ; une vérification rouge bloque la fusion.

## Critères d'acceptation
- [x] CA1 : `.github/workflows/ci.yml` : jobs `changes`, `check`, `integration` (service PostgreSQL 18), `e2e` (Playwright Chromium et WebKit), `build`, en parallèle après `changes` ; une modification de `docs/` seule saute les jobs de build et de test, et le résultat compte comme « sauté » (jamais « aucune vérification »).
- [x] CA2 : versions des actions vérifiées dans leur dépôt officiel le jour du ticket (date notée) et figées par leur empreinte (SHA) ; droits du jeton de CI réduits au minimum (`contents: read` par défaut).
- [x] CA3 : aucune clé ni secret nécessaire aux vérifications (les services externes passent par leurs faux) ; une PR venue d'une copie du dépôt (« fork ») ne reçoit aucun secret.
- [ ] CA4 : noms exacts des vérifications écrits dans `docs/deploiement.md` (le tech-lead les relit à chaque fusion) ; règle de protection de `develop` et `main` proposée au porteur (vérifications obligatoires), qu'il active lui-même.
- [ ] CA5 : une PR d'essai montre toutes les vérifications vertes ; une PR d'essai avec un test cassé montre la vérification rouge et la fusion bloquée ; captures ou liens notés.
- [ ] CA6 : `CLAUDE.md` (« Commandes exactes ») inchangé ou corrigé par le chef de projet d'après le rapport, si la CI révèle un écart avec les commandes locales.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : test cassé ; modification de `docs/` seule
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun.

## Hors périmètre
- Mesure Lighthouse de la page de réservation (ajoutée au ticket 014) et de la page de présentation (033).
- Fabrication de l'appli Android (`release.yml`, ticket 025) ; mise en ligne de la recette (005).

## Questions au porteur
Aucune (créer le dépôt et autoriser le premier envoi sont ses actions, après le ticket 030).

## Décisions
- 2026-12-14, architecte : ticket créé en séparant la CI du ticket 001, comme le proposait le PO. Le dépôt étant public, les minutes de vérification ne sont plus une contrainte (décision 20.1).

- 2026-12-14, devops : le dépôt est **privé** (décision 24, qui remplace la 20.1) : les minutes de CI sont limitées. La CI est donc sobre (filtre de chemins, annulation, caches, artefact seulement en cas d'échec, 3 jours) ; estimation et quota dans `docs/deploiement.md`, « Quotas GitHub ».
- 2026-12-14, devops : sur un dépôt privé, la **protection de branche** (qui bloque techniquement la fusion d'une PR rouge, CA4 et CA5) demande **GitHub Pro** (compte personnel) ou **Team** (organisation) ; elle n'existe pas avec GitHub Free. Choix à présenter au porteur.

## Réalisation (devops, 14/12/2026)

### Fichiers modifiés
- `.github/workflows/ci.yml` : jobs `changes`, `check`, `integration`, `build`, `e2e`, en parallèle après `changes` (CA1) ; actions figées par SHA, vérifiées le 2026-12-14 ; jeton `contents: read` (CA2) ; aucun secret, `pull_request` seulement (CA3).
- `.github/actions/preparer/action.yml` (nouveau) : préparation commune (pnpm de `packageManager`, Node de `.nvmrc`, cache des paquets, `pnpm install --frozen-lockfile`).
- `.github/workflows/release.yml` : seule correction de syntaxe YAML (ligne `run: echo "À ADAPTER : …"`, refusée par l'analyseur YAML : GitHub l'aurait signalé comme fichier de workflow invalide). Le reste reste au ticket 025.
- `docs/deploiement.md` : jobs, déclenchement, caches, artefacts, **noms exacts des vérifications** (CA4), versions des actions, protection de branche et réglages proposés au porteur, quotas et estimation.
- `docs/tests.md` : vérification de dérive schéma / migrations désormais en CI.

Correspondance avec les commandes de `CLAUDE.md` (CA6) : `check` = `pnpm format:check`, `pnpm lint`, `pnpm typecheck` ; `integration` = `pnpm test` ; `build` = `pnpm build` ; `e2e` = `pnpm exec playwright install chromium webkit` (depuis `e2e/`) puis `pnpm test:e2e`. Ensemble = `pnpm check` puis `pnpm test:e2e`. Ajouts propres à la CI, sans écart avec le poste : `pnpm exec playwright install-deps chromium webkit` (bibliothèques Linux des navigateurs), `pnpm store prune` (avant sauvegarde du cache), `pnpm db:deploy` + `prisma migrate diff … --exit-code` (dérive, `docs/tests.md`). **Aucune correction de `CLAUDE.md` nécessaire.**

### Comment tester
Fait en local le 14/12/2026 (worktree `rdv-pro-031`) :
- `actionlint` 1.7.12 (image Docker officielle `rhysd/actionlint:1.7.12`, avec shellcheck 0.11.0) sur tous les workflows : 0 erreur (avant la correction, `release.yml` était refusé).
- `pnpm install --frozen-lockfile` puis `pnpm check` : vert (format 1 s, lint 5 s, types 6 s, tests 12 s, build 6 s) ; `pnpm test:e2e` : 16 tests verts en 9 s.
- Job `integration` simulé : PostgreSQL 18.7 **neuf et séparé** (conteneur jetable sur le port 5544, `POSTGRES_DB=rdv_test`, arrêté ensuite ; la base partagée n'a pas été touchée), `TEST_DATABASE_URL` vers lui : `pnpm test` vert (bases jetables créées et supprimées) ; `pnpm db:deploy` puis `prisma migrate diff … --exit-code` : « No difference detected », code 0. Contre-épreuve : un champ ajouté à `Professional` dans `schema.prisma` → code 2 ; schéma remis en état.
- Jobs `build` et `e2e` simulés **sans `.env.local`** (cas de la CI) avec `CI=true` : `pnpm build` et `pnpm test:e2e` verts.
- Filtre de chemins rejoué en local sur des listes de fichiers : `docs/…` + `CLAUDE.md` + `CHANGELOG.md` → sauté ; `docs/…` + `.claude/settings.json` + `research_notes/…` → sauté ; `apps/web/README.md`, `package.json`, `pnpm-lock.yaml`, `.nvmrc`, `.prettierignore`, `.github/workflows/ci.yml` → tout construit.

Reste à faire sur GitHub (CA5, après accord du porteur pour l'envoi) : PR d'essai verte, PR d'essai avec un test cassé, PR d'essai « documentation seule » ; marche à suivre dans le rapport du devops au chef de projet, résultats à noter ici.

### Points d'attention pour la revue
- `pnpm test:e2e` reconstruit le site : `build` et `e2e` construisent chacun le site (≈ 2 min facturées de plus par run) ; gardé pour un signal clair par vérification (CA1). À retirer si le quota devient serré.
- Le job `e2e` n'a pas de base de données : inutile aujourd'hui (page d'accueil seule) ; à ajouter quand un test de bout en bout en aura besoin.
- Pas de cache du build Next.js (`.next/cache`) : gain faible aujourd'hui pour un cache de plus.
- `runs-on: ubuntu-24.04` figé (pas `ubuntu-latest`) : changement de machine décidé, pas subi.
- Estimation des durées à corriger avec les vrais temps des premiers runs (« Billable time »).
- CA4 : la protection de branche dépend de l'offre GitHub du porteur (décision ci-dessus). Sans elle, CA5 ne pourra montrer que la vérification rouge, pas le refus technique de fusion.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
