# Maquette — P5 Agenda, accueil de l'espace du professionnel (ticket 016)

*Version 1 du 2026-12-15, rédigée par le designer. Statut : **à valider par le porteur**. Textes : à relire par le product-owner ; **l'arabe est à faire relire par un locuteur natif**.*
*Planche : `p5-agenda.html`. Sources : ticket 016 (CA1 à CA7 et décisions du 2026-12-15) ; ticket 011-b (bouton « Votre lien de réservation ») ; décisions 15.2, 26 (aucune mention de fuseau chez le professionnel), 38 ; `architecture.md` 7.2 ; `themes.md` (statuts, annulation, jour en cours) ; `elements-de-base.md` (menu, règle des 26 em).*

---

## 1. Problème
Le professionnel ouvre son espace au bureau sur son ordinateur, ou dehors sur son téléphone, souvent d'un coup d'œil entre deux séances. Il veut savoir **qui vient, quand, en visio ou sur place**, et **si c'est confirmé ou annulé**. Il doit voir **aussitôt** un rendez-vous qui vient d'être pris (périmètre point 3). Et, depuis la décision 38, c'est ici qu'il **retrouve son lien** pour le partager.

## 2. Proposition
- **Une liste par jour** (« fil des jours »), du plus proche au plus lointain, jusqu'au dernier rendez-vous à venir. Les jours sans rendez-vous ne sont pas affichés.
- **Titre de chaque jour** : « Aujourd'hui » (étiquette au style « jour en cours » du thème) + « Mardi 15 décembre » ; « Demain, mercredi 16 décembre » ; ensuite le jour en entier. Sur ordinateur, à côté : « 3 rendez-vous ».
- **Chaque rendez-vous est une ligne entière cliquable** qui ouvre le rendez-vous (P6, ticket 018 ; écran provisoire avant) :
  - ordinateur : heure de début et de fin · nom du client · mode (icône et mot) · statut (étiquette) · chevron ;
  - téléphone : trois lignes : heure et statut ; nom ; mode.
- **Statuts**, toujours un mot et une icône (couleurs communes aux trois thèmes, `themes.md` partie 4) : « Réservé » (trois points, ambre), « Confirmé » (coche, vert), « Annulé par le client » et « Annulé par vous » (croix, gris ; la ligne passe en texte pâle).
- **Passés** : les rendez-vous d'aujourd'hui déjà terminés restent en haut de la journée, en texte pâle, avec le mot « Passé » ; les jours précédents ne sont plus dans l'agenda (l'historique est dans la fiche client, ticket 019).
- **Nouveau rendez-vous** : il apparaît sans recharger (toutes les 30 secondes et au retour sur l'onglet), avec une étiquette pleine « Nouveau » et un fond doux, jusqu'à ce que le professionnel quitte l'agenda ; il est annoncé au lecteur d'écran sans déplacer le focus.
- **« Votre lien de réservation »** : bouton à contour, **en haut**, visible sans défiler (au bout de la ligne du titre sur ordinateur, sous le titre sur téléphone).
- **Menu** : Agenda, Clients, **Votre lien**, Réglages (ordinateur : sur le côté ; téléphone : en bas). « Clients » et « Réglages » n'apparaissent qu'avec leurs tickets (019, 020). Le nom « Rendo » en haut du menu ramène à l'agenda (ticket 011-b, CA6). En bas du menu sur ordinateur : initiales, nom et « Se déconnecter » (jusqu'aux Réglages, où la déconnexion est prévue).

## 3. Justification
- **Liste plutôt que grille de semaine** (question 5 au porteur) : un professionnel a quelques rendez-vous par jour ; une grille de semaine serait surtout faite de cases vides, illisible sur téléphone, et la même grille ne marcherait pas sur les deux écrans. La liste est la même sur ordinateur et téléphone, se lit d'un coup d'œil, tient 30 rendez-vous par jour, et passe bien à 200 %. Une vue en semaine pourra venir plus tard si les entretiens la demandent.
- **Un écran, une action** : l'action principale est d'ouvrir un rendez-vous (CA1) ; les lignes entières sont cliquables. Le bouton du lien est **à contour** : présent, mais il ne fait pas concurrence. Dans les états vides, il devient le bouton plein (consigne du ticket 016).
- **« Votre lien » dans le menu en plus du bouton** (choix laissé au designer par la fiche 016) : le menu est l'endroit où l'on cherche un outil du compte ; le bouton est le rappel visible. L'entrée « Votre lien » était déjà dans le menu des maquettes validées (`elements-de-base`, P4).
- **Aucune mention de fuseau** (décision 26) : le professionnel est au Maroc, il lit ses heures.
- **« Annulé » en gris** et ligne pâle : un créneau libéré n'est pas une alerte (`themes.md`).
- **« Demain »** est utilisé ici (et pas sur C3) : la page est vivante, mise à jour toutes les 30 secondes et rechargée chaque jour ; « demain » y reste juste.

## 4. Action principale (une seule)
**Ouvrir un rendez-vous** (une ligne). Secondaire : « Votre lien de réservation » (contour), menu.
États vides : « Votre lien de réservation » (plein) ; sans créneaux : « Indiquer vos créneaux » (plein) et le lien en contour.
Erreur au premier affichage : « Réessayer ».

## 5. Règles d'affichage
| Règle | Détail |
|---|---|
| Rendez-vous montrés | Ceux d'aujourd'hui (même passés) et tous ceux à venir, annulés compris ; rien avant aujourd'hui. |
| Ordre | Par jour, puis par heure de début. |
| Heures | Début et fin : « 9 h 00 – 10 h 00 » (fr), « 09:00 – 10:00 » (ar) ; aucune mention de fuseau. |
| Statut | `BOOKED` → « Réservé » ; `CONFIRMED` → « Confirmé » ; `CANCELLED` par le client → « Annulé par le client » ; par le professionnel → « Annulé par vous ». |
| Passé | Rendez-vous d'aujourd'hui dont l'heure de fin est passée : mot « Passé », texte pâle ; le statut reste. |
| Nombre par jour | Ordinateur : toujours ; téléphone : à partir de 10 rendez-vous. Compte les rendez-vous non annulés. |
| Nouveau | Rendez-vous apparu pendant que l'agenda est ouvert (ou depuis la dernière visite de l'agenda, si l'architecte le juge simple) ; étiquette « Nouveau » jusqu'à ce que le professionnel quitte l'agenda. |
| Mise à jour | Toutes les 30 s et au retour sur l'onglet, sans recharger ni bouger le défilement ni le focus. |
| Jour en cours | Étiquette « Aujourd'hui » aux valeurs `--color-today-*` du thème. |

## 6. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Normal (passé, confirmé, réservé, annulé, nouveau) | | 1a, 1b, 2a, 2b |
| Aucun rendez-vous, créneaux indiqués | Carte : « Aucun rendez-vous pour le moment. », phrase du lien, **bouton plein** « Votre lien de réservation » (le bouton à contour du haut disparaît) | 3a |
| Aucun créneau indiqué | Carte : « Vous n'avez pas encore de créneaux. », **bouton plein** « Indiquer vos créneaux » (vers P3), bouton à contour « Votre lien de réservation » | 3b |
| Chargement | Squelette sous le bouton du lien | 3c |
| Hors ligne | Encadré gris avec « Dernière mise à jour : 14 h 05 » ; liste gardée | 3d |
| Erreur au premier affichage | Encadré d'erreur, « Réessayer », bouton du lien gardé | 3e |
| Erreur d'une mise à jour | Rien les deux premières fois ; après trois échecs de suite, même encadré que hors ligne (texte d'erreur) | — |
| 30 rendez-vous le même jour, nom très long | Toutes les lignes ; nom à la ligne | 3f |
| Police à 200 % | « Menu » en haut à la place du menu du bas | 4a |
| 320 px, arabe | Rien ne déborde | 4b |

## 7. Clavier et lecteur d'écran
- Ordre : menu (« Rendo », Agenda, Clients, Votre lien, Réglages, Se déconnecter) → titre → « Votre lien de réservation » → jours et leurs lignes. Sur téléphone, le menu du bas vient **après** le contenu dans l'ordre du code.
- Chaque jour est une `<section>` avec un titre `h2` ; les lignes sont une liste de liens.
- Nom complet de chaque ligne : « 16 h 00 à 17 h 00, Youssef El Idrissi, visio, confirmé » ; ligne passée : « …, passé » ; nouvelle : « nouveau, … ». Les icônes sont décoratives.
- Annonce d'un nouveau rendez-vous : zone `role="status"` (`aria-live="polite"`) : « Nouveau rendez-vous : Omar Kettani, mercredi 16 décembre à 9 h 00. » ; plusieurs d'un coup : « 3 nouveaux rendez-vous. ». Le focus ne bouge pas.
- Entrée active du menu : `aria-current="page"`.

## 8. Thèmes, mode sombre, police, petit écran
- **Argile** (1a, 2a, 3), **Encre** (1b, 4b), **Nuit et safran** (2b) : mêmes places. « Aujourd'hui » prend `--color-today-*` (plein terre cuite ; indigo clair bordé ; plein encre). Encre ajoute un trait au début de l'entrée active du menu.
- **Contrastes** : étiquettes de statut 5,6:1 et plus (couleurs communes) ; texte pâle des lignes passées et annulées = `--color-text-muted` (6,6:1 au moins) ; « Nouveau » : texte blanc sur la couleur du thème (6,3:1 au moins).
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil.
- **Police à 200 %** : sous 26 em de large, « Menu » en haut remplace le menu du bas ; heure et statut l'un sous l'autre ; sur ordinateur, les colonnes de la ligne passent sur deux lignes sous 48 em de large.
- **320 px** : rien ne déborde ; les mots arabes du menu du bas peuvent passer sur deux lignes.

## 9. Critères d'acceptation (pour le développeur)
1. `/pro` affiche les rendez-vous du professionnel connecté, d'aujourd'hui et à venir, regroupés par jour, dans l'ordre ; rien d'un autre professionnel (test « A ne voit rien de B »).
2. Chaque ligne est un seul lien vers le rendez-vous ; zone de 48 px de haut au moins.
3. Chaque statut a son mot et son icône ; aucune information portée par la couleur seule (« Passé », « Annulé par… » écrits).
4. Une réservation faite depuis un autre navigateur apparaît en 30 s au plus sans recharger, avec « Nouveau », et `proAgenda.newAppointmentAnnounce` est annoncé ; le focus et le défilement ne bougent pas.
5. « Votre lien de réservation » (`proSpace.agenda.openLink`) est visible sans défiler, à 360 × 640 et à 1280 × 720, `fr` et `ar` ; il ouvre `/pro/lien` ; c'est un lien qui marche sans JavaScript.
6. Avec des rendez-vous : ce bouton est à contour (aucun bouton plein sur l'écran). Sans rendez-vous : il est plein et seul. Sans créneaux : « Indiquer vos créneaux » est plein, le lien à contour.
7. Le menu contient « Votre lien » (`proNav.link`) ; « Clients » et « Réglages » seulement si leurs écrans existent.
8. Aucune mention « heure du Maroc » ni « GMT » sur l'écran.
9. Coupure réseau : la liste reste, `proAgenda.offline` et l'heure de la dernière mise à jour s'affichent ; au retour du réseau, la liste se met à jour et le message part.
10. 30 rendez-vous le même jour et un nom de 80 caractères : tout est affiché, sans « … » ni défilement horizontal.
11. À 360 px et police à 200 %, « Menu » remplace le menu du bas ; à 320 px et 200 %, `fr` et `ar`, trois thèmes : aucun texte coupé.
12. Au clavier : Tab atteint le menu, le bouton du lien puis chaque ligne ; Entrée ouvre ; focus visible.
13. axe sans violation critique ou sérieuse, trois thèmes, `fr` et `ar`, avec des rendez-vous et dans les deux états vides.

## 10. Textes (pour relecture par le PO ; arabe à faire relire par un locuteur natif)

| Clé | Français | Arabe |
|---|---|---|
| `proAgenda.title` *(reprend `proSpace.agenda.title`)* | Votre agenda | جدول مواعيدكم |
| `proAgenda.openLink` *(reprend `proSpace.agenda.openLink`)* | Votre lien de réservation | رابط الحجز الخاص بكم |
| `proAgenda.today` | Aujourd'hui | اليوم |
| `proAgenda.tomorrowDay` | Demain, {jour} | غدًا، {jour} |
| `proAgenda.dayCount` | {n, plural, one {# rendez-vous} other {# rendez-vous}} | {n, plural, one {موعد واحد} two {موعدان} few {# مواعيد} many {# موعدًا} other {# موعد}} |
| `proAgenda.timeRange` | {début} – {fin} | {début} – {fin} |
| `proAgenda.status.booked` | Réservé | محجوز |
| `proAgenda.status.confirmed` | Confirmé | مؤكَّد |
| `proAgenda.status.cancelledByClient` | Annulé par le client | ألغاه الزبون |
| `proAgenda.status.cancelledByPro` | Annulé par vous | ألغيتموه |
| `proAgenda.past` | Passé | انتهى |
| `proAgenda.new` | Nouveau | جديد |
| `proAgenda.newAppointmentAnnounce` | Nouveau rendez-vous : {client}, {jour} à {heure}. | موعد جديد: {client}، {jour} على الساعة {heure}. |
| `proAgenda.newAppointmentsAnnounce` | {n} nouveaux rendez-vous. | {n} مواعيد جديدة. |
| `proAgenda.empty` | Aucun rendez-vous pour le moment. | لا توجد مواعيد حاليًا. |
| `proAgenda.linkHint` *(reprend `proSpace.agenda.linkHint`)* | Envoyez votre lien à vos clients : ils choisiront leur créneau, sans rien installer. | أرسلوا رابطكم إلى زبائنكم: سيختارون موعدهم دون تثبيت أي شيء. |
| `proAgenda.noSlots.title` | Vous n'avez pas encore de créneaux. | لم تحدّدوا أوقاتكم بعد. |
| `proAgenda.noSlots.text` | Vos clients ne peuvent pas encore réserver. Indiquez vos jours et vos heures. | لا يمكن لزبائنكم الحجز بعد. حدّدوا أيامكم وساعاتكم. |
| `proAgenda.noSlots.action` *(reprend `proLink.addSlots`)* | Indiquer vos créneaux | تحديد أوقاتكم |
| `proAgenda.offline` | Vous semblez hors ligne. L'agenda sera mis à jour au retour du réseau. | يبدو أنكم غير متصلين بالإنترنت. سيتم تحديث جدول المواعيد عند عودة الاتصال. |
| `proAgenda.updateFailed` | L'agenda n'a pas pu être mis à jour. Nouvel essai dans un instant. | تعذّر تحديث جدول المواعيد. ستتم إعادة المحاولة بعد قليل. |
| `proAgenda.lastUpdate` | Dernière mise à jour : {heure} | آخر تحديث: {heure} |
| `proAgenda.loadFailed` | Votre agenda n'a pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض جدول مواعيدكم. أعيدوا المحاولة بعد قليل. |
| `proNav.agenda` / `proNav.clients` / `proNav.link` / `proNav.settings` | Agenda / Clients / Votre lien / Réglages | جدول المواعيد / الزبائن / رابطكم / الإعدادات |
| `proNav.label` / `proNav.menu` | Menu principal / Menu | القائمة الرئيسية / القائمة |
| `proSpace.signOut` | *(existant)* Se déconnecter | تسجيل الخروج |
| `proSpace.homeLink` | *(existant)* Rendo, votre agenda | Rendo، جدول مواعيدكم |

Les clés `proSpace.agenda.*` du ticket 011-b peuvent être gardées telles quelles ou renommées en `proAgenda.*` (même texte fr et ar), au choix du PO. La phrase provisoire `proSpace.agenda.placeholder` disparaît.

## 11. Points pour l'équipe
- **« Nouveau » depuis la dernière visite** : plus utile (le professionnel voit ce qui est arrivé pendant son absence) mais demande de retenir la date de la dernière visite ; à trancher par l'architecte. Par défaut : seulement pendant que la page est ouverte.
- **Notification sur le téléphone** : ticket 024 ; rien ici.
- **Statut des rappels** (envoyé, échoué) : ticket 021-f ; il s'ajoutera sur P6, pas sur la ligne de l'agenda.
- **Décalage de « Rendo »** relevé par la QA du 011-b (`px-1`) : je retiens la correction proposée (`-ms-1`), qui garde la zone de 48 px sans décaler le nom.

## 12. Ce qui n'a pas pu être vérifié
- Rendu sur un vrai téléphone et dans l'appli Android, police système au maximum, mode sombre forcé.
- Comportement de la mise à jour automatique quand l'appli est en arrière-plan sur Android.
- Textes arabes et forme du pluriel non relus par un locuteur natif.

## Historique
- 2026-12-15 — création (designer).
