# BUG-009 — Test e2e de C2/C3 rouge au hasard : « 612 » cherché dans une adresse qui contient un identifiant aléatoire

- **Statut** : à corriger
- **Gravité** : mineure (test instable, pas de défaut du produit ; fait échouer une partie e2e de la CI au hasard)
- **Trouvé le** : 16/12/2026, par QA du ticket 042 (CI de la PR #38, `e2e partie 1/4`)
- **Tickets liés** : 015 (écrans C2 et C3), 042
- **Branche** : `fix/BUG-009-test-c2-adresse-aleatoire`

## Étapes pour reproduire
1. `e2e/tests/reserver-sans-compte.spec.ts`, test « ar : une heure, deux champs, la mention, « Réserver », puis la confirmation » (ligne 201).
2. L'adresse de la page vient de `newSlug()` : `e2e-c2-${randomUUID()}` (ligne 145).
3. Ligne 274 : `expect(page.url()).not.toMatch(/Salma|612|%/)`. Si l'identifiant aléatoire contient la suite « 612 », le test échoue alors que le produit est juste.

## Attendu
Le test vérifie que l'adresse ne contient ni le nom ni le numéro du client, sans dépendre du hasard.

## Obtenu
CI de la PR #38 (run 49893830391, `e2e partie 1/4`, [chromium-phone]) :
```
Expected pattern: not /Salma|612|%/
Received string:      "http://localhost:3100/e2e-c2-612b70de-32f3-4542-b405-61caa49cdd89/merci"
```
Lecture du journal ; non rejoué (aléatoire). Probabilité estimée : environ 0,7 % par passage de ce test (une suite de 3 chiffres dans 32 caractères hexadécimaux), multipliée par le nombre de projets Playwright qui le jouent.

## Piste
- Ligne 274 : retirer l'adresse du professionnel avant de chercher, par exemple `expect(page.url().replace(slug, "")).not.toMatch(/Salma|612|%/)`, ou chercher le numéro entier tapé par le client plutôt que « 612 ».
- Ligne 597 (`expect(cookie?.value).not.toMatch(/Salma|612/)`) : même risque si la valeur du témoin contient une partie aléatoire ; à vérifier et corriger de la même façon.
- Test reproducteur : pas de test désactivé (le défaut est dans le test lui-même) ; contre-épreuve proposée au correcteur : forcer un `slug` contenant « 612 » et vérifier que le test corrigé reste vert, et qu'il devient rouge si le numéro est mis dans l'adresse.

## Correction

## Tests

## Comment tester
- Test ciblé : `pnpm test:e2e reserver-sans-compte` (depuis la racine), avec une adresse forcée contenant « 612 ».
- Sur l'appareil de test : sans objet.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
