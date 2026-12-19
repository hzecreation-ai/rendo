# BUG-020 — P1 : à 320 px avec la police à 200 %, le code à 6 chiffres ne tient pas dans son champ

- **Statut** : à corriger
- **Gravité** : mineure (le code reste saisissable, mais on ne voit pas tous les chiffres ; accessibilité de niveau « courant »)
- **Trouvé le** : 19/12/2026, par la QA du ticket 027-a (signalé par le développeur, reproduit par un test)
- **Tickets liés** : 008 (P1), 027-a (même défaut corrigé sur C6), 040-b (P1 passera à `authCode.*`)
- **Branche** : `fix/BUG-020-p1-code-coupe-320px`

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

## Tests

## Comment tester
- Test ciblé : `E2E_PORT=3751 pnpm --filter @rdv/e2e test:e2e pro-connexion`
- Sur l'appareil de test : police du téléphone au maximum, P1, second temps.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
