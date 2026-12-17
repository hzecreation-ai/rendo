# Ticket 022-d — Boutons « Rejoindre la visio » : rappel, écran C4, écran P6

- **Statut** : terminé — fusionné dans develop (2026-12-17, PR #57)
- **Taille** : S
- **Étape** : 6 — La visio
- **Ticket parent** : 022
- **Dépendances** : 018, 021-c, 021-e, 022-c ; maquettes des écrans C4 et P6 (bouton visio) validées
- **Besoins** : périmètre point 5 ; règle de conception 2 ; architecture parties 7.1 (C4), 7.2 (P6), 8.1 (bouton lien du rappel) ; ADR 003, 004
- **Recette PO** : requise (moment où le bouton apparaît, textes)
- **Branche** : `feature/022-d-boutons-visio`

## Besoin (porteur)
« La visio s'ouvre en un geste depuis le rappel » (règle de conception 2).

## Objectif
Pour un rendez-vous en visio, le bouton « Rejoindre la visio » devient l'action principale sur C4 (client) et P6 (professionnel) pendant la fenêtre d'accès, et le rappel utilise le modèle `rappel_visio` ; tout reste derrière l'interrupteur `VIDEO_VISIBLE`.

## Critères d'acceptation
- [ ] CA1 : C4 et P6 : pendant la fenêtre d'accès d'un rendez-vous en visio, « Rejoindre la visio » est l'action principale (« Annuler » passe en second) ; avant, l'heure d'ouverture est indiquée.
- [ ] CA2 : rappel : avec l'interrupteur vrai, un rendez-vous en visio reçoit `rappel_visio` avec son lien `JOIN_VIDEO` ; avec l'interrupteur faux, `rappel_sur_place` (test des deux).
- [ ] CA3 : P5 (agenda) : un rendez-vous en visio dont la fenêtre est ouverte est signalé et mène à P6 en un geste.
- [ ] CA4 : tests (deux positions de l'interrupteur, avant / pendant / après la fenêtre, Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite de C4 et P6 avec le bouton, axe dans chaque thème (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-17 (`docs/revues/2026-12-17-maquette-c5-visio-po.md`, partie 3.3). `{heure}` avec `time.oneZone` côté client, sans mention côté professionnel (S-026). Arabe à faire relire par un locuteur natif.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `clientAppointment.joinVideo` / `proAppointment.joinVideo` | Rejoindre la visio | الانضمام إلى الفيديو *(= bouton du rappel, `whatsapp.button.joinVideo`)* | ☑ 2026-12-17 |
| `appointment.videoOpensAt` | La visio ouvrira à {heure}, sur cette page. | ستُفتح مكالمة الفيديو على الساعة {heure}، في هذه الصفحة. | ☑ 2026-12-17 |
| `clientAppointment.videoNoInstall` | Rien à installer. | لا حاجة لتثبيت أي شيء. | ☑ 2026-12-17 |
| `appointment.videoOpenNow` *(phrase et annonce `role="status"`, aussi sur la page « trop tôt » du 022-e)* | La visio est ouverte. | مكالمة الفيديو مفتوحة الآن. | ☑ 2026-12-17 |
| `proAgenda.videoOpenNow` | Visio ouverte | الفيديو مفتوح | ☑ 2026-12-17 |
| page de présentation, `section.clients.exampleJoin` (ar seulement, **corrigé**) | *(inchangé)* Rejoindre la visio | الانضمام إلى الفيديو *(au lieu de « الانضمام إلى مكالمة الفيديو » : l'exemple montre le vrai bouton du rappel)* | ☑ 2026-12-17 |

## Hors périmètre
- Branchement réel et essais sur appareils (022-z).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : `rappel_visio` garde **trois boutons** (« Je confirme », « J'annule », « Rejoindre la visio »), tous visibles ; le lien vers C4 est dans le texte du message (ticket 021-c, S-007).
- 2026-12-17, designer : maquette des boutons prête, **à valider par le porteur** : `docs/design/maquettes/c5-visio.html`, partie 6 (C4 avant, pendant et après le début de la fenêtre ; P6 ordinateur et téléphone ; étiquette « Visio ouverte » dans l'agenda) et fiche `c5-visio.md` (partie 2.5, critères 14 à 17, textes proposés à fixer par le PO). Question 3 au porteur (« Je confirme » disparaît dans la fenêtre) dans `docs/design/maquettes/LISEZMOI.md`.
- 2026-12-17, PO (`docs/revues/2026-12-17-maquette-c5-visio-po.md`) : textes fixés (tableau ci-dessus), dont une ligne de la page de présentation (ticket 033, livré) à corriger dans ce ticket. Réponse au designer : si « Je confirme » disparaît de C4 pendant la fenêtre, **le statut ne change pas** (« Réservé » reste « Réservé ») ; rejoindre la visio **ne vaut pas confirmation** ; le bouton « Je confirme » du rappel reste accepté jusqu'à l'heure de début (S-021) ; « Annuler le rendez-vous » reste à contour jusqu'au début (S-049). À tester : un rendez-vous « Réservé » rejoint en visio reste « Réservé ». Recommandation au porteur : oui à la question 3.
- 2026-12-17, porteur (décision 46) : maquette C5 validée, oui aux cinq questions (demande d'accès dès l'arrivée, « Entrer dans la visio » gardé, « Je confirme » qui disparaît pendant la fenêtre sans changer le statut, page « trop tôt » qui s'ouvre seule à l'heure, « Raccrocher » sans confirmation).

## Réalisation (développeur, 17/12/2026)

Tout est derrière l'interrupteur `VIDEO_VISIBLE` (faux par défaut) : éteint, C4, P6 et l'agenda sont ceux de l'étape 5 et la tâche envoie `rappel_sur_place`.

- **Règle** (`packages/domain/src/video/video-join.ts`, `getVideoJoinState`) : rendez-vous en visio non annulé → « ouvre plus tard » (heure d'ouverture et délai) avant la fenêtre, « ouvert » pendant (ouverture comprise, fermeture exclue), rien après. Tests à 1 min avant l'ouverture, à l'ouverture, au début, à la fin, 1 min avant la fermeture, à la fermeture.
- **C4 (CA1)** : avant l'ouverture, phrase `appointment.videoOpensAt` (heure avec `time.oneZone`) + `clientAppointment.videoNoInstall` sous la carte, barre inchangée. Fenêtre ouverte : « Rejoindre la visio » seul bouton plein en haut de la barre, « Je confirme » et la question disparaissent (statut inchangé, décision 46), « Annuler » à contour jusqu'au début ; phrase `appointment.videoOpenNow` + `videoNoInstall`, qui remplace « Votre rendez-vous a commencé… ». Entre la fin et la fermeture, la visio reste joignable (pas d'état « Passé »). Le bouton est un formulaire (marche sans JavaScript) : action serveur `joinVideoAction` → nouveau lien `JOIN_VIDEO` pour le rendez-vous du lien `MANAGE` (`createJoinVideoLinkFromManageLink`, `packages/db`), puis `/visio/{jeton}`.
- **P6 (CA1)** : avant l'ouverture, `appointment.videoOpensAt` dans la carte « Rendez-vous » (heure sans mention de fuseau). Fenêtre ouverte : étiquette « Visio ouverte », « Rejoindre la visio » (plein, lien vers `/pro/rendez-vous/{id}/visio`) avant « Annuler » sur ordinateur, au-dessus dans la barre sur téléphone, seul après le début ; `appointment.videoOpenNow` remplace `proAppointment.started`. `CancelTrigger` devient `ProAppointmentActions` (annuler et/ou rejoindre ; rien pendant la confirmation d'annulation).
- **Mise à jour à l'ouverture** (`video-join-line.tsx`, `video-join-timing.ts`) : délai donné par le serveur, minuterie puis `router.refresh` (+1 s de marge), contrôle au retour au premier plan ; rien si l'ouverture est à plus d'un jour. La phrase est une zone `role="status"` qui reste en place : le nouveau texte est annoncé sans déplacer le focus.
- **P5 (CA3)** : `isVideoOpen` dans les données de l'agenda (`loadAgenda`, page et route) ; liste du jour : étiquette « Visio ouverte » (mot + icône, `primary-soft`), « visio ouverte » ajouté au nom lu, étiquettes l'une sous l'autre sur téléphone ; grille de la semaine : icône caméra en tête du bloc et nom lu. Un appui sur la ligne ouvre P6.
- **Rappel (CA2)** : la tâche planifiée lit `VIDEO_VISIBLE` (`apps/jobs/src/feature-flags.ts`, branché dans `index.ts`) ; les deux positions étaient déjà testées au 021-c (`send-due-reminders.int.test.ts`), lecture de la variable testée ici.
- **Textes** : clés du PO, nouvel espace `appointment` (`videoOpensAt`, `videoOpenNow`), `clientAppointment.joinVideo` / `videoNoInstall`, `proAppointment.joinVideo`, `proAgenda.videoOpenNow` ; `landing.section.clients.exampleJoin` arabe corrigé (« الانضمام إلى الفيديو »).

### Fichiers modifiés
- Domaine : `packages/domain/src/video/video-join.ts` (+ test), `index.ts`.
- Base : `packages/db/src/client-appointment.ts` (`createJoinVideoLinkFromManageLink`, plafond de 30 liens `JOIN_VIDEO` par rendez-vous) + test d'intégration, `access-links.ts` (commentaire), `index.ts`, `index.test.ts` (liste des exports).
- Tâche : `apps/jobs/src/feature-flags.ts` (+ test), `index.ts`, `send-due-reminders.ts` (commentaire).
- Site : `apps/web/src/video/video-join-line.tsx`, `video-join-timing.ts` (+ test) ; C4 : `app/(app)/rdv/[token]/page.tsx`, `actions.ts`, `client-appointment/client-appointment-view.ts` (+ test), `client-appointment-actions.tsx` ; P6 : `app/(app)/pro/(espace)/rendez-vous/[id]/page.tsx`, `pro-appointment/cancel-controls.tsx` ; P5 : `agenda/agenda-payload.ts`, `server/agenda/load-agenda.ts` (+ test), `app/(app)/pro/(espace)/(menu)/page.tsx`, `agenda-day-list.tsx`, `agenda-week.tsx`, `app/api/pro/agenda/route.ts`.
- Textes : `packages/i18n/src/messages/{fr,ar}/appointment.json` (nouveaux), `clientAppointment.json`, `proAppointment.json`, `proAgenda.json`, `ar/landing.json`, `messages/index.ts`.
- Tests de bout en bout : `e2e/tests/rejoindre-la-visio.spec.ts`, `e2e/tests/captures-022d.spec.ts`.
- Doc : `docs/deploiement.md` (interrupteur à poser sur le site **et** sur la tâche).

### Comment tester
- `pnpm check` ; `E2E_PORT=3181 pnpm test:e2e rejoindre-la-visio.spec.ts --project=chromium-phone --project=chromium-desktop --project=chromium-phone-views-off --project=chromium-desktop-views-off` (aucun test n'entre dans la salle : LiveKit pas nécessaire).
- Captures : `CAPTURES_DIR=<dossier> pnpm exec playwright test captures-022d --project=chromium-phone-views-off --project=chromium-desktop-views-off` depuis `e2e/`.
- À la main : `VIDEO_VISIBLE=true` ; un rendez-vous en visio qui commence dans 16 min ; ouvrir C4 (lien `MANAGE`) et P6, attendre une minute : le bouton apparaît seul.

### Résultats
- `pnpm check` : vert, 1 535 tests (racine 71, i18n 141, domain 474, integrations 125, db 214, web 470, jobs 40), build.
- E2E `rejoindre-la-visio.spec.ts` (Chromium téléphone et ordinateur, avec et sans visio) : 32/32 verts ; e2e liés `votre-rendez-vous`, `rendez-vous-pro`, `agenda-jour`, `agenda-semaine`, `presentation` (Chromium) : 216 verts, 40 sautés (prévus), 0 échec.
- Captures (`docs/captures/022-d/`, hors Git, 44 images) : C4 avant l'ouverture, fenêtre avant et après le début (fr, ar, téléphone, ordinateur) ; C4 fenêtre dans les trois thèmes (fr, ar) ; C4 et P6 à 320 px police 200 % (fr, ar) ; P6 avant l'ouverture, fenêtre avant et après le début (fr, ar, téléphone, ordinateur) ; agenda avec « Visio ouverte ». **À valider par le porteur.**

### Points d'attention pour la revue
- **Choix technique à faire relire par l'architecte** : C4 n'a que le lien `MANAGE` ; le bouton crée un nouveau lien `JOIN_VIDEO` (même rendez-vous, même échéance) par une action serveur (POST), jamais au simple affichage. Nouvelle exception au cloisonnement (`createJoinVideoLinkFromManageLink`, ajoutée à la liste figée des exports) ; plafond de 30 liens `JOIN_VIDEO` par rendez-vous contre les appuis répétés ; `createAccessLinkForJob` a donc un second appelant (commentaire mis à jour).
- **Écart signalé à la maquette** : sur téléphone, avec « Visio ouverte », les étiquettes de la ligne de l'agenda passent l'une sous l'autre (sinon elles recouvraient l'heure ; test ajouté). À montrer au designer.
- Grille de la semaine : l'icône caméra n'est pas couverte par un e2e (le serveur des tests où la visio est allumée a les affichages éteints) ; testée par le code seulement.
- Rendez-vous qui commence juste après minuit : l'heure d'ouverture (la veille) est dite sans le jour ; cas rare, non traité.
- Hors périmètre strict, signalé : `landing.section.clients.exampleAlt` (arabe) dit encore « الانضمام إلى مكالمة الفيديو » ; le PO n'a fixé que `exampleJoin` — au PO de dire s'il faut aligner le texte de remplacement de l'image.
- `VIDEO_VISIBLE` à poser **aussi sur la tâche planifiée** chez l'hébergeur au 022-z (noté dans `docs/deploiement.md`).
- Non vérifié : WebKit (tests lancés dans Chromium seulement sur ce poste ; la CI les lance dans tous les navigateurs), téléphone Android du porteur, lecteur d'écran réel, arabe relu par un locuteur natif.

## Revue + QA (17/12/2026)

**Verdict : rouge** (un bloquant). Les écrans, la règle de la fenêtre, les textes et la tâche des rappels sont conformes ; mais le plafond de 30 liens `JOIN_VIDEO` par rendez-vous, garde-fou de la nouvelle exception au cloisonnement, ne tient pas sous des appuis simultanés.

### Suite complète
- `pnpm check` : vert, 1 535 tests (racine 71, i18n 141, domain 474, integrations 125, db 214, web 470, jobs 40), build. Avec les tests de la QA : db 216 dont 1 désactivé (reproducteur B1).
- E2E Chromium (téléphone et ordinateur, deux serveurs, `E2E_PORT=3191`) de `rejoindre-la-visio`, `votre-rendez-vous`, `rendez-vous-pro`, `agenda-jour`, `agenda-semaine`, `presentation`, `visio` : premier passage 208 verts, 66 rouges, tous par coupures de la base partagée (« timeout exceeded when trying to connect », `P1001`), surtout sur le second serveur. Rejoués : `agenda-jour` sur le second serveur 61 verts ; « page restée ouverte » seul, répété : 4/4 verts (rouge seulement sous charge, voir I1) ; `visio` et `rejoindre-la-visio` sur le second serveur : voir ci-dessous. Les cas de la salle LiveKit ne s'ouvrent pas sur ce poste Windows (connu depuis le 022-c) : CI.

### Critères d'acceptation
- CA1 : ✅ C4 et P6, avant / pendant / après le début / après la fin / à la fermeture / annulé : tests de la vue (`client-appointment-view.test.ts`), du domaine et e2e ; captures du développeur relues (C4 téléphone dans la fenêtre, C4 ordinateur avant l'ouverture, P6 320 px 200 % arabe, agenda téléphone). « Je confirme » et la question disparaissent dans la fenêtre, « Annuler » reste à contour jusqu'au début, statut inchangé après « Rejoindre » (intégration + e2e).
- CA2 : ✅ la tâche lit `VIDEO_VISIBLE` (`apps/jobs/src/feature-flags.ts`, lecture stricte « true ») et la passe aux deux points d'entrée ; choix du modèle déjà testé dans les deux positions au 021-c.
- CA3 : ✅ « Visio ouverte » (mot + icône) sur la ligne du jour, ajouté au nom lu, un appui ouvre P6 avec le bouton (e2e) ; icône de la grille de la semaine : lecture du code seulement.
- CA4 : ⚠️ tests présents (deux positions, avant/pendant/après, fr et ar, axe) ; suite e2e complète non verte sur ce poste à cause de la base (à juger sur la CI de la PR #57) ; captures à valider par le porteur.

### Conditions de vérification
- Trois thèmes : ✅ (e2e axe C4 par thème, captures) ; police 200 % et 320 px : ✅ (captures C4 et P6, fr et ar ; rien de coupé) ; fr et ar : ✅ ; téléphone et ordinateur : ✅ ; sans JavaScript : ✅ (« Rejoindre » est un formulaire, e2e) ; erreur : ✅ (`errorFailed` montré tant que la fenêtre est ouverte, test de la vue) ; hors ligne / réseau lent : voir I1 ; WebKit : non vérifié ici (CI).

### Revue de code
Bloquant :
- **B1** `packages/db/src/client-appointment.ts`, `createJoinVideoLinkFromManageLink` : le plafond est un « compter puis créer » sans verrou ni transaction. Des appuis simultanés passent tous le compte : 28 liens existants + 10 appels simultanés → **38 liens** (attendu 30), trois fois sur trois. Rien d'autre ne limite l'action de C4 (pas de limitation de débit) : une rafale de requêtes avec le lien `MANAGE` crée autant de lignes qu'elle a d'appels parallèles. Correction proposée (essayée par la QA puis retirée, test vert trois fois) : dans `db.$transaction`, verrouiller la ligne du rendez-vous (`SELECT "id" FROM "Appointment" WHERE "id" = …::uuid FOR UPDATE`, comme `cancelAppointmentAsProfessional`), puis compter et créer avec `tx` (`createAccessLinkForJob` accepte déjà une transaction). Réactiver ensuite le test « appuis simultanés » (`client-appointment.int.test.ts`, `it.skip` ajouté par la QA).

Important :
- **I1** `apps/web/src/video/video-join-line.tsx` : la mise à jour à l'heure d'ouverture ne fait qu'un seul `router.refresh` ; s'il échoue (réseau faible, serveur lent), la page n'est plus jamais remise à jour, sauf retour au premier plan. Le test e2e « page restée ouverte » échoue sous charge (3 passages chargés sur 3, 4/4 vert seul). Proposition : après l'échéance, redemander la page jusqu'à voir la fenêtre ouverte (par ex. toutes les 30 s, et à l'événement `online`). Non bloquant (le client peut recharger), mais c'est le contexte « réseau faible » du `CLAUDE.md`.

Mineur :
- **M1** (cas signalé par le développeur) rendez-vous entre 00 h 00 et 00 h 14 : l'ouverture tombe la veille et la phrase donne « 23 h 50 » sans le jour, sous une carte qui montre le jour du rendez-vous ; le client peut croire que la visio ouvre après son rendez-vous. Rare (rendez-vous à minuit), pas de perte de données, l'écran se met à jour seul : **non bloquant**. Correction simple : quand le jour d'ouverture (`getCalendarDay(opensAt, timeZone)`) diffère de celui du début, dire le jour (nouvelle clé du PO, par ex. « La visio ouvrira la veille à {heure}, sur cette page. »), même règle sur P6. À trancher par le PO (texte).
- **M2** `landing.section.clients.exampleAlt` (arabe) garde « الانضمام إلى مكالمة الفيديو » : au PO (déjà signalé).
- Agenda : étiquettes l'une sous l'autre sur téléphone (écart à la maquette) : rien de coupé ni de chevauché sur les captures fr et ar, test de non-recouvrement présent ; à montrer au designer.

Sécurité et vie privée, vérifié : le lien créé est toujours celui du rendez-vous du lien `MANAGE` (aucun identifiant reçu du navigateur) ; lien expiré, d'un autre usage (`JOIN_VIDEO`), inconnu, professionnel en suppression → refus ; hors fenêtre, annulé, sur place → refus sans écriture ; interrupteur éteint → l'action ne lit même pas la base ; seul le nom de l'erreur est journalisé, jamais le jeton ; création seulement par POST, jamais à l'affichage ; même échéance que le lien `MANAGE`. Délai d'ouverture calculé par le serveur ; zone `role="status"` qui reste en place (e2e).

### Tests ajoutés par la QA (`packages/db/src/client-appointment.int.test.ts`)
- « lien MANAGE expiré, fenêtre encore ouverte : refus, aucun lien créé » (vert).
- « appuis simultanés : jamais plus de MAX_JOIN_VIDEO_LINKS_PER_APPOINTMENT liens » : reproduit B1, **désactivé** (`it.skip`), à réactiver avec la correction.

### Contre-épreuves
- Contrôle d'échéance retiré de `findManagedAppointment` → test « lien MANAGE expiré » rouge ; annulé.
- Borne d'ouverture `<` changée en `<=` dans `checkVideoAccess` → « à l'ouverture (15 min avant le début) » rouge ; annulé.
- `!isVideoOpen` retiré de `canConfirm` (C4) → « à l'ouverture : … « Je confirme » … disparaissent » rouge ; annulé.
- Verrou ajouté (correction B1) → test « appuis simultanés » vert 3/3 ; retiré. `git diff` du code vide ensuite.

### Non vérifié
- WebKit et iPhone ; téléphone Android du porteur ; salle LiveKit (poste Windows) ; lecteur d'écran réel ; arabe relu par un locuteur natif ; icône de la grille de la semaine en e2e ; captures non validées par le porteur ; CI de la PR #57 non relue.

## Corrections après la revue + QA (développeur, 17/12/2026)
- Fusions : `qa/022-d` puis `origin/develop` (déjà à jour).
- **B1 (plafond sous appuis simultanés)** : `createJoinVideoLinkFromManageLink` compte puis crée dans une `db.$transaction`, après `SELECT "id" FROM "Appointment" WHERE "id" = … FOR UPDATE` (comme `cancelAppointmentAsProfessional`). Test « appuis simultanés » de la QA réactivé : vert trois fois sur trois (30 liens, 2 créations sur 10 appels).
- **I1 (une seule nouvelle demande à l'ouverture)** : `VideoJoinLine` redemande la page juste après l'ouverture, puis toutes les 30 s et à l'événement `online` (et au retour au premier plan), tant que la page ne montre pas la fenêtre ouverte ; jamais au-delà de la fermeture (`msUntilClose`, ajouté à l'état « ouvre plus tard » du domaine). Règle pure `openingRefreshPlan` testée. E2E : « page restée ouverte » avec 15 s de marge et 75 s d'attente ; nouveau test où la première demande est coupée (`route.abort`) : le bouton apparaît à la demande suivante.
- **M1 (rendez-vous entre 00 h 00 et 00 h 14)** : `isVideoOpeningDayBefore` (domaine, testé à 00 h 00, 00 h 14, 00 h 15, 16 h 00) ; C4 et P6 utilisent alors la nouvelle clé `appointment.videoOpensAtDayBefore` (C4 avec `time.oneZone`, P6 sans mention). **Textes provisoires, à fixer par le PO** : fr « La visio ouvrira la veille à {heure}, sur cette page. » ; ar proposé « ستُفتح مكالمة الفيديو في اليوم السابق على الساعة {heure}، في هذه الصفحة. ». E2E C4 à 00 h 05.
- Vérifications : `pnpm check` vert ; tests rejoués : 1 542 (racine 71, i18n 141, domain 478, integrations 125, db 216, web 471, jobs 40). E2E Chromium (téléphone, ordinateur, deux serveurs, `E2E_PORT=3181`) : `rejoindre-la-visio` 36/36 ; `votre-rendez-vous`, `rendez-vous-pro`, `agenda-jour` 127 verts, 5 sautés. Aucune coupure de la base cette fois.
- Non traités ici : M2 (texte arabe de la page de présentation, au PO).

## Revue + QA, seconde passe (17/12/2026) — corrections seulement

**Verdict : vert**, avec une réserve importante (I1, ci-dessous). B1, le seul bloquant, est corrigé et prouvé ; M1 est corrigé (textes à faire fixer par le PO). Fusion de `origin/feature/022-d-boutons-visio` (3ca5747) dans `qa/022-d`.

### Suite complète
- `pnpm check` : vert, 1 542 tests (racine 71, i18n 141, domain 478, integrations 125, db 216, web 471, jobs 40), build.
- E2E `rejoindre-la-visio` (Chromium téléphone et ordinateur, deux serveurs, `E2E_PORT=3191`) : 36/36 verts.

### Vérification des corrections
- **B1 : corrigé.** Verrou `FOR UPDATE` de la ligne du rendez-vous dans une transaction, puis compte et création avec `tx`. Test « appuis simultanés » réactivé et vert. **Contre-épreuve** : `FOR UPDATE` retiré (transaction gardée) → 38 liens au lieu de 30, rouge 2 fois sur 2 ; annulée.
- **M1 : corrigé.** `isVideoOpeningDayBefore` compare les jours du Maroc de l'ouverture et du début (tests à 00 h 00, 00 h 14, 00 h 15, 16 h 00) ; clé `appointment.videoOpensAtDayBefore` ; « heure du Maroc, GMT » sur C4 seulement (P6 utilise l'heure sans mention, lu dans le code) ; e2e C4 à 00 h 05 vert. Textes fr et ar **provisoires** : à fixer par le PO à la recette.
- **I1 : partiellement corrigé, réserve importante.**
  - La règle `openingRefreshPlan` est correcte (réessais toutes les 30 s, arrêt à la fermeture, aucune boucle si les données sont incohérentes ; nettoyage des minuteries et des écouteurs au démontage).
  - Mais **le nouveau test e2e « demande de la page échouée » ne prouve pas les réessais** : contre-épreuve, réessais retirés (`setInterval` supprimé), site reconstruit → le test reste **vert**. Raison, mesurée par un test temporaire de la QA (non committé) : quand la demande de `router.refresh` échoue, Next.js **recharge toute la page** (une requête « document » à 16 s), et c'est ce rechargement qui fait apparaître le bouton.
  - Conséquence réelle : **téléphone hors ligne à l'heure d'ouverture** → la page C4 est remplacée par la page d'erreur du navigateur (`chrome-error://`), et elle **ne revient pas** au retour du réseau (60 s d'attente) : le client doit recharger lui-même ou rouvrir le lien du rappel. Ce défaut existait déjà dans la première version (pas de régression).
  - **Correction proposée** (essayée par la QA puis retirée) : dans `refresh` de `apps/web/src/video/video-join-line.tsx`, ne rien demander tant que `navigator.onLine` est faux (`if (!navigator.onLine) return;` avant `router.refresh()`) ; l'événement `online`, déjà écouté, relance la demande. Essai : hors ligne 25 s autour de l'ouverture puis retour du réseau → aucune page d'erreur, la page reste en place, le bouton apparaît dès le retour du réseau. Revoir aussi le test e2e : il devrait mettre le navigateur hors ligne (`context.setOffline`) plutôt que couper une seule requête, et vérifier qu'aucun rechargement complet n'a lieu.
  - Non bloquant : la visio reste joignable en rechargeant ou par le lien du rappel. À corriger de préférence avant la PR, sinon en bug (BUG-015) ; au chef de projet de trancher.

### Mineur
- `createJoinVideoLinkFromManageLink` : le lien `MANAGE`, le statut et la fenêtre sont lus avant la transaction ; un rendez-vous annulé au même instant peut recevoir un lien. Sans effet : l'écran C5 revérifie tout à l'entrée (022-c).

### Non vérifié
- WebKit et iPhone ; téléphone Android du porteur ; texte arabe de `videoOpensAtDayBefore` par un locuteur natif ; « la veille » sur P6 en e2e (lecture du code seulement) ; CI de la PR #57.

## Recette PO (17/12/2026)

**Verdict : accepté avec réserves**, Les deux textes ci-dessous sont fixés : `videoOpensAtDayBefore` est déjà juste dans les fichiers ; `exampleAlt` (ar) est à appliquer par le développeur avant la PR (R1). Recette **sur dossier** : lecture de la fiche, des fichiers de traduction `fr` et `ar` de la branche `qa/022-d`, de la règle du domaine et de captures (C4 avant l'ouverture fr téléphone, C4 fenêtre avant le début ar téléphone, P6 avant l'ouverture fr ordinateur). Écrans déjà validés par le porteur sur captures le 2026-12-17. Non vérifié sur appareil (téléphone Android du porteur, iPhone : 022-z).

### Règle métier
- Fenêtre : le domaine réutilise `checkVideoAccess` du 022-c (recetté), soit **15 min avant le début → fin + 30 min**, ouverture comprise, fermeture exclue. Capture P6 : rendez-vous à 17 h 22, « La visio ouvrira à 17 h 07 » : conforme.
- « Je confirme » et sa question disparaissent pendant la fenêtre, statut inchangé (« Réservé » reste « Réservé », capture ar) ; « Annuler le rendez-vous » reste à contour : conforme à la décision 46 et à mon avis du 2026-12-17 (rejoindre ne vaut pas confirmation).
- Le bouton n'apparaît jamais pour un rendez-vous sur place ni annulé ; tout est derrière `VIDEO_VISIBLE` : conforme.

### Textes vérifiés (fr et ar identiques à ceux fixés le 2026-12-17)
`clientAppointment.joinVideo`, `proAppointment.joinVideo`, `appointment.videoOpensAt`, `clientAppointment.videoNoInstall`, `appointment.videoOpenNow`, `proAgenda.videoOpenNow`, `landing.section.clients.exampleJoin` (ar) : conformes, mot pour mot. Le paramètre s'appelle `{time}` dans le code (`{heure}` dans mes tableaux) : sans effet. Vouvoiement respecté. « heure du Maroc, GMT » sur C4 seulement (capture fr : « 14 h 07 (heure du Maroc, GMT) »), aucune mention sur P6 (capture : « 17 h 07 ») : conforme à la décision 26.

### Textes à appliquer (fixés par le PO le 2026-12-17)

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `appointment.videoOpensAtDayBefore` *(C4 avec `time.oneZone`, P6 sans mention)* | La visio ouvrira la veille à {time}, sur cette page. | ستُفتح مكالمة الفيديو في اليوم السابق على الساعة {time}، في هذه الصفحة. | ☑ 2026-12-17 |
| `landing.section.clients.exampleAlt` (ar seulement ; fr inchangé) | *(inchangé)* Exemple : le rappel reçu une heure avant un rendez-vous en visio, avec Je confirme, J'annule et Rejoindre la visio. | مثال: التذكير قبل ساعة من موعد عبر الفيديو، مع أؤكد وألغي والانضمام إلى الفيديو. | ☑ 2026-12-17 |

- `videoOpensAtDayBefore` : je garde le texte provisoire tel quel (il est déjà dans les fichiers ; rien à changer). « La veille » se lit par rapport au jour affiché juste au-dessus dans la carte, sans ambiguïté ; même structure que `videoOpensAt`, ce qui garde la phrase courte. Arabe à faire relire par un locuteur natif, comme les autres.
- `exampleAlt` (M2) : **oui, à aligner**. Le texte de remplacement décrit ce que l'image montre ; le lecteur d'écran doit dire le même nom de bouton que celui affiché (`exampleJoin`) et que le vrai bouton du rappel (`whatsapp.button.joinVideo`). Seul le dernier mot change : « مكالمة الفيديو » → « الفيديو ».

### Réserves
- **R1** (textes) : appliquer `landing.section.clients.exampleAlt` (ar) ci-dessus dans ce ticket, avant la PR. Le test de la page de présentation qui lirait ce texte est à ajuster s'il existe.
- **R2** (I1 de la QA, réseau faible) : page d'erreur du navigateur si le téléphone est hors ligne à l'heure d'ouverture. Côté métier, c'est le cas réel du client en zone de réseau faible (`CLAUDE.md`, « Réseau ») qui attend sur la page. Ma préférence : corriger dans ce ticket (correction d'une ligne déjà essayée par la QA) ; sinon un bug BUG-015 à traiter dans l'étape 6, **avant le 022-z** (essais réels). Au chef de projet de trancher.
- Arabe non relu par un locuteur natif (comme les textes déjà fixés) ; WebKit et iPhone non vérifiés (022-z).

### Remarque hors 022-d (pour le chef de projet)
Sur la page de présentation (ticket 033, livré), les boutons d'exemple arabes `landing.example.confirm` / `cancel` disent « أؤكد » / « ألغي », alors que les vrais boutons du rappel disent « أؤكد الموعد » / « أُلغي الموعد » (`whatsapp.button.*`). Même logique que `exampleJoin` (S-047) : l'exemple devrait montrer le vrai bouton. Sans gravité (la page porte « مثال »), à corriger dans un petit ticket de textes si le porteur est d'accord ; je fixerai alors les textes exacts (boutons et `alt` qui les citent).


## Corrections après la seconde passe et la recette PO (développeur, 17/12/2026)
- Fusions : `qa/022-d` puis `origin/develop` (déjà à jour).
- **I1 restant (hors ligne à l'ouverture)** : `video-join-line.tsx` n'appelle plus `router.refresh()` quand `navigator.onLine` est faux (sinon Next.js recharge toute la page et le navigateur reste sur sa page d'erreur) ; l'essai se fait au retour du réseau (`online`) ou toutes les 30 s. Test réécrit : réseau coupé (`context.setOffline`) avant l'ouverture, aucun rechargement complet (repère posé dans la page, toujours là), réseau rétabli → bouton et « La visio est ouverte. ». **Contre-épreuve** : garde retirée → test rouge sur téléphone et ordinateur (repère effacé : rechargement complet) ; garde remise.
- **R1 (texte du PO)** : `landing.section.clients.exampleAlt` (ar) = « مثال: التذكير قبل ساعة من موعد عبر الفيديو، مع أؤكد وألغي والانضمام إلى الفيديو. » ; français inchangé ; `appointment.videoOpensAtDayBefore` gardé tel quel.
- Vérifications : `pnpm check` vert, 1 542 tests ; E2E Chromium (`E2E_PORT=3181`, deux serveurs) `rejoindre-la-visio`, `votre-rendez-vous`, `rendez-vous-pro`, `agenda-jour`, `presentation` : 227 verts, 21 sautés, 0 échec.

## PR
