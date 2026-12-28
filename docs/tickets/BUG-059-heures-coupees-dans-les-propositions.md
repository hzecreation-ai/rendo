# BUG-059 — « Vos créneaux » : les heures des propositions se coupent au milieu, à 320 px et police à 200 %

- **Statut** : en revue
- **Gravité** : mineure
- **Taille** : S
- **Échéance** : avant la première version
- **Trouvé le** : 28/12/2026, par le développeur du ticket 059-r ; bug ouvert à la demande du PO
- **Tickets liés** : 010, 059-r
- **Branche** : `fix/BUG-059-heures-coupees`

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
- **Propositions de « Vos créneaux »** : une plage passe toujours entière à la ligne ; seulement si elle est plus large que la carte, elle se coupe après le tiret (même règle que les plages fermées du 059-r, avec `<wbr>` : le texte, gluon compris, ne change pas). Les marges de la carte ne grandissent plus avec la police.
- **Agenda vide et agenda sans créneaux** : marges de la carte et de ses boutons réduites en très grande police. « réservation » tient, ainsi que « Indiquer vos créneaux », coupé lui aussi.
- **Autres écrans mesurés**, sans heure coupée, donc non modifiés : agenda (Jour, Semaine, Mois), fiche d'un client, rendez-vous, annulation, avant la visio.
- À taille normale, rien ne change (320 et 390 px, « Vos créneaux » et agenda vide) : captures identiques au pixel près dans Chromium ; dans WebKit, pages de même taille et mêmes textes.

**Vu en passant, non corrigé** : à 320 px et 200 %, l'écran d'annulation coupe des mots (message au client, « Oui, annuler le rendez-vous »), mais aucune heure.

## Tests
- `e2e/tests/heures-entieres.spec.ts` : rouge avant la correction dans les quatre cas (fr et ar, Chromium et WebKit), vert après. Trois thèmes.
- `vos-creneaux.spec.ts` : la plage est maintenant dans son propre élément ; le test « une plage ne se coupe pas en fin de ligne » la mesure là, avec les mêmes attentes.
- `creneaux-sans-visio.spec.ts` : la tolérance sur les propositions, en police large, est retirée.

## Comment tester
- Test ciblé : `pnpm test:e2e heures-entieres creneaux-sans-visio vos-creneaux`
- Sur l'appareil de test : taille de police au maximum, « Vos créneaux », puis l'agenda sans rendez-vous

## Fichiers modifiés
- `apps/web/src/app/(app)/pro/(espace)/creneaux/slots-form.tsx`, `(menu)/agenda-screen.tsx`
- `e2e/tests/heures-entieres.spec.ts` (nouveau), `creneaux-sans-visio.spec.ts`, `vos-creneaux.spec.ts`, `support/page-checks.ts` (`splitTexts`)

## Revue + QA
