# Ticket 022-b — Accès à la salle de visio et comptage des minutes

- **Statut** : terminé — fusionné dans develop (2026-12-17, PR #51)
- **Taille** : M
- **Étape** : 6 — La visio
- **Ticket parent** : 022
- **Dépendances** : 004, 021-b, 022-a
- **Besoins** : périmètre point 5 ; décision « rappels et visio inclus dans l'abonnement » (compter l'usage) ; architecture parties 5.2, 6.1 (fenêtre d'accès, compteurs), 8.2, 9.3 ; ADR 003, 005
- **Recette PO** : requise (fenêtre d'accès : 15 min avant, 30 min après)
- **Branche** : `feature/022-b-acces-salle`

## Besoin (porteur)
« Rappels et visio inclus dans l'abonnement du professionnel, jamais facturés au client » (`CLAUDE.md`, décision 13.4) : il faut compter les minutes par professionnel pour fixer un plafond après le pilote.

## Objectif
Le serveur remet un jeton d'accès à la salle d'un rendez-vous en visio seulement pendant la fenêtre d'accès, au client qui présente son lien `JOIN_VIDEO` ou au professionnel connecté ; les minutes passées en salle sont comptées par professionnel.

## Critères d'acceptation
- [x] CA1 : route serveur « entrer dans la salle » : vérifie le lien `JOIN_VIDEO` (021-b) ou la session du professionnel du rendez-vous ; rendez-vous en mode visio, non annulé, fenêtre ouverte (ticket 004) ; sinon refus avec une raison affichable (trop tôt avec l'heure d'ouverture, à l'heure du Maroc ; terminé, annulé, lien invalide).
- [x] CA2 : salle créée à la première entrée (nom aléatoire gardé dans `videoRoomName`), 2 participants maximum ; une troisième personne est refusée.
- [x] CA3 : jeton d'accès court (durée notée), identité « professionnel » ou « client » sans numéro de téléphone ; nom affiché = nom du professionnel ou nom saisi par le client.
- [x] CA4 : route `/api/webhooks/livekit` : signature vérifiée, idempotence (`ProcessedWebhook`), minutes-participant calculées et enregistrées en `UsageEvent` `VIDEO_PARTICIPANT_MINUTES` pour le bon professionnel.
- [x] CA5 : test « le professionnel A ne peut pas entrer dans la salle d'un rendez-vous de B ».
- [x] CA6 : limitation de débit sur la route d'entrée.
- [x] CA7 : tests (fenêtre, refus, salle pleine, comptage, webhook en double) ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : LiveKit injoignable
- [x] États vide, chargement, erreur : trop tôt, trop tard, annulé, lien invalide
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : séance de 3 h, déconnexions et reconnexions répétées
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Les raisons de refus sont affichées par l'écran C5 (ticket 022-c).

## Hors périmètre
- Plafond mensuel (fixé après le pilote ; `isOverMonthlyCap()` répond toujours « non »).
- Séances de groupe, enregistrement (partie 13.4).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO (recette du ticket 004) : la fermeture de l'accès (fin + 30 min) empêche d'**entrer** ou de **revenir** dans la salle ; elle ne coupe pas net une séance en cours à cette heure [P] (S-006). Si une limite de durée est techniquement nécessaire, elle est proposée par l'architecte et soumise au PO avant le développement (un coach ou un prof dont la séance déborde ne doit pas être coupé sans prévenir). À tester : participants toujours connectés à fin + 31 min.
- 2026-12-14, PO : décision 25 du porteur (le Maroc seulement) : l'heure d'ouverture renvoyée avec le refus « trop tôt » (CA1) est l'heure du Maroc, affichée par C5 (ticket 022-c) avec `time.oneZone` ; jamais convertie vers l'heure du client [P] (S-026). La fenêtre elle-même est calculée sur des instants et ne change pas.

## Réalisation (développeur, 17/12/2026)

Côté serveur seulement ; aucun écran, aucun texte visible. La maquette C5 n'étant pas encore dans `develop`, les refus sont des **codes de raison** que l'écran C5 (022-c) traduira. **Aucune migration** : `Appointment.videoRoomName` (unique), `ProcessedWebhook` et `UsageEvent` existaient déjà.

**Entrée dans la salle** : `POST /api/visio/entree`, corps JSON (`Content-Type: application/json` exigé).
- Client : `{ "token": "<jeton de /visio/{jeton}>" }` ; professionnel connecté : `{ "appointmentId": "<uuid>" }` (session lue par `readReadyProForApi`).
- Ordre : débit par IP → rendez-vous (lien `JOIN_VIDEO` valide, ou rendez-vous de **ce** professionnel par `forProfessional`) → débit par rendez-vous et rôle → fenêtre (`checkVideoEntryTiming`, sur `checkVideoAccess` du 004) → salle (créée à la première entrée, nom gardé par `claimVideoRoomName` ; sinon contrôle des présents) → jeton.
- Réponse 200 `{ ok: true, role, token, serverUrl, expiresAt }`. Refus `{ ok: false, reason }` : 400 `BAD_REQUEST`, 401 `UNAUTHENTICATED`, 403 `PRO_NOT_READY`, 404 `LINK_INVALID` / `NOT_FOUND`, 409 `NOT_VIDEO` / `CANCELLED` / `TOO_EARLY` / `ENDED` / `ROOM_FULL`, 429 `RATE_LIMITED` (+ `retryAfterSec` et en-tête `Retry-After`), 503 `VIDEO_UNAVAILABLE`. `TOO_EARLY` porte `opensAt` (instant ISO), `opensOnDate` (jour au Maroc) et `opensAtTime` (heure au Maroc mise en forme dans la langue de la page : « 14 h 45 » / « 14:45 »), pour `time.oneZone`. `Cache-Control: private, no-store`.
- Jeton (CA3) : identité `professional` ou `client` (jamais de numéro), nom affiché = `Professional.displayName` ou `Appointment.bookedName` ; durée **10 minutes, raccourcie pour ne jamais dépasser la fermeture** (fin + 30 min) : après la fermeture, personne n'entre ni ne revient, mais une séance en cours n'est pas coupée (le jeton ne sert qu'à entrer ; décision PO du 2026-12-14).
- Débit (CA6) : `VIDEO_ENTRY_RATE_LIMITS` — 60 par IP et 30 par rendez-vous et rôle, par quart d'heure.

**Webhook** : `POST /api/webhooks/livekit` → `handleLiveKitWebhook` : signature vérifiée par `parseLiveKitWebhook` (022-a ; clés `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET`, sans elles tout est refusé), puis `recordLiveKitEventForWebhook` (transaction : `ProcessedWebhook` puis `UsageEvent`). Seul `participant_left` compte : minutes = de l'heure d'entrée de la personne (dans l'événement) à l'heure de l'événement, **arrondies à la minute entamée**, plafonnées à 24 h ; `refId` = id du rendez-vous ; professionnel retrouvé par `videoRoomName`. Réponses : 200 (noté, déjà noté, salle inconnue), 401 signature, 400 corps illisible, 500 base injoignable (LiveKit renverra).

**Remarque QA du 022-a reprise** : `recorder: false` écrit dans le jeton (et figé par le test du jeton) ; commentaire « une permission omise est accordée » corrigé (vrai seulement pour publier, recevoir et envoyer des données).

### Fichiers modifiés
- `packages/domain/src/video/video-room-entry.ts` (+ test) : rôles, codes de refus, `checkVideoEntryTiming`, `hasRoomForRole`, `countVideoParticipantMinutes` ; `packages/domain/src/rate-limit/rate-limit.ts` (`VIDEO_ENTRY_RATE_LIMITS`) ; `packages/domain/src/index.ts`.
- `packages/db/src/video-room.ts` (+ `video-room.int.test.ts`) : `findAccessLinkVideoAppointment` (exception par hash de lien, architecture 9.3), `recordLiveKitEventForWebhook` (réservée au webhook) ; `packages/db/src/professional-scope.ts` : `findVideoRoomAppointment`, `claimVideoRoomName` ; `packages/db/src/index.ts` et `index.test.ts` (liste figée des exports).
- `apps/web/src/server/video/` : `video-entry.ts` (parcours, + `video-entry.int.test.ts`), `video-entry-http.ts` (+ test), `video-services.ts` (`getVideoService` selon `LIVEKIT_MODE`), `livekit-webhook-handler.ts` (+ `livekit-webhook-handler.int.test.ts`).
- `apps/web/src/app/api/visio/entree/route.ts`, `apps/web/src/app/api/webhooks/livekit/route.ts`.
- `packages/integrations/src/video/livekit-video-service.ts` (+ test) : remarque QA du 022-a.

### Comment tester
- `pnpm --filter @rdv/web test video` (entrée : fenêtre, trop tôt avec l'heure au Maroc en fr et ar, fermeture, séance de 3 h, annulé, sur place, lien invalide ou `MANAGE`, A chez B, suppression du compte en cours, salle pleine, reconnexion, deux premières entrées simultanées, LiveKit injoignable, débit ; webhook : comptage pour le bon professionnel, doublon même simultané, 3 h avec reconnexions répétées, salle inconnue, signatures fausses, sans clés, base injoignable).
- `pnpm --filter @rdv/db test video-room` ; `pnpm --filter @rdv/domain test video-room-entry.test.ts`.
- `pnpm check` : vert le 17/12/2026 (domain 431, db 163, integrations 112, i18n 104, web 370, jobs 2, racine 71 ; build OK, routes `/api/visio/entree` et `/api/webhooks/livekit` présentes). Pas d'e2e : aucun écran (C5 = 022-c).

### Points d'attention pour la revue
- **Troisième personne (CA2)** : l'identité est le rôle (CA3). Une seconde connexion avec le **même** lien (autre onglet, autre téléphone, lien transféré) **remplace** la première au lieu d'être refusée : c'est ce qui permet de revenir après une coupure de réseau. Une identité étrangère en plus des deux est refusée (`ROOM_FULL`), et le serveur LiveKit borne de toute façon à 2 (réglage de salle porté aussi par le jeton). À confirmer par le PO si un lien transféré doit plutôt être refusé.
- **Client après la fermeture** : le lien `JOIN_VIDEO` expire à la fermeture (021-b), et un lien expiré ne se distingue pas d'un lien inconnu (021-b, CA3) : le client reçoit `LINK_INVALID`, pas `ENDED` ; le professionnel reçoit `ENDED`. L'écran C5 devra avoir un texte qui couvre « lien expiré ou séance terminée ».
- **Comptage** : arrondi à la minute entamée par présence [hypothèse, à comparer au relevé LiveKit au pilote] ; un `participant_left` perdu (jamais reçu) n'est pas rattrapé par `room_finished` (rien n'est gardé entre deux événements) ; une salle sans rendez-vous (supprimé entre-temps) n'est comptée à personne (journal sans donnée personnelle).
- **Salle créée en trop** : deux premières entrées simultanées créent deux salles chez LiveKit ; une seule est gardée, l'autre, vide, est fermée par LiveKit après 5 min (`emptyTimeout`).
- **Service de visio** : un seul par processus (`getVideoService`), faux par défaut ; le faux garde ses salles en mémoire (aucun webhook n'arrive en local). Le webhook n'est utilisable qu'avec `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` (022-z) ; `.env.example` non touché (consigne).
- Non vérifié : vrai serveur LiveKit (ni local ni Cloud), appareil de test. Thème, police agrandie et petit écran sans objet (aucun écran).

## Revue + QA (17/12/2026)

**Verdict : vert.** Contrôle d'accès, jeton, fenêtre, salle, débit et webhook conformes et prouvés par des tests qui échouent quand on casse le code ; aucun bloquant. Recette PO à faire (fenêtre, point « lien transféré »).

### Suite complète
- Commandes : `pnpm install --frozen-lockfile` puis `pnpm check` (worktree QA, base `bc0c36e`).
- Résultat : vert, 0 échec, 0 ignoré. Racine 71, i18n 104, domain 431, integrations 112 (113 avec le test ajouté par la QA), db 163, jobs 2, web 370 ; build OK, routes `/api/visio/entree` et `/api/webhooks/livekit` présentes. Pas d'e2e (aucun écran ; décision 43). `pnpm check` relancé vert après le test ajouté.

### Critères d'acceptation
- CA1 : ✅ `video-entry.int.test.ts` (fenêtre pile 15 min avant, trop tôt avec « 14 h 45 » / « 14:45 », fermeture, annulé, sur place, lien inconnu / mal formé / `MANAGE`) + `video-room-entry.test.ts` ; ordre lu dans `video-entry.ts` : débit IP → rendez-vous → débit par rendez-vous → fenêtre → salle → jeton.
- CA2 : ✅ salle créée à la première entrée et gardée, deux entrées simultanées → une salle ; une identité étrangère en plus de deux → `ROOM_FULL`. Voir « Important » ci-dessous sur la portée réelle de « troisième personne refusée ».
- CA3 : ✅ identité `client` / `professional`, nom saisi / nom du professionnel, aucun `+212` dans le jeton ; durée 10 min bornée à fin + 30 min (test « jeton jamais valable au-delà de la fermeture ») ; `recorder: false` figé par `livekit-video-service.test.ts` ; permissions limitées à la salle (022-a, T022a-02).
- CA4 : ✅ `livekit-webhook-handler.int.test.ts` : minutes au bon professionnel (rien à l'autre), doublon simultané compté une fois, 3 h avec reconnexions, salle inconnue, signatures fausses (401), corps illisible (400), base injoignable (500), sans clés (401). Transaction `ProcessedWebhook` + `UsageEvent` lue : correcte.
- CA5 : ✅ test « le professionnel A ne peut pas entrer dans la salle d'un rendez-vous de B » (aucun jeton, aucun nom de salle posé) + `video-room.int.test.ts` ; contre-épreuve faite.
- CA6 : ✅ 30 par rendez-vous et rôle, 60 par IP, par quart d'heure ; 429 avec `Retry-After`.
- CA7 : ✅ tests présents, suite complète verte.

### Conditions de vérification
- LiveKit injoignable : ✅ (création de salle et liste des présents) ; états trop tôt / trop tard / annulé / lien invalide : ✅ ; séance de 3 h, reconnexions répétées : ✅ (entrée et comptage).
- Thème, police agrandie, petit écran, conditions d'usage réelles : sans objet (aucun écran).

### Revue de code
Bloquant :
- (aucun)

Important :
- **« Troisième personne refusée » (CA2), à confirmer par le PO.** L'identité du jeton est le rôle : une 2ᵉ connexion avec le même lien client (lien transféré) ou la même session professionnelle **remplace** la personne déjà connectée au lieu d'être refusée. `ROOM_FULL` ne se produit donc en pratique que pour une identité étrangère, que notre serveur n'émet jamais. La salle ne dépasse jamais deux personnes, mais un lien transféré à un tiers peut **sortir le vrai client** (qui peut revenir et sortir le tiers à son tour). Avis QA : choix acceptable pour la V1, car revenir après une coupure de réseau compte plus (règle 2, réseau instable) et le lien est personnel ; refuser une identité déjà présente bloquerait le client après une coupure tant que LiveKit ne l'a pas sorti (jusqu'à `departureTimeout`, 60 s). À trancher par le PO à la recette ; le texte de C5 (022-c) n'en dépend pas.

Mineur :
- **Client après fin + 30 min → `LINK_INVALID`, pas `ENDED`** : d'accord avec le développeur. C'est la conséquence voulue de 021-b (un lien expiré ne se distingue pas d'un inconnu) et l'expiration du lien est exactement la fermeture (`getAccessLinkExpiresAt` = `closesAt`). L'écran C5 (022-c) doit avoir un texte qui couvre « lien expiré ou séance terminée » ; à noter dans 022-c.
- **Arrondi à la minute entamée par présence** : acceptable tant qu'aucun plafond n'est appliqué ; il compte au plus une minute de trop par reconnexion (jamais moins). Avant de fixer le plafond (après le pilote), comparer au relevé LiveKit ; si l'écart gêne, enregistrer des secondes et arrondir à l'agrégation.
- `recordLiveKitEventForWebhook` note **chaque** événement LiveKit (y compris `track_published`, `room_started`…) dans `ProcessedWebhook`, sans purge : la table grossit vite. Proposer une purge (ou ne noter que les trois événements utiles) dans un ticket ultérieur.
- `apps/web/src/app/api/webhooks/livekit/route.ts` : corps lu sans limite de taille avant la vérification de la signature (la route d'entrée, elle, borne à 1 024 caractères). Risque faible ; une borne (quelques dizaines de Ko) serait plus prudente.
- Le test d'origine « sans clés de vérification » signait avec de vraies clés : il restait vert sans le garde-fou. Complété par la QA (voir ci-dessous).

Sécurité et vie privée (relu) : aucun jeton ni numéro dans les journaux (seuls `kind` / `name` d'erreur) ; `Cache-Control: private, no-store` ; `Content-Type: application/json` exigé (pas d'envoi depuis un formulaire d'un autre site) ; exceptions au cloisonnement nommées et limitées (`findAccessLink…` par hash et usage, `…ForWebhook` après signature) ; `isOverMonthlyCap()` non appelé (hors périmètre, conforme). Architecture : logique pure dans `domain`, accès base dans `db`, aucune dépendance interdite (lint vert).

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA
- `packages/integrations/src/video/livekit-webhook.test.ts`, « clés absentes : une signature forgée avec un secret vide est refusée » : un JWT HS256 signé avec un secret vide (émetteur vide ou `devkey`) doit être refusé quand les clés ne sont pas saisies. **Sans le garde-fou de `parseLiveKitWebhook`, cette signature forgée est acceptée** : le garde-fou est donc indispensable, et désormais figé.

### Contre-épreuves (chacune annulée, `git diff` vide ensuite)
- `professional-scope.ts` : filtre du professionnel retiré de `findVideoRoomAppointment` → « A chez B » rouge (web et db).
- `video-room.ts` : usage `JOIN_VIDEO` non contrôlé → « lien … `MANAGE` » rouge.
- `video-entry.ts` : durée du jeton non bornée à la fermeture → 2 rouges.
- `video-room-entry.ts` : 3 personnes admises → 2 rouges ; fenêtre et statut ignorés → 3 rouges (trop tôt, fermé, annulé).
- `livekit-webhook.ts` : empreinte du corps non comparée → 2 rouges ; garde-fou « sans clés » retiré → seul le test ajouté rougit.
- `video-room.ts` : `ProcessedWebhook` contourné → doublon et salle inconnue rouges ; `professional-scope.ts` : nom de salle écrasé → « deux premières entrées simultanées » et « premier nom posé reste » rouges.

### Non vérifié
- Vrai serveur LiveKit (local ou Cloud) : refus réel d'une 3ᵉ connexion, remplacement d'une identité, participants toujours connectés à fin + 31 min, reconnexion après expiration du jeton, vraies charges de webhook (022-c, 022-z).
- La route HTTP elle-même (session `readReadyProForApi`, `Content-Type`, en-têtes) : vérifiée par lecture, sans test qui passe par Next.js.
- Appareil de test : sans objet (rien de visible).

## Recette PO (17/12/2026)

- 2026-12-17, PO : **recette PO verte**, faite **sur dossier** (lecture de la fiche, de la passe revue + QA, de la maquette C5 et de l'avis PO du 2026-12-17 sur C5, des textes de C4 ; aucun écran, rien d'essayé sur appareil).

1. **Fenêtre d'accès** : conforme. De 15 min avant le début (borne comprise, testée « pile 15 min avant ») à 30 min après la fin : c'est S-006 (architecture 6.1, ticket 004) et la maquette C5 (2.4, 2.5). Le jeton est raccourci pour ne jamais dépasser la fermeture, et une séance en cours n'est pas coupée : conforme à la décision PO du 2026-12-14 ci-dessus. Le refus « trop tôt » porte l'heure d'ouverture à l'heure du Maroc (« 14 h 45 » / « 14:45 ») : conforme à S-026 et à `video.error.tooEarly.text`.
2. **Lien transféré, deuxième connexion qui remplace la première** : **accepté pour la V1** [P] (S-053). Revenir après une coupure de réseau est le cas courant (réseau mobile instable, règle de conception 2) ; un lien transféré à un tiers est rare, et le lien est personnel comme tout lien de rappel. La salle ne dépasse jamais deux personnes, et le vrai client peut toujours reprendre sa place. Conséquence pour le **022-e** (pas pour ce ticket) : l'appareil remplacé ne doit pas voir « connexion perdue » ni tenter de se reconnecter seul (sinon les deux appareils se sortiraient l'un l'autre) ; il voit une page à lui, textes fixés ici, arabe à faire relire par un locuteur natif :

   | Clé | Français | Arabe |
   |---|---|---|
   | `video.error.openedElsewhere.title` | La visio s'est ouverte sur un autre appareil | فُتحت مكالمة الفيديو على جهاز آخر |
   | `video.error.openedElsewhere.text` | Elle ne peut être ouverte que sur un seul appareil à la fois. | لا يمكن فتحها إلا على جهاز واحد في كل مرة. |
   | bouton | `video.left.rejoin` *(existante)* « Revenir dans la visio » | |

   Aucune reconnexion automatique sur cette page : seul l'appui sur « Revenir dans la visio » reprend la place. `video.error.roomFull.*` reste (cas d'une identité étrangère, rare).
3. **Client après fin + 30 min → « lien plus valable »** : couvert. La page `clientAppointment.linkExpired.*` de C4 (fixée le 2026-12-16) dit « Ce lien n'est plus valable » et « Les liens des rappels ne marchent plus après le rendez-vous… » : vrai pour ce cas, sans dire si le lien a existé. La maquette C5 (2.4, remarque 021-b) le prévoit déjà ; **aucun texte à ajouter au 022-c**. Remarque pour le 022-c : si « Revenir dans la visio » reste affiché après la fermeture, l'appui mène à cette même page ; c'est acceptable (pas besoin de connaître l'heure de fermeture sur la page).
4. **Comptage à la minute entamée** : **accepté pour le pilote** [P] (S-054). Rien n'est montré ni facturé au client, aucun plafond n'est appliqué ; l'écart est d'au plus une minute de trop par présence. **Avant de fixer le plafond** (après le pilote) : comparer au relevé LiveKit (minutes trop comptées par les reconnexions, minutes perdues si un `participant_left` n'arrive jamais) ; si l'écart gêne, enregistrer des secondes et arrondir au total du mois.

Points techniques relevés par la QA (purge de `ProcessedWebhook`, taille du corps du webhook) : hors recette métier, au tech-lead et à l'architecte.

## PR
