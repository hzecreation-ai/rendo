# BUG-030 — Test e2e « P5 → P6 par une ligne de l'agenda » rouge près de minuit (heure du Maroc = GMT)

- **Statut** : en cours
- **Gravité** : mineure (test seulement : l'appli se comporte comme voulu ; la CI échoue selon l'heure de lancement)
- **Trouvé le** : 23/12/2026, par la CI (runs GitHub 51466748274 et 51466755689, lancés vers 23 h 47 GMT)
- **Tickets liés** : 046 (indicateur de chargement) ; BUG-023 (même famille : tests e2e selon l'heure)
- **Branche** : `fix/BUG-030-e2e-agenda-pres-de-minuit`

## Étapes pour reproduire
1. Lancer `e2e/tests/indicateur-de-chargement.spec.ts` (test « P5 → P6 par une ligne de l'agenda… », ligne 358) entre 23 h 50 et minuit GMT.
2. Projets `chromium-phone` et `webkit-phone` (affichage Jour par défaut sur téléphone).

## Attendu
Test vert quelle que soit l'heure de lancement.

## Obtenu
Échec sur `chromium-phone` et `webkit-phone` : la ligne du rendez-vous n'est pas trouvée dans l'agenda de `/pro` (`expect(row).toBeVisible()`).

## Piste
Le test crée un rendez-vous à `Date.now() + 10 min` puis ouvre `/pro`, qui montre aujourd'hui. Après 23 h 50 GMT, le rendez-vous tombe le lendemain : il n'est pas dans l'affichage du jour (téléphone). Sur ordinateur (affichage Semaine), il ne manque que le dimanche soir. Le code de l'appli n'est pas en cause. Correction : ouvrir l'agenda sur le jour du rendez-vous (`/pro?date=…`), comme `agendaPathOf` de BUG-023 (`docs/tests.md`, 1.2).

## Correction

## Tests

## Comment tester
- Test ciblé :
- Sur l'appareil de test : sans objet (test seulement).

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
