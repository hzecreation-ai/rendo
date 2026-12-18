# Maquette — Page publique « Supprimer votre compte », page « en cours de suppression » et message à la connexion (ticket 036)

*Version 1 du 2026-12-18, rédigée par le designer. Statut : **à valider par le porteur**. Textes : **proposés par le designer, à fixer par le product-owner** ; l'arabe est à faire relire par un locuteur natif.*
*Planche : `suppression-compte.html`. La suppression depuis l'appli (bouton et confirmation) est dans `p11-votre-compte.md`.*
*Sources : ticket 036 (CA3, CA5, CA6, CA8 ; décisions du 2026-12-15) ; exigence de Google Play (S-013) ; `identite-du-produit.md` (« Carnet ») ; `themes.md` 5 (pages sans professionnel connu = identité du produit) ; `p1-connexion.md` ; règle S-046 (`p6-rendez-vous.md`).*

---

## 1. Problème
- **Google Play** exige, pour publier une appli où l'on crée un compte, une **adresse web publique** qui explique comment supprimer son compte, y compris pour quelqu'un qui n'a plus l'appli.
- Juste après avoir supprimé son compte, le professionnel doit **savoir que c'est fait** et ce qui va se passer.
- S'il (ou quelqu'un avec son adresse) essaie de **se connecter pendant l'heure d'effacement**, il doit comprendre pourquoi ça ne marche pas et quand il pourra recommencer.

## 2. Proposition
### 2.1 Page publique `/suppression-compte` (identité du produit, `fr` et `ar`)
- En-tête : logo Rendo, lien de langue. Pied : « Confidentialité ».
- **Titre** « Supprimer votre compte Rendo » et une phrase d'introduction.
- **Depuis Rendo** : trois étapes numérotées (se connecter ; Réglages puis Votre compte ; Supprimer mon compte puis confirmer) et le seul bouton plein **« Se connecter »** (vers P1).
- **Ce qui se passe ensuite** : rendez-vous à venir annulés ; clients prévenus par WhatsApp ; tout effacé dans l'heure (liste) ; copies de secours de l'hébergeur effacées au bout de {durée} (036 CA8, durée à noter par l'architecte).
- **Vous n'avez plus accès à votre compte ?** : écrire à {adresse de contact} depuis l'adresse du compte (contact fixé au ticket 037).
- **Vous êtes client d'un professionnel ?** : lui demander d'effacer sa fiche (ticket 035). Une phrase pour le compte client s'ajoutera à l'étape 9 (027-c).

### 2.2 Page « Votre compte est en cours de suppression » (après « Oui, supprimer mon compte »)
- Identité du produit (la session est fermée, plus de thème). Message vert « Votre demande est enregistrée. », titre, « Les clients qui avaient un rendez-vous à venir recevront le message d'annulation dans quelques minutes. » (absente sans rendez-vous à venir ou tant que WhatsApp n'est pas branché), « Tout sera effacé dans l'heure. Merci d'avoir utilisé Rendo. », bouton « Aller à l'accueil » (page de présentation).

### 2.3 Connexion pendant l'effacement (P1)
- Après le code e-mail (ou Google), un encadré d'erreur : « Ce compte est en cours de suppression. Il sera effacé dans l'heure. Vous pourrez ensuite créer un nouveau compte. » (036 CA3, `proAccount.deletionInProgress`).

## 3. Justification
- **Identité du produit** : la page publique n'appartient à aucun professionnel ; la page d'après-suppression non plus (le compte n'existe plus pour l'utilisateur) — règle de `themes.md` 5.
- **« Se connecter » et pas un bouton « Supprimer »** : la suppression demande de prouver qu'on est le titulaire ; on ne la propose pas à un visiteur anonyme. Après connexion, on arrive sur l'agenda (on ne pousse pas à supprimer).
- **Le chemin écrit avec les mots exacts des écrans** (« Réglages », « Votre compte », « Supprimer mon compte ») : on retrouve ce qu'on a lu.
- **Pas de formulaire de demande sur la page** : une adresse e-mail suffit pour les rares cas sans accès ; un formulaire serait une fonction de plus (hors périmètre).
- **Message à la connexion seulement après preuve de l'adresse** : on ne révèle pas à un inconnu qu'un compte existe.

## 4. Action principale (une seule par page)
Page publique : **Se connecter**. Après la suppression : **Aller à l'accueil**. P1 : inchangée.

## 5. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Page publique, ordinateur | Une colonne de lecture, quatre blocs | 1a (fr) |
| Page publique, téléphone | Même ordre, bouton pleine largeur | 1b (fr), 1c (ar) |
| Contact pas encore fixé (avant 037) | La page ne peut pas être publiée sans lui : le ticket 036 dépend du nom et du contact (037) pour cette phrase | 1a (zone jaune) |
| Après la suppression, avec rendez-vous à venir | Phrase sur le message d'annulation | 2a (fr), 2b (ar) |
| Après la suppression, sans rendez-vous à venir ou WhatsApp pas branché | Phrase sur les clients absente | — |
| Connexion pendant l'heure d'effacement | Encadré d'erreur sur P1 | 2c |
| Police à 200 %, 320 px | Une colonne, rien de coupé (page de texte simple) | — |

## 6. Clavier et lecteur d'écran
- Page publique : un `h1`, quatre `h2` ; étapes en liste numérotée (`ol`) ; lien de langue avec `lang` et `hreflang` ; nom du produit isolé (`bdi`) dans la page arabe.
- Page après suppression : le focus va sur le titre ; le message vert est en `role="status"`.
- Message sur P1 : `role="alert"`, placé avant le champ.
- Titres d'onglet : « Supprimer votre compte · Rendo », « Compte en cours de suppression · Rendo ».

## 7. Identité, mode sombre, police, petit écran
- Couleurs de « Carnet » : prune `#5B2A63` (texte blanc 10,7:1 ; sur le crème 9,5:1), texte `#2A1830`, secondaire `#5E4F63` (6,7:1 sur le crème), bord des champs `#8E8293` (3,2:1 sur le crème) ; boutons en pilule ; titres en Fraunces / Noto Naskh Arabic (remplacés par Georgia dans la maquette, aucune police téléchargée). Erreur et réussite : couleurs communes.
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil.
- **Police à 200 % et 320 px** : page de texte, aucune largeur fixe.

## 8. Critères d'acceptation (pour le développeur)
1. `/suppression-compte` (et `/ar/suppression-compte`) s'ouvre sans être connecté, dans l'identité du produit, avec les quatre blocs ; l'adresse est notée dans `docs/deploiement.md` pour la fiche du Play Store (036 CA6).
2. « Se connecter » ouvre P1 ; les étapes reprennent exactement les libellés de P9 et P11 (test : mêmes clés de texte).
3. La durée des copies de secours et l'adresse de contact viennent d'une seule source (la page « Confidentialité », ticket 037), pas d'un texte écrit deux fois.
4. Après « Oui, supprimer mon compte » réussi : session fermée, page `accountDeleted` ; la phrase sur les clients n'apparaît que s'il y avait des rendez-vous à venir **et** que WhatsApp est branché.
5. Pendant l'heure d'effacement, une connexion par code e-mail, Google ou (plus tard) WhatsApp aboutit à P1 avec `proAccount.deletionInProgress` ; aucune session n'est créée.
6. Après l'effacement, la même adresse et le même numéro créent un compte neuf, sans données anciennes (036 CA5).
7. `fr` et `ar`, 320 px et 200 % : aucun texte coupé ; axe sans violation critique ou sérieuse.

## 9. Textes (proposés ; à fixer par le PO ; arabe à faire relire)
| Clé | Français | Arabe |
|---|---|---|
| `accountDeletion.pageTitle` *(onglet)* | Supprimer votre compte · Rendo | حذف حسابكم · روندو |
| `accountDeletion.title` | Supprimer votre compte Rendo | حذف حسابكم على Rendo |
| `accountDeletion.intro` | Vous êtes professionnel et vous voulez supprimer votre compte ? Voici comment faire, et ce qui est effacé. | أنتم مهنيون وتريدون حذف حسابكم؟ إليكم الطريقة، وما الذي يُحذف. |
| `accountDeletion.how.title` | Depuis Rendo | من داخل Rendo |
| `accountDeletion.how.step1` | Connectez-vous à Rendo. | سجّلوا الدخول إلى Rendo. |
| `accountDeletion.how.step2` | Ouvrez « {settings} », puis « {account} ». | افتحوا «{settings}»، ثم «{account}». |
| `accountDeletion.how.step3` | Touchez « {delete} », puis confirmez. | اضغطوا على «{delete}»، ثم أكّدوا. |
| `accountDeletion.how.action` | Se connecter | تسجيل الدخول |
| `accountDeletion.after.title` | Ce qui se passe ensuite | ماذا يحدث بعد ذلك |
| `accountDeletion.after.cancel` | Vos rendez-vous à venir sont annulés. | تُلغى مواعيدكم القادمة. |
| `accountDeletion.after.message` | Vos clients concernés reçoivent un message WhatsApp d'annulation. | يتلقى زبائنكم المعنيون رسالة إلغاء على واتساب. |
| `accountDeletion.after.erase` | Dans l'heure, tout est effacé : votre compte, votre page, votre lien, vos créneaux, vos clients et leur historique. | خلال ساعة، يُحذف كل شيء: حسابكم وصفحتكم ورابطكم وأوقاتكم وزبائنكم وسجلهم. |
| `accountDeletion.after.backups` | Les copies de secours de notre hébergeur sont effacées au bout de {duration}. | تُحذف النسخ الاحتياطية لدى مستضيفنا بعد {duration}. |
| `accountDeletion.noAccess.title` | Vous n'avez plus accès à votre compte ? | لم يعد بإمكانكم الدخول إلى حسابكم؟ |
| `accountDeletion.noAccess.body` | Écrivez-nous à {contact} depuis l'adresse e-mail de votre compte. Nous le supprimerons pour vous. | راسلونا على {contact} من البريد الإلكتروني لحسابكم. سنحذفه نيابة عنكم. |
| `accountDeletion.clients.title` | Vous êtes client d'un professionnel ? | أنتم زبائن لدى مهني؟ |
| `accountDeletion.clients.body` | Demandez-lui d'effacer votre fiche : il peut le faire depuis Rendo. | اطلبوا منه حذف بطاقتكم: يمكنه ذلك من داخل Rendo. |
| `accountDeleted.pageTitle` *(onglet)* | Compte en cours de suppression · Rendo | الحساب قيد الحذف · روندو |
| `accountDeleted.done` | Votre demande est enregistrée. | تم تسجيل طلبكم. |
| `accountDeleted.title` | Votre compte est en cours de suppression | حسابكم قيد الحذف |
| `accountDeleted.clients` | Les clients qui avaient un rendez-vous à venir recevront le message d'annulation dans quelques minutes. | سيتلقى الزبائن الذين لديهم موعد قادم رسالة الإلغاء خلال دقائق. |
| `accountDeleted.erase` | Tout sera effacé dans l'heure. Merci d'avoir utilisé Rendo. | سيُحذف كل شيء خلال ساعة. شكرًا لاستعمالكم Rendo. |
| `accountDeleted.action` | Aller à l'accueil | الذهاب إلى الصفحة الرئيسية |
| `proAccount.deletionInProgress` *(sur P1)* | Ce compte est en cours de suppression. Il sera effacé dans l'heure. Vous pourrez ensuite créer un nouveau compte. | هذا الحساب قيد الحذف. سيُحذف خلال ساعة. يمكنكم بعد ذلك إنشاء حساب جديد. |

Remarques : « il peut le faire » et « اطلبوا منه » supposent un professionnel au masculin ; le PO peut préférer « Demandez au professionnel d'effacer votre fiche depuis Rendo. » (sans pronom). Le nom du produit en arabe reste en lettres latines tant que son écriture arabe n'est pas choisie.

## 10. Questions et points pour l'équipe
- **Porteur** : aucune question nouvelle ; la page dépend de sa réponse déjà attendue sur **le nom et l'adresse de contact** de la page « Confidentialité » (question 1 de `docs/tickets/LISEZMOI.md`).
- **PO** : promesse « Nous le supprimerons pour vous » (traitement à la main par le porteur ; délai à fixer, la loi 09-08 en prévoit un) ; formulation sans pronom pour les clients.
- **Architecte** : durée des copies de secours de Render (036 CA8) ; source unique du contact et de cette durée avec la page « Confidentialité ».

## 11. Ce qui n'a pas pu être vérifié
- Exigences exactes et à jour de Google Play pour cette page (à revérifier au ticket 026).
- Polices de l'identité du produit (non téléchargées dans la maquette).
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-18 — création (designer).
