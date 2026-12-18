# Ticket 047 — P7 : pas de « Dernier » avec une date à venir

- **Statut** : en cours
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 019 (fusionné)
- **Besoins** : PRO-6
- **Recette PO** : requise
- **Branche** : `fix/047-p7-pas-de-dernier-a-venir`

## Besoin (porteur)
Réserve de la recette PO du ticket 019 (18/12/2026) : un client dont le seul rendez-vous est un annulé à venir affiche « Dernier : {date future} », ce qui se lit comme une erreur. Règle S-057 précisée : « à défaut, le dernier annulé **déjà commencé** ; s'il n'y en a aucun, pas de ligne de date ».

## Objectif
« Dernier » n'affiche jamais une date à venir.

## Critères d'acceptation
- CA1 : un client sans rendez-vous non annulé dont tous les annulés commencent après maintenant affiche seulement l'étiquette `proClients.cancelledOnly` (« 1 annulé »), sans ligne « Dernier » ni « aujourd'hui à {heure} ».
- CA2 : s'il a aussi des annulés déjà commencés, « Dernier : {jour} » montre le plus récent de ceux-là.
- CA3 : l'ordre de la liste ne change pas (ce client reste classé avec les « autres », d'après le début de son dernier annulé) ; aucun nouveau texte.
- CA4 : test du domaine (`clientLineMomentOf`) pour les trois cas : annulé à venir seul, annulé à venir + annulé passé, annulé aujourd'hui avant l'heure.
- Reporter la précision de S-057 dans `docs/sources.md`.

## Réalisation

## Revue + QA

## Recette PO

## PR
