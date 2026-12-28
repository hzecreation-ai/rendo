# BUG-059 — « Vos créneaux » : les heures des propositions se coupent au milieu, à 320 px et police à 200 %

- **Statut** : à corriger
- **Gravité** : mineure
- **Taille** : S
- **Échéance** : avant la première version
- **Trouvé le** : 28/12/2026, par le développeur du ticket 059-r ; bug ouvert à la demande du PO
- **Tickets liés** : 010, 059-r
- **Branche** : `fix/BUG-059-heures-coupees-dans-les-propositions`

## Étapes pour reproduire
1. Ouvrir « Vos créneaux » sur un écran de 320 px de large, police du navigateur à 200 %.
2. Regarder les cartes de « Pour aller vite, cochez une ou plusieurs propositions ».

## Attendu
En français et en arabe, la ligne des heures ne se coupe qu'après le tiret, jamais dans une heure. Aucun mot ne dépasse de la carte.

## Obtenu
« 18 h – 21 h » s'affiche « 18 h – 2 / 1 h ». Avec une police large, un mot des cartes « En semaine, en journée » et « En semaine, le soir » dépasse aussi. Reproduit dans Chromium et WebKit, avec et sans visio dans la formule ; pas essayé sur un appareil réel.

**À vérifier aussi**, aux mêmes réglages, dans l'agenda vide : le bouton « Votre lien de réservation » se coupe en « réserva / tion » (vu sur une capture du 059-r).

## Piste
- `formatTimeRange` (`packages/domain/src/slots/weekly-schedule.ts`) lie toute la plage par des espaces insécables et U+2060 ; trop large, elle se coupe n'importe où. Le 059-r autorise une coupure après le tiret pour les plages fermées : `breakableRange`, dans `slots-form.tsx`.
- Test qui doit échouer avant la correction : le test « heures les plus longues » de `e2e/tests/creneaux-sans-visio.spec.ts` tolère aujourd'hui ces mots (`presetProblems`) ; retirer cette tolérance.

## Correction

## Tests

## Comment tester
- Test ciblé : `pnpm test:e2e creneaux-sans-visio vos-creneaux`
- Sur l'appareil de test : taille de police au maximum, « Vos créneaux »

## Fichiers modifiés

## Revue + QA
