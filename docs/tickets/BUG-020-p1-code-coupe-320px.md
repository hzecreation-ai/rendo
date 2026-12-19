# BUG-020 — P1 : à 320 px avec la police à 200 %, le code à 6 chiffres ne tient pas dans son champ

- **Statut** : en revue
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

## Revue + QA (JJ/MM/AAAA)
