# BUG-010 — Test du parcours C1 → C2 → C3 instable : fuseau du client vide si « Réserver » part avant que la page soit prise en main

- **Statut** : à corriger
- **Gravité** : mineure (test instable sous charge ; pas de défaut vu par l'utilisateur)
- **Trouvé le** : 17/12/2026, par QA du ticket 021-e
- **Tickets liés** : 015 (C2), 021-e (trouvé pendant sa passe)
- **Branche** : `fix/BUG-010-test-c2-fuseau-vide-avant-hydratation`

## Étapes pour reproduire
1. Lancer beaucoup de tests de bout en bout en même temps (ici 540 tests, 12 processus, sur un poste où d'autres agents compilent).
2. `e2e/tests/reserver-sans-compte.spec.ts:221`, « parcours C1 → C2 → C3 », projet `chromium-phone`, fr et ar.
3. Le test remplit le formulaire de C2 et appuie sur « Réserver » sans attendre que React ait pris la main.

## Attendu
Le rendez-vous enregistré a un `clientTimeZone` (le test l'exige, ligne 311).

## Obtenu
`expect(saved?.clientTimeZone).toBeTruthy()` → `Received: null`, deux fois (fr et ar) dans le même passage. Rejoué seul 3 fois : 5/5 verts à chaque fois. Lecture de code, non reproduit à la demande.

## Piste
`apps/web/src/booking/booking-form.tsx` (l. 185, 204) : le champ caché `clientTimeZone` est rempli par le JavaScript de la page. Si le formulaire part avant l'hydratation, il part sans JavaScript (formulaire HTML ordinaire, voulu), donc sans fuseau : c'est un comportement accepté du produit (le fuseau du client est une information facultative). Le défaut est dans le **test**, qui suppose la page prise en main.

Correction proposée : dans le test, attendre un repère d'hydratation avant de remplir (comme `openInteractive` de `votre-rendez-vous.spec.ts`, qui attend `[data-hydrated]`), ou ajouter un tel repère au formulaire de C2. Ne pas affaiblir l'assertion.

## Correction

## Tests
Test reproducteur : non écrit (course dépendant de la charge). Mesure à faire : rejouer le test 20 fois sous charge (`--repeat-each=20 --workers=12`) avant et après.

## Comment tester
- Test ciblé : `E2E_PORT=… pnpm exec playwright test reserver-sans-compte -g "parcours C1" --project=chromium-phone --repeat-each=20` depuis `e2e/`.
- Sur l'appareil de test : sans objet.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
