# Ticket 022-a — Service LiveKit : interface, faux, serveur local et webhooks

- **Statut** : terminé — fusionné dans develop (2026-12-17, PR #45)
- **Taille** : S
- **Étape** : 6 — La visio
- **Ticket parent** : 022
- **Dépendances** : 001
- **Besoins** : périmètre point 5 ; architecture parties 4 (`integrations`), 8.2, 11 ; ADR 003
- **Recette PO** : sans objet
- **Branche** : `feature/022-a-service-livekit`

## Besoin (porteur)
Visio « intégrée, dans le navigateur, à deux, jamais enregistrée » (`CLAUDE.md`). Le travail ne doit pas attendre l'ouverture du compte LiveKit.

## Objectif
`packages/integrations` contient un client LiveKit derrière une interface (créer une salle de 2 personnes, délivrer un jeton d'accès court, lire un webhook signé), un faux pour les tests unitaires, et un serveur LiveKit local pour les tests de bout en bout.

## Critères d'acceptation
- [x] CA1 : interface `VideoService` : créer une salle (nom aléatoire, 2 participants maximum, fermeture quand elle est vide), délivrer un jeton d'accès court pour une identité et une salle ; implémentation avec `livekit-server-sdk` 2.20.2.
- [x] CA2 : lecture des webhooks LiveKit signés (`participant_joined`, `participant_left`, `room_finished`) ; signature fausse refusée ; tests avec des charges tirées de la documentation officielle (date notée).
- [ ] CA3 : faux pour les tests unitaires ; serveur LiveKit local ajouté à `docker-compose.yml` (service séparé, lancé à la demande) et utilisable par la CI pour les tests de bout en bout ; clés de développement publiques de ce serveur local seulement.
- [x] CA4 : test qui échoue si une API d'enregistrement (« egress ») est importée quelque part dans le dépôt.
- [x] CA5 : règle ESLint des dépendances respectée ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : service injoignable
- [x] États vide, chargement, erreur : signature fausse, salle pleine
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun.

## Hors périmètre
- Règles d'accès (022-b), écran (022-c), compte LiveKit Cloud (022-z).

## Questions au porteur
Aucune.

## Décisions

## Réalisation (développeur, 17/12/2026)

Tout est dans `packages/integrations/src/video/`, exporté par `packages/integrations/src/index.ts`, sur le modèle du service WhatsApp (interface, faux par défaut, vrai client choisi par variable d'environnement). **Aucune dépendance ajoutée** : `livekit-server-sdk` 2.20.2 était déjà dans `package.json` et le fichier de verrouillage (ticket 001). Aucun appel réseau réel dans les tests, aucune vraie clé. Rien de visible.

- **CA1** : interface `VideoService` :
  - `createRoom()` → `{ name, maxParticipants }` : nom `rdv-` + 128 bits aléatoires (`newVideoRoomName`), **2 personnes au plus**, fermeture si personne n'entre en 5 min (`emptyTimeout`) et 60 s après le départ de la dernière personne (`departureTimeout` : une coupure réseau brève des deux côtés ne ferme pas la salle) ;
  - `createAccessToken({ roomName, identity, displayName, ttlSec? })` → `{ token, serverUrl, expiresAt }` : jeton **10 min** par défaut (1 h au plus, refusé si 0, négatif ou non entier), sans appel réseau. Permissions : entrer dans cette salle seulement, publier **caméra et micro seulement** (pas de partage d'écran), recevoir ; tout le reste refusé en clair (données, métadonnées, administration, création, liste, **enregistrement**, participant caché), car LiveKit accorde une permission omise. Le jeton porte aussi la configuration de salle (2 personnes, délais) : si la salle a été fermée puis rouverte par une entrée (création automatique de LiveKit), la limite de deux tient quand même ;
  - `listParticipantIdentities(roomName)` → identités présentes (liste vide si la salle n'existe pas) : pour refuser une 3ᵉ personne au 022-b avant de lui donner un jeton ;
  - erreurs typées `VideoServiceError` : `UNAVAILABLE` (injoignable, délai de 10 s dépassé, 5xx, 429 ; `isRetryable`), `REJECTED` (4xx, clés fausses), `ROOM_FULL`. Le message ne contient ni jeton ni secret.
  - Implémentation `LiveKitVideoService` (`RoomServiceClient`, `AccessToken`, `RoomConfiguration`, `TrackSource` du SDK).
  - Documentation officielle lue le 2026-12-16 : jetons et permissions (https://docs.livekit.io/frontends/reference/tokens-grants.md : « l'expiration ne vaut que pour la première connexion », une séance en cours n'est pas coupée ; configuration de salle appliquée à sa création seulement) ; salles (https://docs.livekit.io/intro/basics/rooms-participants-tracks/rooms.md : création automatique à l'entrée active par défaut).
- **CA2** : `parseLiveKitWebhook(corpsBrut, entêteAuthorization, { apiKey, apiSecret })` → `PARTICIPANT_JOINED` / `PARTICIPANT_LEFT` (salle, identité, heure d'entrée `joinedAtMs` ou `joinedAt`), `ROOM_FINISHED`, ou `OTHER` (autres événements, vérifiés mais sans usage) ; chacun porte `eventId` (l'`id` unique de LiveKit, pour `ProcessedWebhook`) et `occurredAt` (`createdAt`). Refus typé `LiveKitWebhookError` : `BAD_SIGNATURE` (en-tête absent, jeton faux, autre secret, autre clé émettrice, jeton sans empreinte, corps modifié d'un caractère, clés de vérification vides) ou `MALFORMED` (signature juste mais corps illisible ou incomplet). Vérification identique à celle du `WebhookReceiver` du SDK (jeton JWT signé avec le secret, émis par la clé, empreinte sha256 base64 du corps brut ; tolérance d'horloge 30 s), découpée pour distinguer les deux refus. `signLiveKitWebhookBody` sert aux tests et aux faux webhooks de recette ; un test vérifie que le récepteur officiel du SDK accepte nos signatures. Page officielle lue le 2026-12-16 : https://docs.livekit.io/intro/basics/rooms-participants-tracks/webhooks-events.md.
- **CA3** :
  - faux `FakeVideoService` : salles et personnes présentes en mémoire, `join` / `leave` simulent le serveur (3ᵉ personne refusée en `ROOM_FULL`, retour d'une identité déjà là accepté, salle vide fermée), jetons gardés dans `issuedTokens` et jamais écrits au journal, adresse fictive `wss://visio-factice.invalid`, panne simulée à chaque appel (`failWith`) ou une fois (`failNextCallWith`) ;
  - choix par `createVideoService({ mode, serverUrl, apiKey, apiSecret })` : `LIVEKIT_MODE` absent ou `fake` → le faux ; `real` → `LiveKitVideoService` (serveur local pour les tests de bout en bout, LiveKit Cloud au 022-z), qui exige `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` ; toute autre valeur refusée. Le paquet ne lit pas l'environnement ;
  - service `livekit` ajouté à `docker-compose.yml` : image `livekit/livekit-server:v1.14.1` (dernière version publiée sur Docker Hub le 2026-12-16), **profil `livekit`** (lancé seulement par `docker compose --profile livekit up -d livekit`), mode `--dev` avec les clés publiques `devkey` / `secret` (documentation officielle « Running LiveKit locally » et code du serveur, lus le 2026-12-16), ports 7880, 7881, 7882/udp limités au poste, aucun volume. `docker compose --profile livekit config` le valide.
- **CA4** : `tests/no-video-recording.test.ts` parcourt `apps/`, `packages/`, `e2e/` (hors `node_modules`, `.next`, fichiers générés) et échoue sur tout nom contenant `Egress` (`EgressClient`, `RoomEgress`, requêtes d'enregistrement…), une option ou une adresse `egress`, `roomRecord: true`, `recorder: true` ou `MediaRecorder` (enregistreur du navigateur), hors commentaires. Contre-épreuves : 9 usages détectés, 5 non-alertes. Essai fait à la main : un fichier qui importe `EgressClient` fait bien échouer le test (fichier retiré ensuite).
- **CA5** : `integrations` n'importe que `livekit-server-sdk` et Node ; aucune règle ESLint changée ; `pnpm check` vert.

### Fichiers modifiés
- `packages/integrations/src/video/video-service.ts` (interface, constantes, erreurs, nom de salle)
- `packages/integrations/src/video/livekit-video-service.ts` (+ `.test.ts`)
- `packages/integrations/src/video/fake-video-service.ts` (+ `.test.ts`)
- `packages/integrations/src/video/create-video-service.ts` (+ `.test.ts`)
- `packages/integrations/src/video/livekit-webhook.ts` (+ `.test.ts`)
- `packages/integrations/src/video/fixtures/*.json` (4 charges de webhook)
- `packages/integrations/src/index.ts` (exports, ajoutés en fin de fichier)
- `tests/no-video-recording.test.ts` (CA4)
- `docker-compose.yml` (service `livekit`)
- `docs/deploiement.md` (serveur LiveKit local ; ligne `LIVEKIT_MODE` des variables de la recette)

### Comment tester
- `pnpm --filter @rdv/integrations test` : 112 tests du paquet, dont 30 nouveaux pour la visio.
- `pnpm exec vitest run tests/no-video-recording.test.ts` : 15 tests (garde-fou + contre-épreuves).
- `pnpm check` : vert le 17/12/2026 (tests du dépôt 70, i18n 104, domain 419, integrations 112, db 159, jobs 2, web 338 ; format, lint, types, build). Pas de test de bout en bout : rien de visible.

### Conditions de vérification
- Service injoignable : réseau coupé → `UNAVAILABLE` ; 5xx → `UNAVAILABLE` ; clés refusées → `REJECTED` ; faux en panne simulée. Testé.
- Signature fausse : sept cas refusés (voir CA2). Salle pleine : 3ᵉ personne refusée par le faux. Testé.
- Thème, police agrandie, petit écran, usage réel : sans objet (rien de visible).

### Points d'attention pour la revue
- **Serveur LiveKit local non lancé** : l'image n'a pas été téléchargée (consigne : aucun téléchargement sans accord). Le service est écrit et validé par `docker compose config`, mais **pas essayé**. À faire au 022-b ou au 022-c : `docker compose --profile livekit up -d livekit`, puis vérifier qu'un navigateur du poste s'y connecte (adresse annoncée `--node-ip 127.0.0.1`, port UDP unique `--udp-port 7882`). CA3 laissé non coché pour cette raison.
- **CI** : le service est utilisable par la CI (même commande), mais `ci.yml` n'est pas modifié : aucun test de bout en bout ne s'en sert encore. L'étape « lancer le serveur LiveKit » s'ajoutera avec les premiers tests de visio (022-c, 022-e).
- **Autorisation des agents** : `docker compose --profile livekit up -d livekit` n'est pas dans `.claude/settings.json` (seul `docker compose up -d db` l'est). À ajouter par le devops avant le 022-c ; je n'ai pas touché à la configuration.
- **Webhooks du serveur local** : non configurés (il faudrait un `LIVEKIT_CONFIG` avec `webhook.api_key: devkey` et l'adresse du site, qui dépend du port de chaque worktree). À faire au 022-b si ses tests de bout en bout en ont besoin ; les tests unitaires signent eux-mêmes leurs webhooks.
- **Charges des webhooks (CA2)** : la page officielle ne donne **aucun exemple JSON complet**, seulement les champs de chaque événement (`id`, `event`, `createdAt`, `room`, `participant`). Les 4 charges de `fixtures/` sont donc construites d'après cette liste et le schéma `WebhookEvent` du SDK 2.20.2 (noms en camelCase, entiers 64 bits en texte) ; les valeurs (identifiants, nom « Salma Bennani ») sont fictives. À rejouer au 022-z avec une vraie charge reçue de LiveKit Cloud.
- **Durées** : jeton 10 min, salle vide 5 min, départ 60 s, délai d'appel 10 s : choix techniques, réglables par constantes ; à confirmer au 022-b (fenêtre d'accès) et au 022-e (réseau faible).
- **Garde-fou CA4** : volontairement large (tout nom contenant `Egress`, et `MediaRecorder`). Si un jour un nom légitime le déclenche, l'ajuster plutôt que de l'exclure fichier par fichier.
- **Variables d'environnement** : `LIVEKIT_MODE` est nouvelle (rôle ci-dessus), notée dans `docs/deploiement.md` ; **non ajoutée à `.env.example`** (consigne : ne pas toucher à ce fichier). À y ajouter, avec pour le serveur local : `LIVEKIT_MODE=real`, `LIVEKIT_URL=ws://localhost:7880`, `LIVEKIT_API_KEY=devkey`, `LIVEKIT_API_SECRET=secret` (clés publiques du mode développement, pas des secrets) ; sans elles, le faux s'applique. `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` sont déjà prévues par l'architecture (partie 9).

## Revue + QA (17/12/2026)

**Verdict : vert**. Service de visio propre et bien borné : jeton limité à une salle, sans enregistrement, court ; webhooks vérifiés comme le SDK ; garde-fou « jamais enregistré » efficace. Seul le lancement réel du serveur LiveKit local reste à faire (pas de téléchargement d'image autorisé), au premier ticket qui s'en sert.

### Suite complète
- Commande : `pnpm install --frozen-lockfile` puis `pnpm check` (décision 43 : pas de suite e2e sur le poste ; rien de visible ici, aucun e2e lié).
- Résultat : vert. Tests du dépôt 70 (puis 71 avec le cas ajouté par la QA), i18n 104, domain 419, integrations 112, db 159, jobs 2, web 338 ; 0 échec ; format, lint, types, build verts.

### Critères d'acceptation
- CA1 : ✅ lecture + `livekit-video-service.test.ts` : salle `rdv-` + 128 bits, 2 personnes, `emptyTimeout` 300 s, `departureTimeout` 60 s (corps de la requête vérifié) ; jeton décodé : `room` = la salle seulement, `roomJoin`, caméra et micro seulement, `roomRecord: false`, `roomAdmin/roomCreate/roomList: false`, `hidden: false`, émetteur = clé, durée 600 s par défaut, 0 / 3601 / 1,5 s refusés ; aucun appel réseau pour le jeton ; `roomConfig` (2 personnes) porté par le jeton. SDK 2.20.2 déjà dans le verrouillage (aucune dépendance ajoutée).
- CA2 : ✅ `livekit-webhook.test.ts` : les 3 événements + `OTHER` ; refus `BAD_SIGNATURE` (absente, autre secret, autre clé, corps modifié d'un caractère, jeton sans empreinte, clés vides) et `MALFORMED`. Vérifié dans le SDK : `TokenVerifier.verify` impose l'émetteur (`issuer: apiKey`) et la présence de `exp`. Le récepteur officiel du SDK accepte nos signatures. Charges construites d'après la liste des champs (la page officielle n'a pas d'exemple complet, noté par le développeur) : à rejouer au 022-z.
- CA3 : ⚠️ en partie. Faux : ✅ (`fake-video-service.test.ts` : 3ᵉ personne refusée, salle vide fermée, pannes simulées, jeton jamais journalisé, seul « identité + durée » est écrit). `LIVEKIT_MODE` : ✅ (absent / `fake` → faux, `real` exige les trois variables, autre valeur refusée). `docker-compose.yml` : ✅ par lecture et `docker compose config --services` → sans profil : `db` seul ; avec `--profile livekit` : `db`, `livekit`. Ports limités à `127.0.0.1`, pas de volume, image figée, clés `devkey`/`secret` publiques du mode `--dev` seulement. **Non vérifié** : le serveur n'a jamais été lancé (image non téléchargée, consigne) ni branché à la CI.
- CA4 : ✅ `tests/no-video-recording.test.ts` + contre-épreuves de la QA (ci-dessous).
- CA5 : ✅ `integrations` n'importe que `livekit-server-sdk` et `node:crypto` ; lint vert sans règle modifiée.

### Conditions de vérification
- Service injoignable : ✅ (réseau coupé et 5xx → `UNAVAILABLE`, 401 → `REJECTED`, message sans secret). Signature fausse, salle pleine : ✅. Thème, police, petit écran, usage réel : sans objet (rien de visible).

### Revue de code
Bloquant :
- (aucun)

Important :
- `.claude/settings.json` n'autorise pas `docker compose --profile livekit up -d livekit` et `.env.example` n'a pas les variables `LIVEKIT_MODE`/`LIVEKIT_URL`/clés de dev : à faire (devops / porteur) **avant le 022-c**, sinon les agents ne pourront pas lancer le serveur. Le premier lancement réel (connexion d'un navigateur du poste à `ws://localhost:7880`, port UDP 7882) doit être fait et noté dans ce ticket-là.

Mineur :
- `livekit-video-service.ts`, `addGrant` : le commentaire « une permission omise est accordée » n'est vrai que pour `canPublish`, `canSubscribe`, `canPublishData` ; `recorder`, `agent`, `ingressAdmin` sont refusés par défaut et ne sont pas écrits. Sans effet aujourd'hui ; pour la cohérence, on pourrait écrire `recorder: false` aussi (le test du jeton le figerait).
- `livekit-webhook.ts` : comparaison d'empreinte par `!==` (pas à temps constant). Sans risque réel : l'empreinte est celle du corps, connu de l'attaquant, et elle est déjà dans un jeton signé.
- Garde-fou CA4 : il ne voit pas `roomRecord: variable` (seulement `: true`). Acceptable : le test du jeton fige `roomRecord: false`.

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA
- `tests/no-video-recording.test.ts` : cas `recorder: true` ajouté aux contre-épreuves (le motif existait, aucun cas ne le prouvait).

### Contre-épreuves
- `roomRecord: false` → `true` dans `livekit-video-service.ts` → garde-fou rouge (« roomRecord: true ») ; annulée.
- import de `EgressClient` dans `livekit-video-service.ts` → garde-fou rouge ; annulée.
- fichier temporaire `apps/web/src/qa-tmp.ts` avec `new MediaRecorder(s)` → garde-fou rouge ; retiré.
- contrôle de l'empreinte du corps désactivé dans `livekit-webhook.ts` → 2 tests rouges (corps modifié, jeton sans empreinte) ; annulée.
- `VIDEO_ROOM_MAX_PARTICIPANTS` 2 → 3 → 3 tests rouges (faux, création de salle, jeton) ; annulée. `git status` vide après chaque annulation.

### Non vérifié
- Lancement du serveur LiveKit local et connexion d'un navigateur (image non téléchargée) ; usage en CI (`ci.yml` inchangé, rien ne s'en sert encore).
- Vraies charges de webhook LiveKit (022-z).
- Pas d'essai sur appareil : rien de visible.

## Recette PO (JJ/MM/AAAA)

## PR
