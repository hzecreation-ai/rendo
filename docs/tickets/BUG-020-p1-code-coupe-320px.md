# BUG-020 — P1 : à 320 px avec la police à 200 %, le code à 6 chiffres ne tient pas dans son champ

- **Statut** : corrigé — fusionné dans develop (19/12/2026, PR #96)
- **Gravité** : mineure (le code reste saisissable, mais on ne voit pas tous les chiffres ; accessibilité de niveau « courant »)
- **Trouvé le** : 19/12/2026, par la QA du ticket 027-a (signalé par le développeur, reproduit par un test)
- **Tickets liés** : 008 (P1), 027-a (même défaut corrigé sur C6), 040-b (P1 passera à `authCode.*`)
- **Branche** : `fix/BUG-020-p1-code-320px`

## Étapes pour reproduire
1. Ouvrir `/pro/connexion` dans une fenêtre de 320 px de large, avec la police du navigateur à 200 %.
2. Demander un code par e-mail et passer au second temps.
3. Taper `888888` dans « Code à 6 chiffres ».

## Attendu
Les 6 chiffres sont visibles en entier dans le champ.

## Obtenu
Le texte défile dans le champ : 60 px de trop (`scrollWidth - clientWidth`), et le premier chiffre est coupé. Reproduit par le test e2e `BUG-020 : à 320 px avec la police à 200 %, les 6 chiffres du code tiennent dans leur champ` (`e2e/tests/pro-connexion.spec.ts`). Il échoue sur les 4 projets ; il est désactivé (`test.fixme`) tant que le bug est ouvert.

## Piste
`apps/web/src/app/(app)/(produit)/pro/connexion/login-form.tsx`, `inputClassName="max-w-[11em] text-[1.5em] tracking-[0.3em] tabular-nums"`. Reprendre la correction de C6 (`whatsapp-code-form.tsx`, 027-a) : `text-[min(1.5em,8.5vw)] tracking-[min(0.3em,1.5vw)]`. Réactiver le test (retirer `.fixme`).

## Correction
Réalisation du 19/12/2026 (branche partie de `feature/027-a`, pas encore fusionnée).
- **Composant commun** `CodeField` (`apps/web/src/auth-code/code-field.tsx`), utilisé par P1 et par C6 : clavier numérique, code proposé par le téléphone, de gauche à droite, collage et saisie normalisés (chiffres arabes convertis, 6 au plus), et le style du 027-a : `max-w-[11em] text-[min(1.5em,8.5vw)] tracking-[min(0.3em,1.5vw)] tabular-nums`.
- La taille et l'espacement des chiffres sont bornés par la largeur de l'écran : **aspect inchangé** dès que l'écran le permet (à 320 px avec la police normale, 1,5 em = 24 px reste sous 8,5 vw = 27 px ; sur ordinateur, rien ne change).
- C6 garde ses deux réglages propres, passés au composant : `enterKeyHint="go"` et `maxLength`. P1 ne les reçoit pas (comportement inchangé).
- Les deux formulaires perdent leurs copies des fonctions de collage et de saisie.

## Tests
- Test reproducteur réactivé (`test.fixme` retiré) : « BUG-020 : à 320 px avec la police à 200 %, les 6 chiffres du code tiennent dans leur champ » (`e2e/tests/pro-connexion.spec.ts`), vert sur les 4 projets.
- Contre-épreuve (captures) : avec l'ancien style remis par-dessus, 60 px de débordement en fr et en ar ; avec la correction, 0 px.
- `pnpm check` vert : 2 330 tests unitaires et d'intégration (web 950, domain 563, db 303, i18n 207, integrations 165, racine 94, jobs 48), lint, types, build.
- `E2E_PORT=3771 pnpm --filter @rdv/e2e test:e2e pro-connexion compte-client-connexion` : 177 réussis, 3 sautés (test « arabe, numéro étranger » de C6 volontairement limité à un seul projet).
- Captures 320 px / police 200 %, fr et ar, avant et après : `docs/captures/BUG-020/` (non versionné).

## Comment tester
- Test ciblé : `E2E_PORT=3751 pnpm --filter @rdv/e2e test:e2e pro-connexion`
- Sur l'appareil de test : police du téléphone au maximum, P1, second temps.
- Points d'attention pour la revue : à 320 px et 200 %, les chiffres font environ 27 px, un peu moins que le texte de la page (même compromis que C6, accepté au 027-a). Vérifier que C6 n'a pas bougé (suite `compte-client-connexion` verte). **Non vérifié sur l'appareil de test.**

## Fichiers modifiés
- `apps/web/src/auth-code/code-field.tsx` (nouveau)
- `apps/web/src/app/(app)/(produit)/pro/connexion/login-form.tsx`
- `apps/web/src/auth-code/whatsapp-code-form.tsx`
- `e2e/tests/pro-connexion.spec.ts`
- `docs/tickets/BUG-020-p1-code-coupe-320px.md`

## Revue + QA (19/12/2026)

**Verdict : vert.** Les 6 chiffres tiennent à 320 px et 200 % en fr et en ar, sans régression sur P1 ni sur C6 ; une correction d'une ligne faite par la QA (espacement des chiffres, voir plus bas).

Branche partie de `feature/027-a` (PR #94, pas encore fusionnée) : le diff contre `develop` contient tout le 027-a. Revue faite sur les deux commits propres au bug (`f48c2f9`, `69dec9d`). **Fusionner la PR #94 avant la PR #96.**

### Suite complète
- `pnpm check` (avec `DATABASE_URL` sur la base 5433, sans `.env.local`) : vert, 2 334 tests unitaires et d'intégration (web 954 dont 4 ajoutés, domain 563, db 303, i18n 207, integrations 165, racine 94, jobs 48), format, lint, types, build.
- `E2E_PORT=3791 pnpm --filter @rdv/e2e test:e2e pro-connexion compte-client-connexion` : 177 réussis, 3 sautés (C6 « arabe, numéro étranger », limité à un projet), avant et après la correction de la QA.

### Points vérifiés
1. **Comportement de P1 et C6 inchangé** : ✅ `CodeField` fixe `inputMode="numeric"`, `autoComplete="one-time-code"`, `autoCapitalize="off"`, `spellCheck={false}`, `dir="ltr"`, collage et saisie normalisés (mêmes fonctions qu'avant, déplacées) ; le type interdit à l'appelant de les remplacer. C6 garde `enterKeyHint="go"` et `maxLength`, P1 ne les reçoit pas (rendu vérifié par le nouveau test unitaire). `ref` et `key` passent bien (React 19). E2e : clavier numérique et `one-time-code` (P1 et C6), collage en chiffres arabes avec espace (P1), champ `dir=ltr` en arabe (P1), parcours complet et clavier seul (P1 et C6) : verts.
2. **Aspect à largeur normale** : ⚠️ puis ✅ après correction. Mesuré sur P1 (Chromium) : la taille reste 24 px partout, mais `tracking-[min(0.3em,1.5vw)]` réduisait l'espacement des chiffres sous 480 px de large **même avec la police normale** (7,2 px → 4,8 px à 320, 5,4 px à 360, 6,2 px à 412). Sur ordinateur, rien ne changeait. Corrigé par la QA (voir plus bas) : 7,2 px à 360, 412 et 1 280 px, comme la maquette (`letter-spacing: .3em`).
3. **Test reproducteur réactivé** : ✅ voir « Contre-épreuves ».
4. **Captures** du développeur (`docs/captures/BUG-020/`, non versionné) : avant, premier chiffre coupé ; après, les 6 chiffres visibles, fr et ar (alignés au début du champ en arabe, de gauche à droite). Capture refaite par la QA avec sa correction à 320 px et 200 % : 6 chiffres visibles, mieux espacés (8,2 px au lieu de 4,8 px), aucun défilement.

### Conditions de vérification
- Petit écran 320 px et police à 200 % : ✅ fr (P1, 4 projets) ; ar couvert par C6 (même composant) et les captures ; police normale à 320, 360, 412, 1 280 px : ✅ mesuré.
- Thèmes : sans objet (P1 et C6 en `brand`). Hors ligne, erreur, envoi en cours : suites P1 et C6 vertes.

### Revue de code
Bloquant :
- (aucun)
Important :
- `apps/web/src/auth-code/code-field.tsx` — l'espacement borné par `1.5vw` changeait l'aspect sur téléphone à police normale, contrairement à ce que disaient le commentaire et la fiche (« aspect inchangé ») ; même écart sur C6 depuis le 027-a. **Corrigé par la QA.**
Mineur :
- Le test reproducteur ne couvre que P1 en français ; l'arabe est couvert par C6 (même composant) et les captures. Suffisant.
- Les chiffres restent un peu plus petits que le texte de la page à 320 px et 200 % (27 px), compromis déjà accepté au 027-a.

### Petites corrections faites par la QA (commit séparé `6cdc71b`)
- `CODE_INPUT_CLASS_NAME` : `tracking-[min(0.3em,1.5vw)]` → `tracking-[0.3em]`. L'`em` de `letter-spacing` se rapporte à la taille du champ, déjà bornée par `min(1.5em, 8.5vw)` : l'espacement suit donc la taille, sans borne propre. Police normale : 7,2 px sur toutes les largeurs (maquette) ; 320 px et 200 % : 8,2 px, aucun débordement. Commentaire mis à jour. Concerne aussi C6 (même composant), qui retrouve l'espacement de sa maquette ; les tests 320 px de C6 (fr, ar, 4 projets) restent verts.

### Tests ajoutés par la QA
- `apps/web/src/auth-code/code-field.test.tsx` (4 tests) : réglages fixés par le composant (clavier, `one-time-code`, `dir=ltr`, sans correcteur) ; classes de taille et d'espacement ; ni `enterKeyHint` ni `maxLength` sans l'appelant (P1) ; les deux gardés quand l'appelant les passe (C6).

### Contre-épreuves
- Ancien style remis dans `code-field.tsx` (`text-[1.5em] tracking-[0.3em]`) → « BUG-020 : à 320 px avec la police à 200 %… » rouge sur les 4 projets (`Received: 60` en WebKit, `62` en Chromium) ; annulé, `git diff` vide.
- Variante `tracking-[0.3em]` avec la taille bornée → tous les tests « 320 px » de P1 et C6 verts (24 réussis), d'où la correction.

### Non vérifié
- **Non vérifié sur l'appareil de test** (téléphone Android du porteur, police système au maximum) ; simulé à 200 % dans Playwright.
- Lecteur d'écran réel : sans objet pour ce changement (aucun nom ni attribut ARIA modifié).
