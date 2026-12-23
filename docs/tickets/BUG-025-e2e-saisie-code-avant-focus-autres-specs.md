# BUG-025 — Tests e2e : saisie du code avant que le titre du second temps ait le focus, hors des specs de BUG-024

- **Statut** : à corriger
- **Gravité** : mineure (tests instables possibles, sous charge, en WebKit surtout ; aucun effet pour un utilisateur)
- **Trouvé le** : 23/12/2026, par la QA de BUG-024
- **Tickets liés** : BUG-024 (même cause, aide `waitForCodeStep`), 013 (PR #110, touche `pro-connexion.spec.ts`, non concerné ici), 027-d, 040, 056
- **Branche** : `fix/BUG-025-e2e-saisie-code-avant-focus`

## Étapes pour reproduire
Même mécanisme que BUG-024 (lire sa partie « Correction ») : `fill` donne le focus au champ du code, puis l'effet du formulaire pose le focus sur le titre du second temps, puis le texte part dans le titre ; le code envoyé est vide.

Reproduction déterministe (contre-épreuve de la QA de BUG-024) : dans `apps/web/src/auth-code/whatsapp-code-form.tsx`, faire voler le focus par le titre juste après le premier focus du champ du code (`codeRef.current?.addEventListener("focus", () => queueMicrotask(() => titleRef.current?.focus()), { once: true })` à l'arrivée au second temps), `pnpm --filter @rdv/web build:e2e`, puis jouer un test listé ci-dessous : il échoue (l'écran reste au second temps). Annuler la mutation.

## Attendu
Chaque test attend que le titre du second temps ait le focus avant de saisir le code.

## Obtenu
Lecture de code, non reproduit sans mutation. Saisies du code faites juste après l'envoi, sans attendre le focus du titre, sur un écran dont l'effet pose le focus sur le titre (`WhatsAppCodeFormView` / `EmailCodeFormView`) :
- `e2e/tests/mes-rendez-vous.spec.ts` ~l. 110 (C6 par WhatsApp, puis « Continuer » non exact) ;
- `e2e/tests/connexion-whatsapp-pro.spec.ts`, `signInByWhatsApp` ~l. 88 (P1 par WhatsApp, utilisé par plusieurs tests) ;
- `e2e/tests/suivi-envoi-et-code-email.spec.ts`, `openC7AddPhoneCode` ~l. 237 (C6 par e-mail) ;
- `e2e/tests/ajouter-adresse.spec.ts` ~l. 278 (parcours arabe, second temps de « Ajouter votre adresse »).

**Non concernés** (vérifié à la lecture) :
- `signIn` de `e2e/tests/helpers/pro-login.ts`, `pro-connexion.spec.ts`, `votre-lien.spec.ts` : P1 par e-mail (`LoginForm`) pose le focus **sur le champ du code** lui-même, pas sur un titre : un focus reposé sur le champ ne perd rien.
- `reglages-whatsapp.spec.ts` ~l. 218, `ajouter-adresse.spec.ts` ~l. 113, `suivi-envoi-et-code-email.spec.ts` ~l. 285 et 338, `connexion-whatsapp-pro.spec.ts` ~l. 292 : attendent déjà `toBeFocused()` sur le titre.
- `ajouter-adresse.spec.ts` ~l. 240 et `connexion-whatsapp-pro.spec.ts` ~l. 360 : sans JavaScript, aucun effet de focus.

## Piste
Appeler `waitForCodeStep(page, titre, niveau)` (`e2e/tests/helpers/client-login.ts`) avant la saisie à chacun des quatre endroits ; boutons « Continuer » / « متابعة » en `exact: true`. Aucun code du produit à toucher.

## Correction

## Tests

## Comment tester
- Test ciblé : `E2E_PORT=3291 pnpm --filter @rdv/e2e exec playwright test mes-rendez-vous connexion-whatsapp-pro suivi-envoi-et-code-email ajouter-adresse --project=webkit-phone-views-off --project=webkit-desktop-views-off --repeat-each=4 --workers=6`, deux fois, sans échec ; plus la contre-épreuve ci-dessus (rouge sans l'attente, vert avec).
- Sur l'appareil de test : sans objet.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
