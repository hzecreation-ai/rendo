# Ticket 005 — Environnement de recette en ligne (Render, Francfort)

- **Statut** : terminé — fusionné dans develop (2026-12-14, PR #5, accord du porteur) ; recette créée par le porteur et vérifiée le 2026-12-14 (PR #6 et #7 pour le build Render)
- **Taille** : S
- **Étape** : 2 — Le code en ligne et premier essai sur ton téléphone
- **Ticket parent** : aucun
- **Dépendances** : 001, 002 ; 030 (relecture avant le premier envoi) ; dépôt GitHub **privé** créé par le porteur (décision 24) et premier envoi autorisé par lui ; 031 (CI) recommandé avant ; compte Render ouvert par le porteur (carte de paiement)
- **Besoins** : périmètre point 7 (sur le web) ; architecture parties 8.3, 12.2 ; ADR 002
- **Recette PO** : sans objet
- **Branche** : `ci/005-recette-render`

## Besoin (porteur)
« Tout doit être soigné » (décision 15.2) : le porteur doit pouvoir essayer chaque étape sur son téléphone et son ordinateur, sans installer d'outil de développement.

## Objectif
La branche `develop` est publiée automatiquement sur une adresse de recette (sous-domaine fourni par Render), en région Francfort, avec sa base PostgreSQL et la tâche planifiée. Réalisé par le `devops` ; le porteur saisit lui-même les clés.

## Critères d'acceptation
Ajustés le 2026-12-14 à l'offre gratuite de Render (voir « Décisions »).
- [x] CA1 : fichier de description de l'infrastructure Render (`render.yaml`) : service web et base PostgreSQL 18, **offre gratuite**, tous deux en région Francfort. ~~Tâche planifiée toutes les 5 minutes~~ : **reportée au passage en payant**, juste avant l'étape 5 (aucune tâche planifiée gratuite chez Render ; `apps/jobs` n'a encore rien à lancer).
- [x] CA2 : déploiement à chaque fusion dans `develop` (une fois la CI verte sur ce commit) ; migrations appliquées par `prisma migrate deploy` avant le démarrage — **dans la commande de build** en gratuit (pas de commande « pre-deploy » gratuite) ; jeu de démonstration rechargé au même moment.
- [x] CA3 : `/api/health` répond « ok » ; l'hébergeur la surveille (`healthCheckPath`). Vérifié en simulation locale ; **à l'adresse de recette : après création par le porteur**.
- [x] CA4 : variables d'environnement listées dans `docs/deploiement.md` (noms seulement) ; le porteur saisit lui-même les clés des services, au ticket de branchement de chacun ; d'ici là elles n'existent pas et les services externes restent sur leurs **faux**. `DATABASE_URL` est fournie par Render, `BETTER_AUTH_SECRET` tirée au hasard par Render.
- [x] CA5 : pas-à-pas écrit dans `docs/deploiement.md` pour le porteur (relier le dépôt, créer la recette depuis le Blueprint, retrouver l'adresse, recréer la base gratuite quand elle expire, saisir les variables) et pour ouvrir la recette sur son téléphone ; aucune adresse personnelle ni identifiant dans le fichier.
- [x] CA6 : la recette n'est pas indexée par les moteurs de recherche : « noindex, nofollow » sur chaque page (déjà posé au ticket 001, vérifié sur le site construit) ; Render répond « tout interdit » à `/robots.txt` pendant la veille.
- [x] CA7 : essai fait le 2026-12-14 : la recette s'ouvre sur l'ordinateur et sur le téléphone Android du porteur (confirmé par lui) ; `/api/health` répond `{"status":"ok"}`, HSTS présent (vérifié par le chef de projet).
- [x] CA8 (ajouté avec le gratuit) : `docs/deploiement.md` dit ce que change l'offre gratuite (veille, base supprimée à 30 jours, pas de tâche planifiée, SMTP bloqué) et ce qu'il faudra changer au passage en payant.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : téléphone et ordinateur
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : base indisponible → `/api/health` en erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun.

## Hors périmètre
- Environnement de production et nom de domaine (ticket 028).
- Branchement réel de WhatsApp, LiveKit, Resend, Google (tickets 021-z, 022-z, 012, 013).

## Questions au porteur
- Ouvrir le compte Render et payer l'environnement de recette (≈ 140 DH par mois, prévu au budget du pilote, partie 8.4). *Recommandation : oui, dès maintenant ; il sert aussi à l'essai du ticket 006.* **Par défaut : oui.** → Réglé le 2026-12-14 : compte ouvert par le porteur ; offre gratuite jusqu'à l'étape 4 (voir « Décisions »).

## Décisions
- 2026-12-14, architecte : le dépôt étant public (décision 20.1), `render.yaml` et `docs/deploiement.md` ne contiennent que des **noms** de variables, jamais de valeur ni d'identifiant de compte.
- 2026-12-14, chef de projet : la recette démarre sur l'offre **gratuite** de Render jusqu'à l'étape 4 ; elle passera en payant (web 7 $/mois, PostgreSQL 6 $/mois, tâche planifiée) juste avant l'étape 5 (rappels). Le porteur a déjà ouvert son compte Render. Limites du gratuit relevées le 2026-12-14 sur https://render.com/docs/free : site en veille après 15 min sans trafic (réveil ≈ 1 min), 750 h/mois, 512 Mo ; une seule base PostgreSQL gratuite, 1 Go, supprimée 30 jours après sa création (14 jours de grâce), sans sauvegarde ; pas de tâche planifiée gratuite ; ports SMTP bloqués. Revérifié par le devops le même jour (et : pas de commande « pre-deploy » en gratuit, https://render.com/docs/deploys ; tâche planifiée facturée 1 $/mois minimum, https://render.com/docs/cronjobs ; offre Hobby : 500 minutes de build et 5 Go de trafic par mois, https://render.com/pricing ; aucune restriction de région documentée pour le gratuit, Francfort accepté par la syntaxe du Blueprint pour le site et la base).
- 2026-12-14, devops : clés des services externes **non déclarées** dans `render.yaml` pour l'instant. Render ne demande les variables `sync: false` qu'à la création du Blueprint : les déclarer aujourd'hui obligerait le porteur à remplir une douzaine de champs dont il n'a pas encore les valeurs (aucun code ne les lit). Chacune sera saisie dans l'onglet *Environment* au ticket de branchement du service (liste dans `docs/deploiement.md`). `BETTER_AUTH_SECRET` est tirée au hasard par Render (`generateValue`) : rien à saisir, rien dans le dépôt.
- 2026-12-14, devops : le jeu de démonstration est rechargé à chaque déploiement (seuls les trois professionnels fictifs sont remis à neuf). Il passe par la commande de build, où la variable `NODE_ENV` n'existe pas chez Render ; au démarrage, Render pose `NODE_ENV=production` et `pnpm db:seed` refuserait (garde-fou du ticket 002 conservé).

## Réalisation (devops, 14/12/2026)
Branche `ci/005-recette-render`.

### Fichiers modifiés
- `render.yaml` (nouveau) : Blueprint Render. Site `rendo-recette` (Node, `plan: free`, `region: frankfurt`, branche `develop`, `autoDeployTrigger: checksPass`, filtre de chemins, `healthCheckPath: /api/health`) ; base `rendo-recette-db` (`plan: free`, Francfort, PostgreSQL 18, base et utilisateur `rdv`, `ipAllowList: []` : aucune connexion depuis Internet). Build : `corepack enable && pnpm install --frozen-lockfile && pnpm db:deploy && pnpm db:seed && pnpm build`. Démarrage : `cd apps/web && node_modules/.bin/next start --hostname 0.0.0.0`, port 10000 (`PORT`). Syntaxe vérifiée le 2026-12-14 dans https://render.com/docs/blueprint-spec (attention : sans `plan`, une base est créée en `0.1c-256mb`, payante ; `plan: free` est donc écrit).
- `tests/render-blueprint.test.ts` (nouveau) : garde-fous lancés par `pnpm test` : aucune valeur en clair hors réglages publics (`PORT`, `COREPACK_ENABLE_DOWNLOAD_PROMPT`, `NEXT_TELEMETRY_DISABLED`), aucune adresse `postgres://`, offre gratuite et Francfort pour les deux éléments, branche `develop`, vérification de santé, ordre de la commande de build.
- `apps/web/src/security-headers.ts` et son test : en-tête `Strict-Transport-Security: max-age=63072000` hors développement (HTTPS imposé au navigateur ; Render fournit déjà le HTTPS et redirige le HTTP). Sans `includeSubDomains` ni `preload` : à décider avec le domaine (ticket 028).
- `e2e/tests/home.spec.ts` : vérifie aussi cet en-tête sur le site construit.
- `docs/deploiement.md` : partie « Recette en ligne (Render) » (ce que Render crée, limites du gratuit, pas-à-pas de création, adresse, base qui expire, variables, passage en payant), « Installer sur l'appareil de test », actions réservées au porteur.

Rien à changer pour le port (Next.js lit `PORT`) ni pour `/api/health` (déjà en place, ticket 002) ; `noindex` déjà posé (ticket 001).

### Comment tester
- `pnpm check` puis `pnpm test:e2e` : verts (2026-12-14, 16 tests e2e).
- Démarrage « comme Render » sur le poste : `cd apps/web && PORT=10123 NODE_ENV=production node_modules/.bin/next start --hostname 0.0.0.0` → `/api/health` répond `{"status":"ok"}` (200), en-têtes de sécurité et HSTS présents, `<meta name="robots" content="noindex, nofollow">` sur `/`.
- Simulation du build Render dans un conteneur Linux propre (`node:24.24.0-bookworm`, PostgreSQL 18.7 jetable sur un réseau Docker à part, la base partagée n'est pas touchée), avec les commandes lues dans `render.yaml` : **réussie** le 2026-12-14. `corepack` installe pnpm 10.22.0, Node 24.24.0, installation au fichier de verrouillage, migration `20261214162014_init` appliquée, démonstration chargée, build vert, démarrage sur le port 10000 avec `NODE_ENV=production`, `/api/health` → `{"status":"ok"}`. Deuxième passage : « No pending migrations », démonstration rechargée sans erreur. `pnpm db:seed` avec `NODE_ENV=production` : refusé, comme prévu. Durée sur une petite machine : installation lente (disque partagé avec Windows), build ≈ 2 min ; à mesurer chez Render.
- Sur Render : après création par le porteur, ouvrir `https://<adresse>/api/health` puis `/` sur le téléphone et l'ordinateur (CA7).

### Points d'attention pour la revue
- **pnpm chez Render** : `corepack enable` (Node 24 l'embarque) installe la version de `packageManager`. Si Render refusait (droits), remplacer par `npm install -g pnpm@10.22.0` en tête de la commande de build.
- **Migrations au build** : si le build échoue après `db:deploy`, l'ancienne version du site tourne sur le schéma migré. Acceptable en recette (migrations additives) ; disparaît au passage en payant (`preDeployCommand`).
- **Accès de la base pendant le build** : la commande de build utilise l'adresse interne de la base ; c'est la méthode recommandée par Render pour l'offre gratuite (guide « Deploy a Rails 8 App », https://render.com/docs/deploy-rails, consulté le 2026-12-14). Non vérifiable avant la création par le porteur.
- **Région Francfort en gratuit** : aucune restriction documentée ; confirmé seulement à la création.
- `autoDeployTrigger: checksPass` : Render attend que les vérifications GitHub du commit de `develop` soient vertes. Si la CI est rouge sur `develop`, la recette ne bouge pas.

## Revue + QA (14/12/2026)

**Verdict : vert.** `render.yaml` est conforme à la spécification officielle de Render (gratuit partout, Francfort, `develop`, CI verte, base fermée, aucun secret) et le pas-à-pas du porteur est exact. Il reste un point important à régler avant la production (ticket 028) et ce qui ne se vérifie que chez Render.

### Suite complète
- Commandes : `pnpm install --frozen-lockfile`, `pnpm check`, puis `E2E_PORT=3150 pnpm test:e2e` (worktree `qa/005`, base partagée sur le port 5433).
- Résultat : format, lint et types verts ; tests à la racine 36 réussis (35 avant l'ajout de la QA), domaine 171, db 79 réussis + 1 ignoré (connu), web 17, jobs 0 ; build vert ; e2e 16 sur 16 (Chromium et WebKit, téléphone et ordinateur). CI de la PR #5 : 5 vérifications `pass` (`changes`, `check`, `integration`, `build`, `e2e`).

### Critères d'acceptation
- CA1 : ✅ lu dans `render.yaml` et comparé à https://render.com/docs/blueprint-spec (consulté le 2026-12-14) : `plan: free` pour le site et pour la base (sans `plan`, la base serait créée en `0.1c-256mb`, payante, et le site en `0.5c-512mb`) ; `region: frankfurt` (valeur valide, non modifiable ensuite) ; `postgresMajorVersion: "18"`. Garde-fou R-02 de `tests/render-blueprint.test.ts`. Tâche planifiée reportée : conforme à la décision du 2026-12-14.
- CA2 : ✅ `branch: develop` ; `autoDeployTrigger: checksPass` (la doc https://render.com/docs/deploys : déploiement seulement si toutes les vérifications GitHub sont `success`, `neutral` ou `skipped`, jamais si aucune n'est trouvée) ; vérifié que `ci.yml` se lance bien au `push` sur `develop`, sinon la recette ne se serait jamais mise à jour. Migrations dans la commande de build (pas de pre-deploy en gratuit : confirmé par la spécification et le guide Rails de Render). Ordre de la commande : garde-fou R-04.
- CA3 : ✅ en local : site construit lancé comme chez Render (`next start`, `NODE_ENV` de production) → `/api/health` 200 `{"status":"ok"}` ; `healthCheckPath: /api/health` dans `render.yaml` (R-03). ⚠️ À l'adresse de recette : après création par le porteur.
- CA4 : ✅ tableau de `docs/deploiement.md` (noms seulement) identique à `.env.example` ; `DATABASE_URL` par `fromDatabase` (adresse interne), `BETTER_AUTH_SECRET` par `generateValue` (tiré une seule fois, conservé aux synchronisations suivantes d'après la doc).
- CA5 : ✅ pas-à-pas relu contre https://render.com/docs/infrastructure-as-code : *New > Blueprint*, *Connect*, nom, branche, *Blueprint Path*, liste des changements, *Deploy Blueprint* : libellés exacts. Recréation de la base expirée : la doc confirme qu'une ressource supprimée à la main est recréée au *Manual sync* suivant, qu'une seule base gratuite est permise par compte, qu'elle expire à 30 jours avec 14 jours de grâce et que Render prévient par e-mail. Aucun identifiant ni adresse personnelle. Tutoiement du porteur, termes expliqués (Blueprint, recette).
- CA6 : ✅ `<meta name="robots" content="noindex, nofollow">` sur `/` du site construit ; réponse « tout interdire » de Render à `/robots.txt` pendant la veille confirmée par https://render.com/docs/free. Éveillé, le site répond 404 à `/robots.txt` : sans conséquence, la consigne `noindex` suffit à empêcher l'indexation.
- CA7 : ⚠️ non vérifié : la recette n'existe pas encore (création par le porteur après la fusion). **Non vérifié sur appareil.**
- CA8 : ✅ limites du gratuit relues sur https://render.com/docs/free et https://render.com/pricing (veille 15 min, réveil ≈ 1 min, 750 h, base 1 Go supprimée à 30 + 14 jours sans sauvegarde, SMTP bloqué, 5 Go de trafic) : exactes.

### Conditions de vérification
- Petit et grand écran : ✅ e2e téléphone et ordinateur. États d'erreur : ✅ `/api/health` répond 503 sans base (test existant du ticket 002). Thèmes, police agrandie, hors ligne, valeurs extrêmes : sans objet (aucun écran modifié).

### Revue de code
Bloquant :
- (aucun)

Important :
- `render.yaml:42` et `packages/db/src/seed.ts:7` — le seul garde-fou du jeu de démonstration est `NODE_ENV === "production"`, or Render ne pose `NODE_ENV` qu'au démarrage, jamais pendant le build (https://render.com/docs/environment-variables, « production (runtime only) »). Pendant le build, `pnpm db:seed` tourne donc sur **toute** base désignée par `DATABASE_URL`. Sans danger aujourd'hui (une seule base, de recette), mais si le ticket 028 recopie cette commande de build pour la production, le jeu de démonstration y serait chargé sans refus. Correction proposée (au ticket 028 au plus tard, ou maintenant si le chef de projet préfère) : accord explicite, par exemple `DEMO_DATA=allowed` déclaré dans `render.yaml` pour `rendo-recette` seulement, et `runSeed` qui refuse quand `RENDER=true` sans cet accord ; à défaut, ajouter au ticket 028 un critère « la commande de build de production ne contient pas `db:seed` ». Retour au devops / chef de projet.

Mineur :
- `docs/deploiement.md`, « Quand la base gratuite expire », étapes 2 et 3 : la synchronisation met à jour `DATABASE_URL` et Render redéploie de lui-même les services touchés (https://render.com/docs/infrastructure-as-code) ; le « Manual Deploy » de l'étape 3 peut lancer un second build inutile (minutes de build). Proposer : « si un déploiement a démarré tout seul après l'étape 2, attendre qu'il finisse au lieu d'en relancer un ».
- La synchronisation automatique du Blueprint applique un changement de `render.yaml` dès son arrivée sur `develop`, sans attendre la CI (`checksPass` ne concerne que le déploiement du code). Acceptable en recette ; à garder en tête pour la production.
- `buildFilter` ignore `**/*.md` : si un jour le site lit un contenu en Markdown (par ex. page « confidentialité »), sa modification seule ne redéploiera pas la recette. À revoir le moment venu.
- Le jeu de démonstration échoue (et le build avec) si un compte d'essai prend l'adresse `demo-a@example.com` … ou une adresse de page `demo-salma` … sous un autre e-mail. Peu probable ; l'ancienne version reste en ligne et le journal l'indique.
- Commentaire d'en-tête de `render.yaml` : au passage en payant, « `buildCommand` sans migrations ni démonstration » signifie que la démonstration ne sera plus rechargée ; à décider dans ce ticket-là (le pas-à-pas « Passer la recette en payant » ne le dit pas).

Points examinés sans remarque : HSTS (`max-age=63072000`, sans `includeSubDomains` ni `preload`) absent en développement (`isDev` = `NODE_ENV === "development"`), présent sur le site construit ; ignoré par les navigateurs sur `http://localhost` (tests, poste local) ; Render force déjà le HTTPS sur `onrender.com` : aucun risque pour la recette. `ipAllowList: []` sur la base : conforme à la doc (« bloquer toutes les connexions externes ») ; le site gratuit garde l'accès par le réseau privé (« Free web services … can send private network requests to your data stores … in the same region »). Relance du jeu de démonstration au second déploiement : idempotente (test `demo-data.int.test.ts`, « peut être relancé ») et refus en production vérifié à la main (`NODE_ENV=production pnpm db:seed` → « Le jeu de démonstration ne se charge jamais en production. »). Commits : aucune mention d'IA ni de co-auteur.

**Avis sur l'absence de variables `sync: false`** : d'accord avec le devops. Render ne demande ces valeurs qu'à la création du Blueprint et les ignore ensuite ; les déclarer aujourd'hui obligerait le porteur à remplir des champs dont il n'a pas les valeurs, pour un code qui ne les lit pas encore, et toute clé ajoutée plus tard se saisit de toute façon dans l'onglet *Environment*. La liste des noms vit dans `docs/deploiement.md`, c'est suffisant. À réexaminer pour le Blueprint de production (ticket 028), où les clés seront connues dès la création.

### Petites corrections faites par la QA (commit séparé)
- (aucune)

### Tests ajoutés par la QA (commit `test(recette)` sur `qa/005`)
- `n'écrit en clair que des réglages publics` : compte aussi toute ligne `value:` ; une valeur écrite sur une ligne (`- { key: RESEND_API_KEY, value: … }`) passait le garde-fou.
- `ferme la base à Internet et ne déploie qu'une fois la CI verte` : `ipAllowList: []` dans la base, PostgreSQL `"18"`, `autoDeployTrigger: checksPass`.
- `docs/tests.md`, partie 6 : cas de test de la recette.

### Contre-épreuves
- `apps/web/src/security-headers.ts` : HSTS envoyé aussi en développement → « impose le HTTPS pendant deux ans (HSTS), sauf en développement » échoue ; annulé.
- `render.yaml` : `plan: free` retiré de la base → « reste sur l'offre gratuite… » échoue ; annulé.
- `render.yaml` : `RESEND_API_KEY` avec une valeur sur deux lignes → garde-fou rouge ; sur une ligne → vert avant l'ajout de la QA, rouge après ; annulé.
- `render.yaml` : `ipAllowList: []` retiré, puis `autoDeployTrigger: commit` → nouveau test rouge à chaque fois ; annulé. `git diff` vide après chaque essai.

### Non vérifié (seulement chez Render, après création par le porteur)
- Acceptation de Francfort en offre gratuite et prix 0 $ affiché à la création.
- `corepack enable` sur la machine de build de Render (repli documenté : `npm install -g pnpm@10.22.0`), durée et mémoire du build (500 minutes de build par mois).
- Accès à la base par l'adresse interne pendant le build.
- `/api/health` à l'adresse de recette, en-tête HSTS servi derrière Render, page d'attente au réveil.
- Recréation de la base expirée par *Manual sync* (dans 30 jours).
- CA7 : ouverture sur le téléphone Android du porteur et sur un ordinateur. **Non vérifié sur appareil.**

## Recette PO (JJ/MM/AAAA)

## PR
