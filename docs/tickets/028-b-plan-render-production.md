# Ticket 028-b — Plan Render de production dans un fichier à part

- **Statut** : terminé, PR #133
- **Taille** : S
- **Étape** : 10 — Prêt pour le pilote
- **Ticket parent** : 028
- **Dépendances** : 028-a
- **Besoins** : architecture parties 5.4, 12.2 ; ADR 002
- **Recette PO** : sans objet
- **Branche** : `feature/028-b-plan-render-production`

## Besoin (porteur)
« Données hébergées en Europe » (Francfort) et budget du pilote accepté (`CLAUDE.md`). La production doit pouvoir se créer en une fois, le jour où le porteur le décide.

## Objectif
Un fichier `render.production.yaml` décrit toute la production. Il **ne fait rien** tant que le porteur ne crée pas lui-même le Blueprint qui le désigne.

## Périmètre
| Service | Contenu |
|---|---|
| Site `rendo` | branche `main`, Francfort, offre payante, migrations dans `preDeployCommand` (`pnpm db:deploy`, à adapter au piège « pnpm racine » décrit dans `render.yaml`), **jamais** `db:seed`, `healthCheckPath: /api/health` |
| Tâche planifiée `rendo-jobs` | toutes les 5 minutes, même branche et région, `BETTER_AUTH_SECRET` repris du site |
| Base `rendo-db` | PostgreSQL 18, Francfort, offre payante avec sauvegarde continue, `ipAllowList: []` |

Valeurs publiques écrites (`SITE_URL`, `BETTER_AUTH_URL`, `SEARCH_INDEXING=1`, modes `real`, interrupteurs `true`) ; toute clé et toute donnée du porteur en `sync: false`. `SEARCH_INDEXING=1` est posé **aussi sur la tâche planifiée** : c'est ce qui active sa garde.

## Fichiers concernés
- `render.production.yaml` (nouveau, à la racine)
- `tests/render-production-blueprint.test.ts` (nouveau) ; `tests/render-blueprint.test.ts` seulement si des fonctions sont mises en commun
- Modèle : `render.yaml`, commentaires compris (échecs de construction du 2026-12-14)

## Critères d'acceptation
- [x] CA1 : les trois services ci-dessus ; syntaxe, noms d'offres, prix et durée de sauvegarde vérifiés dans la documentation Render, dates et adresses en commentaire. Repères du 2026-12-24 à reconfirmer : site et tâche `0.5c-512mb`, base `0.1c-256mb` ; `preDeployCommand` existe pour un site payant, pas pour une tâche planifiée.
- [x] CA2 : aucun secret, aucun nom ni aucune adresse du porteur (dépôt public).
- [x] CA3 : toutes les variables exigées par 028-a sont déclarées sur le bon service ; un test relie les deux listes et échoue si l'une change seule.
- [x] CA4 : `render.yaml` n'est pas modifié.
- [x] CA5 : coût mensuel total écrit en tête du fichier, avec la date ; à côté, l'avertissement « espace Render à garder en Hobby : en Pro, l'URL de chaque requête est journalisée, donc les jetons des liens personnels » (ticket 028, décision du 2026-12-24).
- [x] CA6 : `pnpm check` vert.

## Tests attendus
Test racine : branche `main` partout ; Francfort partout ; pas de `db:seed`, `DEMO_DATA`, `FAKE_*` ni `STAGING_*` ; base fermée à Internet ; aucune adresse de base en clair ; clés en `sync: false` ; lien avec 028-a. Les tests racine peuvent importer le site et la tâche ; sinon, noter le moyen retenu.

## Effet de la fusion
Aucun service créé, aucune dépense. Render ne lit que le fichier désigné par un Blueprint existant : celui de la recette lit `render.yaml` (https://render.com/changelog/blueprints-now-support-custom-filenames-and-paths, lu le 2026-12-24). La fusion peut relancer une construction de la recette, comme tout changement hors de `docs/`.

## Sécurité
Déploiement depuis `main` seulement. La création du Blueprint **vaut accord de dépense** : elle revient au porteur (028).

## Changement visible
Non. Aucune capture.

## Travail en parallèle
Après 028-a. Aucun fichier commun avec le reste du lot. 028-c attend ses noms de services.

## Conditions de vérification
Sans objet (aucun écran).

## Textes exacts
Aucun.

## Hors périmètre
- Créer le Blueprint, le domaine, saisir les clés (028). Passer la recette en payant.

## Questions au porteur
Aucune ici (la dépense se décide au 028).

## Décisions
- 2026-12-24, architecte : fichier séparé plutôt que la production dans `render.yaml` (ancien CA1 du 028), pour qu'une fusion dans `develop` ne puisse jamais créer un service payant.

## Réalisation (devops, 24/12/2026)
Coût mensuel total : **15,50 $** (site 7 $, base 6 $ + 5 Go de disque 1,50 $, tâche 1 $), relevé le 2026-12-24.

### Fichiers modifiés
- `render.production.yaml` et `tests/render-production-blueprint.test.ts` (nouveaux).
- `docs/deploiement.md` : partie « Production (Render) » ; constat du 2026-12-24 sur le Blueprint de la recette, resté sur `feature/006-essai-android`.
- `docs/tests.md`, partie 7.72.
- Non modifiés : `render.yaml`, `tests/render-blueprint.test.ts`, les gardes du 028-a.

### Comment tester
- `pnpm exec vitest run tests/render-production-blueprint.test.ts`

**Vérifié le 24/12/2026** : `pnpm check` vert (3089 tests, 0 échec, dont 154 à la racine ; format, lint, types, build). Contre-épreuve : 20 modifications (15 du plan, 5 des gardes), toutes détectées. Fichier valide selon le schéma officiel de Render (https://render.com/schema/render.yaml.json). `preDeployCommand` lancée deux fois sur une base jetable locale : migrations appliquées, puis rien à faire.

**Non vérifié** : rien n'a été essayé chez Render (aucun outil agissant sur le compte n'a été utilisé).

### Points d'attention pour la revue
- **Repères de la fiche confirmés** (offres, prix, `preDeployCommand` réservé aux services payants autres que les tâches planifiées). **Manquait le disque** : 0,30 $ le Go, et 15 Go réservés par défaut (4,50 $). Choix : 5 Go, sans agrandissement automatique. Avec 1 Go, le total serait de 14,30 $, mais une base pleine est suspendue ; le disque s'agrandit, il ne se réduit jamais.
- **`preDeployCommand` lance Prisma directement**, comme `startCommand` lance Next.js : le raccourci pnpm de la construction n'est pas dans le PATH de cette commande. Le test la compare au script `db:deploy`.
- **La tâche se déploie sans attendre les migrations du site** : une migration doit rester compatible avec l'ancien et le nouveau code (`docs/deploiement.md`).
- **`WHATSAPP_TOKEN` et `WHATSAPP_PHONE_NUMBER_ID` à saisir deux fois** (fiche : « toute clé en `sync: false` »). Une reprise par `fromService`, comme `BETTER_AUTH_SECRET`, éviterait la double saisie ; à trancher au 028-c si besoin.
- **Lien avec le 028-a** : le test importe les listes et les vraies gardes du site et de la tâche (les tests racine le peuvent). `SITE_URL`, `BETTER_AUTH_URL`, les deux réglages de confidentialité, et pour la tâche `WHATSAPP_MODE` et `VIDEO_VISIBLE`, n'ont pas de liste exportée : leurs noms sont dans le test, et la garde réelle doit refuser quand l'un manque.
- **Plus tard, dans `render.yaml`** (non modifié ici) : le commentaire au-dessus de `buildCommand` est à rafraîchir. Il dit encore que l'absence de `NODE_ENV` suffit pour charger la démonstration ; depuis le 028-a, il faut aussi `DEMO_DATA=allowed`.
- Le nom de domaine n'est pas déclaré dans le plan (hors périmètre, 028).

## Revue + QA (24/12/2026)

**Verdict : vert.** Le plan est complet, sans secret, et réellement relié aux gardes du 028-a. Aucun défaut bloquant ni important.

### Tests
- Relancés par la QA : tests racine (`pnpm exec vitest run`, 154 réussis, 0 échec), `pnpm lint`, `pnpm typecheck`, `pnpm format:check` : verts.
- Non relancés : `pnpm check` complet (vert chez le développeur, 3089 tests) et `pnpm test:e2e` (aucun code de l'application modifié).

### Critères d'acceptation
- CA1 : ✅ trois services, `main` (site et tâche) et Francfort partout. Le fichier est valide selon le schéma officiel de Render, qui refuse une offre inconnue. Recoupé dans la documentation publique de Render le 24/12/2026 : offres, 7 $, 6 $, 0,30 $ le Go, 1 $ minimum pour la tâche, 15 Go de disque par défaut, 3 jours de retour arrière en Hobby, 500 minutes de construction puis 5 $ les 1 000, `preDeployCommand` réservé aux services payants hors tâches planifiées.
- CA2 : ✅ diff relu : aucun secret, aucune donnée du porteur. 17 réglages du site et 2 de la tâche en `sync: false` ; `DATABASE_URL` et `BETTER_AUTH_SECRET` fournis par Render.
- CA3 : ✅ le test importe les listes et les vraies gardes (contre-épreuves ci-dessous).
- CA4 : ✅ `render.yaml` absent du diff.
- CA5 : ✅ 7 + 6 + 1,50 + 1 = 15,50 $, date et avertissement Hobby en tête du fichier. La documentation confirme les journaux de requêtes HTTP à partir de l'offre Pro.
- CA6 : ✅ sur la foi du développeur pour la suite complète, voir « Tests ».

### Revue de code
- Migrations : `prisma migrate deploy`, la même commande que `db:deploy`, après la construction et avant la bascule. Si elle échoue, Render garde la version en ligne (https://render.com/docs/deploys). La tâche planifiée n'attend pas les migrations : c'est écrit dans le plan et dans `docs/deploiement.md`.
- Ni `db:seed`, ni `DEMO_DATA`, ni `FAKE_*`, ni `STAGING_*` ; base en `ipAllowList: []`.

Bloquant : (aucun). Important : (aucun).

Mineur, hors du diff, à traiter plus tard :
- `apps/jobs/src/job-environment.ts`, `MissingEnvironmentVariableError` : le message renvoie à « render.yaml, bloc rendo-recette-jobs », trompeur en production.
- `render.yaml` (en-tête) et `docs/deploiement.md` (passage de la recette en payant) conseillent encore `preDeployCommand: pnpm db:deploy`, que ce ticket écarte parce que le raccourci pnpm n'est pas dans le PATH de cette commande. À aligner quand `render.yaml` sera modifié.

### Petites corrections faites par la QA
- (aucune)

### Contre-épreuves
Six modifications temporaires, une par une ; chacune fait échouer `render-production-blueprint.test.ts`. Annulées, `git diff` vide.
- gardes : réglage ajouté à `REQUIRED_SETTINGS` ; `WHATSAPP_PHONE_NUMBER_ID` retiré de `PRODUCTION_REQUIRED_ENV` ;
- plan : `WHATSAPP_APP_SECRET` retiré ; `RESEND_API_KEY` écrit en clair ; base ouverte à `0.0.0.0/0` ; `db:seed` ajouté à la construction.

### Non vérifié
- Comportement réel chez Render : création du Blueprint, PATH de `preDeployCommand`, premier passage de la tâche (ticket 028). Le compte Render n'a pas été consulté, donc le constat sur la branche suivie par le Blueprint de la recette n'est pas recoupé.
- `preDeployCommand` sur une base : essai du développeur, non refait.

## Recette PO (JJ/MM/AAAA)

## PR

PR #133. Aucune capture (aucun écran).
