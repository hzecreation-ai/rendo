# Ticket 016-a — Agenda : affichage Jour, menu, bouton du lien et mise à jour (P5)

- **Statut** : terminé — fusionné dans develop (2026-12-16, PR #27)
- **Taille** : M
- **Étape** : 4 — Le client réserve
- **Ticket parent** : 016 (agenda en trois affichages)
- **Dépendances** : 002, 008, 032-b (l'espace prend son thème), 011-b (bouton du lien sur l'agenda provisoire) ; maquette P5 version 2 validée (décision 42). **015** : pour le nom affiché (`Appointment.bookedName`, CA3) ; peut commencer avant, voir CA3.
- **Besoins** : périmètre point 3 ; règle de conception 3 ; décisions 38, 40, 42 ; architecture parties 5.2, 6.2, 7.2 (P5), 9.3
- **Maquette** : `docs/design/maquettes/p5-agenda.md` et `.html` (version 2) : parties 2.1 à 2.3, 2.6, 2.7, 4 à 8 ; planches 1c, 2a, 2b, 4a à 4c, 4f à 4i, 5a à 5d
- **Recette PO** : requise (textes, statuts, états vides, encadré « nouveau »), sur dossier puis sur appareil au 016-c
- **Branche** : `feature/016-a-agenda-jour`

## Besoin (porteur)
Voir la fiche parent 016 (décisions 5, 15.2, 38, 40, 42).

## Objectif
L'agenda réel remplace l'agenda provisoire (tickets 008 et 011-b). Le professionnel connecté arrive sur `/pro` et voit sa journée : les rendez-vous du jour avec le nom de la personne attendue, l'heure, le mode et le statut ; il passe d'un jour à l'autre avec les flèches et revient à aujourd'hui en un geste. Un nouveau rendez-vous apparaît sans recharger. Le menu du professionnel et le bouton « Votre lien de réservation » sont en place. Le sélecteur Jour / Semaine / Mois, la mémoire par appareil et l'adresse `?view=&date=` sont construits mais restent cachés derrière l'interrupteur `AGENDA_VIEWS_VISIBLE` (fiche 016) jusqu'au ticket 016-c.

## Critères d'acceptation
- [ ] CA1 — **Écran conforme à la maquette** (affichage Jour), aussi soigné sur ordinateur que sur téléphone. Action principale : ouvrir un rendez-vous (chaque ligne entière est un lien ; écran provisoire si 018 n'est pas fusionné). Ordinateur : heure de début et de fin · nom · mode · statut · chevron ; téléphone : trois lignes. Ordre : heure de début ; à heure égale, l'actif avant l'annulé.
- [ ] CA2 — **Cloisonnement** : rendez-vous du professionnel connecté seulement (couche d'accès du ticket 002) ; test « A ne voit rien de B », y compris par `?date=`.
- [ ] CA3 — **Nom affiché = `Appointment.bookedName`** (le nom tapé pour ce rendez-vous ; réponse de l'architecte au ticket 015, question 5), jamais `Client.displayName`. Si 015 n'est pas fusionné quand ce ticket commence, le nom passe par **une seule fonction** de la couche de données ; le ticket fusionné en second la branche sur `bookedName`. Test : un client dont la fiche s'appelle « Yasmine » réserve sous le nom « Adam » → l'agenda montre « Adam ». Nom très long : entier, à la ligne (jamais de « … » dans l'affichage Jour).
- [ ] CA4 — **Statuts** lisibles sans dépendre de la couleur seule (mot et icône) : « Réservé », « Confirmé », « Annulé par le client », « Annulé par vous ». **Passé** (heure de fin passée, S-024) : texte pâle et mot « Passé ».
- [ ] CA5 — **Navigation dans le temps** : flèches « Jour précédent » / « Jour suivant » (48 px, icônes retournées en arabe) et bouton « Aujourd'hui » ; on va dans le passé comme dans l'avenir (décision 42). Titre de la période (`h2`, `aria-live="polite"`) : `proAgenda.todayDay` aujourd'hui, `proAgenda.tomorrowDay` demain, sinon la date seule (« Jeudi 17 décembre ») ; sur ordinateur, suivi de `proAgenda.dayCount`. Le focus reste sur le bouton appuyé. Ce sont de vrais liens qui marchent sans JavaScript (`?date=AAAA-MM-JJ`) ; avec JavaScript, changement sans recharger la page, adresse mise à jour, « retour » du navigateur et rechargement gardent le jour.
- [ ] CA6 — **Ouverture** : `/pro` sans paramètre ouvre toujours aujourd'hui (pas le dernier jour regardé). Date invalide ou absente dans l'adresse → aujourd'hui, sans erreur.
- [ ] CA7 — **Sélecteur, mémoire, adresse (cachés)** : la logique « quel affichage à l'ouverture » (S-034) est écrite et couverte par des tests unitaires (sans choix enregistré : Jour sous 48 em, Semaine sinon ; avec choix enregistré : ce choix ; ouvrir un jour depuis le mois ne change pas le choix ; toujours la période d'aujourd'hui). Interrupteur `AGENDA_VIEWS_VISIBLE` faux : aucun sélecteur, Jour partout, `?view=week|month` ignoré sans erreur, cookie ni lu ni écrit ; test automatique de cette position. Selon les réponses de l'architecte (questions ci-dessous), le sélecteur peut déjà être rendu derrière l'interrupteur.
- [ ] CA8 — **Mise à jour automatique** toutes les 30 s et au retour sur l'onglet, sans rechargement complet, sans bouger le défilement ni le focus. Nouveau rendez-vous **dans le jour affiché** : étiquette « Nouveau » et fond doux, annoncé dans `role="status"` (`newAppointmentAnnounce` ou `newAppointmentsAnnounce`). **Hors du jour affiché** : encadré d'information sous la barre (`newAppointmentBanner` + lien `showDay` vers ce jour ; plusieurs : `newAppointmentsBanner` + `showDay` vers le plus proche) ; il reste jusqu'à ce que le professionnel ouvre ce jour ou quitte l'agenda ; il n'est pas annoncé une deuxième fois. « Nouveau » vaut pendant que la page est ouverte seulement (S-036).
- [ ] CA9 — **Bouton du lien** (décision 38, consigne de la fiche 016) : « Votre lien de réservation » vers `/pro/lien`, visible sans défiler à 360 × 640 et 1280 × 720, fr et ar. À contour s'il existe un rendez-vous non annulé aujourd'hui ou plus tard (aucun autre bouton plein) ; plein et seul bouton plein si l'agenda est vide (S-037) ; sans créneaux et sans rendez-vous, « Indiquer vos créneaux » plein vers P3 et le lien à contour, flèches masquées (planche 4b).
- [ ] CA10 — **États vides** : agenda vide (créneaux indiqués) → carte `empty` + `linkHint` + bouton plein (4a) ; aucun créneau ni rendez-vous → carte `noSlots.*` (4b) ; jour vide mais rendez-vous ailleurs → `emptyDay`, puis `nextAppointment` et `showDay` seulement s'il existe un rendez-vous non annulé après la fin du jour affiché et après maintenant (4c, S-037).
- [ ] CA11 — **Menu du professionnel** (maquette 2.7) : Agenda, Votre lien, puis Clients (019) et Réglages (020) quand leurs écrans existent (absents avant) ; ordinateur sur le côté, téléphone en bas ; « Menu » en haut sous 26 em (police à 200 %). Entrée en cours avec `aria-current="page"`. « Se déconnecter » reste accessible (jusqu'au ticket 020). Le lien « Rendo » de l'en-tête (`proSpace.homeLink`, ticket 011-b) reste.
- [ ] CA12 — **Aucune mention** « heure du Maroc » ni « GMT » (décision 26).
- [ ] CA13 — **Hors ligne et erreurs** : contenu gardé, `offline` et `lastUpdate` ; mise à jour en échec : rien les deux premières fois, `updateFailed` après trois échecs ; un autre jour qui ne se charge pas : `periodLoadFailed` et « Réessayer » à contour (`common.retry`), le haut reste utilisable ; erreur au premier affichage : `loadFailed` et « Réessayer » plein.
- [ ] CA14 — **Clavier et lecteur d'écran** (maquette partie 7) : ordre menu → titre → lien → (sélecteur, caché ici) → Aujourd'hui → précédent → suivant → rendez-vous ; nom de chaque ligne : `appointmentLabel` (« 16 h 00 à 17 h 00, Youssef El Idrissi, visio, confirmé » ; précédé de `a11y.new`, suivi de `a11y.past` le cas échéant) ; focus visible.
- [ ] CA15 — **Textes** : clés et textes exacts ci-dessous, fr et ar ; clés retirées absentes des deux langues.
- [ ] CA16 — **Tests automatiques** : liste et ordre ; cloisonnement ; nom tapé (CA3) ; passé et jours passés ; flèches, « Aujourd'hui », `?date=` avec et sans JavaScript ; interrupteur faux (CA7) ; mise à jour après une réservation faite par un autre navigateur (ou insérée en base), dans le jour affiché et hors du jour (encadré, « Voir ce jour ») ; bouton du lien dans les trois cas de CA9 ; Playwright `fr` et `ar` ; axe sans violation critique ou sérieuse dans les trois thèmes, avec rendez-vous et dans les deux états vides ; suite complète verte. `docs/tests.md` complété.
- [ ] CA17 — **Captures** (non versionnées, `docs/captures/016-a/`) validées par le porteur : affichage Jour en matrice réduite (Argile fr téléphone et ordinateur, Nuit et safran ar téléphone, Encre fr ordinateur, Encre ar téléphone, Argile ar ordinateur) ; encadré « nouveau » hors période (1c) ; états 4a, 4b, 4c ; hors ligne (4g) ; 320 px et police à 200 %, fr et ar.

## Conditions de vérification
- [ ] Thème clair et thème sombre : `color-scheme: light` ; mode sombre forcé à voir sur appareil (016-c)
- [x] Dans les trois thèmes (A, B, C) : captures en matrice réduite, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007)
- [x] Police agrandie : 320 px à 200 %, fr et ar : aucun texte coupé, aucun défilement horizontal ; noms entiers, à la ligne
- [x] Petit écran (360 et 320 px) et grand écran (1280 px)
- [x] Hors ligne / réseau lent : mise à jour qui échoue sans casser l'écran ; flèches et bouton du lien utilisables sans JavaScript
- [x] États vide (4a, 4b, 4c), chargement (4f), erreur (4h, 4i)
- [x] Valeurs extrêmes : 30 rendez-vous le même jour ; nom de 60 caractères (maximum de `bookedName`) ; un annulé et un nouveau sur la même heure ; rendez-vous de 15 min et de 120 min
- [x] Conditions d'usage réelles du `CLAUDE.md` : coup d'œil entre deux séances, en plein jour, sur téléphone dehors
- [x] Français et arabe (droite à gauche ; flèches retournées)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)

## Textes exacts
Vouvoiement ; arabe au pluriel poli, mots du Maroc, chiffres occidentaux ; **arabe à faire relire par un locuteur natif** avant la publication publique (ne bloque pas ce ticket). Dates (« mardi 15 décembre », « الثلاثاء 15 دجنبر ») et heures formatées par la langue (`fr-MA`, `ar-MA`), pas par des clés ; en français, la date prend une majuscule quand elle ouvre le titre (« Jeudi 17 décembre »). Heures : « 9 h 00 » (fr), « 09:00 » (ar). Mots du mode : clés existantes `proSlots.mode.video` (« Visio ») et `proSlots.mode.inPerson` (« Sur place »).

**Clés déplacées** (même texte ; l'ancienne clé est retirée)

| Ancienne clé | Nouvelle clé | Français | Arabe | Relu PO |
|---|---|---|---|---|
| `proSpace.agenda.title` | `proAgenda.title` | Votre agenda | جدول مواعيدكم | ☑ 2026-12-15 |
| `proSpace.agenda.openLink` | `proAgenda.openLink` | Votre lien de réservation | رابط الحجز الخاص بكم | ☑ 2026-12-15 |
| `proSpace.agenda.linkHint` | `proAgenda.linkHint` | Envoyez votre lien à vos clients : ils choisiront leur créneau, sans rien installer. | أرسلوا رابطكم إلى زبائنكم: سيختارون موعدهم دون تثبيت أي شيء. | ☑ 2026-12-15 |

**Clé retirée** : `proSpace.agenda.placeholder` (« Votre agenda arrive bientôt sur cet écran. »). **Clés gardées** : `proSpace.homeLink`, `proSpace.signOut`, `common.retry`.

**Nouvelles clés**

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proAgenda.todayDay` | Aujourd'hui · {jour} | اليوم · {jour} | ☑ 2026-12-15 |
| `proAgenda.tomorrowDay` | Demain, {jour} | غدًا، {jour} | ☑ 2026-12-15 |
| `proAgenda.dayCount` | {n, plural, =0 {aucun rendez-vous} one {# rendez-vous} other {# rendez-vous}} | {n, plural, =0 {لا مواعيد} one {موعد واحد} two {موعدان} few {# مواعيد} many {# موعدًا} other {# موعد}} | ☑ 2026-12-15 (retouche PO : cas zéro) |
| `proAgenda.timeRange` | {début} – {fin} | {début} – {fin} | ☑ 2026-12-15 |
| `proAgenda.status.booked` | Réservé | محجوز | ☑ 2026-12-15 |
| `proAgenda.status.confirmed` | Confirmé | مؤكَّد | ☑ 2026-12-15 |
| `proAgenda.status.cancelledByClient` | Annulé par le client | ألغاه الزبون | ☑ 2026-12-15 |
| `proAgenda.status.cancelledByPro` | Annulé par vous | ألغيتموه | ☑ 2026-12-15 |
| `proAgenda.past` | Passé | انتهى | ☑ 2026-12-15 |
| `proAgenda.new` | Nouveau | جديد | ☑ 2026-12-15 |
| `proAgenda.a11y.new` *(dans le nom lu, en tête)* | nouveau | جديد | ☑ 2026-12-15 (ajout PO) |
| `proAgenda.a11y.past` *(dans le nom lu, à la fin)* | passé | انتهى | ☑ 2026-12-15 (ajout PO) |
| `proAgenda.appointmentLabel` | {début} à {fin}, {client}, {mode}, {statut} | {début} إلى {fin}، {client}، {mode}، {statut} | ☑ 2026-12-15 |
| `proAgenda.newAppointmentAnnounce` | Nouveau rendez-vous : {client}, {jour} à {heure}. | موعد جديد: {client}، {jour} على الساعة {heure}. | ☑ 2026-12-15 |
| `proAgenda.newAppointmentsAnnounce` | {n} nouveaux rendez-vous. | {n, plural, two {موعدان جديدان.} few {# مواعيد جديدة.} many {# موعدًا جديدًا.} other {# موعد جديد.}} | ☑ 2026-12-15 (retouche PO : pluriel arabe) |
| `proAgenda.newAppointmentBanner` | *(même texte que `newAppointmentAnnounce`, suivi du lien `showDay`)* | *(idem)* | ☑ 2026-12-15 |
| `proAgenda.newAppointmentsBanner` | {n} nouveaux rendez-vous. Le plus proche : {jour} à {heure}. *(suivi du lien `showDay`)* | {n, plural, two {موعدان جديدان.} few {# مواعيد جديدة.} many {# موعدًا جديدًا.} other {# موعد جديد.}} أقربها: {jour} على الساعة {heure}. | ☑ 2026-12-15 (ajout PO, fiche 016 point 3) |
| `proAgenda.empty` | Aucun rendez-vous pour le moment. | لا توجد مواعيد حاليًا. | ☑ 2026-12-15 |
| `proAgenda.noSlots.title` | Vous n'avez pas encore de créneaux. | لم تحدّدوا أوقاتكم بعد. | ☑ 2026-12-15 |
| `proAgenda.noSlots.text` | Vos clients ne peuvent pas encore réserver. Indiquez vos jours et vos heures. | لا يمكن لزبائنكم الحجز بعد. حدّدوا أيامكم وساعاتكم. | ☑ 2026-12-15 |
| `proAgenda.noSlots.action` | Indiquer vos créneaux | تحديد أوقاتكم | ☑ 2026-12-15 |
| `proAgenda.emptyDay` | Aucun rendez-vous ce jour-là. | لا توجد مواعيد في هذا اليوم. | ☑ 2026-12-15 |
| `proAgenda.nextAppointment` | Prochain rendez-vous : {jour} à {heure} | الموعد القادم: {jour} على الساعة {heure} | ☑ 2026-12-15 |
| `proAgenda.showDay` | Voir ce jour | عرض هذا اليوم | ☑ 2026-12-15 |
| `proAgenda.goToToday` | Aujourd'hui | اليوم | ☑ 2026-12-15 |
| `proAgenda.prev.day` | Jour précédent | اليوم السابق | ☑ 2026-12-15 |
| `proAgenda.next.day` | Jour suivant | اليوم التالي | ☑ 2026-12-15 |
| `proAgenda.view.label` | Affichage de l'agenda | طريقة عرض جدول المواعيد | ☑ 2026-12-15 |
| `proAgenda.view.day` | Jour | يوم | ☑ 2026-12-15 |
| `proAgenda.view.week` | Semaine | أسبوع | ☑ 2026-12-15 |
| `proAgenda.view.month` | Mois | شهر | ☑ 2026-12-15 |
| `proAgenda.offline` | Vous semblez hors ligne. L'agenda sera mis à jour au retour du réseau. | يبدو أنكم غير متصلين بالإنترنت. سيتم تحديث جدول المواعيد عند عودة الاتصال. | ☑ 2026-12-15 |
| `proAgenda.updateFailed` | L'agenda n'a pas pu être mis à jour. Nouvel essai dans un instant. | تعذّر تحديث جدول المواعيد. ستتم إعادة المحاولة بعد قليل. | ☑ 2026-12-15 |
| `proAgenda.lastUpdate` | Dernière mise à jour : {heure} | آخر تحديث: {heure} | ☑ 2026-12-15 |
| `proAgenda.loadFailed` | Votre agenda n'a pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض جدول مواعيدكم. أعيدوا المحاولة بعد قليل. | ☑ 2026-12-15 |
| `proAgenda.periodLoadFailed` | Cette période n'a pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض هذه الفترة. أعيدوا المحاولة بعد قليل. | ☑ 2026-12-15 |
| `proNav.label` | Menu principal | القائمة الرئيسية | ☑ 2026-12-15 |
| `proNav.menu` | Menu | القائمة | ☑ 2026-12-15 |
| `proNav.agenda` | Agenda | جدول المواعيد | ☑ 2026-12-15 |
| `proNav.link` | Votre lien | رابطكم | ☑ 2026-12-15 |
| `proNav.clients` *(ajoutée avec le ticket 019)* | Clients | الزبائن | ☑ 2026-12-15 |
| `proNav.settings` *(ajoutée avec le ticket 020)* | Réglages | الإعدادات | ☑ 2026-12-15 |

Notes de relecture PO (2026-12-15) :
- `proAgenda.retry` de la maquette n'est pas créée : `common.retry` (« Réessayer ») existe déjà.
- `proAgenda.today` de la maquette devient `proAgenda.todayDay` (le séparateur « · » est dans le texte, pas dans le code).
- `view.week` et `view.month` sont créées ici avec le sélecteur, même s'il reste caché jusqu'au 016-c.
- « Annulé par vous » (et non « Annulé par moi ») : c'est l'appli qui parle au professionnel, au vouvoiement.

## Questions à l'architecte (posées par le PO le 2026-12-15, d'après la maquette P5 partie 11)
1. **Premier rendu du bon affichage, sans clignotement.** Le serveur ne connaît pas la largeur de l'écran. Pistes du designer : un cookie par appareil `agendaView` écrit au choix du sélecteur ; sans cookie, l'indice « mobile » du navigateur (`Sec-CH-UA-Mobile`) ou un rendu en CSS des deux affichages (Jour sous 48 em, Semaine au-dessus). **Contrainte métier du PO** : à la première ouverture, un téléphone doit s'ouvrir sur Jour, **y compris l'iPhone (Safari, site ajouté à l'écran d'accueil) et l'appli Android** ; un ordinateur sur Semaine. Une fenêtre étroite d'ordinateur qui s'ouvre sur Semaine est acceptable (la semaine passe en liste sous 48 em). Aucun clignotement visible d'un affichage à l'autre.
2. **Cookie `agendaView`** : durée de vie, portée (le même téléphone partage-t-il le cookie entre Chrome et l'appli Android ? acceptable pour le PO, c'est le même appareil), valeur inconnue ignorée. Cookie de préférence, sans donnée personnelle : à ajouter à la liste des cookies de la page « confidentialité » (ticket 037).
3. **Adresses `?view=day|week|month&date=AAAA-MM-JJ`** : liens qui marchent sans JavaScript ; avec JavaScript, navigation côté client et adresse mise à jour ; valeur invalide → affichage d'ouverture et aujourd'hui, sans erreur ; le choix par le sélecteur écrit le cookie, l'adresse seule (« Voir ce jour », case du mois, lien partagé) ne l'écrit pas.
4. **Requêtes par période** : liste du jour ou de la semaine ; pour le mois, seulement le nombre de rendez-vous non annulés par jour (jours en heure du Maroc) ; « prochain rendez-vous » après la période et après maintenant ; plages de la semaine pour borner la grille (016-b) ; mise à jour de 30 s : la période affichée **et** les nouveaux rendez-vous hors période (pour l'encadré). Chevauchements : en principe un annulé et un actif ; prévoir le partage de largeur pour deux ou plus (016-b).
5. **Interrupteur `AGENDA_VIEWS_VISIBLE`** (fiche 016) : variable d'environnement, constante, ou affichage progressif du sélecteur ? Proposition du PO : interrupteur, allumé au 016-c.

Réponses (2026-12-15, architecte ; détail et sources vérifiées le même jour dans l'ADR 008, `docs/decisions/008-agenda-affichage-adresse-mise-a-jour.md`) :

1. **Premier rendu.** Le serveur choisit l'affichage avant le rendu, jamais le navigateur après coup (aucun `matchMedia` qui bascule : ce serait le clignotement). Ordre : `view` valide dans l'adresse ; sinon cookie `agendaView` valide ; sinon **classe d'appareil** : Jour si `Sec-CH-UA-Mobile: ?1` **ou** si l'agent utilisateur contient `Mobi`, `iPhone`, `iPod` ou `Android … Mobile` ; Semaine sinon. L'indice seul ne suffit pas : Safari ne l'envoie pas, l'iPhone s'ouvrirait sur Semaine. Résultat : Chrome Android, l'appli Android (c'est Chrome) et Safari iPhone, site ajouté à l'écran d'accueil compris → Jour ; ordinateur, iPad (il se présente comme un Mac) et tablette Android → Semaine ; fenêtre étroite d'ordinateur → Semaine en liste (accepté). Rendre les deux affichages en CSS est écarté (deux périodes, deux titres, deux jeux de données). **Conséquence pour CA7** : « Jour sous 48 em, Semaine sinon » se teste sur la fonction pure `resolveAgendaRequest({ viewParam, dateParam, storedView, isMobileDevice, viewsVisible, today })` de `@rdv/domain` ; `isMobileDevice(headers)` est une fonction pure de `apps/web/src/server/`, testée avec de vrais agents utilisateurs (iPhone, Pixel, iPad, ordinateur, avec et sans l'indice).
2. **Cookie `agendaView`.** Valeurs `day`, `week`, `month` ; autre valeur ignorée sans erreur ni réécriture. `Path=/pro`, un an (31 536 000 s, comme la langue), renouvelé à chaque choix, `HttpOnly`, `SameSite=Lax`, `Secure` hors développement ; aucune donnée personnelle. Écrit **seulement par le sélecteur** : sans JavaScript, ses trois liens `<a>` (jamais `<Link>`, dont le préchargement poserait le cookie sans clic) vont à `GET /api/pro/agenda/affichage?view=…&date=…`, qui pose le cookie et renvoie (303) vers `/pro?view=…&date=…` (comme `/langue`) ; avec JavaScript, une action serveur `rememberAgendaView` pose le même cookie (options dans une seule constante), puis la période se charge comme pour une flèche. Portée : sur Android, l'appli partage les cookies de Chrome (une seule mémoire pour le téléphone, accepté par le PO) ; sur iPhone, le site ajouté à l'écran d'accueil a peut-être ses propres cookies [non vérifié], ce qui reste conforme (il s'ouvre d'abord sur Jour). Interrupteur éteint : ni lu ni écrit, et la route répond par un renvoi vers `/pro` sans poser de cookie. **À reporter au ticket 037** (liste des cookies de la page « confidentialité ») : « `agendaView` : l'affichage de l'agenda choisi sur cet appareil (jour, semaine ou mois), gardé un an ».
3. **Adresses.** `/pro` sans paramètre : aujourd'hui, affichage d'ouverture. `date` : vraie date du calendrier au format `AAAA-MM-JJ` (jour du fuseau du professionnel), années 2020 à 2099, sinon aujourd'hui sans erreur ; `view` invalide → affichage d'ouverture. Tous les liens (flèches, « Aujourd'hui », « Voir ce jour », sélecteur, cases du mois) viennent d'**une seule fonction** `buildAgendaHref` de `@rdv/domain` : interrupteur éteint → `/pro?date=…` ; allumé → `/pro?view=…&date=…` ; « Aujourd'hui » sans date (`/pro`, ou `/pro?view=…`). Sans JavaScript : liens `<a>` ordinaires, page rendue par le serveur. Avec JavaScript : clic intercepté, période demandée à `GET /api/pro/agenda` (réponse 4), haut de l'écran gardé (le focus reste sur le bouton appuyé ; ne pas donner de `key` dépendant de la date à la barre du haut), squelette 4f si la réponse tarde, puis `window.history.pushState` (intégré au routeur de Next.js 16, documentation vérifiée) ; « retour » du navigateur : le composant suit `useSearchParams` et recharge la période ; rechargement : la page serveur relit l'adresse. Pas de `<Link>` ici : la navigation interceptée permet `periodLoadFailed` hors ligne (CA13) au lieu d'un rechargement complet. Le sélecteur garde la date regardée (Jour du 17 → Semaine qui contient le 17) : proposition par défaut, à confirmer par le PO.
4. **Données.** Une seule fonction serveur `loadAgenda` (`apps/web/src/server/agenda/`) sert la page (premier rendu) et la route `GET /api/pro/agenda?view=&date=&since=` (navigation et mise à jour) ; objet sérialisable, sans numéro de téléphone. Le serveur calcule toutes les heures (ADR 006) et envoie la date locale `AAAA-MM-JJ`, les heures déjà mises en forme (`formatTimeOfDay`), `isPast` et `isNew` ; **le navigateur n'utilise jamais `Intl` avec `Africa/Casablanca`** (téléphones restés à UTC+1) ; il peut écrire « Jeudi 17 décembre » à partir de `AAAA-MM-JJ` avec `timeZone: "UTC"`. Bornes : minuit à minuit dans `Professional.timeZone` (`zonedWallTimeToInstant`), semaine du lundi, mois du 1er au 1er. Fonctions à ajouter à `forProfessional` (ticket 002), chacune avec son test « A ne voit rien de B » : `listAgendaAppointments(range)` (champs limités, **seule** source du nom affiché, CA3) ; `listActiveAppointmentStarts(range)` pour le mois (regroupement par jour **dans Node** avec `getCalendarDay`, jamais `AT TIME ZONE` en SQL : la base de fuseaux de PostgreSQL chez Render n'est pas garantie à jour pour le Maroc) ; `findNextActiveAppointment(after)` avec `after = max(fin de la période, maintenant)` (S-037) ; un test « rendez-vous non annulé à partir de minuit aujourd'hui ? » (bouton du lien plein ou à contour, CA9) et « au moins une plage ? » (4b), rendus à chaque réponse ; `listNewActiveAppointments({ createdAfter: since, startsFrom: maintenant, take: 20 })` pour l'encadré (le serveur retire ceux de la période affichée). « Non annulé » = `status ≠ CANCELLED` partout. Ordre « heure, puis l'actif avant l'annulé » : fonction de `@rdv/domain`, pas l'ordre de l'énumération en base. **Aucune migration** (l'index `professionalId, startsAt` suffit ; `bookedName` vient du 015). Plages et chevauchements de la grille : voir le 016-b.
   **Mise à jour toutes les 30 s** : la même route, avec `since` = l'instant **du serveur** au premier rendu de l'agenda (jamais l'horloge du téléphone), gardé par le composant tant que l'agenda est ouvert ; la route le borne (invalide ou futur → maintenant ; plus de 24 h → maintenant moins 24 h). « Nouveau » = `createdAt > since` (S-036). Minuterie relancée après chaque réponse (jamais deux requêtes à la fois), requête annulée quand la période change, **pause quand la page est cachée**, requête immédiate au retour sur l'onglet (`visibilitychange`) et au retour du réseau (`online`). Données remplacées par `id`, sans toucher au défilement ni au focus ; seuls les rendez-vous apparus depuis la réponse précédente sont annoncés dans `role="status"`. Trois échecs de suite → `updateFailed`, remis à zéro au premier succès. Réponse 401 ou 403 (session finie, mise en route pas finie) → rechargement complet de l'adresse en cours (la garde de la page fait son renvoi). Route : session obligatoire par une variante de `server/pro-guard.ts` qui **refuse** au lieu de rediriger, `Cache-Control: private, no-store`.
5. **Interrupteur.** D'accord avec le PO : un interrupteur, pas un sélecteur qui grandit. Forme : variable d'environnement `AGENDA_VIEWS_VISIBLE` lue **par le serveur à chaque requête** (jamais `NEXT_PUBLIC_`), dans un seul module `apps/web/src/server/feature-flags.ts` : `"true"` / `"false"`, sinon **défaut écrit dans le code**, faux jusqu'au 016-c, qui le passe à vrai dans sa PR (rien à saisir sur Render pour le porteur). Transmis aux composants clients par leurs propriétés ; ajouté à `.env.example`, commenté, sans valeur. Ce ticket construit le sélecteur, la route du cookie et l'action serveur derrière l'interrupteur (rendus seulement s'il est allumé) ; leurs tests ici : unitaires (`resolveAgendaRequest`, `buildAgendaHref`, `isMobileDevice`) et test de la route `/api/pro/agenda/affichage` (cookie posé, 303 ; éteint : rien de posé), sur le modèle de `app/langue/route.test.ts`. Le test de bout en bout « allumé » arrive au 016-b (deuxième serveur Playwright, voir ce ticket). Après le 016-c, la variable reste un filet : `false` sur Render cache le sélecteur sans nouvelle version.

## Hors périmètre
- Affichages Semaine (016-b) et Mois (016-c) ; sélecteur visible (016-c).
- Ajouter un rendez-vous à la main, congés, synchronisation Google Agenda (architecture 13.4) ; glissement du doigt pour changer de jour (flèches seulement, maquette partie 3).
- Notification sur le téléphone (024) ; état des rappels (021-f) ; ouvrir et annuler un rendez-vous (018).
- « Nouveau » depuis la dernière visite (fiche 016, point 6).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, chef de projet (proposition par défaut de l’architecte, retenue) : au changement d’affichage par le sélecteur, la date regardée est gardée (Jour du 17 → Semaine qui contient le 17 → Mois qui contient le 17).
- 2026-12-15, PO : ticket créé par le découpage du 016 (voir la fiche parent, décisions communes).
- 2026-12-15, architecte : réponses aux cinq questions ci-dessus ; ADR 008 proposée ; architecture parties 7.2, 9.3 et historique mises à jour. Aucune migration. Point laissé au PO : le sélecteur garde-t-il la date regardée (proposition par défaut) ou revient-il à aujourd'hui ?

## Réalisation (développeur, 15/12/2026)

L'agenda réel remplace l'agenda provisoire sur `/pro` : affichage Jour, menu de l'espace, bouton « Votre lien de réservation », états vides 4a/4b/4c, mise à jour toutes les 30 s, hors ligne. Le sélecteur Jour / Semaine / Mois, la mémoire par appareil (cookie `agendaView`) et `?view=` sont construits mais cachés : `AGENDA_VIEWS_VISIBLE` (lu côté serveur, éteint par défaut).

### Fichiers modifiés
- Domaine (`packages/domain/src/agenda/`) : `agenda-request.ts` (lecture de `?view=&date=`, affichage retenu, `buildAgendaHref` seule fabrique d'adresse, période et bornes en instants au fuseau du professionnel) ; `agenda-appointments.ts` (statut affiché, ordre, passé, nouveau, `since` borné à 24 h, jour écrit « mardi 15 décembre » / « الثلاثاء 15 دجنبر ») ; leurs tests ; `index.ts`.
- Base (`packages/db/src/professional-scope.ts`) : lectures de l'agenda dans `forProfessional` (`listAgendaAppointments`, `getAgendaAppointment`, `hasActiveAppointmentFrom`, `findNextActiveAppointment`, `listNewActiveAppointments`) ; `agendaDisplayNameOf`, seule fonction du nom affiché ; type `AgendaAppointment` exporté ; test d'intégration `agenda-scope.int.test.ts` (A ne voit rien de B).
- Serveur web : `server/feature-flags.ts`, `server/device-class.ts`, `server/agenda/load-agenda.ts` (seule fonction de données, page et route), `agenda-view-cookie.ts`, `agenda-request-context.ts`, `pro-guard.ts` (`readReadyProForApi`, 401/403) ; routes `app/api/pro/agenda/route.ts` (GET, `private, no-store`) et `app/api/pro/agenda/affichage/route.ts` (sélecteur sans JavaScript, 303) ; avec leurs tests.
- Écrans (`app/(app)/pro/(espace)/`) : `(menu)/page.tsx`, `agenda-screen.tsx`, `agenda-day-list.tsx`, `agenda-view-selector.tsx`, `actions.ts`, `layout.tsx` ; `menu-frame.tsx` (menu de côté, onglets en bas, « Menu » en haut), `compact-menu.tsx`, `tab-bar-height.tsx` ; `lien/link-share.tsx` (barre de P4 au-dessus des onglets) ; `lien/page.tsx` (entrée « Votre lien » en cours) ; `(menu)/rendez-vous/[id]/page.tsx` (écran provisoire jusqu'au 018) ; `components/ui/icons.tsx` (4 icônes).
- Textes : `packages/i18n/src/messages/{fr,ar}/proAgenda.json` et `proNav.json` (textes exacts du ticket) ; `proSpace.json` réduit à `homeLink` et `signOut` ; `messages/index.ts`.
- Tests de bout en bout : `e2e/tests/agenda-jour.spec.ts` (nouveau), `captures-016a.spec.ts` (nouveau, sur demande), `helpers/database.ts` (`addAppointments`), `votre-lien.spec.ts` (ordre au clavier avec le menu, carte 4a, barre de P4 au-dessus des onglets).
- `docs/tests.md` partie 7.9.

### Comment tester
- `pnpm check` puis `E2E_PORT=3242 pnpm test:e2e`.
- À la main : `pnpm dev`, un professionnel prêt (`pnpm db:seed`), `/pro` ; flèches, « Aujourd'hui », retour du navigateur ; ajouter un rendez-vous en base puis revenir sur l'onglet : la ligne « Nouveau » ou l'encadré ; couper le réseau : message hors ligne.
- Captures (non versionnées) : depuis `e2e/`, `CAPTURES_DIR=../docs/captures/016-a pnpm exec playwright test captures-016a --project=chromium-phone --project=chromium-desktop` ; 20 captures faites dans `docs/captures/016-a/` (matrice réduite, encadré 1c, 4a, 4b, 4c, hors ligne 4g, 320 px et 200 % fr/ar).

### Points d'attention pour la revue
- **CA3 (`bookedName`)** : branché le 16/12/2026 après la fusion du 015 (voir « Fusion de develop et CA3 » ci-dessous).
- **Seuil du menu à 21 em au lieu de 26 em** (CA11) : un téléphone de 360 px ne fait que 22,5 em ; à 26 em, tous les téléphones auraient eu « Menu » en haut au lieu des onglets. Mesuré sur le cadre entier, en em : la police agrandie (200 %) bascule bien sur « Menu ». À confirmer par le designer.
- **Hors périmètre strict, signalé : P4 au téléphone** (`lien/link-share.tsx`) : la barre « Partager sur WhatsApp / Copier », collée en bas, passait sous les onglets du menu (vu dans WebKit). Elle se pose maintenant au-dessus : `tab-bar-height.tsx` publie la hauteur des onglets dans `--pro-tab-bar-height` (0 quand ils sont cachés), lue par la barre de P4.
- Nom lu des lignes : texte caché pour le lecteur d'écran plutôt qu'un `aria-label` (axe signalait « label-content-name-mismatch »), le texte visible est caché au lecteur d'écran.
- Arabe : la plage horaire reste écrite de gauche à droite (`bdi dir="ltr"`), comme sur P3.
- Titre « Aujourd'hui · … » écrit en texte, pas en étiquette.
- Adresse provisoire `/pro/rendez-vous/{id}` : à confirmer par le 018.
- Français : Intl écrit « 1 janvier », pas « 1er janvier ».
- Le cookie `agendaView` (une fois l'interrupteur allumé) est à lister sur la page « confidentialité » (ticket 037).
- **`.env.example` non mis à jour** (ADR 008 demande d'y ajouter `AGENDA_VIEWS_VISIBLE`) : modification refusée par les autorisations de l'agent ; à faire par le chef de projet ou le devops. Sans la variable, l'interrupteur est éteint (comportement voulu).
- Suite au 16/12/2026 : `pnpm check` vert (domaine 319, base 125 + 1 en attente, web 223, i18n 44, intégrations 8, 55 autres) ; `pnpm test:e2e` : 932 réussis, 14 dépassements de délai dans WebKit (et un Chromium) pendant que d'autres agents tournaient, tous réussis rejoués seuls (`votre-lien`, `theme-du-professionnel`, `agenda-jour` : 238 réussis, 2 workers).
- Tests e2e de l'agenda : délai porté à 120 s (plusieurs comptes par test ; BUG-002).
- **Non vérifié sur appareil** (téléphone Android du porteur) ; lecteur d'écran réel non essayé ; arabe non relu par un locuteur natif.

### Fusion de develop et CA3 (développeur, 16/12/2026)
- `git merge develop` (tickets 014 et 015, PR #26). Deux conflits, les deux côtés gardés : `packages/domain/src/index.ts` (exports 014, 015 puis 016-a) et `e2e/tests/helpers/database.ts` (`addAppointments` du 016-a, puis `createBookableProfessional`, `bookAppointment`, `readJson`, `readAppointments` du 014/015).
- **CA3** : `agendaDisplayNameOf` (`packages/db/src/professional-scope.ts`) lit `Appointment.bookedName` ; `AGENDA_APPOINTMENT_SELECT` ne lit plus la fiche du client. L'écran provisoire du rendez-vous passe par la même fonction (`getAgendaAppointment`).
- Tests en attente activés : intégration `agenda-scope.int.test.ts` (fiche « Yasmine », rendez-vous sous « Adam » → « Adam » dans la liste et le rendez-vous ; l'ancien test « nom de la fiche » est retiré) ; e2e `agenda-jour.spec.ts` (ligne et écran du rendez-vous montrent « Adam », jamais « Yasmine »).
- `bookedName` est obligatoire au schéma : fourni par le SQL des e2e (`addAppointments` : `name` = nom tapé, `clientName` facultatif = nom de la fiche) et par l'aide des tests d'intégration (`bookedName` « Rendez-vous chez … », distinct du nom de la fiche, pour qu'un retour à la fiche se voie).
- Le nom très long du test « 320 px et police à 200 % » faisait 61 caractères : refusé par la contrainte de la base du 015 ; ramené à 60 (`slice(0, 60)`, comme le test de la ligne).
- Suite : `pnpm check` vert (domaine 352 + 1 sauté, base 136, web 262, i18n 53, intégrations 8, 55 autres). `E2E_PORT=3180 pnpm test:e2e` : 1214 réussis, 565 sautés, 13 échecs, dont 8 dus au nom de 61 caractères (corrigé, les 8 réussis rejoués) et 5 dépassements de délai dans WebKit ordinateur (`votre-lien.spec.ts`, pendant que d'autres agents tournaient), réussis rejoués seuls avec un worker.
- **Non vérifié sur appareil.**

## Revue + QA (16/12/2026)

**Verdict : vert**, avec des réserves notées ci-dessous (aucune ne bloque). Branche relue : `qa/016-a` (depuis `fe27672`), diff du code `dd6924e..HEAD -- apps packages e2e`.

### Tests lancés
- `pnpm install --frozen-lockfile` ; `pnpm check` vert : domaine 319, base 125 + 1 en attente (CA3), web 223, i18n 44, intégrations 8, autres 55.
- `pnpm test:e2e` (`E2E_PORT=3272`), lancé projet par projet (même build) : avant ajouts 946 réussis, 0 échec (chromium-desktop 244, chromium-phone 247, webkit-phone 226, webkit-desktop 229). Après ajouts et corrections (suite finale, pendant qu'un autre agent testait le 015) : chromium-desktop 252, chromium-phone 255, webkit-phone 233 + 1 échec, webkit-desktop 233 + 4 échecs, soit **973 réussis et 5 échecs, tous réussis rejoués seuls** :
  - webkit-phone, `pro-connexion.spec.ts:166` (trop de codes demandés) : 4 sur 4 seul ; hors du périmètre du ticket ;
  - webkit-desktop, `votre-lien.spec.ts:488` (axe de P4, 3 thèmes) et `:516` (P4 à 320 px et 200 %) : dépassements du délai de 30 s ; 8 sur 8 seuls. **Point à surveiller** : seuls, les tests axe de P4 prennent 20 à 23 s dans WebKit pour 30 s permis (marge faible, BUG-002). Comparaison des durées avec `develop` **non faite** (création d'un worktree temporaire refusée par les autorisations) : on ne peut pas dire si le menu ajouté à P4 les a ralentis.
- Textes : script de comparaison du tableau « Textes exacts » avec `proAgenda.json` et `proNav.json` (fr et ar) : 81 textes identiques, aucun écart ; `proSpace.agenda.*` retiré des deux langues ; `proNav.clients` / `settings` absentes (019, 020) ; mêmes clés en fr et en ar ; `newAppointmentBanner` = `newAppointmentAnnounce`.

### Tests ajoutés (`e2e/tests/agenda-jour.spec.ts`, partie « revue + QA »)
- Menu selon l'écran : sur le côté sur ordinateur (onglets cachés), onglets collés en bas sur téléphone, « Menu » caché, `aria-current="page"` sur Agenda puis sur « Votre lien » (P4).
- `GET /api/pro/agenda` en **403** (corps vide, `no-store`) tant que la mise en route n'est pas finie (le 401 était déjà testé).
- Minuterie avec `page.clock` : rien avant 30 s ; une requête à 30 s avec `since` ; **page cachée : aucune requête pendant 3 min** ; retour sur l'onglet : une requête aussitôt.
- Mise à jour en échec (réponses 500) : rien aux deux premiers échecs, `updateFailed` au troisième, contenu gardé, message effacé au premier succès.
- Jour lent (réponse retardée de 1,5 s) : squelette 4f, le haut reste en place, puis la liste.
- Navigateur réglé sur UTC+14, UTC−11 et Paris : « Aujourd'hui », « Demain », jours et heures restent ceux du Maroc, après navigation sans recharger.
- **Contre-épreuve** : pause « page cachée » retirée du code (`run()` ne regarde plus `visibilityState`) → le test échoue (`expect(calls).toHaveLength(1)` après 3 min cachées) ; seuil `updateFailed` passé à 2 → le test échoue (« rien les deux premières fois »). Code remis, `git diff` vide, site reconstruit.
- Un premier essai du test « échec » ratait dans WebKit : la demande suivante annulait la précédente avant que la page ait compté l'échec (comportement voulu du code, `runNow` annule la requête en cours). Le test attend maintenant la fin du traitement ; rejoué 3 fois sur les 4 projets : 48/48.

### Vérification des critères
- CA1 : conforme (lignes `<a>` entières, 3 lignes sur téléphone, 1 sur ordinateur, ordre heure puis actif avant annulé par `sortAgendaAppointments`, testé en unitaire et en e2e). Écran provisoire `/pro/rendez-vous/{id}` : cloisonné (`getAgendaAppointment` par `forProfessional`, identifiant non UUID ou d'un autre → 404 sans rien révéler) ; acceptable jusqu'au 018 (à confirmer par le 018, comme noté).
- CA2 : conforme. Toutes les lectures passent par `forProfessional(getDb(), id de la session)` ; test d'intégration « A ne voit rien de B » pour chaque fonction ; e2e par `?date=` et par la route ; 401 / 403, `Cache-Control: private, no-store` ; aucun numéro de téléphone dans la réponse.
- CA3 : **en attente du 015** (`it.todo` et `test.fixme`), une seule fonction (`agendaDisplayNameOf`) : conforme à ce que prévoit le ticket.
- CA4, CA5, CA6 : conformes (mot et icône, « Passé » pâle, flèches retournées en arabe, `h2` `aria-live`, liens `<a>` qui marchent sans JavaScript, retour du navigateur, rechargement, date invalide → aujourd'hui).
- CA7 : conforme. Interrupteur lu côté serveur à chaque requête, défaut faux ; éteint : pas de sélecteur, `?view=` ignoré, cookie ni lu ni écrit (route et action serveur ne posent rien) ; tests unitaires et e2e.
- CA8 : conforme (tests ajoutés pour les 30 s et la pause).
- CA9, CA10 : conformes dans les 3 cas, fr et ar, 360 × 640 et 1280 × 720.
- CA11 : conforme, avec le seuil 21 em (voir plus bas).
- CA12 : conforme (aucune mention de fuseau, vérifié en e2e fr et ar).
- CA13 : conforme pour hors ligne, `updateFailed`, `periodLoadFailed` ; **4i (`loadFailed` au premier affichage) relu dans le code mais non testé** (il faut une panne de la base).
- CA14 : conforme (ordre au clavier testé dans Chromium ordinateur ; nom lu `appointmentLabel` avec « nouveau » / « passé »).
- CA15 : conforme (script).
- CA16 : conforme ; `docs/tests.md` 7.9 complété (T16a-11, T16a-12, 403, `updateFailed`, squelette ; CA12 → CA2 corrigé).
- CA17 : captures régénérées après la correction du chevron (20 captures, hors dépôt) ; **à valider par le porteur**.

### Corrections faites dans la passe (commits séparés)
- `fix(agenda)` : sur téléphone, le chevron des lignes était centré dans la colonne du statut, donc à une place différente d'une ligne à l'autre (« Annulé par le client » le décalait de plusieurs millimètres, fr et ar). Ajout de `justify-self-end` : chevron au bout de chaque ligne. Captures refaites.
- `style(agenda)` : commentaire de `EmptyCard` qui était au-dessus de la constante `CARD_BUTTON_WIDTH`.
- `docs/tests.md` : référence CA12 → CA2 et nouveaux cas.

### Remarques
**Bloquant** : aucune.

**Important**
- `.env.example` n'a pas la ligne `AGENDA_VIEWS_VISIBLE` (commentée, sans valeur) demandée par l'ADR 008 : à faire par le chef de projet ou le devops avant le 016-b. Sans la variable, l'interrupteur est éteint : aucun effet sur ce ticket.

**Mineur**
- Seuil « Menu » à **21 em au lieu de 26 em** : jugé **justifié**. La règle de `elements-de-base.md` (26 em) dit elle-même viser « petit téléphone ou grande police » ; à 26 em, un téléphone de 360 px (22,5 em) perdrait ses onglets, contre les planches. À 21 em : onglets à 360 px, « Menu » à 320 px et dès que la police grandit (vérifié par les tests à 200 %). À confirmer par le designer, et à **revoir quand Clients et Réglages (019, 020) ajouteront deux onglets** (quatre mots sur 21 em).
- Le menu compact s'ouvre en liste sous la barre du haut, pas « en plein écran » comme le dit `elements-de-base.md` : écart à faire trancher par le designer.
- P4 (`lien/link-share.tsx`, barre collée au-dessus des onglets) : modification hors périmètre strict mais **nécessaire** (sans elle, la barre « Partager / Copier » passait sous les onglets introduits par ce ticket) ; une ligne, couverte par le test de `votre-lien.spec.ts`, publiée par `tab-bar-height.tsx` (variable remise à zéro quand les onglets sont cachés). Acceptée.
- Délai des tests de l'agenda porté à 120 s : acceptable (plusieurs connexions par test ; BUG-002) ; aucun test n'a dépassé 30 s quand la machine était calme.
- Après un « autre jour » en échec (`periodLoadFailed`), la mise à jour automatique s'arrête jusqu'à « Réessayer », même au retour du réseau. Conforme à la maquette (le bouton est là), mais un retour du réseau pourrait relancer seul : à voir au 016-b.
- L'action serveur `rememberAgendaView` ne vérifie pas la session : sans risque (elle ne pose qu'un cookie de préférence, et rien tant que l'interrupteur est éteint).
- Pendant `next build`, le message « Écran P4 : lecture du lien impossible » s'affiche : il existe déjà sur `develop` (ticket 011), sans rapport avec ce ticket.

### Non vérifié
- **Non vérifié sur appareil** (téléphone Android du porteur, appli, iPhone) ; mode sombre forcé (prévu au 016-c).
- Lecteur d'écran réel ; arabe relu par un locuteur natif.
- Erreur au premier affichage (4i) par un test automatique.
- Mise à jour à 30 s en temps réel (vérifiée avec une horloge simulée).

## Recette PO (JJ/MM/AAAA)

## PR
