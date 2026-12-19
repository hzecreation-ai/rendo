# Ticket 027-a — Connexion du client par code WhatsApp (écran C6)

- **Statut** : en cours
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

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
