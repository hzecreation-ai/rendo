# Ticket 028-a — Garde de configuration de production et garde du jeu de démonstration

- **Statut** : terminé, PR #123 et #128
- **Taille** : M
- **Étape** : 10 — Prêt pour le pilote
- **Ticket parent** : 028
- **Dépendances** : aucune
- **Besoins** : périmètre points 1 à 7 ; architecture parties 5.4, 9, 12.2 ; ADR 002
- **Recette PO** : sans objet
- **Branche** : `feature/028-a-garde-configuration-production` (deux PR, voir « Effet de la fusion sur la recette »)

## Besoin (porteur)
« Livraison : version taguée, build signé, publication par le porteur » (processus, `CLAUDE.md`). Une production mal réglée doit refuser de démarrer, pas envoyer de faux messages en silence.

## Objectif
En production, le site et la tâche planifiée refusent de démarrer tant qu'un réglage obligatoire manque ou reste en mode faux, en nommant le réglage. Le jeu de démonstration ne peut plus se charger en production.

## Périmètre
Marqueur de production : `SEARCH_INDEXING=1`, le seul du projet (ticket 037). Deux gardes, parce que `apps/web` et `apps/jobs` ne peuvent pas s'importer :

**1. Site** — fonction pure `findProductionConfigProblems(env)`, qui rend des **noms** de réglages, appelée par `next.config.ts` (construction et démarrage) à côté de `assertProductionPrivacySettings`. Refus si :

| Réglage | Refus en production |
|---|---|
| `SITE_URL` | absent, pas en HTTPS, ou hors du domaine du produit |
| `BETTER_AUTH_URL` | différent de `SITE_URL` |
| `BETTER_AUTH_SECRET`, `DATABASE_URL` | absent au **démarrage** (voir CA3) |
| `EMAIL_MODE`, `WHATSAPP_MODE`, `LIVEKIT_MODE` | différent de `real` |
| `RESEND_API_KEY`, `EMAIL_FROM` | absent ; expéditeur hors du domaine du produit |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` | absent |
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | absent |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | un seul des deux |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | une seule des deux (les deux absentes : avertissement) |
| `REMINDERS_VISIBLE`, `VIDEO_VISIBLE`, `CLIENT_ACCOUNT_VISIBLE`, `PRO_WHATSAPP_LOGIN_VISIBLE` | différent de `true` |
| `STAGING_MANAGE_LINK_VISIBLE`, `FAKE_EMAIL_OUTBOX_DIR`, `FAKE_WHATSAPP_OUTBOX_DIR`, `DEMO_DATA`, `PUSH_MODE=fake` | présent |

`ANDROID_CERT_SHA256` absent : avertissement seulement.

**2. Tâche planifiée** — dans `apps/jobs/src/job-environment.ts`, avec le même marqueur : `WHATSAPP_MODE=real`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `VIDEO_VISIBLE=true`, en plus de `BETTER_AUTH_SECRET`, déjà exigé (BUG-022).

**3. Hors production** : avertissements au journal, jamais de refus (exemple : `REMINDERS_VISIBLE=true` avec WhatsApp en faux).

**4. Jeu de démonstration** : `db:seed` refuse quand `RENDER=true` sans `DEMO_DATA=allowed`. Aujourd'hui il ne refuse que `NODE_ENV=production`, absent pendant la construction chez Render.

## Fichiers concernés
- `apps/web/src/server/production-config.ts` et son `.test.ts` (nouveaux) ; `apps/web/next.config.ts`. Imports relatifs seulement : `next.config.ts` ne charge pas les paquets `@rdv/*`, donc **ne pas** importer `feature-flags.ts`. `PRODUCT_DOMAIN` vient de `apps/web/src/seo/site.ts`. Modèle : `apps/web/src/server/privacy-settings.ts`
- `apps/jobs/src/job-environment.ts` et son test
- `packages/db/src/seed.ts` (`runSeed`) et son test
- `render.yaml` ; `tests/render-blueprint.test.ts` (`PUBLIC_VALUES`, qui fixe aussi le nombre de valeurs en clair)
- `.env.example` ; `docs/deploiement.md` (tableau des variables)

## Critères d'acceptation
- [x] CA1 : avec le marqueur, chaque ligne du tableau provoque un refus ; tous les problèmes sont listés d'un coup.
- [x] CA2 : les messages ne contiennent que des noms de réglages et une raison courte ; **jamais une valeur** (test avec des valeurs repérables).
- [x] CA3 : la garde du site s'applique à la construction et au démarrage. Un réglage que Render ne fournirait qu'au démarrage n'est contrôlé qu'à ce moment ; vérifier dans la documentation Render lesquels, date notée.
- [x] CA4 : la tâche planifiée refuse de démarrer (journal et code de sortie 1), comme au BUG-022.
- [x] CA5 : sans le marqueur, aucun refus : poste, tests, CI et **réglages actuels de la recette** (`VIDEO_VISIBLE=true`, `LIVEKIT_MODE=real`, lien d'essai du 044, WhatsApp et e-mail en faux) ; un test porte ce cas.
- [x] CA6 : `db:seed` : refus avec `RENDER=true` sans `DEMO_DATA=allowed`, avant toute écriture ; accepté avec ; inchangé hors de Render ; `NODE_ENV=production` toujours refusé.
- [x] CA7 : `render.yaml` : seul ajout `DEMO_DATA=allowed`. Les deux `plan: free`, la région, `buildCommand` et le bloc `cron` en commentaire ne changent pas ; les tests qui le garantissent restent tels quels.
- [ ] CA8 : `pnpm check` et `pnpm test:e2e` verts.

## Effet de la fusion sur la recette
D'après la documentation Render lue le 2026-12-24 (https://render.com/docs/infrastructure-as-code et https://render.com/docs/blueprint-spec) :
- **Ce qui se passe** : si la synchronisation automatique du Blueprint est active (réglage par défaut), une fusion dans `develop` qui modifie `render.yaml` ajoute `DEMO_DATA` au site de recette et le redéploie. Les réglages saisis à la main et absents du fichier sont conservés. Ceux qui sont dans le fichier avec une valeur reprennent celle du fichier.
- **Aucune dépense, aucun changement d'offre** : site et base restent en `free`, aucun service n'est créé, la tâche planifiée reste en commentaire.
- **Risque** : Render ne documente pas l'ordre entre le déploiement du commit et la synchronisation. Si le déploiement part avant que `DEMO_DATA` existe, `db:seed` refuse et la construction échoue. La version précédente reste en ligne, aucune donnée n'est perdue ; un nouveau déploiement suffit à corriger.
- **Parade : deux PR, dans cet ordre** (remplace la consigne « même PR » du tri) :
  1. `DEMO_DATA=allowed` dans `render.yaml`, et le test du Blueprint. Sans effet sur le comportement.
  2. Après avoir vérifié dans Render que la variable est présente et la recette en ligne : les gardes (site, tâche planifiée, `seed.ts`).
- Si la synchronisation automatique est coupée : lancer la synchronisation à la main, ou saisir `DEMO_DATA=allowed` dans Render, entre les deux PR. L'accès à Render est celui du porteur : le chef de projet lui demande cette vérification.

## Tests attendus
Unitaires, un cas par règle ; cas « recette actuelle » ; cas « production complète » (valeurs factices) → aucun problème ; refus du jeu de démonstration sans connexion à la base. Contre-épreuve : retirer une règle fait échouer son test.

## Sécurité
Aucune valeur dans les journaux de construction, visibles dans Render. La garde ne remplace pas le contrôle à la main du 028 (droits des clés, domaines).

## Changement visible
Non. Aucune capture.

## Travail en parallèle
- `tests/render-blueprint.test.ts` : aussi 028-b, qui attend ce ticket.
- `.env.example` et le tableau de `docs/deploiement.md` : aussi 012-a (lignes différentes).
- `apps/jobs` : 021-y touche d'autres fichiers.
- Les noms `EMAIL_MODE` et `EMAIL_FROM` sont fixés : pas besoin d'attendre 012-a.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : réglage absent, vide, mal écrit
- [x] Valeurs extrêmes : espaces autour d'une valeur, adresse finissant par « / »
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun texte visible dans le produit.

## Hors périmètre
- Créer la production (028), son plan Render (028-b), passer la recette en payant (choix du porteur).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte : deux gardes et deux PR, pour les raisons ci-dessus. Reprend le garde-fou du CA7 et la décision du 2026-12-15 (`SITE_URL`) du 028.
- 2026-12-24, QA (choix laissés ouverts par le développeur) :
  1. **`www.rendo.ma` pour `SITE_URL` : refusé.** La décision du 2026-12-15 (028) fixe `https://rendo.ma` ; les messages WhatsApp portent cette adresse en toutes lettres et les cookies de session ne valent que pour un hôte. En `www` des deux côtés, la garde laissait passer des adresses canoniques et de connexion différentes de celles des messages. Une redirection de `www` vers `rendo.ma` reste possible au 028.
  2. **Sous-domaine pour `EMAIL_FROM` : accepté.** Il est dans le domaine du produit, et un service d'envoi peut demander un sous-domaine dédié.
  3. **`send-reminders` contrôlé comme `scheduled` : accepté.** Mêmes envois, donc même risque de rappels marqués « envoyés » sans partir. `daily-purge` n'envoie rien : non contrôlée.
  4. **Pas d'avertissement hors production dans la tâche : accepté.** L'exemple du point 3 (`REMINDERS_VISIBLE`) n'est pas lu par la tâche, et un avertissement reviendrait toutes les 5 minutes. Le site avertit.

## Réalisation (développeur, 24/12/2026)
Deux branches, deux PR, dans cet ordre :
1. `feature/028-a-garde-configuration-production` : `DEMO_DATA=allowed` et le test du Blueprint, rien d'autre.
2. `feature/028-a-2-gardes` (partie de la première) : les gardes, leurs tests, la documentation et cette fiche. **À fusionner seulement après avoir vérifié dans Render que `DEMO_DATA` est présente et la recette en ligne.**

### Fichiers modifiés
- Branche 1 : `render.yaml`, `tests/render-blueprint.test.ts`.
- Branche 2, site : `apps/web/src/server/production-config.ts` et son test (nouveaux) ; `apps/web/next.config.ts` exporte maintenant une fonction, à qui Next.js donne la phase (construction ou démarrage).
- Branche 2, tâche : `apps/jobs/src/job-environment.ts` et son test, `apps/jobs/src/index.ts` (export de `ProductionJobConfigError`).
- Branche 2, démonstration : `packages/db/src/seed.ts` (`assertDemoDataAllowed`) et `seed.test.ts` (nouveau).
- Branche 2, documentation : `docs/deploiement.md`.

**CA3, documentation Render lue le 2026-12-24** (https://render.com/docs/environment-variables) : sauf mention contraire, les variables existent à la construction et au démarrage ; pour Node, seule `NODE_ENV` est notée « runtime only » (ainsi que `WEB_CONCURRENCY` et `RENDER_WEB_CONCURRENCY`, que le projet n'utilise pas). La page ne parle pas explicitement des variables saisies à la main ; la recette lit déjà `DATABASE_URL` pendant sa construction (`db:deploy`). Aucun réglage de la garde n'est donc connu comme absent à la construction ; `BETTER_AUTH_SECRET` et `DATABASE_URL` ne sont contrôlés qu'au démarrage parce que le tableau le demande.

### Comment tester
- `pnpm --filter @rdv/web test production-config` ; `pnpm --filter @rdv/jobs test job-environment` ; `pnpm --filter @rdv/db test seed.test.ts` (Docker requis, à cause de la préparation commune du paquet).
- À la main, dans `apps/web` : `SEARCH_INDEXING=1 PRIVACY_CONTROLLER_NAME=Exemple CONTACT_EMAIL=contact@example.invalid node_modules/.bin/next build` (puis `next start` sur un site construit sans le marqueur) → refus, code 1.
- À la main, dans `apps/jobs` : `SEARCH_INDEXING=1 WHATSAPP_MODE=fake node scripts/run-job.mjs scheduled` → refus, code 1.

**Vérifié le 24/12/2026** (branche 2) : `format:check`, `lint`, `typecheck`, `build` verts ; tests sans base verts : racine 95, web 1192, tâche 35, domaine 580, i18n 219, intégrations 166, base 45. Refus constatés pour de vrai, code 1 : `next build`, `next start`, tâche planifiée, `seed.mjs` avec `RENDER=true`. Contre-épreuve : 35 règles ou noms retirés un par un, chaque retrait fait échouer un test.

**Non vérifié : Docker était éteint sur le poste.** N'ont pas tourné : les tests d'intégration (`*.int.test.ts`), donc `pnpm check` en entier, et `pnpm test:e2e`. Les tests sans base de `@rdv/db` ont tourné avec une configuration temporaire, hors dépôt, sans la préparation de la base. CA8 reste ouvert. Rien n'a été vérifié chez Render.

### Points d'attention pour la revue
- **`.env.example` non modifié** (fichier interdit à l'agent). Lignes à y ajouter :
  ```
  # Recette Render seulement (ticket 028-a) : "allowed" autorise db:seed quand RENDER=true. Inutile en local, jamais en production.
  # DEMO_DATA=allowed
  # Marqueur de production (tickets 033, 037, 028-a) : "1" active les gardes du site et de la tâche planifiée. Jamais en local ni en recette.
  # SEARCH_INDEXING=1
  ```
  Vérifier d'abord que `SEARCH_INDEXING` n'y est pas déjà. `EMAIL_MODE` et `EMAIL_FROM` : au 012-a.
- **La garde contrôle les réglages, pas le code qui les lit.** Aujourd'hui `EMAIL_MODE` n'est lu nulle part (012-a) et les codes WhatsApp de connexion passent toujours par le faux (`auth-code-whatsapp-client.ts`, jusqu'au 027-z) : une production « complète » pour la garde enverrait encore ces messages en faux tant que ces tickets ne sont pas faits. Ils sont dans les dépendances du 028.
- **Pour le 028-b** : `SEARCH_INDEXING=1` doit être posé aussi sur la tâche planifiée, sinon sa garde ne s'active pas. Les listes de réglages sont exportées pour relier les deux.
- **Choix à confirmer** : `www.rendo.ma` accepté pour `SITE_URL` ; sous-domaine accepté pour `EMAIL_FROM` ; barre finale tolérée, espaces autour d'une adresse refusés (un espace devant `BETTER_AUTH_URL` retirerait « Secure » aux cookies) ; `send-reminders` lancé à la main est contrôlé comme `scheduled`, au-delà de la lettre de la fiche ; pas d'avertissement hors production dans la tâche.
- La garde du 037 (nom du responsable, contact) lève sa propre erreur avant celle-ci : si les deux échouent, on les voit en deux fois.
- `next build` peut écrire deux fois un même avertissement (Next.js charge la configuration dans deux processus).

## Revue + QA (24/12/2026)

**PR 1 (`feature/028-a-garde-configuration-production`) — verdict : vert.** Seul ajout : `DEMO_DATA=allowed` et son test.
**PR 2 (`feature/028-a-2-gardes`) — verdict : vert**, après une correction de la QA (`www`). À fusionner seulement après la vérification de `DEMO_DATA` dans Render.

Les deux verdicts valent **sous réserve de la CI des PR** : Docker était éteint sur le poste, les tests d'intégration et e2e n'ont pas tourné ici. La CI est surveillée par le chef de projet ; CA8 reste ouvert jusque-là.

### Suite (sur la branche 2, qui contient la 1)
- `format:check`, `lint`, `typecheck`, `build` : verts.
- Tests sans base : racine 95, web 1193, tâche 35, domaine 580, i18n 219, intégrations 166, base 45 (configuration temporaire hors dépôt, sans la préparation de la base) ; 0 échec.
- `pnpm check` en entier et `pnpm test:e2e` : non lancés (Docker).

### Critères d'acceptation
- CA1 : ✅ tests ; `next build` réel avec le marqueur : 19 réglages listés d'un coup, code 1.
- CA2 : ✅ tests et sorties réelles (`next build`, tâche, `db:seed`) avec des valeurs repérables : aucune n'apparaît.
- CA3 : ✅ production factice complète sans `BETTER_AUTH_SECRET` ni `DATABASE_URL` : `next build` réussit, `next start` refuse (code 1) en nommant les deux ; avec les deux, le site démarre. Documentation Render : lecture du développeur, non refaite.
- CA4 : ✅ `run-job.mjs scheduled` : refus au journal, code 1.
- CA5 : ✅ test « recette » ; `pnpm build` réel sans réglage puis avec ceux de la recette : aucun refus ni avertissement. Ni la CI ni Playwright ne posent `SEARCH_INDEXING`. Les réglages de recette viennent de `docs/deploiement.md`, pas de Render.
- CA6 : ✅ refus avant la création du client de base (test) ; `seed.mjs` réel avec `RENDER=true` : code 1.
- CA7 : ✅ diff de `render.yaml` : quatre lignes ajoutées, aucune modifiée. Dans le test, seule la liste `PUBLIC_VALUES` change.
- CA8 : ⚠️ ouvert, attend la CI des PR.

### Conditions de vérification
Réglage absent, vide, mal écrit, espaces, barre finale : ✅. Thème, police, petit écran, hors ligne : sans objet (aucun écran).

### Revue de code
Bloquant : (aucun)
Important :
- `production-config.ts` — `https://www.rendo.ma` accepté pour `SITE_URL`, contraire à la décision du 2026-12-15 (028). **Corrigé** (voir « Décisions », point 1).
- `.env.example` reste à compléter (lignes dans « Points d'attention ») : fichier interdit aux agents, non ouvert par la QA.

Mineur :
- `render.yaml`, commentaire au-dessus de `buildCommand` : dit encore que l'absence de `NODE_ENV` suffit pour charger la démonstration ; faux après la PR 2. Non corrigé, pour que la PR 2 ne touche pas `render.yaml` (pas de nouvelle synchronisation). À reprendre à la prochaine modification du fichier.

`next.config.ts` en fonction : configuration finale et en-têtes chargés par Next.js dans les phases construction, démarrage et développement, avec l'ancien fichier puis le nouveau : sorties identiques.

### Petites corrections faites par la QA (commit séparé)
- `SITE_URL` limitée à `https://rendo.ma` (barre finale tolérée), raison du refus précisée. `docs/deploiement.md` le dit.
- `docs/tests.md` : R-01 complété, partie 7.65 ajoutée.

### Tests ajoutés par la QA
- « SITE_URL en www, même avec BETTER_AUTH_URL identique : refus » ; remplace le cas qui l'acceptait.

### Contre-épreuves
13 mutations, chacune fait échouer au moins un test, toutes annulées : égalité `BETTER_AUTH_URL`/`SITE_URL`, contrôle au démarrage, `DEMO_DATA` et `WHATSAPP_APP_SECRET` retirés des listes, valeur ajoutée au message, marqueur ignoré, `SITE_URL` réduite à « finit par rendo.ma », `send-reminders`, `WHATSAPP_TOKEN` et `VIDEO_VISIBLE` de la tâche, règle `RENDER` et appel de la garde dans `seed.ts`, valeur dans `render.yaml`.

### Non vérifié
- Tests d'intégration et e2e (CI des PR). Rien chez Render : présence de `DEMO_DATA`, synchronisation, réglages réels de la recette.

## Recette PO (JJ/MM/AAAA)

## PR

- **1/2** : PR #123, fusionnée le 2026-12-24 avec l'accord du porteur.
- **Constat du 2026-12-24 (lecture dans Render)** : la recette est en ligne sur cette fusion, mais `DEMO_DATA` n'y est pas arrivée. Le Blueprint `rendo-recette` suit encore la branche `feature/006-essai-android`, pas `develop` : les changements de `render.yaml` ne sont plus synchronisés.
- **2/2** : ne pas fusionner tant que `DEMO_DATA` n'est pas présente sur le service `rendo-recette`.
- **Le 2026-12-24, avec l'accord du porteur** : `DEMO_DATA=allowed` ajoutée à la main sur le service `rendo-recette`, sans toucher aux autres variables. Le Blueprint reste à remettre sur `develop` au ticket 028.
