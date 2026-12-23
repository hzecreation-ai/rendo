# Ticket 056 — « Numéro sans WhatsApp » signalé après coup sur P2, P9 et C7 ; code e-mail de P2 sur le formulaire commun

- **Statut** : terminé, PR #111
- **Taille** : S (deux parties indépendantes, A et B ; si le développeur juge l'ensemble au-delà de S, découper en 056-a et 056-b sans rien changer d'autre)
- **Étape** : 9 — Le compte client et la connexion du professionnel par WhatsApp
- **Ticket parent** : aucun (suites notées à la fin de l'étape 9 : fiches 027-f, 040-c et 055)
- **Dépendances** : 027-f, 040-a, 040-b, 040-c et 055, tous fusionnés dans `develop`. Aucune maquette nouvelle : les écrans gardent celles déjà validées (C6, C7, P2 « code » et « adresse », P9 « Connexion par WhatsApp »).
- **Besoins** : décision 17.7 (ni mot de passe ni SMS) ; trois règles de conception (`CLAUDE.md`) ; fiche 027-f (CA3, CA7) ; fiche 055 (point d'attention « raccord à prévoir après la fusion du 040-b ») ; BUG-020 (taille et espacement des chiffres du code)
- **Recette PO** : requise, sur dossier (captures) : encadré « numéro sans WhatsApp » après coup sur trois écrans de plus ; espacement des chiffres du code changé sur deux écrans
- **Branche** : `feature/056-suivi-envoi-code-email-p2`

## Besoin (porteur)
« Ni mot de passe ni SMS » (décision 17.7) : un professionnel ou un client qui tape un numéro sans WhatsApp doit le savoir vite, au lieu d'attendre un code qui n'arrivera jamais. Le même geste (saisir un code reçu) doit se comporter et s'afficher de la même façon sur tous les écrans.

## Objectif
**A.** Sur P2 (preuve du numéro à l'inscription), P9 (« Connexion par WhatsApp », changer de numéro) et C7 (« Ajouter votre numéro »), quand Meta signale après coup que le code n'a pas pu être remis, l'écran du code l'affiche, comme sur C6 et P1 depuis les tickets 027-f et 040-b.
**B.** Le second temps « code e-mail » de P2 (ticket 040-b) n'est plus une copie : il repose sur le formulaire commun « adresse puis code e-mail » du ticket 055 ; les chiffres du code ont le même espacement partout.

## Constat dans le code (`develop` du 2026-12-23)
**A. Suivi de l'envoi (`checkDelivery`, ticket 027-f).** Le composant commun `WhatsAppCodeForm` / `WhatsAppCodeFormView` (`apps/web/src/auth-code/whatsapp-code-form.tsx`) ne demande l'état de l'envoi (toutes les 3 s pendant 30 s, `useDeliveryError`) que si l'écran lui passe une action `checkDelivery` **et** si l'état porte un `deliveryId`.

| Écran | Composant | `checkDelivery` passé | `deliveryId` dans l'état | Résultat aujourd'hui |
|---|---|---|---|---|
| C6, code WhatsApp (027-a, 027-f) | `WhatsAppCodeForm` (`connexion/client-login-methods.tsx`) | oui, `clientLoginDeliveryAction` (relit `CLIENT_ACCOUNT_VISIBLE`) | oui | encadré 4g après coup ✅ |
| P1, code WhatsApp (040-b) | `WhatsAppCodeForm` (`pro/connexion/pro-login-methods.tsx`) | oui, `proLoginDeliveryAction` (relit `PRO_WHATSAPP_LOGIN_VISIBLE`) | oui | encadré 4g après coup ✅ |
| **P2**, preuve du numéro (040-a) | `WhatsAppCodeFormView` (`pro/(espace)/profil/profile-form.tsx`) | **non** | **non au premier envoi** : `saveAndSendCode` (`apps/web/src/pro-profile/phone-proof-flow.ts`) reçoit `sent.deliveryId` d'`attachProvenPhone` mais construit l'état du code sans lui ; seul « Recevoir un nouveau code » (passage par `runCodeStep` et `attachProvenPhoneDriver`) le porte | rien après coup ❌ |
| **P9**, changer de numéro (040-c) | `WhatsAppCodeForm` (`reglages/whatsapp/whatsapp-login-panel.tsx`) | **non** | oui (`changeProPhoneAction` → `attachProvenPhoneDriver`) | rien après coup ❌ (noté dans la fiche 040-c) |
| **C7**, ajouter son numéro (027-d) | `WhatsAppCodeForm` (`mes-rendez-vous/ajouter-numero/page.tsx`) | **non** | oui (`attachProvenPhoneDriver`) | rien après coup ❌ (noté dans la fiche 027-d) |

Ce qui marche déjà partout (rien à faire) : le refus immédiat de Meta (027-a) et la règle « Recevoir un nouveau code » après un échec 131026 de moins de 24 h (027-f, CA4), qui passe par `attachProvenPhone` (`isLastCodeNotOnWhatsApp`) pour P2, P9 et C7. Les trois écrans ont déjà leur texte d'encadré sans e-mail : `authCode.error.noWhatsAppNoAlt`.

**B. Code e-mail de P2.** `pro/(espace)/profil/email-code-step.tsx` (040-b, `EmailCodeStep`) est une troisième copie du second temps « code e-mail » (titre, adresse rappelée, champ, « Continuer », « Recevoir un nouveau code », « Changer d'adresse e-mail », double appui, hors ligne, focus). Il reçoit l'état, `formAction` et `isPending` de tout l'écran P2, ce que `EmailCodeForm` (055) ne permet pas : celui-ci appelle lui-même `useActionState`. Le champ du code diffère aussi : P2 (comme P1, C6 WhatsApp, P9 et C7 numéro) utilise `CodeField`, espacement `tracking-[0.3em]` ; `EmailCodeForm` (C6 e-mail, C7 adresse) a son propre `TextField` avec `tracking-[min(0.3em,1.5vw)]`.

## Critères d'acceptation

### A. Numéro sans WhatsApp signalé après coup
- [ ] CA1 — **P2** : au second temps de la preuve du numéro, avec JavaScript, l'écran demande l'état de l'envoi exactement comme C6 (toutes les 3 s, 30 s au plus, arrêt dès remis, lu, échec ou inconnu ; hors ligne : arrêt sans message). Échec 131026 → encadré `authCode.error.noWhatsAppNoAlt` ; autre échec → `authCode.error.sendFailed`. Vaut **dès le premier envoi** : `saveAndSendCode` garde le `deliveryId` rendu par `attachProvenPhone` dans l'état du code (aujourd'hui perdu).
- [ ] CA2 — **P9**, sous-écran « Connexion par WhatsApp », second temps (code reçu sur le nouveau numéro) : même comportement, mêmes encadrés (`noWhatsAppNoAlt`, `sendFailed`). Le numéro actuel du professionnel ne change pas tant que le code n'est pas bon (inchangé).
- [ ] CA3 — **C7**, sous-écran « Ajouter votre numéro » : même comportement, mêmes encadrés (`noWhatsAppNoAlt`, `sendFailed`).
- [ ] CA4 — **Une action d'état par écran**, sur le modèle de `clientLoginDeliveryAction` et `proLoginDeliveryAction` (même lecture `readWhatsAppCodeDelivery`, identifiant vérifié par `isAuthCodeDeliveryId`, réponse limitée à l'un des cinq états, jamais de numéro ni d'identifiant de Meta). Chacune relit l'interrupteur de son écran : `PRO_WHATSAPP_LOGIN_VISIBLE` pour P2 et P9, `CLIENT_ACCOUNT_VISIBLE` pour C7 (éteint → introuvable) ; et exige la session que demande déjà l'écran (professionnel connecté pour P2 et P9, compte client connecté pour C7). Pas de copie de la logique de lecture : une fonction commune si les trois actions et les deux existantes se ressemblent ligne pour ligne.
- [ ] CA5 — **Rien d'autre ne change** sur ces écrans : textes, ordre des éléments, focus, sans JavaScript (aucune demande d'état ; la règle 027-f CA4 de « Recevoir un nouveau code » reste la sortie), interrupteurs éteints (écrans comme aujourd'hui). Un seul encadré à la fois : la dernière réponse du serveur l'emporte sur l'état demandé après coup (règle du composant commun).

### B. Code e-mail de P2 sur le formulaire commun
- [ ] CA6 — **Une seule vue du second temps « code e-mail »** : `EmailCodeForm` (055) est séparé en un formulaire qui garde `useActionState` (C6, C7, comme aujourd'hui) et une vue sans action propre (état, `formAction`, `isPending` reçus en props), sur le modèle de `WhatsAppCodeForm` / `WhatsAppCodeFormView`. P2 affiche cette vue au second temps « adresse e-mail ». `email-code-step.tsx` est supprimé ; plus aucune copie de la logique double appui, hors ligne, focus.
- [ ] CA7 — **P2 garde son comportement** (040-b) : titre `h1` `authCode.confirmEmailTitle` qui reçoit le focus à l'arrivée ; adresse rappelée de gauche à droite ; « Continuer » avec `authCode.checking` pendant la vérification ; nom et métier gardés en champs cachés jusqu'au bon code (décision de l'architecte du 2026-12-19, point 1 a) ; « Changer d'adresse e-mail » revient au premier temps de P2 ; « Étape 1 sur 2 » reste affiché ; coupure du réseau pendant un envoi (BUG-011) traitée par l'action de tout l'écran, comme aujourd'hui ; marche sans JavaScript. Mêmes clés, aucun texte nouveau.
- [ ] CA8 — **Liste des erreurs en encadré typée** (point mineur de la revue du 055) : la liste commune n'est plus un `readonly string[]` ; une erreur d'encadré propre à un écran, oubliée dans la liste, est refusée par le compilateur.
- [ ] CA9 — **Espacement des chiffres du code : une seule forme, celle de `CodeField`** (décision du PO du 2026-12-23 ci-dessous). Le champ du code du formulaire commun utilise `CodeField` (`apps/web/src/auth-code/code-field.tsx`, `CODE_INPUT_CLASS_NAME`) au lieu de son propre `TextField` ; plus aucune autre classe d'espacement des chiffres dans `apps/web`. Effet visible, et seulement celui-là : sur C6 (code e-mail) et C7 (« Ajouter votre adresse e-mail »), à police normale et sur un écran de moins de 480 px de large, l'espacement revient à celui de la maquette (environ 7,2 px au lieu de 4,8 px à 320 px). Rien ne change sur ordinateur, ni sur P1, P2, P9, C6 WhatsApp et C7 numéro.

### Pour les deux parties
- [ ] CA10 — Tests : unitaires (P2 : `deliveryId` gardé au premier envoi ; actions d'état : interrupteur éteint, identifiant mal formé → `UNKNOWN`) ; Playwright Chromium et WebKit, `fr` et `ar`, avec le faux webhook signé du 027-f (`sendWhatsAppStatus`) : encadré après coup sur P2, P9 et C7 ; P2 « adresse » de bout en bout (code faux, nouveau code, changer d'adresse, bon code → P3, sans JavaScript) ; 6 chiffres entiers à 320 px avec la police à 200 % sur C6 e-mail, C7 adresse et P2 adresse ; axe. Tests existants verts sans changer leurs attentes, sauf celles qui vérifient la classe d'espacement (`code-field.test.tsx` et équivalents). Suite complète verte.
- [x] CA11 — Captures avant/après validées par le porteur : P2 « code WhatsApp » avec l'encadré après coup, P9 et C7 idem (fr et ar, téléphone) ; P2 « code e-mail », C6 code e-mail et C7 code d'adresse (fr et ar, téléphone à 320 px police normale, 320 px à 200 %, ordinateur). Toute autre différence visible est signalée au PO avant la PR.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Identité du produit pour C6 et C7 ; trois thèmes pour P2 et P9 (captures réparties)
- [x] Police agrandie (taille de texte maximale du système) : 320 px à 200 %
- [x] Petit écran (et grand écran)
- [x] Hors ligne / réseau lent : l'interrogation s'arrête sans message si le réseau coupe ; double appui → un seul code
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (sans objet : aucun champ nouveau)
- [x] Conditions d'usage réelles du `CLAUDE.md` : professionnel sur ordinateur qui lit le code sur son téléphone ; client sur téléphone qui passe à WhatsApp ou à sa messagerie puis revient
- [x] Français et arabe (droite à gauche ; numéro, adresse et code de gauche à droite)
- [x] Clavier et lecteur d'écran (accessibilité de niveau courant) : l'encadré après coup est annoncé comme sur C6

## Textes exacts
Aucun texte nouveau. Clés reprises telles quelles :

| Clé | Écrans | Relu PO |
|---|---|---|
| `authCode.error.noWhatsAppNoAlt` *(encadré 4g après coup ; texte existant : « Ce numéro ne semble pas avoir WhatsApp. Vérifiez-le, ou indiquez-en un autre. »)* | P2, P9, C7 (déjà branché pour le refus immédiat) | ☑ 2026-12-23 (juste aussi pour le cas après coup : ces écrans n'offrent pas l'e-mail, l'adresse du professionnel étant déjà prouvée ou le client étant déjà connecté ; « Changer de numéro » est sous l'encadré) |
| `authCode.error.sendFailed` *(4h, autre échec après coup)* | P2, P9, C7 | ☑ (027-a) |
| Second temps e-mail de P2 : `authCode.confirmEmailTitle`, `sentToEmail`, `hintEmail`, `label`, `checking`, `resend`, `resent`, `changeEmail`, erreurs du code | P2 | ☑ (040-b), inchangés |

## Hors périmètre
- Proposer l'e-mail depuis l'encadré sur P2, P9 ou C7 : non (le professionnel a déjà son adresse ; le client de C7 est déjà connecté).
- SMS (jamais, décision 17.7).
- Le formulaire e-mail de P1 (`pro/connexion/login-form.tsx`, ticket 008) et sa copie de `subscribeToNetwork` : non touchés (P1 utilise déjà `CodeField`).
- Le test « double appui » de C6 e-mail (`dblclick`, point mineur de la revue du 055) : à reprendre seulement s'il casse.
- Ne pas faire en même temps que 027-g ou 027-z (C6 et C7), ni qu'un ticket qui touche P2 ou P9.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-23, PO : ticket créé pour deux suites notées à la fin de l'étape 9 (fiches 027-d, 027-f CA7, 040-c, 055). Partie A : le suivi de l'envoi existe déjà sur C6 et P1 ; il manque sur P2, P9 et C7, alors que ce sont justement des écrans où l'on tape un numéro pour la première fois. Partie B : la fiche 055 demandait ce raccord pour qu'un même geste ne se comporte pas différemment selon l'écran.
- 2026-12-23, PO : **espacement des chiffres du code = celui de `CodeField`** (`tracking-[0.3em]`, avec la taille des chiffres bornée par `text-[min(1.5em,8.5vw)]`), **et non la forme du 055** (`tracking-[min(0.3em,1.5vw)]`). Raison : la revue + QA du BUG-020 (19/12/2026) a mesuré que la borne `1.5vw` réduit l'espacement sur téléphone **même à police normale** (4,8 px à 320 px, 5,4 px à 360 px, 6,2 px à 412 px, au lieu de 7,2 px), contrairement à la maquette (`letter-spacing: .3em`) ; avec `0.3em`, l'espacement suit la taille déjà bornée et les 6 chiffres tiennent à 320 px avec la police à 200 % (8,2 px, aucun débordement, tests « 320 px » de P1 et C6 verts). C'est aussi déjà la forme de cinq écrans sur sept (P1, C6 WhatsApp, C7 numéro, P2, P9). La forme du 055 est une reprise de l'ancien style de C6, corrigé depuis dans `CodeField`. Conséquence : C6 e-mail et C7 adresse changent légèrement sur téléphone (CA9, captures au porteur).
- 2026-12-23, PO : `authCode.error.noWhatsAppNoAlt` est gardé tel quel pour le cas après coup sur P2, P9 et C7 (voir « Textes exacts »).

## Réalisation (développeur, 23/12/2026)

Les deux parties tiennent dans un seul ticket (pas de découpage en 056-a / 056-b).

**A. Suivi de l'envoi.**
- Lecture commune `checkWhatsAppCodeDelivery(deliveryId, { isScreenVisible, hasSession? })` (`auth-code/whatsapp-code-delivery-check.ts`) : interrupteur éteint → introuvable ; identifiant mal formé (ou d'un autre type) → `UNKNOWN` sans lire la base ; session exigée absente → `UNKNOWN` sans redirection (demande en arrière-plan : pas de navigation surprise) ; sinon l'un des cinq états. Les actions existantes de C6 (`clientLoginDeliveryAction`) et P1 (`proLoginDeliveryAction`) passent dessus, sans changer leur comportement (CA4, « pas de copie »).
- Trois actions nouvelles : `profilePhoneDeliveryAction` (P2, `PRO_WHATSAPP_LOGIN_VISIBLE` + session), `changeProPhoneDeliveryAction` (P9, idem), `addClientPhoneDeliveryAction` (C7, `CLIENT_ACCOUNT_VISIBLE` + session). Branchées en `checkDelivery` sur `WhatsAppCodeFormView` (P2), `WhatsAppLoginPanel` → `WhatsAppCodeForm` (P9) et `WhatsAppCodeForm` (C7).
- P2 : `saveAndSendCode` garde le `deliveryId` rendu par `attachProvenPhone` dans l'état du code dès le premier envoi (CA1).
- Encadrés : textes déjà branchés (`noWhatsAppNoAlt`, `sendFailed`) ; aucun texte nouveau.

**B. Code e-mail de P2.**
- `EmailCodeForm` séparé en `EmailCodeForm` (garde `useActionState` et l'enveloppe BUG-011, C6 et C7 inchangés) et `EmailCodeFormView` (état, `formAction`, `isPending` en props ; `isTitleFocusedOnMount` comme `WhatsAppCodeFormView`). P2 l'affiche au second temps « adresse » avec l'action de tout l'écran ; `email-code-step.tsx` supprimé (CA6). Même `id` qu'avant (`pro-profile-email-…`), nom et métier toujours en champs cachés, titre `h1` focalisé à l'arrivée, agrandi sur ordinateur comme avant (`codeTitleClassName="min-[56em]:text-title-lg"`, seule prop ajoutée pour garder l'aspect de P2).
- Champ du code : `CodeField` partout (CA9) ; plus aucune autre classe d'espacement des chiffres dans `apps/web` (`grep "1.5vw"` vide).
- Erreurs (CA8) : `EmailCodeFieldError` / `EmailCodeBoxError` ; liste des encadrés en `Record<EmailCodeBoxError, true>` (une erreur oubliée ne compile pas) ; les types génériques exigent `Error extends EmailCodeError` (une erreur propre à un écran, rangée nulle part, est refusée : vérifié par un `@ts-expect-error` dans `email-code-form.test.tsx`). L'ancienne liste `ADD_EMAIL_BOX_ERRORS` (plus utilisée) est retirée.

### Fichiers modifiés
- `apps/web/src/auth-code/whatsapp-code-delivery-check.ts` (nouveau), `email-code-form.tsx`, `email-code-form.test.tsx` (nouveau)
- `apps/web/src/app/(app)/(produit)/connexion/actions.ts` (C6, passage sur la lecture commune)
- `apps/web/src/app/(app)/(produit)/pro/connexion/actions.ts` (**P1** : seulement `proLoginDeliveryAction` passée sur la lecture commune, 3 lignes ; voir points d'attention)
- `apps/web/src/app/(app)/(produit)/mes-rendez-vous/ajouter-numero/actions.ts`, `page.tsx`, `actions.test.ts` (nouveau)
- `apps/web/src/app/(app)/pro/(espace)/profil/actions.ts`, `page.tsx`, `profile-form.tsx`, `actions.test.ts` (nouveau) ; `email-code-step.tsx` supprimé
- `apps/web/src/app/(app)/pro/(espace)/reglages/whatsapp/actions.ts`, `page.tsx`, `whatsapp-login-panel.tsx`, `actions.test.ts` (nouveau)
- `apps/web/src/pro-profile/phone-proof-flow.ts`, `phone-proof-flow.test.ts`
- `apps/web/src/client-account/add-email-state.ts` (liste inutilisée retirée)
- `e2e/tests/suivi-envoi-et-code-email.spec.ts` (nouveau), `e2e/tests/captures-056.spec.ts` (nouveau, seulement avec `CAPTURES_DIR`)

### Comment tester
1. `pnpm format:check`, `pnpm lint`, `pnpm typecheck` : verts. Tests unitaires de `apps/web` (sans `*.int.test.ts`) : 111 fichiers, 1062 tests verts. Intégration liée (`phone-proof`, `whatsapp-code`, `attach-proven-phone`, `profile-services`) : 47 tests verts. Suite complète `pnpm check` + `pnpm test:e2e` non lancée sur le poste (base partagée 5433 saturée) : à passer par la CI.
2. Test ciblé : `E2E_PORT=3260 pnpm --filter @rdv/e2e exec playwright test suivi-envoi-et-code-email` (après `pnpm --filter @rdv/web build:e2e`) : 80 tests verts (Chromium et WebKit, téléphone et ordinateur, fr et ar). Specs voisines (`preuve-du-numero`, `connexion-whatsapp-pro`, `reglages-whatsapp`, `compte-client-email`, `ajouter-adresse`, `numero-sans-whatsapp`, `compte-client-connexion`, `votre-profil`) : 402 verts, 3 échecs WebKit sous charge (4 travailleurs), verts rejoués seuls (8/8).
3. Captures (CA11) : `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-056 --project=chromium-phone-pro-whatsapp --project=chromium-desktop-pro-whatsapp --project=chromium-phone-views-off --project=chromium-desktop-views-off` (42 images). A : « avant » = écran du code sans encadré (ce que `develop` montrait même après le statut de Meta), « après » = encadré ; P2 Argile, P9 Encre (fr) et Nuit et safran (ar). B : C6 et C7 « avant » simulé en remettant l'ancienne règle `letter-spacing: min(0.3em, 1.5vw)` ; P2 une seule série (il avait déjà `CodeField`, rien ne change).
4. Sur l'appareil de test : **non vérifié sur appareil**.

### Points d'attention pour la revue
- **P1 touché a minima** (`pro/connexion/actions.ts`, corps de `proLoginDeliveryAction` et ses imports) pour respecter CA4 ; le ticket 013 (Google, P1) est en cours en parallèle : conflit possible sur les imports de ce fichier, sans difficulté.
- Session absente dans les actions d'état de P2, P9 et C7 : `UNKNOWN` (et non une redirection), pour qu'une demande en arrière-plan ne fasse jamais changer de page.
- Espacement mesuré à 320 px, police normale, sur C6 e-mail et C7 adresse : 7,2 px (test e2e), au lieu de 4,8 px.
- Les actions serveur de Next passent l'une après l'autre : une demande d'état en cours retarde un peu l'envoi du formulaire (même mécanisme que C6 et P1 depuis 027-f). Un des 3 échecs sous charge était sur C7 « Ajouter votre numéro » (redirection après le bon code au-delà de 5 s) ; vert rejoué seul.
- La branche s'appelle `feature/056-suivi-envoi-code-email-p2` (la fiche disait `…-et-code-email-p2`).
- Aucune autre différence visible relevée sur les captures (P2 « adresse » identique à avant).

## Revue + QA (23/12/2026)

**Verdict : revue + QA verte.** Suivi de l'envoi branché sur P2, P9 et C7 par une lecture commune sûre ; code e-mail de P2 sur la vue commune, sans changement visible ; un seul espacement des chiffres. Les échecs WebKit sous charge sont une instabilité des tests, déjà présente sur `develop` et sans lien avec le suivi de l'envoi (BUG-024).

### Ce qui a été lancé (worktree QA, branche `qa/056`)
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck` : verts.
- `pnpm --filter @rdv/web test` (unitaires **et** intégration, base 5433) : 128 fichiers, **1212 tests verts**.
- E2e ciblé `suivi-envoi-et-code-email` (Chromium et WebKit, téléphone et ordinateur, fr et ar, 4 travailleurs) : 79 verts, 1 échec WebKit (voir plus bas) ; rejoué seul : vert.
- Specs voisines `suivi-envoi-et-code-email preuve-du-numero connexion-whatsapp-pro reglages-whatsapp compte-client-email ajouter-adresse numero-sans-whatsapp compte-client-connexion votre-profil mes-rendez-vous pro-connexion` (3 travailleurs, tous les projets) : **649 verts**, 15 sautés, 4 échecs WebKit (`toHaveURL` après le bon code) ; les 4 rejoués seuls, 3 fois chacun : **30/30 verts**.
- Suite complète `pnpm check` + `pnpm test:e2e` : **non lancée** (base partagée 5433 saturée, consigne du chef de projet) ; à passer par la CI.

### Échecs WebKit sous charge : instabilité des tests, pas du ticket (BUG-024)
Les traces montrent toujours le même tableau : le test tape le code quelques millisecondes après l'arrivée du second temps (2 ms après le titre dans `signInAsClient`, ~150 ms après le clic d'envoi sur C7 sans attendre le second temps), le formulaire part avec un **code vide** (champ vide et en erreur `emptyCode`), et la **première demande d'état ne part que 3 s plus tard**. Le suivi de l'envoi n'y est donc pour rien, et l'explication « actions serveur sérialisées » de la réalisation ne colle pas à la trace. Rejoué sur `develop` (worktree temporaire, `compte-client-connexion compte-client-email`, WebKit, `--repeat-each=4 --workers=6`) : 0 puis **2 échecs identiques** (C7 « Ajouter votre numéro », code vide), contre 4 sur la branche au même réglage : même défaut, déjà présent. Risque pour l'utilisateur : aucun constaté (personne ne saisit 6 chiffres en 150 ms). Retard réel dû à la sérialisation des actions : au plus la durée d'une demande d'état (5 à 15 ms mesurés), comme sur C6 et P1 depuis le 027-f. Ouvert : **BUG-024** (aide des tests à rendre robuste).

### Critères d'acceptation
- CA1 (P2) : ✅ `phone-proof-flow.test.ts` (« deliveryId gardé dès le premier code ») et e2e « P2, échec 131026 après coup … dès le premier code » (fr, ar), « autre échec (131049) », « réseau coupé : arrêt sans message », 320 px à 200 % ; capture P2 Argile fr et ar.
- CA2 (P9) : ✅ e2e P9 131026 (numéro du compte inchangé, vérifié en base) et 131049 ; captures Encre (fr), Nuit et safran (ar).
- CA3 (C7) : ✅ e2e C7 131026 (fr, ar) et 131049 ; captures fr et ar.
- CA4 : ✅ lecture de code et `actions.test.ts` des trois écrans (interrupteur éteint → introuvable sans lire la base ; identifiant mal formé ou d'un autre type → `UNKNOWN` sans lire la base ; sans session → `UNKNOWN` ; sinon l'état seul). C6 et P1 passent sur `checkWhatsAppCodeDelivery` avec un comportement identique (même ordre : interrupteur, forme de l'identifiant, lecture). Aucune fuite : l'identifiant est un UUID aléatoire, la réponse n'est qu'un des cinq états, comme sur C6 et P1 qui ne demandent aucune session ; exiger la session sur P2, P9 et C7 n'ouvre rien de plus.
- CA5 : ✅ textes et ordre inchangés (captures « avant/après » : seul l'encadré apparaît) ; sans JavaScript aucune demande (effet client) ; un seul encadré (règle du composant commun, inchangée).
- CA6 : ✅ `email-code-step.tsx` supprimé, `EmailCodeForm` → `EmailCodeFormView` ; `grep` : plus de copie.
- CA7 : ✅ e2e « P2 adresse » de bout en bout fr et ar (titre focalisé, adresse `ltr`, « Étape 1 sur 2 », code faux, nouveau code, changer d'adresse, bon code → `/pro/creneaux`, nom enregistré, axe) et sans JavaScript ; mêmes `id` qu'avant (`pro-profile-email-code-title`, `-sent-to`, `-code`) ; capture ordinateur identique à l'aspect du 040-b.
- CA8 : ✅ `Record<EmailCodeBoxError, true>` et contrainte `Error extends EmailCodeError` ; `@ts-expect-error` du test (un `@ts-expect-error` inutile casserait `tsc`).
- CA9 : ✅ `grep "1.5vw\|tracking-\["` dans `apps/web/src` : seule `CODE_INPUT_CLASS_NAME` (et des classes sans rapport : numéro de P2, page de présentation) ; e2e 320 px (7,2 px) et 200 % sur C6 e-mail, C7 adresse, P2 adresse.
- CA10 : ✅ sauf la suite complète, à passer par la CI.
- CA11 : ✅ captures relues par la QA (42 images ; encadré lisible à 320 px et 200 %, 6 chiffres entiers en arabe à 200 %, P2 ordinateur conforme) ; validées par le porteur le 2026-12-23 (« oui à tous »).

### Revue de code
Bloquant : aucun.
Important : aucun.
Mineur :
- `checkWhatsAppCodeDelivery`, `hasSession` des trois actions : `getSessionUser() !== null` accepte toute session (un client connecté peut interroger l'action de P2). Sans conséquence (C6 et P1 n'exigent aucune session, l'identifiant est un UUID aléatoire et la réponse n'est qu'un état), mais un peu plus large que « la session que demande l'écran » de CA4. À garder tel quel ou à resserrer plus tard ; pas de retour au développeur.
- Réalisation, « Points d'attention » : la cause des échecs WebKit n'est pas la sérialisation des actions (voir plus haut, BUG-024).

### Contre-épreuves (annulées, `git diff` vide ensuite)
- `phone-proof-flow.ts` : `deliveryId` du premier envoi retiré → « ticket 056, CA1 : l'identifiant de l'envoi est gardé dès le premier code… » échoue.
- `whatsapp-code-delivery-check.ts` : contrôle de session retiré → les 3 tests « sans session : UNKNOWN » (P2, P9, C7) échouent.
- `profile-form.tsx` : `checkDelivery` de P2 retiré, site reconstruit → les e2e « P2, échec 131026 après coup » et « P2, autre échec » échouent (encadré introuvable) ; site reconstruit ensuite avec le code d'origine.

### Petites corrections faites par la QA
- Aucune.

### Non vérifié
- **Non vérifié sur appareil** (téléphone Android, Chrome).
- Suite complète `pnpm check` + `pnpm test:e2e` sur le poste (CI).
- Captures WebKit ; thème sombre (hors V1).

## Recette PO (23/12/2026)

**Verdict : acceptée.** Recette **sur dossier** (fiche, réalisation, revue + QA, 42 captures relues dans le dossier de captures du ticket). **Non vérifié sur appareil** (téléphone Android, Chrome) ; la validation des captures par le porteur (CA11) reste à obtenir avant la fusion.

**Partie A, numéro sans WhatsApp signalé après coup (CA1 à CA5)** : conforme.
- P2 (Argile, fr et ar), P9 (Encre fr, Nuit et safran ar), C7 (fr et ar) : entre « avant » et « après », **seul l'encadré apparaît**, sous la phrase d'envoi et au-dessus du champ, comme sur C6 et P1. Titre, phrase d'envoi, champ, aide, « Continuer », « Recevoir un nouveau code », « Changer de numéro » : mêmes textes, même ordre. En arabe, encadré à droite, numéro de gauche à droite.
- Texte `authCode.error.noWhatsAppNoAlt` juste dans le cas après coup (relu le 23/12) : il dit quoi faire (« Vérifiez-le, ou indiquez-en un autre ») et « Changer de numéro » est juste dessous. Sur C7, la phrase d'aide déjà présente (« Le code n'arrive pas ? … ») reste sous les liens : légère redite avec l'encadré quand il s'affiche, mais elle existait avant et reste juste ; pas de retour.
- Valeur métier : le professionnel à l'inscription (P2) ou au changement de numéro (P9) et le client qui ajoute son numéro (C7) sont prévenus en quelques secondes au lieu d'attendre un code qui n'arrivera pas. Le numéro du compte ne change pas tant que le code n'est pas bon (P9, vérifié en base par la QA).
- Point mineur de la QA (une session client peut interroger l'action d'état de P2) : sans risque pour l'utilisateur (réponse limitée à un état, identifiant aléatoire) ; pas de retour, pas de ticket.

**Partie B, code e-mail de P2 et espacement (CA6 à CA9)** : conforme.
- P2 « adresse » (téléphone 320 px, 200 %, ordinateur, fr et ar) : aspect de 040-b gardé (titre, adresse rappelée, aide, « Continuer », deux liens, « Étape 1 sur 2 », aperçu à droite sur ordinateur). Aucun changement visible, comme prévu.
- C6 code e-mail et C7 code d'adresse, téléphone 320 px police normale : chiffres plus aérés, conformes à la maquette et à ma décision du 23/12 ; rien d'autre ne bouge. À 320 px avec police à 200 % (fr et ar) : les 6 chiffres tiennent entiers dans le champ. Ordinateur : « avant » et « après » identiques.

**Aucune autre différence visible** relevée hors de ce qui était prévu (encadré après coup sur P2, P9, C7 ; espacement des chiffres sur C6 e-mail et C7 adresse au téléphone).

**BUG-024** : instabilité des tests WebKit sous charge, présente aussi sur `develop`, sans effet pour un utilisateur (personne ne saisit 6 chiffres en 150 ms). Ne bloque pas ce ticket ; à traiter à part.

## PR
