# Ticket 013 — « Continuer avec Google » pour le professionnel

- **Statut** : en revue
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
| `authGoogle.continue` *(commune à P1 et C6, décision du 2026-12-23 ; remplace `proLogin.continueWithGoogle`)* | Continuer avec Google ; ar : المتابعة باستخدام Google (libellé imposé par Google, à vérifier) | ☑ 2026-12-23 |
| `proLogin.orEmail` | à fixer par le PO | ☐ |
| `proLogin.error.googleCancelled` | à fixer par le PO | ☐ |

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

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
