# BUG-025 — Tests e2e : saisie du code avant que le titre du second temps ait le focus, hors des specs de BUG-024

- **Statut** : en revue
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
Tests e2e seulement, aucun code du produit touché. L'aide unique `waitForCodeStep(page, titre, niveau)` de BUG-024 est réutilisée telle quelle (commentaire complété : elle vaut pour les écrans du code WhatsApp et e-mail, niveau 2 pour les sous-écrans de C7). Elle est appelée avant la saisie du code aux quatre endroits de la fiche, et les boutons « Continuer » / « متابعة » passent en `exact: true` :
- `mes-rendez-vous.spec.ts` (test « sans session : C6, puis retour sur C7 ») : `waitForCodeStep(page, "Saisissez votre code")` ;
- `connexion-whatsapp-pro.spec.ts`, `signInByWhatsApp` : `waitForCodeStep(page, texts.codeTitle)` (remplace l'attente de simple visibilité) ;
- `suivi-envoi-et-code-email.spec.ts`, `openC7AddPhoneCode` : `waitForCodeStep(page, TEXTS.fr.clientCodeTitle)` (idem) ;
- `ajouter-adresse.spec.ts`, parcours arabe (zone ~l. 280, rien touché vers la l. 84) : `waitForCodeStep(page, TEXT.ar.confirmTitle, 2)`, avec la clé `confirmTitle` arabe (« أكّدوا بريدكم الإلكتروني », texte de `authCode.confirmEmailTitle`) ajoutée à `TEXT.ar`.

## Tests
Contre-épreuve (23/12/2026), mutation temporaire dans `whatsapp-code-form.tsx` **et** `email-code-form.tsx` (les deux vues posent le focus sur le titre) : à l'arrivée au second temps, au lieu de focaliser le titre, le titre vole le focus juste après le premier focus du champ du code (`queueMicrotask`), sinon le prend à 2,5 s (même forme que la contre-épreuve 2 de BUG-024). Site reconstruit (`build:e2e`) avec la mutation, puis les six tests visés (`mes-rendez-vous:104`, `connexion-whatsapp-pro:258` fr/ar et `:306`, `suivi-envoi-et-code-email:254` fr/ar et `:267`, `ajouter-adresse:249` 320/1280 px) sur `chromium-phone-views-off`, `webkit-phone-views-off`, `chromium-phone-pro-whatsapp`, `webkit-phone-pro-whatsapp`, `--workers=2` :
- **sans** l'attente (specs de `develop`) : **9 échecs sur 18**, tous les cas WebKit, exactement le symptôme (`toHaveURL` reçoit `/connexion`, `/pro/connexion?moyen=whatsapp`, ou reste au second temps de « Ajouter votre adresse ») ; Chromium reste vert (le texte n'y est pas perdu) ;
- **avec** l'attente : 17 sur 18, le dernier (`ajouter-adresse:249` arabe 1280 px, WebKit) dépasse les 30 s du test à cause des 2 × 2,5 s ajoutées par la mutation ; rejoué avec `--timeout=60000 --repeat-each=2` sur Chromium et WebKit : **8 sur 8 verts**.
Mutation annulée (`git checkout` des deux fichiers, `git diff develop -- apps` vide), site reconstruit sans elle avant les passes suivantes.

Passes sur le site normal (port 3181, base partagée) :
- les quatre specs, `webkit-phone-views-off` + `webkit-desktop-views-off`, `--workers=2` : **48 sur 48** ;
- les quatre specs, `chromium-phone-views-off`, `chromium-desktop-views-off`, `chromium-phone-pro-whatsapp`, `webkit-phone-pro-whatsapp`, `webkit-desktop-pro-whatsapp`, `--workers=3` : **120 sur 120** ;
- les six tests visés, quatre projets WebKit, `--repeat-each=3 --workers=3` : **54 sur 54**.
- Une première passe à `--workers=4` sur six projets, pendant que deux autres agents faisaient tourner leurs e2e (8 serveurs et ~56 navigateurs sur le poste), a donné 16 échecs WebKit sans rapport avec la fiche : bouton « Connexion… » encore en attente du serveur au bout des 5 s de `toHaveURL`, `fill` du premier temps hors délai, etc. (le code est bien dans le champ). Rejoués moins chargés : verts (passes ci-dessus). La commande de la fiche (`--repeat-each=4 --workers=6`) n'a pas été jouée telle quelle pour cette raison.

`pnpm format:check`, `pnpm lint`, `pnpm typecheck` : verts. Suite complète non lancée (consigne : e2e concernés seulement).

## Comment tester
- Test ciblé : `E2E_PORT=3291 pnpm --filter @rdv/e2e exec playwright test mes-rendez-vous connexion-whatsapp-pro suivi-envoi-et-code-email ajouter-adresse --project=webkit-phone-views-off --project=webkit-desktop-views-off --repeat-each=4 --workers=6`, deux fois, sans échec ; plus la contre-épreuve ci-dessus (rouge sans l'attente, vert avec).
- Sur l'appareil de test : sans objet.

## Fichiers modifiés
- `e2e/tests/helpers/client-login.ts` (commentaire de `waitForCodeStep` seulement)
- `e2e/tests/mes-rendez-vous.spec.ts`
- `e2e/tests/connexion-whatsapp-pro.spec.ts`
- `e2e/tests/suivi-envoi-et-code-email.spec.ts`
- `e2e/tests/ajouter-adresse.spec.ts` (import, `TEXT.ar.confirmTitle`, parcours arabe ~l. 280)

## Revue + QA (JJ/MM/AAAA)
