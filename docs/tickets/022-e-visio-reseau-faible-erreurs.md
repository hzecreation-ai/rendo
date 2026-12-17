# Ticket 022-e — Écran de visio : réseau faible, navigateur incompatible et refus du serveur (écran C5)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 6 — La visio
- **Ticket parent** : 022
- **Dépendances** : 022-c ; maquette de l'écran C5 (états d'erreur) validée
- **Besoins** : périmètre point 5 ; contexte d'usage (réseau mobile instable, navigateur intégré d'Instagram, iPhone dans Safari) ; architecture parties 7.1 (C5), 8.2, 10 ; ADR 003
- **Recette PO** : requise (messages d'erreur)
- **Branche** : `feature/022-e-visio-reseau-erreurs`

## Besoin (porteur)
« La visio s'ouvre en un geste depuis le rappel, sans rien installer » (décision 16.5) ; « la visio doit rester utilisable sur un réseau mobile instable » (`CLAUDE.md`, contexte d'usage).

## Objectif
L'écran de visio du ticket 022-c reste utilisable quand le réseau faiblit ou se coupe, prévient avant d'entrer si le navigateur ne convient pas, et explique clairement chaque refus du serveur. Seconde moitié de l'ancien ticket 022-c, découpé sur l'avis du PO.

## Critères d'acceptation
- [ ] CA1 : réseau faible : diffusion en plusieurs qualités et réception adaptée (réglages LiveKit actifs), résolution maximale 540p, reconnexion automatique ; connexion perdue → message clair et bouton « Réessayer ».
- [ ] CA2 : navigateur incompatible (par exemple navigateur intégré d'une appli) détecté **avant** d'entrer → conseil d'ouvrir le lien dans Chrome ou Safari, avec un bouton pour copier le lien.
- [ ] CA3 : refus du serveur affichés clairement, chacun avec ce qu'il faut faire : trop tôt (avec l'heure d'ouverture), terminé, annulé, lien invalide.
- [ ] CA4 : tests Playwright contre le serveur LiveKit local : coupure puis retour du réseau simulés, navigateur incompatible simulé, quatre refus ; `fr` et `ar` ; axe dans les trois thèmes ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1 ; fond de la visio décidé par le designer)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : téléphone en portrait et paysage, ordinateur
- [x] Hors ligne / réseau lent : coupure et retour du réseau pendant la séance
- [x] États vide, chargement, erreur : c'est l'objet du ticket
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : client sur réseau mobile, arrivé depuis Instagram
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant) : erreurs annoncées
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `video.error.connectionLost` / `video.retry` | à fixer par le PO (fr, ar) | ☐ |
| `video.error.unsupportedBrowser` / `video.copyLink` | à fixer par le PO | ☐ |
| `video.error.tooEarly` / `.ended` / `.cancelled` / `.invalidLink` | à fixer par le PO | ☐ |

## Hors périmètre
- Entrée et salle (022-c) ; boutons « Rejoindre la visio » (022-d) ; essais réels (022-z).
- Partage d'écran, discussion écrite, enregistrement, séances de groupe : non prévus.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : ticket créé en découpant 022-c sur l'avis du PO : 022-c garde l'entrée, la salle et la caméra refusée ; 022-e prend le réseau faible, le navigateur incompatible et les refus du serveur.
- 2026-12-17, designer : maquette des états d'erreur de C5 prête, **à valider par le porteur** : `docs/design/maquettes/c5-visio.html`, partie 4 (réseau faible, reconnexion, échec, navigateur incompatible, trop tôt, terminé, annulé, lien plus valable, salle pleine) et fiche `c5-visio.md` (tableau 2.4, critères 10 à 13, textes proposés à fixer par le PO). Le lien invalide reprend la page « lien plus valable » de C4. Question 4 au porteur dans `docs/design/maquettes/LISEZMOI.md`.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
