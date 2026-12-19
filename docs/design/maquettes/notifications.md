# Maquette — Notifications au professionnel : Réglages, écran « Notifications », contenu des notifications (ticket 024)

*Version 1 du 2026-12-19, rédigée par le designer. Statut : **à valider par le porteur**. Textes : **proposés par le designer, à fixer par le product-owner** (ticket 024, « Textes exacts » ; recette PO requise) ; l'arabe est à faire relire par un locuteur natif.*
*Planche : `notifications.html`. Sources : ticket 024 (CA2 à CA7) ; ticket 006 (conclusions : notifications reçues dans l'appli ouverte, en arrière-plan et fermée) ; `architecture.md` 5.2 (`PushSubscription`), 7.2 (notifications, P9), 9 ; décision 17.8 du porteur ; décision 26 (aucune mention d'heure côté professionnel) ; `p9-reglages.md` (places réservées, sous-écrans) ; `p5-agenda.md` (mots « Nouveau rendez-vous », « Annulé par le client ») ; `themes.md` partie 5 (notifications à l'identité du produit) ; `logo.md` (petite icône de notification).*

---

## 1. Problème
Le professionnel est **hors du bureau** (en séance, en déplacement). Il veut savoir **tout de suite** qu'un client a réservé, confirmé ou annulé, sans ouvrir l'appli, d'un coup d'œil sur son téléphone, parfois verrouillé, parfois posé sur une table devant un client. Il faut :
- l'activer simplement, une fois par appareil, sans être surpris par une question du téléphone à l'ouverture de l'appli ;
- une notification courte, lisible en une seconde, qui ne montre rien de gênant à quelqu'un qui regarde par-dessus son épaule ;
- savoir quoi faire si le téléphone a bloqué les notifications.

## 2. Proposition

### 2.1 Dans les Réglages (P9)
- Une ligne **« Notifications »** dans le groupe « Préférences », à la place réservée à l'étape 7, sous « Langue ». Elle affiche l'état **sur cet appareil** : « Activées », « Désactivées », « Bloquées » (« … sur cet appareil »), ou « Pas disponibles ici ». Un appui ouvre l'écran « Notifications ».
- L'état est calculé **par le téléphone ou le navigateur** au moment de l'affichage (le serveur ne sait pas quel appareil est en main). Sans JavaScript, la ligne affiche seulement « Notifications ».

### 2.2 L'écran « Notifications » (`/pro/reglages/notifications`)
Comme les autres sous-écrans des Réglages : flèche « Retour aux réglages » sur téléphone, lien « Réglages » sur ordinateur, pas de menu du bas.
- **Pas encore activées** (2a, 2e) : une phrase (« Recevez une notification sur cet appareil quand un client réserve, confirme ou annule. »), **un exemple** de notification dessiné tel qu'il s'affichera, une phrase « Ce réglage vaut pour cet appareil… », et **un seul bouton : « Activer les notifications »**.
- **Après le geste** (2b) : le bouton devient « En attente de votre réponse… » pendant que le téléphone ou le navigateur pose **sa** question (« Autoriser ? »). La question n'est **jamais** posée à l'ouverture d'un écran (CA2).
- **Activées** (2c, 2d) : juste après, message vert « Les notifications sont activées sur cet appareil. » et une **notification d'essai** affichée tout de suite (« Notifications activées » — « Rendo vous préviendra ici… ») : le professionnel voit que ça marche. Aux visites suivantes, l'état est dans une carte, avec l'exemple. Action : **« Désactiver sur cet appareil »**, bouton à contour, sans confirmation (on réactive d'un geste).
- **Bloquées** (3a) : encadré gris « Les notifications sont bloquées pour Rendo sur cet appareil. », puis **« Pour les débloquer »** en trois étapes **adaptées à l'appareil** (appli Android, Chrome sur téléphone, ordinateur, iPhone). Pas de bouton : l'écran se met à jour tout seul quand le professionnel revient.
- **iPhone dans Safari** (3b) : les notifications ne marchent que depuis l'icône de l'écran d'accueil (iOS 16.4 ou plus). L'écran explique comment l'ajouter, en trois étapes.
- **Navigateur sans notifications** (3c) : navigateur intégré d'Instagram ou de Facebook, ou trop ancien : une phrase et la liste des navigateurs qui marchent.
- **Échec d'enregistrement** (3d) : encadré framboise, le bouton revient ; sans réseau, `common.offline`.

### 2.3 Les notifications (contenu, proposition par défaut)
- **Toutes bâties pareil** : **titre = ce qui s'est passé** ; **ligne = qui et quand** : `{client} · {quand}`.
  - Réservation : « Nouveau rendez-vous » — « Karim Benali · demain à 14 h 30 ».
  - Confirmation (bouton du rappel ou page C4) : « Rendez-vous confirmé » — « Salma El Idrissi · aujourd'hui à 17 h 00 ».
  - Annulation par le client (rappel ou C4) : « Rendez-vous annulé par le client » — « Youssef Amrani · mardi 22 décembre à 10 h 00 ».
- **{client}** = le nom tapé pour **ce** rendez-vous (`bookedName`, comme l'agenda), entier (60 caractères au plus ; le téléphone coupe s'il veut, et montre tout quand on déplie).
- **{quand}** = « aujourd'hui à… », « demain à… », sinon « mardi 22 décembre à… » ; heure du Maroc **sans mention** (décision 26) ; langue du professionnel ; chiffres occidentaux en arabe.
- **Jamais** : le numéro du client, le métier, « visio » / « sur place », ni aucun autre détail. Le reste est dans le rendez-vous, à un appui.
- **Appui** → le rendez-vous (P6). Session expirée → connexion (P1), puis P6. Rendez-vous supprimé entre-temps (client effacé) → P6 dans son état « introuvable » déjà maquetté (planche 3f de P6, « Retour à l'agenda »).
- **Identité du produit** : grande icône crème et prune ; petite icône = le symbole seul, blanc sur transparent (24 dp, `logo.md`), qu'Android colore lui-même. Nom affiché : « Rendo » dans l'appli ; « Chrome · rendo.ma » (ou l'équivalent) dans un navigateur.
- **Plusieurs événements** : une notification par rendez-vous ; le téléphone les regroupe. Pour un même rendez-vous, la plus récente **remplace** la précédente (même étiquette = identifiant du rendez-vous).
- **Jamais pour une action du professionnel lui-même** (CA4).

### 2.4 L'écran verrouillé (point à trancher avec le PO)
Un site ne peut pas choisir ce qui se voit sur l'écran verrouillé : c'est le **réglage du téléphone** (« masquer le contenu sensible » sur Android et iPhone) qui décide. Le contenu doit donc être acceptable **tel quel** sur un écran verrouillé.
- **Défaut proposé (A)** : nom du client + quand. Le nom n'est pas une « donnée sensible » au sens de la loi 09-08 (santé, religion…) ; le numéro, le métier et le mode ne figurent jamais ; « Rendo » ne révèle pas le métier du professionnel. Un professionnel qui veut plus de discrétion règle son téléphone (4c).
- **Variante B** (4f) : sans le nom (« Demain à 14 h 30. Touchez pour voir le client. »). Plus discrète, mais il faut ouvrir l'appli pour savoir qui : contraire au « coup d'œil » du besoin. À reconsidérer quand les psychologues et thérapeutes arriveront (décision du 2026-12-14 sur l'ordre de démarchage).

## 3. Justification
- **Activer dans un écran à soi, pas d'un interrupteur sur la ligne** : il faut la place d'expliquer **avant** la question du téléphone (sinon beaucoup répondent « non » par réflexe, et revenir en arrière demande d'aller dans les paramètres du téléphone). L'exemple montre à quoi l'on dit oui.
- **« Sur cet appareil » partout** : les notifications s'activent par appareil (CA3 : plusieurs appareils possibles). Le dire évite de croire que c'est fait partout.
- **Notification d'essai** : sans elle, le professionnel ne sait pas si ça marche avant le premier vrai client.
- **Désactiver sans confirmation, à contour** : rien n'est perdu, on réactive d'un geste ; ce n'est pas une destruction (pas de framboise).
- **Bloquées : encadré gris et étapes, pas de bouton** : le site ne peut pas débloquer lui-même ; un bouton qui ne ferait rien tromperait.
- **Titre = événement, ligne = qui et quand** : on lit le titre seul d'un coup d'œil ; les mots sont ceux de l'agenda (« Nouveau rendez-vous », « Annulé par le client »).
- **« Aujourd'hui », « demain »** : c'est ce qui compte quand on est hors du bureau.

## 4. Action principale (une seule)
- Écran « Notifications » : **Activer les notifications** (pas encore activées, échec) ; **Désactiver sur cet appareil** (activées, bouton à contour, seule action) ; aucune (bloquées, impossible).
- Ligne de P9 : ouvrir l'écran. Notification : ouvrir le rendez-vous.

## 5. États

| État | Ce qu'on voit | Planche |
|---|---|---|
| Ligne P9, désactivées / activées | « Désactivées sur cet appareil » / « Activées sur cet appareil » | 1a, 1b |
| Pas encore activées | Phrase, exemple, « Activer les notifications » | 2a, 2e |
| Question du téléphone en cours | « En attente de votre réponse… » (désactivé) | 2b |
| Activées juste après | Message vert, notification d'essai, « Désactiver sur cet appareil » | 2c |
| Activées (visite suivante) | Carte d'état, exemple, « Désactiver… » | 2d |
| Désactivées par le professionnel | Retour à « pas encore activées », message vert `disabledDone` | — |
| Bloquées (refus ou réglage du téléphone) | Encadré gris, étapes selon l'appareil | 3a |
| iPhone hors écran d'accueil | Étapes « Sur l'écran d'accueil » ; iOS trop ancien : phrase en plus | 3b |
| Navigateur sans notifications | Encadré gris, navigateurs conseillés | 3c |
| Échec d'enregistrement / hors ligne | Encadré framboise / `common.offline` ; bouton de retour | 3d |
| Chargement de l'état | Moins d'une seconde : l'écran s'affiche sans le bouton, puis le bouton apparaît (pas de squelette) | — |
| Abonnement expiré côté serveur (404 ou 410) | L'appareil repasse à « Désactivées » au prochain affichage | — |
| Police à 200 %, 320 px | Textes sur plusieurs lignes, bouton du bas qui défile avec le contenu | 3e |
| Notifications : réservation, confirmation, annulation | Titre + `{client} · {quand}` | 4a, 4b |
| Écran verrouillé avec contenu masqué | « Rendo », « Contenu masqué » | 4c |
| Ordinateur | Notification du système | 4d |
| 20 événements en une minute | Regroupées par le téléphone, une par rendez-vous | 4e |
| Nom très long, nom latin en arabe | Envoyé entier, isolé en arabe | 4b |
| Téléphone hors réseau puis de retour | Les notifications arrivent au retour du réseau (le service de notification les garde un temps, voir 10) | — |

## 6. Clavier et lecteur d'écran
- P9 : la ligne se lit « Notifications, Désactivées sur cet appareil ».
- Écran : titre (`h1`) → phrase → exemple (une image avec le texte de remplacement « Exemple de notification : Nouveau rendez-vous, Karim Benali, demain à 14 h 30 ») → bouton.
- Messages (vert, gris, framboise) dans `role="status"` ou `role="alert"` (framboise) ; le focus reste sur le bouton ou revient au titre si le bouton disparaît.
- Étapes dans une liste numérotée (`ol`), titre `h2` « Pour les débloquer ».
- Le bouton « En attente… » porte `aria-disabled="true"` et garde le focus.
- La notification elle-même est lue par TalkBack et VoiceOver comme toute notification du téléphone (titre puis texte).

## 7. Thèmes, mode sombre, police, petit écran
- **Argile** (1a, 2a, 2b, 2e, 3a, 3d, 3e), **Nuit et safran** (1b, 2d, 3b), **Encre** (2c, 3c) : mêmes places. Aucune information portée par la couleur seule (icônes cloche barrée, coche, « ! »).
- **Contrastes** : couleurs des thèmes et couleurs communes déjà vérifiées (`themes.md`, parties 3 et 4). Encadré gris : texte du thème sur `#ECECEF` au moins 13:1, trait `#4F4F5A` 6,9:1 ; bouton désactivé : `--color-disabled-text` sur `--color-disabled-bg` de 4,0 à 4,3:1 selon le thème (pas de seuil obligatoire pour un bouton désactivé). Icône de notification : prune sur crème 9,5:1.
- **Mode sombre** : `color-scheme: light` ; les notifications suivent le mode du téléphone (dessinées par lui).
- **Police à 200 %** : icônes de début masquées dans les lignes de P9 (règle de P9) ; le bouton du bas défile avec le contenu ; l'exemple de notification reste lisible (taille du système).
- **320 px** : aucun défilement horizontal.

## 8. Critères d'acceptation (pour le développeur)
1. P9 : ligne « Notifications » dans « Préférences », sous « Langue » ; valeur selon l'état de l'appareil (`granted` + abonnement présent → « Activées » ; `default` ou pas d'abonnement → « Désactivées » ; `denied` → « Bloquées » ; pas de `PushManager` ou iPhone hors écran d'accueil → « Pas disponibles ici »).
2. Aucune demande d'autorisation au chargement d'une page : `Notification.requestPermission()` n'est appelé que dans le gestionnaire du clic sur « Activer les notifications » (test qui vérifie qu'aucune demande n'est faite en ouvrant l'agenda et P9).
3. Activation réussie : un `PushSubscription` est enregistré pour l'utilisateur ; message vert dans `role="status"` ; notification d'essai affichée par le service worker sans passer par le serveur.
4. « Désactiver sur cet appareil » supprime l'abonnement de cet appareil (navigateur et serveur), sans confirmation ; les autres appareils gardent le leur.
5. Refus ou blocage : encadré gris et étapes du bon appareil (appli Android, Chrome sur Android, ordinateur, iPhone) ; quand l'autorisation change (retour sur l'écran), l'état se met à jour sans recharger.
6. iPhone dans Safari (hors écran d'accueil) : étapes « Sur l'écran d'accueil » ; aucune demande d'autorisation possible.
7. Échec réseau ou serveur à l'enregistrement : `proSettings.notifications.error` (ou `common.offline`), bouton de nouveau actif ; aucun abonnement à moitié enregistré.
8. Contenu des notifications (tests unitaires) : titre selon l'événement ; texte `{client} · {quand}` avec « aujourd'hui » / « demain » / jour et date ; heure dans le fuseau du professionnel, sans mention ; langue du professionnel ; **aucun numéro de téléphone, métier ni mode** dans le titre, le texte ou les données envoyées ; étiquette = identifiant du rendez-vous.
9. Appui sur la notification → P6 du rendez-vous (dans l'appli si elle est installée) ; session expirée → P1 puis P6.
10. Aucune notification pour une action du professionnel (annulation par lui, suppression de compte, suppression d'un client).
11. Trois thèmes, `fr` et `ar`, 320 px et 200 % : aucun texte coupé, aucun défilement horizontal ; axe sans violation critique ou sérieuse sur P9 et l'écran « Notifications ».

## 9. Textes proposés (à fixer par le PO ; arabe à faire relire par un locuteur natif)

### Réglages et écran « Notifications »
| Clé | Français | Arabe |
|---|---|---|
| `proSettings.notifications.title` | Notifications | الإشعارات |
| `proSettings.notifications.state.on` | Activées sur cet appareil | مفعّلة على هذا الجهاز |
| `proSettings.notifications.state.off` | Désactivées sur cet appareil | غير مفعّلة على هذا الجهاز |
| `proSettings.notifications.state.blocked` | Bloquées sur cet appareil | محظورة على هذا الجهاز |
| `proSettings.notifications.state.unavailable` | Pas disponibles ici | غير متاحة هنا |
| `proSettings.notifications.pageTitle` *(onglet)* | Notifications · Rendo | الإشعارات · روندو |
| `proSettings.notifications.intro` | Recevez une notification sur cet appareil quand un client réserve, confirme ou annule. | توصلوا بإشعار على هذا الجهاز عندما يحجز زبون موعدًا أو يؤكده أو يلغيه. |
| `proSettings.notifications.example` | Exemple | مثال |
| `proSettings.notifications.exampleNote` | Un appui ouvre le rendez-vous. Le numéro du client n'y figure jamais. | تفتح لمسةٌ الموعد. لا يظهر فيه رقم الزبون أبدًا. |
| `proSettings.notifications.perDevice` | Ce réglage vaut pour cet appareil. Faites de même sur vos autres appareils. | هذا الإعداد خاص بهذا الجهاز. افعلوا الشيء نفسه على أجهزتكم الأخرى. |
| `proSettings.notifications.perDevice.desktop` | Ce réglage vaut pour cet ordinateur et ce navigateur. Activez-le aussi sur votre téléphone. | هذا الإعداد خاص بهذا الحاسوب وهذا المتصفح. فعّلوه أيضًا على هاتفكم. |
| `proSettings.notifications.enable` | Activer les notifications | تفعيل الإشعارات |
| `proSettings.notifications.waiting` | En attente de votre réponse… | في انتظار جوابكم… |
| `proSettings.notifications.waitingHelp` | Répondez à la question de votre téléphone ou de votre navigateur. | أجيبوا عن سؤال هاتفكم أو متصفحكم. |
| `proSettings.notifications.enabled` | Les notifications sont activées sur cet appareil. | الإشعارات مفعّلة على هذا الجهاز. |
| `proSettings.notifications.enabledText` | Rendo vous préviendra ici quand un client réserve, confirme ou annule. | سيُنبّهكم Rendo هنا عندما يحجز زبون موعدًا أو يؤكده أو يلغيه. |
| `proSettings.notifications.testSent` | Une notification d'essai vient de s'afficher en haut de votre écran. | ظهر للتو إشعار تجريبي في أعلى شاشتكم. |
| `proSettings.notifications.disable` | Désactiver sur cet appareil | إيقاف الإشعارات على هذا الجهاز |
| `proSettings.notifications.disabledDone` | Les notifications sont désactivées sur cet appareil. | تم إيقاف الإشعارات على هذا الجهاز. |
| `proSettings.notifications.denied` | Les notifications sont bloquées pour Rendo sur cet appareil. | الإشعارات محظورة على Rendo في هذا الجهاز. |
| `proSettings.notifications.denied.howTitle` | Pour les débloquer | لإلغاء الحظر |
| `proSettings.notifications.denied.app.1` / `.2` / `.3` | Ouvrez les Paramètres du téléphone. / Touchez « Applications », puis « Rendo ». / Touchez « Notifications », puis activez-les. | افتحوا إعدادات الهاتف. / اضغطوا على «التطبيقات»، ثم «Rendo». / اضغطوا على «الإشعارات»، ثم فعّلوها. |
| `proSettings.notifications.denied.chrome.1` / `.2` / `.3` | Touchez l'icône à gauche de l'adresse, en haut. / Touchez « Autorisations », puis « Notifications ». / Choisissez « Autoriser ». | اضغطوا على الأيقونة بجانب العنوان في الأعلى. / اضغطوا على «الأذونات»، ثم «الإشعارات». / اختاروا «السماح». |
| `proSettings.notifications.denied.desktop.1` / `.2` / `.3` | Cliquez sur l'icône à gauche de l'adresse. / Ouvrez « Notifications » et choisissez « Autoriser ». / Rechargez la page. | انقروا على الأيقونة بجانب العنوان. / افتحوا «الإشعارات» واختاروا «السماح». / أعيدوا تحميل الصفحة. |
| `proSettings.notifications.denied.iphone.1` / `.2` / `.3` | Ouvrez les Réglages de l'iPhone. / Touchez « Notifications », puis « Rendo ». / Activez « Autoriser les notifications ». | افتحوا إعدادات iPhone. / اضغطوا على «الإشعارات»، ثم «Rendo». / فعّلوا «السماح بالإشعارات». |
| `proSettings.notifications.denied.after` | Revenez ensuite ici : l'écran se mettra à jour tout seul. | عودوا بعد ذلك إلى هنا: ستتحدّث الشاشة تلقائيًا. |
| `proSettings.notifications.iphone.title` | Sur iPhone, ajoutez d'abord Rendo à votre écran d'accueil | على iPhone، أضيفوا Rendo أولًا إلى شاشتكم الرئيسية |
| `proSettings.notifications.iphone.1` / `.2` / `.3` | Dans Safari, touchez le bouton Partager. / Choisissez « Sur l'écran d'accueil ». / Ouvrez Rendo depuis la nouvelle icône, puis revenez ici. | في Safari، اضغطوا على زر المشاركة. / اختاروا «إضافة إلى الشاشة الرئيسية». / افتحوا Rendo من الأيقونة الجديدة، ثم عودوا إلى هنا. |
| `proSettings.notifications.iphone.update` | Il faut un iPhone à jour (iOS 16.4 ou plus récent). | يلزم iPhone محدَّث (iOS 16.4 أو أحدث). |
| `proSettings.notifications.unsupported` | Ce navigateur ne peut pas afficher les notifications de Rendo. | لا يستطيع هذا المتصفح عرض إشعارات Rendo. |
| `proSettings.notifications.unsupported.how` | Ouvrez Rendo dans Chrome, Edge, Firefox ou Safari. | افتحوا Rendo في Chrome أو Edge أو Firefox أو Safari. |
| `proSettings.notifications.error` | Les notifications n'ont pas pu être activées. Réessayez dans un instant. | تعذّر تفعيل الإشعارات. أعيدوا المحاولة بعد قليل. |
| `proSettings.backLabel`, `proSettings.back`, `common.offline` | *(existants)* | |

Les mots entre guillemets des étapes (« Applications », « Autorisations », « Sur l'écran d'accueil »…) sont ceux des téléphones **à la date du ticket** : à vérifier sur le téléphone du porteur et sur un iPhone au moment du ticket, et à corriger s'ils ont changé.

### Notifications
| Clé | Français | Arabe |
|---|---|---|
| `push.booked.title` | Nouveau rendez-vous | موعد جديد |
| `push.booked.body` | {client} · {when} | {client} · {when} |
| `push.confirmed.title` | Rendez-vous confirmé | تأكيد موعد |
| `push.confirmed.body` | {client} · {when} | {client} · {when} |
| `push.cancelled.title` | Rendez-vous annulé par le client | موعد ألغاه الزبون |
| `push.cancelled.body` | {client} · {when} | {client} · {when} |
| `push.when.today` | aujourd'hui à {time} | اليوم على الساعة {time} |
| `push.when.tomorrow` | demain à {time} | غدًا على الساعة {time} |
| `push.when.date` | {weekday} {day} {month} à {time} | {weekday} {day} {month} على الساعة {time} |
| `push.test.title` | Notifications activées | تم تفعيل الإشعارات |
| `push.test.body` | Rendo vous préviendra ici quand un client réserve, confirme ou annule. | سيُنبّهكم Rendo هنا عندما يحجز زبون موعدًا أو يؤكده أو يلغيه. |

`{time}` : « 14 h 30 » en français, « 14:30 » en arabe (règle de `principes.md`, 3.1). « موعد ألغاه الزبون » reprend `proAgenda.status.cancelledByClient` (« ألغاه الزبون »). Dans les textes arabes, « Rendo » et les noms latins sont isolés.

## 10. Questions et points pour l'équipe
- **Porteur — question 2** : la notification montre le **nom du client et le moment** (« Karim Benali · demain à 14 h 30 »), jamais le numéro ni le métier ; sur l'écran verrouillé, c'est le réglage du téléphone qui décide de masquer ou non. *Par défaut : oui (variante A).* À trancher aussi par le PO.
- **Porteur — question 3** : les notifications s'activent **seulement depuis les Réglages** (pas d'encadré sur l'agenda pour les proposer). *Par défaut : oui* ; à revoir après l'essai si des professionnels ne les trouvent pas.
- **PO** : textes ; notification d'essai à l'activation (proposée) ; « Rendez-vous confirmé » aussi quand le client confirme depuis C4 (proposé, même événement) ; vérifier la variante A au regard de la CNDP.
- **Architecte** :
  - Une notification envoyée par le serveur est **chiffrée** de bout en bout jusqu'au téléphone, mais elle passe par le service de notification du navigateur (Google, Apple, Mozilla, Microsoft) : à citer sur la page « Confidentialité » (037). Durée pendant laquelle une notification attend un téléphone hors réseau (`TTL`) : je propose **24 heures** (au-delà, l'information est dans l'agenda).
  - Données envoyées dans la notification : seulement titre, texte, adresse de P6, étiquette ; aucun identifiant de client.
  - Lire l'état de l'autorisation et suivre ses changements (`permissions.query`) ; détection de l'iPhone hors écran d'accueil.
  - Dans l'appli Android (délégation des notifications, ticket 006) : la question est celle d'Android, et un refus se règle dans les paramètres de l'appli (étapes `denied.app`). À vérifier au ticket 025.
- **P9** : la ligne « Confidentialité » (037) s'ajoute dans le même groupe ; 024 et 037 touchent tous deux P9 : pas en même temps (LISEZMOI des tickets).

## 11. Ce qui n'a pas pu être vérifié
- Rendu des notifications sur le vrai téléphone Android du porteur (appli et Chrome), sur un iPhone, sur Windows ; libellés exacts des paramètres d'Android et d'iOS.
- Comportement de la notification d'essai et du remplacement par étiquette sur chaque système.
- Polices des thèmes (police du système dans la maquette).
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-19 — création (designer). Statut : à valider par le porteur.
