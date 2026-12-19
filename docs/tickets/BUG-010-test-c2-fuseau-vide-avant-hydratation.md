# BUG-010 — Test du parcours C1 → C2 → C3 instable : fuseau du client vide si « Réserver » part avant que la page soit prise en main

- **Statut** : corrigé — fusionné dans develop (19/12/2026, PR #93)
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

## Revue + QA (19/12/2026)

**Verdict : vert.** Le repère suit vraiment la prise en main et le contrôle du fuseau n'est pas affaibli.

### Suite complète
- Suite complète (worktree `qa/bugs`, 19/12/2026) : `pnpm check` vert : format, lint, types, unitaires et intégration **2 192/2 192** (domain 537, db 291, web 861, integrations 162, i18n 199, jobs 48, racine 94), build. E2e liés (`E2E_PORT=3731`, 8 projets) : `rendez-vous-pro`, `reserver-sans-compte`, `pro-connexion`, `vos-creneaux`, `supprimer-un-client` : **513 verts, 43 sautés, 0 rouge** ; `votre-profil`, `votre-compte`, `reglages`, `supprimer-son-compte`, `rejoindre-la-visio`, `essai-visio-recette`, `visio-erreurs` : **506 verts, 79 sautés, 0 rouge**.

### Critères
- Comportement du produit inchangé : ✅ lecture du code. Le fuseau est écrit dans `onSubmit`, qui n'existe qu'une fois React en place. `data-hydrated` vient de `useIsHydrated` (rendu qui suit la prise en main) : le repère ne peut pas apparaître avant le gestionnaire qui écrit le fuseau.
- Assertion `clientTimeZone` du parcours : ✅ gardée telle quelle (`toBeTruthy`, comme avant). Le test « sans JavaScript (CA3) » est inchangé et vert.
- Stabilité : ✅ parcours C1 → C2 → C3 et test BUG-010, `chromium-phone` et `chromium-desktop`, `--repeat-each=10 --workers=12` : **140/140 verts**.

### Revue de code
Bloquant : aucun. Important : aucun.
Mineur :
- Comme avant, le parcours vérifie seulement qu'un fuseau est enregistré, pas lequel. C'est suffisant ici (le fuseau du navigateur du test dépend du poste).

### Contre-épreuves
- Repère toujours posé (`data-hydrated=""` en dur dans `booking-form.tsx`), site reconstruit → le test « BUG-010 : … scripts lents » est **rouge** (`not.toHaveAttribute` : attribut présent). Annulée, `git diff` vide.

### Non vérifié
- Sans objet sur l'appareil (aucun changement visible).

## Recette PO (19/12/2026)

**Verdict : accepté.** Recette faite **sur dossier** (lecture de la fiche, de la correction et de la revue + QA). **Non vérifié sur l'appareil de test** (sans objet : aucun changement visible).

- Règle métier gardée : le fuseau du client reste une information **facultative** ; une réservation envoyée avant la prise en main de la page (ou sans JavaScript) est enregistrée sans fuseau, comme avant. Cela ne change rien à l'affichage : toutes les heures sont à l'heure du Maroc (décisions 25 et 26).
- Aucun texte visible ajouté ou modifié ; le repère `data-hydrated` n'a aucun effet à l'écran.
- Le contrôle du test n'est pas affaibli (un fuseau doit toujours être enregistré dans le parcours normal) : conforme.
