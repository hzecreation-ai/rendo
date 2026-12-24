# Ticket 029-c — Mesure de performance reproductible

- **Statut** : terminé, PR #127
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
- 2026-12-24, architecte : la méthode `simulate` fait foi pour le budget de la partie 11 (réglage par défaut de Lighthouse, stable même sur un poste occupé). `devtools` reste indicative : ses deux relevés de `/ar` restent dans `docs/tests.md`, sans entrer dans `pnpm perf` ni dans le code de sortie. Juge final : le vrai téléphone, au 029 ; au-delà de 2,5 s, une fiche BUG, sans toucher au budget.
- 2026-12-24, architecte : `pnpm audit`, deux alertes « high » antérieures au 029-c, rien à faire maintenant. `effect` 3.20.0 (GHSA-7589-6fvf-x4pw) : chargé seulement par la ligne de commande Prisma, pour notre propre configuration. `mysql2` 3.24.4 (GHSA-f763-mv98-7rv9) : dépendance de `prisma`, jamais utilisée avec PostgreSQL. Ni `overrides` ni montée de version. À rouvrir si une 7.x corrigée sort, si une alerte touche un chemin utilisé, ou au passage à Prisma 8.

## Réalisation (devops, 24/12/2026)
Critères : CA1 à CA6 tenus (CA6 : `pnpm check` vert le 24/12/2026).

- **Lighthouse 13.9.1**, version exacte, seule dépendance ajoutée (`devDependencies` de la racine). Aucune alerte connue sur elle ni sur ses dépendances (`pnpm audit`, 24/12/2026). Les deux alertes « high » affichées existaient avant : `effect` (par `prisma`) et `mysql2` (par `prisma`).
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

## Revue + QA (24/12/2026)

**Verdict : vert.** Mesure juste et budget tenu ; quatre défauts du nettoyage et du contrôle de port, corrigés dans la passe (commit séparé).

### Suite
- `pnpm perf` complet (build compris, 2 min 39), puis relancé sans build après la dernière correction : code 0, budget tenu sur les cinq pages les deux fois ; port 3190 libéré, base supprimée.
- `pnpm lint` et `pnpm typecheck` : 0 erreur. Tests racine : 111 réussis. `@rdv/db` : 336 réussis.
- Laissés à la CI de la PR : tests des autres paquets et `pnpm test:e2e`.

### Critères d'acceptation
- CA1 : ✅ après corrections ; arrêts simulés à différents moments (voir « Contre-épreuves »).
- CA2 : ✅ trois passages, médiane par grandeur ; réglages écrits dans `scripts/perf.mjs`.
- CA3 : ✅ recoupé sans Lighthouse : scripts du HTML téléchargés compressés avec `curl`, 134,5 Ko sur `/` et 153,0 Ko sur `/demo-karim`, contre 134,8 et 153,3 Ko (relevé du 033 : 134,4 Ko).
- CA4 : ✅ tableau et code 0 vus ; dépassement : tests unitaires et lecture (code 1 essayé à la main par l'auteur, non rejoué).
- CA5 : ✅ relevé daté, polices comprises ; mêmes tailles retrouvées.
- CA6 : ✅ `pnpm-lock.yaml` : ajouts seulement, tous tirés par Lighthouse 13.9.1. Rien de mesuré dans `pnpm check`.

### Conditions de vérification
Trois thèmes, français et arabe (présentation), réseau lent simulé : ✅.

### Revue de code
Bloquant : aucun.

Important (corrigés) :
- `scripts/perf.mjs`, lancement du navigateur : au Ctrl+C pendant un passage, Playwright terminait lui-même la commande (code 130) avant la fin du nettoyage. **Base jetable laissée, reproduit.** Ses gestionnaires de signaux sont désactivés.
- `scripts/perf.mjs`, nettoyage : la liste était modifiée pendant son parcours, l'arrêt du site pouvait être sauté. Sans effet visible sous Windows ; site orphelin possible sous Linux et macOS.
- `scripts/perf.mjs`, port : contrôlé avant le build seulement. Deux `pnpm perf` lancés ensemble depuis deux worktrees : le second pouvait mesurer le site du premier. Port recontrôlé avant le démarrage, et mesure refusée si notre site s'est arrêté.
- `packages/db/src/testing.ts` : migrations en échec ou interrompues, la base créée restait sur le serveur partagé. Elle est supprimée ; profite à tous les tests d'intégration.

Mineur (laissés) :
- Un arrêt forcé (gestionnaire des tâches) laisse la base `rdv_test_run_…` : inévitable.
- Un signal reçu par la commande seule pendant le build n'arrête pas ce build, qui finit de lui-même. Un Ctrl+C au terminal atteint les deux.

Rapports d'erreurs de Lighthouse : ✅ vérifié dans son code, l'envoi n'est branché que par sa ligne de commande, et demande `enableErrorReporting`, ici à `false`.

### Tests ajoutés par la QA
- `tests/perf-cleanup.test.ts` : 4 cas (ordre inverse et une seule fois, retrait ou ajout pendant le nettoyage, étape en échec).
- `packages/db/src/testing.int.test.ts` : base supprimée quand les migrations échouent.

### Contre-épreuves
- Ancien parcours de la liste remis dans `scripts/perf-cleanup.ts` : le test du site oublié échoue ; annulé.
- En-têtes comptés dans `scripts/perf-budget.ts` : le test du corps compressé échoue ; annulé.
- `testing.int.test.ts` lancé avant la correction : échoue.
- Arrêt pendant un passage : base laissée avant la correction, plus aucune après (6 essais) ; 5 autres arrêts entre 0,3 et 3,5 s après le lancement, rien de laissé.

### Non vérifié
- Ctrl+C au clavier : le signal a été simulé dans le processus. Linux et macOS.
- Deux `pnpm perf` réellement simultanés : correction relue, non essayée.
- Vrai téléphone (029).

## Recette PO (JJ/MM/AAAA)

## PR

PR #127. Aucun changement visible : pas de captures à valider.
