# Ticket 028-b — Plan Render de production dans un fichier à part

- **Statut** : à faire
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
- [ ] CA1 : les trois services ci-dessus ; syntaxe, noms d'offres, prix et durée de sauvegarde vérifiés dans la documentation Render, dates et adresses en commentaire. Repères du 2026-12-24 à reconfirmer : site et tâche `0.5c-512mb`, base `0.1c-256mb` ; `preDeployCommand` existe pour un site payant, pas pour une tâche planifiée.
- [ ] CA2 : aucun secret, aucun nom ni aucune adresse du porteur (dépôt public).
- [ ] CA3 : toutes les variables exigées par 028-a sont déclarées sur le bon service ; un test relie les deux listes et échoue si l'une change seule.
- [ ] CA4 : `render.yaml` n'est pas modifié.
- [ ] CA5 : coût mensuel total écrit en tête du fichier, avec la date ; à côté, l'avertissement « espace Render à garder en Hobby : en Pro, l'URL de chaque requête est journalisée, donc les jetons des liens personnels » (ticket 028, décision du 2026-12-24).
- [ ] CA6 : `pnpm check` vert.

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

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
