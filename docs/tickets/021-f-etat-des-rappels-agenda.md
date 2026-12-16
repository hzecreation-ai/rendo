# Ticket 021-f — Réponse du client et état des rappels visibles dans l'agenda

- **Statut** : à faire
- **Taille** : S
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : 021
- **Dépendances** : 016-c (les trois affichages de l'agenda : la réponse du client se voit sur la ligne, sur le bloc de la semaine et dans le nombre du mois ; découpage du 016 le 2026-12-15), 018, 021-d ; identité visuelle validée ; maquettes des écrans P5 et P6 (états des rappels) validées
- **Besoins** : périmètre point 4 ; architecture parties 7.2 (P5, P6), 8.1 (échec visible du professionnel), 10
- **Recette PO** : requise (libellés des états)
- **Branche** : `feature/021-f-etat-des-rappels`

## Besoin (porteur)
« Le client répond directement au rappel, et le professionnel voit la réponse » (`docs/besoins.md`, partie 8, point 9).

## Objectif
Dans l'agenda et sur la fiche d'un rendez-vous, le professionnel voit si le client a confirmé ou annulé depuis le rappel, et si un message n'a pas pu partir (pour prévenir lui-même son client).

## Critères d'acceptation
- [ ] CA1 : P5 : la confirmation ou l'annulation par le client se voit sur la ligne du rendez-vous (déjà prévue par les statuts du ticket 016) et un message en échec est signalé.
- [ ] CA2 : P6 : état de chaque message (rappel de la veille, rappel d'une heure avant, message d'annulation) : prévu, envoyé, remis, lu, échec, sans objet ; en cas d'échec, une phrase simple (par ex. numéro sans WhatsApp).
- [ ] CA3 : états lisibles sans dépendre de la couleur seule ; annoncés au lecteur d'écran.
- [ ] CA4 : affichage derrière l'interrupteur `REMINDERS_VISIBLE` (fiche parent 021) ; test des deux positions.
- [ ] CA5 : tests (Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite des états sur P5 et P6, axe dans chaque thème (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `proAppointment.messages.title` | à fixer par le PO (fr, ar) | ☐ |
| `proAppointment.messages.kind.dayBefore` / `.hourBefore` / `.cancellation` | à fixer par le PO | ☐ |
| `proAppointment.messages.status.planned` / `.sent` / `.delivered` / `.read` / `.failed` / `.skipped` | à fixer par le PO | ☐ |
| `proAppointment.messages.error.noWhatsApp` / `.other` | à fixer par le PO | ☐ |

## Hors périmètre
- Renvoyer un rappel à la main, SMS de secours (partie 13.4).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-16, designer (maquette `docs/design/maquettes/p6-rendez-vous.md`, parties 2.4 à 2.6, **à valider par le porteur**, ne change pas les CA tant qu'elle ne l'est pas) : précisions proposées : **CA1** : sur P5, seul l'échec s'ajoute à la ligne (étiquette framboise « Message non envoyé » avec « ! », clé `proAgenda.messageFailed` ; dans la grille, icône en tête du bloc et nom lu complété), seulement pour un rendez-vous à venir et non annulé ; la réponse du client reste portée par le statut. **CA2** : carte « Messages WhatsApp » de P6 avec, en tête, « Réponse du client » (aucune, confirmé le…, annulé le…) ; mots des états « Prévu, Envoyé, Reçu, Lu, Échec, Pas envoyé », chacun avec son icône et une date ; raison d'un `SKIPPED` déduite à l'affichage (annulé avant, réservé moins de 24 h avant, parti trop tard) : à confirmer par l'architecte. Clés : partie 9 de la fiche (ajouts `.reply.*`, `.plannedAt`, `.plannedSoon`, `.sentAt`, `.skipped.*`).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
