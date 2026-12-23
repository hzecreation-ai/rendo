# BUG-023 — Tests e2e rouges selon l'heure de la CI, autour de minuit (heure du Maroc = GMT)

- **Statut** : en cours
- **Gravité** : mineure (tests seulement : l'appli se comporte comme voulu ; la CI échoue au hasard de l'heure de lancement)
- **Trouvé le** : 22/12/2026, par la CI des PR #99 et #107 (run GitHub 50555730874)
- **Tickets liés** : étape 6 (visio), 022-d (boutons « Rejoindre la visio », texte « la veille ») ; 016-b (agenda, affichage Semaine)
- **Branche** : `fix/BUG-023-tests-visio-heure`

## Étapes pour reproduire
1. Lancer `e2e/tests/rejoindre-la-visio.spec.ts` entre 00 h 00 et 00 h 15 GMT (ou entre 21 h 00 et 21 h 15 pour le test P6, entre 23 h 45 et minuit pour les tests « page restée ouverte » et « hors ligne »).
2. Lancer `e2e/tests/agenda-semaine.spec.ts` (projets téléphone) de sorte que le fichier soit chargé avant minuit et un test joué après.

## Attendu
Tests verts quelle que soit l'heure de lancement.

## Obtenu
- `rejoindre-la-visio.spec.ts:113` « avant l'ouverture : heure d'ouverture du Maroc, barre inchangée » (chromium-desktop-views-off, chromium-phone-views-off) : « La visio ouvrira la veille à 23 h 5x… » au lieu de « La visio ouvrira à … ». Le rendez-vous est créé à `Date.now() + 24 h` : juste après minuit, il commence avant 00 h 15 et la visio ouvre donc la veille. C'est le comportement voulu de l'appli (texte `videoOpensAtDayBefore`, ticket 022-d) ; le test ne le prévoyait pas.
- `agenda-semaine.spec.ts:464` « les sept jours l'un sous l'autre… nombre à partir de 10 » (chromium-phone, webkit-phone), même run, vers minuit.

## Piste
Les tests construisent leurs heures à partir de `Date.now()` sans tenir compte du passage de minuit. Le code de l'appli n'est pas en cause (lecture de code, non reproduit à l'heure réelle).

## Correction

## Tests

## Comment tester
- Test ciblé :
- Sur l'appareil de test : sans objet (tests seulement).

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
