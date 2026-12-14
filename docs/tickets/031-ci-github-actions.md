# Ticket 031 — Vérifications automatiques sur GitHub (intégration continue)

- **Statut** : PR approuvée par le tech-lead, en attente de l'accord du porteur pour la fusion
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
- [x] CA6 : `CLAUDE.md` (« Commandes exactes ») inchangé ou corrigé par le chef de projet d'après le rapport, si la CI révèle un écart avec les commandes locales.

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
- 2026-12-14, QA : depuis la décision 32, le dépôt est **public**. Les minutes de CI sont gratuites, et la protection de branche est disponible avec GitHub Free (décision 30 respectée). Les deux décisions devops ci-dessus ne valent plus que si le dépôt redevenait privé. `docs/deploiement.md` a été mis à jour.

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

## Revue + QA (14/12/2026)

**Verdict : vert**. La CI fait exactement la suite de `CLAUDE.md`, sobre et sûre (actions figées par SHA, jeton en lecture seule, aucun secret) ; elle est verte sur GitHub et sait passer au rouge. Seul reste le blocage *technique* de la fusion (CA4/CA5), qui dépend d'un réglage du porteur, désormais possible gratuitement puisque le dépôt est public.

### Suite complète
- Commandes : `pnpm install --frozen-lockfile`, `pnpm check`, puis `E2E_PORT=3131 pnpm test:e2e` (worktree `rdv-pro-031-qa`, commit `e874510`, base locale partagée).
- Résultat : vert. Tests du dépôt 30 ; `@rdv/domain` 171 ; `@rdv/db` 79 + 1 ignoré (`BUG-001`, déjà connu) ; `apps/web` 16 ; build réussi ; bout en bout 16/16 (Chromium et WebKit). 0 échec.
- Sur GitHub, même commit `e874510` : run [49355202001](https://github.com/hzecreation-ai/rendo/actions/runs/49355202001) vert.

### Critères d'acceptation
- CA1 : ✅ par lecture et par les runs. Cinq jobs ; `check`, `integration` (service `postgres:18.7`), `build`, `e2e` (Chromium + WebKit) partent ensemble après `changes` (même heure de départ, 18:06:58). Filtre de chemins au niveau des jobs (pas de `paths-ignore`), donc les jobs sont « sautés », jamais absents. Script du filtre rejoué en local avec un faux `gh` : docs + `CLAUDE.md` → sauté ; `docs/` + `.claude/` + `research_notes/` → sauté ; `apps/web/README.md`, `package.json`, `.github/…`, `docs/` + `schema.prisma`, liste vide, nouvelle branche, plus de 300 fichiers, erreur d'API → tout construit. Le garde-fou « si `changes` échoue, tout tourne quand même » est prouvé sur GitHub : à la tentative 1 des deux runs (dépôt encore privé, facturation bloquée), `changes` a échoué et les quatre autres jobs ont quand même été lancés.
- CA2 : ✅ par lecture. Les 5 actions sont figées par SHA de 40 caractères. **Les 5 SHA ont été vérifiés** avec `git ls-remote` dans le dépôt officiel le 14/12/2026 : `actions/checkout` v7.0.1 `3d3c42e…`, `actions/setup-node` v7.2.0 `8fccf15…`, `pnpm/action-setup` v6.1.1 `73e4699…` (commit visé par l'étiquette annotée, ligne `^{}`), `actions/cache` v6.1.0 `55cc834…`, `actions/upload-artifact` v7.0.2 `cf430e0…`. Tous concordent. Jeton : `contents: read` pour tout le workflow ; seul `changes` ajoute `pull-requests: read` ; aucun `write`. `persist-credentials: false` à chaque `checkout`.
- CA3 : ✅ par lecture. Aucun `secrets.` dans `ci.yml` ni dans `preparer/action.yml`. Déclenchement `pull_request` seulement, jamais `pull_request_target` : une PR venue d'une copie (fork) n'a ni secret ni droit d'écriture. Les caches ne sont écrits que sur un push vers `main`/`develop`, donc une PR ne peut pas glisser de cache piégé. Les valeurs venues de GitHub passent par des variables d'environnement, jamais directement dans le script. Les identifiants PostgreSQL désignent un serveur jetable ; ce ne sont pas des secrets.
- CA4 : ⚠️ en partie. Les noms exacts des vérifications sont bien dans `docs/deploiement.md` et identiques à ceux affichés par `gh pr checks 1`. Les réglages de protection sont écrits et proposés, mais **pas encore activés** : c'est une action du porteur (voir « Non vérifié »).
- CA5 : ✅ pour le vert et le rouge, ⚠️ pour le blocage de la fusion.
  - Vert : [PR #1](https://github.com/hzecreation-ai/rendo/pull/1), `gh pr checks 1` donne `changes` 9 s, `check` 39 s, `integration` 53 s, `build` 27 s, `e2e` 2 min 31 s, tous `pass`.
  - Rouge : [PR #2](https://github.com/hzecreation-ai/rendo/pull/2) (fermée), run [49355246697](https://github.com/hzecreation-ai/rendo/actions/runs/49355246697). `integration` échoue sur « essai CI : doit échouer », `AssertionError: expected 1 to be 2` (`time-zone.test.ts:41`) ; les quatre autres vérifications sont vertes.
  - Blocage : GitHub indiquait pour la PR #2 `mergeStateStatus: UNSTABLE`, c'est-à-dire **rouge mais pas bloquée techniquement**. C'est normal tant que la protection de branche n'est pas activée.
- CA6 : ✅ par comparaison avec `CLAUDE.md` : `check` + `integration` + `build` = `pnpm check`, et `e2e` = `pnpm test:e2e`. Les ajouts propres à la CI (`install-deps`, `store prune`, comparaison migrations/schéma) ne créent pas d'écart avec le poste. `CLAUDE.md` n'a pas à changer.

### Durée réelle
Le run vert dure **2 min 49 s** avec des caches **froids** : aucun cache n'existait sur `develop`, car l'ancien `ci.yml` de `develop` était invalide. **0 minute facturée** (« Billable time » 0 ms), car le dépôt est public. L'estimation du devops (4 à 5 min, ≈ 13 min facturées) était donc trop haute : sur un dépôt privé, ce run aurait coûté ≈ 7 min facturées. Le poste le plus long est `install-deps` (1 min 34 s sur les 2 min 31 s de `e2e`). Chiffres reportés dans `docs/deploiement.md`.

### Conditions de vérification
- États d'erreur : test cassé (PR #2) ✅ ; filtre « documentation seule » ✅ en local, mais pas encore vu sur GitHub (voir « Non vérifié »). Thème, police, petit écran, hors ligne : sans objet (aucun écran).

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun dans le diff)
- Hors diff, pour information : les push récents (`develop`, `docs/menage-depot-public`) déclenchent des runs en échec en 0 s, « workflow file issue ». En cause : l'ancien `ci.yml` et `release.yml` de `develop`, encore invalides. Ce ticket les corrige, donc ces échecs cesseront à la fusion. Il n'y a pas de bug à ouvrir.

Mineur :
- `ci.yml`, job `e2e` : on pourrait regrouper `install` et `install-deps` en une seule commande (`playwright install --with-deps chromium webkit`). Ce ne serait pas plus rapide (les bibliothèques système restent à installer) ; c'est seulement plus court à lire. À laisser tel quel.
- `docs/decisions.md` (sur `develop`) : pas de décision 31 entre la 30 et la 32. C'est hors ticket ; à vérifier par le chef de projet.
- Ce ticket, « Dépendances » et « Décisions » : elles parlent encore d'un dépôt privé. L'historique est gardé, et la décision 32 est notée ci-dessous.

Sécurité et lisibilité : rien à redire. Les commentaires en français expliquent le « pourquoi » ; `ubuntu-24.04` est figé ; chaque job a un délai maximal ; l'artefact n'est publié qu'en cas d'échec et gardé 3 jours. Aucun commit ne mentionne d'IA ni de co-auteur (vérifié sur `develop..HEAD`).

### Petites corrections faites par la QA (commit séparé `1e2859f`)
- `docs/deploiement.md` : mis à jour pour le dépôt **public** (décision 32).
  - La protection de branche est disponible avec GitHub Free.
  - Réglage des PR venues d'une copie : « Require approval for all external contributors ».
  - Minutes gratuites, 0 minute facturée constatée ; journaux publics.
  - La partie quotas est marquée « dépôt privé seulement ».
  - Durées réelles ajoutées.

### Tests ajoutés par la QA
- Aucun test versionné. Le script du filtre de chemins a été rejoué hors du dépôt, avec un faux `gh` (cas listés en CA1).

### Contre-épreuves
- Filtre de chemins : sur une **copie** du script, la ligne `*/*) build_all …` remplacée par `*/*) ;;` fait passer `apps/web/README.md` et `schema.prisma` à `app=false` (code sauté à tort). Le banc d'essai détecte donc bien l'erreur. Le dépôt n'a pas été touché (`git status` vide).
- Le test qui casse et fait passer la CI au rouge a été prouvé par la PR #2. Le cas « `changes` échoue, tout tourne quand même » a été prouvé par la tentative 1 des runs.

### Non vérifié
- **Fusion techniquement bloquée** (fin de CA4 et CA5) : la protection de `develop` et `main` n'est pas encore activée. C'est au porteur de le faire (réglages dans `docs/deploiement.md`). Ensuite, rouvrir une PR rouge pour constater que le bouton de fusion est refusé.
- **PR « documentation seule » sur GitHub** (quatre jobs « sautés », `changes` `pass`) : vérifié seulement en local.
- **Run sur push vers `develop`** (écriture des caches) et **run avec caches chauds** : ils n'auront lieu qu'après la fusion.
- Artefact `rapport-e2e` publié en cas d'échec de `e2e` : jamais déclenché (dans la PR #2, `e2e` est resté vert).

## Recette PO (JJ/MM/AAAA)

## PR
- **PR** : [#1](https://github.com/hzecreation-ai/rendo/pull/1), `ci/031-ci-github-actions` → `develop`. Branche à jour avec `origin/develop` (`6ddc607`), mise à jour par fusion ; GitHub : « CLEAN », fusionnable.
- **Forme** : un ticket ; commits conformes (`ci:`, `docs(ci):`, `docs(tickets):`) ; aucune mention d'IA ni de co-auteur ; aucun secret, aucun chemin du poste dans le diff ; fichiers tous dans le périmètre (`.github/`, `docs/deploiement.md`, `docs/tests.md`, ce ticket).
- **Vérifications locales (tech-lead, 2026-12-14, commit `0b127c6`)** : `pnpm install --frozen-lockfile`, `pnpm check` vert ; `E2E_PORT=3141 pnpm test:e2e` : 16/16 verts.
- **CI GitHub, commit `0b127c6`** (run [49369045809](https://github.com/hzecreation-ai/rendo/actions/runs/49369045809)), liste complète relue après `gh pr checks 1 --watch` : `changes` pass (3 s), `check` pass (30 s), `integration` pass (48 s), `build` pass (34 s), `e2e` pass (1 min 37 s). Les 5 vérifications attendues de `docs/deploiement.md` sont présentes et réussies.
- **4 conditions** :
  1. revue + QA verte écrite dans ce ticket : oui (14/12/2026) ;
  2. CI réellement verte : oui (liste ci-dessus) ;
  3. changement visible : sans objet (aucun écran) ;
  4. accord du porteur pour cette fusion : **en attente** (le porteur veut être consulté avant chaque fusion, précision du 2026-12-14).
- **Points ouverts, non bloquants** : CA4 et CA5 restent partiels tant que le porteur n'a pas activé la protection de `develop` et `main` (réglages dans `docs/deploiement.md`) ; PR « documentation seule » à constater sur GitHub (la PR #3 le montrera).
- **Décision (tech-lead, 2026-12-14)** : **approuvée**, fusion à faire dès l'accord du porteur : `gh pr merge 1 --merge --subject "Fusion PR #1 : vérifications automatiques GitHub (ticket 031)"`. Après la fusion : statut → « terminé — fusionné dans develop (date) ».
