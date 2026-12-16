# BUG-009 — Test e2e de C2/C3 rouge au hasard : « 612 » cherché dans une adresse qui contient un identifiant aléatoire

- **Statut** : en revue
- **Gravité** : mineure (test instable, pas de défaut du produit ; fait échouer une partie e2e de la CI au hasard)
- **Trouvé le** : 16/12/2026, par QA du ticket 042 (CI de la PR #38, `e2e partie 1/4`)
- **Tickets liés** : 015 (écrans C2 et C3), 042
- **Branche** : `fix/BUG-009-test-identifiant-aleatoire`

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
Deuxième échec en CI le 16/12/2026 : test « page C3 (CA7 ter) › témoin… » (ligne 577), [chromium-desktop], même cause (identifiant du rendez-vous dans le témoin).

Lecture du journal ; non rejoué (aléatoire). Probabilité estimée : environ 0,7 % par passage de ce test (une suite de 3 chiffres dans 32 caractères hexadécimaux), multipliée par le nombre de projets Playwright qui le jouent.

## Piste
- Ligne 274 : retirer l'adresse du professionnel avant de chercher, par exemple `expect(page.url().replace(slug, "")).not.toMatch(/Salma|612|%/)`, ou chercher le numéro entier tapé par le client plutôt que « 612 ».
- Ligne 597 (`expect(cookie?.value).not.toMatch(/Salma|612/)`) : même risque si la valeur du témoin contient une partie aléatoire ; à vérifier et corriger de la même façon.
- Test reproducteur : pas de test désactivé (le défaut est dans le test lui-même) ; contre-épreuve proposée au correcteur : forcer un `slug` contenant « 612 » et vérifier que le test corrigé reste vert, et qu'il devient rouge si le numéro est mis dans l'adresse.

## Correction
Cause : le test cherchait un morceau de 3 chiffres (« 612 ») dans l’adresse de C3 et dans la valeur du témoin `rdv_booking`. Ces deux chaînes portent des identifiants aléatoires (adresse `e2e-c2-<uuid>` ; témoin `{identifiant du rendez-vous}.{fin de validité en ms}.{signature}`) qui contiennent souvent « 612 ». En plus, « 612 » ne correspondait même pas au numéro tapé (numéro tiré au hasard par `uniquePhone()`) : la vérification était à la fois instable et faible.

Correction (test seulement, produit inchangé) : nouvelle fonction `expectNoClientData(value, number, label)` dans `reserver-sans-compte.spec.ts`. Elle vérifie l’absence du nom (« Salma », « سلمى ») et du **numéro réellement tapé**, sous toutes ses formes : E.164 (`+2126…`), sans « + », national (`06…`), 9 chiffres, 8 chiffres, et chiffres séparés par espaces, points, tirets, barres ou « + » (aussi après décodage d’adresse). 8 chiffres précis dans un identifiant hexadécimal : environ une chance sur plusieurs centaines de millions.
- Adresse de C3 : `not.toContain("%")` gardé, puis `expectNoClientData`.
- Témoin : on vérifie d’abord sa forme exacte (`uuid.13 chiffres.signature de 43 caractères`), ce qui prouve qu’il ne peut rien contenir d’autre, puis `expectNoClientData`.

Autres tests e2e passés en revue (`not.toMatch` / `not.toContain` avec des chiffres) : aucun autre n’a le même risque.
- `votre-profil.spec.ts` l. 93 (9 chiffres dans le HTML : négligeable) et l. 97 (4 derniers chiffres sur le texte affiché seulement, déjà corrigé pour BUG-005 ; ce texte ne contient pas d’identifiant aléatoire) : inchangés.
- `votre-profil.spec.ts` l. 228 (« 61 » dans l’aperçu) : contenu fixe, pas de hasard.
- `apercu-du-lien.spec.ts` l. 223 (`06\d{8}`, données de démonstration fixes) et `choisir-un-creneau.spec.ts` l. 550 (`\+2126\d{8}`, exige le « + ») : sans risque.

## Tests
- `pnpm check` : vert (vitest : web 338, domain 419, db 159, i18n 104, integrations 82, jobs 2, plus 55 ; format, lint, types, build).
- `pnpm test:e2e reserver-sans-compte` sur chromium-phone, chromium-desktop, webkit-phone, webkit-desktop, `--repeat-each=5` (E2E_PORT=3370) : 445 réussis, 175 sautés (sauts prévus par le fichier), 0 échec.
- Contre-épreuve 1 : adresse forcée `e2e-c2-612612-<uuid>` (temporairement) : les tests « une heure, deux champs… » (fr, ar) et « témoin… » restent verts sur chromium-desktop et webkit-phone ; l’ancienne vérification `/612/` aurait échoué à coup sûr.
- Contre-épreuve 2 : fuite simulée (temporairement) du numéro dans l’adresse (`?t=6.6.2.6.7.7.4.5.4`) et dans le témoin (`…212629835924`) : les deux tests deviennent rouges (« adresse de C3 : chiffres séparés », « témoin : 212629835924 »). Modifications temporaires retirées ensuite.

## Comment tester
- Test ciblé : `pnpm test:e2e reserver-sans-compte` (depuis la racine), avec une adresse forcée contenant « 612 ».
- Sur l'appareil de test : sans objet.

## Fichiers modifiés
- `e2e/tests/reserver-sans-compte.spec.ts`
- `docs/tickets/BUG-009-test-c2-adresse-identifiant-aleatoire.md`

## Revue + QA (JJ/MM/AAAA)
