# Ticket 021-d — Réception des réponses au rappel et des statuts de livraison

- **Statut** : en revue
- **Taille** : M
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : 021
- **Dépendances** : 021-a, 021-c
- **Besoins** : périmètre point 4 ; architecture parties 5.2 (`ProcessedWebhook`, `Reminder`), 6.1 (réponse au rappel), 8.1, 9.3 ; ADR 004
- **Recette PO** : requise (règles : réponse sur un rendez-vous passé ou annulé)
- **Branche** : `feature/021-d-reponses-au-rappel`

## Besoin (porteur)
« Le client répond directement au rappel, et le professionnel voit la réponse » (`docs/besoins.md`, partie 8, point 9).

## Objectif
La route `/api/webhooks/whatsapp` reçoit les événements de Meta : un appui sur « Je confirme » confirme le rendez-vous, un appui sur « J'annule » l'annule et libère le créneau ; les statuts de livraison mettent à jour le `Reminder`.

## Critères d'acceptation
- [ ] CA1 : route de vérification de l'abonnement (jeton de vérification) et route de réception ; signature vérifiée (021-a) avant toute lecture ; signature fausse → refus, rien n'est traité.
- [ ] CA2 : idempotence : un même événement reçu deux fois n'est traité qu'une fois (`ProcessedWebhook`) ; test.
- [ ] CA3 : réponse par bouton reliée au rappel par `context.id` = `waMessageId` ; « Je confirme » → `CONFIRMED` (`confirmedAt`) ; « J'annule » → `CANCELLED` par le client, rappels restants `SKIPPED`, créneau libre ; aucun message n'est renvoyé au client.
- [ ] CA4 : réponse sur un rendez-vous passé ou déjà annulé → ignorée et notée (journal sans numéro complet) ; « Je confirme » après « J'annule » → ignoré. « Passé » = heure de début atteinte (`handleReminderReply` du ticket 004). Chaque réponse ignorée est notée avec sa raison (`APPOINTMENT_PAST`, `APPOINTMENT_CANCELLED`, `ALREADY_CONFIRMED`…) et le bouton appuyé, de façon à pouvoir compter pendant le pilote les « J'annule » arrivés après le début (recette PO du ticket 004, S-021).
- [ ] CA5 : statuts `sent`, `delivered`, `read`, `failed` → statut du `Reminder` (jamais de retour en arrière, par ex. `READ` puis `DELIVERED` reste `READ`) ; `failed` → `FAILED` avec `errorCode`.
- [ ] CA6 : messages libres du client : non traités en V1 ; on garde seulement la trace de l'événement (`ProcessedWebhook`), sans le contenu du message (moins de données personnelles) — à confirmer par le PO, voir « Décisions ».
- [ ] CA7 : point d'accroche prévu pour la notification au professionnel (ticket 024), sans dépendance à ce ticket.
- [ ] CA8 : la route répond vite à Meta (traitement court, aucun appel réseau sortant pendant la réponse).
- [ ] CA9 : tests avec des charges tirées de la documentation officielle ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : charge mal formée, rappel inconnu
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : 100 événements dans une même requête ; événements dans le désordre
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun texte visible (les libellés des boutons sont dans les modèles du ticket 021-c).

## Hors périmètre
- Répondre aux messages libres (partie 13.3 de l'architecture : laissé au PO, sans nouvelle fonction).
- Notification au professionnel (ticket 024).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : l'architecture (partie 8.1) dit « messages libres enregistrés » sans table prévue ; proposition : ne garder que la trace de l'événement, pas le texte. À confirmer par le PO avant le développement.
- 2026-12-14, PO : **confirmé** — pour un message libre, on garde seulement la trace de l'événement (pour l'idempotence et le comptage), **jamais son texte** : personne ne le lit en V1 et il peut contenir des données personnelles, voire de santé (principe de données « adéquates, pertinentes et non excessives » de la loi 09-08). **Pas de réponse automatique** en V1 : Meta fait payer les messages de service depuis le 2026-10-01. Le client est prévenu dans le texte des rappels (ticket 021-c) [P] (S-008).
- 2026-12-14, architecte : la trace d'un message libre est une ligne `ProcessedWebhook` de type `INBOUND_TEXT` (champ `kind` ajouté au schéma, ticket 002) : ni le texte, ni le numéro ; le nombre de messages libres reçus se compte par requête (architecture 5.2 et 8.1).

## Réalisation (développeur, 18/12/2026)

Rien de visible. La route ne fait rien sans les clés de Meta : sans `WHATSAPP_APP_SECRET`, tout `POST` est refusé (401) ; sans `WHATSAPP_VERIFY_TOKEN`, la vérification `GET` est refusée (403). Interrupteurs inchangés (`REMINDERS_VISIBLE`, `WHATSAPP_MODE` non lus ici). Aucune dépendance ajoutée, aucune migration.

- **CA1** : `apps/web/src/app/api/webhooks/whatsapp/route.ts`. `GET` : `readWhatsAppSubscriptionChallenge` (`@rdv/integrations`) renvoie `hub.challenge` (texte, `no-store`) si `hub.mode=subscribe` et le jeton est juste. Le jeton est comparé à temps constant, sur ses empreintes SHA-256. Un défi qui n'est pas fait de 1 à 200 caractères `[A-Za-z0-9_-]` n'est jamais renvoyé. `POST` : le corps brut (`request.text()`) est vérifié par `isValidWhatsAppSignature` **avant** `JSON.parse`. Signature fausse, absente ou corps modifié → 401, rien n'est lu ni écrit. Signé mais illisible → 400. Base injoignable → 500 (Meta renvoie, les événements déjà notés sont reconnus). Sinon → 200.
- **CA2** : `recordWhatsAppEventForWebhook` (`packages/db/src/whatsapp-webhook.ts`, exporté par `@rdv/db`, nommé « …ForWebhook » comme celui de LiveKit). Il crée la ligne `ProcessedWebhook` (`WHATSAPP`, `eventId`, `kind`) et applique l'effet **dans la même transaction**. Un doublon, même simultané, bute sur l'unicité → `DUPLICATE`, sans effet ni journal ni notification. Si l'effet échoue, la trace n'est pas gardée et Meta peut renvoyer l'événement.
- **CA3** : le rappel est trouvé par `waMessageId` = `context.id`. Le bouton est reconnu par `readReminderReplyButton` (domaine) : charge `CONFIRM`/`CANCEL` si elle est déclarée un jour à l'envoi (021-z), sinon le libellé que Meta met dans `payload` ou `text`. Libellés fr et ar tirés des clés `whatsapp.button.confirm|cancel`. Apostrophe typographique, casse et espaces sont tolérés. L'effet passe par `writeClientReply`, le cœur extrait de `applyClientReply` (021-e) : **même règle que l'écran C4**, même reprise si le statut a changé entre la lecture et l'écriture (3 essais). « Je confirme » → `CONFIRMED` + `confirmedAt`. « J'annule » → `CANCELLED` par `CLIENT`, rappels `PLANNED` → `SKIPPED`, créneau libre. Aucun message n'est envoyé au client.
- **CA4** : « passé » = heure de **réception par le serveur** ≥ heure de début (`handleReminderReply`). Une réponse ignorée est journalisée (`warn`) avec `reason`, `button` (`CONFIRM`, `CANCEL` ou `UNKNOWN`) et `reminderId` interne. Raisons du domaine : `APPOINTMENT_PAST`, `APPOINTMENT_CANCELLED` (dont « Je confirme » après « J'annule »), `ALREADY_CONFIRMED`, `TRANSITION_NOT_ALLOWED`. Raisons propres au webhook : `UNKNOWN_BUTTON`, `NOT_A_REMINDER` (réponse au message d'annulation) et `PROFESSIONAL_DELETING` (comme le lien C4 : la réponse ne vaut plus). Une réponse à un message inconnu donne « Réponse à un message inconnu ignorée » (`UNKNOWN_REMINDER`). Le journal ne contient jamais de numéro, de nom, de texte ni d'identifiant WhatsApp (test). Pour compter pendant le pilote les « J'annule » arrivés après le début : lignes `reason: APPOINTMENT_PAST, button: CANCEL`.
- **CA5** : `nextReminderStatusOnDelivery` (domaine) applique `SENT` → `DELIVERED` → `READ`, sans retour en arrière. `FAILED` ne remplace que `SENT` et reste définitif. Un rappel `PLANNED`/`SKIPPED` ne bouge pas. `FAILED` → `errorCode` = premier code de Meta en texte (ex. `131026`), `UNKNOWN` sans code. La ligne du rappel est verrouillée (`FOR UPDATE`) : deux statuts simultanés passent l'un après l'autre. Statut d'un message qui n'est pas un rappel (codes de connexion…) : noté, sans journal.
- **CA6** : message libre → ligne `ProcessedWebhook` `INBOUND_TEXT` seule (ni texte, ni numéro ; test).
- **CA7** : `onClientReply({ appointmentId, professionalId, reply, status })` dans les dépendances du gestionnaire. Il est appelé après l'écriture, une fois par réponse appliquée, jamais pour un doublon. Une erreur dans ce point d'accroche est notée et ne change rien. La route ne le branche pas encore (commentaire « Ticket 024 »).
- **CA8** : seule la base est touchée pendant la réponse, une transaction courte par événement. 100 événements (50 réponses + 50 statuts) en une requête : test vert, très en dessous de la borne de 10 s.
- **CA9** : charges construites sur la forme des exemples officiels de Meta (pages « button », « status », « text » ; exemples du 021-a, page lue le 2026-12-16 ; défi de la vérification d'après la page « create-webhook-endpoint »).

### Fichiers modifiés
- Domaine : `packages/domain/src/reminders/reminder-delivery.ts` (+ `.test.ts`), `packages/domain/src/index.ts`.
- Intégrations : `packages/integrations/src/whatsapp/webhook-subscription.ts` (+ `.test.ts`), `packages/integrations/src/index.ts`.
- Base : `packages/db/src/whatsapp-webhook.ts` (+ `.int.test.ts`), `packages/db/src/client-appointment.ts` (extraction de `writeClientReply`, comportement inchangé), `packages/db/src/index.ts`, `packages/db/src/index.test.ts` (nouvel export `recordWhatsAppEventForWebhook`).
- Web : `apps/web/src/app/api/webhooks/whatsapp/route.ts` (+ `route.test.ts`), `apps/web/src/server/whatsapp/whatsapp-webhook-handler.ts` (+ `.int.test.ts`).

### Comment tester
- `pnpm check` : **vert** le 18/12/2026 (format, lint, types, build ; racine 71, i18n 145, domain 488, integrations 130, db 239, web 591, jobs 40, soit 1 704 tests, 0 échec).
- Ciblé : `pnpm --filter @rdv/db test whatsapp-webhook client-appointment`, `pnpm --filter @rdv/web test whatsapp`, `pnpm --filter @rdv/integrations test webhook-subscription`.
- Bout en bout : aucun (rien de visible, aucun écran touché).
- À la main (recette, après le 021-z) : déclarer `https://<adresse>/api/webhooks/whatsapp` dans l'appli Meta avec le jeton `WHATSAPP_VERIFY_TOKEN` ; appuyer sur « Je confirme » d'un rappel ; le rendez-vous passe à « confirmé ». On peut aussi envoyer un faux webhook signé avec `signWhatsAppWebhookBody` et la clé de la recette.

### Conditions de vérification
- Charge mal formée : JSON illisible → 400 ; autre `object`, éléments incomplets → 200 sans effet. Testé.
- Rappel inconnu : noté seulement, journal sans identifiant. Testé.
- 100 événements dans une même requête : testé. Événements dans le désordre (`read` puis `delivered`, statuts simultanés) : testé.
- Base injoignable → 500 sans détail. Testé.
- Thème, police, petit écran, hors ligne, usage réel : sans objet (rien de visible).

### Points d'attention pour la revue
- **Libellé du bouton** : sans charge déclarée à l'envoi, la reconnaissance se fait sur le libellé. Si le modèle déposé chez Meta diffère des clés `whatsapp.button.*` (par ex. repli arabe « تأكيد الموعد »), il faudra changer les clés **en même temps** que le modèle. Sinon la réponse sera ignorée (`UNKNOWN_BUTTON`, visible au journal). À vérifier au 021-z avec un vrai appui.
- **« Passé » compté à la réception**, pas à l'heure de l'appui écrite par Meta : un « J'annule » retardé par Meta au-delà du début est ignoré. C'est voulu : un événement rejoué tard ne peut pas annuler un rendez-vous déjà tenu. À confirmer par le PO.
- **`PROFESSIONAL_DELETING`** et **`NOT_A_REMINDER`** : raisons ajoutées, qui ne figuraient pas dans le CA4.
- **`errorCode` d'un `FAILED` reçu par webhook** : code numérique de Meta (`131026`), alors que le 021-c écrit un type (`NOT_ON_WHATSAPP`…). Les deux familles se distinguent sans ambiguïté. Le 021-f n'affiche que « Échec ». Le `UsageEvent` `WA_UTILITY` du message reste compté.
- **Table `ProcessedWebhook`** : une ligne par statut (jusqu'à 3 par message) et par réponse. Aucune purge prévue dans ce ticket ; à ajouter à la purge quotidienne plus tard si le volume compte.
- **Ticket 024** : `onClientReply` est appelé pendant la réponse à Meta, donc il ne doit pas attendre d'appel réseau (mettre l'envoi de côté).
- `POST` appelle `getDb()` avant la vérification de la signature, comme la route LiveKit : sans `DATABASE_URL`, réponse 500 au lieu de 401 (sans effet en recette).
- `docs/deploiement.md` non touché : l'adresse du webhook à déclarer chez Meta relève du pas-à-pas du 021-z.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
