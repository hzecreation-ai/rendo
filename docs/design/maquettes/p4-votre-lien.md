# Maquette — P4 Votre lien (ticket 011)

*Version 1 du 2026-12-14, rédigée par le designer. Statut : **à valider par le porteur**. Textes : à relire par le product-owner ; **l'arabe est à faire relire par un locuteur natif**.*
*Planche : `p4-votre-lien.html`. Sources : ticket 011 ; décisions 13.8 et 16.2 ; `architecture.md` 7.2 ; `themes.md` partie 6 (lien « Changer le thème de votre page »).*

---

## 1. Problème
Le lien de réservation est **l'indispensable n° 1** du porteur (décision 13.8). À la fin de la mise en route, le professionnel doit comprendre que son lien est prêt et l'envoyer à ses clients **tout de suite**, là où ils sont : sur WhatsApp. Plus tard, il doit pouvoir le retrouver et le repartager en un geste.

## 2. Proposition
- **Premier passage** (étape 3 sur 3) : une coche dans un rond vert, le titre **« Votre lien est prêt »**, une phrase qui dit ce que feront les clients.
- **Le lien** dans une carte, en grand, lisible en entier, de gauche à droite (`rendo.ma/nadia-tazi`, sans « https:// » à l'écran ; copié et partagé avec).
- **Action principale : « Partager sur WhatsApp »** : ouvre WhatsApp (l'appli sur téléphone, WhatsApp Web sur ordinateur) avec un **message préparé** dans la langue du professionnel : « Bonjour, vous pouvez prendre rendez-vous avec moi ici : {lien} ». Le professionnel choisit ses contacts dans WhatsApp et peut modifier le message.
- **En second : « Copier le lien »** (bouton à contour). Après la copie, il devient « Lien copié » avec une coche, annoncé au lecteur d'écran.
- **Le message préparé est affiché** sous les boutons : le professionnel sait ce qui partira.
- **Sur téléphone seulement** : un lien « Partager autrement » ouvre le partage du téléphone (SMS, Instagram, e-mail…), **s'il existe** ; sinon, il n'apparaît pas.
- Une **astuce** : « Vous pouvez aussi le mettre dans votre bio Instagram ou votre statut WhatsApp. »
- Au premier passage seulement : **« Aller à votre agenda »** (ticket 011, CA4) ; ensuite le menu apparaît.
- **Depuis le menu** (« Votre lien ») : même contenu, titre « Votre lien », sans coche ni lien vers l'agenda. Au ticket 032-z, le lien discret « Changer le thème de votre page » s'ajoutera ici (`themes.md` partie 6) ; il n'est **pas** au premier passage.

## 3. Justification
- WhatsApp est l'outil de tous les jours des professionnels et de leurs clients au Maroc ; le partager directement évite « copier, ouvrir WhatsApp, coller ».
- Bouton principal de la couleur du thème, pas vert WhatsApp : la règle « un écran, une action » et la cohérence du thème passent avant ; le mot « WhatsApp » et l'icône de bulle suffisent à le reconnaître. Pas de logo WhatsApp (règles de marque à respecter et image externe).
- Le message préparé au vouvoiement, court, sans nom de produit : c'est le professionnel qui parle à ses clients.
- « Partager autrement » en simple lien : utile pour Instagram ou les SMS, sans faire concurrence au bouton principal.

## 4. Action principale (une seule)
**Partager sur WhatsApp.** En secondaire : « Copier le lien » ; liens : « Partager autrement » (téléphone), « Aller à votre agenda » (premier passage).
Exception : si le lien n'a pas pu s'afficher, l'action principale devient « Réessayer » et les boutons de partage disparaissent.

## 5. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Premier passage | Coche, « Votre lien est prêt », étape 3 sur 3, « Aller à votre agenda » | 1a, 2a, 2b |
| Depuis le menu | Titre « Votre lien », menu actif sur « Votre lien » | 1b, 2c |
| Lien copié | « Lien copié » avec coche ; annoncé ; redevient « Copier le lien » au geste suivant | 2c |
| Chargement (depuis le menu) | ~~Squelette ; « Chargement… » lu~~ *Remplacé le 2026-12-18 (ticket 046)* : l'écran d'avant reste affiché, fine barre du thème en haut ; « Chargement… » lu si l'attente dépasse une seconde (`indicateur-de-chargement.md`) | 3a |
| Erreur de chargement | Encadré d'erreur, « Réessayer » | 3b |
| Copie refusée | Encadré d'erreur ; le lien est sélectionné en entier | 3c |
| Vide : pas de créneaux | Information + lien « Indiquer vos créneaux » ; partage possible | 3d |
| Hors ligne | Encadré gris ; « Copier » marche si le lien est affiché | 3e |
| Lien très long | Passe à la ligne n'importe où, jamais coupé | 3f |
| Police à 200 % | Tout en colonne ; boutons à la suite du lien | 3g |
| 320 px, arabe | Rien ne déborde | 3h |

## 6. Clavier et lecteur d'écran
- Ordre : titre → phrase → lien → « Partager sur WhatsApp » → « Copier le lien » → message préparé → « Partager autrement » → « Aller à votre agenda ». Sur téléphone, les boutons sont visuellement en bas mais **suivent le lien dans l'ordre du code**.
- À l'arrivée au premier passage, le focus est sur le titre « Votre lien est prêt » (annoncé).
- Le lien est un texte, étiqueté « Votre lien de réservation » ; il se lit de gauche à droite même en arabe (`<bdi dir="ltr">`).
- « Partager sur WhatsApp » est un lien (`<a>`) qui ouvre une autre fenêtre ou l'appli ; il l'annonce (« s'ouvre dans WhatsApp », texte réservé au lecteur d'écran).
- La confirmation « Lien copié. » est dans une zone `role="status"`.

## 7. Thèmes, mode sombre, police, petit écran
- **Argile** (1a, 2a, 2b, 3), **Nuit et safran** (2c), **Encre** (1b) : mêmes places. Le vert de « Lien copié » et du rond est la couleur commune de réussite (`--color-success`, 6,5:1 sur blanc).
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil.
- **Police à 200 %** : la barre du bas n'est plus fixée sous 30 em de haut.
- **320 px** : aucun débordement ; le lien passe à la ligne.

## 8. Critères d'acceptation (pour le développeur)
1. Le lien affiché est l'adresse complète de la page C1 (`{adresse du site}/{slug}`), construite à partir de la variable d'environnement de l'adresse du site ; à l'écran sans « https:// », copié et partagé avec.
2. « Partager sur WhatsApp » ouvre `https://wa.me/?text=` suivi du message `proLink.shareMessage` encodé, dans la langue de l'interface du professionnel ; sur téléphone, l'appli WhatsApp s'ouvre ; sur ordinateur, WhatsApp Web dans un nouvel onglet.
3. « Copier le lien » copie l'adresse complète ; le bouton devient « Lien copié » avec une coche ; « Lien copié. » est annoncé (`role="status"`).
4. Copie refusée : message `proLink.copyFailed` et lien sélectionné en entier.
5. « Partager autrement » n'apparaît que si le partage du téléphone existe (`navigator.share`), et jamais sur ordinateur.
6. Premier passage : titre `proLink.titleReady`, étape « 3 sur 3 », lien « Aller à votre agenda » ; depuis le menu : titre `proLink.title`, menu avec « Votre lien » actif, ni coche ni lien vers l'agenda.
7. Professionnel sans aucune plage : information `proLink.noSlots` avec un lien vers P3 ; le partage reste possible.
8. Un lien de 80 caractères s'affiche en entier, sans « … » ni défilement horizontal, à 320 px.
9. À 320 px et police à 200 %, `fr` et `ar` : aucun texte coupé ; « Partager sur WhatsApp » atteignable.
10. Au clavier seul : on atteint et active les deux boutons ; focus visible ; axe sans violation critique ou sérieuse dans les trois thèmes, `fr` et `ar`.
11. Test de bout en bout « prêt en deux minutes » (ticket 011, CA5) : P1 → P2 → P3 (une proposition cochée) → P4 sans erreur, `fr` et `ar`.

## 9. Textes (pour relecture par le PO ; arabe à faire relire par un locuteur natif)

| Clé | Français | Arabe |
|---|---|---|
| `proSetup.step` + `proSetup.step.link` | Étape 3 sur 3 : votre lien | الخطوة 3 من 3: رابطكم |
| `proLink.titleReady` *(nouvelle)* | Votre lien est prêt | رابطكم جاهز |
| `proLink.title` | Votre lien | رابطكم |
| `proLink.intro` *(nouvelle)* | Partagez-le à vos clients. Ils choisiront leur créneau, sans rien installer. | شاركوه مع زبائنكم. سيختارون موعدهم دون تثبيت أي شيء. |
| `proLink.linkLabel` *(nouvelle)* | Votre lien de réservation | رابط الحجز الخاص بكم |
| `proLink.shareWhatsApp` | Partager sur WhatsApp | المشاركة عبر واتساب |
| `proLink.shareWhatsApp.srHint` *(nouvelle, lue)* | s'ouvre dans WhatsApp | يُفتح في واتساب |
| `proLink.copy` | Copier le lien | نسخ الرابط |
| `proLink.copied` | Lien copié | تم نسخ الرابط |
| `proLink.copyFailed` *(nouvelle)* | Le lien n'a pas pu être copié. Sélectionnez-le, puis copiez-le. | تعذّر نسخ الرابط. حدّدوه ثم انسخوه. |
| `proLink.shareMessage` | Bonjour, vous pouvez prendre rendez-vous avec moi ici : {lien} | مرحبًا، يمكنكم حجز موعد معي من هنا: {lien} |
| `proLink.preparedMessage` *(nouvelle)* | Message préparé : | الرسالة المُعدّة: |
| `proLink.shareOther` *(nouvelle)* | Partager autrement | مشاركة بطريقة أخرى |
| `proLink.tip` *(nouvelle)* | Vous pouvez aussi le mettre dans votre bio Instagram ou votre statut WhatsApp. | يمكنكم أيضًا وضعه في نبذتكم على إنستغرام أو في حالتكم على واتساب. |
| `proLink.goToAgenda` | Aller à votre agenda | الذهاب إلى جدول مواعيدكم |
| `proLink.noSlots` *(nouvelle)* | Vous n'avez pas encore de créneaux : vos clients ne peuvent pas encore réserver. | لم تحدّدوا أوقاتكم بعد: لا يمكن لزبائنكم الحجز الآن. |
| `proLink.addSlots` *(nouvelle)* | Indiquer vos créneaux | تحديد أوقاتكم |
| `proLink.loadFailed` *(nouvelle)* | Votre lien n'a pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض رابطكم. أعيدوا المحاولة بعد قليل. |
| `common.retry` | Réessayer | إعادة المحاولة |

## 10. Points pour l'équipe
- **Message préparé** : texte à fixer par le PO (ticket 011). Je propose de ne pas y mettre le nom du produit : c'est le professionnel qui écrit.
- **Partage du téléphone** (« Partager autrement ») : choix laissé au designer par le ticket 011 (CA2) ; je le propose en lien secondaire, sur téléphone seulement.
- **Lien « Changer le thème de votre page »** : prévu par `themes.md` sur cet écran ; il arrivera avec le ticket 032-z, jamais au premier passage (le thème n'est pas dans le parcours de deux minutes).
- **Avant le ticket 014**, la page du lien n'existe pas encore : un client qui l'ouvrirait verrait une page vide. Le partage réel n'a de sens qu'après l'étape 4 ; en étape 3, le porteur partage pour essayer.

## 11. Ce qui n'a pas pu être vérifié
- Ouverture de WhatsApp Web depuis un ordinateur sans WhatsApp connecté (WhatsApp propose alors de se connecter : à essayer en recette).
- Rendu sur un vrai téléphone, police système au maximum, mode sombre forcé.
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-14 — création (designer).
- 2026-12-14 — nom du produit (designer) : « RDV Pro » remplacé par « Rendo » et l'adresse d'exemple `rdv-pro.exemple` par `rendo.ma` (décision 28). L'adresse réelle reste celle de la variable d'environnement (critère 1).

- 2026-12-15 (décision 38, ticket 011-b) : le lien de réservation sort de l'inscription. Les états « premier passage » (1a, 2a, 2b) ne s'appliquent plus ; seule la version « menu » reste, ouverte depuis le bouton « Votre lien de réservation » de l'agenda.
