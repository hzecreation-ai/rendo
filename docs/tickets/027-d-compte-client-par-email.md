# Ticket 027-d — Le client crée son compte par e-mail (C6) et ajoute son numéro depuis C7

- **Statut** : terminé — fusionné dans develop (19/12/2026, PR #101)
- **Taille** : M
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : 027-a (connexion par code WhatsApp, rattachement des fiches, crochets), 027-b (C7) ; 008 (plugin « code par e-mail », limitation de débit) ; maquettes C6 (choix WhatsApp / e-mail) et C7 (compte sans numéro) complétées par le designer et validées par le porteur ; textes fixés par le PO
- **Besoins** : décision 34.2 ; décision 35.3 ; avis du PO, règles R0, R9, R10, R11, R13, R15 ; architecture parties 5.2, 7.1 (C6, C7), 9.3 ; ADR 005 (complément 2)
- **Recette PO** : requise (textes visibles, règle « rendez-vous visibles après le numéro prouvé »)
- **Branche** : `feature/027-d-compte-client-email`

## Besoin (porteur)
« pour les clients, ils peuvent choisir d'utiliser email ou numéro de tel » (décision 34). « Un client qui a créé son compte par e-mail voit « Mes rendez-vous » vide, avec une seule action « Ajouter mon numéro WhatsApp » ; ses rendez-vous apparaissent une fois ce numéro vérifié. Aucun rendez-vous n'est jamais rattaché par un numéro non vérifié. » (décision 35.3)

## Objectif
Sur C6, le client peut recevoir son code par e-mail au lieu de WhatsApp. Un compte qui n'a pas de numéro prouvé voit C7 vide avec une seule action, « Ajouter mon numéro WhatsApp » : un code WhatsApp prouve le numéro, et ses rendez-vous apparaissent. Ce ticket écrit aussi la fonction partagée `attachProvenPhone`, reprise par 040-a et 040-c.

## Critères d'acceptation
- [ ] CA1 — **C6, un seul formulaire à la fois** : WhatsApp affiché d'abord (comme 027-a) ; lien « Recevoir plutôt un code par e-mail » qui le remplace par le champ de l'adresse et son bouton, et lien de retour. Bascule sans recharger ni perdre la saisie ; focus dans le nouveau champ, annoncée au lecteur d'écran.
- [ ] CA2 — **Code par e-mail** : même plugin et mêmes règles que le ticket 008 (6 chiffres, 5 minutes, 3 essais ; compte créé à la première connexion ; adresse en minuscules) ; après connexion, retour à C7 (pas à l'espace professionnel). Une adresse qui appartient déjà à un `User` ouvre **ce** compte (même compte, écrans séparés : décision de la fiche 027 du 2026-12-14).
- [ ] CA3 — **Aucun rattachement par l'adresse** : une connexion par e-mail ne relie aucune fiche `Client` (test d'intégration : une fiche dont le numéro n'est pas prouvé par ce compte reste invisible).
- [ ] CA4 — **C7 sans numéro prouvé** : liste vide, une seule action « Ajouter mon numéro WhatsApp » (maquette) ; « Supprimer mon compte » et la déconnexion restent en secondaire.
- [ ] CA5 — **Ajouter son numéro** : saisie avec la règle du client (ticket 015 : marocain ou étranger), puis `attachProvenPhone` : numéro **prouvé** par un autre compte → `clientAccount.error.phoneTaken`, **aucun code envoyé** ; sinon code sur WhatsApp (règles de 027-a), vérification par Better Auth (`verify` avec `updatePhoneNumber: true`, session exigée). À la réussite : `User.phoneNumber` posé et vérifié, fiches `Client` de ce numéro reliées (crochet de 027-a), C7 affiche les rendez-vous. Refus de Better Auth après le code (`PHONE_NUMBER_EXIST`) → même message, rien n'est modifié.
- [ ] CA6 — **Fonction partagée `attachProvenPhone`** (module de connexion de `apps/web`, sans rien de propre à C7) : contrôle « déjà pris » (prouvé par un autre `User` seulement : un numéro déclaré par un professionnel ne bloque pas), limitation de débit commune par numéro et par adresse IP, envoi, vérification, traduction des erreurs en codes neutres (`PHONE_TAKEN`, `CODE_INVALID`, `CODE_EXPIRED`, `TOO_MANY_ATTEMPTS`, `RATE_LIMITED`, `SEND_FAILED`), comptage `WA_AUTH`. Tests unitaires et d'intégration propres à la fonction.
- [ ] CA7 — **Erreurs** claires au vouvoiement, `fr` et `ar` : adresse invalide, code faux, expiré, trop d'essais, trop de demandes, envoi impossible, numéro pris.
- [ ] CA8 — Derrière l'interrupteur `CLIENT_ACCOUNT_VISIBLE` ; tests (connexion par e-mail, cloisonnement, ajout du numéro, refus sans code, Playwright Chromium et WebKit `fr` et `ar`, axe) ; faux `WhatsAppClient` et faux `EmailSender` ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit (C6 et C7 sont communs à plusieurs professionnels)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : demande de code envoyée deux fois → un seul code
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes : adresse très longue, adresse avec majuscules, numéro étranger
- [x] Conditions d'usage réelles du `CLAUDE.md` : client sur téléphone, passe de sa messagerie ou de WhatsApp au navigateur pour recopier le code
- [x] Français et arabe (droite à gauche ; adresse, numéro et code de gauche à droite)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)

## Textes exacts
Fixés par le PO avant le développement (fr, ar, vouvoiement) ; arabe relu par un locuteur natif.

Fixés par le PO le 2026-12-19 (avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`). Règles d'écriture : celles de la fiche 027-a. **Arabe à faire relire par une personne de langue maternelle avant la fusion.**

Repris du jeu commun `authCode.*` (fiche 027-a), sans copie : `useEmail`, `useWhatsApp`, `switchedToEmail`, `switchedToWhatsApp`, `emailLabel`, `sendEmail`, `sentToEmail`, `hintEmail`, `changeEmail`, `phoneLabel`, `sendWhatsApp`, `confirmPhoneTitle`, `sentToPhone`, `hintWhatsApp`, `checking`, `notReceivedCheckPhone`, et les erreurs `emptyEmail`, `invalidEmail`, `noWhatsAppNoAlt`, `codesPaused`, `phoneTaken` et celles du code. Numéro invalide : `booking.error.invalidPhone`.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `clientLogin.emailHint` *(C6, sous le champ de l'adresse)* | Vos rendez-vous s'afficheront quand vous aurez ajouté votre numéro WhatsApp. | ستظهر مواعيدكم بعد أن تضيفوا رقمكم على واتساب. | ☑ |
| `clientAppointments.noPhone.title` | Ajoutez votre numéro WhatsApp | أضيفوا رقمكم على واتساب | ☑ |
| `clientAppointments.noPhone.text` | Vos rendez-vous sont liés au numéro donné en réservant. Ajoutez-le pour les voir ici. | مواعيدكم مرتبطة بالرقم الذي قدمتموه عند الحجز. أضيفوه لتظهر هنا. | ☑ |
| `clientAppointments.addPhone` *(seul bouton plein)* | Ajouter mon numéro WhatsApp | إضافة رقمي على واتساب | ☑ |
| `clientAccount.addPhone.pageTitle` *(onglet)* | Ajouter votre numéro · Rendo | إضافة رقمكم · روندو | ☑ |
| `clientAccount.addPhone.title` | Ajouter votre numéro WhatsApp | إضافة رقمكم على واتساب | ☑ |
| `clientAccount.addPhone.intro` | Indiquez le numéro donné en réservant. Nous y enverrons un code sur WhatsApp. | أدخلوا الرقم الذي قدمتموه عند الحجز. سنرسل إليه رمزًا على واتساب. | ☑ |
| `clientAccount.addPhone.hint` | Numéro étranger : remplacez +212 par l'indicatif de votre pays. | رقم أجنبي: عوّضوا ‎+212 برمز بلدكم. | ☑ |
| `clientAccount.phoneAdded` | Votre numéro est vérifié. Voici vos rendez-vous. | تم التحقق من رقمكم. هذه مواعيدكم. | ☑ |
| `clientAccount.phoneAddedEmpty` | Votre numéro est vérifié. Aucun rendez-vous n'est encore lié à ce numéro. | تم التحقق من رقمكم. لا يوجد بعدُ أي موعد مرتبط بهذا الرقم. | ☑ |
| `clientAccount.backLabel` *(flèche des sous-écrans, lu)* | Retour à mes rendez-vous | العودة إلى مواعيدي | ☑ |

Les clés `clientLogin.useEmail`, `.emailLabel`, `.sendEmailCode`, `.code.sentToEmail`, `clientAccount.phoneLabel`, `.code.sentToPhone` et `clientAccount.error.phoneTaken` prévues au découpage sont remplacées par leurs équivalents `authCode.*`. `clientAppointments.noPhone` devient `noPhone.title` + `noPhone.text` (une clé ne peut pas être à la fois un texte et un groupe).

## Hors périmètre
- Ajouter son adresse quand on est entré par WhatsApp : 027-e.
- Changer de numéro ou d'adresse (hors V1 pour le client, ADR 005).
- Rattacher des fiches par l'adresse e-mail ou par un numéro non prouvé (jamais).
- Fusion de deux comptes.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, architecte : sous-ticket créé après la décision 34 (proposition « 027-d » du PO). Il porte la connexion du client par e-mail **et** l'ajout du numéro depuis C7, parce qu'un compte par e-mail sans ce second geste ne verrait jamais ses rendez-vous. L'ajout de l'adresse (cas inverse, facultatif) est à part : 027-e. L'état « compte sans numéro » de C7, d'abord rangé par le PO dans 027-b, est fait ici (un tel compte n'existe pas avant ce ticket).
- 2026-12-19, PO (maquettes C6 et C7 ; avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`) : textes exacts fixés ci-dessus, avec le jeu commun `authCode.*` de la fiche 027-a. Sur le sous-écran « Ajouter votre numéro », pas d'autre moyen à proposer : erreurs `noWhatsAppNoAlt` et `codesPaused` (sans délai promis, S-072).

- 2026-12-19, architecte (maquettes de l'étape 9 ; avis `docs/revues/2026-12-19-maquettes-etape-9-architecte.md`) : `/connexion?moyen=email` ouvre C6 avec le formulaire e-mail (seule valeur lue ; sert sans JavaScript et au lien « Le code n'arrive pas ? ») ; sous-écran d'ajout du numéro à `/mes-rendez-vous/ajouter-numero` (groupe `(produit)`), avec l'écran du code commun de 027-a ; limites de débit et plafond général : ceux de 027-a, sans rien ajouter.

- 2026-12-19, PO (report de la décision de l'architecte du 2026-12-19, fiche 027-a, partie « Décisions », point 3 « sur la revue + QA », et de la recette PO du 027-a) : **le 027-d branche le lien vers l'e-mail dans les deux encadrés de C6** livrés au 027-a sans lien : « pas de WhatsApp » (`authCode.error.noWhatsApp`) et « envoi suspendu » (`authCode.error.codesPausedUseEmail`). Il ajoute aussi, au second temps de C6, le lien `authCode.notReceivedUseEmail` (« Le code n'arrive pas ? Recevez-le par e-mail »). Les trois mènent au formulaire e-mail de C6 (`/connexion?moyen=email`, ou bascule sur place avec focus dans le champ de l'adresse, comme le CA1). Les textes ne changent pas. Selon l'architecte : « Ne pas créer de variante provisoire sans e-mail : ce serait du code à retirer » ; la recette du 027-z vérifie que ces trois liens mènent bien à l'e-mail. À ajouter aux tests Playwright de ce ticket (fr et ar) : depuis chaque encadré, le lien ouvre le formulaire e-mail.

## Réalisation (développeur, 19/12/2026)

Branche `feature/027-d-compte-client-email`, partie de `feature/027-b` (PR #97).

### Ce qui est fait
- **C6 par e-mail (CA1, CA2)** : les deux formulaires (WhatsApp, e-mail) sont dans la page, un seul visible (`hidden` sur l'autre, saisie gardée). Sans JavaScript, la bascule est un lien vers `/connexion?moyen=email` ; une fois la page prise en main, c'est un `button`. Il n'y a pas de rechargement, le focus va dans le champ montré, un `aria-live` annonce le changement (`authCode.switchedToEmail` / `switchedToWhatsApp`) et l'adresse de la page est mise à jour (`replaceState`). Le code par e-mail suit le parcours de P1 (`runLoginStep`, mêmes limites). Seule l'arrivée change : C7, ou `?retour=`. Une adresse déjà utilisée ouvre le compte existant.
- **Liens vers l'e-mail (décision PO du 2026-12-19)** : le lien `authCode.useEmail` est sous le bouton du premier temps, donc sous les encadrés « pas de WhatsApp » et « envoi suspendu ». `authCode.notReceivedUseEmail` est ajouté au second temps. Les trois cas sont testés en Playwright, en fr et en ar.
- **CA3** : aucune fiche n'est reliée par l'adresse e-mail (test d'intégration).
- **C7 sans numéro prouvé (CA4)** : carte `clientAppointments.noPhone.title` / `.text` et un seul bouton plein, `clientAppointments.addPhone`. Ni liste, ni état vide, ni « Heures du Maroc ». « Votre compte » et la déconnexion restent. La place réservée au 027-c (commentaire `Ticket 027-c`) n'est pas touchée.
- **Sous-écran `/mes-rendez-vous/ajouter-numero` (CA5)**
  - Barre : flèche de retour (`clientAccount.backLabel`) et `h1` `clientAccount.addPhone.title`, puis l'écran du code commun (`WhatsAppCodeForm`).
  - Second temps : `h2` `authCode.confirmPhoneTitle`, textes `authCode.checking` et `notReceivedCheckPhone`. Erreurs `noWhatsAppNoAlt` et `codesPaused`. Aucun autre moyen n'est proposé.
  - Un compte qui a déjà un numéro prouvé est renvoyé sur C7.
  - Réussite : redirection vers `/mes-rendez-vous?fait=numero` (aligné sur le `?fait=adresse` du 027-e). Le message `clientAccount.phoneAdded` ou `.phoneAddedEmpty` s'affiche en `role="status"` et reçoit le focus.
- **`attachProvenPhone` (CA6)**, dans `apps/web/src/auth-code/attach-proven-phone.ts`
  - Envoi : limites communes à C6 (`checkSendLimits`), puis contrôle « déjà pris » (numéro **prouvé** par un autre `User` seulement), puis envoi et comptage `WA_AUTH`.
  - Vérification : limite par IP, puis `verifyPhoneNumber` avec `updatePhoneNumber: true` (session exigée). Le cas `PHONE_NUMBER_EXIST` (deux comptes en même temps) donne `PHONE_TAKEN`, sans rien modifier.
  - Codes neutres : `PHONE_TAKEN`, `CODE_INVALID`, `CODE_EXPIRED`, `TOO_MANY_ATTEMPTS`, `RATE_LIMITED`, `SEND_FAILED`, plus `CODES_PAUSED` et `NOT_ON_WHATSAPP`, ajoutés pour les textes du PO.
  - Services réels : `attach-proven-phone-services.ts`. `attachProvenPhoneDriver` branche la fonction sur l'écran du code commun, pour que 040-a et 040-c la réutilisent telle quelle.

### Fichiers modifiés
- Nouveaux :
  - `apps/web/src/auth-code/` : `attach-proven-phone.ts`, `attach-proven-phone-services.ts`, `attach-proven-phone.test.ts`, `attach-proven-phone.int.test.ts`, `email-code-form.tsx`
  - `apps/web/src/app/(app)/(produit)/connexion/client-login-methods.tsx`
  - `apps/web/src/app/(app)/(produit)/mes-rendez-vous/ajouter-numero/page.tsx` et `actions.ts`
  - `packages/i18n/src/messages/{fr,ar}/clientAccount.json`
  - `e2e/tests/compte-client-email.spec.ts`, `e2e/tests/captures-027d.spec.ts`
- Modifiés :
  - `auth-code/whatsapp-code-flow.ts` : `runCodeStep` et `WhatsAppCodeDriver` ; `runWhatsAppCodeStep` est inchangé pour C6.
  - `whatsapp-code-state.ts` : erreur `phoneTaken`.
  - `whatsapp-code-form.tsx` : `phoneStepFooter`, `codeStepFooter`, `codeTitleLevel`, `isHidden`.
  - `auth/login-flow.ts` : `sanitizeLoginState`.
  - `auth/client-return-path.ts` : `?moyen=email`.
  - `client-account/client-account-paths.ts`.
  - Pages et actions de `connexion/` et de `mes-rendez-vous/`.
  - `packages/db/src/index.ts` et `index.test.ts` : export de `findProvenPhoneOwnerId`.
  - Textes : `clientLogin.emailHint`, `clientAppointments.noPhone.*` et `addPhone`.
  - `packages/integrations/src/whatsapp/fake-whatsapp-client.ts` (voir les points d'attention).

### Comment tester
1. `pnpm check` : vert (web 993 tests, db 309, domain 563, integrations 166, i18n 215, jobs 48, racine 94 ; build compris).
2. E2E liés : `E2E_PORT=3811 pnpm --filter @rdv/e2e test:e2e compte-client mes-rendez-vous` donne 157 réussis et 3 sautés, sur Chromium et WebKit, téléphone et ordinateur. Les 3 tests sautés l'étaient déjà avant ce ticket. Le reste de `pnpm test:e2e` n'a pas été relancé.
3. Tests ciblés : `pnpm --filter @rdv/web test attach-proven-phone` (21 tests unitaires et 9 d'intégration).
4. Captures, non versionnées, dans `docs/captures/027-d/` du worktree : fr et ar, téléphone et ordinateur, 320 px à 200 %. Elles montrent C6 e-mail, l'encadré « pas de WhatsApp », le code e-mail, C7 sans numéro, le sous-écran (saisie, numéro pris, code) et le retour avec le message vert. Pour les refaire : `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-027d --project=chromium-phone-views-off --project=chromium-desktop-views-off`.
5. Sur l'appareil de test : **non vérifié**.

### Points d'attention pour la revue
- **Hors du périmètre strict** : le faux `FakeWhatsAppClient` lit un fichier `<chiffres>.fail` dans son dossier de dépôt pour simuler « pas de WhatsApp » ou « envoi suspendu » sur un numéro. Il ne sert qu'aux tests de bout en bout ; sans lui, les tests des encadrés demandés par le PO étaient impossibles.
- **Écarts avec la maquette**
  - Le second temps du sous-écran a le sous-titre `authCode.confirmPhoneTitle` (`h2`), prévu par les clés de la fiche, alors que la planche 2b ne le montre pas.
  - Pas de lien de langue dans la barre du sous-écran, comme sur la planche.
  - Les liens vers l'e-mail sont **sous** les encadrés, pas **dedans**.
- **Hors ligne** : le formulaire caché ne montre plus son propre encadré « hors ligne » (`isHidden`), sinon il y en avait deux dans la page.
- P1 garde sa copie locale de `sanitizeState`, non touchée ; `sanitizeLoginState` est la version partagée.
- **Fusion avec 027-c et 027-e** : conflits simples à régler à la main dans `clientAccount.json` (fr, ar), `messages/index.ts`, `packages/db/src/index.test.ts` et `mes-rendez-vous/page.tsx`. Ce ticket n'importe pas `verification-identifier`, que le 027-c déplace.
- **Compte client par e-mail qui ouvre `/pro/connexion`** : son adresse étant prouvée, `isClientOnlyAccount` vaut faux, et il est envoyé sur P2 comme un professionnel qui commence. C'est la règle du 027-a, inchangée ; à confirmer avec l'architecte.
- **Non vérifié** : appareil de test (Android, navigateur intégré de WhatsApp), TalkBack et VoiceOver. L'arabe reste à faire relire.

### Corrections après la revue + QA (19/12/2026, branche `qa/027-d`)
- **B1** : `ajouter-numero/actions.ts` refait le contrôle de la page avant tout envoi. Si le compte a déjà un numéro prouvé (`forClientAccount(…).getAccountSummary().provenPhoneE164`), il est redirigé vers C7, sans code ni compteur consommé. Le test e2e « revue + QA 027-d : … onglet resté ouvert … » est réactivé et passe.
- **m1** : `checkSendLimits` est coupée en deux, `checkRequestLimits` (IP, numéro) puis `consumeDailyCaps` (part « étranger », plafond général). L'ordre et le comportement de C6 ne changent pas. `attachProvenPhone` suit maintenant l'ordre limites IP et numéro → « déjà pris » → plafonds → envoi. Un numéro pris ne consomme donc rien des plafonds. Test unitaire ajouté, pour un numéro marocain et un numéro étranger ; le test d'ordre est mis à jour.
- **m3** : la capture « pas de WhatsApp » attend l'encadré (texte du PO) et l'absence de bouton occupé. Les captures ont été refaites dans `docs/captures/027-d/` du worktree `qa/027-d`.
- **m5** : nouvelle fonction `createClientEmailLoginServices(deps, returnPath)` dans `auth/login-services.ts`. L'action `clientEmailLoginAction` et le test d'intégration l'utilisent tous les deux. Cas ajouté : un `?retour=` client sûr est suivi ; un retour vers `/pro/…`, vers un autre site ou une valeur qui n'est pas du texte mène à C7.
- Le commentaire de `isClientOnlyAccount` (`auth/paths.ts`) couvre maintenant le compte client ouvert par e-mail.
- `pnpm check` : vert (web 1004, db 310, domain 563, integrations 166, i18n 215, jobs 48, racine 94 ; build compris). E2E `compte-client mes-rendez-vous pro-connexion` (`E2E_PORT=3811`) : 285 réussis, 3 sautés (déjà sautés avant le ticket).

## Revue + QA (19/12/2026)

**Verdict : rouge** (un bloquant). La sécurité de `attachProvenPhone` et de C6 par e-mail est juste et bien testée ; mais l'action du sous-écran permet à un compte qui a déjà un numéro prouvé d'en changer.

### Suite complète
- `pnpm check` (worktree `qa/027-d`, `develop` fusionnée) : vert. Racine 94, i18n 215, domain 563, integrations 166, db 310, web 1002, jobs 48 (2 398 tests, 0 échec) ; build compris.
- `E2E_PORT=3851 pnpm --filter @rdv/e2e test:e2e compte-client mes-rendez-vous pro-connexion` : 281 réussis, 3 sautés (déjà sautés avant le ticket), Chromium et WebKit, téléphone et ordinateur.

### Critères d'acceptation
- CA1 : ✅ e2e (un seul formulaire, sans rechargement, focus, `aria-live`, saisie gardée dans les deux sens, `?moyen=email` ; sans JavaScript : lien, retour gardé).
- CA2 : ✅ intégration + e2e (minuscules, compte créé, adresse d'un pro → même compte, arrivée sur C7). Le texte de l'e-mail du code est neutre (« votre espace Rendo »).
- CA3 : ✅ intégration + e2e. `Client` n'a pas de colonne d'adresse : aucun rattachement possible par l'e-mail ; `forClientAccount` filtre sur le numéro prouvé.
- CA4 : ✅ e2e + captures. « Supprimer mon compte » arrive avec le 027-c (place réservée).
- CA5 : ⚠️ parcours juste (e2e, intégration), **sauf le bloquant B1**.
- CA6 : ✅ (voir « Sécurité »). `CODES_PAUSED` et `NOT_ON_WHATSAPP` sont justifiés : sans eux, les textes `codesPaused` et `noWhatsAppNoAlt` fixés par le PO pour ce sous-écran ne pourraient pas s'afficher (tout tomberait en `SEND_FAILED`) ; à reprendre tels quels par 040-a et 040-c.
- CA7 : ✅ textes fr et ar comparés clé par clé à la fiche (11 clés nouvelles, 0 écart) ; erreurs du jeu `authCode.*`.
- CA8 : ✅ interrupteur éteint → 404 (`/mes-rendez-vous/ajouter-numero`, `?moyen=email`) ; axe fr et ar. Captures : à valider par le porteur (voir m3).

### Conditions de vérification
Identité du produit ✅ ; police à 200 % et 320 px ✅ (e2e et captures) ; fr et ar, adresse, numéro et code de gauche à droite ✅ ; double envoi → un seul code ✅ ; états vide, erreur, chargement ✅ ; adresse avec majuscules, numéro étranger ✅ ; téléphone et ordinateur ✅ ; thème clair/sombre : sans objet (identité du produit).

### Sécurité (points demandés)
- « Déjà pris » ne compte que `phoneNumberVerified = true` d'un autre `User` ; le numéro déclaré d'un pro est dans `Professional.declaredPhoneE164`, il ne bloque pas. Better Auth (`updatePhoneNumber`) refuse tout `User.phoneNumber` existant, vérifié ou non : c'est équivalent aujourd'hui, car seul Better Auth écrit `User.phoneNumber`, et toujours vérifié. **Pour 040-a et 040-c** : ne jamais y poser un numéro non prouvé.
- Numéro pris → aucun code, aucun `WA_AUTH` (tests). Refus `PHONE_NUMBER_EXIST` après le code → rien n'est modifié (test d'intégration).
- Compteurs communs avec C6 (`checkSendLimits`, mêmes règles, empreinte HMAC), ordre et valeurs de l'architecte (IP 10/15 min et 15/24 h, numéro 3/15 min et 10/24 h, part étranger, plafond général) ; le contrôle « pris » passe après.
- Session exigée : `requireClientAccountUser` dans la page et l'action, et Better Auth refuse sans session (test d'intégration).
- Identifiant de `Verification` sous empreinte (`phone-number-otp-`, 027-a) ; aucun numéro en clair dans les journaux (le faux masque, les erreurs ne sont pas journalisées).
- Faux WhatsApp et `.fail` : lus seulement si `FAKE_WHATSAPP_OUTBOX_DIR` est posée ; absente de `render.yaml` et des workflows, posée par `playwright.config.ts` seulement. L'atteindre en production supposerait de poser cette variable **et** d'écrire sur le disque du serveur. Pas de garde dans le code (même modèle que la boîte de dépôt du 027-a).

### Point à juger : client entré par e-mail qui ouvre `/pro/connexion`
Pas une faille selon la QA : la décision 33 et l'ADR 005 posent « une adresse = un compte » ; la même personne qui tape son adresse sur P1 ouvre ce même compte et arrive aussi sur P2. Passer par `/pro/connexion` ne donne rien de plus, et P2 ne fait que créer un profil pro sur son propre compte. Reste une question d'usage pour l'**architecte** (et le PO) : un client entré par e-mail qui appuie sur « Espace professionnel » arrive sur P2 sans écran intermédiaire. Le commentaire de `isClientOnlyAccount` (`auth/paths.ts`) ne parle que du compte ouvert par WhatsApp ; à compléter.

### Revue de code
Bloquant :
- **B1** — `mes-rendez-vous/ajouter-numero/actions.ts` : l'action ne refait pas le contrôle de la page (« compte qui a déjà un numéro prouvé → C7 »). Un onglet resté ouvert sur le sous-écran (ou un appel direct de l'action) envoie un code à un autre numéro puis **remplace le numéro prouvé** du compte ; les fiches de l'ancien numéro sont détachées. C'est le « changer de numéro », hors V1 pour le client (ADR 005). Reproduit par la QA en e2e (numéro bien changé). Correction proposée : dans l'action, lire `forClientAccount(getDb(), user.id).getAccountSummary()` et rediriger vers C7 si `provenPhoneE164` est posé. Le test `test.fixme("revue + QA 027-d : … onglet resté ouvert …")` de `compte-client-email.spec.ts` est prêt : le passer en `test`.

Important :
- (aucun)

Mineur :
- m1 — `checkSendLimits` consomme une unité du plafond général (et de la part étranger) même quand le numéro est ensuite refusé comme « pris » : aucun code ne part, mais le plafond baisse. Borné par les limites par IP ; à confirmer par l'architecte (ordre voulu contre l'énumération).
- m2 — `email-code-form.tsx` (336 lignes) reprend en grande partie `pro/connexion/login-form.tsx` : à fusionner plus tard (fiche 040).
- m3 — Capture `fr-telephone-02-c6-pas-de-whatsapp.png` prise pendant « Envoi du code… » : l'encadré n'y est pas (il est bien sur les autres formats). À refaire avant de montrer les captures au porteur.
- m4 — À 320 px et 200 % en arabe, « … إلى الرقم +212 6 15 70 37 07. » coupe le numéro et place le point à gauche de « 07 » (écran du code commun du 027-a, pas propre à ce ticket).
- m5 — Le test d'intégration « arrivée sur C7 » pose lui-même `homePathFor` : il ne prouve pas ce que fait l'action ; l'e2e CA2 le couvre.

### Petites corrections faites par la QA (commit séparé)
- `fake-whatsapp-client.ts` : `kind in SIMULATED_ERRORS` acceptait un nom hérité (`constructor`, `toString`) → `Object.hasOwn` ; cas ajouté au test.

### Tests ajoutés par la QA
- e2e `test.fixme` « revue + QA 027-d : compte qui a déjà un numéro prouvé, onglet resté ouvert → aucun code envoyé » (B1 ; échoue aujourd'hui).
- unitaire : genre `constructor` dans un `.fail` ignoré.

### Contre-épreuves
- Contrôle « déjà pris » retiré de `attachProvenPhone` → 3 échecs (2 unitaires, 1 intégration) ; annulé.
- Contrôle « pris » placé avant les limites → 4 échecs unitaires (ordre, « rien à deviner ») ; annulé.
- `PHONE_NUMBER_EXIST` retiré de la correspondance → 1 échec d'intégration ; annulé.
- `Object.hasOwn` remis en `in` → 1 échec ; annulé. `git diff` vide après chaque essai.

### Non vérifié
- Appareil de test (Android, navigateur intégré de WhatsApp), TalkBack, VoiceOver : **non vérifié sur appareil**.
- Relecture de l'arabe par une personne de langue maternelle.
- Reste de `pnpm test:e2e` (hors `compte-client`, `mes-rendez-vous`, `pro-connexion`).

### Contre-vérification (19/12/2026, commit `681e75c`) : **verte**
- B1 corrigé : l'action relit le compte et renvoie vers C7, sans aucun envoi, si un numéro est déjà prouvé ; test « onglet resté ouvert » actif. Contre-épreuve : redirection retirée de l'action → ce test e2e échoue ; annulée.
- m1 corrigé : `checkSendLimits` = `checkRequestLimits` puis `consumeDailyCaps`, C6 inchangé (IP 15 min, IP 24 h, numéro 15 min, numéro 24 h, part étranger, plafond général) ; l'ajout du numéro place « pris » entre les deux, un numéro pris ne consomme plus aucun plafond. Contre-épreuves : plafonds remis avant « pris » → 2 échecs ; plafonds avant les limites dans `checkSendLimits` → 5 échecs ou plus (C6) ; annulées.
- m3 corrigé : captures refaites (48), encadré « pas de WhatsApp » bien visible, plus d'« Envoi du code… ». m5 corrigé : `createClientEmailLoginServices`, utilisé par l'action et par le test d'intégration (retour client sûr suivi ; `/pro/…`, autre site → C7). Commentaire de `isClientOnlyAccount` complété.
- `pnpm check` : vert (web 1004, db 310, domain 563, integrations 166, i18n 215, jobs 48, racine 94). Un premier passage avait 3 fichiers d'intégration en dépassement de délai à la création de la base (`free-slots-loader`, `account-services`, `livekit-webhook-handler`, non touchés par le ticket) ; rejoués seuls deux fois puis suite complète : verts. Charge de la base partagée.
- e2e `compte-client mes-rendez-vous pro-connexion` (`E2E_PORT=3851`) : 285 réussis, 3 sautés (déjà sautés avant).
- QA : commentaire du test « onglet resté ouvert » remis au présent (il décrivait encore le défaut).
- Restent ouverts, non bloquants : m2 (fusion des formulaires e-mail, fiche 040), m4 (numéro coupé en arabe à 320 px, écran du 027-a), question d'usage `/pro/connexion` pour l'architecte et le PO, et les « Non vérifié » ci-dessus.

### Contre-vérification après la fusion de `develop` avec le 027-f (19/12/2026, commit `06a811e`) : **verte**
- **Ordre des contrôles** : C6 et `attachProvenPhone` suivent le même ordre. D'abord les limites IP et numéro, puis « déjà pris » (ajout du numéro seulement), puis la règle 131026 (nouveau code seulement, moins de 24 h, sans envoi ni plafond), puis `consumeDailyCaps`. Deux contre-épreuves, annulées ensuite :
  - 131026 placé après les plafonds → 2 échecs ;
  - 131026 placé avant les limites (C6) et avant « pris » (ajout du numéro) → 3 échecs.
- **`checkDelivery`** : branché sur le formulaire WhatsApp de C6 (`clientLoginDeliveryAction`, qui rend un état seulement et relit l'interrupteur). Le lien « Le code n'arrive pas ? Recevez-le par e-mail » reste sous l'encadré 4g affiché après coup et ouvre le formulaire e-mail (e2e `numero-sans-whatsapp`, fr et ar). Le sous-écran d'ajout du numéro ne demande pas l'état de l'envoi.
- **`docs/tests.md`** : rien de perdu. Les sections 027-b, 027-d et 027-f sont numérotées 7.48 à 7.50 ; les contenus du 027-d (T027d-01 à 09, plus T027d-10 pour l'encadré 4g) et du 027-f sont complets.
- **`pnpm check`** : format, lint, types et build verts. Tests : racine 94, i18n 215, domain 578, integrations 166, db 319, web 1 030, jobs 48. Au premier passage, 4 fichiers d'intégration hors ticket ont dépassé le délai à la création de la base partagée ; rejoués seuls, ils passent.
- **e2e** `compte-client numero-sans-whatsapp mes-rendez-vous pro-connexion` (`E2E_PORT=3851`) : 313 réussis, 3 sautés (déjà sautés avant).

## Recette PO (19/12/2026)

**Verdict : accepté avec réserves.** Recette faite **sur dossier** (fiche, textes de `packages/i18n/src/messages/{fr,ar}/`, captures `docs/captures/027-d/` du worktree `qa/027-d`, validées par le porteur le 19/12). **Non vérifié sur l'appareil de test.**

1. **Textes** : conformes. Les 11 clés de la partie « Textes exacts » ont été comparées une à une aux fichiers `clientLogin.json`, `clientAppointments.json` et `clientAccount.json` (fr et ar) : aucun écart. Seules différences, voulues : l'espace insécable avant « : » en français (`addPhone.hint`) et la marque de gauche à droite devant `+212` en arabe, qui suivent les règles d'écriture de la fiche 027-a. À l'écran (captures fr et ar, téléphone, ordinateur, 320 px à 200 %), les textes sont ceux de la fiche ; le vouvoiement est respecté. L'arabe reste à faire relire par une personne de langue maternelle, en une fois avant le 027-z (décision 55) : **ne bloque pas la fusion**.
2. **Règle « aucun rendez-vous rattaché par un numéro non prouvé »** : respectée [P] (décision 35.3 du porteur).
   - Connexion par e-mail : aucune fiche `Client` reliée (CA3, test d'intégration et e2e ; `Client` n'a d'ailleurs pas de colonne d'adresse). C7 sans numéro prouvé montre la carte `noPhone` et un seul bouton plein, sans liste ni « Heures du Maroc » (capture 04).
   - Les rendez-vous n'apparaissent qu'après le code WhatsApp (capture 08 : message `phoneAdded`, puis la liste et le numéro dans « Votre compte »).
   - Numéro prouvé par un autre compte : `phoneTaken`, aucun code envoyé (capture 06). Le B1 est corrigé : un compte qui a déjà un numéro prouvé ne peut pas en changer depuis un onglet resté ouvert (ADR 005, « changer de numéro » hors V1).
   - Le texte `clientLogin.emailHint`, affiché dès C6 sous le champ de l'adresse, prévient le client avant qu'il entre. C'est le point clé pour éviter un « où sont mes rendez-vous ? ».
3. **Écarts avec la maquette** : acceptés tous les deux.
   - Liens vers l'e-mail **sous** les encadrés et non dedans : acceptable. L'encadré dit déjà « …ou recevez plutôt un code par e-mail », et le lien suit le bouton, à la place habituelle de la bascule (CA1). Le client trouve donc l'e-mail au même endroit dans tous les cas. Un lien dans un encadré d'alerte serait d'ailleurs moins sûr pour le lecteur d'écran. Sur téléphone, le lien est visible sans défiler (capture fr 02) ; à 320 px et 200 %, il faut défiler, comme pour tout l'écran.
   - `h2` `authCode.confirmPhoneTitle` (« Confirmez votre numéro ») au second temps du sous-écran : acceptable, et même utile. Il marque le passage au second temps, sous un `h1` qui reste « Ajouter votre numéro WhatsApp », et il est déjà prévu dans les clés de la fiche. La planche 2b est à mettre à jour par le designer au prochain passage, sans urgence.
   - L'absence du lien de langue dans la barre du sous-écran est conforme à la planche.
4. **Client entré par e-mail qui ouvre `/pro/connexion` et arrive sur P2** : tranché par le PO, **pas d'écran intermédiaire** ; pas de nouveau ticket.
   - Raison : une adresse = un compte (décision 33), et le professionnel a obligatoirement une adresse e-mail. Un client qui veut devenir professionnel doit donc pouvoir le faire avec **sa** même adresse : c'est le « même compte, écrans séparés » de la fiche 027. Bloquer ce cas l'obligerait à prendre une autre adresse.
   - P2 ne crée rien tant qu'il n'a pas rempli et validé le formulaire (nom, métier, mobile). Un clic par curiosité sur « Espace professionnel » n'a donc pas de conséquence ; un écran de plus irait contre « un écran, une seule action principale » et contre la simplicité.
   - Différence assumée avec le compte ouvert par WhatsApp seul, renvoyé hors de l'espace pro (027-a, CA4) : ce compte n'a pas d'adresse et ne peut pas devenir professionnel tel quel.
   - À observer pendant le pilote et dans la recette du 027-z. On rouvre si des clients se plaignent d'être « tombés » dans l'espace pro. Pas besoin de l'architecte : la QA a confirmé qu'il n'y a pas de faille.
5. **m4, numéro coupé en arabe à 320 px et 200 %** : même défaut que le **BUG-021** (composant commun de l'écran du code du 027-a, colonne trop étroite à cette taille). Le BUG-021 cite déjà ce cas, la phrase « …إلى الرقم +212 6 19 51 38 / .36 », qu'il ne range pas parmi les défauts : le numéro se coupe entre deux groupes, et le point en fin de ligne à gauche est le bon ordre en écriture de droite à gauche. **Rattaché au BUG-021** : à vérifier avec sa correction, sur l'encadré et sur la phrase du numéro, au sous-écran « Ajouter votre numéro » comme sur C6. La ligne de rattachement est à ajouter dans la fiche du BUG-021 quand elle arrivera dans `develop` (elle n'est aujourd'hui que dans le worktree du 027-f). Ne bloque pas.

**Réserves** (aucune ne bloque la fusion ; pas de nouveau ticket, chacune a déjà sa place) :
- arabe à faire relire avant le 027-z (décision 55) ;
- m4 suivi par le BUG-021 ;
- planche 2b à mettre à jour (titre `confirmPhoneTitle`) par le designer ;
- essai sur le téléphone Android du porteur, en passant par le navigateur intégré de WhatsApp (recopier le code reçu par e-mail puis par WhatsApp) : **non vérifié sur l'appareil de test**, à faire à l'installation qui suit la fusion ou à la recette du 027-z.

## PR
