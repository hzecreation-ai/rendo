# Ticket 042 — CI : délais et nouvelles tentatives des étapes réseau des tests de bout en bout

- **Statut** : en revue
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

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)
Sans objet.

## PR
