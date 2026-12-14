# Ticket 003 — Logique métier : créneaux libres et fuseaux horaires

- **Statut** : à faire
- **Taille** : M
- **Étape** : 1 — Les fondations
- **Ticket parent** : aucun
- **Dépendances** : 001
- **Besoins** : périmètre points 1 et 3 ; architecture parties 6.1 (créneaux libres) et 6.2 ; ADR 006
- **Recette PO** : requise (valeurs par défaut : durée d'un rendez-vous, délai minimal pour réserver, horizon de réservation)
- **Branche** : `feature/003-logique-creneaux-fuseaux`

## Besoin (porteur)
« On réserve un créneau, et la visio a lieu le jour du rendez-vous » (modèle Doctolib, `CLAUDE.md`). Certains clients vivent à l'étranger : une erreur d'une heure fait rater le rendez-vous.

## Objectif
`packages/domain` sait calculer les créneaux libres d'un professionnel et formater une heure pour le client et le professionnel, en fonctions pures (sans base ni réseau), couvertes par des tests.

## Critères d'acceptation
- [ ] CA1 : fonction de calcul des créneaux libres : créneaux hebdomadaires (heure locale + fuseau IANA du professionnel) découpés selon la durée, convertis en instants UTC, moins les rendez-vous non annulés, moins le passé et le délai minimal, jusqu'à l'horizon. **Chaque créneau libre porte le mode de sa plage** (`VIDEO` ou `IN_PERSON`) ; deux plages du même jour en modes différents donnent des créneaux de modes différents (test).
- [ ] CA2 : cas de référence calculés à la main et écrits dans la partie « Réalisation », rejoués en test : professionnel à `Africa/Casablanca` (UTC+0), client à `Europe/Paris` en heure d'hiver et d'été, client à `America/Toronto` ou `America/Montreal`.
- [ ] CA3 : formatage d'une heure côté serveur : heure du client dans son fuseau ; si les fuseaux diffèrent, l'heure du professionnel en plus (« 18 h 00 à Paris — 17 h 00 au Maroc », forme exacte à fixer par le PO et le designer) ; en `fr` et `ar` ; chiffres occidentaux en arabe sauf décision contraire du designer.
- [ ] CA4 : fuseau inconnu ou invalide envoyé par le navigateur : repli sur le fuseau du professionnel, sans erreur.
- [ ] CA5 : limites testées : créneau qui finit exactement à la fin de la plage ; plage plus courte que la durée ; rendez-vous annulé qui libère le créneau ; minuit ; dernier jour de l'horizon.
- [ ] CA6 : les valeurs par défaut (durée, délai minimal, horizon) sont des constantes nommées, regroupées, avec la valeur fixée par le PO dans ce ticket.
- [ ] CA7 : couverture ≥ 90 % des lignes de ces fonctions ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : aucun créneau défini, aucun créneau libre
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : durée de 5 min et de 8 h, horizon de 0 jour
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `time.twoZones` (forme « heure du client — heure du professionnel ») | à fixer par le PO (fr, ar) | ☐ |

## Hors périmètre
- Congés, jours bloqués, rendez-vous ajouté à la main (partie 13.4).
- Écrans (tickets 010 et 014).

## Questions au porteur
Aucune (les valeurs par défaut sont fixées par le PO, partie 13.3 de l'architecture).

## Décisions
- 2026-12-14, PO : durée d'un rendez-vous par défaut **60 minutes** ; durées proposées 15, 30, 45, 60, 90, 120 minutes [P] (`docs/sources.md`, S-001, S-002).
- 2026-12-14, PO : délai minimal avant de pouvoir réserver **4 heures** [P] (S-003).
- 2026-12-14, PO : horizon de réservation **30 jours glissants** à partir de maintenant [P] ; raison principale : en V1 le professionnel ne peut pas bloquer ses congés (S-004).
- 2026-12-14, PO : si le porteur accepte la question 5, le mode (visio ou sur place) vient de la plage horaire et accompagne chaque créneau libre calculé.
- 2026-12-14, porteur : question 5 acceptée (« Oui, par plage horaire », décision 20.4) ; CA1 précisé en conséquence (architecte).
- 2026-12-14, architecte : le délai minimal de 4 heures est le même en recette et en production ; aucune variable pour le réduire (essai des rappels : ticket 021-z, CA4).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
