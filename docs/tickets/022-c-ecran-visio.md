# Ticket 022-c — Écran de visio : entrée et salle à deux (écran C5)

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
À `/visio/{jeton}` (client) et depuis P6 (professionnel), un écran d'entrée montre l'aperçu de la caméra et du micro avec un bouton « Entrer », puis une salle à deux avec trois boutons : micro, caméra, raccrocher. Le réseau faible, le navigateur incompatible et les refus du serveur sont traités au ticket 022-e.

## Critères d'acceptation
- [ ] CA1 : écran d'entrée conforme à la maquette : aperçu, état du micro et de la caméra, action principale « Entrer » ; une seule demande d'autorisation caméra et micro, expliquée juste avant.
- [ ] CA2 : salle conforme à la maquette, construite avec `@livekit/components-react` : deux vignettes, boutons micro, caméra, raccrocher ; gros boutons nommés pour les lecteurs d'écran ; disposition correcte en `ar` (droite à gauche).
- [ ] CA3 : *(déplacé le 2026-12-14 au ticket 022-e, CA1 : réseau faible et reconnexion.)*
- [ ] CA4 : caméra refusée → explication et entrée en audio seul possible ; couper la caméra = audio seul.
- [ ] CA5 : *(déplacé au ticket 022-e, CA2 : navigateur incompatible.)*
- [ ] CA6 : *(déplacé au ticket 022-e, CA3 : refus du serveur.)*
- [ ] CA7 : tests Playwright contre le serveur LiveKit local avec caméra et micro simulés (Chromium ; WebKit si le simulateur le permet, sinon noté), `fr` et `ar`, axe dans les trois thèmes ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C), thème du professionnel du rendez-vous : 6 captures en matrice réduite (entrée et salle), axe dans chaque thème (ADR 007) ; fond de la salle décidé par le designer
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : téléphone en portrait et paysage, ordinateur
- [x] Hors ligne / réseau lent : au ticket 022-e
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
| `video.error.cameraDenied` / `video.audioOnly` | à fixer par le PO | ☐ |

## Hors périmètre
- Partage d'écran, discussion écrite, enregistrement, séances de groupe : non prévus.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : avis — ticket trop chargé pour une taille M (entrée, salle, réseau faible, navigateur incompatible, cinq refus du serveur) ; découpage suggéré : « entrée et salle » puis « réseau faible, navigateur incompatible, erreurs ». Décision laissée à l'architecte.
- 2026-12-14, architecte : découpé comme proposé. 022-c garde l'entrée, la salle et la caméra refusée (CA1, CA2, CA4, CA7) ; le réseau faible, le navigateur incompatible et les refus du serveur passent au nouveau ticket 022-e (S). Taille de 022-c gardée à M (construction de la salle avec LiveKit).
- 2026-12-17, designer : maquette de C5 prête, **à valider par le porteur** : `docs/design/maquettes/c5-visio.html` (planches 0 à 3, 5 et 7 pour ce ticket) et fiche `c5-visio.md` (textes proposés avec leurs clés, à fixer par le PO ; critères 1 à 9 et 18 à 20). Couleurs de la salle fixées (planche 7). Questions 1, 2 et 5 au porteur dans `docs/design/maquettes/LISEZMOI.md`.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
