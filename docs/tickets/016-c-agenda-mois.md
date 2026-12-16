# Ticket 016-c — Agenda : affichage Mois, puis rendre visibles les trois affichages (P5)

- **Statut** : terminé — fusionné dans develop (2026-12-16, PR #32)
- **Taille** : M
- **Étape** : 4 — Le client réserve
- **Ticket parent** : 016 (agenda en trois affichages) ; **dernier sous-ticket, « rendre visible »**
- **Dépendances** : 016-a ; **016-b fusionné avant la fusion de ce ticket** (le développement du Mois peut se faire en parallèle du 016-b) ; maquette P5 version 2 validée (décision 42)
- **Besoins** : décisions 40 et 42 ; périmètre point 3 ; règle de conception 3 ; architecture 7.2 (P5)
- **Maquette** : `docs/design/maquettes/p5-agenda.md` et `.html` (version 2) : parties 2.1, 2.2, 2.5, 5 à 8 ; planches 1d, 1e, 2e, 2f, 5a à 5d, et toutes les planches pour la vérification finale
- **Recette PO** : requise, **sur appareil** (ordinateur et téléphone Android du porteur, appli Android si elle existe ; iPhone si disponible)
- **Branche** : `feature/016-c-agenda-mois`

## Besoin (porteur)
« lagenda peut s'afficher sur plusieur mode, jour semaine et mois » ; « à l'ouverture, le jour sur téléphone et la semaine sur ordinateur ; l'agenda garde le dernier affichage choisi » (décision 40) ; « chaque appareil retient le dernier affichage choisi ; on peut consulter les jours, semaines et mois passés » : « oui je valide » (décision 42).

## Objectif
L'affichage Mois existe ; puis l'interrupteur `AGENDA_VIEWS_VISIBLE` est allumé : le sélecteur Jour / Semaine / Mois apparaît, l'agenda s'ouvre en Jour sur téléphone et en Semaine sur ordinateur, puis sur le dernier affichage choisi sur chaque appareil.

## Critères d'acceptation
**Affichage Mois**
- [ ] CA1 — Titre `monthTitle` (« Décembre 2026 », majuscule en français) ; flèches `prev.month` / `next.month` ; « Aujourd'hui » ramène au mois en cours ; `?view=month&date=…` ouvre le mois qui contient cette date.
- [ ] CA2 — **Grille** de 7 colonnes (lundi à dimanche, S-012), 5 ou 6 lignes, dans un `<table>` titré par le `h2`, en-têtes `th scope="col"` (nom entier du jour lu, même si une lettre est affichée) ; cases hors du mois vides et inactives.
- [ ] CA3 — Chaque jour du mois est un **lien** vers l'affichage Jour à cette date (`?view=day&date=…`), sans changer l'affichage enregistré (S-034) ; il montre le numéro du jour et le **nombre de rendez-vous non annulés**, passés compris (S-035) : « 3 rendez-vous » sur ordinateur, « 3 » sur téléphone avec la phrase `monthCountHint` sous la grille ; rien si 0. Nom lu : `monthDayLabel` ; aujourd'hui : `aria-current="date"` et « Aujourd'hui, … », numéro entouré aux valeurs « jour en cours » ; jours passés : numéro pâle.
- [ ] CA4 — **Taille** : à 360 px, grille d'un bord à l'autre, chaque case ≥ 48 × 48 px. Grille si la zone fait au moins **21 em** (7 cases de 3 em : 336 px à la police normale) ; sinon **mois en liste** : une ligne par jour qui a des rendez-vous (« Mardi 15 · 3 rendez-vous »), lien vers ce jour. Donc liste à 320 px et sur téléphone à 200 % ; **grille à 200 % sur ordinateur** (forme courte « 3 » et `monthCountHint`), sans texte coupé ni défilement horizontal. *(Critère corrigé par le PO le 2026-12-16, voir « Décisions ».)*
- [ ] CA5 — **Mois vide** : grille sans nombres, `emptyMonth` dessous, puis `nextAppointment` et `showDay` s'il y a lieu (S-037). Agenda vide et « sans créneaux » : cartes du 016-a.
- [ ] CA6 — **Mise à jour** : le nombre du jour change sans recharger ; pas d'étiquette « Nouveau » dans la case ; encadré du 016-a pour un nouveau rendez-vous hors du mois.
- [ ] CA7 — Clavier : Tab passe d'une case à l'autre (31 arrêts au plus), Entrée ouvre le jour ; pas de flèches du clavier dans la grille (niveau « courant »).

**Rendre visible**
- [ ] CA8 — Interrupteur allumé (en recette et pour la suite) : **sélecteur** « Jour », « Semaine », « Mois » visible sans défiler à 360 × 640 et 1280 × 720, `fr` et `ar` (`<nav aria-label>` = `view.label`, trois vrais liens qui marchent sans JavaScript, affichage en cours `aria-current="true"`, fond doux et gras, **jamais un bouton plein**) ; ordre de lecture du 016-a, CA14, avec le sélecteur entre le lien et « Aujourd'hui ».
- [ ] CA9 — **Ouverture** (S-034) : sans choix enregistré, Jour à 360 px, Semaine à 1280 px, y compris dans l'appli Android et sur iPhone (selon la réponse de l'architecte, 016-a question 1), sans clignotement ; après un choix au sélecteur, une nouvelle ouverture sur **le même appareil** montre cet affichage, un autre appareil garde le sien ; ouvrir un jour depuis le mois ou par « Voir ce jour » ne change pas le choix ; l'ouverture montre toujours la période d'aujourd'hui.
- [ ] CA10 — **Bouton du lien** visible sans défiler dans les trois affichages, avec les règles du 016-a (CA9) ; aucune mention « heure du Maroc » ni « GMT » dans les trois affichages.
- [ ] CA11 — **Les deux positions de l'interrupteur** testées : éteint, comportement du 016-a (test gardé) ; allumé, ce ticket.
- [ ] CA12 — **Textes** : clés et textes exacts ci-dessous, fr et ar.
- [ ] CA13 — **Tests automatiques** : comptage du mois (annulés exclus, passés comptés) calculé à la main sur un jeu de données ; mois de 5 et de 6 lignes ; février ; grille à 360 px (cases ≥ 48 px), liste à 320 px et sur téléphone à 200 %, grille sans texte coupé ni défilement horizontal sur ordinateur (1280 px) à 200 % ; lien case → Jour sans changer le cookie ; mémoire par appareil (deux contextes de navigateur différents) ; ouverture Jour / Semaine selon la taille ; sélecteur sans JavaScript ; Playwright `fr` et `ar` ; axe sans violation critique ou sérieuse, trois thèmes, `fr` et `ar`, **dans les trois affichages**, avec rendez-vous et dans les deux états vides ; suite complète verte.
- [ ] CA14 — **Captures** (`docs/captures/016-c/`, non versionnées), présentées au porteur avec celles du 016-b : Mois 1d (Argile fr ordinateur), 1e (Encre ar ordinateur), 2e (Argile fr téléphone), 2f (Nuit et safran ar téléphone), 5c (Encre ar 320 px), 5d ; sélecteur visible dans les trois affichages sur téléphone et ordinateur ; 200 % fr et ar.
- [ ] CA15 — **Essai sur appareil** avant la PR (règle du projet) : ordinateur et téléphone Android du porteur ; mode sombre forcé ; police système au maximum ; mise à jour en arrière-plan sur Android. Ce qui n'a pas pu être fait est écrit « non vérifié sur appareil » ici.

## Conditions de vérification
- [x] Thème clair et thème sombre : `color-scheme: light` ; **mode sombre forcé vu sur appareil**
- [x] Dans les trois thèmes (A, B, C) : captures, axe dans chaque thème, police à 200 % dans le thème à la police la plus large (ADR 007)
- [x] Police agrandie : mois en liste ; sélecteur sur deux lignes si besoin ; aucun texte coupé
- [x] Petit écran (360, 320 px) et grand écran (1280 px)
- [x] Hors ligne / réseau lent : changer de mois hors ligne → `periodLoadFailed` et « Réessayer » ; sélecteur utilisable sans JavaScript
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes : un jour à 30 rendez-vous (« 30 » tient dans la case de 48 px) ; mois sans aucun rendez-vous ; 31 jours
- [x] Conditions d'usage réelles du `CLAUDE.md` : coup d'œil sur les jours chargés, dehors, sur téléphone
- [x] Français et arabe (droite à gauche ; lettres des jours « ن ث ر خ ج س ح » à faire relire)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran (accessibilité de niveau courant)

## Textes exacts
Mêmes règles que le 016-a ; **arabe à faire relire par un locuteur natif** (nom du mois « دجنبر », lettres des jours, pluriels). Clés du sélecteur (`view.*`) : créées au 016-a.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proAgenda.monthTitle` | {mois} {année} *(« Décembre 2026 »)* | {mois} {année} *(« دجنبر 2026 »)* | ☑ 2026-12-15 |
| `proAgenda.prev.month` | Mois précédent | الشهر السابق | ☑ 2026-12-15 |
| `proAgenda.next.month` | Mois suivant | الشهر التالي | ☑ 2026-12-15 |
| `proAgenda.emptyMonth` | Aucun rendez-vous ce mois-là. | لا توجد مواعيد في هذا الشهر. | ☑ 2026-12-15 (retouche PO : « ce mois-là », comme « ce jour-là ») |
| `proAgenda.monthDayLabel` | {jour}, {n, plural, =0 {aucun rendez-vous} one {# rendez-vous} other {# rendez-vous}} | {jour}، {n, plural, =0 {لا مواعيد} one {موعد واحد} two {موعدان} few {# مواعيد} many {# موعدًا} other {# موعد}} | ☑ 2026-12-15 |
| `proAgenda.monthTodayLabel` *(case d'aujourd'hui, nom lu)* | Aujourd'hui, {jour}, {n, plural, =0 {aucun rendez-vous} one {# rendez-vous} other {# rendez-vous}} | اليوم، {jour}، {n, plural, =0 {لا مواعيد} one {موعد واحد} two {موعدان} few {# مواعيد} many {# موعدًا} other {# موعد}} | ☑ 2026-12-15 (ajout PO) |
| `proAgenda.monthListItem` *(mois en liste)* | {jour} · {n, plural, one {# rendez-vous} other {# rendez-vous}} | {jour} · {n, plural, one {موعد واحد} two {موعدان} few {# مواعيد} many {# موعدًا} other {# موعد}} | ☑ 2026-12-15 (ajout PO) |
| `proAgenda.monthCountHint` | Sous chaque date : le nombre de rendez-vous. Touchez un jour pour le voir. | تحت كل تاريخ: عدد المواعيد. اضغطوا على يوم لعرضه. | ☑ 2026-12-15 (retouche PO : phrase plus courte ; « اضغطوا » plus courant au Maroc que « المسوا » pour un écran tactile) |

## Hors périmètre
- Glissement du doigt d'un mois à l'autre ; flèches du clavier dans la grille.
- Point de couleur ou barre de remplissage dans la case : non (le nombre dit déjà combien, maquette partie 3).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, PO : ticket créé par le découpage du 016 (voir la fiche parent). Il porte le « rendre visible » du chantier : la recette PO s'y fait sur appareil, pour les trois affichages.
- 2026-12-15, architecte (réponses aux questions du 016-a ; ADR 008) : ce qui concerne ce ticket.
  - **Nombres du mois** (CA3) : `listActiveAppointmentStarts(range)` (heures de début des rendez-vous non annulés, `status ≠ CANCELLED`, passés compris) du 1er au 1er du mois suivant, minuit dans `Professional.timeZone` ; regroupement par jour **dans Node** avec `getCalendarDay` de `@rdv/domain`, jamais `AT TIME ZONE` en SQL (base de fuseaux de PostgreSQL non garantie à jour pour le Maroc). La réponse `view=month` ne contient que ces nombres par jour (`AAAA-MM-JJ` → nombre), plus « prochain rendez-vous » et les nouveaux hors période. Test d'intégration « A ne voit rien de B ».
  - **Cases du mois** (CA3) : liens `buildAgendaHref({ view: "day", date })`, qui **n'écrivent pas** le cookie `agendaView` (S-034).
  - **Ouverture** (CA9) : l'affichage est choisi par le serveur avant le rendu : `view` de l'adresse, sinon cookie `agendaView`, sinon **classe d'appareil** (Jour si `Sec-CH-UA-Mobile: ?1` ou agent utilisateur mobile, y compris iPhone et l'appli Android ; Semaine sinon). « Jour à 360 px, Semaine à 1280 px » se vérifie donc avec les projets Playwright téléphone (Pixel 7, iPhone 15) et ordinateur ; une fenêtre étroite d'ordinateur s'ouvre sur Semaine (en liste), ce que le PO accepte. Aucune bascule dans le navigateur après le chargement.
  - **Rendre visible** (CA8, CA11) : changer la valeur par défaut de `AGENDA_VIEWS_VISIBLE` à vrai dans `apps/web/src/server/feature-flags.ts` (rien à saisir sur Render) ; le deuxième serveur Playwright ajouté au 016-b passe à `AGENDA_VIEWS_VISIBLE=false` et y reçoit le test « éteint » du 016-a.
  - **Mémoire par appareil** (CA13) : deux contextes de navigateur Playwright = deux appareils (cookies séparés). Le cookie est posé par le sélecteur seulement ; le test vérifie qu'il ne l'est pas par une case du mois ni par « Voir ce jour ».
- 2026-12-16, PO (réponse à la question du développeur : Mois à 200 % sur ordinateur, grille ou liste) : **choix (b), la grille reste à 200 % sur ordinateur ; seuil inchangé (21 em).** À faire **dans ce ticket** : aucun changement de code, seulement CA4 et CA13 corrigés ci-dessus, et les tests et captures à 200 % sur ordinateur qui attendent la grille.
  - **Pourquoi pas (a), liste sous 48 em** : 360 px = 22,5 em ; la règle de la Semaine mettrait donc le Mois **en liste sur tous les téléphones**, contre CA4 et les planches 2e et 2f validées par le porteur (décision 42). La rattraper par un deuxième test (« police normale ») n'est pas possible en CSS seul et demanderait du JavaScript après le chargement, donc un clignotement (interdit par CA9 / ADR 008).
  - **Pourquoi la grille convient à 200 % sur ordinateur** : la liste du Mois a été prévue pour le cas où sept cases de 48 px ne tiennent pas. Sur un ordinateur à 200 %, la zone fait environ 40 em : chaque case fait plus de 5 em (environ 175 px), le numéro et le nombre y tiennent largement, il n'y a ni texte coupé ni défilement horizontal. C'est ce que demande le niveau d'accessibilité « courant » (utilisable avec une police très agrandie). Et la grille garde ce que la liste perd : les jours libres, la place de chaque jour dans la semaine, le coup d'œil sur le mois. La Semaine passe en liste à 200 % pour une autre raison : ses blocs portent des noms et des heures qui ne tiendraient plus ; le Mois ne porte qu'un nombre.
  - **Ce qui reste exigé à 200 % sur ordinateur** : forme courte (« 3 ») avec `monthCountHint` sous la grille, nom lu complet (`monthDayLabel`), « 30 » tient dans la case, fr et ar, thème à la police la plus large ; fenêtre étroite à 200 % (moins de 21 em, soit moins de 672 px) : liste.
  - **Documents à aligner** (designer, à la demande du chef de projet ; ne bloque pas le ticket) : maquette P5, tableau des valeurs « Grille du mois » (« Largeur ≥ 21 em, soit 336 px à la police normale ; sinon liste »), ligne « Police à 200 % » de la partie 9 et partie 9 « Police à 200 % » (« Mois en liste sur téléphone ; grille sur ordinateur »), critère 6 (« à 320 px ou à 200 % sur téléphone, le mois est en liste »).
  - Recette PO : vérifiée sur l'ordinateur du porteur avec la police du navigateur à 200 % (lecture d'un mois chargé, Tab de case en case).

## Réalisation (développeur, 16/12/2026)

L'affichage Mois existe, et l'interrupteur `AGENDA_VIEWS_VISIBLE` est **allumé par défaut** (`AGENDA_VIEWS_VISIBLE_DEFAULT = true`, ADR 008, point 6) : le sélecteur Jour / Semaine / Mois est visible, l'agenda s'ouvre en Jour sur téléphone et en Semaine sur ordinateur, puis sur le dernier affichage choisi sur chaque appareil. Rien à saisir sur Render ; `AGENDA_VIEWS_VISIBLE=false` reste le filet (sélecteur caché après un redémarrage).

### Fichiers modifiés
- Domaine : `packages/domain/src/agenda/agenda-month.ts` (nouveau : `getMonthWeeks`, `countAppointmentsByDay`, `formatMonthTitle`, `formatMonthWeekdays`, `formatMonthListDay`) et `agenda-month.test.ts` (10 tests) ; export dans `index.ts`.
- Base : `packages/db/src/professional-scope.ts`, `listActiveAppointmentStarts(range)` (heures de début des non-annulés, rien d'autre) ; test « A ne voit rien de B » dans `agenda-scope.int.test.ts` (2 tests).
- Serveur : `apps/web/src/agenda/agenda-payload.ts` (`month` : en-têtes, semaines, nombre par jour, nouveaux du mois) ; `apps/web/src/server/agenda/load-agenda.ts` (en Mois, seule la requête des heures de début est lue, regroupées par jour dans Node avec `getCalendarDay`, jamais `AT TIME ZONE`) et ses tests (4 de plus).
- Interrupteur : `apps/web/src/server/feature-flags.ts` (défaut vrai) et son test ; `apps/web/src/app/api/pro/agenda/affichage/route.test.ts` (éteint par la variable ; allumé sans variable).
- Écran : `apps/web/src/app/(app)/pro/(espace)/(menu)/agenda-month.tsx` (nouveau : grille `<table>` titrée par le `h2`, cases liens vers le Jour, liste des jours chargés) ; `agenda-screen.tsx` (titre `monthTitle`, flèches `prev.month` / `next.month`, carte `emptyMonth`, annonce des nouveaux du mois, `id` du `h2`) ; commentaires de `page.tsx` et `agenda-view-selector.tsx`.
- Textes : `packages/i18n/src/messages/{fr,ar}/proAgenda.json` (8 clés du ticket, textes exacts ; `{mois} {année}` écrit `{month} {year}`, `{jour}` écrit `{day}`).
- Tests de bout en bout : `e2e/playwright.config.ts` (le deuxième serveur passe à `AGENDA_VIEWS_VISIBLE=false`, étiquette `@views-off`, projets « …-views-off ») ; `e2e/tests/agenda-jour.spec.ts` (tout le fichier du 016-a marqué `@views-off` : comportement « éteint » gardé, CA11) ; `agenda-semaine.spec.ts` et `captures-016b.spec.ts` (étiquette retirée : premier serveur) ; `captures-016a.spec.ts` (`@views-off`) ; `agenda-mois.spec.ts` (nouveau, 19 tests par projet, certains réservés au téléphone ou à l'ordinateur) ; `captures-016c.spec.ts` (nouveau, sur demande). `votre-lien.spec.ts` : ordre du clavier jusqu'au bouton du lien (les trois liens du sélecteur s'ajoutent, 4 → 7 tabulations).
- `docs/tests.md` partie 7.13 (et 7.11 mise à jour).

### Comment tester
- `pnpm check`, puis depuis `e2e/` : `E2E_PORT=3260 pnpm exec playwright test agenda-mois agenda-semaine` (premier serveur, allumé) et `E2E_PORT=3260 pnpm exec playwright test agenda-jour --project=chromium-phone-views-off --project=chromium-desktop-views-off --project=webkit-phone-views-off --project=webkit-desktop-views-off` (éteint). Le site construit (`pnpm check` le construit).
- À la main : `pnpm dev`, `/pro` (téléphone → Jour, ordinateur → Semaine), sélecteur « Mois », `/pro?view=month&date=2027-02-10`.
- Captures (non versionnées, 52 dans `docs/captures/016-c/`) : depuis `e2e/`, `CAPTURES_DIR=../docs/captures/016-c pnpm exec playwright test captures-016c --project=chromium-phone --project=chromium-desktop`. Jour, Semaine et Mois × trois thèmes × fr/ar × téléphone/ordinateur (`mois-A-argile-fr-ordinateur` = 1d, `mois-C-encre-ar-ordinateur` = 1e, `mois-A-argile-fr-telephone` = 2e, `mois-B-nuit-et-safran-ar-telephone` = 2f) ; `etat-5c-…` (320 px, mois en liste, Encre ar) ; `etat-5d-…` (320 px, semaine, Argile fr) ; mois vide ; police à 200 % (Nuit et safran, fr et ar, trois affichages).

### Points d'attention pour la revue
- **Règle grille / liste du mois** : grille quand le cadre fait au moins 21 em (= 336 px à la taille normale, sept cases de 48 px), sinon liste ; même seuil que le menu du bas. Téléphone à 320 px ou police agrandie : liste. **Ordinateur à 200 %** : la fenêtre fait encore 40 em, la grille reste (forme téléphone : « 3 » et phrase d'aide), cases d'environ 175 px. Une requête CSS ne peut pas distinguer « police agrandie » de « fenêtre étroite » ; à confirmer par le PO (sinon : liste dès que la zone fait moins de 48 em, comme la Semaine).
- « 3 rendez-vous » (ordinateur) vient de la clé existante `dayCount` (la légende de la planche 1e le prévoit) ; « 3 » sur téléphone.
- Liste du mois : la ligne d'aujourd'hui reprend `todayDay` (« Aujourd'hui · Mercredi 16 · 4 rendez-vous ») et porte `aria-current="date"`.
- Noms des jours en arabe : ceux de `Intl` (« الاثنين », sans hamza, comme l'affichage Jour), la maquette écrit « الإثنين » ; lettres « ن ث ر خ ج س ح » fixées dans le code. À faire relire.
- En Mois, la réponse ne contient aucun nom de client (seulement des nombres) ; un nouveau rendez-vous du mois est annoncé au lecteur d'écran (`role="status"`), sans étiquette dans la case.
- Tests du 016-a : tout `agenda-jour.spec.ts` tourne désormais **interrupteur éteint** (deuxième serveur), pour garder le comportement du 016-a. Le Jour allumé est couvert par `agenda-mois.spec.ts` (`?view=day` dans les liens, ouverture sur téléphone, axe) et `agenda-semaine.spec.ts`.
- `.env.example` : non modifié (consigne) ; si on veut y documenter la variable, ligne commentée `AGENDA_VIEWS_VISIBLE=` (vide = allumé ; `false` = caché).
- `docs/architecture.md` (P5) dit encore « sélecteur caché … jusqu'au 016-c » : vrai à l'époque, non modifié (document de l'architecte).
- Mode sombre : `color-scheme: light` inchangé.
- Suite au 16/12/2026 : `pnpm check` vert (domaine 396, base 148, web 291, i18n 55, intégrations 8 ; build vert) ; e2e liés au ticket (décision 43), `E2E_PORT=3260`, quatre projets : `agenda-mois` + `agenda-semaine` 99 réussis, 65 sautés (tests réservés au téléphone ou à l'ordinateur, captures) ; `agenda-jour` interrupteur éteint 121 réussis, 3 sautés ; `votre-lien`, `logo-espace-pro`, `pro-connexion`, `theme-du-professionnel`, `vos-creneaux`, `votre-profil` 475 réussis, 31 sautés, 2 échecs (ordre du clavier de `votre-lien`, sélecteur en plus), corrigés puis 2 sur 2 réussis. Suite e2e complète non lancée sur le poste (la CI la passe).
- **Non vérifié sur appareil** (CA15) : ordinateur et téléphone Android du porteur, mode sombre forcé, police système au maximum, mise à jour en arrière-plan sur Android ; iPhone ; lecteur d'écran réel ; arabe non relu par un locuteur natif.

## Revue + QA (16/12/2026)

**Verdict : vert.** Mois juste (comptage par jour à l'heure du professionnel, dans Node), interrupteur allumé par défaut, comportement « éteint » du 016-a gardé sur le deuxième serveur ; aucun bloquant ni important. Un test ajouté pour la décision du PO (grille à 200 % sur ordinateur).

### Suite complète (décision 43 : `pnpm check` + e2e liés ; la CI passe la suite e2e complète)
- `pnpm install --frozen-lockfile` puis `pnpm check` : vert (format, lint, types, build) ; domaine 396, base 148 (intégration avec PostgreSQL), web 291, i18n 55, intégrations 8 ; 0 échec.
- e2e (`E2E_PORT=3270`, deuxième serveur 3271), quatre projets « allumé » : `agenda-mois` + `agenda-semaine` 103 réussis, 69 sautés (tests réservés au téléphone ou à l'ordinateur, Tab sous WebKit, captures) ; `votre-lien`, `logo-espace-pro`, `pro-connexion`, `theme-du-professionnel`, `vos-creneaux`, `votre-profil` 477 réussis, 31 sautés, 0 échec.
- e2e quatre projets « …-views-off » (`agenda-jour`, `captures-016a`, `agenda-mois`) : 121 réussis, 39 sautés (captures sur demande, clavier sur ordinateur Chromium seulement), 0 échec.
- Nouveau test (grille à 200 % sur ordinateur) : 4 sur 4 (Chromium et WebKit ordinateur, fr et ar) après reconstruction.
- Aucun test instable rencontré.

### Critères d'acceptation
- CA1 : ✅ titre, flèches, « Aujourd'hui », `?date=` (e2e « flèches et Aujourd'hui », unitaires `formatMonthTitle`, « Décembre » / « دجنبر »).
- CA2 : ✅ `<table>` titré par le `h2` (`aria-labelledby`), 7 `th scope="col"`, nom entier lu sur téléphone (`sr-only`), cases hors du mois sans lien (e2e grille ; unitaires `getMonthWeeks` 4, 5, 6 lignes, bissextile).
- CA3 : ✅ liens `?view=day&date=…`, cookie non posé (e2e « case du mois → Jour ») ; « 3 rendez-vous » / « 3 » + `monthCountHint` ; rien si 0 ; `aria-current="date"`, `monthTodayLabel` ; passés pâles. Comptage vérifié à la main (jeu `NEXT_MONTH_DATA` : annulés exclus, un jour avec seul un annulé sans nombre).
- CA4 : ✅ 360 px (cases ≥ 48 × 48, d'un bord à l'autre), 320 px et téléphone à 200 % en liste ; **ordinateur à 200 % : grille**, conforme à la décision du PO du 2026-12-16 (test ajouté par la QA, voir plus bas).
- CA5 : ✅ mois vide (e2e) ; agenda vide / sans créneaux : axe et cartes du 016-a.
- CA6 : ✅ nombre mis à jour sans recharger, sans « Nouveau », encadré hors du mois (e2e + unitaire `load-agenda`).
- CA7 : ✅ ordre complet du clavier puis une case par jour, Entrée ouvre (e2e Chromium ordinateur ; Safari sauté pour le réglage Tab, connu).
- CA8 : ✅ sélecteur visible sans défiler à 360 × 640 et 1280 × 720, fr et ar, vrais liens, jamais un bouton plein, ordre lien → sélecteur → « Aujourd'hui » (e2e).
- CA9 : ✅ ouverture Jour (Pixel 7, iPhone 15) / Semaine (ordinateur), mémoire par appareil avec deux contextes (e2e). ⚠️ Appli Android : non vérifié sur appareil.
- CA10 : ✅ bouton du lien visible ; aucune mention « GMT » / « heure du Maroc » (e2e, lecture du code : aucune).
- CA11 : ✅ allumé sans variable (unitaires `feature-flags`, route) ; éteint : tout `agenda-jour.spec.ts` sur le deuxième serveur, 121 réussis.
- CA12 : ✅ les 8 clés, fr et ar, identiques au tableau (lecture des JSON).
- CA13 : ✅ sauf « suite complète » : e2e complète laissée à la CI (décision 43).
- CA14 : ✅ 52 captures présentes (`docs/captures/016-c/`, non versionnées) ; regardées : 1d, 2f, 5c, 200 % ordinateur (voir mineur 2).
- CA15 : ⚠️ **non vérifié sur appareil** (voir plus bas).

### Conditions de vérification
- Thème clair/sombre : `color-scheme: light` inchangé ; mode sombre forcé non vu sur appareil. Trois thèmes : axe dans les trois affichages (e2e). Police agrandie : ✅ (téléphone liste, ordinateur grille). Petit écran 320/360 et 1280 : ✅. Hors ligne : ✅ `periodLoadFailed` + « Réessayer ». États vide / erreur : ✅. Valeurs extrêmes : « 30 » tient (ordinateur, et à 200 %), 31 jours, février. Clavier : ✅ ; lecteur d'écran réel : non.

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
1. `apps/web/src/server/agenda/load-agenda.ts` (`month.newInPeriod`) — la réponse du mois porte le **nom** des nouveaux rendez-vous du mois (pour l'annonce au lecteur d'écran), alors que l'ADR 008 (point 4) dit « que ces nombres par jour, plus prochain rendez-vous et les nouveaux hors période », et que la fiche dit « aucun nom de client ». Aucun risque réel (même information que l'encadré du 016-a, à son propre professionnel, 20 au plus, créés depuis l'ouverture) ; à faire acter par l'architecte (ou annoncer sans nom). `docs/tests.md` T16c-01 précisé en ce sens.
2. Capture `police-200-mois-B-nuit-et-safran-fr-ordinateur.png` (et sans doute les autres captures pleine page à 200 % sur ordinateur) : la barre du bas, fixe, est photographiée au milieu de la page et cache le titre du mois et les en-têtes. Défaut de la capture pleine page, pas de l'écran (le test ajouté vérifie la grille visible, sans débordement). À refaire en capture de la fenêtre avant de les montrer au porteur, pour ne pas l'induire en erreur.
3. « الاثنين » (code, forme de `Intl`, déjà celle de l'affichage Jour) vs « الإثنين » (maquette) : la forme sans hamza est l'orthographe correcte (hamza de liaison) et reste cohérente dans l'appli ; c'est la maquette qu'il faudrait aligner. Lettres « ن ث ر خ ج س ح » toujours à faire relire.
4. `docs/architecture.md` (P5) dit encore « sélecteur caché jusqu'au 016-c » : à mettre à jour par l'architecte.

Points ouverts du développeur :
- (1) Ordinateur à 200 % : tranché par le PO le 2026-12-16 (grille) ; constaté conforme, test ajouté.
- (3) `votre-lien.spec.ts`, 4 → 7 tabulations : **pas un affaiblissement**. Le test vérifie toujours le focus exact sur « Se déconnecter » puis sur le bouton du lien ; les trois arrêts en plus sont les trois liens du sélecteur, et l'ordre complet est vérifié élément par élément dans `agenda-mois.spec.ts` (test « clavier »).
- (4) CI : `ci.yml` lance `pnpm test:e2e --shard=N/4` sans `--project`, donc les huit projets. `playwright test --list` : 2084 tests ; chaque projet « …-views-off » reçoit 40 tests (`agenda-jour`, `captures-016a`), et aucun test `@views-off` ne reste sur les projets « allumé » (0 listé). Plus aucune étiquette `@views-visible`. Les seuls sauts sont explicites (`test.skip` téléphone/ordinateur, Tab sous WebKit, captures sur demande).

Sécurité et vie privée : `listActiveAppointmentStarts` ne lit que `startsAt`, par `forProfessional` (test d'intégration « B ne voit rien de A ») ; regroupement par jour dans Node avec `getCalendarDay`, aucun `AT TIME ZONE` ; domaine pur (aucun import de base ni de réseau dans `agenda-month.ts`).

### Petites corrections faites par la QA (commit séparé)
- `load-agenda.test.ts` : point-virgule en trop à la fin d'un commentaire.

### Tests ajoutés par la QA
- `agenda-mois.spec.ts`, « fr/ar : à 1280 px et police à 200 %, toujours la grille, « 30 » tient, rien de coupé » (ordinateur, Nuit et safran) : grille visible, liste cachée, « 3 » et « 30 » en forme courte, nom lu complet, `monthCountHint`, cases ≥ 48 px, aucun texte affiché coupé, nombre dans sa case, aucun défilement de côté.

### Contre-épreuves
- Seuil de la grille passé de `@min-[21em]/frame` à `@min-[41em]/frame` dans `agenda-month.tsx` (la liste à 200 % sur ordinateur, choix (a) refusé par le PO), site reconstruit → le test ajouté échoue (« Expected: visible, Received: hidden », 2 sur 2) ; modification annulée, `git diff` du code vide, site reconstruit, test 4 sur 4.

### Non vérifié
- **Non vérifié sur appareil** : ordinateur et téléphone Android du porteur, mode sombre forcé, police système au maximum, mise à jour en arrière-plan sur Android ; appli Android ; iPhone réel ; lecteur d'écran réel.
- Arabe non relu par un locuteur natif (dont « دجنبر », lettres des jours, pluriels).
- Suite e2e complète : laissée à la CI (décision 43).

## Correction de la CI de la PR #32 (développeur, 16/12/2026)

La CI du commit f63e24f était rouge sur trois points.

1. **Types des tests e2e** (`agenda-mois.spec.ts`, ligne 539, TS2345) : le message d'un `expect` recevait `getAttribute(...)`, qui peut valoir `null`. Corrigé par `?? ""`. `pnpm check` contient bien ce contrôle (`pnpm -r typecheck` passe dans `e2e/`) et l'erreur se reproduit sur le poste : la ligne venait du dernier commit de la passe QA, après le dernier `pnpm check` lancé.
2. **Chiffres arabes selon le navigateur** : en `ar`, le nombre de rendez-vous d'un pluriel (`#` dans `{n, plural, …}`) est mis en forme par `Intl.NumberFormat("ar")` **du navigateur** (rendu côté client par next-intl). Chrome et Node écrivent « 3 », WebKit sous Linux (et Safari) « ٣ ». Le reste de l'appli impose les chiffres occidentaux (`ar-MA-u-nu-latn` dans `packages/domain`), mais `#` ne se règle pas dans next-intl. Correction : dans les messages arabes, `#` remplacé par l'argument du pluriel (`{n}`, `{count}`), recopié tel quel en chiffres occidentaux ; le choix de la forme du pluriel ne change pas, **le texte affiché est identique**. Messages touchés : `ar/proAgenda.json` (`dayCount`, `newAppointmentsAnnounce`, `newAppointmentsBanner`, `monthDayLabel`, `monthTodayLabel`, `monthListItem`) et, **hors du périmètre du ticket (signalé)**, `ar/booking.json` (`dayAnnounce`, annonce au lecteur d'écran de la réservation, même défaut sur iPhone). Le français garde `#` (chiffres occidentaux partout). Nouveau test dans `packages/i18n/src/messages/messages.test.ts` : aucun `#` dans les messages arabes (échouait avant la correction sur `booking` et `proAgenda`).
3. **webkit-phone, « ouverture selon l'appareil, puis mémoire par appareil »** : `page.goto("/pro")` interrompu par une navigation vers `/pro?view=month&date=…`. Ce n'est pas le cookie `Secure` du 016-b (options inchangées, `Secure` seulement en HTTPS ; le cookie était bien posé, l'attente sur lui passait). Cause : l'action serveur `rememberAgendaView` pose un cookie, donc Next.js renvoie aussi la page dans la réponse de l'action ; le cookie arrive avec les en-têtes, avant la fin de cette réponse. Le test rechargeait dès le cookie vu, coupait la réponse, et Next.js retombait sur un chargement complet de l'adresse courante. Correction du test : attendre la fin de la réponse de l'action avant de rouvrir l'agenda. Pas de défaut pour l'utilisateur (au pire, la même adresse rechargée).
   - Point d'attention pour l'architecte : chaque choix au sélecteur avec JavaScript fait donc aussi rendre la page côté serveur (rafraîchissement automatique de Next.js après un cookie posé par une action), en plus du chargement de la période. Sans gravité, mais c'est une requête de trop ; à garder en tête si l'ADR 008 (point 2) est rouvert.

Non reproduit sur ce poste (Windows) : les échecs 2 et 3 sont propres à WebKit sous Linux (CI) ; correction appuyée sur le journal de la CI. Les tests WebKit Windows passaient déjà avant la correction.

Tests (décision 43, 16/12/2026) : `pnpm check` vert (unitaires et intégration : racine 55, i18n 71, domain 396, integrations 8, db 148, web 291 ; types, lint, format, build) ; `E2E_PORT=3260 pnpm test:e2e` sur `agenda-mois`, `agenda-semaine`, `agenda-jour`, tous les projets : 224 réussis, 72 sautés (sauts explicites), 0 échec. Suite e2e complète laissée à la CI.

## Recette PO (JJ/MM/AAAA)

## PR
