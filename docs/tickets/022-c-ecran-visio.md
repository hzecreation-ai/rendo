# Ticket 022-c — Écran de visio : entrée, salle à deux, réseau faible (écran C5)

- **Statut** : à faire
- **Taille** : M
- **Étape** : 6 — La visio
- **Ticket parent** : 022
- **Dépendances** : 007, 022-b ; identité visuelle validée ; maquette de l'écran C5 validée (entrée et salle, téléphone et ordinateur)
- **Besoins** : périmètre point 5 ; règle de conception 2 ; contexte d'usage (réseau mobile instable, iPhone dans Safari, navigateur intégré d'Instagram) ; architecture parties 7.1 (C5), 8.2, 10 ; ADR 003
- **Recette PO** : requise (textes, messages d'erreur, explication de l'autorisation caméra et micro)
- **Branche** : `feature/022-c-ecran-visio`

## Besoin (porteur)
« La visio s'ouvre en un geste depuis le rappel, sans rien installer » (décision 16.5).

## Objectif
À `/visio/{jeton}` (client) et depuis P6 (professionnel), un écran d'entrée montre l'aperçu de la caméra et du micro avec un bouton « Entrer », puis une salle à deux avec trois boutons : micro, caméra, raccrocher. L'écran reste utilisable sur un réseau mobile faible.

## Critères d'acceptation
- [ ] CA1 : écran d'entrée conforme à la maquette : aperçu, état du micro et de la caméra, action principale « Entrer » ; une seule demande d'autorisation caméra et micro, expliquée juste avant.
- [ ] CA2 : salle conforme à la maquette, construite avec `@livekit/components-react` : deux vignettes, boutons micro, caméra, raccrocher ; gros boutons nommés pour les lecteurs d'écran ; disposition correcte en `ar` (droite à gauche).
- [ ] CA3 : réseau faible : diffusion en plusieurs qualités et réception adaptée (réglages LiveKit actifs), résolution maximale 540p, reconnexion automatique ; connexion perdue → message clair et bouton « Réessayer ».
- [ ] CA4 : caméra refusée → explication et entrée en audio seul possible ; couper la caméra = audio seul.
- [ ] CA5 : navigateur incompatible (par ex. navigateur intégré d'une appli) détecté avant d'entrer → conseil d'ouvrir le lien dans Chrome ou Safari, avec un bouton pour copier le lien.
- [ ] CA6 : refus du serveur (trop tôt avec l'heure d'ouverture, terminé, annulé, lien invalide) affichés clairement.
- [ ] CA7 : tests Playwright contre le serveur LiveKit local avec caméra et micro simulés (Chromium ; WebKit si le simulateur le permet, sinon noté), `fr` et `ar`, axe ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : téléphone en portrait et paysage, ordinateur
- [x] Hors ligne / réseau lent : coupure et retour du réseau pendant la séance
- [x] États vide, chargement, erreur : l'autre personne n'est pas encore arrivée
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : noms très longs
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : client sur réseau mobile
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `video.prejoin.title` / `video.prejoin.permissionHint` / `video.prejoin.enter` | à fixer par le PO (fr, ar) | ☐ |
| `video.room.mic.on` / `.off`, `video.room.camera.on` / `.off`, `video.room.hangUp` | à fixer par le PO | ☐ |
| `video.room.waitingForOther` | à fixer par le PO | ☐ |
| `video.error.connectionLost` / `video.retry` | à fixer par le PO | ☐ |
| `video.error.cameraDenied` / `video.audioOnly` | à fixer par le PO | ☐ |
| `video.error.unsupportedBrowser` / `video.copyLink` | à fixer par le PO | ☐ |
| `video.error.tooEarly` / `.ended` / `.cancelled` / `.invalidLink` | à fixer par le PO | ☐ |

## Hors périmètre
- Partage d'écran, discussion écrite, enregistrement, séances de groupe : non prévus.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : avis — ticket trop chargé pour une taille M (entrée, salle, réseau faible, navigateur incompatible, cinq refus du serveur) ; découpage suggéré : « entrée et salle » puis « réseau faible, navigateur incompatible, erreurs ». Décision laissée à l'architecte.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
