# Ticket 016-b — Agenda : affichage Semaine (P5)

- **Statut** : terminé — fusionné dans develop (2026-12-16, PR #29)
- **Taille** : M
- **Étape** : 4 — Le client réserve
- **Ticket parent** : 016 (agenda en trois affichages)
- **Dépendances** : 016-a (et les réponses de l'architecte à ses questions) ; 010 (plages, pour borner la grille) ; maquette P5 version 2 validée (décision 42)
- **Besoins** : décisions 40 et 42 ; périmètre point 3 ; règle de conception 3 ; architecture 7.2 (P5)
- **Maquette** : `docs/design/maquettes/p5-agenda.md` et `.html` (version 2) : parties 2.4, 5 à 8 ; planches 1a, 1b, 2c, 2d, 4d, 4e, 4j, 5a, 5b
- **Recette PO** : requise (présentation des statuts dans la grille, mot court « Annulé », semaine vide), sur dossier ; sur appareil au 016-c
- **Branche** : `feature/016-b-agenda-semaine`

## Besoin (porteur)
« lagenda peut s'afficher sur plusieur mode, jour semaine et mois » (décision 40) ; à l'ouverture, « la semaine sur ordinateur » (décision 40).

## Objectif
L'affichage Semaine existe, caché derrière l'interrupteur `AGENDA_VIEWS_VISIBLE` (fiche 016) : grille de sept colonnes sur ordinateur, les sept jours l'un sous l'autre sur téléphone. Il reprend les règles de l'affichage Jour (nom tapé, statuts, passé, nouveau, mise à jour, encadré, états vides, bouton du lien).

## Critères d'acceptation
- [ ] CA1 — **Semaine du lundi au dimanche** (S-012, S-035) ; titre `weekRange` (« 14 – 20 décembre 2026 » ; à cheval sur deux années : « 28 décembre 2026 – 3 janvier 2027 ») ; flèches `prev.week` / `next.week` (une semaine) ; « Aujourd'hui » ramène à la semaine qui contient aujourd'hui sans changer d'affichage ; `?view=week&date=…` ouvre la semaine qui contient cette date.
- [ ] CA2 — **Grille** si la zone de contenu fait au moins 48 em de large (ordinateur 1280 px), sinon **liste** (téléphone, fenêtre étroite, police à 200 %). Pas de défilement horizontal.
- [ ] CA3 — **Grille** (maquette 2.4) : sept colonnes et une colonne d'heures (« 9 h » fr, « 09:00 » ar ; décorative) ; hauteur du début de la première plage de la semaine (ou du premier rendez-vous s'il est plus tôt) à la fin de la dernière, 8 h à 20 h s'il n'y a ni plage ni rendez-vous ; une heure = 4 em, 8 em si la semaine contient un rendez-vous de moins de 30 min.
- [ ] CA4 — **Blocs** : chaque rendez-vous est un lien à sa place et de la hauteur de sa durée, au moins 24 px ; heure de début (début – fin à partir de 90 min) ; icône du mode et nom (`bookedName`) ; statut en icône et en mot court (« Réservé », « Confirmé », `status.cancelledShort` « Annulé ») ; trait de couleur du statut (décoratif). 30 min ou moins : une ligne (icône du statut, heure, nom). Nom trop long : « … » dans le bloc seulement, nom entier dans `title` et dans le nom lu. Passés : sans fond, texte pâle. Annulés : fond gris, texte pâle. Nouveau : étiquette « Nouveau » près de l'heure.
- [ ] CA5 — **Même heure** : un annulé et un nouveau sur le même créneau se partagent la largeur, l'actif en premier ; deux blocs ou plus ne se cachent jamais.
- [ ] CA6 — **Colonne d'aujourd'hui** : en-tête aux valeurs « jour en cours » du thème (`--color-today-*`).
- [ ] CA7 — **Semaine en liste** (téléphone, 200 %) : les sept jours l'un sous l'autre, avec les lignes de l'affichage Jour (statuts en mots entiers, « Passé », nom à la ligne) ; un jour sans rendez-vous tient sur une ligne pâle `noAppointmentShort` ; titres de jour à partir de 10 rendez-vous suivis de `dayCount`.
- [ ] CA8 — **Semaine vide** : téléphone, une seule carte `emptyWeek` + `nextAppointment` et `showDay` s'il y a lieu (S-037) (4d) ; ordinateur, grille vide et la même phrase dessous (4e). Agenda vide et « sans créneaux » : mêmes cartes que l'affichage Jour (016-a, CA9 et CA10).
- [ ] CA9 — **Nouveau rendez-vous** : dans la semaine affichée, étiquette « Nouveau » sur le bloc ou la ligne ; hors de la semaine, encadré du 016-a.
- [ ] CA10 — **Clavier et lecteur d'écran** (maquette partie 7) : chaque jour est une `<section>` titrée `h3` (« mardi 15 décembre » ; aujourd'hui : « aujourd'hui, mardi 15 décembre ») ; blocs dans l'ordre des heures, nom lu `appointmentLabelWithDay` avec le statut complet (« Annulé par le client ») ; focus visible.
- [ ] CA11 — **Contrastes** mesurés à l'outil (maquette partie 8 : calculés à la main) dans les trois thèmes : texte des blocs, mot du statut sur `--color-primary-soft` (Argile #8A5300 sur #F6E3DA ≈ 5,1:1 à confirmer), annulés et passés. Toute valeur sous 4,5:1 est signalée au designer avant la PR.
- [ ] CA12 — **Textes** : clés et textes exacts ci-dessous, fr et ar.
- [ ] CA13 — **Tests automatiques** (interrupteur allumé dans les tests de ce ticket ; éteint, la semaine reste inaccessible) : placement et hauteur des blocs (15, 30, 60, 120 min) ; bloc de 15 min ≥ 24 px ; deux blocs à la même heure visibles ; bornes de la grille ; semaine à cheval sur deux mois et deux années ; grille à 1280 px, liste à 360 px et à 200 % ; nom tapé ; statuts ; mise à jour ; Playwright `fr` et `ar` ; axe dans les trois thèmes, avec rendez-vous et semaine vide ; suite complète verte.
- [ ] CA14 — **Captures** (`docs/captures/016-b/`, non versionnées) : 1a (Argile fr ordinateur), 1b (Encre ar ordinateur), 2c (Argile fr téléphone), 2d (Encre ar téléphone), 4d, 4e, 4j (15 min et nom très long), Nuit et safran (ordinateur fr) ; 200 % fr et ar. Validation du porteur groupée avec celles du 016-c.

## Conditions de vérification
- [ ] Thème clair et thème sombre : `color-scheme: light` ; mode sombre forcé sur appareil au 016-c
- [x] Dans les trois thèmes (A, B, C) : captures, axe dans chaque thème, police à 200 % dans le thème à la police la plus large (ADR 007)
- [x] Police agrandie : semaine en liste, aucun texte coupé
- [x] Petit écran (360, 320 px) et grand écran (1280 px) ; fenêtre d'ordinateur étroite (liste)
- [x] Hors ligne / réseau lent : changer de semaine hors ligne → `periodLoadFailed` et « Réessayer »
- [x] États vide, chargement (squelette 4f), erreur
- [x] Valeurs extrêmes : 30 rendez-vous dans une journée de la semaine ; rendez-vous de 15 min ; nom de 60 caractères ; rendez-vous avant la première plage ; semaine sans plage
- [x] Conditions d'usage réelles du `CLAUDE.md` : organiser sa semaine au bureau, sur ordinateur
- [x] Français et arabe (droite à gauche : lundi à droite en arabe, flèches retournées)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran (accessibilité de niveau courant)

## Textes exacts
Mêmes règles que le 016-a (vouvoiement, chiffres occidentaux, dates et mois formatés par la langue, « دجنبر » à vérifier dans le format `ar-MA` ; **arabe à faire relire par un locuteur natif**). Clés du 016-a réutilisées : statuts, `past`, `new`, `a11y.*`, `nextAppointment`, `showDay`, `dayCount`, `timeRange`, `goToToday`.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proAgenda.weekRange` | {début} – {fin} *(« 14 – 20 décembre 2026 » ; « 28 décembre 2026 – 3 janvier 2027 »)* | {début} – {fin} *(« 14 – 20 دجنبر 2026 »)* | ☑ 2026-12-15 |
| `proAgenda.prev.week` | Semaine précédente | الأسبوع السابق | ☑ 2026-12-15 |
| `proAgenda.next.week` | Semaine suivante | الأسبوع التالي | ☑ 2026-12-15 |
| `proAgenda.emptyWeek` | Aucun rendez-vous cette semaine-là. | لا توجد مواعيد في هذا الأسبوع. | ☑ 2026-12-15 (retouche PO : « cette semaine-là », comme « ce jour-là », car la semaine affichée n'est pas toujours la semaine en cours) |
| `proAgenda.noAppointmentShort` | Aucun rendez-vous | لا مواعيد | ☑ 2026-12-15 |
| `proAgenda.status.cancelledShort` | Annulé | ملغى | ☑ 2026-12-15 |
| `proAgenda.todayHeading` *(titre `h3` lu du jour en cours)* | aujourd'hui, {jour} | اليوم، {jour} | ☑ 2026-12-15 (ajout PO) |
| `proAgenda.appointmentLabelWithDay` | {jour}, {début} à {fin}, {client}, {mode}, {statut} | {jour}، {début} إلى {fin}، {client}، {mode}، {statut} | ☑ 2026-12-15 |

## Hors périmètre
- Glisser un rendez-vous pour le déplacer, créer un rendez-vous en touchant une case vide : non (aucune création à la main en V1).
- Affichage Mois et allumage de l'interrupteur (016-c).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, PO : ticket créé par le découpage du 016 (voir la fiche parent). Semaine en liste sur téléphone : proposition du designer validée avec la maquette (décision 42).
- 2026-12-15, architecte (réponses aux questions du 016-a ; ADR 008) : ce qui concerne ce ticket.
  - **Données** : la semaine passe par `loadAgenda` et la route `GET /api/pro/agenda` du 016-a (même objet, `view=week`) ; bornes du lundi minuit au lundi suivant minuit dans `Professional.timeZone` ; heures mises en forme par le serveur ; **jamais `Intl` avec `Africa/Casablanca` dans le navigateur**. Les plages viennent de `listWeeklyAvailabilities()` (existe), ajoutées à la réponse seulement pour `view=week`.
  - **Bornes de la grille** (CA3), fonction pure de `@rdv/domain` : de l'heure entière qui précède le plus tôt des débuts (plages de **toute** la semaine type, rendez-vous de la semaine affichée, annulés compris) à l'heure entière qui suit la plus tardive des fins ; 8 h à 20 h s'il n'y a ni plage ni rendez-vous ; heure de 8 em si un rendez-vous de la semaine dure moins de 30 min.
  - **Chevauchements** (CA5), fonction pure de `@rdv/domain` : regrouper les blocs d'un même jour qui se chevauchent de proche en proche ; dans chaque groupe, colonnes attribuées par début croissant, l'actif avant l'annulé ; chaque bloc reçoit sa colonne et le nombre de colonnes de son groupe (largeur = 1 / nombre). Le chevauchement se calcule sur l'étendue **affichée** (hauteur minimale de 24 px comprise). Tests : 2 blocs (un annulé, un actif), 3 blocs, deux groupes séparés le même jour.
  - **Interrupteur, tests de bout en bout « allumé »** (CA13) : ce ticket ajoute à `e2e/playwright.config.ts` un **deuxième serveur** (même build, port `E2E_PORT + 1`, même base, sans recharger le jeu de démonstration, `AGENDA_VIEWS_VISIBLE=true`) et un projet Playwright qui n'y lance que les tests de l'agenda marqués « affichages visibles » ; les autres tests restent sur le premier serveur, éteint. En local, pour les captures : `AGENDA_VIEWS_VISIBLE=true` dans `.env.local`.

## Réalisation (développeur, 16/12/2026)

L'affichage Semaine existe, caché derrière l'interrupteur `AGENDA_VIEWS_VISIBLE` (défaut toujours faux) : `/pro?view=week&date=…` (interrupteur allumé) montre la semaine du lundi au dimanche, en **grille** quand la zone de contenu fait au moins 48 em (requête de conteneur `@container/agenda`, qui suit la taille du texte), sinon en **liste** des sept jours. Les deux sont dans la page, une seule est affichée (même période, mêmes données) : pas de clignotement. Toutes les heures et la place des blocs sont calculées par le serveur ; le navigateur n'utilise jamais `Intl` avec le fuseau du Maroc.

### Fichiers modifiés
- Domaine : `packages/domain/src/agenda/agenda-week.ts` (nouveau) : `getWeekDays`, `getMinuteOfDay`, `getDayMinutes`, `computeWeekGridBounds` (CA3), `getMinBlockExtentMin`, `layoutWeekBlocks` (CA5, chevauchements sur l'étendue affichée), `formatWeekRange` (titre `weekRange`), `formatWeekdayHeader`, `formatGridHour` ; ses tests `agenda-week.test.ts` (24) ; export dans `index.ts`.
- Serveur : `apps/web/src/agenda/agenda-payload.ts` (chaque rendez-vous porte son jour, son jour écrit, ses minutes de début et de fin ; `week` : bornes, heures, sept jours, colonne de chaque bloc ; `null` hors Semaine) ; `apps/web/src/server/agenda/load-agenda.ts` (`buildWeekGrid`, plages déjà lues par `listWeeklyAvailabilities`) et ses tests (6 de plus).
- Écran : `apps/web/src/app/(app)/pro/(espace)/(menu)/agenda-week.tsx` (nouveau : grille, blocs, liste) ; `agenda-screen.tsx` (titre `weekRange`, flèches `prev.week` / `next.week`, nombre du titre en Jour seulement, encadré filtré sur la période affichée, carte de période vide commune Jour / Semaine, annonce avec le jour du rendez-vous).
- Textes : `packages/i18n/src/messages/{fr,ar}/proAgenda.json` (8 clés du ticket, textes exacts).
- Tests de bout en bout : `e2e/playwright.config.ts` (**deuxième serveur**, port `E2E_PORT + 1`, même build et même base, `AGENDA_VIEWS_VISIBLE=true` ; quatre projets « …-views » qui ne lancent que les tests marqués `@views-visible` ; les quatre projets d'origine les excluent) ; `e2e/tests/agenda-semaine.spec.ts` (nouveau, 16 tests) ; `e2e/tests/captures-016b.spec.ts` (nouveau, sur demande).
- `docs/tests.md` partie 7.11.

### Comment tester
- `pnpm check` puis `E2E_PORT=3200 pnpm test:e2e` (démarre aussi le serveur « allumé » sur 3201).
- Seulement la semaine : depuis `e2e/`, `E2E_PORT=3200 pnpm exec playwright test agenda-semaine --project=chromium-desktop-views --project=chromium-phone-views` (le site construit).
- À la main : `AGENDA_VIEWS_VISIBLE=true` dans `.env.local` (non modifié par ce ticket), `pnpm dev`, `/pro?view=week`.
- Captures (non versionnées) : depuis `e2e/`, `CAPTURES_DIR=../docs/captures/016-b pnpm exec playwright test captures-016b --project=chromium-phone-views --project=chromium-desktop-views` ; 12 captures faites dans `docs/captures/016-b/` : 1a (Argile fr ordinateur), 1b (Encre ar ordinateur), 2c (Argile fr téléphone), 2d (Encre ar téléphone), Nuit et safran fr ordinateur, 4d, 4e, 4j, police à 200 % fr et ar (téléphone et ordinateur).

### Points d'attention pour la revue
- **« Voir ce jour » ouvre l'affichage Jour** à cette date (encadré « nouveau » et carte de période vide), sans écrire le cookie : lecture de la maquette, partie 2.2 (« Ouvrir un jour depuis le mois, ou “Voir ce jour”, ne change pas ce choix »). Interrupteur éteint, rien ne change (l'adresse reste `/pro?date=…`). À confirmer par le PO.
- Titres des jours de la **liste** : mêmes formes que l'affichage Jour (« Aujourd'hui · Mardi 15 décembre », « Demain, mercredi 16 décembre », « Jeudi 17 décembre ») ; les `h3` de la **grille** sont lus « mardi 15 décembre » / « aujourd'hui, mardi 15 décembre » (`todayHeading`, CA10).
- Nom lu d'un bloc : `appointmentLabelWithDay`, première lettre en majuscule (« Lundi 14 décembre, … », « Nouveau, mercredi … », comme la maquette, partie 7).
- Blocs de 31 à 59 min avec une heure de 4 em : la troisième ligne (mot du statut) peut être coupée par la hauteur du bloc ; le statut reste dans le nom lu, l'affichage Jour et la liste. La maquette ne prévoit pas ce cas : à voir par le designer.
- Hauteur minimale d'un bloc écrite en em (1,5 em = 24 px à la taille normale ; plus grande quand la police grandit).
- Contrastes (CA11) calculés à partir des valeurs des thèmes (formule WCAG), tous au-dessus de 4,5:1 : « Réservé » sur fond doux 5,10:1 (Argile, valeur confirmée), 5,38 (Nuit et safran), 5,75 (Encre) ; détail dans `docs/tests.md` 7.11. axe ne signale rien dans les trois thèmes.
- Mode sombre : `color-scheme: light` inchangé ; forcé sur appareil au 016-c.
- Interrupteur : rien n'est ajouté à `.env.example` (déjà signalé au 016-a ; ligne commentée `AGENDA_VIEWS_VISIBLE=` à ajouter par le chef de projet ou le devops).
- CI : le deuxième serveur démarre dans chaque partie (`--shard`) ; quelques secondes de plus par partie.
- Suite au 16/12/2026 : `pnpm check` vert (domaine 383, base 136, web 268, i18n 53, intégrations 8, autres 55) ; un premier passage avait 1 échec dans `booking-services.int.test.ts` (deux réservations concurrentes, ticket 015, hors de ce ticket, base `rdv_test` partagée avec d'autres agents), réussi 3 fois sur 3 rejoué seul, puis `pnpm check` entier vert. `E2E_PORT=3200 pnpm test:e2e` : **1275 réussis, 0 échec**, 625 sautés (captures sur demande, tests réservés au téléphone ou à l'ordinateur).
- **Non vérifié sur appareil** (téléphone Android du porteur) ; lecteur d'écran réel non essayé ; arabe non relu par un locuteur natif.

## Revue + QA (16/12/2026)

**Verdict : rouge** (un bloquant). Le travail est solide (logique pure dans `@rdv/domain`, calculs sur le serveur, tests nombreux et qui échouent quand on casse le code), mais un rendez-vous de 31 à 55 min (45 min est une durée courante) perd le mot et l'icône de son statut dans la grille : CA4 n'est pas tenu.

Revue sur `feature/016-b-agenda-semaine` (dbfd6de), worktree séparé, branche `qa/016-b`.

### Suite complète
- `pnpm check` : vert. Domaine 383, base 136, web 268 (+ 1 sauté : reproducteur BUG-004), i18n 53, intégrations 8, autres 55 ; build vert.
- `pnpm test:e2e` (`E2E_PORT=3210`, deuxième serveur sur 3211), lancé en 4 parties comme la CI (`--shard=N/4`, même liste que `--list` : 1900 tests) : 1274 réussis, 625 sautés, 1 échec ponctuel (`reserver-sans-compte.spec.ts:560`, webkit-phone, délai dépassé pendant que je chargeais la machine), réussi 3 fois sur 3 rejoué seul : hors ticket.
- Après les ajouts de la QA : `pnpm check` vert ; projets « …-views » : 42 réussis, 62 sautés (captures sur demande, tests réservés au téléphone ou à l'ordinateur, 2 `fixme` B1).

### Critères d'acceptation
- CA1 : ✅ unitaire (`formatWeekRange`, `getWeekDays`) + e2e (flèches, deux mois, deux années, « Aujourd'hui » → `/pro?view=week`).
- CA2 : ✅ e2e (grille à 1280 px ; liste sur téléphone, à 320 px, à 200 % sur ordinateur ; aucun débordement). 360 px exact non testé (320, 393 et 412 px le sont).
- CA3 : ✅ unitaire + e2e (bornes 8 h–18 h, heure de 128 px avec un rendez-vous de 15 min, 8 h–20 h sans plage).
- CA4 : ❌ **bloquant B1** (voir revue). Le reste est vérifié : place et hauteur (15, 30, 60, 120 min), 24 px au moins, début – fin à 90 min, une ligne à 30 min, « Annulé », « … » + `title` + nom lu, nom tapé, passé sans fond et annulé gris (test ajouté T16b-12).
- CA5 : ✅ unitaire (2, 3 blocs, colonne reprise, deux groupes, étendue affichée) + e2e (actif à gauche, 30 blocs de 15 min sans recouvrement).
- CA6 : ✅ e2e (fond de l'en-tête = `--color-today-bg`).
- CA7 : ✅ e2e (sept jours, lignes du Jour, « Aucun rendez-vous », « 10 rendez-vous », « Passé »).
- CA8 : ✅ e2e (téléphone : une carte ; ordinateur : grille vide et carte dessous) ; agenda vide et « sans créneaux » : même aiguillage que le Jour (lecture de code, `contentKind`).
- CA9 : ✅ e2e (« Nouveau » sur le bloc, annonce ; encadré hors semaine).
- CA10 : ✅ e2e (`section` + `h3` lus « mardi 15 décembre » / « aujourd'hui, … », nom lu `appointmentLabelWithDay`, ordre des heures) ; focus visible : lecture de code (styles communs), non mesuré.
- CA11 : ✅ axe sans violation dans les trois thèmes, fr et ar ; valeurs calculées par le développeur (toutes ≥ 5,1:1), non recalculées à la main par la QA.
- CA12 : ✅ textes fr et ar identiques au tableau (8 clés).
- CA13 : ✅ sauf la hauteur des blocs de 31 à 59 min (B1).
- CA14 : ⚠️ captures faites par le développeur (non versionnées), non revues par la QA ; validation du porteur au 016-c.

### Conditions de vérification
Trois thèmes : ✅ (axe) ; police agrandie : ✅ ; 320 px et 1280 px : ✅ ; hors ligne : ✅ ; vide / erreur : ✅ ; valeurs extrêmes : ✅ sauf B1 ; arabe : ✅ ; clavier : ✅ (flèches au focus) ; mode sombre forcé : au 016-c.

### Revue de code
Bloquant :
- **B1** `agenda-week.tsx` (`WeekBlock`, branche à trois lignes) — avec une heure de 4 em, un bloc de 40 min fait 39 px, 45 min 44 px, 50 min 49 px, alors que les trois lignes en demandent environ 51 : la ligne du statut est **cachée à 40 min, coupée à mi-hauteur à 45 min, rognée à 50 min** (mesuré dans Chromium et WebKit, capture faite). Le statut ne se voit plus que par la couleur du trait (maquette, partie 9, critère 7 : « aucune information portée par la couleur seule »). Correction proposée, **à valider par le designer** : quand les trois lignes ne tiennent pas (durée < 60 min avec une heure de 4 em), mettre l'icône du statut sur la ligne de l'heure (comme le bloc d'une ligne) et garder la ligne « mode + nom » ; ou passer l'heure à 8 em dès qu'un bloc dure moins de 60 min. Test prêt : `test.fixme("blocs de 40, 45 et 50 min : …")` dans `agenda-semaine.spec.ts`, à activer.

Important :
- (aucun)

Mineur :
- `e2e/playwright.config.ts` — les projets « …-views » sont les derniers : en CI, tous leurs tests tombent dans la partie 4/4 (92 sur 92 en local). Rien n'est sauté, la partie 4 est juste un peu plus longue ; à surveiller si la semaine et le mois grossissent.
- `.env.example` sans ligne `AGENDA_VIEWS_VISIBLE=` (déjà signalé au 016-a ; chef de projet ou devops).

Points signalés par le développeur :
- (a) « Voir ce jour » → affichage Jour sans écrire le cookie : **conforme** à la maquette, partie 2.2 ; test ajouté (T16b-11). Reste à confirmer par le PO à la recette.
- (b) blocs de 31 à 59 min : confirmé et classé **bloquant** (B1).
- (c) CI : `pnpm test:e2e --shard=N/4` sans `--project` lance les huit projets ; chaque partie démarre les deux serveurs (le second après le premier, qui migre et charge la démonstration). Les quatre parties locales donnent exactement la liste de `--list` (1900) ; `grep` / `grepInvert` sur `@views-visible` sont complémentaires, aucun test ne tourne deux fois ni nulle part. Sautés dans les projets « …-views » : seulement les captures sur demande et les tests réservés au téléphone ou à l'ordinateur.
- (d) `booking-services.int.test.ts` : **vrai défaut, hors ticket** → **BUG-004**. Reproduit 2 fois sur 6 et 1 fois sur 8 en lançant le fichier plusieurs fois en même temps (5 sur 5 seul) ; l'erreur est un interblocage PostgreSQL (`40P01`, Prisma `P2034`) entre deux insertions sur la contrainte d'exclusion, que `bookAppointment` ne traduit pas en « créneau pris ». Rien à voir avec 016-b.

Le reste de la revue : architecture conforme (fonctions pures dans `packages/domain`, aucun `Intl` avec le fuseau du Maroc dans le navigateur — `formatWeekRange` met en forme un jour du calendrier en UTC, comme l'ADR 008 le permet ; données lues par `loadAgenda` déjà limité au professionnel connecté ; aucune mention de fuseau sur l'écran pro, testée en fr et ar) ; textes par clés fr / ar ; pas de secret ni de donnée personnelle.

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA
- `agenda-semaine.spec.ts`, « revue + QA » : « Voir ce jour » sans changer le choix retenu (T16b-11) ; passés et annulés dans la grille (T16b-12) ; blocs de 40, 45 et 50 min (T16b-13, `test.fixme`, échoue aujourd'hui).
- `booking-services.int.test.ts` : reproducteur BUG-004 désactivé (`it.skip`).

### Contre-épreuves
- `layoutWeekBlocks` : annulé placé avant l'actif → 3 tests unitaires et le test e2e de la grille échouent.
- `agenda-screen.tsx` : « Voir ce jour » garde l'affichage affiché → T16b-11 échoue (`view=week` au lieu de `view=day`).
- `agenda-week.tsx` : passé sur fond doux → T16b-12 échoue.
- T16b-13 activé sur le code actuel → échoue (« Quarante »).
Toutes annulées, site reconstruit, `git diff` sans changement de code.

### Non vérifié
- **Non vérifié sur appareil** (téléphone Android du porteur) ; lecteur d'écran réel non essayé ; arabe non relu par un locuteur natif ; captures du développeur non revues ; contrastes non recalculés à la main (axe seulement).

### Questions
- Designer : présentation d'un bloc de 31 à 59 min (B1) ; proposition par défaut ci-dessus.
- PO : confirmer que « Voir ce jour » ne change pas l'affichage retenu (lecture de la maquette, partie 2.2).

## Correction de B1 (développeur, 16/12/2026)

Règle de la maquette appliquée telle quelle (`p5-agenda.md`, partie 2.4, règle du 2026-12-16 ; partie 7 ; critères 7 et 7 bis de la partie 9).

### Ce qui change
- **Nombre de lignes d'un bloc** selon la durée réelle du rendez-vous et la hauteur d'heure : fonction pure `getWeekBlockLineCount(durationMin, hourHeightEm)` dans `@rdv/domain` (heure de 4 em : moins de 45 min → 1 ligne, 45 à 59 → 2, 60 et plus → 3 ; heure de 8 em : moins de 25 → 1, 25 à 29 → 2, 30 et plus → 3). Elle remplace la constante `WEEK_ONE_LINE_MAX_MIN` (« 30 min ou moins : une ligne »), retirée. La hauteur d'heure ne change pas.
- **Contenu des lignes** (`WeekBlock`) : 1 ligne = icône du statut · heure de début (· « Nouveau ») · nom ; 2 lignes = icône du statut · heure de début (· « Nouveau ») / icône du mode · nom ; 3 lignes = heure, ou début – fin dès 90 min (· « Nouveau ») / icône du mode · nom / icône et mot court du statut. Le mot du statut n'est écrit qu'en 3 lignes. Chaque ligne est une rangée d'une seule ligne de texte, contenu en haut du bloc (avant : une ligne centrée en hauteur).
- **Infobulle** (`title`) : reprend maintenant le nom lu entier, statut compris (maquette, partie 7 : « L'infobulle (`title`) reprend ce même nom » ; critère 7 : le statut reste dans l'infobulle). Avant : le nom du client seul.
- **Nom lu** inchangé (`appointmentLabelWithDay`), quel que soit le nombre de lignes.
- Valeurs du dessin du bloc non changées (texte 0,8125 rem, interligne 1,25, marge intérieure 2 px en haut et en bas, 1 px entre les lignes, 4 px entre blocs) : un peu plus serrées que celles de la maquette, donc les seuils du designer gardent leur marge. Mesuré par le test : aucune ligne ni icône sous le bas du bloc, rien ne déborde, dans les trois thèmes, fr et ar, Chromium et WebKit.

### Fichiers
- `packages/domain/src/agenda/agenda-week.ts` (`getWeekBlockLineCount`, type `WeekBlockLineCount`) et `agenda-week.test.ts` (+3 tests).
- `apps/web/src/app/(app)/pro/(espace)/(menu)/agenda-week.tsx` (`WeekBlock` : lignes, `title`, `data-line-count` et `data-block-line` pour les tests).
- `e2e/tests/agenda-semaine.spec.ts` : T16b-13 activé et complété (critère 7 bis : 40, 45, 50, 60 min à 4 em ; 20, 25, 30 min à 8 em ; contenu de chaque ligne ; aucune ligne rognée ; nom lu et infobulle identiques ; fr et ar ; un test par thème) ; test de la grille mis à jour (30 min avec une heure de 8 em → 3 lignes et « Réservé » ; 15 min → 1 ligne ; infobulle = nom lu) ; T16b-12 repère les blocs par leur texte (l'infobulle n'est plus le nom seul).
- `e2e/tests/captures-016b.spec.ts` : captures « blocs courts » (Argile fr, Encre ar ; heure de 4 em et de 8 em).
- `docs/tests.md` (T16b-03, T16b-13, contre-épreuves).

### Comment tester
- `pnpm --filter @rdv/domain test agenda-week.test.ts` ; depuis `e2e/` (site construit) : `E2E_PORT=3200 pnpm exec playwright test agenda-semaine --project=chromium-desktop-views --project=webkit-desktop-views`.
- Captures : depuis `e2e/`, `CAPTURES_DIR=../docs/captures/016-b pnpm exec playwright test captures-016b --project=chromium-phone-views --project=chromium-desktop-views`.

### Contre-épreuves
- Ancienne règle (3 lignes dès 31 min, heure de 4 em) → T16b-13 échoue (« Durée 40 min » : 3 lignes au lieu de 1) ; la même, sans vérifier le nombre de lignes → T16b-13 échoue sur la ligne rognée. Annulées, site reconstruit.

### Suite au 16/12/2026
- `pnpm check` vert : domaine 386, base 136, web 268 (+ 1 sauté : reproducteur BUG-004), i18n 53, intégrations 8, autres 55 ; build vert.
- `E2E_PORT=3200 pnpm test:e2e` : **1285 réussis, 0 échec**, 635 sautés (captures sur demande, tests réservés au téléphone ou à l'ordinateur) ; T16b-13 réussi dans Chromium et WebKit, trois thèmes.
- Captures refaites (16, non versionnées) dans `docs/captures/016-b/`, dont 4 nouvelles « blocs-courts-4em / 8em » (Argile fr, Encre ar).

### Points d'attention pour la revue
- Infobulle = nom lu entier (changement voulu par la maquette, partie 7).
- Contenu des blocs aligné en haut (une seule ligne n'est plus centrée en hauteur) : la maquette ne le précise pas ; même place de l'heure dans tous les blocs.
- BUG-004 non touché.

## Revue + QA, 2ᵉ passe (16/12/2026)

**Verdict : vert.** B1 est corrigé selon la règle de la maquette (partie 2.4, règle du 2026-12-16 ; critères 7 et 7 bis), sans autre défaut bloquant ni important. Passe limitée à la correction de B1 et à ce qu'elle touche.

Revue sur `feature/016-b-agenda-semaine` (f40c57d), worktree séparé, branche `qa/016-b` (avance simple).

### Suite complète
- `pnpm check` : vert. Domaine 386, base 136, web 268 (+ 1 sauté : reproducteur BUG-004), i18n 53, intégrations 8, autres 55 ; build vert. Un premier lancement a échoué sur `booking-services.int.test.ts` (« deux clients en même temps », ticket 015) : c'est BUG-004 (interblocage, machine chargée) ; rejoué seul 5 fois sur 5 vert, `pnpm check` relancé vert ; noté dans BUG-004. Rien dans ce ticket n'y touche.
- `E2E_PORT=3210 pnpm test:e2e` : **1285 réussis, 0 échec**, 643 sautés (captures sur demande, tests réservés au téléphone ou à l'ordinateur). T16b-13 réussi dans Chromium et WebKit, trois thèmes.
- Après l'ajout de T16b-14 : T16b-13, T16b-14, grille et T16b-12 rejoués (Chromium : 13 réussis ; T16b-14 aussi dans WebKit) ; format, lint et types verts.

### Critères vérifiés
- **Critère 7 bis** : ✅ T16b-13 vérifie exactement le critère : grille à 1280 px, `fr` et `ar`, trois thèmes ; heure de 4 em (40 → 1 ligne, 45 et 50 → 2, 60 → 3) et de 8 em (20 → 1, 25 → 2, 30 → 3) ; contenu de chaque ligne ; aucune ligne ni icône sous le bas du bloc, rien ne déborde ; nom lu et infobulle égaux à la phrase entière, statut compris, quel que soit le nombre de lignes. Le nombre de lignes n'est pas seulement lu dans `data-line-count` : le test compte les rangées réellement affichées.
- **Critère 7** : ✅ mot du statut seulement en 3 lignes ; icône du statut en tête de la ligne 1 en 1 et 2 lignes (formes propres à chaque statut, inchangées) ; statut dans l'infobulle et le nom lu.
- **CA4** : ✅ (B1 levé). « Nouveau » dans les blocs les plus serrés de chaque forme (40, 45, 60 min à 4 em) : tient sans rogner (test ajouté T16b-14).
- `getWeekBlockLineCount` suit le tableau de la maquette à la minute près (bornes 44/45, 59/60, 24/25, 29/30 testées) ; la durée utilisée est celle du rendez-vous, pas la hauteur mesurée, comme demandé. `WeekBlock` suit le tableau des lignes : 1 ligne = icône du statut · heure · (« Nouveau ») · nom ; 2 lignes = icône du statut · heure (· « Nouveau ») / icône du mode · nom ; 3 lignes = heure ou début – fin / icône du mode · nom / icône et mot court du statut. Icônes et texte visible masqués au lecteur d'écran, nom lu inchangé.
- Captures du développeur revues (`blocs-courts-4em-A-argile-fr`, `blocs-courts-8em-C-encre-ar`) : conformes au tableau, rien de coupé, sens de lecture correct en arabe.

### Points signalés par le développeur
1. **Infobulle = nom lu entier, statut compris** : **conforme** (maquette 2.4 : « `title` = le nom complet du bloc, statut compris » ; partie 7 : « L'infobulle reprend ce même nom »). Elle porte aussi « Nouveau, » et « , passé » comme le nom lu, ce qui est cohérent.
2. **Contenu aligné en haut** (avant : bloc d'une ligne centré) : **acceptable**. La maquette ne fixe pas l'alignement vertical ; l'heure est ainsi à la même place dans tous les blocs, et le bloc reste placé à son heure de début. À regarder par le porteur sur les captures du 016-c.
3. **Tests modifiés, non affaiblis** : test de la grille — l'ancienne vérification « 30 min : sans le mot du statut » devient « 30 min à 8 em : 3 lignes, avec « Réservé » » (la nouvelle règle), complétée par « 15 min : 1 ligne, sans le mot » ; l'infobulle du nom long passe de « nom seul » à la phrase entière exacte (plus strict). T16b-12 — seul le repérage du bloc change (par son texte au lieu de `title`) ; les vérifications de couleur et de nom lu sont les mêmes.

### Revue de code
Bloquant : (aucun)

Important : (aucun)

Mineur :
- `e2e/tests/agenda-semaine.spec.ts` (T16b-13), bloc de 2 lignes : le test vérifie que la ligne 2 contient le nom, pas que la ligne 1 ne le contient pas. Sans conséquence aujourd'hui (le compte des rangées et le contenu de la ligne 1 sont vérifiés).
- Valeurs de dessin du bloc (interligne 1,25, marge de 2 px) un peu plus serrées que celles qui ont servi au calcul des seuils de la maquette (1,3, 0,2 em) : sans risque, la marge va dans le bon sens et le test mesure l'absence de ligne rognée.

Architecture : règle pure dans `@rdv/domain` (exportée par l'index, sans réseau ni base) ; constante `WEEK_ONE_LINE_MAX_MIN` retirée sans reste ; textes par clés ; pas de secret ni de donnée personnelle. Le reproducteur BUG-004 (`it.skip`) est bien désactivé et porte la mention du bug.

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA
- `agenda-semaine.spec.ts`, « revue + QA » : « Nouveau » dans des blocs de 1, 2 et 3 lignes (T16b-14, Chromium et WebKit).

### Contre-épreuves
- Seuil de 2 lignes à 40 min au lieu de 45 → le test unitaire « heure de 4 em » échoue.
- Icône du statut retirée de la ligne 1 des blocs de 2 lignes → T16b-13 échoue (« Durée 45 min »).
- Étiquette « Nouveau » plus haute (`py-1.5`) → T16b-14 échoue (« Neuf 45 », ligne rognée).
Toutes annulées, site reconstruit, `git diff` sans changement de code.

### Non vérifié
- **Non vérifié sur appareil** (ordinateur et téléphone du porteur) ; lecteur d'écran réel non essayé ; arabe non relu par un locuteur natif ; « Nouveau » en arabe dans les blocs serrés non testé (seulement en français ; l'étiquette arabe est de même hauteur) ; police agrandie : sans objet pour cette correction (la grille passe en liste).

## Correction CI : cookie `agendaView` sur WebKit (développeur, 16/12/2026)

**Constat** (PR #29, job 153396527729) : « Voir ce jour ouvre l'affichage Jour sans changer le choix retenu » (`agenda-semaine.spec.ts:558`) échoue sur `webkit-desktop-views` : cookie `agendaView` absent juste après `/api/pro/agenda/affichage?view=week…`.

**Cause confirmée** : `agendaViewCookieOptions` mettait `Secure` d'après `NODE_ENV === "production"`. Les e2e tournent sur le site construit (mode production) servi en HTTP sur `localhost` ; WebKit sous Linux refuse un cookie `Secure` reçu en HTTP (Chromium l'accepte sur `localhost`, WebKit sous Windows aussi : le test passait en local). Vérifié avec l'image Docker Playwright 1.66.0 (Linux) : un cookie `Secure` posé en HTTP est gardé par Chromium, jeté par WebKit.

**Correction** : même règle que le témoin de réservation du 015 (`bookingReceiptCookieOptions(slug, isSecure)`) : `agendaViewCookieOptions(isSecure)`, avec `isSecure = resolveBaseURL(process.env).startsWith("https://")` dans la route `api/pro/agenda/affichage/route.ts` et l'action `rememberAgendaView`. Sur Render, l'adresse publique (`BETTER_AUTH_URL` ou `RENDER_EXTERNAL_URL`) est en HTTPS : le cookie reste `Secure`.

**Fichiers** : `apps/web/src/server/agenda/agenda-view-cookie.ts`, `apps/web/src/server/agenda/agenda-view-cookie.test.ts` (nouveau, 2 tests), `apps/web/src/app/api/pro/agenda/affichage/route.ts`, `apps/web/src/app/api/pro/agenda/affichage/route.test.ts` (« Secure en production seulement » remplacé par deux tests : `Secure` avec une adresse publique en HTTPS, `BETTER_AUTH_URL` ou `RENDER_EXTERNAL_URL` ; pas `Secure` en HTTP même en production), `apps/web/src/app/(app)/pro/(espace)/(menu)/actions.ts`.

**Tests** :
- `agenda-semaine.spec.ts` et `agenda-jour.spec.ts`, tous les projets (dont « …-views »), `--repeat-each=3`, `E2E_PORT=3200` : 505 réussis, 123 sautés, 8 échecs, tous sur le test axe de `agenda-jour.spec.ts:590` (premier serveur, interrupteur éteint, WebKit ; sans lien avec le cookie) : 7 dépassements du temps de 2 min sous la charge de la répétition, 1 collision d'un numéro de téléphone tiré au hasard (`P2002` sur `declaredPhoneE164`). Rejoué seul sur `webkit-phone` et `webkit-desktop` : 6 réussis sur 6. Le test du cookie : 6 réussis sur 6 (Chromium et WebKit ordinateur, × 3).
- `pnpm check` : vert. Domaine 386, base 136, web 271 (+ 1 sauté : reproducteur BUG-004), i18n 53, intégrations 8, autres 55 ; build vert. (Un premier passage avait échoué sur l'ancien test « Secure en production seulement » de `route.test.ts`, remplacé comme dit plus haut.)
- Non vérifié : le test sur WebKit Linux de bout en bout (seule la CI le fait) ; le comportement sur Render (HTTPS) n'est vérifié que par le test unitaire.

## Recette PO (JJ/MM/AAAA)

## PR
