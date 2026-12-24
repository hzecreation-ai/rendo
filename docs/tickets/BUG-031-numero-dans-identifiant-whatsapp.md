# BUG-031 — L'identifiant d'un message WhatsApp contient le numéro, et il est gardé sans limite

- **Statut** : en revue
- **Gravité** : majeure (vie privée ; à corriger avant le branchement réel de WhatsApp, 021-z)
- **Trouvé le** : 24/12/2026, par la QA du ticket 026-a
- **Tickets liés** : 021-d, 027-f, 036, 037, 026-a
- **Branche** : `fix/BUG-031-numero-dans-identifiant-whatsapp`

## Étapes pour reproduire
1. Prendre un identifiant `wamid.…` des exemples de Meta (`packages/integrations/src/whatsapp/fixtures/*.json`).
2. Décoder en base64 ce qui suit `wamid.` : par exemple, `HBgLMTY1MDM4Nzk0MzkVAgARGBI…` donne `16503879439`, un numéro complet, en clair.
3. Lire où ces identifiants sont rangés : `ProcessedWebhook.externalId` (`recordWhatsAppEventForWebhook`) et `AuthCodeMessage.waMessageId`.

## Attendu
- `ProcessedWebhook` ne garde pas de numéro (avis du PO du 2026-12-18, `docs/revues/2026-12-18-021-d-points-po.md` : « la table ne garde ni texte ni numéro »).
- `AuthCodeMessage` ne garde « jamais le numéro en clair » (commentaire du schéma).
- Après la suppression d'un client ou d'un compte, il ne reste rien de lui (page « Confidentialité »).

## Obtenu
- `ProcessedWebhook` garde l'identifiant tel quel, sans purge ni lien avec un compte : la ligne survit à la suppression du client et du professionnel.
- `AuthCodeMessage` le garde 24 heures, à côté de l'empreinte du numéro.

Lecture de code et décodage des exemples ; **non reproduit avec un vrai message**. Dans ces exemples, le numéro décodé n'est pas celui du champ `from` (données retouchées par Meta) : à confirmer avec le numéro d'essai.

## Piste
- Ranger une empreinte à clé (HMAC, comme `phoneKey`) au lieu de l'identifiant, dans les deux tables : l'idempotence et la recherche par égalité marchent encore.
- Purger `ProcessedWebhook` dans la tâche quotidienne, après un délai à fixer par l'architecte (au moins la durée pendant laquelle Meta renvoie un événement).
- `Reminder.waMessageId` : pas concerné, il s'efface avec le rendez-vous.

*La piste est tranchée et complétée ci-dessous (« Solution »).*

Test qui doit échouer avant la correction : après `recordWhatsAppEventForWebhook` avec un identifiant des exemples, aucune valeur de `ProcessedWebhook` ne contient l'identifiant d'origine. Pas écrit ici : le 026-a est un ticket de documentation, et la base locale était éteinte.

## Solution (architecte, 2026-12-24)
Les deux : **empreinte à clé** partout où l'identifiant survit au client ou se trouve sans lui, **et purge** de `ProcessedWebhook`. Aucun compte, aucune variable d'environnement et aucune migration.

### Où un identifiant de Meta est gardé
| Endroit | Aujourd'hui | Décision |
|---|---|---|
| `ProcessedWebhook.externalId`, `WHATSAPP` | en clair, sans limite | empreinte de l'`eventId` entier (`wamid…` ou `wamid…:STATUT`), purge à 14 jours |
| `ProcessedWebhook.externalId`, `LIVEKIT` | UUID, sans donnée personnelle | inchangé, même purge à 14 jours |
| `AuthCodeMessage.waMessageId` | en clair, 24 heures | empreinte ; purge existante gardée |
| `UsageEvent.refId`, `WA_AUTH` (`recordWhatsAppAuthCodeSent`) | **en clair, sans limite ; oublié par le constat** ; sans professionnel pour un client, donc jamais effacé | empreinte |
| `UsageEvent.refId`, `WA_UTILITY` | identifiant interne du rappel | inchangé |
| `Reminder.waMessageId` | en clair | **inchangé** : le numéro est déjà dans la fiche `Client` du rendez-vous et les deux s'effacent ensemble. Une empreinte ferait perdre les réponses « J'annule » en attente si la clé changeait |
| Journaux du site et de la tâche | seul le faux client écrit l'identifiant, sans numéro (`wamid.FAKE-…`) | inchangé |
| Journaux de PostgreSQL | sur un doublon, l'erreur d'unicité peut citer la valeur de `externalId` | réglé par l'empreinte |

### Code
- `packages/db/src/whatsapp-message-id.ts` (nouveau) : `hashWhatsAppMessageId(hashKey, id)`, HMAC-SHA-256 en base64url, clé `whatsapp-message-id:${hashKey}` (usage séparé, comme `authCodePhoneKey`).
- L'empreinte est calculée **dans `@rdv/db`**, pour qu'aucun appelant ne puisse ranger l'identifiant en clair : `recordWhatsAppEventForWebhook`, `recordAuthCodeMessage` et `recordWhatsAppAuthCodeSent` reçoivent `hashKey` en paramètre obligatoire. Dans le premier, `Reminder` est cherché par l'identifiant reçu, `AuthCodeMessage` par l'empreinte.
- `hashKey` = `rateLimitHashKey(process.env)` des deux côtés : la route `api/webhooks/whatsapp` (nouvelle dépendance de `handleWhatsAppWebhook`) et `createWhatsAppCodeServices` (dépendance déjà présente). Une clé différente entre les deux ferait perdre l'état des codes.
- `deleteOldProcessedWebhooks(db, now)` : efface les lignes dont `receivedAt` a 14 jours ou plus ; appelée par `runDailyPurge`, qui n'écrit que le nombre. Durée dans une constante de `@rdv/domain`. Pas d'index : petite table, un passage par jour.
- Mettre à jour les commentaires de `schema.prisma` (`ProcessedWebhook`, `AuthCodeMessage`, `UsageEvent.refId`) et de `recordWhatsAppAuthCodeSent` (« aucun numéro n'est gardé » était faux).

**Pourquoi 14 jours** : Meta renvoie un événement pendant 7 jours au plus ([documentation Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/overview), lue le 2026-12-24) ; le double laisse une marge. LiveKit annonce plusieurs essais sans donner de durée ([documentation LiveKit](https://docs.livekit.io/intro/basics/rooms-participants-tracks/webhooks-events/), lue le même jour).

### Données déjà présentes et mise en ligne
- La recette n'a que des identifiants du faux client, sans numéro : rien à convertir. Les anciennes lignes de `ProcessedWebhook` partent avec la purge, celles d'`AuthCodeMessage` en 24 heures.
- Colonnes et types inchangés : l'ancienne version peut tourner pendant la construction. Au pire, à ce moment-là, un événement déjà noté en clair est traité une seconde fois (les règles de statut et de réponse l'absorbent) ou l'état d'un code reste inconnu.
- **À fusionner avant 021-z** : si un vrai message partait avant, il faudrait en plus nettoyer `UsageEvent`.
- Changement ultérieur de `BETTER_AUTH_SECRET` : mêmes effets passagers, rien de perdu dans les rappels.

### Critères d'acceptation
- [x] CA1 : après un webhook signé fait d'un exemple de Meta (statut, bouton, message libre), aucune colonne de `ProcessedWebhook` ne contient l'identifiant d'origine ni sa partie en base64.
- [x] CA2 : après l'envoi d'un code, ni `AuthCodeMessage` ni `UsageEvent` ne contient l'identifiant rendu par WhatsApp.
- [x] CA3 : un événement reçu deux fois, même en même temps, n'a d'effet qu'une fois ; deux statuts différents du même message restent deux événements.
- [x] CA4 : le statut d'un code de connexion arrive toujours à l'écran du code ; les réponses et statuts des rappels marchent comme avant.
- [x] CA5 : la purge efface une ligne de 14 jours, garde une ligne de 13 jours, pour les deux fournisseurs ; le journal ne donne que le nombre.
- [ ] CA6 : aucune migration ; `pnpm check` vert.

### Tests attendus
- `whatsapp-message-id.test.ts` : même entrée et même clé, même empreinte ; autre clé, autre empreinte ; différente d'un HMAC fait avec la clé nue.
- `whatsapp-webhook-handler.int.test.ts` : CA1, **à écrire d'abord et à voir échouer**. `whatsapp-webhook.int.test.ts` et `auth-code-message.int.test.ts` : CA3, CA4.
- `whatsapp-code.int.test.ts` : CA2 et CA4 de bout en bout.
- `daily-purge.test.ts` et un test d'intégration de la suppression : CA5.
- À adapter, car ils cherchent `externalId` ou `refId` par l'identifiant en clair : `client-account`, `attach-proven-phone`, `pro-whatsapp-login`, `phone-proof`, `whatsapp-login` (`*.int.test.ts`) et `index.test.ts` (liste des exports).
- Attention : un contrôle « compte 0 » fait avec l'identifiant en clair passerait toujours ; le faire avec l'empreinte.

## Correction
Solution de l'architecte suivie telle quelle ; aucune migration, seuls les commentaires de `schema.prisma` changent.
- `hashWhatsAppMessageId(hashKey, id)` : empreinte calculée dans `@rdv/db`. `hashKey` est le deuxième paramètre, obligatoire, de `recordWhatsAppEventForWebhook`, `recordAuthCodeMessage` et `recordWhatsAppAuthCodeSent`.
- La route du webhook lit la clé après la signature seulement, comme la base : une requête non signée reçoit toujours 401.
- `deleteOldProcessedWebhooks`, appelée par `runDailyPurge` ; durée `PROCESSED_WEBHOOK_RETENTION_MS` (14 jours) dans `@rdv/domain`.
- `hashWhatsAppMessageId` est exportée par `@rdv/db` : les tests d'`apps/web` cherchent les lignes par l'empreinte.

## Tests
Résultats du 24/12/2026 (détail des cas : `docs/tests.md`, 7.67).
- Test reproducteur (CA1) écrit d'abord : 3 échecs avant la correction, vert après. Contre-épreuves : `refId` en clair → 3 échecs ; `waMessageId` en clair → 5 ; purge à 13 jours → 2.
- Mise en forme, lint, types : verts. Racine 94, `domain` 580, `i18n` 219, `integrations` 166, `db` 341, `web` 1325, `jobs` 56 : tous passés. Build vert.
- **CA6 non coché : `pnpm check` n'a jamais été vert d'une traite sur ce poste.** Deux passes, deux échecs, sur les six mêmes fichiers d'`apps/web` (`free-slots-loader`, `account-services`, `profile-services`, `theme-services`, `request-professional`, `livekit-webhook-handler`) : leurs tests passent, mais leur `afterAll` (suppression de la base jetable) dépasse 10 s. Rejoués seuls puis avec tout le paquet `web`, ils sont verts. `apps/web` n'a pas le `hookTimeout` de 60 s de `packages/db` et `apps/jobs` ; non corrigé ici (hors périmètre). `jobs` et le build, que `pnpm check` n'a pas atteints, ont été lancés à part.
- E2e liés (sept fichiers, port 3131), trois passes de la sélection entière : 381 passés et **4 échecs** ; 385 passés, 0 échec ; 379 passés et **6 échecs** (11 sautés à chaque fois). `compte-client-connexion` seul, deux fois : 53 passés, 0 échec. Les tests en échec changent d'une passe à l'autre et sont groupés. Dans les traces de la dernière passe, des clics restent bloqués 30 s dans le navigateur avant tout envoi, ou le bouton reste sur « Envoi du code… » : cela fait penser à un poste saturé, **sans que ce soit prouvé**. Traces de la première passe perdues ; non rejoué sur `develop`.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web test whatsapp` ; `pnpm --filter @rdv/db test whatsapp auth-code-message processed-webhook client-account` ; `pnpm --filter @rdv/jobs test daily-purge`.
- Sur l'appareil de test : rien de visible. Vrai message de Meta : non vérifié (021-z).

## Points d'attention pour la revue
- La CI doit trancher sur les e2e ; si `compte-client-connexion` ou `numero-sans-whatsapp` y échoue, rejouer sur `develop`.
- `docs/architecture.md` (5.2) ne parle pas encore de l'empreinte ni des 14 jours : à compléter par l'architecte.

## Fichiers modifiés
- `packages/db` : `src/whatsapp-message-id.ts` et `src/processed-webhook.ts` (nouveaux), `src/whatsapp-webhook.ts`, `src/auth-code-message.ts`, `src/client-account.ts`, `src/index.ts`, `prisma/schema.prisma` (commentaires), et leurs tests.
- `packages/domain` : `src/webhooks/processed-webhook.ts` (nouveau), `src/index.ts`.
- `apps/web` : `api/webhooks/whatsapp/route.ts`, `whatsapp-webhook-handler.ts`, `whatsapp-code-services.ts`, et six fichiers de tests d'intégration.
- `apps/jobs` : `daily-purge.ts`, et deux fichiers de tests.
- `docs/tests.md` (7.67).

## Revue + QA (JJ/MM/AAAA)
