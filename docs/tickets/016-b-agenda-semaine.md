# Ticket 016-b — Agenda : affichage Semaine (P5)

- **Statut** : à faire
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

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
