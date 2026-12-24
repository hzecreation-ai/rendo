# Maquette — P1 complétée : se connecter par un code WhatsApp (ticket 040-b)

*Version 2 du 2026-12-19, rédigée par le designer. Statut : **validée par le porteur le 2026-12-19 (décision 54)** ; version 2 : clés renvoyées au jeu commun `authCode.*` (avis du PO). Textes exacts : **fiche 040-b** (elle fait foi) ; arabe à faire relire.*
*Planche : `p1-connexion-whatsapp.html`. Base validée : `p1-connexion.md` (étape 3, puis code par e-mail). Sources : tickets 040 (parent), 040-b (CA1 à CA6), 040-a (compteurs, modèle `code_connexion`) ; décisions 21, 33, 34 ; avis du PO R1 à R6, R11, R12 ; ADR 005 ; `principes.md` 1, 3, 5.*

---

## 1. Problème
Le professionnel doit pouvoir entrer **par un code reçu sur WhatsApp** (décision 33), à côté de Google et du code par e-mail, notamment s'il n'a pas accès à sa boîte e-mail en dehors du bureau. P1 ne doit pas devenir un écran à trois boutons pleins, et doit rester sans parler des thèmes (décision 21).

## 2. Proposition
- P1 **inchangée** dans sa forme : identité du produit, colonne de présentation sur ordinateur, « Continuer avec Google » en premier, puis le séparateur « ou ».
- Sous le séparateur, **un seul formulaire de code à la fois** :
  - **e-mail par défaut** (comme aujourd'hui) ; sous son bouton, le lien **« Recevoir plutôt un code sur WhatsApp »** ;
  - mode WhatsApp : **« Votre numéro WhatsApp »**, préfixe **« +212 » fixe** (le professionnel a un mobile marocain, décision 34), aide « Un mobile marocain, qui commence par 06 ou 07. », bouton à contour **« Recevoir un code sur WhatsApp »**, lien **« Recevoir plutôt un code par e-mail »**.
- Second temps : « Saisissez votre code », « Nous avons envoyé un code à 6 chiffres sur WhatsApp, au {phone}. », aide « Il est valable 5 minutes. Il arrive dans WhatsApp, de la part de Rendo. », « Continuer » ; liens « Recevoir un nouveau code », « Changer de numéro », « Le code n'arrive pas ? Recevez-le par e-mail ». Jamais de SMS.
- **Numéro inconnu** : le compte est **créé** (comme avec une nouvelle adresse) ; P2 demandera ensuite l'adresse e-mail (voir `p2-preuve-du-numero.md`, partie 4). Numéro connu : ouvre le compte qui l'a **vérifié**.
- Sans Google (interrupteur faux, cas 2d) : le bouton du code devient plein.

## 3. Justification
- **E-mail par défaut** : la plupart des professionnels sont au bureau, sur ordinateur, avec leur messagerie ouverte ; et un numéro de connexion n'existe qu'après la preuve sur P2. WhatsApp est le second chemin, à un geste.
- **« +212 » fixe** (contrairement au client) : décision 34 ; une erreur claire pour un fixe ou un numéro étranger vaut mieux qu'un code qui n'arrive pas.
- **Bouton à contour** : Google reste le seul bouton plein, comme la P1 validée.
- **Mêmes mots que C6** pour le code : un seul jeu de textes.

## 4. Action principale
Inchangée : **Continuer avec Google** ; dans le second temps, **Continuer**.

## 5. États
| État | Planche |
|---|---|
| E-mail par défaut avec le nouveau lien (ordinateur) | 1a |
| Mode WhatsApp, ordinateur fr / téléphone fr / téléphone ar | 1b, 2a, 2c |
| Code WhatsApp, ordinateur ar / téléphone fr | 1c, 2b |
| Sans Google | 2d |
| Numéro vide, incomplet, fixe ou étranger, sans WhatsApp, envoi en cours | 3a à 3e |
| Code faux, expiré, trop d'essais, trop de demandes, envoi impossible, hors ligne | mêmes que `p1-connexion.html` et `c6-compte-client.html` §4 |
| Police à 200 % | 3f |

## 6. Clavier et lecteur d'écran
- Bascule par un `button` ; focus dans le nouveau champ ; annonce `aria-live` « Code sur WhatsApp ».
- Champ : `type="tel"`, `inputmode="tel"`, `autocomplete="tel-national"`, `dir="ltr"` ; « +212 », affiché devant le champ, est **caché au lecteur d'écran** (`aria-hidden`) : l'étiquette (« Votre numéro WhatsApp ») et l'aide `proLogin.phoneHint` (« Un mobile marocain, qui commence par 06 ou 07. »), reliée au champ, suffisent.
- Le reste comme `p1-connexion.md` partie 6.

## 7. Identité, mode sombre, police, petit écran
Identité du produit ; `color-scheme: light` ; à 200 % et à 320 px, une colonne, préfixe et champ sur la même ligne (le préfixe est court).

## 8. Critères d'acceptation (pour le développeur)
1. Avec `PRO_WHATSAPP_LOGIN_VISIBLE` faux : P1 identique à aujourd'hui.
2. Avec vrai : e-mail par défaut ; le lien bascule sans recharger ; jamais deux formulaires ni deux boutons pleins.
3. Numéro : 9 chiffres après « +212 », commençant par 6 ou 7 (un « 0 » de tête tapé est accepté et retiré) ; sinon `proProfile.error.notMoroccanMobile` ou `.invalidPhone`, aucun code envoyé.
4. Code : 6 chiffres, 5 min, 3 essais ; compteurs communs avec 040-a et 027-a.
5. Numéro vérifié par un compte → ce compte ; numéro inconnu → nouveau compte puis P2 (qui demande l'adresse) ; un numéro seulement déclaré n'ouvre **aucun** compte existant (R5, test).
6. Aucun SMS ; aucune mention des thèmes.
7. Clavier seul, 320 px, 200 %, `fr`/`ar`, axe : comme `p1-connexion.md`.

## 9. Textes (proposition du designer, alignée sur les clés du PO ; **textes exacts dans la fiche 040-b**, qui fait foi ; arabe à faire relire)
| Clé | Français | Arabe |
|---|---|---|
| `authCode.useWhatsApp` *(jeu commun, fiche 027-a)* | Recevoir plutôt un code sur WhatsApp | تلقي رمز على واتساب بدلًا من ذلك |
| `authCode.useEmail` | Recevoir plutôt un code par e-mail | تلقي رمز عبر البريد الإلكتروني بدلًا من ذلك |
| `authCode.phoneLabel` | Votre numéro WhatsApp | رقمكم على واتساب |
| `proLogin.phoneHint` *(propre à P1)* | Un mobile marocain, qui commence par 06 ou 07. | رقم هاتف محمول مغربي يبدأ بـ 06 أو 07. |
| `authCode.sendWhatsApp` | Recevoir un code sur WhatsApp | تلقي رمز على واتساب |
| `authCode.sentToPhone` | Nous avons envoyé un code à 6 chiffres sur WhatsApp, au {phone}. | أرسلنا رمزًا من 6 أرقام على واتساب إلى الرقم {phone}. |
| `authCode.hintWhatsApp` | Il est valable 5 minutes. Il arrive dans WhatsApp, de la part de Rendo. | الرمز صالح لمدة 5 دقائق. يصلكم على واتساب من روندو. |
| `authCode.changePhone` | Changer de numéro | تغيير الرقم |
| `authCode.notReceivedUseEmail` | Le code n'arrive pas ? Recevez-le par e-mail | لم يصلكم الرمز؟ تلقوه عبر البريد الإلكتروني |
| `authCode.error.emptyPhone` | Indiquez votre numéro WhatsApp. | أدخلوا رقمكم على واتساب. |
| `proProfile.error.invalidPhone`, `.notMoroccanMobile` | *(existants)* | *(existants)* |
| `authCode.error.noWhatsApp` | Ce numéro ne semble pas avoir WhatsApp. Vérifiez-le, ou recevez plutôt un code par e-mail. | يبدو أن هذا الرقم لا يستعمل واتساب. تحققوا منه، أو تلقوا رمزًا عبر البريد الإلكتروني. |
| Reste du code, e-mail compris (jeu commun, sans copie) | `switchedToWhatsApp`, `switchedToEmail`, `sendEmail`, `title`, `sentToEmail`, `hintEmail`, `label`, `submit`, `signingIn`, `resend`, `resent`, `changeEmail`, `error.emptyEmail`, `.invalidEmail`, `.emptyCode`, `.wrongCode`, `.expiredCode`, `.tooManyAttempts`, `.tooManyRequests`, `.sendFailed`, `.codesPausedUseEmail` | |

Les clés `proLogin.*` du code de la version 1 (et celles du ticket 008 : `sendCode`, `code.*`, `codeLabel`, `validate`, `error.*`…) sont remplacées par le jeu commun `authCode.*` au ticket 040-b.

## 10. Points pour l'équipe
- **PO (tranché le 2026-12-19)** : jeu commun `authCode.*` (fiche 027-a) ; modèle Meta `code_connexion` (S-067).
- **Architecte** : un numéro seulement « déclaré » par un compte existant, tapé sur P1 → nouveau compte ? (R5 : rien ne se rattache par un numéro non prouvé ; mais la création échouera ensuite sur P2 si l'autre compte le prouve d'abord). Proposition : créer le compte et laisser la preuve trancher, comme écrit dans 040-b.

## 11. Non vérifié
Rendu sur un vrai téléphone ; arabe non relu ; texte imposé par Meta.

## Historique
- 2026-12-19 — création (designer), étape 9.
- 2026-12-19 — version 2 (designer) : clés du code remplacées par le jeu commun `authCode.*` (planche inchangée).
- 2026-12-24 — partie 6 (ticket 040-y, recette PO du 040-b) : « +212 » caché au lecteur d'écran, l'étiquette et l'aide suffisent (planche inchangée).
