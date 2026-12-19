# Maquette — C6 Compte client : connexion ou création (tickets 027-a et 027-d)

*Version 1 du 2026-12-19, rédigée par le designer. Statut : **à valider par le porteur**. Textes : **proposés par le designer, à fixer par le product-owner** ; l'arabe est à faire relire par un locuteur natif.*
*Planche : `c6-compte-client.html`. Sources : tickets 027 (fiche parent), 027-a (CA1 à CA8, décisions de l'architecte), 027-d (CA1, CA2, CA7) ; décisions 17.7, 25, 26, 33, 34, 35 ; avis du PO `docs/revues/2026-12-15-decision-34-identifiants-po.md` (R0, R9, R11, R12) ; `architecture.md` 7.1 (C6) ; ADR 005, 007 ; `themes.md` partie 5 ; `principes.md` 1, 3, 4, 5, 7 ; maquettes P1 (même mécanique de code) et C2 (règle du numéro du client).*

---

## 1. Problème
Un client a réservé chez un ou plusieurs professionnels. Il veut **retrouver tous ses rendez-vous en un seul endroit**, sans mot de passe ni SMS (décision 17.7). Il est sur son téléphone, souvent dans le navigateur ouvert depuis WhatsApp. Il ne sait pas s'il a déjà un compte : « créer » et « se connecter » doivent être le même chemin. Il peut vivre à l'étranger (numéro non marocain). Il peut préférer l'e-mail (décision 34), mais ses rendez-vous sont liés au **numéro WhatsApp donné en réservant** : il doit le savoir avant de choisir.

## 2. Proposition
- **Identité du produit** (« Carnet », crème et prune, `data-theme="brand"`) : C6 est commun à plusieurs professionnels, aucun thème n'est « le bon » (`themes.md` partie 5, ADR 007, confirmé par la fiche 027 le 2026-12-14). En-tête : logo Rendo (lien vers la page de présentation) et lien de langue.
- Titre **« Retrouvez tous vos rendez-vous »** et une phrase : « Chez tous vos professionnels, avec un simple code. Première visite ou retour : le chemin est le même. »
- **Un seul formulaire de code visible à la fois** (027-d, CA1) :
  - **WhatsApp d'abord** : « Votre numéro WhatsApp », champ avec « +212 » **déjà écrit et modifiable** (règle du client, ticket 015 : numéro marocain ou étranger), aide « Celui que vous donnez en réservant. Numéro étranger : remplacez +212 par l'indicatif de votre pays. », bouton plein **« Recevoir le code sur WhatsApp »**.
  - Lien **« Recevoir plutôt un code par e-mail »** : remplace le champ et son bouton par « Votre adresse e-mail » et **« Recevoir le code par e-mail »**, avec l'aide « Vos rendez-vous s'afficheront quand vous aurez ajouté votre numéro WhatsApp. » et le lien de retour « Recevoir plutôt un code sur WhatsApp ».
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
- Premier temps : **Recevoir le code sur WhatsApp** (ou **Recevoir le code par e-mail** après la bascule).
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
- Titre de l'onglet : « Vos rendez-vous · Rendo ».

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
6. Code faux : `clientLogin.error.wrongCode` sous le champ, code gardé ; 3ᵉ échec ou expiration : encadré, champ masqué, « Recevoir un nouveau code » devient le bouton plein.
7. Limites (027-a CA5, compteurs communs avec 040-a) : au-delà, `…tooManyRequests` ; le lien vers l'autre moyen reste affiché.
8. Pendant un envoi : « Envoi du code… », `aria-busy="true"`, second appui sans effet (un seul code part, test).
9. « Le code n'arrive pas ? Recevez-le par e-mail » bascule vers le formulaire e-mail (même effet que le lien du premier temps). Aucun SMS n'est jamais envoyé (test).
10. Après le bon code : C7 (ou l'adresse `retour` si elle est une page du client) ; un client déjà connecté qui ouvre `/connexion` va sur C7.
11. Aucun texte technique (code d'erreur, nom de service) n'est affiché.
12. À 320 px et police à 200 %, `fr` et `ar` : aucun défilement horizontal, aucun texte coupé, bouton atteignable.
13. Au clavier seul : numéro → code → C7, et bascule vers l'e-mail, sans souris ; focus visible partout.
14. axe : aucune violation critique ou sérieuse, `fr` et `ar`, téléphone et ordinateur.

## 9. Textes (proposés ; à fixer par le PO ; arabe à faire relire)
| Clé | Français | Arabe |
|---|---|---|
| `clientLogin.pageTitle` *(onglet)* | Vos rendez-vous · Rendo | مواعيدكم · روندو |
| `clientLogin.title` | Retrouvez tous vos rendez-vous | اطّلعوا على جميع مواعيدكم |
| `clientLogin.intro` | Chez tous vos professionnels, avec un simple code. Première visite ou retour : le chemin est le même. | لدى جميع المهنيين الذين تتعاملون معهم، برمز بسيط. زيارة أولى أو عودة: الطريق نفسه. |
| `clientLogin.phoneLabel` | Votre numéro WhatsApp | رقم واتساب الخاص بكم |
| `clientLogin.phoneHint` | Celui que vous donnez en réservant. Numéro étranger : remplacez +212 par l'indicatif de votre pays. | الرقم الذي تقدمونه عند الحجز. رقم أجنبي: عوّضوا ‎+212 برمز بلدكم. |
| `clientLogin.sendCode` | Recevoir le code sur WhatsApp | تلقي الرمز على واتساب |
| `clientLogin.useEmail` *(027-d)* | Recevoir plutôt un code par e-mail | تلقي الرمز عبر البريد الإلكتروني بدلًا من ذلك |
| `clientLogin.emailLabel` *(027-d)* | Votre adresse e-mail | بريدكم الإلكتروني |
| `clientLogin.emailHint` *(027-d, nouvelle)* | Vos rendez-vous s'afficheront quand vous aurez ajouté votre numéro WhatsApp. | ستظهر مواعيدكم بعد إضافة رقم واتساب الخاص بكم. |
| `clientLogin.sendEmailCode` *(027-d)* | Recevoir le code par e-mail | تلقي الرمز عبر البريد الإلكتروني |
| `clientLogin.useWhatsApp` *(027-d)* | Recevoir plutôt un code sur WhatsApp | تلقي الرمز على واتساب بدلًا من ذلك |
| `clientLogin.switchedToEmail` / `.switchedToWhatsApp` *(lu seulement)* | Code par e-mail / Code sur WhatsApp | رمز عبر البريد الإلكتروني / رمز على واتساب |
| `clientLogin.code.title` | Saisissez votre code | أدخلوا الرمز |
| `clientLogin.code.sentToPhone` | Nous avons envoyé un code à 6 chiffres sur WhatsApp, au {phone}. | أرسلنا رمزًا من 6 أرقام على واتساب، إلى الرقم {phone}. |
| `clientLogin.code.sentToEmail` *(027-d)* | Nous avons envoyé un code à 6 chiffres à {email}. | أرسلنا رمزًا من 6 أرقام إلى {email}. |
| `clientLogin.code.hintWhatsApp` | Il est valable 5 minutes. Il arrive dans WhatsApp, de la part de Rendo. | الرمز صالح لمدة 5 دقائق. يصلكم على واتساب من روندو. |
| `clientLogin.code.hintEmail` | *(= `proLogin.code.hint`)* Il est valable 5 minutes. Pensez à regarder dans vos courriers indésirables. | *(existant)* |
| `clientLogin.codeLabel` | Code à 6 chiffres | الرمز المكوّن من 6 أرقام |
| `clientLogin.validate` | Continuer | متابعة |
| `clientLogin.changePhone` | Changer de numéro | تغيير الرقم |
| `clientLogin.changeEmail` | Changer d'adresse e-mail | تغيير البريد الإلكتروني |
| `clientLogin.notReceived` | Le code n'arrive pas ? Recevez-le par e-mail | لم يصلكم الرمز؟ تلقوه عبر البريد الإلكتروني |
| `clientLogin.proLink` *(nouvelle)* | Espace professionnel | الفضاء المهني |
| `clientLogin.error.emptyPhone` | Indiquez votre numéro WhatsApp. | أدخلوا رقم واتساب الخاص بكم. |
| `clientLogin.error.invalidPhone` | *(= `booking.error.invalidPhone`)* Vérifiez ce numéro : il faut un numéro de mobile, avec l'indicatif du pays. | *(existant)* |
| `clientLogin.error.noWhatsApp` *(nouvelle)* | Ce numéro ne semble pas avoir WhatsApp. Vérifiez-le, ou recevez plutôt un code par e-mail. | يبدو أن هذا الرقم لا يستعمل واتساب. تحققوا منه، أو تلقوا الرمز عبر البريد الإلكتروني. |
| `clientLogin.error.emptyCode` | Saisissez les 6 chiffres reçus. | أدخلوا الأرقام الستة التي وصلتكم. |
| Communs avec P1 (`proLogin.*`) | `sending`, `signingIn`, `resend`, `resent`, `error.emptyEmail`, `.invalidEmail`, `.wrongCode`, `.expiredCode`, `.tooManyAttempts`, `.tooManyRequests`, `.sendFailed` | *(existants)* |
| `common.privacy`, `common.offline` | *(existants)* | |

Pas de point d'exclamation ; vouvoiement ; espaces insécables selon `principes.md` 3.5 dans les fichiers JSON.

## 10. Points pour l'équipe
- **PO — textes communs** : neuf messages du code sont identiques pour P1, C6, P2 et les Réglages. Proposition : un espace de noms partagé (`authCode.*`) plutôt que des copies ; à trancher avec l'architecte.
- **PO — modèle WhatsApp `code_connexion`** : chez Meta, un modèle « authentification » a un **texte imposé** (« {code} est votre code de vérification. », avec en option « Pour votre sécurité, ne communiquez pas ce code. » et « Ce code expire dans 5 minutes. ») et un bouton « Copier le code ». On choisit seulement les options et la langue. À confirmer par le PO dans la documentation de Meta (ticket 027-z) ; la phrase « Il arrive dans WhatsApp, de la part de Rendo » suppose que le nom affiché du numéro est « Rendo » (ticket 028).
- **Architecte — numéro sans WhatsApp** : Meta signale-t-il tout de suite qu'un numéro n'a pas WhatsApp, ou seulement plus tard par un état « échec » ? Si c'est plus tard, l'encadré 4g s'affiche sur l'écran du code (sondage court de l'état, ou message au prochain « Recevoir un nouveau code »).
- **Architecte — adresses** : `/connexion` (WhatsApp), `/connexion?moyen=email` (sans JavaScript) ; paramètre `retour` limité aux pages du client.
- **Lien « Espace professionnel »** en pied de page : choix du designer, sans fonction nouvelle (question 5 au porteur, `LISEZMOI.md`).
- **Coût** : un code ≈ 0,23 DH au Maroc, ≈ 0,8 DH vers l'étranger (ADR 004) ; limité par les compteurs de 027-a.

## 11. Ce qui n'a pas pu être vérifié
- Rendu dans le navigateur intégré de WhatsApp et d'Instagram, sur un vrai téléphone, police système au maximum, mode sombre forcé.
- Texte exact imposé par Meta pour le modèle d'authentification, en français et en arabe.
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-19 — création (designer), étape 9.
