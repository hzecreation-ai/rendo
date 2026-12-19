# Maquette — C7 Mes rendez-vous (tickets 027-b, 027-c, 027-d, 027-e)

*Version 2 du 2026-12-19, rédigée par le designer. Statut : **validée par le porteur le 2026-12-19 (décision 54)**, puis retouchée d'après les avis du PO et de l'architecte : texte retouché de la confirmation de suppression, planche 7a (chargement grisé) retirée, clés renommées et jeu commun `authCode.*`. Textes exacts : **fiches 027-b, 027-c, 027-d, 027-e, 027-z** (elles font foi) ; l'arabe est à faire relire par un locuteur natif.*
*Planche : `c7-mes-rendez-vous.html`. Sources : tickets 027 (fiche parent), 027-b (CA1 à CA6 et décisions : décision 25, `timeZoneNote`, « rien de plus » en V1, lien depuis la page de présentation), 027-c (CA1 à CA5, décisions du 2026-12-15), 027-d (CA4, CA5, CA7), 027-e (CA1 à CA4) ; décisions 20.3, 25, 26, 34, 35.3, 46 ; avis du PO R0, R10, R11, R13, R15, R16 ; `architecture.md` 7.1 (C7) ; ADR 005, 007 ; `principes.md` 1, 3, 7, 7 ter ; maquettes C4 (contenu d'un rendez-vous), C5 (visio), P8 (liste et suppression), P11 (encadré de suppression).*

---

## 1. Problème
Le client a un compte. Il veut **voir d'un coup d'œil ses prochains rendez-vous, chez tous ses professionnels**, et en ouvrir un (vérifier l'heure, confirmer, annuler, rejoindre la visio). Il est sur son téléphone. Trois cas compliquent la page :
- il est entré **par e-mail** et n'a pas encore de numéro vérifié : aucun rendez-vous ne peut s'afficher (décision 35.3, R0) ;
- il veut **ajouter l'autre moyen de connexion** (décision 34) ;
- il veut **supprimer son compte** (décision 20.3, loi 09-08) sans croire que ses rendez-vous seront annulés.

## 2. Proposition
### 2.1 La liste (027-b)
- **Identité du produit** (« Carnet ») : page commune à plusieurs professionnels. En-tête : logo Rendo, lien de langue.
- Titre **« Vos rendez-vous »** ; dessous, une seule fois et discrètement : **« Heures du Maroc (GMT) »** (`booking.chooseSlot.timeZoneNote`, décision 25 ; 027-b CA2). Aucune mention sur chaque ligne.
- Deux groupes : **« À venir »** (le plus proche en haut) puis **« Passés »** (le plus récent en haut).
- **Chaque ligne est un lien** (l'action principale de l'écran : ouvrir un rendez-vous) : initiales du professionnel, **nom et métier**, **jour en entier et heure** (« Lundi 21 décembre · 11 h 15 », jamais « demain »), **mode** en mot et icône (« Visio », « Sur place »), **statut** en mot (« Réservé », « Confirmé », « Annulé », « Passé » ; mêmes mots que C4). Un rendez-vous dont la visio est ouverte porte l'étiquette **« Visio ouverte »** (même mot que l'agenda du professionnel, décision 46).
- Un rendez-vous à venir **annulé** reste dans « À venir » jusqu'à son heure, jour barré, étiquette « Annulé » (le client voit qu'il n'a plus à venir).
- Au-delà de **20 rendez-vous passés** : bouton à contour « Voir les rendez-vous plus anciens » (20 de plus à chaque appui). Tous les rendez-vous à venir sont affichés.
- En bas, groupe **« Votre compte »** (secondaire) : le **numéro WhatsApp** et l'**adresse e-mail** du compte (en lecture), la ligne **« Ajouter mon adresse e-mail »** s'il n'en a pas (027-e), **« Se déconnecter »**, puis le bouton à contour framboise **« Supprimer mon compte »** (027-c). Quand le compte a les deux, une phrase : « Vous pouvez vous connecter avec l'un ou l'autre. »
- **Sur ordinateur** : une colonne de lecture centrée (46 em au plus) ; le mode et le statut passent dans une colonne à droite, alignés.

### 2.2 Ouvrir un rendez-vous (027-b CA3)
- La page **C4**, avec **le même contenu et les mêmes actions** (« Je confirme », « Annuler le rendez-vous », « Rejoindre la visio » pendant la fenêtre, « Choisir un autre créneau »), **dans le thème de son professionnel** (ADR 007).
- L'accès vient de la session et du numéro vérifié, pas du jeton du rappel. Adresse proposée : `/mes-rendez-vous/{id}` (à confirmer par l'architecte).
- **Seul ajout** : en haut, un lien **« Mes rendez-vous »** (flèche « retour ») vers la liste, aux couleurs du thème.
- Depuis le lien du rappel (`/rdv/{jeton}`), C4 garde sa forme validée et gagne en bas le lien discret **« Voir tous mes rendez-vous »** (`principes.md` 7 ter, ticket 027-z) : vers C7, ou C6 si le client n'est pas connecté.

### 2.3 Compte sans numéro (027-d)
- Le titre « Vos rendez-vous », puis **une carte** : « Ajoutez votre numéro WhatsApp » — « Vos rendez-vous sont liés au numéro donné en réservant. Ajoutez-le pour les voir ici. » — et **un seul bouton plein : « Ajouter mon numéro WhatsApp »** (décision 35.3).
- « Votre compte » en dessous (adresse, se déconnecter, supprimer).
- Le bouton ouvre un **sous-écran** (barre du haut avec la flèche « Retour à mes rendez-vous ») en deux temps, comme C6 : numéro (« +212 » modifiable, règle du client), « Recevoir un code sur WhatsApp » → code, « Continuer ». À la réussite : retour à la liste, message vert « Votre numéro est vérifié. Voici vos rendez-vous. » (focus dessus), rendez-vous affichés.

### 2.4 Ajouter son adresse e-mail (027-e)
- Ligne secondaire **« Ajouter mon adresse e-mail »** dans « Votre compte » (« Pour vous connecter aussi par e-mail. »), seulement si le compte n'a pas d'adresse vérifiée.
- Même sous-écran en deux temps : « Vous pourrez ensuite vous connecter par e-mail ou par WhatsApp. Elle ne sert qu'à cela. » → adresse → code e-mail → « Continuer ». Retour : « Votre adresse e-mail est ajoutée. Vous pouvez maintenant vous connecter avec elle. »

### 2.5 Supprimer son compte (027-c)
- « Supprimer mon compte » (contour framboise, corbeille) remplace le bouton par un **encadré sur la même page** : « Supprimer votre compte ? » puis trois lignes :
  - « Votre compte et vos moyens de connexion seront effacés. » (décision du PO du 2026-12-15) ;
  - « Vos rendez-vous restent chez chaque professionnel. Ceux à venir ne sont pas annulés, et leurs rappels WhatsApp partiront comme prévu. » (texte retouché par le PO : on annonce l'envoi, jamais la réception, S-046, S-073) ;
  - « Pour les faire effacer, demandez-le à chaque professionnel. »
- **« Oui, supprimer mon compte »** (framboise plein, seul bouton plein) et « Non, garder mon compte ».
- Après : déconnexion, page **« Votre compte est supprimé »** (identité du produit) : « Vos rendez-vous restent chez vos professionnels. Vous pouvez créer un nouveau compte quand vous voulez. » Pas de bouton.

## 3. Justification
- **Liste, pas d'agenda** : le client a peu de rendez-vous ; une liste se lit d'un coup d'œil sur téléphone (comme P7).
- **Le nom du professionnel en premier** : c'est ce qui distingue les lignes quand on a plusieurs professionnels ; ses initiales donnent un repère visuel sans reprendre les couleurs de son thème (page commune).
- **Statut et mode en mots** (jamais la couleur seule) ; mêmes mots que C4 et que l'agenda du professionnel.
- **« Visio ouverte »** : sans bouton sur la ligne (une seule action par écran) ; la ligne ouvre C4 où « Rejoindre la visio » est le bouton plein. Le rappel WhatsApp reste le chemin en un geste (règle 2).
- **Pas de « Réserver »** sur C7 (pas d'annuaire) ; l'état vide renvoie au lien du professionnel.
- **Compte sans numéro** : une carte qui explique, plutôt qu'une liste vide (sinon « où sont mes rendez-vous ? »). Une seule action, la seule utile.
- **Sous-écran pour ajouter** (plutôt que dans la liste) : la saisie et le code ont toute la place sur un petit téléphone ; le même composant sert pour le numéro et l'adresse.
- **Suppression : dire ce qui reste** : un client pourrait croire que supprimer son compte annule ses rendez-vous, ou arrête les rappels. C'est faux (027-c CA2 ; rappels vers le numéro de la réservation, R8) : on le dit.
- **Pas de mot à taper** pour confirmer (comme P8 et P11).
- **« Se déconnecter » sans confirmation** (comme P9) : se reconnecter ne coûte qu'un code.

## 4. Action principale (une seule)
- Liste : **ouvrir un rendez-vous** (chaque ligne ; pas de bouton plein).
- Compte sans numéro : **Ajouter mon numéro WhatsApp**.
- Sous-écrans : **Recevoir un code…**, puis **Continuer**.
- Confirmation de suppression : **Oui, supprimer mon compte** (framboise).

## 5. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Numéro vérifié, rendez-vous chez plusieurs professionnels | À venir, passés, votre compte | 1a, 5a (ar), 5b (ordinateur) |
| Compte entré par e-mail, sans numéro | Carte « Ajoutez votre numéro WhatsApp », un bouton plein | 1b, 7f (320 px ar) |
| Numéro vérifié, aucun rendez-vous | « Aucun rendez-vous pour l'instant. » + phrase sur le lien du professionnel | 1c |
| Compte avec les deux moyens | Plus de ligne « Ajouter » ; phrase « l'un ou l'autre » | 1c |
| Ajouter son numéro : saisie, code, réussite, numéro pris | Sous-écran ; retour avec message vert | 2a à 2d |
| Numéro vérifié sans aucun rendez-vous lié | « Votre numéro est vérifié. Aucun rendez-vous n'est encore lié à ce numéro. » puis 1c | (légende 2c) |
| Ajouter son adresse : saisie, code, réussite, adresse prise | Sous-écran ; retour avec message vert | 3a à 3d |
| Erreurs du code (faux, expiré, trop d'essais, trop de demandes, envoi impossible, sans WhatsApp) | Mêmes états que C6 | `c6-compte-client.html` §4 |
| Confirmation de suppression | Encadré, trois lignes, deux boutons | 4a |
| Suppression en cours / échec | « Suppression… » ; encadré d'erreur, rien d'effacé | 4b |
| Après la suppression | Page « Votre compte est supprimé » | 4c |
| Rendez-vous ouvert depuis la liste | C4 dans le thème du professionnel, lien « Mes rendez-vous » en haut | 6a (Argile), 6b (Nuit et safran ar) |
| C4 ouvert depuis le rappel | Lien « Voir tous mes rendez-vous » en bas | 6c (Encre) |
| Chargement | Pas d'écran grisé : à la première ouverture, C7 est rendue par le serveur et arrive complète (indicateur du navigateur) ; ensuite, règle du ticket 046 : l'écran d'avant reste affiché avec la fine barre en haut (`ProgressLink`, `NavigationProgress`) | — (direction A validée le 2026-12-18, `indicateur-de-chargement.md`) |
| Erreur de chargement | Encadré + « Réessayer » | 7b |
| Hors ligne | Page « hors ligne » de Rendo à l'ouverture ; encadré gris pendant une action | 7c |
| Nom de 60 caractères, métier de 80, métier vide, annulé | Tout passe à la ligne ; jour barré + « Annulé » | 7d |
| 100 rendez-vous chez 5 professionnels | Tous les à venir ; 20 passés puis « Voir les rendez-vous plus anciens » | 5b |
| Police à 200 % | Initiales, chevrons et icônes masqués sous 20 em | 7e |
| Session expirée (60 jours) | Renvoi à C6, puis retour à C7 | — |
| Rendez-vous d'un professionnel qui a supprimé son compte | Annulé par lui (message reçu), puis disparaît une fois ses données effacées | — |

## 6. Clavier et lecteur d'écran
- Ordre : logo → langue → titre (`h1`) → « Heures du Maroc (GMT) » → groupe « À venir » (`h2`, liste `ul`) → « Passés » (`h2`) → « Voir les rendez-vous plus anciens » → « Votre compte » (`h2`) → lignes → « Supprimer mon compte ».
- Chaque ligne est **un seul lien** lu en entier : « Nadia Tazi, Coach en prise de parole, lundi 21 décembre à 11 h 15, visio, réservé » (`clientAppointments.rowLabel`) ; icônes décoratives.
- « Visio ouverte » fait partie du nom du lien (« …, visio ouverte »).
- Lignes d'information (numéro, adresse) : liste de définitions ou texte simple, pas de lien ; numéro et adresse `dir="ltr"` isolés.
- Retour d'un sous-écran : message `role="status"` qui reçoit le focus.
- Confirmation de suppression : focus sur la question (`tabindex="-1"`) ; Échap ou « Non » referment et rendent le focus au bouton ; erreur `role="alert"`.
- Sous-écrans : flèche de retour lue « Retour à mes rendez-vous ».
- Titre de l'onglet : « Mes rendez-vous · Rendo ».

## 7. Identité, thèmes, mode sombre, police, petit écran
- **Identité du produit** pour la liste, ses sous-écrans et la page après suppression (`data-theme="brand"`) ; **thème du professionnel** pour C4 ouvert depuis la liste (test : trois rendez-vous chez les trois professionnels de démonstration A, B, C → trois thèmes, 027-b).
- Étiquettes de statut : couleurs communes à tous les thèmes (succès, en attente, gris) ; « Visio ouverte » en prune plein (texte blanc 10,7:1).
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil.
- **Police à 200 %** : une colonne ; initiales, chevrons et icônes de début masqués sous 20 em ; sur ordinateur, la colonne mode/statut repasse sous le texte sous 40 em.
- **320 px** : aucun défilement horizontal ; noms et adresses coupés à n'importe quel caractère (`overflow-wrap: anywhere`).

## 8. Critères d'acceptation (pour le développeur)
**Liste (027-b)**
1. `/mes-rendez-vous` porte `data-theme="brand"` ; sans session client → C6 puis retour ici (027-b, décision de l'architecte).
2. Seuls les rendez-vous des fiches `Client` reliées au numéro **vérifié** du compte apparaissent (test avec un autre numéro non vérifié : invisible).
3. Ordre : à venir par début croissant, puis passés par début décroissant ; un rendez-vous à venir annulé reste dans « À venir » jusqu'à son heure de fin.
4. Chaque ligne : nom, métier (rien après « · » s'il est vide), jour et heure du Maroc selon la langue (« 11 h 15 » / « 11:15 »), mode, statut ; « Heures du Maroc (GMT) » une seule fois ; aucun « aujourd'hui » ni « demain » ; navigateur réglé sur `Europe/Paris` → mêmes heures.
5. « Visio ouverte » pendant la fenêtre de la visio (15 min avant à 30 min après, décision 46), même règle que l'agenda.
6. Plus de 20 passés : 20 affichés, puis 20 de plus par appui sur « Voir les rendez-vous plus anciens ».
7. Une ligne ouvre C4 dans le thème du professionnel du rendez-vous, mêmes actions que C4 (fonctions serveur partagées), accès vérifié par la session ; un autre client connecté qui tape l'adresse obtient « introuvable » (test).
8. C4 ouvert depuis la liste a le lien `clientAppointments.back` en haut ; C4 ouvert par le jeton a `clientAppointment.myAppointments` en bas (si `CLIENT_ACCOUNT_VISIBLE`).
8 bis. Chargement (règle du ticket 046, confirmée par l'architecte) : les lignes de C7, le lien « Mes rendez-vous » de C4, « Voir les rendez-vous plus anciens » et les liens vers les deux sous-écrans sont des `ProgressLink` ; `NavigationProgress` est monté dans les mises en page de `/mes-rendez-vous` et de `/mes-rendez-vous/{id}` ; **aucun `loading.tsx`** ni squelette gris sous `/mes-rendez-vous` ; l'écran d'avant reste affiché jusqu'à l'arrivée du suivant.
9. « Se déconnecter » ferme la session sans confirmation et ouvre C6.

**Compte sans numéro, ajout du numéro (027-d)**
10. Compte sans numéro vérifié : pas de liste, la carte `clientAppointments.noPhone.title` + `clientAppointments.noPhone.text` et un seul bouton plein `clientAppointments.addPhone`.
11. Sous-écran : numéro (règle du ticket 015), puis code par `attachProvenPhone` ; numéro vérifié par un autre compte → `authCode.error.phoneTaken`, **aucun code envoyé** (test) ; réussite → retour à la liste avec `clientAccount.phoneAdded` (ou `.phoneAddedEmpty`) en `role="status"`, focus dessus.

**Ajout de l'adresse (027-e)**
12. La ligne `clientAccount.addEmail.action` n'apparaît que si le compte n'a pas d'adresse vérifiée.
13. Adresse prise → `authCode.error.emailTaken`, aucun code envoyé ; réussite → `clientAccount.emailAdded`, l'adresse s'affiche en minuscules, la ligne disparaît.

**Suppression (027-c)**
14. Jamais en un seul appui ; l'encadré marche aussi sans JavaScript (`?supprimer`).
15. « Oui » : `clientAppointments.deleting`, `aria-busy`, double appui = une seule suppression ; réussite → déconnexion et page `clientAccount.deleted.title` + `clientAccount.deleted.text` ; échec → `clientAppointments.error.deleteFailed`, rien d'effacé.
16. Aucun rendez-vous n'est annulé, aucun message n'est envoyé (test) ; un compte qui a aussi un espace professionnel garde son `User` (027-c, décision du 2026-12-15) et l'encadré ne change pas.

**Commun**
17. À 320 px et à 200 %, `fr` et `ar` : aucun texte coupé, aucun défilement horizontal.
18. axe sans violation critique ou sérieuse, `fr` et `ar`, téléphone et ordinateur, liste, compte sans numéro, encadré ouvert, sous-écrans.

## 9. Textes (proposition du designer, alignée sur les clés du PO ; **textes exacts dans les fiches 027-b à 027-e et 027-z**, qui font foi ; arabe à faire relire)
| Clé | Français | Arabe |
|---|---|---|
| `clientAppointments.pageTitle` *(onglet)* | Mes rendez-vous · Rendo | مواعيدي · روندو |
| `clientAppointments.title` | Vos rendez-vous | مواعيدكم |
| `booking.chooseSlot.timeZoneNote` | *(existant)* Heures du Maroc (GMT) | بتوقيت المغرب (GMT) |
| `clientAppointments.upcoming` | À venir | القادمة |
| `clientAppointments.past` | Passés | السابقة |
| `clientAppointments.rowLabel` *(lu)* | {name}, {profession}, {day} à {time}, {mode}, {status} | {name}، {profession}، {day} على الساعة {time}، {mode}، {status} |
| `clientAppointment.status.*` | *(existants, C4)* Réservé / Confirmé / Annulé / Passé | محجوز / مؤكَّد / ملغى / انتهى |
| `clientAppointments.videoOpen` | Visio ouverte *(même mot que l'agenda)* | الفيديو مفتوح |
| `booking.chooseSlot.mode.video` / `.inPerson` | *(existants)* Visio / Sur place | فيديو / حضوريًا |
| `clientAppointments.morePast` | Voir les rendez-vous plus anciens | عرض المواعيد الأقدم |
| `clientAppointments.empty` | Aucun rendez-vous pour l'instant. | لا توجد مواعيد حاليًا. |
| `clientAppointments.emptyHint` | Pour réserver, utilisez le lien que votre professionnel vous a envoyé. | للحجز، استعملوا الرابط الذي توصلتم به من المهني. |
| `clientAppointments.loadFailed` | Vos rendez-vous n'ont pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض مواعيدكم. أعيدوا المحاولة بعد قليل. |
| `clientAppointments.back` *(C4 ouvert depuis la liste)* | Mes rendez-vous *(lu : « Retour à mes rendez-vous »)* | مواعيدي |
| `clientAppointment.myAppointments` *(bas de C4 ouvert par le rappel ; principes 7 ter ; fiche 027-z)* | Voir tous mes rendez-vous | عرض جميع مواعيدي |
| `clientAppointments.noPhone.title` *(027-d)* | Ajoutez votre numéro WhatsApp | أضيفوا رقمكم على واتساب |
| `clientAppointments.noPhone.text` *(027-d)* | Vos rendez-vous sont liés au numéro donné en réservant. Ajoutez-le pour les voir ici. | مواعيدكم مرتبطة بالرقم الذي قدمتموه عند الحجز. أضيفوه لتظهر هنا. |
| `clientAppointments.addPhone` *(027-d)* | Ajouter mon numéro WhatsApp | إضافة رقم واتساب الخاص بي |
| `clientAppointments.account.title` | Votre compte | حسابكم |
| `clientAppointments.account.phone` | Numéro WhatsApp | رقم واتساب |
| `clientAppointments.account.email` | Adresse e-mail | البريد الإلكتروني |
| `clientAppointments.account.both` | Vous pouvez vous connecter avec l'un ou l'autre. | يمكنكم الدخول بأحدهما. |
| `clientAppointments.logout` | Se déconnecter | تسجيل الخروج |
| `clientAccount.addPhone.title` *(027-d)* | Ajouter votre numéro WhatsApp | إضافة رقم واتساب الخاص بكم |
| `clientAccount.addPhone.intro` | Indiquez le numéro donné en réservant. Nous y enverrons un code sur WhatsApp. | أدخلوا الرقم الذي قدمتموه عند الحجز. سنرسل إليه رمزًا على واتساب. |
| Champ, envoi, second temps, erreurs du code (numéro) | Jeu commun `authCode.*` (fiche 027-a), sans copie : `phoneLabel`, `sendWhatsApp`, `confirmPhoneTitle`, `sentToPhone`, `hintWhatsApp`, `label`, `submit`, `checking`, `resend`, `resent`, `changePhone`, `notReceivedCheckPhone`, `error.noWhatsAppNoAlt`, `.codesPaused`, `.phoneTaken` et les autres erreurs du code | |
| `clientAccount.addPhone.hint` | Numéro étranger : remplacez +212 par l'indicatif de votre pays. | رقم أجنبي: عوّضوا ‎+212 برمز بلدكم. |
| `clientAccount.phoneAdded` | Votre numéro est vérifié. Voici vos rendez-vous. | تم التحقق من رقمكم. هذه مواعيدكم. |
| `clientAccount.phoneAddedEmpty` | Votre numéro est vérifié. Aucun rendez-vous n'est encore lié à ce numéro. | تم التحقق من رقمكم. لا يوجد بعدُ أي موعد مرتبط بهذا الرقم. |
| `clientAccount.addEmail.action` *(027-e, ligne de « Votre compte »)* | Ajouter mon adresse e-mail | إضافة بريدي الإلكتروني |
| `clientAccount.addEmail.hint` | Pour vous connecter aussi par e-mail. | للدخول أيضًا عبر البريد الإلكتروني. |
| `clientAccount.addEmail.title` | Ajouter votre adresse e-mail | إضافة بريدكم الإلكتروني |
| `clientAccount.addEmail.intro` | Vous pourrez ensuite vous connecter par e-mail ou par WhatsApp. Elle ne sert qu'à cela. | ستتمكنون بعد ذلك من الدخول عبر البريد الإلكتروني أو واتساب. لا يُستعمل إلا لذلك. |
| Champ, envoi, second temps, erreurs du code (adresse) | Jeu commun `authCode.*` (fiche 027-a), sans copie : `emailLabel`, `sendEmail`, `confirmEmailTitle`, `sentToEmail`, `hintEmail`, `label`, `submit`, `checking`, `resend`, `resent`, `changeEmail`, `error.emptyEmail`, `.invalidEmail`, `.emailTaken` et les autres erreurs du code | |
| `clientAccount.emailAdded` | Votre adresse e-mail est ajoutée. Vous pouvez maintenant vous connecter avec elle. | تمت إضافة بريدكم الإلكتروني. يمكنكم الآن الدخول به. |
| `clientAccount.backLabel` *(flèche)* | Retour à mes rendez-vous | العودة إلى مواعيدي |
| `clientAppointments.deleteAccount` *(027-c)* | Supprimer mon compte | حذف حسابي |
| `clientAppointments.deleteConfirm.question` | Supprimer votre compte ? | حذف حسابكم؟ |
| `clientAppointments.deleteConfirm.effect` *(PO, 2026-12-15)* | Votre compte et vos moyens de connexion seront effacés. | سيُحذف حسابكم ووسائل الدخول إليه. |
| `clientAppointments.deleteConfirm.kept` *(retouché par le PO, S-073)* | Vos rendez-vous restent chez chaque professionnel. Ceux à venir ne sont pas annulés, et leurs rappels WhatsApp partiront comme prévu. | تبقى مواعيدكم لدى كل مهني. المواعيد القادمة لا تُلغى، وستُرسل تذكيراتها على واتساب كما هو مقرر. |
| `clientAppointments.deleteConfirm.askPro` *(nouvelle)* | Pour les faire effacer, demandez-le à chaque professionnel. | لحذفها، اطلبوا ذلك من كل مهني. |
| `clientAppointments.deleteConfirm.yes` | Oui, supprimer mon compte | نعم، حذف حسابي |
| `clientAppointments.deleteConfirm.no` | Non, garder mon compte | لا، الإبقاء على حسابي |
| `clientAppointments.deleting` | Suppression… | جارٍ الحذف… |
| `clientAppointments.error.deleteFailed` | Votre compte n'a pas pu être supprimé. Vérifiez votre connexion, puis réessayez. | تعذّر حذف حسابكم. تحقّقوا من الاتصال ثم أعيدوا المحاولة. |
| `clientAccount.deleted.title` | Votre compte est supprimé | تم حذف حسابكم |
| `clientAccount.deleted.text` | Vos rendez-vous restent chez vos professionnels. Vous pouvez créer un nouveau compte quand vous voulez. | تبقى مواعيدكم لدى المهنيين. يمكنكم إنشاء حساب جديد متى شئتم. |
| `common.retry`, `common.offline`, `common.privacy` | *(existants)* | |

Note : le ticket 027-c prévoyait `deleteConfirm.effect` seul ; il est découpé en trois lignes (`effect`, `kept`, `askPro`) pour lire une idée par phrase.

Clés renommées par le PO en version 2 (une clé ne peut pas être à la fois un texte et un groupe, et l'espace `client.*` n'existe pas) : `clientAccount.addEmail` → `clientAccount.addEmail.action` ; `clientAccount.addEmailHint` → `clientAccount.addEmail.hint` ; `clientAccount.deleted` → `clientAccount.deleted.text` ; `clientAppointments.noPhone` → `clientAppointments.noPhone.text` ; `client.myAppointments.linkAll` → `clientAppointment.myAppointments` (C4) et `booking.done.myAppointments` (C3) ; `client.myAppointments.link` → `booking.footer.myAppointments` (C1). `clientAccount.phoneHint` → `clientAccount.addPhone.hint`. Les clés du code (`clientAccount.phoneLabel`, `.code.*`, `.error.phoneTaken`, `.emailLabel`, `.error.emailTaken`) sont remplacées par le jeu commun `authCode.*`.

## 10. Points pour l'équipe
- **PO — phrase sur les rappels (tranché le 2026-12-19)** : confirmée (S-073), retouchée pour annoncer l'envoi et non la réception : « …et leurs rappels WhatsApp partiront comme prévu. »
- **PO — rendez-vous à venir annulé** : gardé dans « À venir » (barré) jusqu'à son heure. Autre choix : le passer aussitôt dans « Passés ».
- **PO — le pluriel arabe** de « Passés »/« À venir » et la forme neutre « المهني » (le professionnel peut être une femme) : à relire.
- **Architecte** : adresses `/mes-rendez-vous/{id}`, `/mes-rendez-vous/ajouter-numero`, `/mes-rendez-vous/ajouter-adresse` ; pagination des passés (20) ; « Visio ouverte » calculé comme l'agenda (`packages/domain`).
- **Chargement (tranché par l'architecte le 2026-12-19)** : la règle du ticket 046 vaut aussi pour C7 → C4 → C7, avec le même composant `ProgressLink` et `NavigationProgress` (barre à la couleur `--color-primary` de la page de départ : prune sur C7, couleur du thème sur C4). Pas de squelette gris : la planche 7a de la version 1 est retirée (critère 8 bis).
- **Confidentialité (037)** : les places jaunes « compte client » de `confidentialite.html` se remplissent avec 027 (adresse facultative, codes, suppression depuis « Mes rendez-vous ») ; la page publique `/suppression-compte` reçoit la phrase prévue pour le client (`suppression-compte.html`, place jaune).

## 11. Ce qui n'a pas pu être vérifié
- Rendu sur un vrai téléphone, police système au maximum, mode sombre forcé ; lecture des lignes par TalkBack et VoiceOver.
- Polices des thèmes dans les vues C4 (police du système dans la maquette).
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-19 — création (designer), étape 9.
- 2026-12-19 — version 2 (designer), après la validation du porteur (décision 54) et les avis du PO et de l'architecte : texte retouché de `deleteConfirm.kept` (planche 4a) ; planche 7a retirée, chargement selon le ticket 046 (`ProgressLink`) ; clés renommées et jeu commun `authCode.*` ; boutons « Recevoir un code… ».
