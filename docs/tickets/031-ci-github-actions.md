# Ticket 031 — Vérifications automatiques sur GitHub (intégration continue)

- **Statut** : en cours
- **Taille** : S
- **Étape** : 2 — Le code en ligne et premier essai sur ton téléphone
- **Ticket parent** : aucun
- **Dépendances** : 001 ; 030 (relecture faite et accord du porteur) ; dépôt GitHub privé créé par le porteur (décision 24) et premier envoi autorisé par lui ; réalisé par le `devops`
- **Besoins** : périmètre point 7 ; architecture parties 11, 12.1 ; ADR 001, 002
- **Recette PO** : sans objet
- **Branche** : `ci/031-ci-github-actions`

## Besoin (porteur)
« Je valide tout » (décision 17, architecture) ; « Public » (décision 20.1). Chaque changement doit être vérifié automatiquement avant d'être ajouté au produit. Ce travail faisait partie du ticket 001 ; il en est séparé parce qu'il dépend du dépôt distant (avis du PO du 2026-12-14).

## Objectif
À chaque demande de fusion (PR) et à chaque envoi sur `develop` et `main`, GitHub lance les mêmes vérifications que `pnpm check` et `pnpm test:e2e` ; une vérification rouge bloque la fusion.

## Critères d'acceptation
- [ ] CA1 : `.github/workflows/ci.yml` : jobs `changes`, `check`, `integration` (service PostgreSQL 18), `e2e` (Playwright Chromium et WebKit), `build`, en parallèle après `changes` ; une modification de `docs/` seule saute les jobs de build et de test, et le résultat compte comme « sauté » (jamais « aucune vérification »).
- [ ] CA2 : versions des actions vérifiées dans leur dépôt officiel le jour du ticket (date notée) et figées par leur empreinte (SHA) ; droits du jeton de CI réduits au minimum (`contents: read` par défaut).
- [ ] CA3 : aucune clé ni secret nécessaire aux vérifications (les services externes passent par leurs faux) ; une PR venue d'une copie du dépôt (« fork ») ne reçoit aucun secret.
- [ ] CA4 : noms exacts des vérifications écrits dans `docs/deploiement.md` (le tech-lead les relit à chaque fusion) ; règle de protection de `develop` et `main` proposée au porteur (vérifications obligatoires), qu'il active lui-même.
- [ ] CA5 : une PR d'essai montre toutes les vérifications vertes ; une PR d'essai avec un test cassé montre la vérification rouge et la fusion bloquée ; captures ou liens notés.
- [ ] CA6 : `CLAUDE.md` (« Commandes exactes ») inchangé ou corrigé par le chef de projet d'après le rapport, si la CI révèle un écart avec les commandes locales.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : test cassé ; modification de `docs/` seule
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun.

## Hors périmètre
- Mesure Lighthouse de la page de réservation (ajoutée au ticket 014) et de la page de présentation (033).
- Fabrication de l'appli Android (`release.yml`, ticket 025) ; mise en ligne de la recette (005).

## Questions au porteur
Aucune (créer le dépôt et autoriser le premier envoi sont ses actions, après le ticket 030).

## Décisions
- 2026-12-14, architecte : ticket créé en séparant la CI du ticket 001, comme le proposait le PO. Le dépôt étant public, les minutes de vérification ne sont plus une contrainte (décision 20.1).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
