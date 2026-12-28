# ADR 008 — Agenda du professionnel : premier affichage, adresse, données et mise à jour

- **Statut** : proposé (2026-12-15, architecte) ; ne change aucun choix du porteur
- **Besoins** : périmètre point 3 ; règle de conception 3 ; décisions 40 et 42 ; valeurs S-034 à S-037 ; ADR 001 (Next.js), 006 (heures et fuseaux)
- **Ticket** : 016 (fiche parent), mis en œuvre par 016-a, 016-b, 016-c ; questions de l'architecte au 016-a

## Contexte
L'agenda (P5) a trois affichages, Jour, Semaine et Mois (décision 40). À la première ouverture sur un appareil : Jour sur téléphone (y compris l'iPhone, site ajouté à l'écran d'accueil, et l'appli Android), Semaine sur ordinateur ; ensuite, chaque appareil rouvre sur le dernier affichage choisi au sélecteur (décision 42). La page est rendue par le serveur, qui ne connaît pas la largeur de l'écran ; aucun clignotement d'un affichage à l'autre n'est accepté. L'adresse porte l'affichage et la date, et les liens marchent sans JavaScript. Un nouveau rendez-vous apparaît en moins de 30 secondes, même hors de la période affichée. Le sélecteur reste caché derrière un interrupteur jusqu'au 016-c.

Documentation vérifiée le 2026-12-15 :
- [MDN, `Sec-CH-UA-Mobile`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Sec-CH-UA-Mobile) : indice « mobile » de faible entropie, **envoyé par défaut** sans `Accept-CH`, seulement en contexte sûr (HTTPS ; `localhost` compte comme sûr) ; `?1` = appareil mobile. Fonction marquée « disponibilité limitée » : les navigateurs Chromium l'envoient ; Safari et Firefox ne l'envoient pas [support de Safari et Firefox NON VÉRIFIÉ dans la table de MDN ; la règle ci-dessous ne dépend pas de ce point].
- [Next.js, « Linking and Navigating », partie « Native History API »](https://nextjs.org/docs/app/getting-started/linking-and-navigating) (mise à jour du 2026-11-17) : `window.history.pushState` et `replaceState` sont intégrés au routeur ; `useSearchParams` suit l'adresse ; `<Link>` préchargé les routes visibles, une balise `<a>` ne précharge rien.
- [Chromium, architecture des applis web sur Android](https://chromium.googlesource.com/chromium/src/+show/6f5bc048e043a8868bf6450caa992284f63a94de/components/webapps/docs/android_architecture.md) : une Trusted Web Activity partage les cookies et le stockage du profil principal de Chrome.

## Options
1. **Rendre les deux affichages et choisir en CSS** (Jour sous 48 em, Semaine au-dessus). Rejetée : deux périodes différentes (un jour, une semaine), donc deux titres, deux jeux de flèches, deux jeux de données et deux fois la page ; les annonces au lecteur d'écran et l'ordre du clavier deviennent ambigus.
2. **Choisir au chargement, dans le navigateur** (mesurer la largeur puis basculer). Rejetée : c'est précisément le clignotement interdit.
3. **Indice `Sec-CH-UA-Mobile` seul.** Rejetée : Safari ne l'envoie pas, l'iPhone s'ouvrirait sur Semaine, contre la contrainte du PO.
4. **Retenue : cookie de préférence par appareil, sinon classe d'appareil lue dans les en-têtes** (`Sec-CH-UA-Mobile`, **ou** l'agent utilisateur), décidée par le serveur avant le rendu.

Pour l'interrupteur :
1. **Constante dans le code** : la seule façon de tester la position « allumé » avant le 016-c serait de modifier le code. Rejetée.
2. **Sélecteur qui grandit** (« Jour », puis « Jour, Semaine », puis les trois) : rejeté pour les raisons de la fiche 016 (le porteur a validé les trois ensemble ; l'ouverture « Semaine sur ordinateur » n'a de sens qu'avec la semaine).
3. **Retenue : variable d'environnement lue par le serveur à chaque requête, avec une valeur par défaut écrite dans le code.**

## Décision

### 1. Quel affichage à l'ouverture (S-034)
Fonction pure de `@rdv/domain` (`resolveAgendaRequest`, nom indicatif) qui reçoit : `viewParam`, `dateParam`, `storedView` (cookie), `isMobileDevice`, `viewsVisible`, `today` ; et rend l'affichage et la date à montrer.
- `viewsVisible` faux : **toujours Jour** ; `view` de l'adresse et cookie ignorés (le cookie n'est ni lu ni écrit).
- `viewsVisible` vrai : `view` valide dans l'adresse → cet affichage ; sinon cookie valide → cet affichage ; sinon `isMobileDevice` → Jour, sinon Semaine.
- `isMobileDevice` (module de `apps/web/src/server/`, fonction pure testée) : **vrai si** `Sec-CH-UA-Mobile` vaut `?1` **ou si** l'agent utilisateur contient `Mobi`, `iPhone` ou `iPod`, ou `Android` suivi de `Mobile`. Ainsi : Chrome Android et l'appli Android (Chrome) → Jour ; Safari iPhone, y compris le site ajouté à l'écran d'accueil → Jour ; Firefox Android → Jour ; ordinateur → Semaine ; tablette Android et iPad (qui se présente comme un Mac) → Semaine, ce qui correspond à leur largeur (au moins 48 em). Une fenêtre étroite d'ordinateur s'ouvre sur Semaine, qui passe en liste sous 48 em (accepté par le PO).
- La règle « Jour sous 48 em, Semaine sinon » de la maquette et de S-034 est donc **appliquée par la classe d'appareil**, pas par la largeur mesurée. **Aucune correction après le chargement** dans le navigateur (pas de `matchMedia` qui change d'affichage) : ce serait le clignotement.
- La page de l'agenda est déjà rendue à chaque requête (session) et servie en privé ; elle lit en plus le cookie et deux en-têtes, sans autre conséquence.

### 2. Cookie `agendaView`
- Valeurs `day`, `week`, `month` ; toute autre valeur est ignorée (comme s'il n'y avait pas de cookie), sans erreur et sans réécriture.
- `Path=/pro`, `Max-Age` d'un an (31 536 000 s, comme la langue), renouvelé à chaque choix ; `HttpOnly`, `SameSite=Lax`, `Secure` hors développement. Aucune donnée personnelle, rien qui identifie le professionnel.
- **Écrit seulement par le sélecteur** :
  - sans JavaScript : les trois liens du sélecteur mènent à `GET /api/pro/agenda/affichage?view=week&date=AAAA-MM-JJ`, qui pose le cookie puis renvoie (303, adresse relative, `Cache-Control: no-store`) vers `/pro?view=week&date=AAAA-MM-JJ` ; valeur inconnue → renvoi vers `/pro` sans cookie. Même principe que `/langue` (ticket 007). Ces liens sont des balises `<a>`, **jamais `<Link>`** : un préchargement poserait le cookie sans clic.
  - avec JavaScript : le clic est intercepté ; une action serveur (`rememberAgendaView`) pose le même cookie (options dans une seule constante partagée), puis la période est chargée comme pour une flèche (point 4). **Modifié le 28/12/2026 (BUG-060)** : une requête `POST /api/pro/agenda/affichage?view=…` remplace l'action serveur, qui faisait relire toute la page.
- **Jamais écrit** par l'adresse seule (`?view=` d'un lien partagé, « Voir ce jour », case du mois, flèches, « Aujourd'hui ») : S-034.
- Portée : un cookie par navigateur. Sur Android, l'appli (Trusted Web Activity) partage les cookies de Chrome : le téléphone a une seule mémoire, ce que le PO accepte (même appareil). Sur iPhone, le site ajouté à l'écran d'accueil peut avoir des cookies séparés de Safari [NON VÉRIFIÉ] : au pire, il a sa propre mémoire et s'ouvre d'abord sur Jour, ce qui reste conforme.
- À ajouter à la liste des cookies de la page « confidentialité » (ticket 037) : « `agendaView` : l'affichage de l'agenda choisi sur cet appareil (jour, semaine ou mois), gardé un an ».
- Changement de l'affichage au sélecteur : la date regardée est gardée (Jour du 17 → Semaine qui contient le 17). Proposition par défaut ; le PO peut préférer « revenir à aujourd'hui ».

### 3. Adresse
- `/pro` sans paramètre : aujourd'hui, affichage d'ouverture (point 1). Jamais le dernier jour regardé.
- `?date=AAAA-MM-JJ` : une vraie date du calendrier (jour du Maroc, c'est-à-dire du fuseau du professionnel), années 2020 à 2099 ; sinon aujourd'hui, sans erreur. `?view=day|week|month` : sinon point 1. Interrupteur éteint : seul `date` compte.
- Liens produits par **une seule fonction** (`buildAgendaHref`, `@rdv/domain`), côté serveur et côté navigateur : interrupteur éteint → `/pro?date=…` ; allumé → `/pro?view=…&date=…`. « Aujourd'hui » → `/pro` (éteint) ou `/pro?view=…` (allumé), sans date : un rechargement le lendemain montre le nouveau jour.
- Sans JavaScript : ce sont des liens `<a>` ordinaires, la page entière est rendue par le serveur.
- Avec JavaScript (flèches, « Aujourd'hui », « Voir ce jour », cases du mois, sélecteur) : le clic est intercepté ; le navigateur demande la période à `GET /api/pro/agenda` (point 4), garde le haut de l'écran en place (le focus reste sur le bouton appuyé), montre le squelette (4f) si la réponse tarde, puis met l'adresse à jour par `window.history.pushState`. « Retour » et « Suivant » du navigateur : le composant suit `useSearchParams` et recharge la période correspondante. Rechargement : la page serveur relit l'adresse. Pourquoi pas `<Link>` : en cas d'échec réseau, le routeur de Next.js abandonne la navigation douce pour un rechargement complet, qui hors ligne montre la page d'erreur du navigateur au lieu de `periodLoadFailed` (CA13 du 016-a) [comportement du routeur NON VÉRIFIÉ dans la documentation ; l'interception évite la question].

### 4. Données et requêtes
**Une seule fonction serveur** (`loadAgenda`, `apps/web/src/server/agenda/`) rend un objet sérialisable, utilisé par la page (premier rendu) et par la route `GET /api/pro/agenda?view=&date=&since=` (navigation et mise à jour). Le composant client de l'agenda ne fait que l'afficher.
- **Heures** : le serveur calcule tout (ADR 006). Il envoie pour chaque rendez-vous la date locale (`AAAA-MM-JJ`) et les heures déjà mises en forme pour la langue (« 9 h 00 », « 09:00 », par `formatTimeOfDay` de `@rdv/domain`), ainsi que `isPast` et `isNew`. **Le navigateur n'utilise jamais `Intl` avec `Africa/Casablanca`** : beaucoup de téléphones croient encore le Maroc à UTC+1. Les dates en toutes lettres (« Jeudi 17 décembre ») peuvent être mises en forme dans le navigateur à partir de `AAAA-MM-JJ`, avec `timeZone: "UTC"` (sans dépendance aux fuseaux).
- **Bornes** : jour du Maroc = `[minuit local, minuit local du lendemain)`, calculées avec `zonedWallTimeToInstant` et le fuseau du professionnel (`Professional.timeZone`), jamais en dur. Semaine du lundi au dimanche (S-012). Mois du 1er au 1er du mois suivant. Filtre sur l'heure de début (une plage ne passe jamais minuit).
- **Requêtes**, toutes par `forProfessional(db, professionalId de la session)` (ticket 002), chacune avec son test « A ne voit rien de B » :
  - `listAgendaAppointments(range)` (jour, semaine) : champs limités (`id`, `startsAt`, `endsAt`, `mode`, `status`, `cancelledBy`, `bookedName`, `createdAt`) ; jamais le numéro de téléphone. **Seule fonction** qui fournit le nom affiché (CA3 du 016-a). L'ordre « heure de début, puis l'actif avant l'annulé » est fait par une fonction de `@rdv/domain` (testée), pas par l'ordre de l'énumération en base.
  - Mois : `listActiveAppointmentStarts(range)` (heures de début des rendez-vous **non annulés**, passés compris), regroupées par jour **dans Node** avec `getCalendarDay` : pas de `AT TIME ZONE` dans PostgreSQL, dont la base de fuseaux (celle du serveur de Render) n'est pas garantie à jour pour le Maroc.
  - « Prochain rendez-vous » (S-037) : `findNextActiveAppointment(after)` = premier rendez-vous non annulé avec `startsAt ≥ max(fin de la période, maintenant)`.
  - « Agenda vide » (bouton du lien plein, CA9) : existe-t-il un rendez-vous non annulé avec `startsAt ≥ minuit d'aujourd'hui` ? « Sans créneaux » (4b) : le professionnel a-t-il au moins une `WeeklyAvailability` ? Les deux sont rendus à chaque réponse : l'écran passe de 4a à « avec rendez-vous » dès la première réservation.
  - Plages pour borner la grille (016-b) : `listWeeklyAvailabilities()` (existe déjà).
  - Nouveaux rendez-vous hors période : `listNewActiveAppointments({ createdAfter: since, startsFrom: maintenant, take: 20 })` ; le serveur retire ceux de la période affichée (ils portent `isNew` dans la liste).
  - « Non annulé » = `status ≠ CANCELLED` partout (même définition que la contrainte anti-chevauchement).
- **« Nouveau »** = `createdAt > since`, où `since` est l'instant **du serveur** au premier rendu de l'agenda (jamais l'horloge du téléphone), gardé par le composant client tant que l'agenda est ouvert (S-036). La route borne `since` : invalide ou futur → maintenant ; plus vieux que 24 h → maintenant moins 24 h.
- **Aucune migration** pour l'agenda : l'index (`professionalId`, `startsAt`) suffit en V1. `bookedName` arrive avec la migration du ticket 015.
- **Grille de la semaine** (016-b), fonctions pures de `@rdv/domain` :
  - bornes : de l'heure entière qui précède le plus tôt des débuts (plages de toute la semaine type, rendez-vous de la semaine affichée), à l'heure entière qui suit la plus tardive des fins ; 8 h à 20 h s'il n'y a ni plage ni rendez-vous ;
  - chevauchements : regrouper les blocs qui se chevauchent de proche en proche, leur donner une colonne (début croissant, l'actif avant l'annulé), et à chacun le nombre de colonnes de son groupe ; le chevauchement se calcule sur l'étendue **affichée** (hauteur minimale de 24 px comprise). Tests à 2 et 3 blocs.

### 5. Mise à jour toutes les 30 s
- Le composant client appelle `GET /api/pro/agenda` pour la période affichée, avec `since` : une seule requête rend la période **et** les nouveaux rendez-vous hors période.
- Minuterie relancée après chaque réponse (`setTimeout`, jamais deux requêtes en même temps) ; requête annulée (`AbortController`) quand la période change. **En pause quand la page est cachée** (`document.visibilityState`), et requête immédiate au retour (`visibilitychange`) et au retour du réseau (`online`) : rien ne tourne en arrière-plan sur le téléphone, et le retour sur l'onglet est servi tout de suite.
- La réponse remplace les données sans toucher au défilement ni au focus (les lignes sont identifiées par `id`). Les rendez-vous apparus depuis la réponse précédente sont annoncés une fois dans `role="status"` ; l'encadré hors période n'est pas une zone annoncée.
- Encadré hors période : tenu par le composant client ; un rendez-vous en sort quand la période affichée le contient (il y porte alors « Nouveau ») ; tout disparaît quand le professionnel quitte l'agenda.
- Erreurs : réseau absent → `offline` et `lastUpdate` ; échec → compteur, `updateFailed` au troisième échec de suite, remis à zéro au premier succès. Réponse 401 (session finie) ou 403 (mise en route pas finie) → rechargement complet de l'adresse en cours, pour que la garde de la page fasse son renvoi.
- Route : `apps/web/src/app/api/pro/agenda/route.ts` ; session obligatoire (variante de la garde de `server/pro-guard.ts` qui **rend** un refus au lieu de rediriger) ; paramètres lus par les mêmes fonctions que la page ; `Cache-Control: private, no-store`. Coût : deux requêtes par minute et par onglet visible, sans limite de débit en V1.
- La notification sur le téléphone (ticket 024) reste le moyen de prévenir quand l'appli est fermée.

### 6. Interrupteur `AGENDA_VIEWS_VISIBLE`
- Lu **par le serveur, à chaque requête** (`process.env.AGENDA_VIEWS_VISIBLE`, jamais `NEXT_PUBLIC_` : pas figé dans le JavaScript), dans un seul module (`apps/web/src/server/feature-flags.ts`) : `"true"` → allumé, `"false"` → éteint, absent ou autre → **valeur par défaut écrite dans le code**. Transmis aux composants clients par leurs propriétés.
- Défaut **faux** aux 016-a et 016-b ; le **016-c passe le défaut à vrai** (une ligne de code, dans la PR qui rend visible) : rien à saisir sur Render pour le porteur.
- Tests des deux positions : fonctions pures avec `viewsVisible` en paramètre (unitaires) ; de bout en bout, un **deuxième serveur** dans `e2e/playwright.config.ts` (même build, port `E2E_PORT + 1`, même base, variable fixée à l'inverse du défaut) et un projet Playwright qui n'y lance que les tests de l'agenda marqués pour cette position. Le 016-a n'en a pas besoin (il ne teste que « éteint », position par défaut) ; le 016-b ajoute ce deuxième serveur, « allumé » ; au 016-c, il devient « éteint » et y reçoit le test « éteint » du 016-a.
- En local, pour les captures du 016-b : `AGENDA_VIEWS_VISIBLE=true` dans `.env.local`. La variable est ajoutée à `.env.example`, commentée, sans valeur.
- Après le 016-c, la variable reste un filet : la mettre à `false` sur Render cache le sélecteur après un simple redémarrage, sans nouvelle version. Son retrait éventuel sera un ticket à part.

## Choix du porteur
Aucun. Les décisions 40 et 42 sont appliquées telles quelles.

## Conséquences
- \+ Bon affichage dès le premier octet, sur iPhone comme sur Android, sans clignotement ; liens qui marchent sans JavaScript ; une seule source de données pour la page, la navigation et la mise à jour.
- \+ Les heures restent calculées par le serveur (ADR 006), y compris pour le mois.
- − La classe d'appareil n'est pas la largeur : une fenêtre étroite d'ordinateur s'ouvre sur Semaine (en liste) ; un téléphone réglé sur « version pour ordinateur » s'ouvre sur Semaine. Acceptés.
- − Un deuxième serveur pendant les tests de bout en bout (quelques secondes de démarrage, même build).
- Garde-fou : tests unitaires de `resolveAgendaRequest` (les deux positions, cookie inconnu, `view` invalide, date invalide, iPhone, Android, ordinateur) et de `isMobileDevice` (agents utilisateurs réels d'iPhone, Android, iPad, ordinateur, avec et sans `Sec-CH-UA-Mobile`) ; tests d'intégration « A ne voit rien de B » pour chaque fonction de données, y compris par `?date=` et par la route ; test de bout en bout : le cookie n'est pas posé par « Voir ce jour » ni par une case du mois.
