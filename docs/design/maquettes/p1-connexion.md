# Maquette — P1 Connexion et inscription du professionnel (tickets 008 et 013)

*Version 1 du 2026-12-14, rédigée par le designer. Statut : **à valider par le porteur**. Textes : à relire par le product-owner ; **l'arabe est à faire relire par un locuteur natif**.*
*Planche : `p1-connexion.html`. Sources : tickets 008, 012, 013 ; `architecture.md` 7.0 et 7.2 ; ADR 005 et 007 ; `identite-du-produit.md` (piste « Carnet ») ; décisions 17.7, 19, 21, 22.*

---

## 1. Problème
Un professionnel arrive de la page de présentation (ou revient après plusieurs semaines). Il veut entrer dans son espace **sans mot de passe ni SMS** (décision 17.7), sans se demander s'il doit « s'inscrire » ou « se connecter », et le plus vite possible : c'est le premier écran du parcours « prêt en deux minutes ».

## 2. Proposition
- **Une seule page** pour la première visite et le retour : « Première visite ou retour : le chemin est le même. » Le compte est créé à la première connexion, sans formulaire de plus.
- **Action principale : « Continuer avec Google »** (un geste, nom et adresse déjà connus). Ce bouton garde l'allure imposée par Google (fond blanc, bord gris, logo officiel), pas la couleur du produit.
- **En second : le code par e-mail**, en deux étapes sur la même page :
  1. l'adresse e-mail, puis « Recevoir un code par e-mail » ;
  2. le code à 6 chiffres dans **un seul champ** (pas six cases), puis « Continuer ».
- **Identité du produit** (« Carnet ») : sur ordinateur, à gauche une colonne crème avec le nom du produit, une phrase et le lien de langue ; à droite le formulaire sur fond blanc. Sur téléphone, seule la colonne du formulaire, avec le nom du produit et le lien de langue en haut.
- **Aucune mention des thèmes** (décision 21). Le thème « Argile » est donné d'office à la création du compte, sans texte.
- Pied de page : « Retour à l'accueil » et « Confidentialité » (lien ajouté par le ticket 037).

## 3. Justification
- Google en premier : c'est le plus court (aucun champ). Beaucoup de professionnels ont un compte Google sur leur téléphone Android.
- Un seul champ pour le code : il accepte le collage, la suggestion automatique du clavier (`autocomplete="one-time-code"`) et se lit d'un bloc au lecteur d'écran. Six cases séparées gênent le collage et le lecteur d'écran.
- Pas de validation automatique au 6ᵉ chiffre : un changement de page sans geste surprend, surtout avec un lecteur d'écran. Entrée suffit au clavier.
- **Le code dans l'objet de l'e-mail** (proposition, voir partie 9) : il se lit dans la notification du téléphone sans ouvrir l'e-mail ; c'est l'étape qui coûte le plus de temps.
- Avant le ticket 013 (ou si les clés Google manquent), le bouton Google n'existe pas : le code par e-mail devient alors le bouton principal plein (2d).

## 4. Action principale (une seule)
- Étape 1 : **Continuer avec Google** (sans Google : **Recevoir un code par e-mail**).
- Étape 2 : **Continuer** (valide le code). En secondaire, deux liens : « Recevoir un nouveau code », « Changer d'adresse e-mail ».
- Après réussite : première connexion → P2 « Votre profil » ; connexion suivante → agenda. Un professionnel déjà connecté qui ouvre P1 va directement dans son espace.

## 5. États

| État | Ce qu'on voit | Planche |
|---|---|---|
| Normal, étape 1 | Google, « ou », e-mail, bouton secondaire | 1a, 2a, 2c |
| Normal, étape 2 | Titre « Saisissez votre code », adresse rappelée, champ du code, « Continuer », deux liens | 1b, 2b |
| Sans Google (avant 013) | E-mail et bouton principal plein | 2d |
| Vide | Sans objet (aucune liste sur cette page) | — |
| Chargement | Bouton qui dit « Envoi du code… » ou « Connexion… », rond qui tourne, second appui sans effet | 3a |
| Adresse vide / incomplète | Message sous le champ ; focus remis dans le champ ; texte gardé | 3b |
| Code faux | Message sous le champ du code ; le code reste affiché pour être corrigé | 3c |
| Code expiré (5 min) / trop d'essais (3) | Encadré d'erreur ; l'action principale devient « Recevoir un nouveau code » | 3d |
| Nouveau code envoyé | Encadré de réussite au-dessus du champ | 3e |
| Refus ou annulation chez Google | Retour sur P1 avec un encadré qui propose aussi le code par e-mail | 3f |
| Envoi impossible / trop de demandes | Encadré d'erreur ; l'adresse reste saisie | 3g |
| Hors ligne | Encadré gris ; disparaît quand le réseau revient ; boutons actifs | 3h |
| Adresse très longue | L'adresse rappelée passe à la ligne n'importe où ; jamais coupée | 3i |
| Police à 200 % | Tout passe en colonne, la page défile, rien n'est coupé | 3j |
| 320 px, arabe | Idem, de droite à gauche ; l'adresse et le code restent de gauche à droite | 3k |

## 6. Clavier et lecteur d'écran
- Ordre : nom du produit (lien vers l'accueil) → lien de langue → titre → bouton Google → champ e-mail → « Recevoir un code » → pied de page. Étape 2 : champ du code → « Continuer » → « Recevoir un nouveau code » → « Changer d'adresse e-mail ».
- En passant à l'étape 2, le focus va dans le champ du code, et le titre « Saisissez votre code » est annoncé.
- Le séparateur « ou » est un texte simple (lu « ou »).
- Champ e-mail : `type="email"`, `autocomplete="email"`, `inputmode="email"`, `autocapitalize="off"`, `spellcheck="false"`, `dir="ltr"`.
- Champ du code : `inputmode="numeric"`, `autocomplete="one-time-code"`, `maxlength="6"`, `dir="ltr"`, aide reliée par `aria-describedby` ; espaces et tirets collés sont retirés.
- Erreurs : sous le champ (`aria-invalid`, `aria-describedby`) ou en encadré `role="alert"` ; réussite en `role="status"`.
- Le logo « G » du bouton Google est décoratif (`aria-hidden`) : le bouton se lit « Continuer avec Google ».

## 7. Identité, mode sombre, police, petit écran
- **Identité du produit** (`data-theme="brand"`) quelle que soit la session : jamais un thème de professionnel (ticket 032-b, CA3 et CA7).
- **Titres** en Fraunces (Noto Naskh Arabic en arabe) ; le reste dans la police du téléphone ou de l'ordinateur.
- **Mode sombre** : `color-scheme: light` ; rendu quand le téléphone assombrit la page à vérifier sur l'appareil.
- **Police à 200 % et 320 px** : une colonne ; sur ordinateur, la colonne crème passe au-dessus du formulaire sous 900 px de large (ou 56 em).

## 8. Le parcours P1 → P4 en moins de deux minutes : gestes et champs

Compté depuis l'appui sur « Créer votre compte » de la page de présentation jusqu'à l'affichage de P4 (le ticket 011, CA5, chronomètre à partir du premier appui sur P1 : retirer une ligne).

**Avec Google** (le plus court)

| # | Écran | Geste | Champ à remplir |
|---|---|---|---|
| 1 | Présentation | « Créer votre compte » | — |
| 2 | P1 | « Continuer avec Google » | — |
| 3 | Google | Choisir son compte | — |
| 4 | Google (1ʳᵉ fois seulement) | Accepter de partager nom et e-mail | — |
| 5 | P2 | « Continuer » | Nom **déjà rempli** par Google ; métier facultatif |
| 6 | P3 | Cocher une proposition (par ex. « En semaine, en journée ») | — |
| 7 | P3 | « Enregistrer » | — |
| | P4 | Lien affiché | |

**7 gestes, aucun champ obligatoire à taper.** Estimation : 35 à 60 secondes, lecture comprise.

**Avec le code par e-mail**

| # | Écran | Geste | Champ à remplir |
|---|---|---|---|
| 1 | Présentation | « Créer votre compte » | — |
| 2 | P1 | Toucher le champ | Adresse e-mail (souvent proposée par le téléphone) |
| 3 | P1 | « Recevoir un code par e-mail » | — |
| 4 | Boîte e-mail | Lire le code dans la notification ou l'e-mail | — |
| 5 | P1 | Revenir, toucher le champ | Code à 6 chiffres |
| 6 | P1 | « Continuer » | — |
| 7 | P2 | Toucher le champ | Nom affiché ; métier facultatif |
| 8 | P2 | « Continuer » | — |
| 9 | P3 | Cocher une proposition | — |
| 10 | P3 | « Enregistrer » | — |
| | P4 | Lien affiché | |

**10 gestes, 3 champs** (adresse, code, nom). Estimation : 70 à 110 secondes, **si l'e-mail arrive en moins de 30 secondes**. C'est le point fragile : un e-mail lent ou rangé dans les indésirables peut faire dépasser deux minutes. D'où le code dans l'objet de l'e-mail et la phrase « Pensez à regarder dans vos courriers indésirables ».

Ces estimations sont des calculs, pas des mesures : le vrai chronométrage est fait par le porteur ou un proche sur la recette (ticket 011, CA5).

**Mise à jour du 2026-12-15 (décision 34)** : P2 demande aussi le numéro WhatsApp. Avec Google : **8 gestes, 1 champ** (le numéro), 45 à 75 secondes ; avec le code par e-mail : **11 gestes, 4 champs**, 80 à 125 secondes, à la limite des deux minutes si l'e-mail tarde. Détail : `p2-votre-profil.md`, partie 11. P1 lui-même ne change pas.

## 9. Points pour l'équipe
- **Code dans l'objet de l'e-mail** (« Votre code de connexion : 482915 ») : proposition pour gagner du temps ; à valider par le PO et l'architecte (le code est déjà dans le corps de l'e-mail ; pas de risque en plus).
- **Libellé de `proLogin.validate`** : « Continuer » plutôt que « Valider » (règle de `principes.md` : jamais « Valider »).
- **Clés** : les tickets utilisent `proLogin.*` ; `identite-du-produit.md` utilisait `pro.login.*` pour les mêmes textes. Je suis les tickets.
- **Texte arabe du bouton Google** : à vérifier dans les règles de marque de Google (le libellé traduit est imposé par Google).
- **Logo Google** : la planche montre un « G » simplifié ; le produit utilisera le logo officiel, selon les règles de Google.

## 10. Critères d'acceptation (pour le développeur)
1. P1 est à `/pro/connexion` et porte `data-theme="brand"` avec ou sans session ; aucun nom de thème ni clé `proTheme.*` n'y figure (`fr` et `ar`).
2. Étape 1 : un seul bouton plein ou mis en avant : « Continuer avec Google » (allure Google) si les clés existent ; sinon « Recevoir un code par e-mail » en bouton principal plein.
3. Après « Recevoir un code » réussi, l'étape 2 s'affiche sur la même adresse, le focus est dans le champ du code, l'adresse saisie est rappelée, isolée de gauche à droite.
4. Le champ du code accepte le collage de « 482 915 » ou « 482-915 » et garde 482915.
5. Code faux : message sous le champ, `aria-invalid="true"`, le code reste affiché ; au 3ᵉ échec, le message « Trop d'essais… » remplace le champ et l'action principale devient « Recevoir un nouveau code ».
6. Code expiré (plus de 5 minutes) : message « Ce code a expiré… » et « Recevoir un nouveau code ».
7. Refus chez Google : retour sur P1 avec le message `proLogin.error.googleCancelled`.
8. Pendant un envoi, le bouton dit « Envoi du code… » ou « Connexion… », porte `aria-busy="true"`, et un second appui n'envoie rien.
9. Hors ligne : message `common.offline` ; il disparaît au retour du réseau ; le texte saisi est gardé.
10. Aucun texte technique (code d'erreur, nom de service) n'est affiché.
11. À 320 px et police à 200 %, en `fr` et `ar` : aucun défilement horizontal, aucun texte coupé, « Continuer » atteignable.
12. Au clavier seul, on va de l'arrivée sur P1 à P2 (e-mail puis code) sans souris ; le focus est visible partout.
13. axe : aucune violation critique ou sérieuse, `fr` et `ar`, téléphone et ordinateur.
14. Première connexion → P2 ; connexion suivante → agenda ; professionnel déjà connecté qui ouvre P1 → son espace.

## 11. Textes (pour relecture par le PO ; arabe à faire relire par un locuteur natif)

| Clé | Français | Arabe |
|---|---|---|
| `proLogin.sideTitle` *(nouvelle)* | Tous vos rendez-vous clients, en un seul endroit. | جميع مواعيد زبائنكم في مكان واحد. |
| `proLogin.sideText` *(nouvelle)* | Créez votre lien, partagez-le, et vos clients réservent. | أنشئوا رابطكم وشاركوه، ويحجز زبائنكم. |
| `proLogin.title` | Votre espace professionnel | فضاؤكم المهني |
| `proLogin.intro` *(nouvelle)* | Première visite ou retour : le chemin est le même. | زيارة أولى أو عودة: الطريق نفسه. |
| `proLogin.continueWithGoogle` | Continuer avec Google | المتابعة باستخدام Google *(à vérifier : libellé imposé par Google)* |
| `proLogin.orEmail` | ou | أو |
| `proLogin.emailLabel` | Votre adresse e-mail | بريدكم الإلكتروني |
| `proLogin.sendCode` | Recevoir un code par e-mail | تلقي رمز عبر البريد الإلكتروني |
| `proLogin.sending` *(nouvelle)* | Envoi du code… | جارٍ إرسال الرمز… |
| `proLogin.code.title` *(nouvelle)* | Saisissez votre code | أدخلوا الرمز |
| `proLogin.code.sentTo` *(nouvelle)* | Nous avons envoyé un code à 6 chiffres à {email}. | أرسلنا رمزًا من 6 أرقام إلى {email}. |
| `proLogin.codeLabel` | Code à 6 chiffres | الرمز المكوّن من 6 أرقام |
| `proLogin.code.hint` *(nouvelle)* | Il est valable 5 minutes. Pensez à regarder dans vos courriers indésirables. | الرمز صالح لمدة 5 دقائق. تحققوا أيضًا من الرسائل غير المرغوب فيها. |
| `proLogin.validate` | Continuer | متابعة |
| `proLogin.signingIn` *(nouvelle)* | Connexion… | جارٍ تسجيل الدخول… |
| `proLogin.resend` *(nouvelle)* | Recevoir un nouveau code | تلقي رمز جديد |
| `proLogin.resent` *(nouvelle)* | Nous vous avons envoyé un nouveau code. | أرسلنا إليكم رمزًا جديدًا. |
| `proLogin.changeEmail` *(nouvelle)* | Changer d'adresse e-mail | تغيير البريد الإلكتروني |
| `proLogin.error.emptyEmail` *(nouvelle)* | Saisissez votre adresse e-mail. | أدخلوا بريدكم الإلكتروني. |
| `proLogin.error.invalidEmail` | Cette adresse e-mail semble incomplète. Vérifiez-la. | يبدو أن هذا البريد الإلكتروني غير مكتمل. تحققوا منه. |
| `proLogin.error.emptyCode` *(nouvelle)* | Saisissez les 6 chiffres reçus par e-mail. | أدخلوا الأرقام الستة التي وصلتكم عبر البريد الإلكتروني. |
| `proLogin.error.wrongCode` | Ce code ne correspond pas. Vérifiez-le, puis réessayez. | هذا الرمز غير صحيح. تحققوا منه ثم أعيدوا المحاولة. |
| `proLogin.error.expiredCode` | Ce code a expiré. Demandez-en un nouveau. | انتهت صلاحية هذا الرمز. اطلبوا رمزًا جديدًا. |
| `proLogin.error.tooManyAttempts` | Trop d'essais avec ce code. Demandez-en un nouveau. | محاولات كثيرة بهذا الرمز. اطلبوا رمزًا جديدًا. |
| `proLogin.error.tooManyRequests` *(nouvelle)* | Trop de codes demandés. Réessayez dans quelques minutes. | طلبتم رموزًا كثيرة. أعيدوا المحاولة بعد بضع دقائق. |
| `proLogin.error.sendFailed` *(nouvelle, ticket 012)* | Le code n'a pas pu être envoyé. Réessayez dans un instant. | تعذّر إرسال الرمز. أعيدوا المحاولة بعد قليل. |
| `proLogin.error.googleCancelled` | La connexion avec Google n'a pas abouti. Réessayez, ou recevez un code par e-mail. | لم يكتمل تسجيل الدخول عبر Google. أعيدوا المحاولة، أو تلقوا رمزًا عبر البريد الإلكتروني. |
| `proLogin.backHome` *(nouvelle)* | Retour à l'accueil | العودة إلى الصفحة الرئيسية |
| `common.privacy` | Confidentialité | الخصوصية |
| `common.offline` | Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez. | يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة. |
| `email.loginCode.subject` | Votre code de connexion : {code} | رمز الدخول الخاص بكم: {code} |
| `email.loginCode.body` | Bonjour,<br>Voici votre code pour entrer dans votre espace {produit} : {code}<br>Il est valable 5 minutes.<br>Si vous n'avez rien demandé, ignorez ce message. | مرحبًا،<br>هذا هو رمز الدخول إلى فضائكم في {produit}: {code}<br>الرمز صالح لمدة 5 دقائق.<br>إذا لم تطلبوا أي شيء، تجاهلوا هذه الرسالة. |

Les clés *(nouvelle)* sont à ajouter aux tickets 008 ou 013 par le PO s'il les accepte. Pas de point d'exclamation ; vouvoiement partout.

## 12. Ce qui n'a pas pu être vérifié
- Les durées du parcours sont **estimées**, pas mesurées.
- Le libellé arabe officiel de Google.
- Le délai réel d'arrivée des e-mails (ticket 012).
- Rendu sur un vrai téléphone, police système au maximum, mode sombre forcé.
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-14 — création (designer).
- 2026-12-14 — nom du produit (designer) : « RDV Pro » remplacé par « Rendo » et l'adresse d'exemple par `rendo.ma` dans la maquette (décision 28) ; `{produit}` vaut « Rendo » dans l'e-mail du code.
