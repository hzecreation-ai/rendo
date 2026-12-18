# Maquette — P6 Ouvrir un rendez-vous et l'annuler (tickets 018 et 021-f)

*Version 2 du 2026-12-16, rédigée par le designer. Statut : **à valider par le porteur**. Textes : relus et fixés par le product-owner le 2026-12-16 (avis reporté) ; **l'arabe est à faire relire par un locuteur natif**.*
*Planche : `p6-rendez-vous.html`. Texte du message d'annulation : `messages-whatsapp.md`. Sources : ticket 018 (CA1 à CA6, décisions du PO : plus de bouton « Annuler » dès l'heure de début, aucune mention de fuseau) ; 021-f (CA1 à CA5 : état des messages, réponse du client) ; 021-c (message d'annulation, 5 minutes au plus) ; 016 et `p5-agenda.md` (statuts, menu, logo) ; `architecture.md` 5.2 (`Reminder`, `Appointment`), 6.1, 7.2 (P6 : « Rejoindre la visio près de l'heure, sinon Annuler »), 8.1, 10 ; décisions 17.12, 25, 26, 34 ; `principes.md` 1, 3, 4 ; `themes.md` 4.*

---

## 1. Problème
Le professionnel ouvre un rendez-vous depuis son agenda, au bureau sur son ordinateur ou dehors sur son téléphone. Il veut savoir **quand**, **avec qui**, **en visio ou sur place**, et surtout **si le client vient** (a-t-il confirmé ? le rappel est-il arrivé ?). Parfois il doit **annuler** (empêchement) : il veut être sûr que le client sera prévenu, et savoir **ce qu'il recevra**. Il ne doit pas pouvoir annuler par erreur.

## 2. Proposition

### 2.1 Ordinateur (planche 1)
- Lien **« Votre agenda »** (flèche retour) en haut ; le menu de côté reste, « Agenda » actif.
- Ligne de titre : **nom du client** (`h1`, le nom tapé à la réservation, `bookedName`) et son **statut** (étiquettes de P5 : « Réservé », « Confirmé », « Annulé par le client », « Annulé par vous », et « Passé » en plus) ; au bout de la ligne, le seul bouton : **« Annuler le rendez-vous »**, à contour framboise avec une croix.
- Deux colonnes :
  - à gauche, carte **« Rendez-vous »** (jour en entier, heure de début et de fin, mode, « Réservé le {jour} à {heure} ») et carte **« Client »** (nom, numéro WhatsApp en entier, lien « Voir la fiche du client ») ;
  - à droite, carte **« Messages WhatsApp »** (ticket 021-f) : en tête, **« Réponse du client »** (« Pas encore de réponse », « A confirmé le {jour} à {heure} », « A annulé le {jour} à {heure} ») ; puis une ligne par message (rappel de la veille, rappel une heure avant, message d'annulation) avec son **état en mot et icône** et une date.
- Aucune mention « heure du Maroc » (décision 26).

### 2.2 Téléphone (planche 2)
- Écran secondaire : barre du haut avec une **flèche retour** (« Retour à l'agenda ») et « Rendez-vous » ; **pas de menu du bas** (il prendrait la place du bouton, et on revient par la flèche).
- Nom et statut, puis **une seule carte** (jour, heure, mode, numéro, « Voir la fiche du client »), puis la carte « Messages WhatsApp », puis « Réservé le… » en petit.
- **« Annuler le rendez-vous »** en bas, pleine largeur, à portée du pouce.

### 2.3 Annuler en deux temps, sur le même écran (planches 1b, 2b, 2f)
1. Un appui sur « Annuler le rendez-vous » **remplace le bouton par un encadré** (bord framboise) ; sur téléphone la barre du bas disparaît et l'encadré prend sa place dans la page.
2. L'encadré dit : **« Annuler ce rendez-vous ? »**, redit le jour et l'heure, « Le créneau redeviendra libre pour vos clients. Ce message sera envoyé à {client} sur WhatsApp : », et **montre le message exact** (texte de `annulation_par_le_professionnel`, dans la langue du client, avec les vraies variables).
3. Deux boutons : **« Oui, annuler le rendez-vous »** (framboise plein, le seul bouton plein) et « Non, garder le rendez-vous » (contour).
4. Si un message précédent est **en échec** (numéro sans WhatsApp…), l'encadré l'ajoute : « Les rappels n'ont pas pu être envoyés à ce numéro. Ce message risque de ne pas arriver : prévenez aussi votre client vous-même. »
5. Après « Oui » : message vert « Rendez-vous annulé. Le message WhatsApp sera envoyé à {client} dans quelques minutes. » (on annonce l'envoi, jamais la réception : S-046), statut « Annulé par vous », le message d'annulation apparaît en tête de la liste (« Prévu · part dans quelques minutes »), les deux rappels passent à « Pas envoyé ». Plus aucun bouton.

**Quand les messages ne partent pas encore** (WhatsApp pas branché pour de vrai, interrupteur `REMINDERS_VISIBLE` éteint ; règle S-046, avis PO du 2026-12-16, partie 3 ; planches 2g à 2i) : l'encadré ne montre **ni aperçu ni phrase d'envoi**. Il dit « {jour}, {début} – {fin}. Le créneau redeviendra libre pour vos clients. Pensez à prévenir {client} vous-même. » (`cancelConfirm.textNoMessage`) ; après « Oui » : « Rendez-vous annulé. Pensez à prévenir {client} vous-même. » (`cancelDoneNoMessage`). Les deux boutons ne changent pas. Le `Reminder` d'annulation est créé quand même (018 CA3) : seul l'écran change.

Sans JavaScript : « Annuler le rendez-vous » est un lien vers la même page avec `?annuler` (le serveur rend l'encadré) ; « Oui » envoie un formulaire avec une clé d'idempotence (deux envois = un seul effet, ticket 018).

### 2.4 Messages WhatsApp : mots des états (ticket 021-f)
| Statut `Reminder` | Mot | Icône | Ligne dessous |
|---|---|---|---|
| `PLANNED` | Prévu | horloge | « {jour} à {heure} » (`dueAt`) ; pour le message d'annulation : « Part dans quelques minutes » |
| `SENT` | Envoyé | coche | « Envoyé le {jour} à {heure} » (`sentAt`) |
| `DELIVERED` | Reçu | double coche | idem |
| `READ` | Lu | œil | idem |
| `FAILED` | Échec | « ! » framboise | phrase d'erreur : `noWhatsApp` ou `other` (texte normal) |
| `SKIPPED` | Pas envoyé | tiret gris | raison déduite (2.5) |

Couleurs : « Prévu » en texte secondaire ; « Envoyé / Reçu / Lu » en vert de réussite ; « Pas envoyé » en gris « annulé » ; « Échec » en framboise. **Toujours le mot et l'icône** (jamais la couleur seule). Pas de reproduction des coches bleues de WhatsApp.

Ordre des lignes : message d'annulation (s'il existe) en premier, puis rappel de la veille, rappel une heure avant. Un rappel qui n'existe pas en base n'est pas affiché.

### 2.5 Raison d'un message « Pas envoyé » (`SKIPPED`)
Le modèle ne garde pas la raison ; l'écran la déduit (proposition, à confirmer par l'architecte) :
- rendez-vous annulé et `cancelledAt` avant `dueAt` → « Le rendez-vous a été annulé avant. » ;
- rappel de la veille sauté à la réservation (`dueAt` avant `createdAt`) → « Le rendez-vous a été réservé moins de 24 heures avant. » ;
- sinon (envoi trop tard, 021-c CA6) → « Il n'a pas pu partir à temps. »

### 2.6 Dans l'agenda (P5, ticket 021-f CA1 ; planche 5a)
- La réponse du client se voit déjà par le statut de la ligne (« Confirmé », « Annulé par le client »).
- **Un message en échec** ajoute une étiquette framboise **« Message en échec »** avec l'icône « ! », sur la ligne (Jour, Semaine en liste) ; dans la grille de la semaine, l'icône « ! » se place en tête du bloc et « message en échec » s'ajoute au nom lu. « Échec » reprend le mot de l'état sur P6, et ne se confond pas avec « Pas envoyé » (gris), qui désigne un rappel normalement sauté (avis PO du 2026-12-16, Q7). Seulement pour un rendez-vous **à venir et non annulé**.
- La même étiquette s'affiche sous le nom, sur P6.

### 2.7 Place de la visio (étape 6, ticket 022-d)
Pour un rendez-vous en visio, **« Rejoindre la visio » (plein)** viendra : sur ordinateur, au bout de la ligne du nom, **à côté** de « Annuler le rendez-vous » (à contour) ; sur téléphone, dans la barre du bas, **au-dessus** de « Annuler ». Pendant la fenêtre de la visio, il devient l'action principale. À l'étape 5, rien (zones jaunes de la planche seulement). Après l'heure de début, il reste seul (plus d'« Annuler »).

## 3. Justification
- **Le nom du client en titre** : c'est ce que le professionnel cherche d'abord ; le titre de barre « Rendez-vous » sur téléphone n'est qu'un repère.
- **« Annuler » à contour, même quand c'est la seule action** (`themes.md` 4) : il ne se confond pas avec une action principale positive, et ne tente pas un appui rapide. Le ticket 018 en fait l'« action principale » de l'écran : elle l'est, sous la forme réservée à l'annulation.
- **Montrer le message exact avant d'annuler** : la consigne « ce que le client recevra » ; le professionnel annule en connaissance de cause et n'a pas besoin d'écrire lui-même au client (sauf si les messages échouent, ce qui est dit). **Jamais de promesse fausse** : si le message ne partira pas, l'écran ne le montre pas et demande au professionnel de prévenir lui-même (S-046) ; sinon le client viendrait pour rien.
- **« Réponse du client » en tête de la carte des messages** : répond à « est-ce qu'il vient ? » d'un coup d'œil, et dit « Pas encore de réponse » (état demandé), que le statut « Réservé » ne dit pas aussi clairement.
- **Pas de bouton « Renvoyer », ni « Appeler », ni « Écrire sur WhatsApp »** : hors périmètre (021-f, 13.4) ; le numéro est écrit en entier et peut être copié.
- **Pas de menu du bas sur téléphone** : écran de détail, un seul chemin de retour ; la barre du bas garde toute la place pour le bouton.
- **Confirmation sur le même écran** (principes 1), pas de fenêtre par-dessus : marche sans JavaScript, au lecteur d'écran et au clavier sans piège.

## 4. Action principale (une seule)
**Annuler le rendez-vous** (contour framboise) tant que le rendez-vous n'a pas commencé et n'est pas annulé. À l'étape de confirmation : **Oui, annuler le rendez-vous** (framboise plein). Commencé, passé ou annulé : aucune action (à l'étape 6, « Rejoindre la visio » pour la visio pendant sa fenêtre). Introuvable : « Retour à l'agenda ».

## 5. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Réservé, pas de réponse, rappels prévus | « Pas encore de réponse » ; deux lignes « Prévu » | 1a (Argile fr, ordinateur) |
| Confirmé, rappel de la veille lu | « A confirmé le… » ; « Lu », « Prévu » | 1c (Encre ar), 2a (Argile fr) |
| Confirmation d'annulation | Encadré framboise, aperçu du message | 1b, 2b |
| Juste après l'annulation | Message vert, « Annulé par vous », message d'annulation « Prévu », rappels « Pas envoyé » | 2c (Nuit et safran ar) |
| Message d'annulation parti | « Envoyé », « Reçu » ou « Lu » avec la date ; « Annulé par vous le {jour} à {heure} » en petit | (comme 2c) |
| Annulé par le client | « A annulé le… » ; rappel suivant « Pas envoyé » ; aucun bouton | 2d (Encre fr) |
| Message en échec | « Échec » + phrase ; étiquette « Message en échec » sous le nom | 2e |
| Confirmation avec messages en échec | Encadré d'erreur dans la confirmation | 2f |
| Messages pas encore branchés (`REMINDERS_VISIBLE` éteint) : confirmation | Encadré sans aperçu ni phrase d'envoi : « Pensez à prévenir {client} vous-même. » | 2g (Argile fr), 2h (Encre ar) |
| Messages pas encore branchés : juste après l'annulation | « Rendez-vous annulé. Pensez à prévenir {client} vous-même. » ; pas de carte « Messages WhatsApp » | 2i (Argile fr, Encre ar) |
| Rendez-vous réservé moins de 24 h avant | Rappel de la veille « Pas envoyé » : « réservé moins de 24 heures avant » | — |
| Commencé (heure de début atteinte) | Message d'information, pas de bouton, numéro visible | 3a |
| Passé | Étiquettes « Confirmé » (ou « Réservé ») et « Passé », pas de bouton | 3b |
| Chargement | ~~Squelette ; bouton inactif~~ *Remplacé le 2026-12-18 (ticket 046)* : l'écran d'avant (agenda ou fiche) reste affiché, fine barre du thème en haut (`indicateur-de-chargement.md`) | 3c |
| Erreur d'annulation (réseau) | Encadré d'erreur dans la confirmation, qui reste ouverte | 3d |
| Annulé par le client entre-temps | « Ce rendez-vous vient d'être annulé par le client. Aucun message ne lui sera envoyé. » ; écran mis à jour | 3e |
| Commencé entre-temps | « Ce rendez-vous vient de commencer : il ne peut plus être annulé ici. » | (texte de 3e) |
| Introuvable (supprimé, autre professionnel, adresse fausse) | Titre, phrase, « Retour à l'agenda » ; rien ne dit s'il existe chez un autre | 3f |
| Client qui a réservé dans l'autre langue | Aperçu du message dans la langue du client, avec la mention « (en arabe, la langue du client) » | 3g |
| Erreur au chargement | `proAppointment.loadFailed` + « Réessayer » (plein) | — |
| Interrupteur `REMINDERS_VISIBLE` éteint | Pas de carte « Messages WhatsApp » ni d'étiquette « Message en échec » ; **ni aperçu du message d'annulation ni phrase d'envoi** (voir les deux lignes au-dessus ; S-046). Remplace la version 1, qui gardait l'aperçu | 2g à 2i |
| Police à 200 % | Une colonne, icônes masquées, bouton à la suite du contenu | 4a |
| 320 px, arabe, nom très long, numéro étranger | Nom entier sur plusieurs lignes | 4b |
| Mise à jour | La page se met à jour au retour sur l'onglet (réponse du client, état des messages), sans bouger le focus | — |

## 6. Clavier et lecteur d'écran
- Ordre : menu (ordinateur) → « Votre agenda » → nom (`h1`) et statut → « Annuler le rendez-vous » → carte « Rendez-vous » → carte « Client » (numéro, « Voir la fiche du client ») → carte « Messages WhatsApp ». Sur téléphone : flèche retour → nom → cartes → bouton du bas.
- La flèche retour du téléphone porte le nom « Retour à l'agenda ».
- Numéro : précédé d'un texte caché « Numéro WhatsApp : », dans un `<span dir="ltr">` isolé.
- Chaque ligne de message est lue en entier : « Rappel de la veille, lu, envoyé le lundi 14 décembre à 18 h 00 ». Les icônes sont décoratives.
- Confirmation : le focus va sur la question (`h2`, `tabindex="-1"`) ; Échap ou « Non, garder le rendez-vous » referment et rendent le focus à « Annuler le rendez-vous » ; après « Oui », le message de réussite est dans `role="status"` et reçoit le focus.
- L'aperçu du message porte `lang` de sa langue (« ar » dans une page française) pour être bien lu.
- Titre de l'onglet : « Rendez-vous · {client} ».

## 7. Thèmes, mode sombre, police, petit écran
- **Argile** (1a, 1b, 2a, 2b, 2e, 2f, 2g, 2i, 3a, 3c à 3g, 4, 5a), **Encre** (1c, 2d, 2h, 2i, 3b), **Nuit et safran** (2c) : mêmes places. Les couleurs de statut, d'échec et d'annulation sont communes aux trois (`themes.md` 4 : framboise 6,9:1 sur blanc, vert 5,6:1, gris 6,9:1, ambre 5,1:1 ; bords à contour framboise 6,9:1). La bulle de l'aperçu est grise et neutre (#1F1F24 sur #F1F1F3, plus de 14:1), la même dans les trois thèmes.
- **Logo** dans le menu : celui de Rendo, couleurs prune, quel que soit le thème (`logo.md`).
- **Mode sombre** : `color-scheme: light` (pas de thème sombre en V1) ; à vérifier sur l'appareil.
- **Police à 200 %** et zone de contenu sous 48 em : une seule colonne ; icônes des lignes masquées sous 20 em ; l'état d'un message passe sous son nom ; le bouton n'est plus fixé en bas (sous 30 em de haut).
- **320 px** : rien ne déborde ; le numéro peut passer à la ligne à 200 %.

## 8. Critères d'acceptation (pour le développeur)
1. P6 s'ouvre depuis une ligne (Jour), un bloc (Semaine) de l'agenda ; « Votre agenda » (ordinateur) ou la flèche (téléphone) ramène à l'agenda **sur l'affichage et la période d'où l'on vient**.
2. Seul le professionnel du rendez-vous peut l'ouvrir ; pour un autre, la même page « introuvable » qu'un rendez-vous supprimé (test « A ne voit rien de B », 018 CA4).
3. Le titre est le nom tapé à la réservation ; « Voir la fiche du client » mène à la fiche (écran provisoire tant que 019 n'est pas fusionné) ; le numéro est entier, de gauche à droite aussi en arabe (018 CA5).
4. Jour et heures du Maroc, sans « heure du Maroc » ni « GMT » (décision 26).
5. « Annuler le rendez-vous » : contour framboise avec croix, jamais plein ; présent 1 minute avant le début, absent à l'heure de début, et sur un rendez-vous annulé ou passé (018 CA2).
6. Un appui ouvre la confirmation sur la même page (aussi sans JavaScript, `?annuler`) ; seul « Oui, annuler le rendez-vous » annule (018 CA2, CA3). `REMINDERS_VISIBLE` allumé : `cancelConfirm.text` et l'aperçu du message construit à partir des mêmes textes et variables que le modèle `annulation_par_le_professionnel`, dans la langue du rendez-vous. Éteint : `cancelConfirm.textNoMessage`, **aucun aperçu et aucun mot annonçant un envoi** (S-046 ; test des deux positions).
7. Après l'annulation : statut « Annulé par vous » ; plus de bouton. `REMINDERS_VISIBLE` allumé : `proAppointment.cancelDone` dans `role="status"` avec le focus, message d'annulation « Prévu » en tête et rappels restants « Pas envoyé ». Éteint : `proAppointment.cancelDoneNoMessage` dans `role="status"` avec le focus ; le `Reminder` d'annulation est tout de même créé en base (018 CA3).
8. Annulation refusée parce que le client a annulé ou que le rendez-vous a commencé entre-temps : le message correspondant s'affiche et l'écran montre le nouvel état ; erreur réseau : `proAppointment.error.cancelFailed`, confirmation toujours ouverte ; deux envois = un seul effet.
9. `REMINDERS_VISIBLE` allumé : la carte « Messages WhatsApp » montre la réponse du client et chaque message avec le mot et l'icône de son état (partie 2.4) et sa date ; un `FAILED` affiche `noWhatsApp` ou `other` ; un `SKIPPED` sa raison (2.5). Éteint : ni carte ni étiquette « Message en échec » (021-f CA4, test des deux positions).
10. P5 : un rendez-vous à venir et non annulé dont un message est `FAILED` porte l'étiquette `proAgenda.messageFailed` (ligne) ou l'icône « ! » et le nom lu complété (grille) ; aucune information portée par la couleur seule (021-f CA1, CA3).
11. À 320 px et à 200 %, `fr` et `ar`, trois thèmes : aucun texte coupé, aucun défilement horizontal ; bouton atteignable.
12. Au clavier : ordre de la partie 6 ; Échap ferme la confirmation ; focus visible.
13. axe sans violation critique ou sérieuse, trois thèmes, `fr` et `ar`, dans les états réservé, confirmation ouverte (avec et sans messages branchés), annulé par vous, échec.

## 9. Textes (pour relecture par le PO ; arabe à faire relire par un locuteur natif)

Écrits ici avec des espaces ordinaires ; dans les fichiers JSON, les espaces insécables du français suivent `principes.md` 3.5.

**Ticket 018**

| Clé | Français | Arabe |
|---|---|---|
| `proAppointment.pageTitle` *(onglet)* | Rendez-vous · {client} | موعد · {client} |
| `proAppointment.title` *(barre du téléphone)* | Rendez-vous | الموعد |
| `proAppointment.back` | Votre agenda | جدول مواعيدكم |
| `proAppointment.backLabel` *(nom de la flèche, téléphone)* | Retour à l'agenda | العودة إلى جدول المواعيد |
| `proAppointment.section.appointment` | Rendez-vous | الموعد |
| `proAppointment.section.client` | Client | الزبون |
| `proAppointment.bookedAt` | Réservé le {jour} à {heure} | تم الحجز يوم {jour} على الساعة {heure} |
| `proAppointment.cancelledAt` | Annulé par vous le {jour} à {heure} | ألغيتموه يوم {jour} على الساعة {heure} |
| `proAppointment.phoneLabel` *(lu seulement)* | Numéro WhatsApp : | رقم واتساب: |
| `proAppointment.openClient` | Voir la fiche du client | عرض بطاقة الزبون |
| `proAppointment.cancel` | Annuler le rendez-vous | إلغاء الموعد |
| `proAppointment.cancelConfirm.question` | Annuler ce rendez-vous ? | إلغاء هذا الموعد؟ |
| `proAppointment.cancelConfirm.text` | {jour}, {début} – {fin}. Le créneau redeviendra libre pour vos clients. Ce message sera envoyé à {client} sur WhatsApp : | {jour}، {début} – {fin}. سيصبح هذا الوقت متاحًا من جديد لزبائنكم. وستُرسل هذه الرسالة إلى {client} على واتساب: |
| `proAppointment.cancelConfirm.previewLabel` | Message WhatsApp, envoyé par Rendo | رسالة واتساب، يرسلها روندو |
| `proAppointment.cancelConfirm.previewOtherLanguage` | Message WhatsApp, envoyé par Rendo (en {langue}, la langue du client) | رسالة واتساب، يرسلها روندو (بـ{langue}، لغة الزبون) |
| `proAppointment.cancelConfirm.failedWarning` | Les rappels n'ont pas pu être envoyés à ce numéro. Ce message risque de ne pas arriver : prévenez aussi votre client vous-même. | تعذّر إرسال التذكيرات إلى هذا الرقم. قد لا تصل هذه الرسالة: أخبروا زبونكم بأنفسكم أيضًا. |
| `proAppointment.cancelConfirm.yes` | Oui, annuler le rendez-vous | نعم، إلغاء الموعد |
| `proAppointment.cancelConfirm.no` | Non, garder le rendez-vous | لا، الإبقاء على الموعد |
| `proAppointment.cancelConfirm.textNoMessage` *(messages pas encore branchés)* | {jour}, {début} – {fin}. Le créneau redeviendra libre pour vos clients. Pensez à prévenir {client} vous-même. | {jour}، {début} – {fin}. سيصبح هذا الوقت متاحًا من جديد لزبائنكم. لا تنسوا إخبار {client} بأنفسكم. |
| `proAppointment.cancelDone` | Rendez-vous annulé. Le message WhatsApp sera envoyé à {client} dans quelques minutes. | تم إلغاء الموعد. ستُرسل رسالة واتساب إلى {client} خلال دقائق. |
| `proAppointment.cancelDoneNoMessage` *(messages pas encore branchés)* | Rendez-vous annulé. Pensez à prévenir {client} vous-même. | تم إلغاء الموعد. لا تنسوا إخبار {client} بأنفسكم. |
| `proAppointment.started` | Ce rendez-vous a commencé : il ne peut plus être annulé ici. Pour prévenir votre client, utilisez son numéro. | بدأ هذا الموعد: لم يعد ممكنًا إلغاؤه هنا. لإخبار زبونكم، استعملوا رقمه. |
| `proAppointment.error.cancelFailed` | Le rendez-vous n'a pas pu être annulé. Vérifiez votre connexion, puis réessayez. | تعذّر إلغاء الموعد. تحقّقوا من الاتصال ثم أعيدوا المحاولة. |
| `proAppointment.error.alreadyCancelled` | Ce rendez-vous vient d'être annulé par le client. Aucun message ne lui sera envoyé. | ألغى الزبون هذا الموعد للتو. لن تُرسل إليه أي رسالة. |
| `proAppointment.error.started` | Ce rendez-vous vient de commencer : il ne peut plus être annulé ici. | بدأ هذا الموعد للتو: لم يعد ممكنًا إلغاؤه هنا. |
| `proAppointment.notFound.title` | Ce rendez-vous est introuvable | هذا الموعد غير موجود |
| `proAppointment.notFound.text` | Il a peut-être été supprimé avec la fiche du client. | ربما حُذف مع بطاقة الزبون. |
| `proAppointment.notFound.action` | Retour à l'agenda | العودة إلى جدول المواعيد |
| `proAppointment.loadFailed` | Ce rendez-vous n'a pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض هذا الموعد. أعيدوا المحاولة بعد قليل. |
| `proAgenda.status.*`, `proAgenda.past`, `proAgenda.timeRange` | *(existants, P5)* | |
| `common.retry` | *(existant)* Réessayer | إعادة المحاولة |

Le texte de l'aperçu lui-même vient des clés `whatsapp.*` de `messages-whatsapp.md` (partie 5).

**Ticket 021-f**

| Clé | Français | Arabe |
|---|---|---|
| `proAppointment.messages.title` | Messages WhatsApp | رسائل واتساب |
| `proAppointment.messages.reply.label` | Réponse du client : | ردّ الزبون: |
| `proAppointment.messages.reply.none` | Pas encore de réponse | لا ردّ بعد |
| `proAppointment.messages.reply.confirmed` | A confirmé le {jour} à {heure} | تم التأكيد يوم {jour} على الساعة {heure} |
| `proAppointment.messages.reply.cancelled` | A annulé le {jour} à {heure} | تم الإلغاء يوم {jour} على الساعة {heure} |
| `proAppointment.messages.kind.dayBefore` | Rappel de la veille | تذكير اليوم السابق |
| `proAppointment.messages.kind.hourBefore` | Rappel une heure avant | تذكير قبل ساعة |
| `proAppointment.messages.kind.cancellation` | Message d'annulation | رسالة الإلغاء |
| `proAppointment.messages.status.planned` | Prévu | مبرمج |
| `proAppointment.messages.status.sent` | Envoyé | أُرسل |
| `proAppointment.messages.status.delivered` | Reçu | وصل |
| `proAppointment.messages.status.read` | Lu | قُرئ |
| `proAppointment.messages.status.failed` | Échec | فشل الإرسال |
| `proAppointment.messages.status.skipped` | Pas envoyé | لم يُرسل |
| `proAppointment.messages.plannedAt` | {jour} à {heure} | {jour} على الساعة {heure} |
| `proAppointment.messages.plannedSoon` | Part dans quelques minutes | ستُرسل خلال دقائق |
| `proAppointment.messages.sentAt` | Envoyé le {jour} à {heure} | أُرسل يوم {jour} على الساعة {heure} |
| `proAppointment.messages.error.noWhatsApp` | Ce numéro n'a pas WhatsApp. Prévenez votre client vous-même. | هذا الرقم لا يستعمل واتساب. أخبروا زبونكم بأنفسكم. |
| `proAppointment.messages.error.other` | Le message n'a pas pu partir. Prévenez votre client vous-même. | تعذّر إرسال الرسالة. أخبروا زبونكم بأنفسكم. |
| `proAppointment.messages.skipped.cancelled` | Le rendez-vous a été annulé avant. | أُلغي الموعد قبل وقت الإرسال. |
| `proAppointment.messages.skipped.bookedLate` | Le rendez-vous a été réservé moins de 24 heures avant. | تم حجز الموعد قبل أقل من 24 ساعة. |
| `proAppointment.messages.skipped.late` | Il n'a pas pu partir à temps. | تعذّر إرساله في الوقت المناسب. |
| `proAgenda.messageFailed` | Message en échec | فشل إرسال رسالة |

Correspondance avec les clés prévues par 021-f : `.status.*` et `.kind.*` repris ; `.error.noWhatsApp` / `.other` repris ; ajouts : `.reply.*`, `.plannedAt`, `.plannedSoon`, `.sentAt`, `.skipped.*`, `proAgenda.messageFailed`.

## 10. Questions et points pour l'équipe
- **Porteur — montrer le message exact avant d'annuler** (question 3 du `LISEZMOI.md`). *Par défaut : oui*, recommandé par le PO, seulement quand le message partira vraiment (S-046).
- **Porteur — « Réponse du client » et état de chaque message** visibles sur P6 (question 4). *Par défaut : oui*, recommandé par le PO.
- ~~PO — mots des états~~ : **acceptés** par le PO le 2026-12-16 (S-045).
- ~~PO — étiquette dans l'agenda~~ : **« Message en échec »**, seulement pour un rendez-vous à venir et non annulé, fixée par le PO le 2026-12-16 (S-045).
- **Architecte — interrupteur de S-046** : lier l'aperçu et la phrase d'envoi à `REMINDERS_VISIBLE` (allumé en recette, en production seulement au 021-z avec `WHATSAPP_MODE=real`). À confirmer.
- **Architecte — raison d'un `SKIPPED`** déduite à l'affichage (partie 2.5) plutôt qu'enregistrée ; et l'adresse de P6 (`/pro/rendez-vous/{id}` proposée), avec retour à l'agenda sur l'affichage d'origine (cookie `agendaView` et `?date=`).
- **Architecte — aperçu du message** : construit par le serveur à partir des clés `whatsapp.*` ; un test vérifie qu'il est identique au texte envoyé au faux WhatsApp (021-c).
- **Dépendance** : l'aperçu demande que les textes du modèle d'annulation soient fixés par le PO avant le développement du 018.

## 11. Ce qui n'a pas pu être vérifié
- Rendu dans l'appli Android et sur un vrai téléphone, police système au maximum, mode sombre forcé.
- Contrastes de la bulle d'aperçu et de l'étiquette d'échec mesurés à l'outil (calculés à la main).
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-16 — création (designer).
- 2026-12-16 — version 2 : avis du PO reporté (`docs/revues/2026-12-16-maquettes-etape-5-po.md`) : « Message en échec » dans l'agenda, `cancelDone` qui annonce l'envoi et non la réception, état « messages pas encore branchés » sans aperçu ni promesse (S-046, planches 2g à 2i), clés `cancelConfirm.textNoMessage` et `cancelDoneNoMessage`.
