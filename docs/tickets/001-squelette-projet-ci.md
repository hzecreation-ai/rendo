# Ticket 001 — Squelette du projet et intégration continue

- **Statut** : à faire
- **Taille** : M
- **Étape** : 1 — Les fondations
- **Ticket parent** : aucun
- **Dépendances** : Node 24.24.0 installé sur le poste (action du porteur, voir `docs/tickets/LISEZMOI.md`) ; autorisations des commandes dans `.claude/settings.json` validées avec le porteur (devops, liste en `docs/architecture.md` partie 12.3)
- **Besoins** : périmètre point 7 (web et mobile, une seule base de code) ; architecture parties 3, 4, 11, 12 ; ADR 001, 002, 006 (test garde-fou des fuseaux)
- **Recette PO** : sans objet
- **Branche** : `feature/001-squelette-ci`

## Besoin (porteur)
« Je pense que ça sera un SaaS multi domaine, avec une app web et mobile. » (décision 3) ; « Je valide tout » (décision 17, architecture). Il faut une base de projet propre, testée et vérifiée automatiquement, avant tout écran.

## Objectif
Le dépôt contient le squelette décrit en partie 4 de l'architecture, avec les outils figés (fichier de verrouillage) ; les commandes de `CLAUDE.md` existent et passent au vert en local et dans la CI GitHub Actions. Réalisé par le `devops` (CI) et un `developpeur` (squelette), ou par le `devops` seul.

## Critères d'acceptation
- [ ] CA1 : espace de travail pnpm avec `apps/web` (Next.js 16, App Router, TypeScript, Tailwind CSS 4), `apps/jobs`, `packages/domain`, `packages/db`, `packages/integrations`, `packages/i18n`, `e2e/` ; noms de paquets `@rdv/*` ; `packageManager` figé à pnpm 10.22.0 ; `engines.node` = 24.24.0 ; `.nvmrc` ou équivalent. `apps/android` n'est pas créé ici (ticket 025).
- [ ] CA2 : versions de la partie 3.3 de l'architecture installées et figées dans `pnpm-lock.yaml` ; compatibilité TypeScript 7 / Next.js 16.5 vérifiée : si elle échoue, dernière 6.x, et l'écart est écrit dans la partie « Réalisation » et signalé à l'architecte (point 13.2).
- [ ] CA3 : `pnpm check` lance mise en forme (Prettier), lint (ESLint), types, tests unitaires et d'intégration (Vitest), build ; `pnpm format`, `pnpm test:e2e` (Playwright, Chromium et WebKit, formats téléphone et ordinateur), `pnpm dev`, `pnpm build`, `pnpm db:migrate`, `pnpm --filter @rdv/domain test` existent et fonctionnent comme écrit dans `CLAUDE.md`.
- [ ] CA4 : règle ESLint sur les dépendances entre modules (partie 4) : un import interdit (par ex. `domain` → `db`) fait échouer `pnpm check` ; prouvé par un test ou une contre-épreuve consignée.
- [ ] CA5 : `docker-compose.yml` avec un service `db` PostgreSQL 18 ; `.env.example` listant les variables de la partie 5.4 **sans aucune valeur** ; `.env.local` ignoré par Git.
- [ ] CA6 : route `/api/health` qui répond « ok » si la base répond, et une erreur sinon ; test d'intégration.
- [ ] CA7 : page d'accueil provisoire (texte neutre, sans design) qui s'affiche ; un test Playwright l'ouvre en Chromium et WebKit ; un contrôle axe ne trouve aucune violation critique ou sérieuse.
- [ ] CA8 : test garde-fou des fuseaux (ADR 006) dans `packages/domain` : `Africa/Casablanca` est à UTC+0 le 2027-02-15 et le 2027-07-01.
- [ ] CA9 : en-têtes de sécurité de base (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors`) posés par l'application ; test qui les vérifie.
- [ ] CA10 : `.github/workflows/ci.yml` : jobs `changes`, `check`, `integration` (service PostgreSQL 18), `e2e`, `build`, en parallèle après `changes` ; une modification de `docs/` seule saute les jobs de build ; versions des actions vérifiées dans leur dépôt officiel (date notée). Les noms exacts des vérifications sont écrits dans `docs/deploiement.md`.
- [ ] CA11 : `CLAUDE.md` (« Commandes exactes » et « Prérequis ») confirmé ou corrigé par le chef de projet d'après le rapport ; `docs/deploiement.md` et `docs/tests.md` (partie 1.3) remplis avec les mêmes commandes ; conventions de nommage du code proposées dans le rapport.
- [ ] CA12 : suite complète verte en local ; CI verte dès qu'un dépôt distant existe (sinon « CI non exécutée : pas de dépôt distant » écrit dans le ticket).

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
- Langues, thème et composants (ticket 007) ; modèle de données (ticket 002) ; mise en ligne (ticket 005) ; appli Android (ticket 025).
- Toute création de dépôt distant ou envoi (`git push`) : décision du porteur.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : les conventions de nommage du code sont proposées par le développeur dans son rapport et recopiées dans `CLAUDE.md` par le chef de projet.
- 2026-12-14, PO : avis — ticket à découper en « squelette et commandes locales » puis « CI GitHub Actions » (deux chantiers ; la CI dépend du dépôt distant, décision du porteur). Décision de découpage laissée à l'architecte (`docs/revues/2026-12-14-ordre-des-etapes-po.md`, partie 2).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
