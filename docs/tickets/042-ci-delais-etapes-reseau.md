# Ticket 042 — CI : délais et nouvelles tentatives des étapes réseau des tests de bout en bout

- **Statut** : terminé — fusionné dans develop (2026-12-16, PR #38)
- **Taille** : S
- **Étape** : 2 — Le code en ligne (infrastructure, ajouté le 2026-12-16)
- **Ticket parent** : aucun
- **Dépendances** : 031 (CI) ; réalisé par le `devops`
- **Besoins** : architecture parties 11, 12.1 (CI)
- **Recette PO** : sans objet
- **Branche** : `ci/delai-install-deps`

## Besoin (porteur)
« oui lance le ticket devops » (accord du porteur du 2026-12-16). Deux fois le 2026-12-16 (PR #32 et PR #36), la vérification `e2e partie 2/4` est restée bloquée à l'étape `pnpm exec playwright install-deps chromium webkit` jusqu'au délai du job (20 min), puis a été annulée ; une relance à la main a suffi les deux fois. Chaque blocage retarde la fusion d'une vingtaine de minutes.

## Objectif
Un serveur de paquets lent ou muet ne bloque plus une partie des tests de bout en bout jusqu'à l'annulation : l'étape réessaie seule, puis échoue vite avec un message clair si le réseau reste mauvais.

## Critères d'acceptation
- [x] CA1 : l'étape des bibliothèques système (`install-deps`) a un délai par essai et un délai d'étape, et réessaie seule (3 essais au plus) ; un essai interrompu ne laisse pas la machine dans un état cassé.
- [x] CA2 : l'étape `playwright install chromium webkit` reçoit la même protection ; les autres étapes réseau sont examinées (décision notée dans `docs/deploiement.md`).
- [x] CA3 : aucune nouvelle action tierce ni dépendance ; les commandes de `CLAUDE.md` restent lancées telles quelles.
- [x] CA4 : les 9 vérifications et leurs noms sont inchangés (`changes`, `check`, `integration`, `build`, `e2e partie 1/4` à `4/4`, `e2e`).
- [x] CA5 : règle écrite dans `docs/deploiement.md` (section « Intégration continue », « Étapes réseau »).
- [ ] CA6 : la CI de la PR passe au vert avec les neuf vérifications (essai réel des nouvelles étapes).

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : miroir apt lent (cause réelle des deux blocages)
- [x] États vide, chargement, erreur : essai raté, trois essais ratés
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun (rien de visible dans le produit).

## Hors périmètre
- Mettre en cache les paquets apt (écarté pour l'instant, raison dans `docs/deploiement.md`).
- Changer le découpage des tests, leur nombre de parties ou les vérifications attendues.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-16, porteur : « oui lance le ticket devops ».

## Réalisation (devops, 2026-12-16)
**Cause trouvée dans les journaux** des deux parties annulées : l'étape n'était pas figée. La liste des paquets arrivait vite, mais le miroir Ubuntu d'Azure envoyait les ≈ 220 Mo de paquets à ≈ 50 à 120 Ko/s (≈ 8 Mo/s d'habitude). Une simple relance de la même commande sur le même miroir risquait donc d'être aussi lente.

Ce qui change dans `.github/workflows/ci.yml` (job `e2e-partie` seulement) :
- **Installer les navigateurs** : 3 essais au plus de 3 min chacun (`timeout`), étape bornée à 10 min.
- **Télécharger les bibliothèques système des navigateurs** (nouvelle étape) : la commande Playwright, en administrateur, avec l'option apt « téléchargement seul » (`APT::Get::Download-Only`, par `APT_CONFIG`) et un délai de connexion apt de 30 s. 3 essais au plus de 2 min chacun, étape bornée à 8 min. Rien n'est installé à ce stade : l'interrompre ne casse rien, et les paquets reçus restent pour l'essai suivant (la progression s'additionne). Au 3e essai, le miroir Azure est retiré de la liste des miroirs de la machine (jetable) : apt passe aux miroirs officiels d'Ubuntu.
- **Installer les bibliothèques système des navigateurs** : commande de `CLAUDE.md` inchangée, étape bornée à 4 min ; les paquets sont déjà sur la machine.
- Délai du job `e2e partie N/4` : 25 min au lieu de 20, pour que les nouvelles tentatives aient le temps de servir (parties de 8 à 14 min d'habitude).

### Fichiers modifiés
- `.github/workflows/ci.yml`
- `docs/deploiement.md` (« Jobs », « Caches », nouvelle partie « Étapes réseau : délais et nouvelles tentatives »)
- `docs/tickets/042-ci-delais-etapes-reseau.md`, `docs/tickets/LISEZMOI.md`

### Comment tester
1. Syntaxe : `pnpm exec prettier --check .github/workflows/ci.yml` → conforme ; lecture par `js-yaml` (déjà dans `node_modules`) → six jobs, délais attendus ; actionlint 1.7.12 (avec shellcheck, commande de `docs/deploiement.md`) → aucune remarque.
2. Boucle de téléchargement jouée en local avec de faux `sudo` (deux échecs puis un succès) : deux avertissements, miroir Azure retiré au 3e essai seulement, sortie 0.
3. Essai réel : la CI de la PR (neuf vérifications ; dans le journal de chaque partie, « Téléchargement, essai 1 sur 3 » puis installation sans téléchargement).

### Points d'attention pour la revue
- Le cas « délai dépassé » n'est pas reproductible à la demande sur la CI : seul le cas normal est vérifié par la PR.
- Le retrait du miroir Azure modifie `/etc/apt/apt-mirrors.txt` de la machine de CI, détruite à la fin du job.

## Revue + QA (16/12/2026)

**Verdict : vert.** Les trois étapes réseau sont justes et ont marché du premier coup sur les quatre parties ; le seul rouge de la CI vient d'un test instable sans rapport avec ce ticket (BUG-009).

### Suite complète
- Commande : la CI de la PR #38 (run 49893830391, SHA 9b81730), qui lance `pnpm check` puis `pnpm test:e2e` en quatre parties. Pas de relance locale : le ticket ne touche que `ci.yml` et des documents, et le worktree QA n'a pas de `node_modules` (consigne : ne rien télécharger).
- Résultat : `changes`, `check`, `integration`, `build` verts ; e2e 1441 réussis, 762 sautés (tests réservés à un autre format ou navigateur), **1 échec** en partie 1/4 : `reserver-sans-compte.spec.ts:201` [chromium-phone], « 612 » trouvé dans l'identifiant aléatoire de l'adresse (`e2e-c2-612b70de-…`). Défaut du test, présent sur `develop` → **BUG-009**. `e2e` rouge en conséquence.
- actionlint 1.7.12 (image Docker déjà présente, `--pull=never`) : aucune remarque ; Prettier conforme.

### Critères d'acceptation
- CA1 : ✅ lecture ligne à ligne + boucle extraite du YAML et jouée en local avec faux `sudo`/`node` : échec ×3 → 3 avertissements, `::error::`, sortie 1 ; trop lent → code 124 ×3, sortie 1 ; succès au 3e essai → sortie 0 ; miroir Azure retiré au 3e essai seulement. Téléchargement seul : rien n'est installé, donc un arrêt ne casse rien.
- CA2 : ✅ même boucle pour `playwright install` (mêmes trois cas joués en local) ; autres étapes réseau examinées dans `deploiement.md` (« Non protégées, et pourquoi »).
- CA3 : ✅ aucune nouvelle `uses:` ; la commande de `CLAUDE.md` reste lancée telle quelle (étape « Installer les bibliothèques… » et boucle des navigateurs).
- CA4 : ✅ `gh pr checks 38` liste exactement les 9 noms attendus ; job `e2e` non modifié.
- CA5 : ✅ `docs/deploiement.md`, « Étapes réseau ».
- CA6 : ⚠️ partiel. Étapes réseau ✅ dans les 4 journaux : « Téléchargement, essai 1 sur 3 », « Fetched 221 MB in 3 à 22 s », « Download complete and in download only mode », puis à l'installation « Need to get 0 B/221 MB of archives » ; aucun avertissement. Durées : navigateurs 1 s ; téléchargement 12 à 31 s ; installation 21 à 25 s. Parties : 10, 11, 11 et 16 min 45 (la 4/4 dure aussi 16 à 19 min sur `develop`). CI entièrement verte **non constatée** (BUG-009) ; le push de cette passe relance la CI.

### Conditions de vérification
- Réseau lent : simulé en local (délai dépassé) ; un vrai miroir lent n'est pas reproductible à la demande. États d'erreur : ✅ (un essai raté, trois essais ratés). Thème, police, petit écran : sans objet.

### Revue de code
Bloquant :
- (aucun)

Important :
- Budget du job : au pire, les étapes réseau prennent ≈ 21 min (10 + 7 + 4) et la partie 4/4 dure déjà 15 à 19 min de tests ; des essais qui réussissent tard feraient encore annuler la partie à 25 min. Surtout, la règle « une partie approche 20 min → découper davantage » est **déjà atteinte** (19 min sur `develop`, 16 min 45 ici). Proposition pour le tech-lead / devops : petit ticket pour passer à 5 parties (ou rééquilibrer la 4/4). Hors périmètre de ce ticket.

Mineur :
- `ci.yml`, « Installer les navigateurs » : 3 × (3 min + 15 s) + 2 × 10 s ≈ 10 min 05, plus que le délai d'étape de 10 min ; au pire cas, l'étape est coupée par GitHub avant le message `::error::` (la partie échoue quand même, message moins clair). Délai par essai à 2 min 50 ou étape à 11 min.
- Message « 124 = délai dépassé » : si le processus résiste au signal, `--kill-after` donne 137 ; à ajouter au message si on y retouche.
- L'étape « Installer les bibliothèques… » refait `apt-get update` sans nouvelle tentative (index rapides : 14,6 Mo en 1 s observés) ; acceptable.
- Vérifié et juste : `|| code=$?` neutralise `bash -e` sans masquer l'échec (sortie 1 à la fin) ; pas de tube, donc `pipefail` sans objet ; `sudo timeout … env APT_CONFIG=…` : Playwright lancé en administrateur exécute `sh -c "apt-get update && apt-get install …"` directement (`transformCommandsForRoot`, playwright-core 1.66.0), donc la variable arrive à apt-get, et `timeout` (sans `--foreground`) signale tout son groupe de processus, apt-get compris ; chemin absolu de `node` (le `PATH` de `sudo` ne contient pas celui de setup-node) ; le retrait du miroir Azure ne vide jamais la liste. Aucun secret ; `sudo` limité à apt et à la liste des miroirs d'une machine jetable.

### Petites corrections faites par la QA (commit séparé)
- Durée des parties « 8 à 14 min » démentie par les mesures : remplacée par « 7 à 19 min » dans le commentaire de `ci.yml` et dans `deploiement.md` (la ligne de « Réalisation » ci-dessus est laissée telle quelle).

### Tests ajoutés par la QA
- Aucun test automatique (pas de banc pour le YAML de CI) ; cas CI-R01 à CI-R07 écrits dans `docs/tests.md`, partie 6.1.

### Contre-épreuves
- Boucles extraites du YAML (délais ramenés à 2 s) avec une commande qui échoue toujours / dort 30 s : l'étape sort en 1 avec `::error::` ; avec une commande qui réussit au 2e (navigateurs) ou au 3e essai (bibliothèques) : sortie 0. Fichiers jetables hors dépôt, `git diff` vide.

### Non vérifié
- Un vrai miroir lent sur la CI et l'arrêt réel d'apt-get par `timeout` sur la machine GitHub.
- CI entièrement verte avec les 9 vérifications (BUG-009 l'a empêché sur ce run).
- Suite complète en local (voir plus haut).

## Recette PO (JJ/MM/AAAA)
Sans objet.

## PR
