# Rendo

Application web et mobile de prise de rendez-vous pour les professionnels de service au Maroc : lien de réservation, agenda, rappels WhatsApp et visio. Interface en français et en arabe.

Le produit n'est pas encore en production. État et suite : [`docs/reprise.md`](docs/reprise.md).

## Pile technique
TypeScript, Next.js 16, React 19, Tailwind CSS 4, next-intl, PostgreSQL 18, Prisma 7, Better Auth, LiveKit (visio), WhatsApp Cloud API (rappels). Appli Android : le site, publié en Trusted Web Activity. Hébergement : Render. Tests : Vitest, Playwright, axe.

## Prérequis
- Node 24.24.0 et pnpm 10.22.0
- Docker démarré (base PostgreSQL locale, port 5433)
- un fichier `.env.local` à la racine, copié de `.env.example`
- pour les tests de bout en bout, une fois par poste, depuis `e2e/` : `pnpm exec playwright install chromium webkit`

## Lancer en local
```
pnpm install --frozen-lockfile
docker compose up -d db
pnpm db:migrate
pnpm db:seed
pnpm dev
```
`pnpm db:seed` charge trois professionnels fictifs (facultatif).

## Lancer les tests
```
pnpm check
pnpm test:e2e
```
`pnpm check` : mise en forme, lint, types, tests unitaires et d'intégration, build. `pnpm test:e2e` : Playwright. Les tests de visio demandent en plus un serveur LiveKit local : [`docs/deploiement.md`](docs/deploiement.md), « Builder et tester en local ».

## Plan du dépôt
| Dossier | Contenu |
|---|---|
| `apps/web` | site et serveur (Next.js) |
| `apps/jobs` | tâche planifiée (rappels, e-mails, effacements) |
| `apps/android` | fabrication de l'appli Android |
| `packages/domain` | logique métier, sans base ni réseau |
| `packages/db` | modèle de données, migrations, accès à la base |
| `packages/integrations` | WhatsApp, visio, e-mail, et leurs faux |
| `packages/i18n` | textes en français et en arabe |
| `e2e`, `tests` | tests de bout en bout ; garde-fous du dépôt |
| `docs` | besoins, architecture, design, tickets, décisions |

## Documents
- Règles du projet : [`CLAUDE.md`](CLAUDE.md) ; entrée pour un agent : [`AGENTS.md`](AGENTS.md)
- [Besoins](docs/besoins.md), [architecture](docs/architecture.md), [design](docs/design/principes.md)
- [Plan et tickets](docs/tickets/LISEZMOI.md), [décisions du porteur](docs/decisions.md)
- [Workflow Git](docs/git-workflow.md), [tests](docs/tests.md), [déploiement](docs/deploiement.md)
