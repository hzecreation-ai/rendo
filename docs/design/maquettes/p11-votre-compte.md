# Maquette — P11 Votre compte (ticket 034) et supprimer son compte (ticket 036, dans l'appli)

*Version 1 du 2026-12-18, rédigée par le designer. Statut : **à valider par le porteur**. Textes : **proposés par le designer, à fixer par le product-owner** (les champs reprennent P2) ; l'arabe est à faire relire par un locuteur natif.*
*Planche : `p11-votre-compte.html`. La page web publique `/suppression-compte`, la page affichée après la suppression et le message à la connexion pendant la suppression sont dans `suppression-compte.html` / `.md`.*
*Sources : ticket 034 (CA1 à CA6 ; lien inchangé, architecture 5.5) ; ticket 036 (CA1 à CA9 ; deux temps, une heure au plus, à confirmer par le PO ; décisions du 2026-12-15 sur le compte client et la libération de l'adresse et du numéro) ; `p2-votre-profil.md` (règles des champs, point 12 « numéro affiché avec 034 ») ; `p6-rendez-vous.md` (confirmation sur le même écran, S-046) ; `themes.md` 4.*

---

## 1. Problème
- **Corriger** : une faute dans le nom resterait dans tous les rappels WhatsApp ; un professionnel change d'activité ou veut préciser son métier. Il craint de « casser » le lien déjà partagé : il doit être rassuré.
- **Supprimer son compte** : rare, mais exigé par Google Play et par la loi 09-08. Le professionnel doit savoir **ce qui arrive à ses clients** et **ce qui disparaît**, et ne pas pouvoir le faire par erreur.

## 2. Proposition
### 2.1 Votre compte (034)
- Titre « Votre compte » et la phrase de P2 : « Vos clients voient votre nom et votre métier sur votre page et dans leurs rappels. »
- **Deux champs**, mêmes règles que P2 : « Votre nom » (obligatoire, 2 à 60 caractères), « Votre métier (facultatif) » (0 à 80), `dir="auto"`, compteur à partir de 50 / 70 caractères.
- Encadré d'information : **« Votre lien ne change pas : rendo.ma/nadia-tazi. Les rappels déjà envoyés gardent l'ancien nom. »** (034 CA2, CA3).
- **« Enregistrer »** (seul bouton plein) → retour aux Réglages avec « Vos changements sont enregistrés. » Sans changement, retour aux Réglages sans message.
- Carte **« Pour vous connecter »** en lecture seule : adresse e-mail et numéro WhatsApp, « Vos clients ne les voient pas. » (le numéro sera modifiable à l'étape 9, ticket 040-c, depuis les Réglages).
- En bas, séparée par un trait : **« Supprimer votre compte »**, une phrase, et le bouton **« Supprimer mon compte »** (contour framboise, corbeille).

### 2.2 Supprimer son compte (036)
Un appui remplace la zone du bas par un **encadré** (sur téléphone, la barre « Enregistrer » disparaît) :
- « Supprimer votre compte ? »
- « Vos {n} rendez-vous à venir seront annulés. » (ou « Vous n'avez aucun rendez-vous à venir. »). Si l'un commence dans moins d'une heure : « …, dont un qui commence aujourd'hui à {heure}. »
- « Les clients concernés recevront le message WhatsApp d'annulation habituel. » — **ou**, tant que WhatsApp n'est pas branché (`REMINDERS_VISIBLE` éteint) : « Pensez à prévenir vous-même les clients concernés. » (règle S-046 de P6).
- « Dans l'heure, tout sera effacé : votre page, votre lien, vos créneaux, vos {n} clients et leur historique. »
- « Cette suppression est définitive. »
- **« Oui, supprimer mon compte »** (framboise plein, seul bouton plein) et « Non, garder mon compte ».
- Après « Oui » : session fermée, page « Votre compte est en cours de suppression » (identité du produit, voir `suppression-compte.md`).

## 3. Justification
- **Reprendre P2 à l'identique** : le professionnel retrouve les mêmes mots et les mêmes règles ; un seul composant de formulaire.
- **« Votre lien ne change pas » écrit en clair** : c'est la crainte n° 1 ; le lien est déjà dans des conversations WhatsApp.
- **Adresse et numéro visibles mais non modifiables** : le professionnel sait avec quoi il se connecte (utile s'il hésite entre deux adresses) ; les changer n'est pas dans le ticket 034 (numéro : 040-c ; adresse : non prévu).
- **Suppression en bas, à contour, corbeille** : même langage que « Supprimer ce client » (P8) ; jamais à côté de « Enregistrer ».
- **Encadré avec les vrais nombres et l'ordre des choses** (annuler → prévenir → effacer dans l'heure) : c'est la règle en deux temps de l'architecte (036, « Décisions »). Elle évite que des clients viennent pour rien.
- **Pas de mot à taper (« SUPPRIMER »)** : deux temps et un bouton framboise suffisent, comme pour P6 et P8 ; taper un mot gêne au lecteur d'écran et en arabe.
- **Pas d'« exporter mes données »** ni d'« arrêter l'abonnement » : hors périmètre (036).

## 4. Action principale (une seule)
**Enregistrer**. À l'étape de confirmation : **Oui, supprimer mon compte** (framboise plein).

## 5. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Normal | Deux champs, lien inchangé, « Pour vous connecter », suppression en bas | 1a (Argile fr), 2a, 2b (Nuit et safran ar) |
| Pendant l'enregistrement | « Enregistrement… », champs en lecture seule | (comme P2) |
| Nom vide | `proProfile.error.nameRequired` sous le champ, focus dedans | 2c (Encre fr) |
| Métier effacé | Accepté ; la page du client n'affiche que le nom | 2c |
| Échec de l'enregistrement / hors ligne | Encadré ; saisie gardée | 2c |
| Nom très long, nom en arabe | Compteur ; champ qui s'agrandit à 200 % | 2d, 2b |
| Confirmation, rendez-vous à venir | Encadré, trois lignes | 3a, 3e (ordinateur, 50 à venir, un dans 5 minutes) |
| Confirmation, aucun rendez-vous à venir | Pas de ligne sur les messages | 3b (Encre ar) |
| Confirmation, WhatsApp pas branché | « Pensez à prévenir vous-même… » | 3c (Nuit et safran fr) |
| Pendant la demande / échec | « Suppression… » ; encadré d'erreur, rien n'est annulé | 3d |
| Après la demande | Page « en cours de suppression » | `suppression-compte.html` |

## 6. Clavier et lecteur d'écran
- Ordre : retour → titre → phrase → nom → métier → encadré du lien → « Enregistrer » → « Pour vous connecter » → « Supprimer votre compte » (`h2`) → bouton. Sur téléphone, « Enregistrer » est dans la barre du bas mais **après les champs dans l'ordre du code** (avant la carte « Pour vous connecter »).
- Champs : comme P2 (`label`, aide et erreur par `aria-describedby`, `aria-invalid`).
- « Pour vous connecter » : liste de définitions (`dl`) ; adresse et numéro `dir="ltr"`.
- Confirmation : focus sur la question (`tabindex="-1"`) ; Échap ou « Non » referment et rendent le focus à « Supprimer mon compte » ; erreur en `role="alert"`.
- Titre de l'onglet : « Votre compte · Rendo ».

## 7. Thèmes, mode sombre, police, petit écran
- **Argile** (1a, 2a, 2d, 3a, 3d, 3e), **Nuit et safran** (2b, 3c), **Encre** (2c, 3b) : mêmes places. Framboise et gris communs ; bouton de suppression distinct de la terre cuite par sa forme et son icône.
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil.
- **Police à 200 %** : une colonne ; champs de plusieurs lignes ; barre du bas non fixée.
- **320 px** : aucun défilement horizontal ; adresse e-mail longue coupée à n'importe quel caractère (`overflow-wrap: anywhere`).

## 8. Critères d'acceptation (pour le développeur)
**Votre compte (034)**
1. Ligne « Votre compte » de P9 (et nom en bas du menu de côté) → P11 ; champs préremplis avec le nom et le métier actuels.
2. Mêmes validations que P2 (nom 2 à 60, métier 0 à 80, espaces retirés, `dir="auto"`) ; nom vide → `proProfile.error.nameRequired`, aucune requête.
3. Enregistrer : seul le professionnel connecté est modifié (test « A ne modifie rien chez B ») ; le `slug` ne change jamais (test : nom changé, `/{ancien-slug}` ouvre toujours la page) ; retour à P9 avec `proAccount.saved`.
4. Après l'enregistrement : page du lien, aperçu du lien (nouveaux partages) et rappels **à venir** portent le nouveau nom ; les messages déjà envoyés ne changent pas (034 CA3) ; les initiales du menu suivent.
5. « Pour vous connecter » affiche l'adresse et le numéro du compte, sans action ; ni l'un ni l'autre n'apparaît sur une page vue par les clients.
6. Échec : `proAccount.error.saveFailed` ou `common.offline`, saisie gardée ; double envoi = un seul effet.

**Supprimer son compte (036, partie appli)**
7. « Supprimer mon compte » : contour framboise et corbeille, jamais plein, en bas de P11 ; un appui ouvre l'encadré (aussi sans JavaScript, `?supprimer`) ; sur téléphone, la barre « Enregistrer » disparaît tant que l'encadré est ouvert.
8. L'encadré donne le nombre de rendez-vous à venir et le nombre de clients ; `deleteConfirm.soon` s'ajoute si un rendez-vous commence dans moins d'une heure ; sans rendez-vous à venir, `deleteConfirm.noUpcoming` et pas de ligne de messages ; `REMINDERS_VISIBLE` éteint → `deleteConfirm.noMessage` au lieu de `deleteConfirm.message` (test des deux positions).
9. « Oui » : effets du premier temps (036 CA2) ; pendant l'envoi `proAccount.deleting`, `aria-busy`, double envoi = un seul effet ; succès → session fermée et page `accountDeleted` ; échec → `proAccount.error.deleteFailed`, rien n'est annulé.
10. À 320 px et à 200 %, `fr` et `ar`, trois thèmes : aucun texte coupé, aucun défilement horizontal.
11. axe sans violation critique ou sérieuse, trois thèmes, `fr` et `ar`, écran normal et encadré ouvert.

## 9. Textes (proposés ; à fixer par le PO ; arabe à faire relire)
| Clé | Français | Arabe |
|---|---|---|
| `proAccount.pageTitle` *(onglet)* | Votre compte · Rendo | حسابكم · روندو |
| `proAccount.title` | Votre compte | حسابكم |
| `proAccount.intro` | Vos clients voient votre nom et votre métier sur votre page et dans leurs rappels. | يرى زبائنكم اسمكم ومهنتكم في صفحتكم وفي تذكيراتهم. |
| `proAccount.nameLabel` / `.nameHint` / `.professionLabel` / `.professionHint` | *(reprennent `proProfile.*` de P2)* | |
| `proAccount.linkUnchanged` | Votre lien ne change pas : {link}. Les rappels déjà envoyés gardent l'ancien nom. | رابطكم لا يتغير: {link}. التذكيرات المرسلة سابقًا تحتفظ بالاسم القديم. |
| `proAccount.save` | Enregistrer | حفظ |
| `proAccount.saved` *(affiché sur P9)* | Vos changements sont enregistrés. | تم حفظ تغييراتكم. |
| `proAccount.error.saveFailed` | Vos changements n'ont pas pu être enregistrés. Réessayez dans un instant. | تعذّر حفظ تغييراتكم. أعيدوا المحاولة بعد قليل. |
| `proAccount.login.title` | Pour vous connecter | لتسجيل دخولكم |
| `proAccount.login.email` | Adresse e-mail | البريد الإلكتروني |
| `proAccount.login.phone` | Numéro WhatsApp | رقم واتساب |
| `proAccount.login.private` | Vos clients ne les voient pas. | لا يراهما زبائنكم. |
| `proAccount.delete.title` *(036)* | Supprimer votre compte | حذف حسابكم |
| `proAccount.delete.text` | Votre page, votre lien, vos clients et leur historique seront effacés. | ستُحذف صفحتكم ورابطكم وزبائنكم وسجلهم. |
| `proAccount.delete` | Supprimer mon compte | حذف حسابي |
| `proAccount.deleteConfirm.question` | Supprimer votre compte ? | حذف حسابكم؟ |
| `proAccount.deleteConfirm.upcoming` (pluriel ICU) | Vos {n} rendez-vous à venir seront annulés. | سيتم إلغاء {n} من مواعيدكم القادمة. |
| `proAccount.deleteConfirm.soon` | …, dont un qui commence aujourd'hui à {time}. | …، منها موعد يبدأ اليوم على الساعة {time}. |
| `proAccount.deleteConfirm.noUpcoming` | Vous n'avez aucun rendez-vous à venir. | ليست لديكم مواعيد قادمة. |
| `proAccount.deleteConfirm.message` | Les clients concernés recevront le message WhatsApp d'annulation habituel. | سيتلقى الزبائن المعنيون رسالة الإلغاء المعتادة على واتساب. |
| `proAccount.deleteConfirm.noMessage` *(WhatsApp pas branché)* | Pensez à prévenir vous-même les clients concernés. | لا تنسوا إخبار الزبائن المعنيين بأنفسكم. |
| `proAccount.deleteConfirm.erase` (pluriel ICU) | Dans l'heure, tout sera effacé : votre page, votre lien, vos créneaux, vos {n} clients et leur historique. | خلال ساعة، سيُحذف كل شيء: صفحتكم ورابطكم وأوقاتكم و{n} زبونًا وسجلهم. |
| `proAccount.deleteConfirm.final` | Cette suppression est définitive. | هذا الحذف نهائي. |
| `proAccount.deleteConfirm.yes` | Oui, supprimer mon compte | نعم، حذف حسابي |
| `proAccount.deleteConfirm.no` | Non, garder mon compte | لا، الإبقاء على حسابي |
| `proAccount.deleting` | Suppression… | جارٍ الحذف… |
| `proAccount.error.deleteFailed` | Votre compte n'a pas pu être supprimé. Vérifiez votre connexion, puis réessayez. | تعذّر حذف حسابكم. تحقّقوا من الاتصال ثم أعيدوا المحاولة. |
| `proProfile.error.nameRequired`, `proProfile.counter`, `common.optional`, `common.saving`, `common.offline` | *(existants, P2)* | |

Note : le ticket 036 nommait `.effect` une seule clé avec le nombre ; elle est ici découpée en lignes (`upcoming`, `message`, `erase`) pour gérer les cas sans rendez-vous et sans WhatsApp.

## 10. Questions et points pour l'équipe
- **Porteur — règle de suppression du compte** (question 4 du `LISEZMOI.md`) : annuler les rendez-vous à venir, prévenir les clients par WhatsApp, puis tout effacer dans l'heure. *Par défaut : oui.*
- **PO — confirmer la règle** (036, « Décisions ») et le cas du rendez-vous qui commence dans moins d'une heure (proposition : il est annulé comme les autres, et l'encadré le signale) ; et un rendez-vous **en cours** (commencé, pas fini) : proposition, il n'est pas annulé (il a commencé) et il est effacé avec le reste.
- **PO — « Supprimer mon compte »** (1re personne, mot du ticket) à côté du titre « Supprimer votre compte » : gardé car c'est l'usage courant pour ce bouton ; à confirmer.
- **Architecte** : sous-adresse `/pro/reglages/compte` ; le nombre de clients et de rendez-vous à venir est lu à l'ouverture de l'encadré ; prévoir le cas où un client réserve pendant que l'encadré est ouvert (le nombre peut changer : la suppression annule tout ce qui est à venir au moment de « Oui »).

## 11. Ce qui n'a pas pu être vérifié
- Rendu dans l'appli Android (cas d'usage cité par le ticket 036), sur un vrai téléphone, police système au maximum, mode sombre forcé.
- Polices des thèmes (police du système dans la maquette).
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-18 — création (designer).
