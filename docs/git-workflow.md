# Workflow Git du projet

Inspiré de **Git Flow** (branches `main` / `develop` / `feature` / `release` / `hotfix`), adapté à une petite équipe d'agents. S'applique même en usage personnel.

## Branches
| Branche | Rôle | Qui y écrit |
|---|---|---|
| `main` | **Production** : uniquement des versions livrées, chacune taguée `vX.Y.Z` | fusion depuis `release/*` ou `hotfix/*`, par le tech lead, après accord du porteur |
| `develop` | **Intégration de la prochaine version** : toujours compilable et verte | fusion des PR validées (4 conditions ci-dessous) |
| `feature/NNN-titre` | Un ticket = une branche, créée depuis `develop` | le développeur du ticket |
| `fix/BUG-NNN-titre` | Correction d'un bug trouvé sur `develop` | développeur |
| `ci/titre` | Infrastructure (CI, build), créée depuis `develop` ; même cycle qu'une feature | devops |
| `docs/titre` | Documentation seule (besoins, architecture, design) | analyste, architecte, designer, PO |
| `release/X.Y.Z` | Stabilisation d'une version (numéro, notes de version, derniers correctifs) | tech lead / devops |
| `hotfix/X.Y.Z` | Correctif urgent sur la production, depuis `main` | développeur, puis fusion dans `main` **et** `develop` |
| `integration/vagueN` | **Exception encadrée** : regrouper plusieurs tickets **déjà verts un par un** (revue + QA) pour une seule CI et une seule fusion, quand ils se touchent ou pour économiser la CI. **Accord du porteur** requis. | tech lead |

## Travail en parallèle : worktrees
Chaque agent qui écrit travaille dans **son propre worktree** (un dossier voisin du dépôt, sur sa branche) :
`git worktree add ../<projet>-NNN feature/NNN-titre`.
La passe « revue + QA » se fait dans un worktree séparé de celui du développeur.
**Pas de `git stash`** : committer sur la branche de travail.

## Cycle d'un ticket
1. **Début** : `git switch develop && git switch -c feature/NNN-titre` (ou `git worktree add -b …`) ; ticket → « en cours ».
2. **Développement + tests** sur la branche ; commits petits et clairs.
3. **Revue + QA** (agent `qa`, une seule passe) ; corrections sur la même branche ; verdict écrit dans le ticket.
4. **Recette PO** si le ticket touche une règle métier, une valeur ou un texte visible.
5. **Mise à jour** : `git merge develop` dans la branche (**jamais de rebase d'une branche déjà poussée**) ; sur le poste, `pnpm check` et les tests de bout en bout **liés au ticket** seulement ; la suite complète est passée par la CI avant la fusion (décision 43 du 2026-12-16).
6. **Essai sur l'appareil de test** pour tout changement visible (ou « non vérifié » écrit dans le ticket).
7. **Pull request** → `develop` (modèle : `.github/pull_request_template.md`).
8. **Attendre la CI** : `gh pr checks N --watch`, puis **relire la liste complète** : chaque vérification attendue doit être présente et réussie (`pass`) ou sautée (`skipping`). Depuis le ticket 057, **18 réussies** : `changes`, `check`, `integration`, `build`, `e2e build du site`, `e2e partie 1/12` à `12/12`, `e2e` ; et **1 sautée**, `captures-022c` (détail dans `docs/deploiement.md`, « Vérifications à attendre avant une fusion »). « Aucune vérification signalée » veut dire « pas encore lancée » : attendre.
8 bis. **PR à jour avant la fusion** (décision 39 du 2026-12-15 : la recette se met en ligne dès la fusion, sans repasser la CI) : juste avant de fusionner, vérifier que la branche contient le dernier `develop` (`git merge-base --is-ancestor origin/develop origin/<branche>`). Sinon : `git merge develop` dans la branche, envoyer, attendre de nouveau toute la CI.
9. **Décision du tech lead** (section « PR » du ticket).
10. **Fusion**, seulement si les **4 conditions** sont réunies :
    1. passe revue + QA **verte, écrite dans le ticket** ;
    2. **CI réellement verte** (étape 8) ;
    3. **changement visible** : captures ou essai sur l'appareil **contrôlés par l'équipe** ; la validation du porteur n'est plus demandée depuis le 2026-12-28 (décision 62) ;
    4. **accord du porteur** : depuis le 2026-12-17 (décision 48), il est donné d'avance pour les fusions dans `develop` quand les conditions 1 à 3 sont remplies ; le chef de projet demande seulement s'il a un doute ou un point important. Toujours demander pour `main`, les tags et les publications.

    Commande : `gh pr merge N --merge --subject "Fusion PR #N : résumé"` (**jamais** `--squash` ni `--rebase`) ; en PR locale : `git merge --no-ff feature/NNN-titre -m "Fusion feature/NNN-titre : résumé"`.
11. **Fin de ticket** (checklist) :
    - [ ] `git switch develop && git pull --ff-only`
    - [ ] `git worktree remove ../<projet>-NNN` (et celui de la revue + QA)
    - [ ] `git branch -d feature/NNN-titre`
    - [ ] `git worktree prune`
    - [ ] ticket → « terminé — fusionné dans develop (date) »
    - [ ] installation sur l'appareil de test si le changement est important

## Livraison d'une version
1. `release/X.Y.Z` depuis `develop` : numéro de version, notes de version (`CHANGELOG.md`), derniers correctifs uniquement.
2. Tests complets + essai sur l'appareil de test.
3. **Accord du porteur**, puis fusion dans `main` + **tag `vX.Y.Z`**, puis fusion retour dans `develop`.
4. Build de livraison signé (`.github/workflows/release.yml`, lancé à la main ; le porteur garde la clé de signature) et diffusion par le porteur.

## Correctif urgent (hotfix)
`hotfix/X.Y.Z` depuis `main` → correction + test → accord du porteur → fusion dans `main` + tag → fusion dans `develop`.

## Conventions
- Commits : `type(portée): résumé` en français — types `feat`, `fix`, `test`, `docs`, `refactor`, `build`, `ci`, `chore` ; référence du ticket dans le corps (`Ticket : 014`).
- Messages de fusion : `Fusion PR #N : résumé` (ou `Fusion feature/NNN-titre : résumé` en local).
- Versions : SemVer `MAJEUR.MINEUR.CORRECTIF` (première version publique = `1.0.0` ; versions de test `0.x`).
- Jamais de commit direct sur `main` ni `develop` ; jamais de secret dans un commit ; pas de push forcé.
- Une PR = un ticket (sauf `integration/vagueN` encadrée) ; pas de PR rouge en CI.
- **Aucune mention d'assistant IA** (co-auteur, signature, « généré par ») dans les commits, les PR ni les fichiers versionnés.

## Dépôt distant et PR
- **Recommandé** : dépôt GitHub (le porteur le crée et en reste propriétaire) → vraies pull requests, CI GitHub Actions, protection des branches `main` et `develop`. Un dépôt **public** a des minutes de CI gratuites (voir `docs/deploiement.md`, « Quotas GitHub »).
- En attendant : PR « locales » — la branche est revue par le tech lead (diff `develop...feature/…`), sa décision est consignée dans le ticket (section « PR »), puis fusion locale.
- Les branches de travail s'envoient librement (décision 48). **Tout envoi sur `main`, tag, publication ou création de dépôt demande l'accord explicite du porteur.**
