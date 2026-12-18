# BUG-018 — Fiche d'un client (P8) : la plage horaire des rendez-vous déborde à 320 px avec la police à 200 %

- **Statut** : à corriger
- **Gravité** : mineure
- **Trouvé le** : 18/12/2026, par le développeur du ticket 035
- **Tickets liés** : 019 (écran P8), 035
- **Branche** : `fix/BUG-018-p8-plage-horaire-deborde-320px`

## Étapes pour reproduire
1. Ouvrir la fiche d'un client qui a des rendez-vous (P8), en français.
2. Largeur 320 px, police du navigateur à 200 %.
3. Regarder les lignes de rendez-vous (« À venir » et l'historique).

## Résultat attendu
La plage horaire passe à la ligne sans dépasser la carte, sans mot coupé (critère « aucun texte coupé » de la maquette P8).

## Résultat obtenu
La plage horaire des lignes de rendez-vous déborde de la carte. Le test 320 px du ticket 035 écarte ces lignes pour cette raison.

## Correction
<!-- À remplir. Ajouter un test 320 px / 200 % sur les lignes de P8, fr et ar. -->
