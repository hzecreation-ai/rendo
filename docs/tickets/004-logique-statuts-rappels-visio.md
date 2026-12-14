# Ticket 004 — Logique métier : statuts, rappels à planifier, fenêtre de visio, compteurs

- **Statut** : à faire
- **Taille** : M
- **Étape** : 1 — Les fondations
- **Ticket parent** : aucun
- **Dépendances** : 001
- **Besoins** : périmètre points 4, 5 et précisions « deux rappels » et « quand le professionnel annule » ; architecture parties 5.2 (statuts), 6.1 ; ADR 003, 004, 006
- **Recette PO** : requise (fenêtre d'accès à la visio, heures des rappels)
- **Branche** : `feature/004-logique-statuts-rappels`

## Besoin (porteur)
« Deux rappels, la veille et une heure avant » et « quand le professionnel annule, le client reçoit automatiquement un message WhatsApp » (décision 17, points 6 et 12).

## Objectif
`packages/domain` contient, en fonctions pures testées, les règles qui seront utilisées par la réservation, les rappels, l'annulation et la visio.

## Critères d'acceptation
- [ ] CA1 : transitions de statut d'un rendez-vous : `BOOKED` → `CONFIRMED` ; `BOOKED`/`CONFIRMED` → `CANCELLED` (par le client ou le professionnel) ; toute autre transition refusée ; `COMPLETED` calculé après l'heure de fin pour un rendez-vous non annulé ; `NO_SHOW` jamais produit.
- [ ] CA2 : rappels à planifier pour un rendez-vous : `DAY_BEFORE` à 24 h avant, `HOUR_BEFORE` à 60 min avant ; un rappel dont l'heure est passée est `SKIPPED` ; le nombre de rappels est un réglage (défaut : deux).
- [ ] CA3 : annulation par le professionnel : rappels restants → `SKIPPED` ; message `CANCELLED_BY_PROFESSIONAL` à créer seulement si le rendez-vous n'a pas commencé (règle de la partie 5.2).
- [ ] CA4 : réponse au rappel : « Je confirme » → `CONFIRMED` ; « J'annule » → `CANCELLED` par le client ; réponse sur un rendez-vous passé ou déjà annulé → ignorée avec une raison.
- [ ] CA5 : fenêtre d'accès à la visio : de 15 min avant le début à 30 min après la fin (valeurs par défaut réglables) ; fonction « l'accès est-il ouvert maintenant ? ».
- [ ] CA6 : choix du modèle WhatsApp d'un rappel selon le mode du rendez-vous (`rappel_visio` ou `rappel_sur_place`) et la langue du rendez-vous ; un interrupteur `VIDEO_VISIBLE` (faux par défaut) force `rappel_sur_place` tant que la visio n'est pas rendue visible (ticket 022-z).
- [ ] CA7 : compteurs d'usage : agrégation par professionnel et par mois ; `isOverMonthlyCap()` existe et répond toujours « non » tant qu'aucun plafond n'est fixé.
- [ ] CA8 : couverture ≥ 90 % des lignes ; cas limites testés (rendez-vous réservé 3 h avant : `DAY_BEFORE` `SKIPPED`, `HOUR_BEFORE` planifié ; réservé 30 min avant : les deux `SKIPPED`) ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : transitions refusées
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : rendez-vous dans 1 min, dans 1 an
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun texte visible.

## Hors périmètre
- Envoi réel des messages (ticket 021-c) ; salle de visio (ticket 022) ; plafond mensuel (fixé après le pilote).
- Marquer un rendez-vous comme manqué (partie 13.4).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : rappels à **24 h avant** et **60 minutes avant** validés (décision du porteur 17.6) ; conséquence acceptée : un rendez-vous pris moins de 24 h à l'avance n'a que le rappel d'une heure avant (S-005).
- 2026-12-14, PO : fenêtre d'accès à la visio **de 15 minutes avant le début à 30 minutes après la fin** validée [P] (S-006).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
