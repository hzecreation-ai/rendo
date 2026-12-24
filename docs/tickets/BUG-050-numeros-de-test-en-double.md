# BUG-050 — Test instable : `uniqueMobile()` peut donner deux fois le même numéro

- **Statut** : revue + QA verte, à fusionner (corrigé par la QA, sans relecture par un autre agent)
- **Gravité** : cosmétique (test seulement, l'appli n'est pas en cause)
- **Trouvé le** : 24/12/2026, pendant le lot BUG-045
- **Tickets liés** : BUG-045
- **Branche** : `fix/BUG-045-tests-intermittents`

## Attendu
Un numéro différent à chaque appel, comme le dit le commentaire de la fonction.

## Obtenu
Numéro tiré au hasard parmi environ 9 millions, sans contrôle. En local, la base des tests garde les numéros d'un lancement à l'autre : le risque de doublon augmente. Un doublon fait échouer un test qui n'y est pour rien. Lecture de code, non reproduit dans un vrai test.

## Correction
`e2e/tests/helpers/database.ts` : chaque numéro est réservé par un fichier vide à son nom, dans un dossier temporaire propre au port des tests, comme la base. Un numéro déjà réservé est tiré de nouveau, même si un autre processus l'a pris. Le format ne change pas.

## Tests
- Même méthode essayée à part, 12 processus légers, 18 000 tirages parmi 60 000 : 2 457 doublons avant, 0 après. Essai non gardé.
- `preuve-du-numero`, `pro-connexion` et Google lancés avec la correction (résultat dans BUG-045).

## Reste
- Les numéros déjà en base avant la correction ne sont pas réservés. Une base neuve, comme en CI, n'est pas concernée.
- D'autres tests tirent leurs numéros eux-mêmes parmi 90 à 100 millions (`newClientPhone`, `reserver-sans-compte`, `proposition-compte-client`, `notifications`) : risque bien plus faible, non corrigé.
