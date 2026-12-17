# Ticket 022-b — Accès à la salle de visio et comptage des minutes

- **Statut** : en revue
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

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
