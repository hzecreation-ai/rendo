# Ticket 013 — « Continuer avec Google » pour le professionnel

- **Statut** : terminé, PR #110 (essai réel CA7 en attente des clés Google du porteur)
- **Taille** : S
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 005, 008 ; identité visuelle validée ; maquette de l'écran P1 validée ; identifiant de connexion Google (projet Google Cloud) créé par le porteur, clés saisies par lui dans la recette
- **Besoins** : périmètre point 1 ; règle de conception 1 ; architecture parties 7.2 (P1), 8.3 ; ADR 005
- **Recette PO** : requise (texte du bouton, écran d'autorisation Google)
- **Branche** : `feature/013-continuer-avec-google`

## Besoin (porteur)
« Google ou code par e-mail pour le professionnel » (décision 17.7). C'est l'action principale de P1 : une inscription en un clic.

## Objectif
Sur P1, le bouton « Continuer avec Google » devient l'action principale (le code par e-mail reste proposé) ; le compte est créé à la première connexion avec le nom et l'e-mail seulement.

## Critères d'acceptation
- [x] CA1 : fournisseur Google de Better Auth configuré, portée « nom + e-mail » seulement.
- [x] CA2 : P1 conforme à la maquette : « Continuer avec Google » en action principale, code par e-mail en second.
- [x] CA3 : même adresse e-mail déjà inscrite par code → même compte (pas de doublon) ; règle testée.
- [x] CA4 : le bouton n'apparaît que si les clés Google sont présentes (sinon P1 reste comme au ticket 008) ; test des deux cas.
- [x] CA5 : refus ou annulation chez Google → retour sur P1 avec un message clair.
- [x] CA6 : pas-à-pas pour le porteur dans `docs/deploiement.md` (créer le projet, l'écran d'autorisation, les adresses de retour de la recette) ; vérifié dans la documentation officielle de Google le jour du ticket, avec la date ; aucune clé dans le dépôt.
- [ ] CA7 : essai réel en recette par le porteur, sur ordinateur et téléphone ; tests automatiques (sans appel réel à Google) ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit (P1 ne prend jamais un thème de professionnel, ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `authGoogle.continue` *(commune à P1 et C6, décision du 2026-12-23 ; remplace `proLogin.continueWithGoogle`)* | Continuer avec Google ; ar : المتابعة باستخدام Google (libellé **non imposé** par Google, traduction libre de « Continue with Google », relevé du 2026-12-23 ; arabe dans la relecture de la décision 55) | ☑ 2026-12-23 |
| `proLogin.orEmail` *(séparateur, lu « ou »)* | ou ; ar : أو | ☑ 2026-12-23 |
| `proLogin.error.googleCancelled` *(encadré `role="alert"`, refus, annulation, état perdu, adresse non confirmée)* | La connexion avec Google n'a pas abouti. Réessayez, ou recevez un code par e-mail. ; ar : لم يكتمل تسجيل الدخول عبر Google. أعيدوا المحاولة، أو تلقوا رمزًا عبر البريد الإلكتروني. (arabe dans la relecture de la décision 55) | ☑ 2026-12-23 |

## Hors périmètre
- Autres fournisseurs (Apple, Facebook) : non prévus.
- Publication de l'écran d'autorisation Google pour tous les utilisateurs : ticket 028 (demande un nom de domaine, une page d'accueil, ticket 033, et une page de confidentialité, ticket 037).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, PO (décision 34 du porteur) : rien ne change sur P1 ni dans la portée demandée à Google (nom et e-mail seulement : on ne demande **pas** le numéro à Google). Sur P2, le nom reste prérempli, mais le numéro WhatsApp est à taper (ticket 009) : P2 n'est plus un simple « Continuer » ; le chronométrage du ticket 011 en tient compte.
- 2026-12-15, architecte (décision 34, unicité de l'adresse ; ADR 005, complément 2) : l'adresse est toujours rangée en minuscules sans espaces (crochet et contrainte posés au ticket 009). Test d'intégration à ajouter ici : une adresse renvoyée par Google avec des majuscules ouvre le **même** compte que le code par e-mail de la même adresse en minuscules (aucun second `User`).
- 2026-12-15, chef de projet (revue + QA du ticket 008) : ce ticket retouche l’écran P1 ; y corriger les remarques mineures de la QA du 008 : focus perdu après « Changer d’adresse e-mail » (doit revenir sur le champ de l’adresse) ; « espace » coupé par `hyphens-auto` en français à 200 % dans Chromium ; les deux liens de l’étape 2 décalés de 4 px ; annonce « nouveau code envoyé » à rendre lisible par les lecteurs d’écran (zone `aria-live`).
- 2026-12-19, PO (recette du 040-b, réserve) : ajouter un test d'intégration : un compte né sur P1 par un code WhatsApp, dont l'adresse a été prouvée sur P2 (`attachProvenEmail`), est ouvert par « Continuer avec Google » avec cette adresse, sans second `User` (040-b, CA5, non testé faute de ce ticket). P1 a désormais deux formulaires de code (e-mail, WhatsApp) sous Google : un seul affiché à la fois (040-b, CA2).

- 2026-12-23, PO (décision 56 : Google aussi pour le client, sous-ticket 027-g) : ce ticket reste limité à P1. Deux changements pour que le 027-g le reprenne sans retouche : (1) le libellé du bouton devient une clé **commune** `authGoogle.continue` (« Continuer avec Google » ; arabe imposé par Google, à relever ici dans ses règles de marque, avec la date) au lieu de `proLogin.continueWithGoogle`, et le bouton est un composant réutilisable (rien de propre à P1, adresse d'arrivée en paramètre) ; (2) **une adresse non confirmée par Google (`email_verified` faux) est refusée** : aucun `User` créé ni relié (sinon une adresse non prouvée pourrait ouvrir ou créer un compte, ADR 005, complément 2, point 1) ; test d'intégration ; message sur P1 : `proLogin.error.googleCancelled` (cas rare, pas de texte dédié côté professionnel). Le pas-à-pas `docs/deploiement.md` (CA6) n'a rien de plus à prévoir : même client Google et même adresse de retour pour C6.
- 2026-12-23, architecte (questions 1, 4 et 5 de la fiche 027-g, détail et sources dans cette fiche) : ce ticket pose la configuration commune, vérifiée dans le code de Better Auth 1.7.30. (1) Clic par une action serveur (`auth.api.signInSocial`, `callbackURL` et `errorCallbackURL` calculés côté serveur par l'écran) ; seule route ouverte : `GET /api/auth/callback/google` (`<site>/api/auth/callback/google`, à déclarer chez Google, la même pour P1 et C6). (2) Garder les réglages par défaut de liaison (`google` **hors** `trustedProviders`, `requireLocalEmailVerified` vrai, `overrideUserInfoOnSignIn` et `updateUserInfoOnLink` faux) : même adresse prouvée → même `User`, nom de P2 jamais remplacé. (3) Adresse non confirmée : `user.validateUserInfo` refuse si `source.method === "oauth"` et `emailVerified` faux (rien pour les autres méthodes). (4) Données gardées : `User.image` à `null` et jetons Google de `Account` (`accessToken`, `refreshToken`, `idToken`) à `null` par crochets `databaseHooks` ; le nom n'est gardé que si l'arrivée est dans `/pro` (`getOAuthState().callbackURL`). (5) Tout se code et se teste **sans les clés du porteur** : bouton, fournisseur et route absents sans `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` ; tests d'intégration avec un faux point d'échange de jetons ; Playwright avec des clés factices et la page de Google interceptée (fiche 027-g, « Coder et tester sans les clés Google »). Seul l'essai réel (CA7) attend le projet Google.

## Réalisation (développeur, 23/12/2026)

**Non vérifié avec un vrai compte Google (clés pas encore créées)** : tout est codé et testé avec des clés factices et une réponse de Google simulée ; l'essai réel (CA7) attend le projet Google du porteur (pas-à-pas dans `docs/deploiement.md`, « Connexion avec Google »). **Non vérifié sur appareil.**

Ce qui est fait, par critère :
- **CA1** : fournisseur `google` de Better Auth 1.7.30, portée par défaut (`email profile openid` : nom et adresse, jamais le numéro), configuré seulement avec `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` non vides (`isGoogleLoginAvailable(env)`, `readGoogleCredentials`). Réglages de liaison par défaut gardés (Google hors de `trustedProviders`, `requireLocalEmailVerified` vrai, `overrideUserInfoOnSignIn` et `updateUserInfoOnLink` faux).
- **CA2** : P1 : titre, phrase, bouton « Continuer avec Google » (composant réutilisable `GoogleContinueForm`, clé commune `authGoogle.continue`, allure de Google : fond blanc, bord gris 1 px, logo « G » officiel `aria-hidden`), séparateur « ou » (`proLogin.orEmail`), puis le formulaire du code ; « Recevoir un code par e-mail » (et « Recevoir un code sur WhatsApp » quand `PRO_WHATSAPP_LOGIN_VISIBLE` est allumé) passe à contour. Le bloc Google n'est montré qu'au premier temps (pas à l'étape du code), **hors** des formulaires du code (il a son propre formulaire). Clic : action serveur `proGoogleSignInAction` (`auth.api.signInSocial`, `callbackURL` = `/pro` ou `?retour=` accepté, `errorCallbackURL` = P1 avec le même retour, calculés côté serveur par `proGoogleSignInTarget`), puis redirection vers Google ; marche sans JavaScript (CSP `form-action` élargie à `https://accounts.google.com` pour la redirection après l'envoi du formulaire).
- **CA3** : même adresse prouvée → même `User` (tests d'intégration : compte né par code e-mail avec l'adresse en majuscules chez Google ; compte né par WhatsApp puis adresse prouvée par `attachProvenEmail`, réserve de la recette du 040-b ; compte professionnel complet). Le nom saisi sur P2 n'est jamais remplacé. Adresse locale jamais prouvée : aucune liaison (`account_not_linked`), aucun second compte.
- **Adresse non confirmée par Google** (décision du PO du 2026-12-23) : `user.validateUserInfo` refuse si `source.method === "oauth"` et `emailVerified` n'est pas vrai (`google_email_unverified`), rien pour les autres méthodes ; aucun `User` créé ni relié, aucune session, même pour un compte Google déjà relié ; message `proLogin.error.googleCancelled` sur P1.
- **Données gardées** : crochets `databaseHooks` : `User.image` toujours `null` à la création ; jetons Google de `Account` (`accessToken`, `refreshToken`, `idToken`) à `null` à la création et à chaque mise à jour ; nom vide si l'arrivée n'est pas dans `/pro` (`getOAuthState().callbackURL`, préparation du 027-g, testé).
- **CA4** : sans les deux clés : pas de bouton, P1 comme au ticket 008 (bouton du code plein), action et route de retour introuvables (tests unitaires des deux cas). Route `app/api/auth/[...all]/route.ts` : seul `GET /api/auth/callback/google` est servi, et seulement avec les clés ; tout le reste répond 404, dont `email-otp/request-email-change` et `email-otp/change-email` (note de reprise du 027-e ; vérifié en e2e).
- **CA5** : refus ou annulation chez Google (`?error=access_denied`), état perdu ou expiré, échec du départ : retour sur P1 (avec `?retour=` gardé) et encadré `role="alert"` `proLogin.error.googleCancelled` ; compte en cours de suppression (ticket 036) : `proAccount.deletionInProgress` ; jamais le code brut à l'écran. État perdu sans écran connu : `onAPIError.errorURL` = P1 (la page d'erreur de Better Auth reste fermée).
- **CA6** : pas-à-pas du porteur dans `docs/deploiement.md` (« Connexion avec Google »), vérifié le 2026-12-23 dans l'aide de Google Cloud et les règles de marque de Google ; aucune clé dans le dépôt (valeurs factices `e2e-not-a-real-client` / `test-client-id` seulement dans les tests).
- **Libellé arabe** : relevé le 2026-12-23 dans les règles de marque de Google (https://developers.google.com/identity/branding-guidelines) : Google **n'impose pas** de libellé arabe ; il demande l'une de ses trois formules (« Continue with Google » ici) et permet de la traduire. On garde « المتابعة باستخدام Google » (à confirmer à la relecture de l'arabe ; non trouvé tel quel dans une source de Google).
- **Remarques mineures de la QA du 008** (fiche, décision du 2026-12-15) : focus remis dans le champ de l'adresse après « Changer d'adresse e-mail » ; plus de `hyphens-auto` sur les titres de P1 ; liens de l'étape 2 alignés sur le bord du champ (`-mx-1`, lecture du « décalage de 4 px » à confirmer par la QA) ; « nouveau code envoyé » dans une zone `aria-live` toujours présente à l'étape 2.

### Fichiers modifiés
- Nouveaux : `apps/web/src/auth/google.ts` (règles pures : clés, route unique, refus de l'adresse non confirmée, nom gardé, jetons, messages), `apps/web/src/auth/google-sign-in.ts` (`startGoogleSignIn`, commun à P1 et C6), `apps/web/src/auth/google-callback-route.ts`, `apps/web/src/app/api/auth/[...all]/route.ts`, `apps/web/src/components/google-continue-form.tsx` (bouton réutilisable), `apps/web/src/styles/themes/google.css` (couleurs imposées par Google), `packages/i18n/src/messages/{fr,ar}/authGoogle.json`.
- Modifiés : `apps/web/src/auth/auth.ts` (fournisseur, `validateUserInfo`, crochets `user` et `account`, `onAPIError`), `auth/server.ts`, `auth/pro-return-path.ts` (`proGoogleSignInTarget`), écran P1 (`pro/connexion/page.tsx`, `actions.ts`, `login-form.tsx`, `pro-login-methods.tsx`), `auth-code/whatsapp-code-form.tsx` (emplacement `phoneStepLead`, sans effet quand il est absent : C6, C7, P2, P9 inchangés), `security-headers.ts` (`form-action`), `app/globals.css`, `packages/i18n/src/messages/{fr,ar}/proLogin.json` et `index.ts`, `docs/deploiement.md`.
- Tests : `auth/google.test.ts`, `auth/google.int.test.ts` (nouveaux), `auth/pro-return-path.test.ts`, `security-headers.test.ts`, `auth/auth.int.test.ts` (création par un vrai point d'entrée : Better Auth refuse désormais `internalAdapter.createUser` hors d'un point d'entrée), `e2e/tests/connexion-google.spec.ts` et `captures-013.spec.ts` (nouveaux), `pro-connexion.spec.ts`, `notifications.spec.ts`, `e2e/playwright.config.ts` (clés factices sur tous les serveurs).

### Comment tester
1. `pnpm lint`, `pnpm typecheck`, `pnpm format:check` ; `pnpm --filter @rdv/web test` (1 222 tests, dont 25 du ticket : `pnpm --filter @rdv/web test google`) ; `pnpm --filter @rdv/i18n test`.
2. E2E du ticket : `pnpm --filter @rdv/web build:e2e` puis, depuis `e2e/`, `pnpm exec playwright test connexion-google` (40 tests : fr et ar, téléphone et ordinateur, Chromium et WebKit, sans JavaScript, hors ligne, WhatsApp allumé, routes fermées, axe).
3. Captures : `CAPTURES_DIR=<dossier> pnpm exec playwright test captures-013 --project=chromium-phone --project=chromium-desktop`.
4. Essai réel (CA7, après les clés du porteur) : `docs/deploiement.md`, « Connexion avec Google », étape 5.

### Points d'attention pour la revue
- Les tests d'intégration remplacent seulement `fetch` vers `https://oauth2.googleapis.com/token` et rendent un JWT fabriqué (Better Auth 1.7.30 ne vérifie pas sa signature dans ce parcours) ; tout autre appel réseau fait échouer le test.
- `proLogin.orEmail` (« ou » / « أو ») et `proLogin.error.googleCancelled` : textes repris de la maquette `p1-connexion.md` validée ; **relecture PO à cocher** (fiche : « à fixer par le PO »).
- Adresse non confirmée côté P1 : même message que le refus (décision du PO) ; `googleLoginErrorOf` sait déjà distinguer `unverified` pour C6 (027-g).
- Retour de Google avec un état perdu : toujours P1 (`onAPIError.errorURL`), même pour un client parti de C6 au 027-g (cas rare ; à revoir au 027-g si besoin).
- Deux boutons Google sont dans la page quand `PRO_WHATSAPP_LOGIN_VISIBLE` est allumé (un par formulaire de code, celui du formulaire caché est `hidden`) ; un seul visible et lu.
- Couleurs du bouton Google dans `styles/themes/google.css` (règle « aucune couleur en dur » du 032-a) ; police du système et non « Google Sans » (pas de police téléchargée).

### CI de la PR #110 (2026-12-23)
- 2026-12-23 : deux e2e WebKit rouges en CI, défauts **des tests**, pas du produit. (1) `pro-connexion.spec.ts`, 320 px à 200 % (`webkit-phone`) : `getByRole("button", { name: "Continuer" })` sans `exact` trouvait, encore à l'étape 1, « Continuer avec Google », retiré du DOM à l'arrivée de l'étape du code → « Element is not attached to the DOM » ; le test attend désormais l'étape 2 stable (titre visible, champ du code focalisé) et vise le bouton exact. (2) `connexion-google.spec.ts` (`webkit-desktop`) : le `page.goto` du retour de Google partait pendant la navigation vers la page de Google interceptée → « Cannot find web frame » ; nouvelle aide `landOnGoogle` qui attend la fin de cette navigation (adresse et titre de la page simulée, servie en `charset=utf-8` : sans lui WebKit lisait le titre en latin-1). Branche mise à jour avec `develop` (PR #111, ticket 056) : seul conflit dans `docs/tests.md` (7.58 et 7.59 gardées). Vérifié : `pro-connexion` et `connexion-google` sur les 4 projets, `--repeat-each=5`, 880 verts.

## Revue + QA (23/12/2026)

**Verdict : vert** (revue + QA verte). Connexion Google sûre et conforme à la décision de l'architecte du 2026-12-23 ; seul l'essai réel (CA7) attend les clés du porteur.

### Tests lancés (worktree de la QA, branche `qa/013`)
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck` : verts.
- `pnpm --filter @rdv/web test` : 126 fichiers, **1 222 tests verts** (unitaires et intégration, base 5433) ; `pnpm --filter @rdv/i18n test` : 219 verts.
- `pnpm --filter @rdv/web build:e2e` puis e2e `connexion-google pro-connexion notifications` (`E2E_PORT=3170`, tous les projets) : **249 verts, 15 sautés** (captures et projets hors périmètre), 0 échec.
- e2e `votre-lien` en WebKit (téléphone et ordinateur), pour les 3 échecs vus par le développeur : **59 verts** ; échecs **non reproduits**.
- Suite complète `pnpm check` + `pnpm test:e2e` non lancée (base partagée 5433 saturée par la suite entière ; consigne du chef de projet).

### Critères d'acceptation
- CA1 : ✅ fournisseur seulement avec les deux clés non vides, portée `openid email profile` (intégration et e2e), réglages de liaison par défaut (lecture du code de Better Auth 1.7.30 : `requireLocalEmailVerified` vrai, Google hors `trustedProviders`, pas de `overrideUserInfo`).
- CA2 : ✅ e2e fr/ar, 4 projets : Google d'abord, « ou », bouton du code à contour, Google hors du formulaire du code ; même chose avec le formulaire WhatsApp.
- CA3 : ✅ intégration : majuscules → même compte ; compte WhatsApp + adresse prouvée → même compte ; adresse locale non prouvée → `account_not_linked`, aucune liaison ni second `User` ; nom de P2 jamais remplacé.
- CA4 : ✅ unitaire (sans clés : ni fournisseur, ni bouton, ni route) ; avec clés factices, e2e.
- CA5 : ✅ refus, état perdu, compte en cours de suppression : retour sur P1 (avec `?retour=`), encadré `role="alert"`, jamais le code brut.
- CA6 : ✅ par lecture de `docs/deploiement.md` ; aucune clé dans le dépôt (valeurs factices seulement dans les tests).
- CA7 : ⚠️ tests automatiques verts ; **essai réel non fait** (pas de projet Google).

### Points de sécurité demandés
- Route `/api/auth/[...all]` : seul `GET /api/auth/callback/google`, et seulement avec les clés ; tout le reste en 404, dont `email-otp/request-email-change`, `email-otp/change-email`, `sign-in/social` (unitaire + e2e). ✅
- Adresse non confirmée : refusée seulement pour `source.method === "oauth"` (création, liaison et connexion d'un compte déjà relié : les trois chemins de Better Auth passent par `assertValidUserInfo`) ; code e-mail (`email-otp`) et WhatsApp (`phone-number`) jamais bloqués. ✅
- Jetons Google et `User.image` à null : vérifiés à la création, à la mise à jour et (ajout QA) à la liaison d'un compte existant (`linkAccount` passe par le crochet `account.create`). Nom vide hors `/pro` : l'état OAuth est rangé côté serveur, `callbackURL` vient de l'action serveur (route `sign-in/social` fermée), donc non falsifiable par le navigateur. ✅
- `?retour=` : `safeProReturnPath` (préfixe `/pro/`, ni `//`, ni `\`, ni `/..`, ni P1) ; Better Auth contrôle en plus l'origine de `callbackURL`. Pas de redirection ouverte. ✅
- CSP : `form-action 'self' https://accounts.google.com` seulement. ✅
- Journal du départ échoué : seulement le nom de l'erreur, aucune donnée personnelle. ✅
- Plus aucun appel à `internalAdapter.createUser` hors d'un point d'entrée dans le code de production (Better Auth l'exige désormais avec `validateUserInfo`). ✅

### Conditions de vérification
- Identité du produit sur P1 : ✅ (e2e `pro-connexion`) ; thème clair/sombre : sans objet (P1 ne prend aucun thème).
- 320 px et police 200 % : ✅ (e2e existant de P1, bouton Google présent ; capture QA en arabe : libellé sur 3 lignes, rien ne déborde).
- Clavier : ✅ contour de focus de 3 px visible sur le bouton Google (vérifié par la QA dans Chromium) ; e2e « au clavier seul » vert.
- Hors ligne : ✅ rien ne part ; sans JavaScript : ✅ ; axe : ✅ sans violation (fr/ar, avant et après refus).
- Français et arabe : ✅ textes par clés, vouvoiement (« أعيدوا المحاولة، أو تلقوا »).

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- `pro/connexion/actions.ts`, `proGoogleSignInAction` : aucune limitation de débit ; chaque appel écrit une ligne `Verification` (état OAuth). Risque faible (lignes à durée courte) ; à garder en tête si une purge des vérifications expirées n'existe pas.
- `proLogin.orEmail` et `proLogin.error.googleCancelled` : « Relu PO » pas encore coché (recette PO requise) ; le message dit « recevez un code par e-mail » même quand le code WhatsApp est proposé (acceptable).
- Le paramètre `?error=` de P1 peut être posé à la main et afficher l'encadré « n'a pas abouti » : sans conséquence.

### Tests ajoutés par la QA (commit séparé)
- `google.int.test.ts`, cas CA3 : jetons Google et `image` à null aussi quand Google est **relié** à un compte né par code e-mail.

### Contre-épreuves (toutes annulées, `git diff` vide ensuite)
- `isGoogleCallbackRequest` élargi à tout `/api/auth` → 2 tests unitaires rouges.
- `validateUserInfo` neutralisé et crochet `account.update` retiré → 3 tests d'intégration rouges (connexion suivante, adresse non confirmée, compte déjà relié).
- Crochet `account.create` retiré → 3 tests d'intégration rouges (première connexion, CA3 avec l'ajout QA, préparation 027-g).

### Non vérifié
- **Essai réel avec un vrai compte Google** (CA7) : attend le projet Google du porteur.
- **Non vérifié sur appareil** (téléphone Android du porteur) ; lecteur d'écran réel ; relecture native de l'arabe.
- Arrivée réussie de bout en bout dans un navigateur : couverte en intégration seulement (pas de faux Google en e2e).
- Suite e2e complète (voir plus haut).

## Recette PO (23/12/2026)

**Verdict : acceptée** (sur dossier : fiche, revue + QA, maquette `p1-connexion.md` et `p1-connexion-whatsapp.md`, fichiers `authGoogle.json` et `proLogin.json` fr et ar, 8 captures `013-p1-*` : fr et ar, téléphone et ordinateur, arrivée et refus chez Google). Pas faite sur appareil.

**Captures validées par le porteur le 2026-12-23** (« oui à tous ») : P1 fr et ar, téléphone et ordinateur, refus chez Google.

### Critères métier
- **Action principale** : « Continuer avec Google » en premier, seul bouton mis en avant (allure Google, logo officiel) ; « ou » ; adresse e-mail puis « Recevoir un code par e-mail » à contour. Conforme aux maquettes 1a, 2a, 2c et à la règle « un écran, une action principale ». ✅
- **Portée** : nom et adresse seulement, jamais le numéro (décision 34) ; le numéro reste demandé sur P2. ✅ (QA, CA1)
- **Pas de doublon** : même adresse prouvée → même compte, y compris pour un compte né par WhatsApp dont l'adresse a été prouvée (réserve de la recette du 040-b, levée) ; nom saisi sur P2 jamais remplacé par celui de Google. ✅ (QA, CA3)
- **Adresse non confirmée par Google** : refusée, aucun compte créé ni relié, message `proLogin.error.googleCancelled` (décision PO du 2026-12-23). ✅
- **Données gardées au minimum** : photo et jetons Google non gardés. ✅ (cohérent avec la page Confidentialité : `privacy.section.recipients.google.data` = nom et adresse e-mail seulement ; texte élargi au client par le 027-g, CA10)
- **Sans clés** : P1 identique au ticket 008 (2d). ✅
- **Refus ou annulation** : retour sur P1, encadré clair qui propose l'autre chemin, sans code d'erreur brut. Conforme à la maquette 3f. ✅
- **Identité du produit** : aucun thème, aucune mention des thèmes sur P1 (décision 21). ✅

### Textes
- Les trois clés sont conformes à la maquette validée, en fr et en ar, au vouvoiement (« Réessayez », « recevez » ; « أعيدوا »، « تلقوا »). « Relu PO » coché. Aucun texte modifié.
- `googleCancelled` dit « recevez un code par e-mail » même quand le code WhatsApp est proposé (remarque mineure de la QA) : **gardé tel quel**. L'e-mail est le chemin toujours présent sur P1 ; le message reste juste, et le formulaire WhatsApp reste visible juste en dessous. Pas de texte de plus.
- **Arabe du bouton** : Google n'impose pas de libellé arabe (relevé du développeur, 2026-12-23, règles de marque de Google) ; « المتابعة باستخدام Google » est une traduction fidèle et neutre (pas de forme verbale à accorder, donc pas de souci de vouvoiement). Gardé. Avec `proLogin.orEmail` (ar) et `proLogin.error.googleCancelled` (ar), il entre dans la **relecture unique de l'arabe de la décision 55** (ajouté à la fiche 027-z, qui reprend `authGoogle.continue` sur C6 au 027-g). Cette relecture ne bloque pas ce ticket.
- Mise en page vue sur les captures : rien ne déborde, le libellé arabe et le message tiennent sur deux lignes au téléphone, ordre de droite à gauche correct (logo à droite du libellé en arabe).

### Non vérifié
- **Essai réel avec un vrai compte Google** (CA7) : écran d'autorisation de Google (nom de l'appli affiché, données demandées : nom et adresse seulement), première inscription, retour, refus réel. Attend le projet Google du porteur ; à noter ici après l'essai.
- **Non vérifié sur appareil** (ordinateur et téléphone Android du porteur), notamment le choix du compte Google déjà présent sur le téléphone, qui fait la promesse « inscription en un clic ».
- Relecture native de l'arabe (décision 55).

### Réserves
Aucune réserve nouvelle : pas de ticket créé. La remarque de la QA sur l'absence de limitation de débit de `proGoogleSignInAction` relève de l'architecte, pas du métier.

## PR
