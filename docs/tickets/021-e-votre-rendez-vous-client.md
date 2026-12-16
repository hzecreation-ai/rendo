# Ticket 021-e — Le client ouvre son rendez-vous depuis le rappel (écran C4)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : 021
- **Dépendances** : 004, 007, 021-b ; identité visuelle validée ; maquette de l'écran C4 validée
- **Besoins** : périmètre points 4 et 5 ; règle de conception 3 ; architecture parties 6.1, 7.1 (C4) ; ADR 005, 006
- **Recette PO** : requise (textes, place du lien dans le rappel)
- **Branche** : `feature/021-e-votre-rendez-vous`

## Besoin (porteur)
« Être prévenu avant le rendez-vous ; rejoindre la visio sans rien installer » (`docs/besoins.md`, partie 2, le client).

## Objectif
Depuis le lien personnel du rappel (`/rdv/{jeton}`), le client voit son rendez-vous (professionnel, jour et heure du Maroc, mode, statut) et peut l'annuler, sans se connecter. Le bouton « Rejoindre la visio » s'ajoutera au ticket 022-d.

## Critères d'acceptation
- [ ] CA1 : écran C4 conforme à la maquette ; action principale « Annuler » (avec confirmation) tant que le rendez-vous n'a pas commencé ; rendez-vous annulé ou passé : information seulement.
- [ ] CA2 : jeton `MANAGE` vérifié (021-b) ; jeton expiré ou inconnu → page claire, sans détail technique.
- [ ] CA3 : annulation par le client : mêmes effets que « J'annule » dans WhatsApp (statut, rappels `SKIPPED`, créneau libre) ; une seule fonction serveur « annulation par le client », partagée avec 021-d (créée par le premier des deux tickets fusionné, reprise par l'autre).
- [ ] CA4 : jour et heure du Maroc, avec le texte `time.oneZone` du ticket 003 (« 17 h 00 (heure du Maroc, GMT) »), quel que soit le réglage du téléphone du client (décision 25) ; test : navigateur réglé sur `Europe/Paris`, même affichage.
- [ ] CA5 : place du lien dans le rappel décidée et notée dans « Décisions » : texte du message ou bouton lien (au plus 2 boutons lien par modèle, partie 8.1).
- [ ] CA6 : page non indexée ; tests (jeton valide, expiré, annulation, Playwright Chromium et WebKit `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C), thème du professionnel du rendez-vous : 6 captures en matrice réduite, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007) ; jeton expiré ou inconnu : identité du produit
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : client sur téléphone, ouvert depuis WhatsApp
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `clientAppointment.title` | à fixer par le PO (fr, ar) | ☐ |
| `clientAppointment.cancel` / `.cancelConfirm.*` / `.cancelled` | à fixer par le PO | ☐ |
| `clientAppointment.past` | à fixer par le PO | ☐ |
| `clientAppointment.linkExpired` | à fixer par le PO | ☐ |

## Hors périmètre
- Déplacer le rendez-vous (non prévu).
- Rejoindre la visio (022-d).
- Heure du client à l'étranger (décision 25).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : la partie 7.1 de l'architecture place C4 « derrière un bouton du rappel », mais le rappel visio a déjà trois boutons (ADR 004). Le PO et le designer choisissent entre un lien dans le texte du message et un second bouton lien ; à noter ici avant le développement de 021-c.
- 2026-12-14, PO : **lien dans le texte du message**, pas un second bouton lien (CA5 tranché). Raison [F] : un modèle de plus de trois boutons n'en montre que deux et cache les autres derrière « Voir toutes les options » ; « Rejoindre la visio » doit rester visible en un geste (S-007). Détail dans le ticket 021-c.
- 2026-12-14, PO (recette du ticket 003) : l'heure de C4 (CA4) est écrite avec les textes `time.oneZone`, `time.twoZones`, `time.twoZonesOtherDay` du ticket 003 (le Maroc toujours en clair, aucun nom de fuseau d'`Intl`) ; la date est celle du calendrier du client [P] (S-019).
- 2026-12-16, designer (maquette `docs/design/maquettes/c4-votre-rendez-vous.md`, **à valider par le porteur**, ne change pas les CA tant qu'elle ne l'est pas) : précisions proposées : **CA1** : à l'état « réservé », bouton plein **« Je confirme »** (même effet que le bouton du rappel, fonction serveur partagée avec 021-d, comme l'annulation au CA3) et « Annuler le rendez-vous » à contour framboise ; confirmé : seulement « Annuler » ; annulé ou passé : « Choisir un autre créneau » vers `/{slug}` (pas de report) ; commencé : aucun bouton (question 1 et 2 au porteur dans `docs/design/maquettes/LISEZMOI.md`) ; confirmation d'annulation sur le même écran, aussi sans JavaScript (`?annuler`). **CA2** : page « lien plus valable » aux couleurs du produit, sans bouton vers l'accueil. Place réservée pour « Rejoindre la visio » (022-d). Clés : `.past` devient `.status.past`, `.linkExpired` devient `.linkExpired.title` et `.text` ; liste complète en partie 9 de la fiche. Textes des rappels : `docs/design/maquettes/messages-whatsapp.md`.
- 2026-12-14, PO : décision 25 du porteur appliquée ; elle remplace la ligne précédente. C4 montre le jour et l'heure du Maroc avec `time.oneZone`, la date du Maroc ; plus de `time.twoZones` ni `time.twoZonesOtherDay`, plus de « chez vous » (CA4 et objectif réécrits) [P] (S-026).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
- 2026-12-14, chef de projet : décision 26 du porteur : sur les écrans du client et dans les rappels, le fuseau est précisé : « heure du Maroc, GMT » (fr) / « بتوقيت المغرب، GMT » (ar, à faire relire) ; aucune mention de l'heure sur les écrans du professionnel.
