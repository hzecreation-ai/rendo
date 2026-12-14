# Ticket 005 — Environnement de recette en ligne (Render, Francfort)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 2 — Le code en ligne et premier essai sur ton téléphone
- **Ticket parent** : aucun
- **Dépendances** : 001, 002 ; 030 (relecture avant le premier envoi) ; dépôt GitHub **privé** créé par le porteur (décision 24) et premier envoi autorisé par lui ; 031 (CI) recommandé avant ; compte Render ouvert par le porteur (carte de paiement)
- **Besoins** : périmètre point 7 (sur le web) ; architecture parties 8.3, 12.2 ; ADR 002
- **Recette PO** : sans objet
- **Branche** : `ci/005-recette-render`

## Besoin (porteur)
« Tout doit être soigné » (décision 15.2) : le porteur doit pouvoir essayer chaque étape sur son téléphone et son ordinateur, sans installer d'outil de développement.

## Objectif
La branche `develop` est publiée automatiquement sur une adresse de recette (sous-domaine fourni par Render), en région Francfort, avec sa base PostgreSQL et la tâche planifiée. Réalisé par le `devops` ; le porteur saisit lui-même les clés.

## Critères d'acceptation
- [ ] CA1 : fichier de description de l'infrastructure Render (`render.yaml`) : service web, tâche planifiée toutes les 5 minutes (script vide pour l'instant, `apps/jobs`), base PostgreSQL 18, tous en région Francfort.
- [ ] CA2 : déploiement à chaque fusion dans `develop` ; migrations appliquées par `prisma migrate deploy` avant le démarrage.
- [ ] CA3 : `/api/health` répond « ok » à l'adresse de recette ; l'hébergeur la surveille.
- [ ] CA4 : variables d'environnement listées dans `docs/deploiement.md` (noms seulement) ; le porteur les saisit lui-même ; les services externes sont réglés sur leurs **faux** tant que leur ticket de branchement n'est pas fait.
- [ ] CA5 : pas-à-pas écrit dans `docs/deploiement.md` pour le porteur (créer le compte, relier le dépôt, saisir les variables) et pour ouvrir la recette sur son téléphone ; aucune adresse personnelle ni identifiant dans le fichier.
- [ ] CA6 : la recette n'est pas indexée par les moteurs de recherche (`robots` interdit).
- [ ] CA7 : essai fait : l'adresse de recette s'ouvre sur le téléphone Android du porteur et sur un ordinateur.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : téléphone et ordinateur
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : base indisponible → `/api/health` en erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun.

## Hors périmètre
- Environnement de production et nom de domaine (ticket 028).
- Branchement réel de WhatsApp, LiveKit, Resend, Google (tickets 021-z, 022-z, 012, 013).

## Questions au porteur
- Ouvrir le compte Render et payer l'environnement de recette (≈ 140 DH par mois, prévu au budget du pilote, partie 8.4). *Recommandation : oui, dès maintenant ; il sert aussi à l'essai du ticket 006.* **Par défaut : oui.**

## Décisions
- 2026-12-14, architecte : le dépôt étant public (décision 20.1), `render.yaml` et `docs/deploiement.md` ne contiennent que des **noms** de variables, jamais de valeur ni d'identifiant de compte.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
