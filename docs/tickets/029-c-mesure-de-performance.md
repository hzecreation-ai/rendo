# Ticket 029-c — Mesure de performance reproductible

- **Statut** : en revue
- **Taille** : S
- **Étape** : 10 — Prêt pour le pilote
- **Ticket parent** : 029
- **Dépendances** : aucune
- **Besoins** : contexte d'usage (réseau plus faible hors des villes) ; architecture partie 11 et complément du 2026-12-15 ; ADR 007, complément 2
- **Recette PO** : sans objet
- **Branche** : `feature/029-c-mesure-de-performance`

## Besoin (porteur)
« Les clients vont surtout utiliser leur mobile » (réponse du 2026-12-14).

## Objectif
Une commande mesure la page du client et la page de présentation sur un téléphone simulé avec un réseau lent, et dit si le budget est tenu. Réalisé par le `devops`.

## Périmètre
Commande locale `pnpm perf` : site construit et démarré, Lighthouse mobile, comparaison au budget. Pas en CI pour l'instant (minutes et résultats instables).

| Page | JavaScript initial | Affichage principal (LCP) |
|---|---|---|
| Présentation (`/` et `/ar`) | 150 Ko au plus | 2,5 s au plus |
| C1 (`/demo-salma`, `/demo-karim`, `/demo-yasmine` : un thème chacun) | 180 Ko au plus | 2,5 s au plus |

## Fichiers concernés
- `scripts/perf.mjs` (nouveau, ou l'emplacement déjà utilisé pour les scripts racine) ; `package.json` ; `pnpm-lock.yaml`
- `docs/tests.md` : usage et premier relevé
- À lire : `e2e/playwright.config.ts` (base propre, jeu de démonstration, démarrage du site), `docs/architecture.md` partie 11

## Critères d'acceptation
- [x] CA1 : `pnpm perf` marche sur un poste prêt pour les tests, avec sa propre base et son propre port ; elle arrête ce qu'elle a lancé, et rien d'autre.
- [x] CA2 : trois mesures par page, valeur médiane gardée ; réglages de réseau et de processeur écrits dans le script.
- [x] CA3 : taille du JavaScript mesurée **compressée**, comme dans l'ADR 007 (complément 2) ; retrouver l'ordre de grandeur du relevé du ticket 033.
- [x] CA4 : tableau clair en sortie, page par page ; code de sortie non nul si un budget est dépassé.
- [x] CA5 : premier relevé daté dans `docs/tests.md`, polices comprises. Budget dépassé → fiche `BUG-NNN`, pas de budget modifié.
- [x] CA6 : une seule dépendance de développement ajoutée (Lighthouse), version exacte figée et notée ici ; `pnpm check` vert.

## Tests attendus
Unitaires de la comparaison au budget et du calcul de la médiane, sur un résultat enregistré ; aucune mesure réelle dans `pnpm check`.

## Sécurité
Mesure locale seulement, jamais sur la recette ni un site extérieur. Désactiver l'envoi de rapports d'erreurs de Lighthouse. Vérifier les alertes connues de la version choisie.

## Changement visible
Non. Aucune capture.

## Travail en parallèle
Seul ticket du lot à changer `pnpm-lock.yaml`. `package.json` racine : lui seul aussi. 027-x change C1 et C3 : relancer la mesure après sa fusion.

## Conditions de vérification
- [x] Dans les trois thèmes (A, B, C) pour C1
- [x] Hors ligne / réseau lent : réseau lent simulé
- [x] Français et arabe (droite à gauche) : présentation

## Textes exacts
Aucun.

## Hors périmètre
- Améliorer la performance ; mesure sur un vrai téléphone (029) ; CI.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte : reprend le CA4 du 029. Accord donné pour Lighthouse comme dépendance de développement.

## Réalisation (devops, 24/12/2026)
Critères : CA1 à CA6 tenus (CA6 : `pnpm check` vert le 24/12/2026).

- **Lighthouse 13.9.1**, version exacte, seule dépendance ajoutée (`devDependencies` de la racine). Aucune alerte connue sur elle ni sur ses dépendances (`pnpm audit`, 24/12/2026). Les deux alertes « high » affichées existaient avant : `effect` (par `prisma`) et `mysql2` (par `better-auth`).
- **Rapports d'erreurs** : seule la ligne de commande de Lighthouse sait en envoyer ; elle n'est jamais utilisée, et `enableErrorReporting: false` est posé en plus.
- **Navigateur** : Chromium sans fenêtre de Playwright, déjà installé pour les tests de bout en bout.
- **Base** : base jetable `rdv_test_run_…` de `@rdv/db/testing`, dont la suppression refuse tout autre nom.
- **Polices** : comparées aussi à leur budget de l'architecture (100 Ko), en plus des deux colonnes du tableau ci-dessus.
- **Relevé** : budget tenu sur les cinq pages, pas de fiche BUG. Chiffres et conditions : `docs/tests.md`, 7.66.

### Fichiers modifiés
- `scripts/perf.mjs` (commande), `scripts/perf-budget.ts` (budget, médiane, tableau)
- `tests/perf-budget.test.ts`, `tests/fixtures/perf-demo-karim.json`
- `package.json`, `pnpm-lock.yaml`, `tsconfig.json` (`scripts/` ajouté à la vérification des types)
- `docs/tests.md` (7.66), `docs/deploiement.md`

### Comment tester
`pnpm install --frozen-lockfile`, base démarrée, puis `pnpm perf`. Tests unitaires seuls : `pnpm exec vitest run tests/perf-budget.test.ts`.

### Points d'attention pour la revue
- **Méthode de mesure** : `simulate` donne environ 0,9 s sur `/ar` ; `devtools`, plus sévère, a donné 2,62 s poste occupé (au-dessus de 2,5 s), puis 2,13 s relancée seule. L'architecture ne nomme pas la méthode ; `simulate` est le réglage par défaut de Lighthouse, retenu avant la première mesure. À confirmer par l'architecte.
- Le site local est en `http` : la négociation TLS n'est pas comptée.
- Vite pose `NODE_ENV=development` dans le processus : la commande remet `production` pour le site mesuré.
- 027-x change C1 et C3 : relancer `pnpm perf` après sa fusion.
- `pnpm perf` n'est pas dans le tableau des commandes de `CLAUDE.md` ni dans les autorisations de `.claude/settings.json` : à ajouter par le chef de projet ou le porteur.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
