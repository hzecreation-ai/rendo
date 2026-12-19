# BUG-010 — Test du parcours C1 → C2 → C3 instable : fuseau du client vide si « Réserver » part avant que la page soit prise en main

- **Statut** : en revue
- **Gravité** : mineure (test instable sous charge ; pas de défaut vu par l'utilisateur)
- **Trouvé le** : 17/12/2026, par QA du ticket 021-e
- **Tickets liés** : 015 (C2), 021-e (trouvé pendant sa passe)
- **Branche** : `fix/bugs-tests-instables` (avec BUG-011 et BUG-016 ; nom prévu à l'origine : `fix/BUG-010-test-c2-fuseau-vide-avant-hydratation`)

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
Le comportement du produit est gardé (envoyé avant la prise en main, le formulaire part en HTML ordinaire, sans le fuseau, information facultative). La cause de l'instabilité est que le test ne pouvait pas savoir quand la page était prise en main : le formulaire de C2 porte maintenant le repère `data-hydrated` une fois React en place (comme C4, P6, P8), et le test l'attend avant de remplir. L'assertion `clientTimeZone` n'est pas affaiblie.

## Tests
- Nouveau test reproducteur, `reserver-sans-compte.spec.ts`, « BUG-010 : fuseau du client › scripts lents… » (Chromium) : scripts de la page retardés de 1,5 s, le formulaire ne porte pas le repère avant la prise en main, le porte ensuite, puis le fuseau est bien enregistré. **Rouge sans la correction** (repère absent, vérifié le 19/12/2026), vert avec.
- Parcours C1 → C2 → C3 : attend `main form[data-hydrated]` avant de remplir.
- Stabilité, le 19/12/2026, poste Windows : `--repeat-each=20 --workers=12` sur le parcours C1 → C2 → C3 et le nouveau test, `chromium-phone` et `chromium-desktop` : **280/280 verts**.

## Comment tester
- Test ciblé : `E2E_PORT=… pnpm exec playwright test reserver-sans-compte -g "parcours C1" --project=chromium-phone --repeat-each=20` depuis `e2e/`.
- Sur l'appareil de test : sans objet.

## Fichiers modifiés
- `apps/web/src/booking/booking-form.tsx` (repère `data-hydrated` sur le formulaire)
- `e2e/tests/reserver-sans-compte.spec.ts`

## Réalisation (19/12/2026, développeur)
- Fait : repère de prise en main sur le formulaire de C2 ; le test du parcours l'attend ; test reproducteur avec scripts retardés.
- Comment tester : `E2E_PORT=3721 pnpm exec playwright test reserver-sans-compte -g "parcours C1|BUG-010" --project=chromium-phone --repeat-each=20 --workers=12` depuis `e2e/`, après `pnpm --filter @rdv/web build:e2e`.
- Points d'attention pour la revue : aucun changement visible ; le repère n'a aucun effet à l'écran. Le formulaire envoie aussi le fuseau seulement après la prise en main, comme avant (sans JavaScript : toujours sans fuseau, test « sans JavaScript (CA3) » inchangé).

## Revue + QA (JJ/MM/AAAA)
