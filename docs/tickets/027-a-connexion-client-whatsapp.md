# Ticket 027-a — Connexion du client par code WhatsApp (écran C6)

- **Statut** : terminé — fusionné dans develop (19/12/2026, PR #94)
- **Taille** : M
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : 008 (Better Auth en place), 015, 021-a ; identité visuelle validée ; maquette de l'écran C6 validée
- **Besoins** : précision « compte client facultatif, par un code reçu sur WhatsApp » ; architecture parties 5.2, 7.1 (C6), 9.3 ; ADR 004, 005
- **Recette PO** : requise (textes, modèle `code_connexion`)
- **Branche** : `feature/027-a-connexion-client-whatsapp`

## Besoin (porteur)
« Le client a un compte, comme le professionnel » (décision 8) ; « code reçu sur WhatsApp pour le client » (décision 17.7).

## Objectif
Sur `/connexion`, le client saisit son numéro WhatsApp, reçoit un code à 6 chiffres par WhatsApp (modèle d'authentification `code_connexion`, envoyé au faux tant que 027-z n'est pas fait), le saisit, et son compte est créé ou ouvert ; ses fiches `Client` chez tous les professionnels sont reliées à son compte.

## Critères d'acceptation
- [ ] CA1 : plugin « numéro de téléphone » de Better Auth : code à 6 chiffres valable 5 minutes, 3 essais, compte créé à la vérification ; l'envoi du code passe par `WhatsAppClient` (021-a), compté en `UsageEvent` `WA_AUTH`.
- [ ] CA2 : écran C6 conforme à la maquette : étape 1 « Recevoir le code sur WhatsApp », étape 2 « Valider » ; numéro validé comme au ticket 015 ; indicatif `+212` proposé.
- [ ] CA3 : à la vérification, toutes les fiches `Client` portant ce numéro sont reliées au compte (`Client.userId`) ; une fiche créée plus tard avec ce numéro est reliée aussi.
- [ ] CA4 : un client connecté ne voit que les rendez-vous liés à son numéro vérifié (test) ; il n'accède à aucune page du professionnel.
- [ ] CA5 : limitation de débit sur l'envoi de codes, par numéro et par adresse IP (coût : ≈ 0,23 DH par code) ; valeurs notées dans « Décisions ».
- [ ] CA6 : erreurs claires au vouvoiement : numéro invalide, code faux, expiré, trop d'essais, numéro sans WhatsApp.
- [ ] CA7 : session longue (60 jours glissants, ADR 005) ; déconnexion possible depuis C7 (027-b).
- [ ] CA8 : derrière l'interrupteur `CLIENT_ACCOUNT_VISIBLE` ; tests (code, rattachement, cloisonnement, Playwright Chromium et WebKit `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit (C6 est commun à plusieurs professionnels) : vérifiée une fois, avec le test « pas de thème de professionnel » (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : numéro étranger ; client connu chez 10 professionnels
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : client sur téléphone, passe de WhatsApp au navigateur pour recopier le code
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-19 (avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`). Vouvoiement ; en arabe, impératif et pronoms au pluriel de politesse (أدخلوا، رقمكم), comme les textes déjà en place. Dans les fichiers JSON, espaces insécables selon S-038 (U+00A0 avant « : », U+202F avant « ? ») ; « ؟ » en arabe. Numéro, adresse et code isolés de gauche à droite (`<bdi>`). **Arabe à faire relire par une personne de langue maternelle avant la fusion.**

### Jeu commun `authCode.*` (créé ici, repris par 027-d, 027-e, 040-a, 040-b, 040-c)
Tous les textes du code, pour C6, les sous-écrans de C7, P1, P2 et le sous-écran de P9. Une clé n'est pas copiée dans un autre espace : l'écran l'appelle ici. Les clés marquées « plus tard » ne servent qu'à un sous-ticket suivant, mais sont créées dès ce ticket pour que l'arabe soit relu d'un coup.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `authCode.phoneLabel` | Votre numéro WhatsApp | رقمكم على واتساب | ☑ |
| `authCode.emailLabel` | Votre adresse e-mail | بريدكم الإلكتروني | ☑ |
| `authCode.sendWhatsApp` | Recevoir un code sur WhatsApp | تلقي رمز على واتساب | ☑ |
| `authCode.sendEmail` | Recevoir un code par e-mail | تلقي رمز عبر البريد الإلكتروني | ☑ |
| `authCode.useEmail` | Recevoir plutôt un code par e-mail | تلقي رمز عبر البريد الإلكتروني بدلًا من ذلك | ☑ |
| `authCode.useWhatsApp` | Recevoir plutôt un code sur WhatsApp | تلقي رمز على واتساب بدلًا من ذلك | ☑ |
| `authCode.switchedToEmail` *(lu seulement)* | Code par e-mail | رمز عبر البريد الإلكتروني | ☑ |
| `authCode.switchedToWhatsApp` *(lu seulement)* | Code sur WhatsApp | رمز على واتساب | ☑ |
| `authCode.sending` | Envoi du code… | جارٍ إرسال الرمز… | ☑ |
| `authCode.title` *(C6, P1)* | Saisissez votre code | أدخلوا الرمز | ☑ |
| `authCode.confirmPhoneTitle` *(P2, C7 ; plus tard)* | Confirmez votre numéro | أكّدوا رقمكم | ☑ |
| `authCode.confirmEmailTitle` *(P2, C7 ; plus tard)* | Confirmez votre adresse e-mail | أكّدوا بريدكم الإلكتروني | ☑ |
| `authCode.sentToPhone` | Nous avons envoyé un code à 6 chiffres sur WhatsApp, au {phone}. | أرسلنا رمزًا من 6 أرقام على واتساب إلى الرقم {phone}. | ☑ |
| `authCode.sentToEmail` | Nous avons envoyé un code à 6 chiffres à {email}. | أرسلنا رمزًا من 6 أرقام إلى {email}. | ☑ |
| `authCode.hintWhatsApp` | Il est valable 5 minutes. Il arrive dans WhatsApp, de la part de Rendo. | الرمز صالح لمدة 5 دقائق. يصلكم على واتساب من روندو. | ☑ |
| `authCode.hintWhatsAppNoName` *(repli, si le nom affiché « Rendo » n'est pas accepté par Meta : vérifié au 027-z)* | Il est valable 5 minutes. Il arrive dans WhatsApp. | الرمز صالح لمدة 5 دقائق. يصلكم على واتساب. | ☑ |
| `authCode.hintEmail` | Il est valable 5 minutes. Pensez à regarder dans vos courriers indésirables. | الرمز صالح لمدة 5 دقائق. تحققوا أيضًا من الرسائل غير المرغوب فيها. | ☑ |
| `authCode.label` | Code à 6 chiffres | الرمز المكوّن من 6 أرقام | ☑ |
| `authCode.submit` | Continuer | متابعة | ☑ |
| `authCode.signingIn` *(C6, P1)* | Connexion… | جارٍ تسجيل الدخول… | ☑ |
| `authCode.checking` *(P2, C7, P9 ; plus tard)* | Vérification… | جارٍ التحقق… | ☑ |
| `authCode.resend` | Recevoir un nouveau code | تلقي رمز جديد | ☑ |
| `authCode.resent` | Nous vous avons envoyé un nouveau code. Utilisez le dernier reçu. | أرسلنا إليكم رمزًا جديدًا. استعملوا آخر رمز وصلكم. | ☑ |
| `authCode.changePhone` | Changer de numéro | تغيير الرقم | ☑ |
| `authCode.changeEmail` | Changer d'adresse e-mail | تغيير البريد الإلكتروني | ☑ |
| `authCode.notReceivedUseEmail` *(C6, P1)* | Le code n'arrive pas ? Recevez-le par e-mail | لم يصلكم الرمز؟ تلقوه عبر البريد الإلكتروني | ☑ |
| `authCode.notReceivedCheckPhone` *(P2, C7, P9 ; après un premier nouveau code)* | Le code n'arrive pas ? Vérifiez que ce numéro a WhatsApp, puis demandez un nouveau code. | لم يصلكم الرمز؟ تأكدوا من أن هذا الرقم يستعمل واتساب، ثم اطلبوا رمزًا جديدًا. | ☑ |
| `authCode.error.emptyPhone` | Indiquez votre numéro WhatsApp. | أدخلوا رقمكم على واتساب. | ☑ |
| `authCode.error.emptyEmail` | Saisissez votre adresse e-mail. | أدخلوا بريدكم الإلكتروني. | ☑ |
| `authCode.error.invalidEmail` | Cette adresse e-mail semble incomplète. Vérifiez-la. | يبدو أن هذا البريد الإلكتروني غير مكتمل. تحققوا منه. | ☑ |
| `authCode.error.emptyCode` | Saisissez les 6 chiffres reçus. | أدخلوا الأرقام الستة التي وصلتكم. | ☑ |
| `authCode.error.wrongCode` | Ce code ne correspond pas. Vérifiez-le, puis réessayez. | هذا الرمز غير صحيح. تحققوا منه ثم أعيدوا المحاولة. | ☑ |
| `authCode.error.expiredCode` | Ce code a expiré. Demandez-en un nouveau. | انتهت صلاحية هذا الرمز. اطلبوا رمزًا جديدًا. | ☑ |
| `authCode.error.tooManyAttempts` | Trop d'essais avec ce code. Demandez-en un nouveau. | محاولات كثيرة جدًا بهذا الرمز. اطلبوا رمزًا جديدًا. | ☑ |
| `authCode.error.tooManyRequests` | Trop de codes demandés. Réessayez un peu plus tard. | طلبتم رموزًا كثيرة. أعيدوا المحاولة لاحقًا. | ☑ |
| `authCode.error.sendFailed` | Le code n'a pas pu être envoyé. Réessayez dans un instant. | تعذّر إرسال الرمز. أعيدوا المحاولة بعد قليل. | ☑ |
| `authCode.error.noWhatsApp` *(C6, P1 : l'e-mail existe)* | Ce numéro ne semble pas avoir WhatsApp. Vérifiez-le, ou recevez plutôt un code par e-mail. | يبدو أن هذا الرقم لا يستعمل واتساب. تحققوا منه، أو تلقوا رمزًا عبر البريد الإلكتروني. | ☑ |
| `authCode.error.noWhatsAppNoAlt` *(P2, C7, P9 ; plus tard)* | Ce numéro ne semble pas avoir WhatsApp. Vérifiez-le, ou indiquez-en un autre. | يبدو أن هذا الرقم لا يستعمل واتساب. تحققوا منه أو أدخلوا رقمًا آخر. | ☑ |
| `authCode.error.codesPaused` *(P2, C7, P9 ; plus tard)* | L'envoi des codes WhatsApp est suspendu pour le moment. Réessayez un peu plus tard. | إرسال رموز واتساب متوقف حاليًا. أعيدوا المحاولة لاحقًا. | ☑ |
| `authCode.error.codesPausedUseEmail` *(C6, P1)* | L'envoi des codes WhatsApp est suspendu pour le moment. Recevez plutôt un code par e-mail, ou réessayez un peu plus tard. | إرسال رموز واتساب متوقف حاليًا. تلقوا رمزًا عبر البريد الإلكتروني، أو أعيدوا المحاولة لاحقًا. | ☑ |
| `authCode.error.phoneTaken` *(C7, P2, P9 ; aussi après un code réussi : pas de message à part)* | Ce numéro est déjà utilisé par un autre compte. Vérifiez-le, ou indiquez-en un autre. | هذا الرقم مستعمل في حساب آخر. تحققوا منه أو أدخلوا رقمًا آخر. | ☑ |
| `authCode.error.emailTaken` *(C7, P2 ; plus tard)* | Cette adresse est déjà utilisée par un autre compte. Connectez-vous avec elle, ou indiquez-en une autre. | هذا البريد الإلكتروني مستعمل في حساب آخر. ادخلوا به أو أدخلوا بريدًا آخر. | ☑ |

Les clés `proLogin.*` du ticket 008 ont les mêmes textes que leurs équivalents ci-dessus, sauf `error.tooManyRequests` (« dans un quart d'heure » retiré : délai pas toujours vrai) et `error.emptyCode` (« par e-mail » retiré). P1 passe à `authCode.*` au ticket 040-b (mécanisme laissé à l'architecte).

### Écran C6 `clientLogin.*`
| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `clientLogin.pageTitle` *(onglet)* | Connexion · Rendo | تسجيل الدخول · روندو | ☑ |
| `clientLogin.title` | Retrouvez tous vos rendez-vous | اطّلعوا على جميع مواعيدكم | ☑ |
| `clientLogin.intro` | Ceux réservés avec votre numéro WhatsApp, chez tous vos professionnels. Première visite ou retour : le chemin est le même. | المواعيد المحجوزة برقمكم على واتساب، لدى جميع المهنيين الذين تتعاملون معهم. زيارة أولى أو عودة: الطريق نفسه. | ☑ |
| `clientLogin.phoneHint` | Celui que vous avez donné en réservant. Numéro étranger : remplacez +212 par l'indicatif de votre pays. | الرقم الذي قدمتموه عند الحجز. رقم أجنبي: عوّضوا ‎+212 برمز بلدكم. | ☑ |
| `clientLogin.proLink` *(pied de page, si le porteur accepte la question 5)* | Espace professionnel | الفضاء المهني | ☑ |
| Numéro invalide | reprend `booking.error.invalidPhone` (« Vérifiez ce numéro : il faut un numéro de mobile, avec l'indicatif du pays. ») | *(existant)* | ☑ |
| Champ, boutons, second temps, erreurs du code | `authCode.*` ci-dessus | | ☑ |
| `common.privacy`, `common.offline` | *(existants)* | | ☑ |

Les textes de C6 propres à l'e-mail (`clientLogin.emailHint`) sont dans la fiche 027-d.

### Modèle WhatsApp `code_connexion` (S-067)
Le texte n'est **pas** écrit par nous : Meta impose un texte préétabli pour la catégorie « authentification », traduit par Meta dans chaque langue. Choix du PO : catégorie authentification ; langues `fr` et `ar` ; **recommandation de sécurité : oui** ; **expiration : 5 minutes** (= validité du code, CA1) ; **bouton « Copier le code »** ; pas de remplissage automatique. Le texte exact (fr, ar) est relevé au ticket 027-z par l'aperçu de Meta et recopié dans sa fiche. Le tutoiement éventuel du texte français de Meta est accepté (texte imposé).

## Hors périmètre
- Connexion du client par e-mail ou mot de passe (rejetées, ADR 005).
- Changement de numéro (accepté comme limite en V1, ADR 005).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, PO (décision 34 du porteur) : la ligne « Connexion du client par e-mail […] rejetée » du hors périmètre est **caduque** : le client peut créer son compte par e-mail (code e-mail, comme le ticket 008). L'architecte décide si l'e-mail entre dans ce ticket ou dans un sous-ticket à part ; côté métier, la règle du CA3 ne change pas : les fiches `Client` ne se relient au compte que par un **numéro prouvé** par un code WhatsApp, jamais par un numéro tapé sans code ni par une adresse e-mail. Unicité du numéro et de l'adresse entre tous les comptes (S-027). Voir la fiche parent 027.
- 2026-12-15, architecte (décisions 34 et 35 ; ADR 005, complément 2) : l'e-mail du client n'entre **pas** dans ce ticket : il est au sous-ticket **027-d** (C6 par e-mail, ajout du numéro depuis C7), et l'ajout de l'adresse au **027-e**. Ce ticket ajoute en revanche, parce qu'il crée les premiers comptes par numéro :
  1. `getTempEmail` → `u-<uuid>@rendo.invalid` (aucun numéro dans l'adresse), `getTempName` → chaîne vide ; `EmailSender` refuse toute adresse en `.invalid` (test).
  2. Crochets Better Auth `databaseHooks.user.create.after` / `update.after` quand `phoneNumber` est posé ou change : relier les fiches `Client` de ce numéro (CA3), détacher celles de l'ancien numéro, et **effacer** `Professional.declaredPhoneE164` des professionnels qui ont seulement déclaré ce numéro (« la preuve l'emporte », R14). Tests d'intégration, dont : un code reçu sur un numéro **déclaré** par un professionnel crée ou ouvre le compte du titulaire du numéro, **jamais** celui du professionnel.
  3. Le numéro du client (C6) suit la règle du ticket 015 (marocain ou étranger) ; la règle « mobile marocain » (`parseProMobile`) n'est que pour le professionnel.
- 2026-12-19, architecte (maquettes de l'étape 9 ; avis `docs/revues/2026-12-19-maquettes-etape-9-architecte.md`) :
  1. **Adresses** : page dans `app/(app)/(produit)/connexion/` ; `?moyen=email` (seule valeur lue, sert à 027-d) ; `?retour=` accepté seulement pour `/mes-rendez-vous` et ses sous-adresses, par une fonction `safeClientReturnPath` écrite sur le modèle de `apps/web/src/auth/pro-return-path.ts`. Client déjà connecté → C7.
  2. **Limitation de débit (CA5), valeurs fixées ici et communes à C6, C7, P1, P2 et P9** (règles `WHATSAPP_CODE_RATE_LIMITS` dans `packages/domain/src/rate-limit/rate-limit.ts`, appliquées par `consumeRateLimit` de `apps/web/src/server/rate-limit.ts`, clé = numéro E.164) : par numéro 3 codes / 15 min et 10 / 24 h ; par adresse IP 10 / 15 min et 50 / 24 h ; vérification par adresse IP 60 / 15 min (règle `verifyCodePerIp` existante) ; **plafond général 50 codes / 24 h** (réglage `WA_AUTH_DAILY_CAP`, défaut 50 ; alerte au journal à 80 % et 100 %), dont **10 au plus vers des numéros non marocains**. Le plafond général est écrit **ici** (premier envoi de code), et non dans 040-a.
  3. **Écran du code commun** : un composant et un espace de textes `authCode.*` (saisie, nouveau code, erreurs), sans rien de propre à C6 ; repris par 027-d, 027-e, 027-f et 040. Ici, seul le refus **immédiat** de Meta (`NOT_ON_WHATSAPP`) affiche l'encadré 4g ; le signalement après coup est au ticket 027-f.
  4. **Test obligatoire** : 3 codes faux, nouveau code, le bon passe ; l'ancien code ne passe plus (la documentation de Better Auth ne dit pas si un nouveau code remet les essais à zéro).
  5. **Rattachement** (CA3) : en plus des crochets, `findOrCreateClient` (`packages/db/src/professional-scope.ts`) pose `userId` à la création d'une fiche dont le numéro est prouvé par un compte, et le même rattachement idempotent tourne à chaque nouvelle session (`session.create.after`) pour rattraper une course. Lecture par `forClientAccount(db, userId)` (filtre `userId` **et** numéro prouvé).
  6. **Préremplissage depuis C3** : pas ici ; tout est dans 027-z (témoin et lecture). Le champ du numéro de C6 doit seulement accepter une valeur initiale donnée par le serveur.
- 2026-12-19, PO (maquettes de l'étape 9 ; avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`) : textes exacts fixés ci-dessus, dont le jeu commun `authCode.*` (créé par ce ticket, repris par 027-d, 027-e, 040-a, 040-b, 040-c). Modèle `code_connexion` : options fixées (S-067), texte imposé par Meta relevé au 027-z. Erreurs sans délai promis (`tooManyRequests`, `codesPaused…` : S-072). Boutons « Recevoir **un** code… » pour le client comme pour le professionnel.
- 2026-12-19, architecte (sur la revue + QA du 19/12, points 3, 4 et 6) :
  1. **Codes en clair en base : on hache le numéro, on garde le code en clair cinq minutes** (ADR 005, complément 3, écrit ce jour ; documentation relue le 2026-12-19). `verifyOTP` ne règle rien : il ne remplace que la vérification, et l'envoi du plugin (`issuePhoneNumberOTP`) écrit le code en clair dans tous les cas ; s'en passer obligerait à réécrire l'émission, les essais et la consommation atomique du code. En revanche, l'option documentée `verification.storeIdentifier` permet d'enregistrer l'identifiant sous une empreinte : sans le numéro à côté, un code lu dans une copie de la base n'ouvre plus rien. À faire par le développeur :
     - nouveau fichier `apps/web/src/auth/verification-identifier.ts` : `verificationIdentifierHasher(env)` → `{ hash: (identifier) => HMAC-SHA-256(clé "verification-id:" + BETTER_AUTH_SECRET, identifiant complet, préfixe compris), en base64url }` ; clé de repli locale et refus en production sans secret, comme `rateLimitHashKey` (`apps/web/src/server/rate-limit.ts`) ; + test unitaire (même entrée → même empreinte ; empreinte ≠ identifiant ; deux numéros → deux empreintes) ;
     - `apps/web/src/auth/auth.ts` : `verification: { storeIdentifier: { default: "plain", overrides: { "phone-number-otp-": hasher, "phone-number-reset-": hasher } } }` (les autres identifiants restent en clair : point 1 de l'ADR) ;
     - `apps/web/src/auth-code/whatsapp-code.int.test.ts` : les recherches `identifier: { contains: phone }` (lignes 93, 315, 342) passent par l'empreinte ; **test ajouté** : après un envoi, aucune ligne de `Verification` ne contient le numéro (ni E.164 ni national) et la ligne du code existe sous l'empreinte ; le parcours complet (bon code, 3 faux, nouveau code, ancien refusé) reste vert ;
     - BUG-019 (repris au 027-c) : `verificationIdentifiersOf` (`packages/db/src/account-erasure.ts`) reçoit les identifiants **déjà hachés** de l'appelant (`apps/web`), `packages/db` ne lit pas le secret. Note à ajouter dans la fiche BUG-019 par le chef de projet ;
     - `docs/tests.md` : une ligne T027a pour le test « aucun numéro dans `Verification` ».
     La page « confidentialité » (037) ne promet ni hachage ni clair : rien à y changer.
  2. **Plafonds : par adresse IP 10 / 15 min et 15 / 24 h** (au lieu de 50 / 24 h) ; le reste ne change pas (par numéro 3 / 15 min et 10 / 24 h ; plafond général 50 / 24 h, dont 10 vers l'étranger). Raison : une adresse IP ne prend plus que 30 % du plafond, il en faut au moins quatre pour couper le site ; 15 par jour couvre encore une adresse partagée par un opérateur au volume du pilote (≈ 5 codes par jour pour tout le site). Règle durable : **limite IP sur 24 h ≤ 30 % du plafond général par défaut**. **Ordre des contrôles** : IP 15 min → IP 24 h → numéro 15 min → numéro 24 h → part « étranger » (numéros non marocains seulement) → plafond général. La première qui refuse arrête la suite : une demande refusée ne consomme aucun compteur placé après elle (donc un numéro étranger refusé ne prend plus d'unité au plafond général ; un étranger accepté par sa part puis refusé par le général consomme sa part, accepté). Un code compté puis refusé tout de suite par Meta reste compté (pas de remboursement de compteur : trop rare pour en valoir la peine). À faire :
     - `packages/domain/src/rate-limit/rate-limit.ts` : `sendCodePerIpDay.limit` 50 → 15 ; commentaire de `WA_AUTH_DAILY_CAP_DEFAULT` complété par la règle des 30 % ; test unitaire `sendCodePerIpDay.limit * 10 <= WA_AUTH_DAILY_CAP_DEFAULT * 3` ;
     - `apps/web/src/auth-code/whatsapp-code-flow.ts`, `checkSendLimits` : part « étranger » **avant** le plafond général ; l'alerte 80 % / 100 % reste calculée sur le seul plafond général ; commentaire de la fonction mis à jour ; tests : numéro étranger refusé par sa part → compteur général inchangé ;
     - tests d'intégration et `docs/tests.md` (T027a-04) : « 50 / 24 h » → « 15 / 24 h » ;
     - fiche `docs/tickets/040-a-preuve-du-numero-sur-p2.md`, ligne du CA7 corrigé (« 50 / 24 h » par adresse IP) : à mettre à jour par le chef de projet. `docs/architecture.md` (partie 9.3) mis à jour par l'architecte ce jour. `docs/deploiement.md` ne change pas (`WA_AUTH_DAILY_CAP` reste à 50).
     Le reste du risque (quatre adresses IP ou plus) est accepté : alerte au journal à 80 %, coût borné à ≈ 12 DH par jour, et dès le 027-d le client garde l'entrée par e-mail ; le professionnel continue sur P2 (040-a).
  3. **Encadrés « pas de WhatsApp » et « envoi suspendu » : gardés tels quels** (`authCode.error.noWhatsApp`, `authCode.error.codesPausedUseEmail`). L'écran reste caché (`CLIENT_ACCOUNT_VISIBLE` éteint) jusqu'au 027-z, qui dépend du 027-d : le jour où un client les lit, l'e-mail existe. Ne pas créer de variante provisoire sans e-mail : ce serait du code à retirer. Aujourd'hui ces encadrés n'ont pas de lien ; **le 027-d** branche l'action « recevoir plutôt un code par e-mail » (`?moyen=email`) dans ces deux encadrés et sous « Le code n'arrive pas ? » (`authCode.notReceivedUseEmail`), et la recette du 027-z vérifie qu'ils mènent bien à l'e-mail. Reste un point de recette PO (texte) au 027-a, sans changement de code.

## Réalisation (développeur, 19/12/2026)

Écran C6 (`/connexion`), identité de Rendo (jamais le thème d'un professionnel), caché derrière l'interrupteur `CLIENT_ACCOUNT_VISIBLE` (défaut faux : 404). Premier temps « numéro », second temps « code » ; code à 6 chiffres valable 5 minutes, envoyé par le modèle `code_connexion` (code en variable et bouton « Copier le code »). Better Auth reçoit le plugin « numéro de téléphone » : le premier bon code crée le compte (adresse provisoire `u-<uuid>@rendo.invalid`, nom vide, numéro prouvé), un retour rouvre le même compte. Arrivée sur C7 (`/mes-rendez-vous`, ou `?retour=` accepté pour C7 seulement).

- **Parcours commun** (avis de l'architecte, point 3) : `apps/web/src/auth-code/` (état, parcours, services, formulaire) et textes `authCode.*`, sans rien de propre à C6 ; C6 n'ajoute que `clientLogin.*`.
- **Limites** (point 2) : IP 10 / 15 min et 50 / 24 h, numéro 3 / 15 min et 10 / 24 h → « trop de demandes » ; puis plafond général `WA_AUTH_DAILY_CAP` (défaut 50, alerte au journal à 80 % et 100 %, sans numéro), dont 10 vers l'étranger → « envoi suspendu » ; vérification : règle `verifyCodePerIp` existante. Chaque code parti est compté (`UsageEvent` `WA_AUTH`).
- **Refus immédiat de Meta** (`NOT_ON_WHATSAPP`) → encadré « pas de WhatsApp », rien de compté ; le signalement après coup reste au 027-f.
- **Rattachement (CA3)** : une seule fonction, `syncClientAccountLinks` (`packages/db/src/client-account.ts`), lancée par les crochets `user.create.after`, `user.update.after` et `session.create.after` ; elle relie les fiches du numéro **prouvé** chez tous les professionnels, détache celles d'un ancien numéro et retire ce numéro « seulement déclaré » chez les autres professionnels (« la preuve l'emporte »). `findOrCreateClient` et la réservation posent `userId` à la création si un compte a prouvé ce numéro. Lecture : `forClientAccount(db, userId).listAppointments()` (filtre `userId` **et** numéro prouvé), prête pour 027-b.
- **Sécurité** : un compte seulement client (sans adresse prouvée ni profil) n'entre dans aucune page `/pro` (renvoyé sur P1 ; API 401). Le faux e-mail sender refuse les adresses `.invalid`.
- **Envoi** : toujours le **faux** WhatsApp (`getAuthCodeWhatsAppClient`) jusqu'au 027-z ; rien ne part pour de vrai.

### Fichiers modifiés

- Nouveaux : `apps/web/src/app/(app)/(produit)/connexion/{page,actions}.tsx|ts`, `apps/web/src/auth-code/whatsapp-code-{state,flow,services}.ts`, `whatsapp-code-form.tsx` et leurs tests (`whatsapp-code-flow.test.ts`, `whatsapp-code.int.test.ts`), `apps/web/src/auth/client-return-path.ts` (+ test), `apps/web/src/server/whatsapp/auth-code-whatsapp-client.ts`, `packages/db/src/client-account.ts` (+ `client-account.int.test.ts`), `packages/i18n/src/messages/{fr,ar}/{authCode,clientLogin}.json`, `e2e/tests/compte-client-connexion.spec.ts`, `e2e/tests/captures-027a.spec.ts`, `e2e/tests/helpers/client-login.ts`.
- Modifiés : `apps/web/src/auth/auth.ts` (plugin, crochets), `auth/paths.ts`, `server/pro-guard.ts`, `server/rate-limit.ts` (renvoie le total), `server/feature-flags.ts`, `proxy.ts` (session glissante sur C6 et C7), `app/(app)/(produit)/pro/connexion/page.tsx` (un client connecté voit le formulaire P1) ; `packages/domain` (`rate-limit.ts`, `client-details.ts`, `client-phone.ts`, `login-code.ts`) ; `packages/db` (`professional-scope.ts`, `index.ts`) ; `packages/integrations` (faux WhatsApp : dossier d'envoi ; e-mail : adresses `.invalid`) ; `packages/i18n/src/messages/index.ts` ; `e2e/playwright.config.ts` (C6 allumé sur le deuxième serveur, tests `@client-account-on`) ; `docs/deploiement.md` (trois réglages).

### Comment tester

- `pnpm check` (vert) puis `E2E_PORT=3741 pnpm --filter @rdv/e2e test:e2e compte-client-connexion`.
- En local : `.env.local` avec `CLIENT_ACCOUNT_VISIBLE=true` et `FAKE_WHATSAPP_OUTBOX_DIR=<dossier hors du dépôt>`, puis `pnpm dev`, ouvrir `/connexion`, saisir un mobile ; le code est dans `<dossier>/<chiffres du numéro>.jsonl` (`bodyVariables[0]`). Après le bon code, `/mes-rendez-vous` répond encore « introuvable » (C7 arrive au 027-b).
- Captures : `CAPTURES_DIR=<dossier> pnpm --filter @rdv/e2e exec playwright test captures-027a --project=chromium-phone-views-off --project=chromium-desktop-views-off` ; faites dans `docs/captures/027-a/` (non versionné) : fr et ar, téléphone, ordinateur, 320 px à 200 % ; numéro, numéro vide, code, code faux.

### Points d'attention pour la revue

1. **Le plugin de Better Auth garde le code en clair** en base (`Verification`, forme `code:essais`, 5 minutes) : il n'a pas d'option de hachage. Les codes par e-mail (P1) sont dans la même table. À trancher par l'architecte si ce n'est pas acceptable.
2. Test obligatoire (point 4) vérifié sur Better Auth réel : un nouveau code remet les essais à zéro et l'ancien ne passe plus (`whatsapp-code.int.test.ts`).
3. Les encadrés « pas de WhatsApp » et « envoi suspendu » proposent l'e-mail, qui n'arrive qu'au 027-d (textes du PO).
4. C7 n'existe pas encore : l'arrivée après le code donne la page « introuvable » jusqu'au 027-b (l'interrupteur reste éteint d'ici là).
5. Le numéro « seulement déclaré » n'est retiré que chez les **autres** professionnels que le titulaire du compte.
6. Le plafond « étranger » (10 / 24 h) n'est pas réglable : le test de bout en bout du numéro étranger ne tourne que sur un projet. La base des tests garde ses compteurs ; `WA_AUTH_DAILY_CAP=100000` est posé pour les tests de bout en bout.
7. À 320 px et police à 200 %, le numéro rappelé au second temps passe à la ligne (il ne tient pas sur une ligne) ; ailleurs il reste d'un seul tenant.
8. Textes arabes : repris tels que fixés par le PO, à relire par un arabophone. **Non vérifié sur l'appareil** du porteur.

### Corrections après la revue + QA (19/12/2026)

- **Code coupé à 320 px et 200 %** (bloquant) : taille et espacement des chiffres bornés par la largeur de l'écran (`min(1.5em, 8.5vw)`, `min(0.3em, 1.5vw)`) ; aspect inchangé ailleurs. Le test « rien de coupé » mesure aussi les champs dont le texte défile (`scrollWidth > clientWidth`) ; contre-épreuve : il échoue avec l'ancien style (242 > 182).
- **Point final seul sur sa ligne** : le numéro et la ponctuation qui le suit forment un seul bloc ; le test le vérifie.
- **Numéro sous empreinte** (décision 1 de l'architecte) : `apps/web/src/auth/verification-identifier.ts` (HMAC-SHA-256, clé `verification-id:` + `BETTER_AUTH_SECRET`, base64url ; clé locale hors production, refus en production sans secret) et `verification.storeIdentifier` dans `auth.ts` pour `phone-number-otp-` et `phone-number-reset-` ; le reste en clair. Tests T027a-10. Le code reste en clair cinq minutes, comme décidé. BUG-019 non touché (027-c).
- **Limites** (décision 2) : IP 15 / 24 h ; ordre IP 15 min → IP 24 h → numéro 15 min → numéro 24 h → part « étranger » → plafond général ; le premier refus arrête la suite. Tests : règle des 30 %, ordre pour un numéro étranger, étranger refusé → plafond général intact, règle qui refuse = dernière comptée. Contre-épreuves : ancien ordre → 2 échecs ; 50 / 24 h → 2 échecs.
- Le champ du code de P1 (`pro/connexion/login-form.tsx`) garde l'ancien style : hors de ce ticket, non modifié (même défaut probable à 320 px et 200 %).
- Captures 320 px refaites.

## Revue + QA (19/12/2026)

**Verdict : rouge (à corriger)**. La sécurité tient : aucun contournement trouvé sur les limites, le code, le rattachement ni la garde de `/pro`. Un seul bloquant, d'affichage : à 320 px avec la police à 200 %, le code à 6 chiffres ne tient pas dans son champ. La correction est petite.

### Suite complète
- `pnpm check` : vert (format, lint, types, build). Tests : i18n 203, domain 562, integrations 165, db 303, web 934 (925 + 9 ajoutés par la QA), jobs 48, racine 94 ; 0 échec.
- `E2E_PORT=3751 pnpm --filter @rdv/e2e test:e2e compte-client-connexion` : 53 réussis, 3 sautés (le numéro étranger ne tourne que sur un projet, point 6 du développeur), 0 échec, avant et après l'ajout QA. `pro-connexion` (P1, touchée par le ticket) : 116 réussis.
- Aucun test instable rencontré. Base 5433 partagée : aucune coupure.

### Critères d'acceptation
- CA1 : ✅ vérifié par `whatsapp-code.int.test.ts` : 6 chiffres, 5 minutes, 3 essais, compte créé à la vérification, modèle `code_connexion`, `UsageEvent` `WA_AUTH`. Le plugin est en 1.7.30 : j'ai lu son code. La consommation du code est atomique (la ligne est retirée puis réécrite) : des essais faux lancés en parallèle ne dépassent pas 3 (test QA).
- CA2 : ✅ par le test e2e (« +212 » déjà écrit, un seul bouton plein) et les captures, avec la réserve du bloquant ci-dessous.
- CA3 : ✅ par `client-account.int.test.ts` et `whatsapp-code.int.test.ts`. Le rattachement passe par `syncClientAccountLinks`, appelé par les trois crochets, ou par `findProvenPhoneOwnerId` à la création d'une fiche. Les deux ne lisent que `phoneNumberVerified = true`. Aucun autre chemin n'écrit `Client.userId` (vérifié par recherche dans le code).
- CA4 : ✅ par le test e2e. J'y ai ajouté `/api/pro/agenda` → 401. Toutes les actions serveur de l'espace passent par `requireReadyPro` ou `requireProfileStep`, donc par la nouvelle garde. Il n'existe aucune route `/api/auth/…` : les points d'entrée du plugin (`/phone-number/send-otp`, `/verify`) ne sont pas exposés. De plus, `sendOTP` refuse tout appel fait hors de `issuePhoneLoginCode`.
- CA5 : ✅ Les valeurs sont celles de l'architecte (unitaire). Mes essais de contournement sont restés sans effet : même numéro écrit sous cinq formes, 20 envois en parallèle, 15 numéros en parallèle depuis une même adresse IP, numéro qui n'est pas au format E.164 passé directement à Better Auth. Les compteurs sont atomiques (`INSERT … ON CONFLICT … RETURNING`).
- CA6 : ✅ par les tests unitaires, e2e et les captures. Textes comparés clé par clé à la fiche : 94 valeurs fr et ar, 0 écart.
- CA7 : ✅ en partie : session de 60 jours (intégration) et session glissante sur C6 et C7 (relais). La déconnexion depuis C7 relève de 027-b.
- CA8 : ✅ L'interrupteur est éteint par défaut : 404 (e2e sur le premier serveur, unitaire). Il est relu par la page, par `generateMetadata` et par l'action. La partie « captures validées par le porteur » reste à faire.
- Aucune fuite d'existence de compte : envoi et écran identiques pour un nouveau numéro et pour un retour ; « compte en cours de suppression » n'apparaît qu'après un bon code.
- Le numéro n'apparaît ni dans une adresse (formulaire envoyé en POST, `?retour=` limité à C7), ni dans un cookie, ni dans le journal (alertes et erreurs sans numéro, faux WhatsApp masqué). Il est stocké en clair dans `Verification.identifier` : voir « Important ».

### Conditions de vérification
- Identité du produit : ✅ (e2e, captures). Police à 200 % et 320 px : ❌ (bloquant 1). Téléphone et ordinateur : ✅. Hors ligne : ✅ (e2e). États vide, erreur et chargement : ✅ (e2e, captures). Arabe de droite à gauche : ✅ (numéro isolé de gauche à droite, captures). Clavier : ✅ (e2e). Numéro étranger : ✅. Client chez 10 professionnels : couvert par 3 professionnels en intégration (même requête).

### Revue de code
Bloquant :
1. `apps/web/src/auth-code/whatsapp-code-form.tsx`, champ du code (`text-[1.5em] tracking-[0.3em]`). À 320 px avec la police à 200 %, en fr comme en ar, le code tapé ne tient pas dans le champ : le premier chiffre est coupé et le texte défile (captures `c6-fr-320px-200pc-4-code-faux.png` et `c6-ar-320px-200pc-4-code-faux.png`). Le test « 320 px et police à 200 %, rien de coupé » ne le voit pas, car il ne mesure pas le défilement à l'intérieur d'un champ. Correction proposée : espacement et taille réduits quand l'écran est étroit, ou champ en pleine largeur. Ajouter au test e2e une vérification `scrollWidth <= clientWidth` sur le champ, avec le code `000000` saisi.

Important :
2. Même écran, phrase « …au {phone}. » à 320 px et 200 % : le point final tombe seul sur sa ligne, sous le numéro (captures `…-3-code` et `…-4-code-faux`, fr et ar). C'est la conséquence du `inline-block` du `<bdi>`. Proposition : garder le point avec le numéro (`sentToAfter` dans le même groupe insécable), ou retirer `inline-block` et laisser le numéro passer à la ligne entre ses blocs.
3. **Codes en clair en base** : ce n'est pas un bloquant, c'est **à confier à l'architecte**. Risque réel mesuré : un code ne sert que 5 minutes. Il est retiré dès le bon code, et une ligne expirée ne vaut plus rien, même lue. La purge du 037 efface les lignes expirées sous 24 h. Seuls l'appli, l'hébergeur et le porteur (avec `DATABASE_URL`) lisent la base, et quelqu'un qui la lit voit déjà tous les rendez-vous. Le gain d'un attaquant serait donc d'ouvrir un compte client pendant 5 minutes à partir d'une simple fuite en lecture (copie de sauvegarde prise à ce moment-là, journal de requêtes). Deux points restent à trancher :
   - l'écart avec le code par e-mail, haché (`storeOTP: "hashed"`) ;
   - **le numéro en clair dans `Verification.identifier`** (`phone-number-otp-+212…`), gardé jusqu'à la purge (24 h au plus). Pourtant les compteurs de débit n'en gardent qu'une empreinte HMAC.

   Le plugin offre `verifyOTP` (vérification à nous), qui permettrait d'enregistrer nous-mêmes une empreinte. Sinon, noter l'acceptation dans l'ADR 005. La page « Confidentialité » ne promet pas d'empreinte : elle reste juste dans les deux cas.
4. **Plafond général et déni de service (à l'architecte)** : la limite par adresse IP (50 par 24 h) égale le plafond général (50). Une seule adresse IP peut donc couper les codes WhatsApp de tout le site pendant 24 h, pour un coût de 50 codes au plus (≈ 12 DH). Par ailleurs, une demande vers l'étranger refusée par la part « étranger » consomme quand même une unité du plafond général (`checkSendLimits` compte le général avant la part étrangère). C'est conforme aux valeurs fixées par l'architecte, mais le risque mérite une décision avant 027-z : par exemple une limite par adresse IP sur 24 h bien en dessous du plafond, ou un plafond plus haut une fois Meta relevé.

Mineur :
5. `apps/web/src/server/whatsapp/auth-code-whatsapp-client.ts` : le faux WhatsApp garde en mémoire chaque message (numéro et code dans `sentMessages`), sans limite, pendant toute la vie du processus. C'est sans effet tant que l'interrupteur est éteint. À retirer au 027-z, ou à empêcher si `CLIENT_ACCOUNT_VISIBLE` est allumé en recette avant 027-z.
6. Les encadrés « pas de WhatsApp » et « envoi suspendu » proposent l'e-mail, qui n'arrive qu'au 027-d (point 3 du développeur). À valider par le PO à la recette, ou à faire passer avant 027-z.
7. Hors périmètre, **BUG-019** : l'effacement d'un compte (036) cherche les codes sous l'identifiant « numéro » et non `phone-number-otp-<numéro>`. Sans conséquence réelle (5 minutes, purge quotidienne), à reprendre au 027-c.

### Petites corrections faites par la QA (commit séparé)
- `apps/web/src/auth/client-return-path.ts` : `?retour=/mes-rendez-vous/%2e%2e/pro` était accepté. Le navigateur le lit comme `/pro` : on reste sur le site, mais la règle « C7 seulement » était contournée. Toute forme `%2e` est désormais refusée, et deux cas ont été ajoutés au test.

### Tests ajoutés par la QA
- `whatsapp-code.int.test.ts`, bloc « contournements (revue + QA) » :
  - même numéro écrit sous cinq formes → un seul compteur ;
  - 20 envois en parallèle → 3 codes ;
  - 15 numéros en parallèle depuis une même adresse IP → 10 codes ;
  - 30 codes faux en parallèle → compteur ≤ 3 ;
  - code rejoué après usage → refusé, une seule session ;
  - code d'un numéro refusé pour un autre ;
  - Better Auth refuse un numéro qui n'est pas au format E.164.
- `compte-client-connexion.spec.ts` (CA4) : `/api/pro/agenda` → 401 pour un compte seulement client.

### Contre-épreuves
- Clé des compteurs « par numéro » rendue propre à l'adresse IP (`whatsapp-code-flow.ts`) → 3 échecs : cinq formes, envois en parallèle, test unitaire existant. Annulée, `git diff` vide sur le fichier.
- Garde `isClientOnlyAccount` retirée de `readContext` et de `readReadyProForApi` (`pro-guard.ts`) → l'e2e CA4 échoue (« Received: …/pro/profil »). Annulée, e2e relancé vert.
- Contrôle du chemin retiré dans `safeClientReturnPath` → 7 échecs. Annulé.

### Contre-vérification (19/12/2026, après les corrections `cb2705e` et `5a50a2d`) : **verte**
- Bloquant 1 et point 2 corrigés : à 320 px avec la police à 200 %, les 6 chiffres tiennent dans le champ et le point reste avec le numéro (nouvelles captures fr et ar ; e2e qui mesure le défilement du champ et la ligne du point).
- Point 3 : le numéro est rangé sous empreinte HMAC (`verification-identifier.ts`, option `verification.storeIdentifier` de Better Auth pour `phone-number-otp-` et `phone-number-reset-`). J'ai lu Better Auth 1.7.30 : l'empreinte est appliquée par toutes les fonctions de la table (création, lecture, retrait atomique, réservation, mise à jour, suppression). Elle vaut donc pour l'envoi, la vérification, la réécriture après un code faux et le nouveau code. La purge (037) trie par date d'expiration et n'est pas touchée. Après un parcours complet (envoi, nouveau code, bon code) et après 30 codes faux, aucune ligne de `Verification` ne contient le numéro. J'ai ajouté une vérification dans le test des codes faux en parallèle.
- Point 4 : limite IP à 15 par 24 h. L'ordre est IP, numéro, part « étranger », plafond général ; le premier refus arrête la suite, et un refus « étranger » ne consomme plus le plafond général.
- Contre-épreuves :
  - empreinte retirée de `auth.ts` → 3 échecs en intégration, dont « aucune ligne ne porte le numéro » ;
  - plafond général consommé avant un refus « étranger » → le test unitaire échoue.

  Les deux ont été annulées.
- `pnpm check` vert (domain 563, web 941, autres inchangés).
- E2E (port 3751) : `compte-client-connexion` 53 réussis et 3 sautés ; `pro-connexion` 116 réussis, 4 sautés (test BUG-020 désactivé).
- Le champ du code de P1 (`login-form.tsx`) a bien le même défaut : le texte défile de 60 px, constaté sur les 4 projets. Il est ouvert en **BUG-020**, avec un test reproducteur désactivé (`test.fixme`), sans correction.
- BUG-019 mis à jour : l'effacement devra calculer l'empreinte de l'identifiant.

### Non vérifié
- **Non vérifié sur l'appareil** du porteur (téléphone Android) ; aucun vrai envoi WhatsApp (faux jusqu'au 027-z).
- Lecteur d'écran réel ; relecture de l'arabe par une personne de langue maternelle (exigée avant la fusion par la fiche).
- Captures pas encore validées par le porteur.

## Recette PO (19/12/2026)

**Verdict : accepté avec réserves.** Recette **sur dossier** : lecture de la fiche (réalisation, revue + QA, décisions de l'architecte), des fichiers de textes `packages/i18n/src/messages/{fr,ar}/{authCode,clientLogin}.json` et des 24 captures (fr et ar ; téléphone, ordinateur, 320 px à 200 %). **Non vérifié sur l'appareil de test** (téléphone Android du porteur). Captures validées par le porteur le 19/12.

1. **Textes : conformes.** Les 42 clés `authCode.*` et les 5 clés `clientLogin.*` sont identiques à la fiche, en français et en arabe, mot pour mot. Espaces insécables conformes (U+00A0 avant « : », U+202F avant « ? » en français ; « ؟ » en arabe) ; `+212` isolé de gauche à droite dans `clientLogin.phoneHint` en arabe. À l'écran (captures) : titre, intro, aide du champ, bouton, `emptyPhone`, `title`, `sentToPhone` (numéro d'un seul tenant, point gardé avec lui, à la bonne place en arabe), `label`, `hintWhatsApp`, `submit`, `resend`, `changePhone`, `wrongCode`, pied de page « Confidentialité » et « Espace professionnel » : conformes, vouvoiement partout, une seule action pleine par écran. Le lien « Le code n'arrive pas ? Recevez-le par e-mail » est absent du second temps : normal, il arrive au 027-d.
2. **Encadrés « pas de WhatsApp » et « envoi suspendu » qui proposent l'e-mail : acceptable**, aux conditions suivantes. Le client ne les lira jamais avant que l'e-mail existe : l'écran est caché (`CLIENT_ACCOUNT_VISIBLE` éteint) jusqu'au 027-z, qui vient après le 027-d. Une variante provisoire sans e-mail serait un texte de plus à relire en arabe, puis à retirer, sans aucun utilisateur. Conditions :
   - `CLIENT_ACCOUNT_VISIBLE` reste éteint **partout où un vrai client peut arriver**, recette Render comprise, tant que le 027-d n'est pas fusionné. Si le porteur veut l'allumer en recette pour essayer C6 avant, il sait que ces deux messages promettent un e-mail qui n'existe pas encore ;
   - le 027-d branche le lien (report fait dans sa partie « Décisions ») ; la recette du 027-z vérifie les trois liens vers l'e-mail.
3. **Report dans les autres fiches** (fait ce jour) : 040-a, partie « Décisions » (limite IP sur 24 h = 15, ordre des contrôles) ; 027-d, partie « Décisions » (lien vers l'e-mail dans les deux encadrés et sous « Le code n'arrive pas ? »). Registre `docs/sources.md` : S-068 mis à jour (15 / 24 h par adresse IP, plafond général 50 / 24 h dont 10 vers l'étranger ; l'ancienne ligne disait 10 par heure et 300).

**Réserves** (aucune ne bloque la fusion dans `develop`, l'écran restant caché) :
- R1 — **Arabe** : relecture par une personne de langue maternelle exigée par la fiche **avant la fusion**. Le PO ne la remplace pas. Si le porteur l'accepte, elle peut être faite d'un coup pour tout le jeu `authCode.*` avant le 027-z (qui ouvre l'écran) : c'est la question posée au chef de projet ci-dessous. Sans cette décision, la règle de la fiche s'applique.
- R2 — **Essai sur le téléphone du porteur** : à faire au 027-z, avec un vrai code WhatsApp (passage de WhatsApp au navigateur, bouton « Copier le code »). Pas de nouveau ticket : déjà dans le périmètre du 027-z.
- R3 — **Champ du code de P1** à 320 px et 200 % : même défaut, déjà ouvert en **BUG-020** par la QA. Pas de nouveau ticket.

Question pour le porteur (par le chef de projet) : la relecture de l'arabe par une personne de langue maternelle peut-elle se faire une seule fois pour tout le jeu `authCode.*`, avant l'ouverture de l'écran (027-z), plutôt qu'avant la fusion du 027-a ? Recommandation : oui, l'écran étant caché d'ici là. Proposition par défaut : oui.

## PR
