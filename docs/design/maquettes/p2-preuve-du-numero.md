# Maquette — P2 complétée : le code WhatsApp qui vérifie le numéro, et l'adresse e-mail (tickets 040-a et 040-b)

*Version 2 du 2026-12-19, rédigée par le designer. Statut : **validée par le porteur le 2026-12-19 (décision 54)**, puis retouchée d'après les avis du PO et de l'architecte (`docs/revues/2026-12-19-maquettes-etape-9-po.md`, `…-architecte.md`, fiche 040-a) : `phoneTakenMeanwhile` retiré, état 2c « codes suspendus, vous pouvez continuer », clés du code renvoyées au jeu commun `authCode.*`. Textes exacts : **fiches 040-a et 040-b** (elles font foi) ; arabe à faire relire.*
*Planche : `p2-preuve-du-numero.html`. Base validée : `p2-votre-profil.md` (étape 3, décision 38). Sources : tickets 040-a (CA1 à CA8), 040-b (CA3, CA4) ; décisions 33, 34, 38 ; avis du PO R3 à R7, R15 ; ADR 005 ; `principes.md` 1, 3.*

---

## 1. Problème
Depuis la décision 34, le numéro du professionnel sert à **se connecter** : il doit être **vérifié** par un code WhatsApp avant de compter. Et le professionnel qui est entré par WhatsApp doit donner une **adresse e-mail** (obligatoire). Tout cela dans la mise en route de « deux minutes » (règle 1), sans transformer P2 en formulaire administratif.

## 2. Proposition
### 2.1 Le code WhatsApp (040-a)
- Premier temps **inchangé** : nom, métier, numéro (« +212 » fixe), « Continuer ». Le nom et le métier sont **enregistrés à ce moment** (rien n'est perdu si le code tarde).
- Si le numéro est libre : un code part sur WhatsApp et **le même écran** passe au second temps, toujours « Étape 1 sur 2 : votre profil » :
  - titre **« Confirmez votre numéro »** ;
  - « Nous avons envoyé un code à 6 chiffres sur WhatsApp, au {phone}. » ;
  - champ du code, aide « Il est valable 5 minutes. Il arrive dans WhatsApp, de la part de Rendo. » ;
  - **« Continuer »** (seul bouton plein) ; liens « Recevoir un nouveau code », « Changer de numéro ».
- Bon code : numéro vérifié, passage à **« Vos créneaux »** (étape 2 sur 2).
- **Pas de repli par e-mail** ici : c'est ce numéro qu'il faut vérifier. Après un premier « nouveau code », la phrase « Le code n'arrive pas ? Vérifiez que ce numéro a WhatsApp, puis demandez un nouveau code. »
- **P2 rouvert** (depuis « Votre compte ») : le numéro vérifié est en **lecture seule** avec le mot « Vérifié » ; « Pour en changer : Réglages, puis « Connexion par WhatsApp ». »
- **Codes suspendus pour tout Rendo** (plafond général atteint, décision de l'architecte du 2026-12-19, 040-a CA7 bis) : le professionnel **n'est pas bloqué**. Aucun code ne part ; le numéro est enregistré comme « déclaré » (comme avant l'étape 9) ; à la place du second temps, un message d'information « L'envoi des codes WhatsApp est suspendu pour le moment. Continuez : nous vous demanderons ce code plus tard. » et le bouton plein **« Continuer »** (le même que sur P2), qui mène à « Vos créneaux ». Le numéro se prouve plus tard par le renvoi déjà prévu (point suivant), dès que les codes repartent. Les limites par numéro et par adresse IP restent bloquantes (`authCode.error.tooManyRequests`).
- **Comptes d'essai** (créés avant l'étape 9, numéro seulement « déclaré ») **et comptes passés par l'état « codes suspendus »** : renvoyés une fois sur P2 avec l'encadré « Confirmez votre numéro WhatsApp avec un code. Cela ne se fait qu'une fois. », sans « Étape 1 sur 2 », puis retour à la page demandée.

### 2.2 L'adresse e-mail (040-b)
- Professionnel entré par WhatsApp : sous le trait, à la place du numéro, **« Votre adresse e-mail »** (aide « Elle sert à vous connecter. Vos clients ne la voient pas. »), et dessous son numéro en lecture seule, « Vérifié ».
- « Continuer » → code e-mail sur le même écran : **« Confirmez votre adresse e-mail »**, « Changer d'adresse e-mail », « Recevoir un nouveau code » → « Vos créneaux ».
- L'adresse provisoire interne (`u-…@rendo.invalid`) n'est **jamais** affichée, ni ici ni ailleurs.

## 3. Justification
- **Même écran, second temps** (et non un écran de plus) : la barre de progression ne bouge pas, le professionnel garde le sentiment d'une seule étape ; décision 38 respectée.
- **Enregistrer nom et métier avant le code** : si WhatsApp tarde, rien n'est à retaper.
- **Lecture seule une fois vérifié** : changer un numéro de connexion se fait à un seul endroit, avec un code (P9), pour éviter qu'un numéro change par erreur.
- **« Vérifié » écrit en mot**, jamais la couleur seule.
- **Temps** : la preuve ajoute 20 à 40 secondes. Estimation : Google ≈ 70 à 105 s, e-mail ≈ 100 à 155 s, entrée par WhatsApp (avec l'adresse à vérifier) ≈ 110 à 160 s. Le dernier cas peut dépasser deux minutes : question au porteur (LISEZMOI, question 4), à chronométrer au ticket 040-z.

## 4. Action principale
**Continuer**, à chaque temps.

## 5. États
| État | Planche |
|---|---|
| Code WhatsApp, Argile fr / Nuit et safran ar / ordinateur | 1a, 1b, 1d |
| Compte d'essai à vérifier une fois (Encre) | 1c |
| Numéro déjà vérifié par un autre compte (avant le code) | 2a |
| Numéro pris entre-temps (après le code) : même message que 2a | 2b |
| Plafond général des codes atteint : numéro déclaré, « Continuer » | 2c |
| Nouveau code envoyé, le code n'arrive pas | 2d |
| Code faux, expiré, trop d'essais, trop de demandes, envoi impossible, hors ligne | mêmes que `c6-compte-client.html` §4 |
| Numéro vérifié en lecture seule | 3a |
| Entré par WhatsApp : adresse, code e-mail, adresse prise, arabe | 4a à 4d |
| Police à 200 %, 320 px arabe | 5a, 5b |

## 6. Clavier et lecteur d'écran
- Au passage au second temps, le focus va sur le titre « Confirmez votre numéro » (`tabindex="-1"`) ; « Changer de numéro » rend le focus au champ du numéro, valeur sélectionnée.
- Champ du code : `inputmode="numeric"`, `autocomplete="one-time-code"`, `maxlength="6"`, `dir="ltr"`.
- Numéro vérifié : texte, pas un champ désactivé (lu en entier, pas « grisé »).

## 7. Thème, mode sombre, police, petit écran
Thème du professionnel (Argile pour un nouveau compte) ; aperçu sur ordinateur inchangé (ne montre jamais le numéro ni l'adresse) ; `color-scheme: light` ; à 200 %, la barre du bas n'est plus fixe.

## 8. Critères d'acceptation (pour le développeur)
1. `PRO_WHATSAPP_LOGIN_VISIBLE` faux : P2 identique à l'étape 3 (le numéro reste « déclaré »).
2. Vrai : « Continuer » enregistre nom et métier, puis envoie un code au numéro (si libre) et affiche le second temps sur la même adresse ; « Étape 1 sur 2 » reste affiché.
3. Numéro vérifié par un autre compte : `proProfile.error.phoneTaken`, **aucun code envoyé** ; numéro seulement déclaré ailleurs : n'empêche pas (R6).
4. Bon code : numéro vérifié (`attachProvenPhone`), puis P3 ; pris entre-temps : même message `proProfile.error.phoneTaken` qu'avant le code, retour au premier temps, rien modifié (pas de message à part).
5. Codes : 6 chiffres, 5 min, 3 essais ; compteurs et plafond général communs (027-a, 040-a CA7) ; limites par numéro ou par adresse IP dépassées : `authCode.error.tooManyRequests`, rien d'écrit.
5 bis. Plafond général atteint (040-a CA7 bis) : aucun code envoyé, aucun `UsageEvent` ; numéro enregistré comme déclaré (`declaredPhoneE164`, après le contrôle « déjà pris » du ticket 009) ; message `proProfile.codesPausedContinue` (`role="status"`, focus dessus) et bouton plein « Continuer » (`proProfile.continue`, existant) vers P3 ou la page demandée ; dès que le plafond se libère, la page `/pro/…` suivante mène une fois sur P2 avec `proProfile.proveOnce` (point 7). Playwright : cet état en `fr` et `ar`.
6. P2 rouvert avec un numéro vérifié : pas de champ, `proProfile.phoneProven` ; aucune requête de code possible depuis P2.
7. Compte à numéro déclaré : redirigé une fois sur P2 (`proProfile.proveOnce`), puis vers la page demandée (040-a CA5).
8. Entré par WhatsApp : champ adresse obligatoire ; adresse prise → `proProfile.error.emailTaken`, aucun code ; bon code → `attachProvenEmail`, puis P3 ; aucune page n'affiche `@rendo.invalid` (test de recherche dans le rendu).
9. 320 px, 200 %, `fr`/`ar`, clavier seul, axe : comme `p2-votre-profil.md`.

## 9. Textes (proposition du designer, alignée sur les clés du PO ; **textes exacts dans les fiches 040-a et 040-b**, qui font foi ; arabe à faire relire)
| Clé | Français | Arabe |
|---|---|---|
| `authCode.confirmPhoneTitle` *(jeu commun, fiche 027-a)* | Confirmez votre numéro | أكّدوا رقمكم |
| `authCode.sentToPhone` | Nous avons envoyé un code à 6 chiffres sur WhatsApp, au {phone}. | أرسلنا رمزًا من 6 أرقام على واتساب إلى الرقم {phone}. |
| `authCode.hintWhatsApp` | Il est valable 5 minutes. Il arrive dans WhatsApp, de la part de Rendo. | الرمز صالح لمدة 5 دقائق. يصلكم على واتساب من روندو. |
| `authCode.notReceivedCheckPhone` | Le code n'arrive pas ? Vérifiez que ce numéro a WhatsApp, puis demandez un nouveau code. | لم يصلكم الرمز؟ تأكدوا من أن هذا الرقم يستعمل واتساب، ثم اطلبوا رمزًا جديدًا. |
| `authCode.changePhone` | Changer de numéro | تغيير الرقم |
| `proProfile.phoneVerified` | Vérifié | تم التحقق منه |
| `proProfile.phoneProven` | Pour en changer : Réglages, puis « Connexion par WhatsApp ». | لتغييره: الإعدادات، ثم «الدخول عبر واتساب». |
| `proProfile.proveOnce` | Confirmez votre numéro WhatsApp avec un code. Cela ne se fait qu'une fois. | أكّدوا رقمكم على واتساب برمز. يتم ذلك مرة واحدة فقط. |
| `proProfile.error.phoneTaken` *(existant, ticket 009 ; avant **et** après le code)* | Ce numéro est déjà utilisé par un autre compte. Vérifiez-le, ou indiquez-en un autre. | *(existant)* |
| `proProfile.codesPausedContinue` *(plafond général atteint, état 2c)* | L'envoi des codes WhatsApp est suspendu pour le moment. Continuez : nous vous demanderons ce code plus tard. | إرسال رموز واتساب متوقف حاليًا. تابعوا، وسنطلب منكم هذا الرمز لاحقًا. |
| `proProfile.continue` *(bouton de l'état 2c, existant)* | Continuer | *(existant)* |
| `authCode.emailLabel` *(040-b)* | Votre adresse e-mail | بريدكم الإلكتروني |
| `proProfile.emailHint` *(040-b)* | Elle sert à vous connecter. Vos clients ne la voient pas. | يُستعمل لتسجيل دخولكم. لا يراه زبائنكم. |
| `authCode.confirmEmailTitle` *(040-b)* | Confirmez votre adresse e-mail | أكّدوا بريدكم الإلكتروني |
| `authCode.changeEmail` *(040-b)* | Changer d'adresse e-mail | تغيير البريد الإلكتروني |
| `authCode.error.emailTaken` *(040-b)* | Cette adresse est déjà utilisée par un autre compte. Connectez-vous avec elle, ou indiquez-en une autre. | هذا البريد الإلكتروني مستعمل في حساب آخر. ادخلوا به أو أدخلوا بريدًا آخر. |
| Reste du code (jeu commun `authCode.*`, fiche 027-a, sans copie) | `sentToEmail`, `hintEmail`, `label`, `submit`, `checking`, `resend`, `resent`, `error.wrongCode`, `.expiredCode`, `.tooManyAttempts`, `.tooManyRequests`, `.sendFailed`, `.noWhatsAppNoAlt` | |

Retirés en version 2 : `proProfile.error.phoneTakenMeanwhile` (supprimé par le PO : même message que `phoneTaken`) ; `proProfile.error.codesPaused` (remplacé sur P2 par `proProfile.codesPausedContinue`, décision de l'architecte du 2026-12-19) ; les clés `proProfile.code.*`, `.changePhone`, `.emailCode.title`, `.changeEmail`, `.error.emailTaken` de la version 1, remplacées par le jeu commun `authCode.*`.

## 10. Points pour l'équipe
- **PO (tranché le 2026-12-19)** : `phoneTakenMeanwhile` supprimé ; `codesPausedContinue` retenu ; bouton « Continuer » existant.
- **Architecte (tranché le 2026-12-19)** : nom et métier enregistrés au premier « Continuer » ; « 3 essais » remis à zéro au nouveau code ; plafond général atteint → le professionnel continue avec un numéro déclaré, prouvé plus tard (040-a CA7 bis).

## 11. Non vérifié
Rendu sur un vrai téléphone ; temps réel de la mise en route ; arabe non relu.

## Historique
- 2026-12-19 — création (designer), étape 9.
- 2026-12-19 — version 2 (designer), après la validation du porteur (décision 54) et les avis du PO et de l'architecte : 2b avec le message `phoneTaken` (plus de `phoneTakenMeanwhile`) ; 2c refaite, « codes suspendus, vous pouvez continuer » (numéro déclaré, aucun code, bouton « Continuer », preuve plus tard) ; clés du code renvoyées au jeu commun `authCode.*`.
