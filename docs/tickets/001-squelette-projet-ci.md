# Ticket 001 — Squelette du projet et commandes locales

- **Statut** : terminé — fusionné dans develop (2026-12-14)
- **Taille** : M
- **Étape** : 1 — Les fondations
- **Ticket parent** : aucun
- **Dépendances** : Node 24.24.0 installé sur le poste (fait par le porteur le 2026-12-14) ; autorisations des commandes dans `.claude/settings.json` (mises en place par le porteur le 2026-12-14)
- **Besoins** : périmètre point 7 (web et mobile, une seule base de code) ; architecture parties 3, 4, 11, 12 ; ADR 001, 002, 006 (test garde-fou des fuseaux)
- **Recette PO** : sans objet
- **Branche** : `feature/001-squelette`

## Besoin (porteur)
« Je pense que ça sera un SaaS multi domaine, avec une app web et mobile. » (décision 3) ; « Je valide tout » (décision 17, architecture). Il faut une base de projet propre et testée avant tout écran.

## Objectif
Le dépôt contient le squelette décrit en partie 4 de l'architecture, avec les outils figés (fichier de verrouillage) ; les commandes de `CLAUDE.md` existent et passent au vert **en local**. La CI GitHub Actions est un ticket à part (031), parce qu'elle dépend du dépôt distant. Réalisé par un `developpeur` ou par le `devops`.

## Critères d'acceptation
- [x] CA1 : espace de travail pnpm avec `apps/web` (Next.js 16, App Router, TypeScript, Tailwind CSS 4), `apps/jobs`, `packages/domain`, `packages/db`, `packages/integrations`, `packages/i18n`, `e2e/` ; noms de paquets `@rdv/*` ; `packageManager` figé à pnpm 10.22.0 ; `engines.node` = 24.24.0 ; `.nvmrc` ou équivalent. `apps/android` n'est pas créé ici (ticket 025).
- [x] CA2 : versions de la partie 3.3 de l'architecture installées et figées dans `pnpm-lock.yaml` ; compatibilité TypeScript 7 / Next.js 16.5 vérifiée : si elle échoue, dernière 6.x, et l'écart est écrit dans la partie « Réalisation » et signalé à l'architecte (point 13.2).
- [x] CA3 : `pnpm check` lance mise en forme (Prettier), lint (ESLint), types, tests unitaires et d'intégration (Vitest), build ; `pnpm format`, `pnpm test:e2e` (Playwright, Chromium et WebKit, formats téléphone et ordinateur), `pnpm dev`, `pnpm build`, `pnpm db:migrate`, `pnpm --filter @rdv/domain test` existent et fonctionnent comme écrit dans `CLAUDE.md`.
- [x] CA4 : règle ESLint sur les dépendances entre modules (partie 4) : un import interdit (par ex. `domain` → `db`) fait échouer `pnpm check` ; prouvé par un test ou une contre-épreuve consignée.
- [x] CA5 : `docker-compose.yml` avec un service `db` PostgreSQL 18 ; `.env.example` listant les variables de la partie 5.4 **sans aucune valeur** ; `.env.local` ignoré par Git.
- [x] CA6 : route `/api/health` qui répond « ok » si la base répond, et une erreur sinon ; test d'intégration.
- [x] CA7 : page d'accueil provisoire (texte neutre, sans design) qui s'affiche ; un test Playwright l'ouvre en Chromium et WebKit ; un contrôle axe ne trouve aucune violation critique ou sérieuse.
- [x] CA8 : test garde-fou des fuseaux (ADR 006) dans `packages/domain` : `Africa/Casablanca` est à UTC+0 le 2027-02-15 et le 2027-07-01.
- [x] CA9 : en-têtes de sécurité de base (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors`) posés par l'application ; test qui les vérifie.
- [ ] CA10 : *(retiré le 2026-12-14 : la CI GitHub Actions est le ticket 031.)*
- [x] CA11 : `CLAUDE.md` (« Commandes exactes » et « Prérequis ») confirmé ou corrigé par le chef de projet d'après le rapport ; `docs/deploiement.md` et `docs/tests.md` (partie 1.3) remplis avec les mêmes commandes ; conventions de nommage du code proposées dans le rapport.
- [x] CA12 : suite complète verte en local (`pnpm check` puis `pnpm test:e2e`) ; aucun fichier personnel, chemin du poste ni secret dans les fichiers ajoutés (le dépôt sera public, décision 20.1).

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : la page provisoire s'ouvre en format téléphone et ordinateur
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : `/api/health` sans base
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun texte définitif : la page d'accueil provisoire est remplacée au ticket 008.

## Hors périmètre
- Langues, thème et composants (tickets 007 et 032) ; modèle de données (ticket 002) ; mise en ligne (ticket 005) ; appli Android (ticket 025).
- CI GitHub Actions (ticket 031) ; relecture avant le premier envoi (ticket 030).
- Toute création de dépôt distant ou envoi (`git push`) : décision du porteur.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : les conventions de nommage du code sont proposées par le développeur dans son rapport et recopiées dans `CLAUDE.md` par le chef de projet.
- 2026-12-14, PO : avis — ticket à découper en « squelette et commandes locales » puis « CI GitHub Actions » (deux chantiers ; la CI dépend du dépôt distant, décision du porteur). Décision de découpage laissée à l'architecte (`docs/revues/2026-12-14-ordre-des-etapes-po.md`, partie 2).
- 2026-12-14, architecte : découpé comme le proposait le PO. Ce ticket garde le squelette et les commandes locales ; la CI devient le ticket 031 (étape 2), après la relecture de ce qui sera publié (030) et la création du dépôt public par le porteur (décision 20.1). Le nom du fichier du ticket est gardé.

## Réalisation (développeur, 14/12/2026)

### Ce qui a été fait
- **Espace de travail pnpm** : `apps/web` (Next.js 16.5.1, App Router, Tailwind CSS 4), `apps/jobs`, `packages/domain`, `packages/db`, `packages/integrations`, `packages/i18n`, `e2e/`. Paquets `@rdv/web`, `@rdv/jobs`, `@rdv/domain`, `@rdv/db`, `@rdv/integrations`, `@rdv/i18n`, `@rdv/e2e`. Les paquets sont publiés en TypeScript source (`exports` → `src/index.ts`) et compilés par Next.js (`transpilePackages`). `apps/android` non créé (ticket 025).
- **Versions figées** : sans `^` ni `~` dans chaque `package.json` (`savePrefix: ""` dans `pnpm-workspace.yaml`) et dans `pnpm-lock.yaml`. `packageManager: pnpm@10.22.0`, `engines` Node 24.24.0 et pnpm 10.22.0, `.npmrc` `engine-strict=true`, `.nvmrc`.
- **Commandes** (scripts de `package.json` racine) : `check`, `format`, `format:check`, `lint`, `typecheck`, `test`, `test:e2e`, `build`, `dev`, `db:generate`, `db:migrate`, `db:deploy`. Détail : `docs/deploiement.md` et `docs/tests.md` (1.3).
- **Règle des dépendances entre modules** (`eslint.config.mjs`) : `import/no-restricted-paths` (chaque import est résolu en fichier : attrape `@rdv/db` comme `../../db/src`) + `no-restricted-imports` (`domain` sans React, Next, Prisma, pg, `node:*`… ; `livekit-server-sdk` et `web-push` seulement dans `integrations`). Prouvée par `tests/module-boundaries.test.ts` (12 imports interdits, 7 autorisés) et par une contre-épreuve à la main : un fichier `packages/domain/src/forbidden-sample.ts` contenant `import { getDb } from "@rdv/db"` fait échouer `pnpm lint` (code 1, message « Dépendance interdite entre modules… ») ; fichier supprimé ensuite, lint revenu au vert.
- **Base** : `docker-compose.yml`, service `db` PostgreSQL **18.7**, port **5433** du poste (le 5432 est déjà pris sur le poste de travail), nom de projet fixe `rdv-pro` (un seul conteneur et un seul volume pour tous les worktrees), base `rdv_test` créée au premier démarrage (`docker/postgres/init/`). `.env.example` liste les 14 variables de la partie 5.4, sans valeur ; `.env.local` ignoré par Git (règle `.env.*` déjà présente).
- **Prisma 7.10.1** (`packages/db`) : schéma sans modèle (ticket 002), adresse de la base dans `prisma.config.ts` (lue dans `DATABASE_URL`, `.env.local` racine chargé par `dotenv`), client généré dans `src/generated/prisma` (ignoré par Git, généré par `postinstall`), adaptateur `@prisma/adapter-pg` avec délai de connexion de 3 s.
- **`/api/health`** : `{"status":"ok"}` (200) si la base répond, `{"status":"error"}` (503) si elle ne répond pas ou si `DATABASE_URL` manque ; jamais mis en cache. Tests d'intégration sur la vraie base (`packages/db/src/health.int.test.ts`, `apps/web/src/app/api/health/route.int.test.ts`).
- **En-têtes de sécurité** (`apps/web/src/security-headers.ts`, posés par `next.config.ts` sur toutes les adresses) : CSP avec `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` ; en-tête `X-Powered-By` retiré. Testés en unitaire et sur le site construit (Playwright).
- **Page d'accueil provisoire** : titre « RDV Pro » et « Le site est en préparation. », sans design, `lang="fr"`, non indexée. Playwright : s'affiche, axe sans violation critique ou sérieuse, en-têtes présents, aucune erreur dans la console (donc la CSP ne bloque rien), en Chromium et WebKit, téléphone et ordinateur.
- **Garde-fou des fuseaux** (ADR 006) : `getUtcOffsetMinutes(timeZone, instant)` dans `packages/domain/src/time/time-zone.ts` ; `Africa/Casablanca` à UTC+0 le 2027-02-15 et le 2027-07-01 ; contrôles Paris (+60/+120), Toronto (−300), Kolkata (+330), UTC, fuseau inconnu refusé. Couverture de `domain` : 100 % (seuil 90 %).
- `docs/deploiement.md` (commandes locales) et `docs/tests.md` (1.3) remplis. `.editorconfig` : indentation à 2 espaces pour TS/JS/CSS/SQL (alignée sur Prettier) ; `.gitignore` : fichiers produits par Next.js, Prisma, Playwright.

### Versions figées (vérifiées sur le registre npm le 2026-12-14)
| Outil | Version | Où |
|---|---|---|
| Node / pnpm | 24.24.0 / 10.22.0 | `engines`, `packageManager` |
| TypeScript | **6.0.3** (écart, voir ci-dessous) | racine |
| Next.js / `@next/env` / `eslint-config-next` | 16.5.1 | web / racine |
| React / React DOM | 19.3.1 | web |
| `@types/react` / `@types/react-dom` / `@types/node` | 19.3.3 / 19.3.0 / 24.19.5 | web / racine |
| Tailwind CSS / `@tailwindcss/postcss` | 4.3.5 | web |
| next-intl | 4.17.3 | web |
| better-auth | 1.7.30 | web |
| livekit-client / `@livekit/components-react` | 2.26.3 / 2.9.26 | web |
| livekit-server-sdk / web-push / `@types/web-push` | 2.20.2 / 4.0.0 / 3.6.4 | integrations |
| libphonenumber-js | 1.13.18 | domain |
| prisma / `@prisma/client` / `@prisma/adapter-pg` | **7.10.1** (dernière 7.x ; `latest` = 8.0.0-rc.43, écartée) | db |
| dotenv | 18.0.10 | db |
| PostgreSQL (image Docker) | 18.7 | docker-compose.yml |
| Vitest / `@vitest/coverage-v8` / Vite | 5.1.2 / 5.1.2 / 8.4.3 | racine, domain |
| `@playwright/test` / `@axe-core/playwright` | 1.66.0 / 4.14.1 | e2e |
| ESLint / `@eslint/js` | **9.39.5** (écart, voir ci-dessous) | racine |
| typescript-eslint / eslint-plugin-import / eslint-import-resolver-typescript / globals | 8.75.0 / 2.32.0 / 3.10.1 / 16.4.0 | racine |
| Prettier | 3.10.3 | racine |
| Bubblewrap | non installé (ticket 025, `apps/android`) | — |

### Écarts (à signaler à l'architecte, point 13.2)
1. **TypeScript 6.0.3 au lieu de 7.0.2.** TypeScript 7.0.2 (la version réécrite en Go) n'expose plus l'API JavaScript classique : son paquet n'exporte que `version.cjs` et des API marquées `unstable`. Or Next.js 16.5 s'en sert pour vérifier les types au build, et `typescript-eslint` 8.75.0 comme `eslint-config-next` 16.5.1 déclarent `typescript >=4.8.4 <6.1.0`. D'où la dernière 6.x (6.0.3). À rouvrir quand Next.js et typescript-eslint accepteront TypeScript 7.
2. **ESLint 9.39.5 au lieu de 10.17.0.** Les plugins inclus par `eslint-config-next` 16.5.1 (`eslint-plugin-react` 7.37.5, `eslint-plugin-jsx-a11y` 6.10.2, `eslint-plugin-import` 2.32.0) n'acceptent pas encore ESLint 10. **Attention** : npm marque désormais ESLint 9.39.5 « plus maintenu » (« This version is no longer supported »). À rouvrir dès qu'une version de `eslint-config-next` accepte ESLint 10.
3. **Vite 8.4.3 ajouté** : Vitest 5 le demande comme dépendance « paire » (il ne l'installe plus lui-même).
4. **Bibliothèques installées sans être encore utilisées** (pour figer les versions de la partie 3.3, comme le demande CA2) : next-intl, better-auth, livekit-client, `@livekit/components-react` (web) ; livekit-server-sdk, web-push (integrations) ; libphonenumber-js (domain : bibliothèque pure, sans entrée-sortie — l'emplacement final est à confirmer au ticket qui s'en sert).
5. **Port 5433** pour la base locale (au lieu de 5432, déjà pris sur le poste).

### Fichiers
- Racine : `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `.npmrc`, `.nvmrc`, `tsconfig.base.json`, `tsconfig.json`, `vitest.config.ts`, `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `docker-compose.yml`, `docker/postgres/init/01-create-test-database.sql`, `.env.example`, `tests/module-boundaries.test.ts` ; modifiés : `.gitignore`, `.editorconfig`.
- `apps/web/` : `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `src/app/api/health/route.ts`, `src/app/api/health/route.int.test.ts`, `src/security-headers.ts`, `src/security-headers.test.ts`.
- `apps/jobs/` : `package.json`, `tsconfig.json`, `src/index.ts`.
- `packages/domain/` : `package.json`, `tsconfig.json`, `vitest.config.ts`, `src/index.ts`, `src/time/time-zone.ts`, `src/time/time-zone.test.ts`.
- `packages/db/` : `package.json`, `tsconfig.json`, `vitest.config.ts`, `prisma.config.ts`, `prisma/schema.prisma`, `src/index.ts`, `src/client.ts`, `src/health.ts`, `src/health.int.test.ts`, `src/testing.ts`.
- `packages/integrations/`, `packages/i18n/` : `package.json`, `tsconfig.json`, `src/index.ts`.
- `e2e/` : `package.json`, `tsconfig.json`, `playwright.config.ts`, `tests/home.spec.ts`.
- Docs : `docs/deploiement.md`, `docs/tests.md`, cette fiche.

### Comment tester
1. `pnpm install --frozen-lockfile`
2. `docker compose up -d db` (Docker Desktop démarré)
3. Une fois par poste : `pnpm exec playwright install chromium webkit` depuis `e2e/`
4. `pnpm check` puis `pnpm test:e2e`
5. Contre-épreuve CA4 : créer `packages/domain/src/x.ts` avec `import { getDb } from "@rdv/db";` → `pnpm lint` échoue ; supprimer le fichier.
6. Essai à la main : poser `DATABASE_URL=postgresql://rdv:rdv@localhost:5433/rdv` dans `.env.local` (racine), `pnpm db:migrate`, `pnpm dev`, ouvrir `http://localhost:3000` et `http://localhost:3000/api/health` (→ `{"status":"ok"}`).

Résultats du 14/12/2026 (poste Windows, Docker démarré) :
- `pnpm check` : vert. Vitest : **35 tests** (19 règles d'architecture, 7 domain, 2 db, 7 web dont 3 d'intégration sur la vraie base), build Next.js réussi.
- `pnpm test:e2e` : **16 tests** verts (4 tests × Chromium/WebKit × téléphone/ordinateur).
- `pnpm dev` : page d'accueil 200 avec en-têtes ; `/api/health` → `{"status":"ok"}` *(rectifié après la revue + QA : ce premier essai passait `DATABASE_URL` par le terminal, pas par `.env.local` ; avec `.env.local` seul, la route répondait 503 — voir « Corrections après revue + QA »)*. `pnpm db:migrate` : « Already in sync » ; sans `DATABASE_URL` : « Connection url is empty ».

### Conventions de nommage du code (proposition, à recopier dans `CLAUDE.md`)
- **Paquets** : `@rdv/<module>` ; dossiers `apps/<appli>`, `packages/<module>` ; chaque paquet expose son point d'entrée `src/index.ts` (pas d'import d'un fichier interne d'un autre paquet).
- **Fichiers** : `kebab-case.ts` (`time-zone.ts`, `security-headers.ts`) ; composants React en `kebab-case.tsx` aussi, le composant exporté en `PascalCase` ; fichiers spéciaux de Next.js tels que Next les nomme (`page.tsx`, `layout.tsx`, `route.ts`).
- **Tests** : à côté du fichier testé ; `*.test.ts` (sans base ni réseau), `*.int.test.ts` (avec PostgreSQL), `e2e/tests/*.spec.ts` (Playwright). Intitulés des tests en français ; identifiants de cas stables (`X-NNN`) dans l'intitulé quand le plan de test en donne.
- **Identifiants** : en anglais ; `camelCase` pour variables et fonctions, `PascalCase` pour types, interfaces et composants, `SCREAMING_SNAKE_CASE` pour les constantes de module et les valeurs d'énumération (`CLAY`, `NIGHT_SAFFRON`, comme l'ADR 007) ; pas de préfixe `I` pour les interfaces ; booléens en `is…`/`has…`/`can…`.
- **Fonctions** : verbe d'abord (`getDb`, `createDbClient`, `isDatabaseReachable`, `buildSecurityHeaders`).
- **Instants** : suffixe `At` (`startsAt`, `dueAt`), en `Date` UTC ; durées avec leur unité (`appointmentDurationMin`, `CONNECTION_TIMEOUT_MS`) ; fuseaux IANA en `timeZone`.
- **Base** (ticket 002) : modèles Prisma en `PascalCase` singulier, champs en `camelCase`, énumérations en `SCREAMING_SNAKE_CASE`, comme la partie 5.2 de l'architecture.
- **Commentaires et messages d'erreur internes** en français ; textes visibles uniquement par clés de traduction (ticket 007).
- **Mise en forme** : imposée par Prettier (`.prettierrc.json` : 2 espaces, guillemets doubles, point-virgule, 110 colonnes).

### Points d'attention pour la revue
- **CSP avec `'unsafe-inline'` pour les scripts** : Next.js insère de petits scripts en ligne ; la seule alternative (un « nonce » par requête) obligerait à rendre chaque page à la demande, contraire aux pages statiques de l'ADR 007. `'unsafe-eval'` seulement en développement. Les tickets visio (022) et notifications (024) devront élargir `connect-src`/`media-src`. Pas de `Strict-Transport-Security` : à poser à la mise en ligne (ticket 005), le HTTPS étant géré par l'hébergeur.
- **Tests d'intégration** : ils échouent (et ne sont pas sautés) si la base n'est pas démarrée ; c'est voulu. Ils utilisent la base `rdv_test`, jamais `rdv`. Le test « base injoignable » vise le port 1 de la machine locale (refus immédiat, pas de réseau).
- **Scripts d'installation ignorés** (`@prisma/engines`, `prisma`, `@swc/core`, `@parcel/watcher`) : listés dans `ignoredBuiltDependencies` ; génération, migrations, build et tests fonctionnent sans eux. pnpm affiche encore un avertissement sur une installation déjà faite avant ce réglage.
- **`pnpm test:e2e` reconstruit le site** (`next build`) avant Playwright pour ne jamais tester un build périmé ; port 3100 (changer `E2E_PORT` si deux worktrees lancent leurs tests en même temps).
- **Commande « un seul test » corrigée** : la forme prévue `pnpm --filter @rdv/domain test -- slots.test.ts` ne filtre pas (pnpm transmet `--` tel quel à Vitest, qui ignore ce qui suit : vérifié sur `@rdv/web`, 2 fichiers lancés au lieu de 1). Forme qui marche : `pnpm --filter @rdv/domain test slots.test.ts` (vérifié : 1 fichier sur 2). Avec un seul fichier choisi dans `domain`, le seuil de couverture (90 %) pourra échouer quand `domain` aura plusieurs modules : à ajuster au ticket 003 si besoin.
- `.editorconfig` modifié (2 espaces pour le code), hors liste du ticket mais nécessaire pour être cohérent avec Prettier.
- Non vérifié sur l'appareil de test (téléphone du porteur) : page provisoire sans enjeu visuel ; formats téléphone couverts par Playwright (Pixel 7, iPhone 15).

### Corrections après revue + QA, 2026-12-14
1. **Bloquant — `.env.local` de la racine non lu par `next dev` ni `next start`.** Cause confirmée dans le code de `@next/env` : `loadEnvConfig` renvoie son premier chargement en mémoire (celui que Next.js fait pour `apps/web`) ; et le rechargement forcé proposé par la QA (`forceReload`) remet `process.env` à son état initial, en effaçant les variables posées entre-temps (sauf `__NEXT_PRIVATE*`). Correction : nouvelle fonction `loadRootEnv` (`apps/web/src/load-root-env.ts`), appelée par `next.config.ts`, qui lit `.env.local` à la racine avec `process.loadEnvFile` de Node.js : relu à chaque appel, sans rien effacer, et sans jamais remplacer une variable déjà posée (terminal, CI, hébergeur). `@next/env` passe en dépendance de développement (il ne sert plus qu'au test).
   - Test `apps/web/src/load-root-env.test.ts` (3 cas) : lecture **après** un premier chargement de `@next/env` (le cas du bogue) ; une variable déjà posée garde la priorité ; sans fichier, rien n'est fait.
   - Contre-épreuve : en remettant l'ancien appel (`loadEnvConfig(repositoryRoot)`) dans la fonction, le premier cas échoue (`expected undefined to be 'depuis-la-racine'`) ; code rétabli, 3/3 verts.
   - Essai réel, avec un `.env.local` temporaire à la racine du worktree (seulement `DATABASE_URL` vers la base `rdv`) et **aucune** `DATABASE_URL` dans le terminal : `pnpm dev` → `/api/health` **200 `{"status":"ok"}`** ; `pnpm build` puis `next start` → **200 `{"status":"ok"}`**. Serveurs arrêtés, fichier temporaire supprimé.
2. **Important — modules Node sans préfixe `node:` permis dans `domain`.** `eslint.config.mjs` interdit maintenant toute la liste `builtinModules` de `node:module` (72 modules) et leurs sous-chemins (`crypto`, `fs/promises`, `os`…), en plus de `node:*`. Trois cas ajoutés à `tests/module-boundaries.test.ts` (`crypto`, `fs/promises`, `os`). Contre-épreuve : sans la liste, ces 3 cas échouent ; liste remise, 30/30 verts.
3. **Mineur — `packages/db/src/testing.ts`** : `||` au lieu de `??` ; une `TEST_DATABASE_URL` vide compte comme absente.
4. **Non traités ici, relevant du ticket 030** (cités sur demande du chef de projet) : `apps/web/AGENTS.md` (fichier écrit par `next dev`, à garder ou ignorer) ; faille « haute » signalée par `pnpm audit` dans `effect` (amené par l'outil `prisma`, dépendance de développement, absent du site) ; adresse e-mail de l'auteur dans les commits.

Fichiers touchés : `apps/web/next.config.ts`, `apps/web/src/load-root-env.ts`, `apps/web/src/load-root-env.test.ts`, `apps/web/package.json`, `pnpm-lock.yaml`, `eslint.config.mjs`, `tests/module-boundaries.test.ts`, `packages/db/src/testing.ts`, cette fiche.

Suite complète après corrections (14/12/2026, Docker démarré) : `pnpm check` vert, Vitest **49 tests** (30 règles d'architecture, 7 `domain` à 100 % de couverture, 2 `db`, 10 `web` dont 3 d'intégration) ; `pnpm test:e2e` **16 tests** verts. Aucun serveur laissé en marche.

## Revue + QA (14/12/2026)

**Verdict : rouge** (un bloquant, petit à corriger). Le squelette est propre, les tests sont solides et la suite est verte, mais `pnpm dev` ne lit pas le `.env.local` de la racine : en local, `/api/health` répond 503 alors que la base tourne.

Passe faite dans un worktree séparé (`rdv-pro-001-qa`, branche `qa/001-squelette` partie de `feature/001-squelette`, la branche étant prise par le worktree du développeur) : le commit de test et ce commit de revue sont à reporter sur `feature/001-squelette` (avance rapide).

### Suite complète
- Commandes : `pnpm install --frozen-lockfile`, `pnpm check`, puis `pnpm test:e2e` (`E2E_PORT=3197` pour ne pas gêner le worktree du développeur). Base `rdv-pro-db-1` (port 5433) démarrée.
- Résultat `pnpm check` : vert. Prettier, ESLint (0 avertissement), types, build Next.js (`/` statique, `/api/health` dynamique). Vitest : **43 tests**, 0 échec, 0 ignoré (27 règles d'architecture dont 8 ajoutées par la QA, 7 `domain` avec couverture 100 % des lignes, 2 `db`, 7 `web` dont 3 d'intégration).
- Résultat `pnpm test:e2e` : **16 tests** verts (4 tests × Chromium/WebKit × téléphone/ordinateur), 0 échec.

### Critères d'acceptation
- CA1 : ✅ lecture : 7 paquets `@rdv/*` aux bons emplacements, `packageManager: pnpm@10.22.0`, `engines.node` 24.24.0, `.nvmrc`, `engine-strict=true` ; pas d'`apps/android`.
- CA2 : ✅ versions installées conformes à la partie 3.3 (`pnpm -r list`), sans `^` ni `~`, figées dans `pnpm-lock.yaml`. Écarts TypeScript et ESLint vérifiés sur le registre npm (voir « Écarts déclarés »).
- CA3 : ❌ `pnpm check`, `pnpm format` (aucune modification), `pnpm test:e2e`, `pnpm build`, `pnpm db:migrate` (« Already in sync », `.env.local` racine lu par Prisma), `pnpm --filter @rdv/domain test` et la forme « un seul fichier » sans `--` (1 fichier lancé ; avec `--` : 2 sur 2, l'écart est confirmé) fonctionnent. **Mais `pnpm dev` ne lit pas `.env.local` à la racine** : voir le bloquant.
- CA4 : ✅ `tests/module-boundaries.test.ts` + contre-épreuves (ci-dessous).
- CA5 : ✅ `docker-compose.yml` (`postgres:18.7`, service `db`, port lié à `127.0.0.1` seulement) ; `.env.example` : les 14 variables de la partie 5.4, toutes vides ; `git check-ignore` confirme `.env`, `.env.local`, `.env.production` ignorés et `.env.example` suivi.
- CA6 : ✅ route et tests d'intégration (base OK → 200, base injoignable → 503, sans `DATABASE_URL` → 503). Réserve : en usage local la route répond 503 (bloquant ci-dessous), ce que les tests ne voient pas parce qu'ils posent `DATABASE_URL` eux-mêmes.
- CA7 : ✅ `e2e/tests/home.spec.ts` : page affichée, axe sans violation critique ou sérieuse, Chromium et WebKit.
- CA8 : ✅ `time-zone.test.ts` (2027-02-15 et 2027-07-01 à UTC+0) + contre-épreuve.
- CA9 : ✅ unitaire + Playwright sur le site construit ; vu aussi à la main sur `pnpm dev` (CSP avec `'unsafe-eval'` en développement seulement, `X-Powered-By` absent).
- CA11 : sans objet pour la QA (chef de projet). À noter pour lui : `CLAUDE.md` garde encore `test -- slots.test.ts` et « Node 24 est à installer ».
- CA12 : ⚠️ suite verte ; aucun secret ni chemin du poste dans le diff (recherche sur `C:\`, nom d'utilisateur, adresses, mots de passe, jetons ; `pnpm-lock.yaml` sans chemin absolu). Points à trancher au ticket 030 : voir « Mineur ».

### Conditions de vérification
- Petit écran : ✅ (Pixel 7, iPhone 15 et ordinateur, Playwright) ; états erreur : ✅ (`/api/health` sans base et sans `DATABASE_URL`) ; thème, police agrandie, hors ligne, valeurs extrêmes : sans objet (page provisoire, non cochées).

### Revue de code
Bloquant :
- `apps/web/next.config.ts:9` — `loadEnvConfig(repositoryRoot)` ne charge rien : `@next/env` garde en cache le premier chargement (celui que Next.js fait pour `apps/web`) et sort aussitôt si `__NEXT_PROCESSED_ENV` est posé. Résultat mesuré avec `DATABASE_URL` dans `.env.local` à la racine : `pnpm dev` → `/api/health` **503** ; même chose avec `next start`. Avec la même adresse posée dans le terminal : 200 `{"status":"ok"}`. Le pas 6 de « Comment tester » et la ligne « `pnpm dev` : … `{"status":"ok"}` » ne se reproduisent donc pas sur un poste propre. Correction essayée par la QA puis annulée : `loadEnvConfig(repositoryRoot, isDev, undefined, true)` (rechargement forcé) → 200 `{"status":"ok"}` sous `pnpm dev`. À corriger par le développeur, avec une preuve (test ou contre-épreuve consignée), et à revérifier sous `next start`.

Important :
- `eslint.config.mjs:21-40` — la liste des modules Node interdits dans `domain` est partielle : `import { randomUUID } from "crypto"` (ou `"path"`, `"os"`…, sans le préfixe `node:`) passe le lint **et** les types (vérifié : `tsc` à 0 dans `packages/domain`, `types: []` ne suffit pas). Proposition : remplacer `"fs"`, `"net"`, `"http"`, `"https"`, `"child_process"` par `...builtinModules` de `node:module` (et leurs sous-chemins `x/*`), et ajouter un cas « domain → crypto (sans node:) » au test.

Mineur :
- `apps/web/AGENTS.md` — fichier écrit par `next dev` pour les assistants de code, versionné mais absent de la liste « Fichiers ». Le garder ou l'ignorer (`.gitignore`) est à trancher par le tech-lead avant la publication (ticket 030).
- `pnpm audit` : 1 faille « haute » (`effect` ≤ 3.22.0, déni de service par expression régulière), amenée par l'outil `prisma` (dépendance de développement, pas dans le site). À suivre à la prochaine montée de Prisma 7.x.
- `packages/db/src/testing.ts:9` — `??` : une `TEST_DATABASE_URL` vide donne une adresse vide ; `||` serait plus sûr. Sans effet aujourd'hui.
- Pour le ticket 030 (dépôt public), hors de ce diff : les commits portent l'adresse e-mail personnelle de l'auteur ; `docs/deploiement.md` (texte antérieur au ticket) cite un logiciel installé sur le poste et le dossier d'installation de Node.
- Prisma affiche à chaque commande un encart « mettez à jour vers `prisma@latest` » (une 8.0 rc) : à ne pas suivre (partie 3.3).

Écarts déclarés par le développeur :
- TypeScript 6.0.3 : **justifié** (vérifié : `typescript-eslint` 8.75.0 et `eslint-config-next` 16.5.1 demandent `typescript >=4.8.4 <6.1.0` ; 6.0.3 est la dernière 6.x). À signaler à l'architecte (13.2).
- ESLint 9.39.5 : **justifié** (`eslint-plugin-react` 7.37.5, dernière version, demande `eslint ^9.7` au plus) ; 9.39.5 porte l'étiquette npm `maintenance` mais aussi la mention « no longer supported ». Risque accepté pour un outil de développement ; à rouvrir dès qu'`eslint-config-next` accepte ESLint 10.
- Port 5433 et nom de projet compose fixe : **justifiés** (port lié à `127.0.0.1` seulement ; un seul conteneur et un seul volume pour tous les worktrees, cohérent avec « jamais de `down -v` »).
- Bibliothèques installées sans usage : **acceptable** (CA2 demande de figer les versions) ; `livekit-server-sdk` et `web-push` déjà fermés hors d'`integrations` par le lint.
- CSP avec `'unsafe-inline'` pour les scripts : **acceptable pour la page provisoire**, avec `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`. À réexaminer à la mise en ligne (ticket 005, avec `Strict-Transport-Security`), quand les pages réelles existeront.
- `.editorconfig` : **justifié** (aligné sur Prettier, 2 espaces).
- Commande « un seul test » sans `--` : **confirmée** par la QA (avec `--` : 2 fichiers sur 2 ; sans : 1).
- Vite 8.4.3 ajouté : justifié (dépendance « paire » de Vitest 5).

### Petites corrections faites par la QA (commit séparé)
- Aucune dans le code.

### Tests ajoutés par la QA
- `tests/module-boundaries.test.ts`, 8 cas interdits (commit séparé) : domain → i18n, domain → db par import dynamique, db → i18n, i18n → db, integrations → db par chemin relatif, jobs → web, web → jobs, domain → Next.js. Chaque zone de la règle a maintenant au moins un cas.
- `docs/tests.md` : partie 2 (cas S-R, S-E, S-A du squelette).

### Contre-épreuves
- Fichier `packages/domain/src/forbidden-sample.ts` avec `import { getDb } from "@rdv/db"` → `pnpm lint` code 1, « Dépendance interdite entre modules … `domain` ne dépend d'aucun autre module » ; fichier supprimé.
- Zone `domain` réduite dans `eslint.config.mjs` → 3 cas de `module-boundaries` échouent ; zone `i18n` réduite → les 2 cas `i18n` échouent (dont un ajouté par la QA) ; annulées.
- `security-headers.ts` : `frame-ancestors 'self'` → « interdit l'affichage du site dans un cadre » échoue ; annulée.
- `packages/db/src/health.ts` : `return true` dans le `catch` → « répond faux … quand la base ne répond pas » échoue ; annulée.
- `route.ts` : `reachable = true` en cas d'erreur → « répond 503 quand DATABASE_URL n'est pas définie » échoue ; annulée.
- `time-zone.ts` : +60 au résultat → les 2 garde-fous Casablanca et 3 autres cas échouent ; annulée.
- Base injoignable (`TEST_DATABASE_URL` vers le port 1) → « répond vrai quand la base répond » échoue (pas sauté).
- `git status` et `git diff` vides après chaque annulation.

### Non vérifié
- Non vérifié sur l'appareil de test (téléphone du porteur) : page provisoire sans enjeu visuel ; formats téléphone couverts par Playwright.
- Arrêt réel du conteneur de base (partagé entre agents) : remplacé par une adresse injoignable.
- CI GitHub Actions (ticket 031).

### Seconde passe (14/12/2026)

**Verdict : vert.** Le bloquant et le point important sont corrigés et prouvés ; la suite complète est verte. Passe faite dans le worktree `rdv-pro-001-qa2` (branche `qa/001-squelette-2`, partie de `f39fd90`).

- **Bloquant (`.env.local` racine)** : ✅ corrigé (`apps/web/src/load-root-env.ts`, `process.loadEnvFile`). Essai réel avec `DATABASE_URL` seulement dans `.env.local` à la racine, rien dans le terminal : `pnpm dev` → `/api/health` 200 `{"status":"ok"}` ; `next start` → 200 `{"status":"ok"}`. Priorité du terminal : `DATABASE_URL` posée dans le terminal vers une base injoignable → 503 sous `pnpm dev` et sous `next start` (la variable du terminal l'emporte sur le fichier). Le choix de `process.loadEnvFile` plutôt que le rechargement forcé de `@next/env` (qui efface les variables posées entre-temps) est justifié.
- **Important (`crypto` dans `domain`)** : ✅ `import { randomUUID } from "crypto"` dans `packages/domain/src/` → `eslint` code 1, « Dépendance interdite entre modules … `domain` est une logique pure » ; 3 cas ajoutés au test (`crypto`, `fs/promises`, `os`).
- **Mineur `testing.ts`** : ✅ `||` à la place de `??`.
- **Suite complète** : `pnpm check` vert, Vitest **49 tests** (30 règles d'architecture, 7 `domain` à 100 % des lignes, 2 `db`, 10 `web` dont 3 nouveaux pour `loadRootEnv`), 0 échec ; `pnpm test:e2e` (`E2E_PORT=3197`) **16 tests** verts.
- **Contre-épreuve** : `loadRootEnv` rendu inopérant (appel à `process.loadEnvFile` retiré) → le test « lit .env.local de la racine même après le premier chargement de Next.js » échoue, et `pnpm dev` → `/api/health` 503 ; annulée, `git diff` vide.
- Remarques mineures de la première passe non reprises (`AGENTS.md`, `pnpm audit`, points pour le ticket 030) : non bloquantes, toujours à trancher au ticket 030.
- Non vérifié : appareil de test (sans enjeu visuel), CI (ticket 031).

## Recette PO (JJ/MM/AAAA)
Sans objet (voir en-tête).

## PR
**PR locale** (pas de dépôt distant : tickets 030 puis 031), `feature/001-squelette` → `develop`. Décision du tech-lead, 2026-12-14 : **approuvée**, fusion par `git merge --no-ff`.

- **Forme** : un seul ticket ; branche à jour avec `develop` ; 9 commits conformes aux conventions, sans mention d'IA ni co-auteur ; les commits de la revue + QA (`qa/001-squelette`, `qa/001-squelette-2`) sont déjà dans la branche. Diff relu : aucun secret (`.env.example` sans valeur ; `rdv`/`rdv` = identifiants du conteneur local, lié à `127.0.0.1`, commentés comme tels), aucun chemin du poste ni donnée personnelle dans les fichiers ajoutés, `pnpm-lock.yaml` sans chemin absolu. Fichiers hors liste justifiés (`.editorconfig` ; `apps/web/AGENTS.md`, voir ticket 030).
- **Fond** : CA1 à CA9, CA11, CA12 cochés (CA10 retiré, ticket 031) ; revue + QA verte écrite (seconde passe), bloquant, point important et mineur traités et prouvés ; écarts TypeScript 6.0.3 et ESLint 9.39.5 justifiés, à signaler à l'architecte (13.2) ; `docs/deploiement.md`, `docs/tests.md` et `CLAUDE.md` à jour.
- **4 conditions** : (1) revue + QA verte : oui ; (2) CI non exécutée : pas de dépôt distant ; la suite locale fait foi : `pnpm check` relancé par le tech-lead dans `rdv-pro-001` → vert (Prettier, ESLint, types, Vitest 49 tests : 30 architecture, 7 `domain`, 2 `db`, 10 `web`, build Next.js) ; `pnpm test:e2e` vert à la seconde passe QA (16 tests) ; (3) changement visible : sans objet (page provisoire) ; (4) accord du porteur : non applicable sans dépôt distant.
- **À traiter au ticket 030 (dépôt public)**, non traité ici :
  1. Adresse e-mail personnelle de l'auteur dans tous les commits (à remplacer par une adresse « noreply » avant le premier envoi, ou à accepter par le porteur).
  2. `apps/web/AGENTS.md` : texte écrit par `next dev` pour les assistants de code ; recommandation : le retirer du dépôt et l'ajouter au `.gitignore` (il reste dans l'historique ; à accepter ou non).
  3. `docs/deploiement.md` (texte antérieur au ticket) : nom d'un logiciel installé sur le poste et dossier d'installation de Node ; à généraliser.
  4. `CLAUDE.md`, `.claude/` et les mentions des agents dans `docs/` : décider ce qui est publié.
  5. `pnpm audit` : faille « haute » dans `effect` (outil `prisma`, développement seulement) ; à suivre à la prochaine 7.x.
