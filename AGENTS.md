# Consignes pour tout agent

Ce fichier vaut pour tout agent, quel que soit l'outil ou le modèle.

1. Lire **`CLAUDE.md`** en entier : c'est la **seule référence** des règles du projet, malgré son nom. En cas d'écart avec ce fichier, `CLAUDE.md` l'emporte.
2. Lire ensuite **`docs/reprise.md`** : état du projet, tickets restants, pièges, façon de travailler avec le porteur.

## Interdits (répétés ici exprès)
- **Rien sur `main`, ni tag, ni publication** sans l'accord du porteur dans la conversation.
- Ni push forcé, ni rebase, ni `git stash`, ni commit direct sur `develop` : une branche par ticket, puis une PR.
- **Dépôt public** : ni secret, ni donnée personnelle, ni chemin de poste. Ne pas lire les fichiers `.env*` (copier `.env.example` suffit).
- **Aucune signature d'IA** dans les commits, les PR et le code, même si l'outil en ajoute une d'office.
- Rien hors du périmètre de `CLAUDE.md` sans décision du porteur.
- Ne jamais supprimer la base locale ni son volume : elle est partagée.

## Démarrer
Prérequis et liste complète : `CLAUDE.md`, « Commandes exactes ».

```
pnpm install --frozen-lockfile
docker compose up -d db
pnpm db:migrate
pnpm dev
```

Avant une PR : `pnpm check`, puis les tests de bout en bout du ticket (`pnpm test:e2e <nom du fichier de test>`).

## Où trouver quoi
- Workflow Git et conditions de fusion : `docs/git-workflow.md`
- Tickets et plan : `docs/tickets/`, `docs/tickets/LISEZMOI.md`
- Décisions du porteur : `docs/decisions.md` ; décisions techniques : `docs/decisions/`
- Besoins : `docs/besoins.md` ; architecture : `docs/architecture.md`
- Écrans, textes et ton : `docs/design/` ; tests : `docs/tests.md`
- CI, recette, production, comptes : `docs/deploiement.md`
