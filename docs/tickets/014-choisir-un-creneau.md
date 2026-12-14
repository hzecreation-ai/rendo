# Ticket 014 — Le client choisit un créneau (écran C1, page du lien)

- **Statut** : à faire
- **Taille** : M
- **Étape** : 4 — Le client réserve
- **Ticket parent** : aucun
- **Dépendances** : 003, 007, 010, 032-b (la page prend le thème du professionnel) ; identité visuelle validée ; maquette de l'écran C1 validée
- **Besoins** : périmètre point 3 ; règle de conception 3 ; contexte d'usage (client sur téléphone, réseau faible, client à l'étranger) ; décisions 19 (thème du professionnel) et 20.4 (mode à côté de chaque heure) ; architecture parties 6.1, 6.2, 7.1 (C1), 10, 11 (performance) ; ADR 001, 006, 007
- **Recette PO** : requise (textes, affichage des heures, horizon)
- **Branche** : `feature/014-choisir-un-creneau`

## Besoin (porteur)
« On réserve un créneau, et la visio a lieu le jour du rendez-vous » (modèle Doctolib) ; « Les clients vont surtout utiliser leur mobile » (décision 15.2).

## Objectif
Le client qui ouvre le lien du professionnel voit son nom et son métier, choisit un jour puis une heure libre, et passe à « Vos coordonnées ». La page est très légère, rendue par le serveur, et affiche les heures dans le fuseau du client.

## Critères d'acceptation
- [ ] CA1 : page `/{slug}` conforme à la maquette ; une action principale : choisir un créneau (jour puis heure) ; `slug` inconnu → page « introuvable » claire.
- [ ] CA2 : créneaux calculés sur le serveur (ticket 003) ; heures affichées dans le fuseau du client, plus l'heure du professionnel si les fuseaux diffèrent ; le navigateur ne recalcule jamais l'heure du Maroc.
- [ ] CA3 : premier affichage sans attendre le fuseau du client (fuseau du professionnel), puis bascule dans le fuseau du client si différent, sans clignotement gênant ; le fuseau retenu est transmis à l'étape suivante.
- [ ] CA4 : le mode (visio ou sur place) est écrit **à côté de chaque heure**, d'après la plage dont elle vient, sans étape de choix en plus ; le mode n'est pas porté par la couleur ou l'icône seule ; le mode choisi passe à l'étape suivante.
- [ ] CA5 : aucun créneau libre → message clair (sans moyen de contact inventé) ; professionnel sans créneau → idem.
- [ ] CA6 : budget de la partie 11 : JavaScript initial ≤ 100 Ko compressé ; affichage principal ≤ 2,5 s en réseau mobile lent simulé (Lighthouse mobile) ; une seule famille de police téléchargée et polices sous le seuil de l'ADR 007 ; mesures faites **dans les trois thèmes** (un professionnel de démonstration par thème) et ajoutées à la CI.
- [ ] CA7 : la page fonctionne si le JavaScript n'a pas fini de charger (liens ou formulaires simples).
- [ ] CA8 : langue : celle du navigateur du client par défaut, sélecteur de langue discret (ticket 007).
- [ ] CA9 : tests automatiques (créneaux affichés, client à Paris, Playwright Chromium et WebKit `fr` et `ar`, axe, performance) ; suite complète verte ; captures validées par le porteur ; essai sur le téléphone du porteur en recette.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large, performance mesurée dans chaque thème (ADR 007) ; `slug` inconnu : identité du produit
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom et métier très longs ; 50 créneaux le même jour ; zéro créneau ; heures en visio et sur place le même jour
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : client sur téléphone, arrivé depuis WhatsApp ou Instagram (navigateur intégré)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `booking.chooseSlot.title` | à fixer par le PO (fr, ar) | ☐ |
| `booking.chooseSlot.mode.video` / `booking.chooseSlot.mode.inPerson` | à fixer par le PO | ☐ |
| `booking.chooseSlot.noSlot` | à fixer par le PO | ☐ |
| `booking.chooseSlot.timeZoneNote` | à fixer par le PO | ☐ |
| `booking.notFound` | à fixer par le PO | ☐ |

## Hors périmètre
- Annuaire ou recherche de professionnels (« Ce que le produit ne fait pas », point 3).
- Paiement (point 1).
- Aperçu du lien dans WhatsApp (ticket 017).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : créneaux proposés à partir de **4 heures** après maintenant et jusqu'à **30 jours** [P] (S-003, S-004, ticket 003).
- 2026-12-14, PO : si le porteur accepte la question 5 (mode par plage horaire), le mode (visio ou sur place) est indiqué à côté de chaque heure, sans étape de choix en plus.
- 2026-12-14, porteur : « Oui, par plage horaire » (décision 20.4) ; « ce thème est appliqué aussi à ses clients » (décision 19). CA4 et CA6 précisés par l'architecte.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
