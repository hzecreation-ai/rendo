# Ticket 027-e — Le client ajoute son adresse e-mail depuis C7

- **Statut** : terminé — fusionné dans develop (19/12/2026, PR #99)
- **Taille** : S
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : 027-d (C6 par e-mail, C7 complété) ; 008 (plugin « code par e-mail ») ; maquette C7 (ajout de l'adresse, action secondaire) validée par le porteur ; textes fixés par le PO
- **Besoins** : décision 34.2 et 34.3 ; avis du PO, règles R10, R13, R15 ; architecture parties 5.2, 7.1 (C7) ; ADR 005 (complément 2)
- **Recette PO** : requise (textes visibles)
- **Branche** : `feature/027-e-client-ajoute-email`

## Besoin (porteur)
« ils peuvent choisir d'utiliser email ou numéro de tel, mais une fois ces 2 info renseignées dans le compte […] le user peut se connecter […] via son mail ou tel, aucune différence » (décision 34).

## Objectif
Un client entré par WhatsApp ajoute, s'il le veut, son adresse e-mail depuis C7, prouvée par un code e-mail ; ensuite il entre par l'un ou l'autre. Ce ticket écrit la fonction partagée `attachProvenEmail`, reprise par 040-b.

## Critères d'acceptation
- [ ] CA1 — **C7** : action **secondaire** « Ajouter mon adresse e-mail », seulement si le compte n'a pas d'adresse prouvée (adresse provisoire en `.invalid`) ; l'action principale reste « Ouvrir un rendez-vous ».
- [ ] CA2 — **Fonction partagée `attachProvenEmail`** (module de connexion de `apps/web`) : plugin « code par e-mail » avec `changeEmail.enabled: true` et `verifyCurrentEmail: false` ; avant `requestEmailChange`, contrôle « déjà prise » (Better Auth répondrait « succès » **sans envoyer de code**) → `EMAIL_TAKEN`, aucun code envoyé ; puis `changeEmail` (session exigée) ; refus de Better Auth après le code (« Email already in use ») → `EMAIL_TAKEN`, rien n'est modifié ; limitation de débit (compteurs du ticket 008 par adresse et par adresse IP) ; erreurs traduites en codes neutres comme `attachProvenPhone`.
- [ ] CA3 — **Effets** : `User.email` = adresse en minuscules, `emailVerified` = vrai ; l'adresse provisoire disparaît ; ensuite, un code par e-mail sur C6 ouvre ce même compte (test). Aucune fiche `Client` n'est reliée par l'adresse (test).
- [ ] CA4 — **Erreurs** claires au vouvoiement, `fr` et `ar` : adresse invalide, adresse prise, code faux, expiré, trop d'essais, trop de demandes, envoi impossible.
- [ ] CA5 — Derrière l'interrupteur `CLIENT_ACCOUNT_VISIBLE` ; tests (fonction, intégration, Playwright Chromium et WebKit `fr` et `ar`, axe) ; faux `EmailSender` ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit (C7)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes : adresse très longue, adresse avec majuscules et espaces
- [x] Conditions d'usage réelles du `CLAUDE.md` : client sur téléphone, qui passe à sa messagerie pour lire le code
- [x] Français et arabe (droite à gauche ; adresse et code de gauche à droite)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)

## Textes exacts
Fixés par le PO le 2026-12-19 (avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`). Règles d'écriture : celles de la fiche 027-a. **Arabe à faire relire par une personne de langue maternelle avant d'allumer `CLIENT_ACCOUNT_VISIBLE` (ticket 027-z), en une seule fois avec tous les textes de l'étape 9** (décision 55 du porteur, 2026-12-19, qui remplace « avant la fusion »). Cette relecture ne bloque pas la fusion de ce ticket.

Repris du jeu commun `authCode.*` (fiche 027-a), sans copie : `emailLabel`, `sendEmail`, `confirmEmailTitle`, `sentToEmail`, `hintEmail`, `label`, `submit`, `checking`, `resend`, `resent`, `changeEmail`, et les erreurs `emptyEmail`, `invalidEmail`, `emailTaken` et celles du code.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `clientAccount.addEmail.action` *(ligne de « Votre compte »)* | Ajouter mon adresse e-mail | إضافة بريدي الإلكتروني | ☑ |
| `clientAccount.addEmail.hint` *(sous la ligne)* | Pour vous connecter aussi par e-mail. | للدخول أيضًا عبر البريد الإلكتروني. | ☑ |
| `clientAccount.addEmail.pageTitle` *(onglet)* | Ajouter votre adresse e-mail · Rendo | إضافة بريدكم الإلكتروني · روندو | ☑ |
| `clientAccount.addEmail.title` | Ajouter votre adresse e-mail | إضافة بريدكم الإلكتروني | ☑ |
| `clientAccount.addEmail.intro` | Vous pourrez ensuite vous connecter par e-mail ou par WhatsApp. Elle ne sert qu'à cela. | ستتمكنون بعد ذلك من الدخول عبر البريد الإلكتروني أو واتساب. لا يُستعمل إلا لذلك. | ☑ |
| `clientAccount.emailAdded` | Votre adresse e-mail est ajoutée. Vous pouvez maintenant vous connecter avec elle. | تمت إضافة بريدكم الإلكتروني. يمكنكم الآن الدخول به. | ☑ |

« Elle ne sert qu'à cela » est vrai en V1 (aucun e-mail au client : architecture 13.4) ; à revoir si un jour Rendo écrit au client par e-mail. Les clés `clientAccount.addEmail`, `.emailLabel`, `.code.sentToEmail` et `clientAccount.error.emailTaken` prévues au découpage sont remplacées par `clientAccount.addEmail.action` et les équivalents `authCode.*`.

## Hors périmètre
- Changer ou retirer une adresse déjà prouvée (hors V1).
- E-mails de rappel ou de confirmation au client (hors périmètre, architecture 13.4) : l'adresse sert seulement à se connecter.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, architecte : sous-ticket créé après la décision 34, séparé de 027-d pour rester de taille S. Facultatif pour le client, mais nécessaire à la décision 34 (« aucune différence » une fois les deux identifiants dans le compte) et à 040-b, qui reprend `attachProvenEmail`.
- 2026-12-19, PO (maquette C7 ; avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`) : textes exacts fixés ci-dessus, avec le jeu commun `authCode.*` de la fiche 027-a.

- 2026-12-19, architecte (maquettes de l'étape 9) : sous-écran à `/mes-rendez-vous/ajouter-adresse` (groupe `(produit)`), même composant que l'ajout du numéro (027-d) ; retour à C7 avec le message de réussite.

## Réalisation (développeur, 19/12/2026)

Fonction partagée `attachProvenEmail` (deux temps, `send` puis `verify`, codes neutres `EMAIL_EMPTY`, `EMAIL_INVALID`, `EMAIL_TAKEN`, `ALREADY_PROVEN`, `CODE_EMPTY`, `CODE_INVALID`, `CODE_EXPIRED`, `TOO_MANY_ATTEMPTS`, `RATE_LIMITED`, `SEND_FAILED`, `NOT_SIGNED_IN`, `FAILED`), plugin « code par e-mail » avec `changeEmail: { enabled: true, verifyCurrentEmail: false }`. Ordre : forme de l'adresse (une adresse en `.invalid` est refusée), session, adresse déjà prouvée, limites du ticket 008 (par adresse IP puis par adresse), contrôle « déjà prise », code, envoi. Le code de `requestEmailChange` est capté (comme le code WhatsApp de 027-a) puis envoyé par notre `EmailSender` : on sait si l'envoi a échoué (Better Auth avalerait l'erreur). Après le code, le refus « Email already in use » (ou une course perdue jusqu'à la contrainte d'unicité) donne `EMAIL_TAKEN`, rien n'est modifié.

Sous-écran `/mes-rendez-vous/ajouter-adresse` (barre du haut avec la flèche et le titre, adresse puis code, focus sur « Confirmez votre adresse e-mail » à l'arrivée au second temps, marche sans JavaScript, envoi coupé gardé grâce à `useSendFailureSafeAction`). Retour sur `/mes-rendez-vous?fait=adresse` : message vert `role="status"` qui reçoit le focus, affiché seulement si le compte a bien une adresse prouvée. Sur C7, ligne `ProgressLink` « Ajouter mon adresse e-mail » à la place prévue dans « Votre compte », seulement sans adresse prouvée. Compte qui a déjà une adresse prouvée : le sous-écran renvoie à C7.

### Fichiers modifiés
- `apps/web/src/auth/attach-proven-email.ts` (+ `.test.ts`, `.int.test.ts`), `attach-proven-email-services.ts` : fonction partagée et ses services réels.
- `apps/web/src/auth/auth.ts` : `changeEmail` activé, `issueEmailChangeCode` (capture du code de `type: "change-email"`).
- `apps/web/src/client-account/add-email-state.ts`, `add-email-flow.ts` (+ `.test.ts`), `add-email-form.tsx`, `add-email-paths.ts`, `add-email-c7-parts.tsx`, `email-added-notice.tsx` : parcours, formulaire et parties de C7.
- `apps/web/src/app/(app)/(produit)/mes-rendez-vous/ajouter-adresse/page.tsx`, `actions.ts` : sous-écran.
- `apps/web/src/app/(app)/(produit)/mes-rendez-vous/page.tsx` : trois ajouts seulement (import, message de retour, ligne « Ajouter »).
- `packages/i18n/src/messages/{fr,ar}/clientAccount.json` (nouveau fichier), `messages/index.ts`.
- `e2e/tests/ajouter-adresse.spec.ts`, `e2e/tests/captures-027e.spec.ts`.

### Comment tester
1. Suite complète : `pnpm check` → vert (2 412 tests unitaires et d'intégration, build). e2e liés (`E2E_PORT=3821 … playwright test ajouter-adresse mes-rendez-vous compte-client-connexion`) : 117 réussis, 3 sautés, 0 échec, sur Chromium et WebKit, téléphone et ordinateur.
2. Test ciblé : `pnpm --filter @rdv/web test attach-proven-email` ; `pnpm --filter @rdv/web test add-email-flow.test.ts` ; Playwright `ajouter-adresse`.
3. Sur l'appareil de test : `CLIENT_ACCOUNT_VISIBLE=true`, se connecter par WhatsApp sur `/connexion`, puis « Ajouter mon adresse e-mail » sur C7. Le code est dans le journal du serveur (faux service d'e-mail).
4. Captures (non versionnées) : `docs/captures/027-e/` (fr et ar, téléphone, ordinateur, 320 px à 200 % : ligne de C7, adresse, adresse prise, code, retour à C7).

### Points d'attention pour la revue
- **Raccord avec 027-d** (développé en parallèle) : (a) les deux tickets créent `clientAccount.json` (fr, ar) et sa ligne dans `messages/index.ts` : conflit attendu, à fusionner à la main ; (b) la flèche du sous-écran reprend `clientAppointments.backLabel` (même texte), à remplacer par `clientAccount.backLabel` quand 027-d l'aura créée ; (c) le message de retour est `?fait=adresse` : 027-d gagnera à prendre la même forme (`fait=numero`) ; (d) le formulaire `AddEmailForm` reste à part et n'est pas fusionné avec celui de 027-d (la maquette prévoit « le même composant ») : à mettre en commun si la revue le demande ; (e) sur un compte sans numéro (027-d), la ligne « Ajouter mon adresse e-mail » ne s'affiche pas, puisque le compte a déjà une adresse.
- L'e-mail du code est celui de la connexion (`email.loginCode`, « …pour entrer dans votre espace Rendo ») : aucun texte d'e-mail propre n'est prévu par le PO.
- Les compteurs de débit sont ceux de P1 (`pro-login-send-*`, `pro-login-verify-ip`), comme le demande CA2 : ils sont partagés avec la connexion par e-mail.
- Non vérifié : sur l'appareil réel (téléphone Android, police système au maximum, mode sombre), au lecteur d'écran (TalkBack, VoiceOver), et la relecture de l'arabe par un locuteur natif.

## Revue + QA (19/12/2026)

**Verdict : vert**. Statut : revue + QA verte (19/12/2026). Passe faite sur `qa/027-e` après la fusion de `develop` (027-b, 027-c, 027-d, 027-f). Recette PO toujours requise (textes, e-mail du code).

### Suite complète
- `pnpm check` : vert (format, lint, types, build) ; 2 517 tests unitaires et d'intégration, 0 échec (domain 578, db 333, web 1 083, i18n 215, integrations 166, jobs 48, racine 94).
- e2e ciblés seulement (consigne : pas de suite complète, base partagée), `E2E_PORT=3911 playwright test ajouter-adresse mes-rendez-vous compte-client` (couvre aussi `compte-client-connexion`, `compte-client-email`, `supprimer-compte-client`) : **225 réussis, 3 sautés, 0 échec**, Chromium et WebKit, téléphone et ordinateur. Tests ajoutés par la QA rejoués : 8/8.

### Critères d'acceptation
- CA1 : ✅ ligne secondaire dans « Votre compte » (lien, pas de bouton plein), seulement si `provenEmail` est nul ; « Ouvrir un rendez-vous » reste l'action des lignes. Compte entré par e-mail : ni ligne ni sous-écran (test e2e ajouté). Captures relues.
- CA2 : ✅ ordre vérifié à la lecture et par contre-épreuves : forme (`.invalid` refusée) → session → `ALREADY_PROVEN` → IP → adresse → « déjà prise » (aucun code) → code → envoi. Refus « Email already in use » après le code → `EMAIL_TAKEN`, compte inchangé (intégration). Compteurs `PRO_LOGIN_RATE_LIMITS` identiques à ceux de P1 (`login-flow.ts`), même empreinte. Codes neutres.
- CA3 : ✅ intégration : minuscules, prouvée, `.invalid` disparue, code e-mail de C6 → même `User` ; aucune fiche `Client` reliée par l'adresse (`syncClientAccountLinks` ne lit que le numéro prouvé).
- CA4 : ✅ textes fr et ar conformes au tableau (clés relues une à une) ; erreurs reprises de `authCode.*`, au vouvoiement.
- CA5 : ✅ interrupteur (404 éteint), faux `EmailSender`, Playwright 2 navigateurs fr et ar, axe ; ⚠️ captures à valider par le porteur.

### Conditions de vérification
- Identité du produit : ✅ ; police à 200 % à 320 et 1280 px : ✅ (e2e et captures) ; arabe, droite à gauche, adresse et code de gauche à droite : ✅ ; hors ligne : ✅ (message, rien ne part ; lecture) ; états erreur et chargement : ✅ ; adresse très longue, majuscules et espaces : ✅ ; clavier (focus titre, champ, message vert) : ✅ e2e ; thème sombre : sans objet (identité du produit).

### Sécurité et vie privée
- `changeEmail` activé n'ouvre aucune autre voie : aucune route `/api/auth/…` n'est montée (Better Auth appelé seulement par `auth.api.*` dans des actions serveur) ; seul `attach-proven-email-services.ts` appelle `requestEmailChangeEmailOTP` / `changeEmailEmailOTP`. P11 (pro) ne s'en sert pas, et un pro a toujours une adresse prouvée (`ALREADY_PROVEN`). Le code est lié à `userId:nouvelle adresse` (Better Auth 1.7.30) et `sendVerificationOTP` refuse un code `change-email` hors de `issueEmailChangeCode`.
- Journaux : aucune ligne ajoutée ; le faux service d'e-mail masque l'adresse ; les compteurs ne gardent qu'une empreinte.

### Revue de code
Bloquant :
- (aucun)

Important :
- `client-account/add-email-form.tsx` : copie à ~90 % de `auth-code/email-code-form.tsx` (027-d, dont le commentaire dit « Réutilisable par 027-e ») ; la maquette prévoit le même composant. **Acceptable pour la fusion** (comportement identique, testé de bout en bout, tickets développés en parallèle), mais à mettre en commun dans un petit ticket de suite : deux copies de la logique « double appui / hors ligne / focus » divergeront.
- E-mail du code : texte de la connexion (`email.loginCode` : « Votre code de connexion », « pour entrer dans votre espace Rendo »). Il n'est pas faux, mais il ne parle pas d'ajout d'adresse. **À trancher par le PO** à la recette (garder ou texte propre).

Mineur :
- `attach-proven-email.ts` : le contrôle « déjà prise » avant le code est en pratique doublé par Better Auth (`issueEmailChangeCode` rend `null`) ; les tests d'intégration passent même sans lui. Défense en profondeur, à garder ; le test unitaire le prouve seul.
- `attach-proven-email-services.ts` : une erreur imprévue devient `FAILED` sans aucune trace au journal (même choix que P1) ; un journal sans adresse aiderait à diagnostiquer.
- Ticket 013 (Google) : en ouvrant la route `/api/auth`, garder fermées `/email-otp/request-email-change` et `/email-otp/change-email` (sans danger connu aujourd'hui, mais elles contourneraient nos compteurs).

### Petites corrections faites par la QA (commits séparés)
- `ajouter-adresse/page.tsx` : la flèche reprend `clientAccount.backLabel` (au lieu de `clientAppointments.backLabel`, même texte), comme le sous-écran du 027-d.

### Tests ajoutés par la QA
- `attach-proven-email.test.ts` : « sans session ou adresse déjà prouvée : rien n'est compté, aucun contrôle « déjà prise » » ; « trop de demandes depuis cette adresse IP : le compteur de l'adresse n'est pas touché ».
- `compte-client-email.spec.ts` : « revue + QA 027-e : compte entré par e-mail, ni ligne ni sous-écran ; `?fait=numero` sans message d'adresse ».
- `ajouter-adresse.spec.ts` : au retour `?fait=adresse`, pas de message « numéro vérifié ».

### Contre-épreuves
- `.invalid` accepté → 1 échec ; session lue après les compteurs → 1 échec (test QA) ; « déjà prise » avant les compteurs → 1 échec ; contrôle `ALREADY_PROVEN` retiré au second temps → 1 échec ; correspondance « Email already in use » et repli retirés → 1 échec en intégration ; ligne « Ajouter » toujours affichée sur C7 → échec du test e2e QA. Toutes annulées, `git diff` vide.

### Non vérifié
- Appareil réel (Android, police système au maximum), TalkBack et VoiceOver.
- Relecture de l'arabe par une personne de langue maternelle (requise avant la fusion par la fiche).
- Captures : relues par la QA, **validation du porteur à faire** (`docs/captures/027-e/` du worktree du développeur).
- Suite e2e complète non lancée (consigne).

## Recette PO (19/12/2026)

**Verdict : accepté avec réserves.** Recette faite **sur dossier** (fiche, fichiers `clientAccount.json` fr et ar, `email.json`, captures `docs/captures/027-e/` relues : téléphone, ordinateur, 320 px à 200 %). **Non vérifié sur l'appareil de test.** Captures validées par le porteur le 19/12/2026.

### 1. Textes affichés
Conformes, mot pour mot, en fr et en ar : `clientAccount.addEmail.action`, `.hint`, `.pageTitle`, `.title`, `.intro` et `clientAccount.emailAdded` sont identiques au tableau « Textes exacts » (fichiers de traduction relus clé par clé ; rendu vérifié sur les captures de C7, du sous-écran et du retour à C7). Vouvoiement respecté ; adresse et numéro de gauche à droite dans l'écran arabe. La flèche reprend `clientAccount.backLabel` (correction de la QA), même texte que 027-d : conforme. « Elle ne sert qu'à cela » reste vrai en V1 (aucun e-mail au client, architecture 13.4).

### 2. E-mail du code (réserve 1)
Le texte de la connexion (`email.loginCode`) n'est pas faux, mais il trompe sur un point qui compte : il est envoyé à une adresse **qui n'est pas encore prouvée**. Si un client se trompe d'adresse (ou si quelqu'un saisit l'adresse d'un autre), le vrai titulaire lit « Votre code de connexion… pour entrer dans votre espace Rendo » : il peut croire qu'on tente d'entrer dans *son* compte, ou au contraire transmettre le code. Un texte qui dit « ajouter cette adresse à un compte » lui permet de comprendre et d'ignorer. Il sert aussi tel quel au 040-b (professionnel entré par WhatsApp qui ajoute son adresse) : il est donc écrit sans mot propre au client. **[P]** (usage courant des e-mails de vérification d'adresse ; pas de source réglementaire).

Textes fixés par le PO le 19/12/2026 :

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `email.addEmailCode.subject` | Votre code pour ajouter cette adresse : {code} | رمز إضافة هذا البريد الإلكتروني: {code} | ☑ |
| `email.addEmailCode.body` | Bonjour,⏎Voici votre code pour ajouter cette adresse e-mail à votre compte {product} : {code}⏎Il est valable 5 minutes.⏎Ne communiquez ce code à personne.⏎Si vous n'avez rien demandé, ignorez ce message : cette adresse ne sera pas ajoutée. | مرحبًا،⏎هذا هو رمز إضافة هذا البريد الإلكتروني إلى حسابكم في {product}: {code}⏎الرمز صالح لمدة 5 دقائق.⏎لا تشاركوا هذا الرمز مع أي شخص.⏎إذا لم تطلبوا أي شيء، تجاهلوا هذه الرسالة: لن يُضاف هذا البريد الإلكتروني. | ☑ |

Mêmes règles que `email.loginCode` (ticket 008) : espace insécable avant « : » en français, « 5 minutes » vrai (le code `change-email` sort du même plugin, `expiresIn: LOGIN_CODE_VALIDITY_MIN * 60`, lu dans `auth.ts`). Arabe compris dans la relecture unique de la décision 55.

**Où le faire** : pas dans ce ticket (revue + QA verte, captures validées, écran éteint pour tout vrai client : aucun risque d'ici là). **Dans le 027-z**, avant d'allumer `CLIENT_ACCOUNT_VISIBLE` (report noté dans sa fiche). Si le 040-b est rendu visible aux professionnels avant le 027-z, le texte doit y entrer d'abord (même fonction `attachProvenEmail`).

### 3. Relecture de l'arabe (réserve 2)
Fiche alignée sur la décision 55 (partie « Textes exacts ») : relecture par une personne de langue maternelle **avant le 027-z**, en une seule fois, avec tous les textes de l'étape 9 et les deux clés `email.addEmailCode.*` ci-dessus. Elle **ne bloque pas** la fusion de ce ticket.

### 4. Formulaire en double (suite proposée par la QA)
Oui, un ticket : deux copies de la logique « double appui, hors ligne, focus » finiront par diverger, et le client verrait alors deux comportements différents pour le même geste (ajouter un e-mail, entrer par e-mail). Aucun texte ni comportement visible ne change. Fiche créée : `docs/tickets/055-formulaire-code-email-commun.md` (taille S, étape 9). Ne bloque ni cette fusion ni le 027-z.

### Réserves et suites
- Réserve 1 : e-mail du code propre à l'ajout d'une adresse → reporté dans le **027-z** (décision du PO ajoutée à sa fiche).
- Réserve 2 : relecture de l'arabe → **027-z** (décision 55).
- Suite : **055** (formulaire commun).
- Rien ne bloque la fusion de ce ticket du point de vue métier.

## PR
