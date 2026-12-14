# Ticket 005 — Environnement de recette en ligne (Render, Francfort)

- **Statut** : en revue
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
- [ ] CA7 : essai fait : l'adresse de recette s'ouvre sur le téléphone Android du porteur et sur un ordinateur. **Après création de la recette par le porteur** (non vérifié sur appareil à ce jour).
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

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
