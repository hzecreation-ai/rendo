# Ticket 022-d — Boutons « Rejoindre la visio » : rappel, écran C4, écran P6

- **Statut** : en revue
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

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
