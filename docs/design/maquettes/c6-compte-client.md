# Maquette — C6 Compte client : connexion ou création (tickets 027-a et 027-d)

*Version 3 du 2026-12-23, rédigée par le designer. Statut : parties 1 à 11 **validées par le porteur le 2026-12-19 (décision 54)** ; **partie 12 (bloc « Continuer avec Google », décision 56, ticket 027-g) validée par le porteur le 2026-12-23**, planche parties 6 et 7. Textes exacts : **fiches 027-a, 027-d et 027-g** (elles font foi) ; l'arabe est à faire relire par un locuteur natif (décision 55).*
*Planche : `c6-compte-client.html`. Sources : tickets 027 (fiche parent), 027-a (CA1 à CA8, décisions de l'architecte), 027-d (CA1, CA2, CA7) ; décisions 17.7, 25, 26, 33, 34, 35 ; avis du PO `docs/revues/2026-12-15-decision-34-identifiants-po.md` (R0, R9, R11, R12) ; `architecture.md` 7.1 (C6) ; ADR 005, 007 ; `themes.md` partie 5 ; `principes.md` 1, 3, 4, 5, 7 ; maquettes P1 (même mécanique de code) et C2 (règle du numéro du client).*

---

## 1. Problème
Un client a réservé chez un ou plusieurs professionnels. Il veut **retrouver tous ses rendez-vous en un seul endroit**, sans mot de passe ni SMS (décision 17.7). Il est sur son téléphone, souvent dans le navigateur ouvert depuis WhatsApp. Il ne sait pas s'il a déjà un compte : « créer » et « se connecter » doivent être le même chemin. Il peut vivre à l'étranger (numéro non marocain). Il peut préférer l'e-mail (décision 34), mais ses rendez-vous sont liés au **numéro WhatsApp donné en réservant** : il doit le savoir avant de choisir.

## 2. Proposition
- **Identité du produit** (« Carnet », crème et prune, `data-theme="brand"`) : C6 est commun à plusieurs professionnels, aucun thème n'est « le bon » (`themes.md` partie 5, ADR 007, confirmé par la fiche 027 le 2026-12-14). En-tête : logo Rendo (lien vers la page de présentation) et lien de langue.
- Titre **« Retrouvez tous vos rendez-vous »** et une phrase : « Ceux réservés avec votre numéro WhatsApp, chez tous vos professionnels. Première visite ou retour : le chemin est le même. »
- **Un seul formulaire de code visible à la fois** (027-d, CA1) :
  - **WhatsApp d'abord** : « Votre numéro WhatsApp », champ avec « +212 » **déjà écrit et modifiable** (règle du client, ticket 015 : numéro marocain ou étranger), aide « Celui que vous avez donné en réservant. Numéro étranger : remplacez +212 par l'indicatif de votre pays. », bouton plein **« Recevoir un code sur WhatsApp »**.
  - Lien **« Recevoir plutôt un code par e-mail »** : remplace le champ et son bouton par « Votre adresse e-mail » et **« Recevoir un code par e-mail »**, avec l'aide « Vos rendez-vous s'afficheront quand vous aurez ajouté votre numéro WhatsApp. » et le lien de retour « Recevoir plutôt un code sur WhatsApp ».
- **Second temps, même adresse** : « Saisissez votre code », rappel de l'endroit où il est parti, **un seul champ** de 6 chiffres, « Continuer ». En secondaire : « Recevoir un nouveau code », « Changer de numéro » (ou « Changer d'adresse e-mail »), et pour WhatsApp seulement « Le code n'arrive pas ? Recevez-le par e-mail » (**pas de SMS**, jamais).
- **Après le bon code** : C7 « Vos rendez-vous » (ou la page demandée au départ, par exemple depuis un lien « Mes rendez-vous »). Un client déjà connecté qui ouvre `/connexion` va directement sur C7.
- **Pied de page** : « Confidentialité » et « Espace professionnel » (lien discret vers P1, pour un professionnel arrivé ici par erreur ; voir partie 10).
- **Sur ordinateur** : la même colonne, dans une carte centrée sur le fond crème. Pas de grande colonne de présentation comme P1 : cette page n'a rien à vendre.

## 3. Justification
- **WhatsApp d'abord** (PO, R9) : les rendez-vous sont reliés au numéro **prouvé** (027-a CA3) ; un client qui entre par WhatsApp voit aussitôt tous ses rendez-vous. Par e-mail, il lui faudra encore ajouter son numéro (C7).
- **Prévenir dès C6** que l'e-mail seul ne montre pas les rendez-vous : sinon le client découvre une page vide sur C7 et croit à une panne (décision 35.3).
- **« +212 » modifiable** (et non fixe comme pour le professionnel) : le client peut avoir un numéro étranger (décision 35.2, R12). Même champ que C2, qu'il a déjà rempli en réservant : le téléphone le propose souvent tout seul.
- **Un seul champ pour le code**, pas de validation automatique, `autocomplete="one-time-code"` : mêmes raisons que P1 (collage, lecteur d'écran, pas de changement de page sans geste). Le message WhatsApp d'authentification porte un bouton « Copier le code » (modèle Meta, voir partie 10) : le client copie dans WhatsApp, revient, colle.
- **« Continuer » et non « Valider »** (l'architecture écrit « Valider ») : règle de `principes.md` (jamais « Valider »), comme `proLogin.validate`.
- **Mêmes messages d'erreur que P1** pour les mêmes situations : un seul jeu de textes à relire, un seul comportement.

## 4. Action principale (une seule)
- Premier temps : **Recevoir un code sur WhatsApp** (ou **Recevoir un code par e-mail** après la bascule).
- Second temps : **Continuer**.
- Code expiré ou trop d'essais : **Recevoir un nouveau code** devient l'action principale (le champ disparaît).

## 5. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Arrivée (WhatsApp) | Titre, phrase, numéro avec « +212 », bouton plein, lien e-mail | 1a, 2a (ar), 3a (ordinateur) |
| Bascule vers l'e-mail | Le champ du numéro est remplacé ; aide « vos rendez-vous s'afficheront… » ; focus dans le champ, annoncé | 1c |
| Code WhatsApp | « Saisissez votre code », numéro rappelé, champ, « Continuer », trois liens | 1b, 2b (ar), 3b (ordinateur ar, numéro étranger) |
| Code e-mail | Adresse rappelée, aide « courriers indésirables », deux liens | 1d |
| Venant de C3 | Numéro de la réservation déjà écrit (voir `c3-proposition-compte.md`) | comme 2a |
| Envoi en cours | « Envoi du code… », rond qui tourne, `aria-busy`, second appui sans effet | 4a |
| Numéro vide / invalide | Message sous le champ, saisie gardée | 4b |
| Code faux (1ᵉʳ, 2ᵉ essai) | Message sous le champ, code gardé | 4c |
| Trop d'essais (3) / code expiré (5 min) | Encadré ; « Recevoir un nouveau code » devient l'action principale | 4d |
| Nouveau code envoyé | Encadré vert « Utilisez le dernier reçu » | 4e |
| Trop de codes demandés | Encadré ; le lien e-mail reste proposé | 4f |
| Numéro sans WhatsApp | Encadré qui propose l'e-mail | 4g |
| Envoi impossible | Encadré « Réessayez dans un instant » | 4h |
| Hors ligne | Encadré gris, saisie gardée, disparaît au retour du réseau | 4i |
| Adresse incomplète | Message sous le champ | 4j |
| Adresse très longue | Passe à la ligne n'importe où, jamais « … » | 4k |
| Client déjà connecté | Redirigé vers C7 | — |
| Professionnel connecté (même compte possible, fiche 027) | C6 ouvre le **compte client** de ce même utilisateur ; les deux usages restent séparés | — |
| Vide | Sans objet (aucune liste) | — |
| Police à 200 % | Une colonne, en-tête sur deux lignes, rien de coupé | 5a |
| 320 px, arabe, numéro étranger | Rien ne déborde ; numéro de gauche à droite | 5b |

## 6. Clavier et lecteur d'écran
- Ordre : logo → lien de langue → titre (`h1`) → phrase → champ → bouton → lien « Recevoir plutôt un code par… » → pied de page.
- **Bascule** WhatsApp ↔ e-mail : un `button` (pas un lien) ; après l'appui, le focus va dans le nouveau champ et une zone `aria-live="polite"` annonce « Code par e-mail » (ou « Code sur WhatsApp ») ; la saisie de l'autre champ est gardée en mémoire si l'on revient.
- Second temps : focus sur le titre « Saisissez votre code » (`tabindex="-1"`), puis champ → « Continuer » → liens.
- Champ du numéro : `type="tel"`, `inputmode="tel"`, `autocomplete="tel"`, `dir="ltr"`. Champ de l'adresse : `type="email"`, `autocomplete="email"`, `autocapitalize="off"`, `spellcheck="false"`, `dir="ltr"`. Champ du code : `inputmode="numeric"`, `autocomplete="one-time-code"`, `maxlength="6"`, `dir="ltr"`, aide reliée par `aria-describedby`.
- Erreurs : sous le champ (`aria-invalid`, `aria-describedby`) ou encadré `role="alert"` ; réussite `role="status"`.
- Langue : `lang`/`dir` sur `html` ; « Rendo » et le numéro dans `<bdi>`.
- Titre de l'onglet : « Connexion · Rendo » (`clientLogin.pageTitle`, retouché par le PO pour ne pas se confondre avec C7).

## 7. Identité, mode sombre, police, petit écran
- **Identité du produit** avec ou sans session (`data-theme="brand"`) : jamais un thème de professionnel, même si le client arrive depuis C3 ou C4 d'un professionnel (test « pas de thème de professionnel », 027-a).
- Titres en Fraunces (Noto Naskh Arabic en arabe) ; le reste dans la police du système. Contrastes : ceux de l'identité (`identite-du-produit.md`), texte 14,7:1, bouton 10,7:1, bords de champ 3,6:1 sur blanc.
- **Mode sombre** : `color-scheme: light` ; rendu quand le téléphone assombrit la page à vérifier sur l'appareil.
- **Police à 200 % / 320 px** : une colonne ; la carte d'ordinateur devient la page entière sous 36 em ; aucun défilement de côté.

## 8. Critères d'acceptation (pour le développeur)
1. `/connexion` porte `data-theme="brand"` avec ou sans session ; aucune variable ni nom de thème de professionnel (test, `fr` et `ar`).
2. À l'arrivée, seul le formulaire WhatsApp est affiché ; « +212 » est dans la valeur du champ et peut être effacé ; un numéro étranger valide (`+33…`, `+44…`) est accepté (règle du ticket 015).
3. « Recevoir plutôt un code par e-mail » remplace le formulaire **sans recharger la page** ; jamais deux boutons de code à la fois ; le focus va dans le champ de l'adresse ; la saisie du numéro est retrouvée si l'on revient (CA1 de 027-d). Sans JavaScript, le lien mène à `/connexion?moyen=email` (adresse à confirmer par l'architecte).
4. Après l'envoi, le second temps s'affiche sur la même adresse ; le focus est sur le titre ; le numéro ou l'adresse est rappelé, isolé de gauche à droite.
5. Code : 6 chiffres, valable 5 minutes, 3 essais (027-a CA1, 027-d CA2) ; collage de « 482 915 » ou « 482-915 » accepté.
6. Code faux : `authCode.error.wrongCode` sous le champ, code gardé ; 3ᵉ échec ou expiration : encadré, champ masqué, « Recevoir un nouveau code » devient le bouton plein.
7. Limites (027-a CA5, compteurs communs avec 040-a) : au-delà, `authCode.error.tooManyRequests` (sans délai promis) ; plafond général atteint : `authCode.error.codesPausedUseEmail` ; le lien vers l'autre moyen reste affiché.
8. Pendant un envoi : « Envoi du code… », `aria-busy="true"`, second appui sans effet (un seul code part, test).
9. « Le code n'arrive pas ? Recevez-le par e-mail » bascule vers le formulaire e-mail (même effet que le lien du premier temps). Aucun SMS n'est jamais envoyé (test).
10. Après le bon code : C7 (ou l'adresse `retour` si elle est une page du client) ; un client déjà connecté qui ouvre `/connexion` va sur C7.
11. Aucun texte technique (code d'erreur, nom de service) n'est affiché.
12. À 320 px et police à 200 %, `fr` et `ar` : aucun défilement horizontal, aucun texte coupé, bouton atteignable.
13. Au clavier seul : numéro → code → C7, et bascule vers l'e-mail, sans souris ; focus visible partout.
14. axe : aucune violation critique ou sérieuse, `fr` et `ar`, téléphone et ordinateur.

## 9. Textes (fixés par le PO le 2026-12-19 ; **fiches 027-a et 027-d**, qui font foi ; arabe à faire relire)
Textes propres à C6 :

| Clé | Français | Arabe |
|---|---|---|
| `clientLogin.pageTitle` *(onglet)* | Connexion · Rendo | تسجيل الدخول · روندو |
| `clientLogin.title` | Retrouvez tous vos rendez-vous | اطّلعوا على جميع مواعيدكم |
| `clientLogin.intro` | Ceux réservés avec votre numéro WhatsApp, chez tous vos professionnels. Première visite ou retour : le chemin est le même. | المواعيد المحجوزة برقمكم على واتساب، لدى جميع المهنيين الذين تتعاملون معهم. زيارة أولى أو عودة: الطريق نفسه. |
| `clientLogin.phoneHint` | Celui que vous avez donné en réservant. Numéro étranger : remplacez +212 par l'indicatif de votre pays. | الرقم الذي قدمتموه عند الحجز. رقم أجنبي: عوّضوا ‎+212 برمز بلدكم. |
| `clientLogin.emailHint` *(027-d)* | Vos rendez-vous s'afficheront quand vous aurez ajouté votre numéro WhatsApp. | *(fiche 027-d)* |
| `clientLogin.proLink` | Espace professionnel | الفضاء المهني |
| `booking.error.invalidPhone` *(existant)* | Vérifiez ce numéro : il faut un numéro de mobile, avec l'indicatif du pays. | *(existant)* |
| `common.privacy`, `common.offline` | *(existants)* | |

Champ, boutons, second temps et erreurs du code : **jeu commun `authCode.*`** (fiche 027-a), sans copie dans `clientLogin.*` :

| Rôle sur C6 | Clé `authCode.*` |
|---|---|
| Champs | `phoneLabel`, `emailLabel` |
| Boutons d'envoi (« Recevoir **un** code… ») et bascules | `sendWhatsApp`, `sendEmail`, `useEmail`, `useWhatsApp`, `switchedToEmail`, `switchedToWhatsApp` *(lus seulement)*, `sending` |
| Second temps | `title`, `sentToPhone`, `sentToEmail`, `hintWhatsApp` (repli `hintWhatsAppNoName`), `hintEmail`, `label`, `submit`, `signingIn` |
| Liens | `resend`, `resent`, `changePhone`, `changeEmail`, `notReceivedUseEmail` |
| Erreurs | `error.emptyPhone`, `.emptyEmail`, `.invalidEmail`, `.emptyCode`, `.wrongCode`, `.expiredCode`, `.tooManyAttempts`, `.tooManyRequests`, `.sendFailed`, `.noWhatsApp`, `.codesPausedUseEmail` |

Les clés `clientLogin.phoneLabel`, `.sendCode`, `.useEmail`, `.emailLabel`, `.sendEmailCode`, `.useWhatsApp`, `.switchedTo…`, `.code.*`, `.codeLabel`, `.validate`, `.changePhone`, `.changeEmail`, `.notReceived`, `.error.*` de la version 1 sont remplacées par le jeu commun ci-dessus.

Pas de point d'exclamation ; vouvoiement ; espaces insécables selon `principes.md` 3.5 dans les fichiers JSON.

## 10. Points pour l'équipe
- **PO — textes communs (tranché le 2026-12-19)** : un jeu commun `authCode.*` pour C6, C7, P1, P2 et P9, défini dans la fiche 027-a ; boutons « Recevoir **un** code… » partout.
- **PO — modèle WhatsApp `code_connexion`** : chez Meta, un modèle « authentification » a un **texte imposé** (« {code} est votre code de vérification. », avec en option « Pour votre sécurité, ne communiquez pas ce code. » et « Ce code expire dans 5 minutes. ») et un bouton « Copier le code ». On choisit seulement les options et la langue. À confirmer par le PO dans la documentation de Meta (ticket 027-z) ; la phrase « Il arrive dans WhatsApp, de la part de Rendo » suppose que le nom affiché du numéro est « Rendo » (ticket 028).
- **Architecte — numéro sans WhatsApp** : Meta signale-t-il tout de suite qu'un numéro n'a pas WhatsApp, ou seulement plus tard par un état « échec » ? Si c'est plus tard, l'encadré 4g s'affiche sur l'écran du code (sondage court de l'état, ou message au prochain « Recevoir un nouveau code »).
- **Architecte — adresses** : `/connexion` (WhatsApp), `/connexion?moyen=email` (sans JavaScript) ; paramètre `retour` limité aux pages du client.
- **Lien « Espace professionnel »** en pied de page : choix du designer, sans fonction nouvelle (question 5 au porteur, `LISEZMOI.md`).
- **Coût** : un code ≈ 0,23 DH au Maroc, ≈ 0,8 DH vers l'étranger (ADR 004) ; limité par les compteurs de 027-a.

## 11. Ce qui n'a pas pu être vérifié
- Rendu dans le navigateur intégré de WhatsApp et d'Instagram, sur un vrai téléphone, police système au maximum, mode sombre forcé.
- Texte exact imposé par Meta pour le modèle d'authentification, en français et en arabe.
- Textes arabes non relus par un locuteur natif.

## 12. Bloc « Continuer avec Google » (version 3, décision 56, ticket 027-g) — validée le 2026-12-23
Planche : parties 6 (écrans entiers) et 7 (états). Les parties 1 à 5 restent l'écran **sans** Google (clés absentes ou `CLIENT_ACCOUNT_VISIBLE` éteint, CA2 du 027-g).

### 12.1 Problème
Le porteur veut que le client puisse aussi entrer avec Google (décision 56). Mais un compte ouvert par Google, comme par e-mail, ne montre aucun rendez-vous tant que le numéro WhatsApp n'est pas prouvé (décision 35.3). Si Google est mis en avant comme sur P1, la plupart des clients arrivent sur une page vide.

### 12.2 Proposition (celle du PO, reprise telle quelle)
- **Place** : après le formulaire de code et son lien de bascule (« Recevoir plutôt un code par… »), avant le pied de page. Ordre : séparateur `clientLogin.or` (« ou », trait de part et d'autre, non focusable), bouton `authGoogle.continue`, aide `clientLogin.googleHint`.
- **WhatsApp garde le seul bouton plein** (prune). Le bouton Google a l'allure de Google, jamais celle de Rendo.
- **Le bloc reste affiché** quand le formulaire e-mail remplace le formulaire WhatsApp (6b) ; il ne bouge pas de place.
- **Une seule aide (choix du designer)** : avec le formulaire WhatsApp, l'aide `googleHint` est sous le bouton Google (6a) ; avec le formulaire e-mail, elle est **masquée**, car `clientLogin.emailHint`, juste au-dessus, dit déjà la même chose (6b). Raison : deux phrases presque identiques à quelques lignes d'écart, c'est du bruit, surtout à 200 %.
- **Second temps (code à saisir)** : pas de bloc Google (7f). Le client est engagé, l'écran garde une seule action (« Continuer »). Le bloc revient avec « Changer de numéro » ou « Changer d'adresse e-mail ».

### 12.3 Allure imposée par Google (règles de marque consultées le 2026-12-23, developers.google.com/identity/branding-guidelines)
- Thème clair : fond `#FFFFFF`, bord 1 px `#747775` (intérieur), texte `#1F1F1F`. Forme « pilule » autorisée, comme les boutons de Rendo ; même hauteur que le bouton plein (3,25 em, ≥ 48 px).
- Logo : le « G » **officiel en quatre couleurs**, fichier du kit de Google (celui du 013), jamais recoloré, déformé ni redessiné ; il peut grandir avec la police si ses proportions sont gardées. `aria-hidden="true"` : le bouton se lit « Continuer avec Google ».
- Police : Google demande Google Sans Medium ; à défaut, la police du produit en graisse 600 (comme P1). À trancher au 013 pour P1 et C6 ensemble, pas de règle propre à C6.
- Libellé : « Continuer avec Google » fait partie des libellés recommandés ; la traduction est permise. Libellé arabe à relever au 013.
- « Au moins aussi visible que les **autres fournisseurs tiers** » : C6 n'en a pas d'autre (WhatsApp et e-mail sont des codes de Rendo), le bouton secondaire est donc conforme.
- **Arabe** : Google ne dit rien du sens de droite à gauche. Proposition : le « G » au début du libellé, donc à droite (comme P1, 2c) ; « Google » isolé (`<bdi dir="ltr">`).
- Contraste : texte `#1F1F1F` sur blanc 16,5:1 ; bord `#747775` sur blanc 4,5:1 ; anneau de focus prune de Rendo (`--color-focus`), 3 px.

### 12.4 États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Arrivée, WhatsApp + Google | Formulaire WhatsApp, lien e-mail, « ou », bouton Google, aide | 6a, 6c (ar), 6d (ordinateur) |
| Formulaire e-mail affiché | Bloc Google à la même place, sans son aide | 6b |
| Second temps (code) | Pas de bloc Google | 7f |
| Appui sur Google | Libellé inchangé « Continuer avec Google » (`authGoogle.continue`), rond qui tourne à la place du « G », `aria-busy`, second appui sans effet : même comportement que P1 (013) ; la planche 7a, qui montre « Connexion… », n'est plus suivie sur ce point (PO, 2026-12-23) | 7a |
| Refus, annulation, erreur au retour, navigateur intégré refusé | Retour sur C6, encadré `role="alert"` `clientLogin.error.googleCancelled` sous la phrase d'intro, formulaire WhatsApp prêt | 7b, 7e (ar) |
| Adresse Google non confirmée | Encadré `clientLogin.error.googleUnverified`, même place ; rien de créé | 7c |
| Hors ligne | Encadré `common.offline` (comme 4i) ; rien ne part | 7d |
| Google non branché / interrupteur éteint | Écran des parties 1 à 5, sans « ou » ni bouton | 1a à 5b |
| Réussite | Arrivée sur C7 (ou `?retour=` page du client), état « compte sans numéro » si aucun numéro prouvé | `c7-mes-rendez-vous.md` |
| 320 px, police 200 %, fr et ar | Libellé sur deux lignes, « G » mis à l'échelle, rien de coupé | 6e, 6f |
| Ordinateur | Même carte centrée, même ordre | 6d |
| Valeurs longues | Aucune valeur saisie dans le bloc ; adresse et nom Google ne s'affichent pas sur C6 | — |
| Mode sombre | `color-scheme: light` comme le reste de C6 ; le bouton Google reste blanc (thème clair de Google) | — |

### 12.5 Clavier et lecteur d'écran
- Ordre : … champ → bouton plein → lien de bascule → **bouton Google** → pied de page. « ou » est un simple paragraphe (lu, pas focusable).
- Bouton Google : `<button type="button">`, nom accessible = libellé visible ; aide reliée par `aria-describedby` quand elle est affichée.
- Encadrés d'erreur au retour de Google : `role="alert"`, annoncés au chargement ; le focus reste au début de la page (pas déplacé de force).

### 12.6 Critères d'acceptation (en plus de ceux du 027-g)
1. Avec Google branché et l'interrupteur allumé, `fr` et `ar` : ordre DOM et visuel = formulaire de code → lien de bascule → « ou » → bouton Google → (aide) → pied de page ; un seul bouton à fond plein sur la page (test).
2. Bascule vers l'e-mail : le bloc Google reste, à la même place ; `clientLogin.googleHint` n'est plus affiché et `aria-describedby` ne pointe plus vers lui ; retour vers WhatsApp : l'aide revient.
3. Second temps (code) : aucun bouton Google dans la page.
4. Bouton Google : fond `#FFFFFF`, bord 1 px `#747775`, texte `#1F1F1F`, logo officiel du kit Google en `aria-hidden`, hauteur ≥ 48 px, même largeur que le bouton plein ; aucune variable de couleur de Rendo sur le fond, le bord ou le texte.
5. Pendant l'appui : libellé `authGoogle.continue` gardé, rond qui tourne à la place du « G », `aria-busy="true"`, un seul départ vers Google sur double appui (test) ; comme P1.
6. Hors ligne : `common.offline` affiché, aucune navigation vers Google.
7. Retour avec erreur : encadré `role="alert"` au-dessus du formulaire WhatsApp, avec le texte de la fiche 027-g selon le cas ; saisie du numéro gardée si elle existait.
8. À 320 px et police 200 %, `fr` et `ar` : aucun défilement horizontal, libellé entier (sur deux lignes au besoin), « Google » jamais coupé, logo non déformé.
9. axe : aucune violation critique ou sérieuse avec le bloc, `fr` et `ar`, téléphone et ordinateur.

### 12.7 Textes
Ceux de la fiche 027-g (qui fait foi) : `authGoogle.continue`, `clientLogin.or`, `clientLogin.googleHint`, `clientLogin.error.googleCancelled`, `clientLogin.error.googleUnverified` ; repris : `common.offline`. Aucun texte nouveau.

### 12.8 Points pour l'équipe
- **PO** : `googleHint` masqué quand le formulaire e-mail est affiché (choix du designer, accepté d'avance par le PO dans la fiche 027-g, question 2) ; à reporter dans le CA1 du 027-g.
- **PO** : pas de bloc Google au second temps (7f) : la fiche 027-g ne le dit pas ; à ajouter au CA1 si le porteur valide.
- **Architecte / 013** : police du bouton (Google Sans ou police du produit), sens du « G » en arabe, libellé arabe officiel : à fixer une fois pour P1 et C6.

## Historique
- 2026-12-19 — création (designer), étape 9.
- 2026-12-19 — version 2 (designer) : textes de la partie 9 alignés sur les fiches 027-a et 027-d (jeu commun `authCode.*`, titre d'onglet, phrase d'intro, aide du numéro) ; sur la planche, boutons « Recevoir un code… » et « Trop de codes demandés. Réessayez un peu plus tard. » (plus de délai promis).
- 2026-12-23 — version 3 (designer) : bloc « Continuer avec Google » (décision 56, ticket 027-g), partie 12 ; planche parties 6 et 7. À valider par le porteur.
- 2026-12-23 — partie 12 validée par le porteur (« oui à tous ») : bloc sous WhatsApp, WhatsApp seul bouton plein ; aide Google masquée avec le formulaire e-mail ; pas de bloc Google sur la saisie du code ; message « Ce numéro a déjà son compte ».
- 2026-12-23 — recette PO du 027-g : pendant l'appui, le bouton Google garde « Continuer avec Google » avec le rond qui tourne (composant commun avec P1, ticket 013) au lieu de « Connexion… » (`authCode.signingIn`) ; parties 12.4, 12.6 (point 5) et 12.7 corrigées. La planche 7a n'est pas redessinée. Pas de nouvelle validation du porteur : l'écran affiché est celui de P1, déjà validé.
