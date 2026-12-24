# BUG-031 — L'identifiant d'un message WhatsApp contient le numéro, et il est gardé sans limite

- **Statut** : à corriger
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
- [ ] CA1 : après un webhook signé fait d'un exemple de Meta (statut, bouton, message libre), aucune colonne de `ProcessedWebhook` ne contient l'identifiant d'origine ni sa partie en base64.
- [ ] CA2 : après l'envoi d'un code, ni `AuthCodeMessage` ni `UsageEvent` ne contient l'identifiant rendu par WhatsApp.
- [ ] CA3 : un événement reçu deux fois, même en même temps, n'a d'effet qu'une fois ; deux statuts différents du même message restent deux événements.
- [ ] CA4 : le statut d'un code de connexion arrive toujours à l'écran du code ; les réponses et statuts des rappels marchent comme avant.
- [ ] CA5 : la purge efface une ligne de 14 jours, garde une ligne de 13 jours, pour les deux fournisseurs ; le journal ne donne que le nombre.
- [ ] CA6 : aucune migration ; `pnpm check` vert.

### Tests attendus
- `whatsapp-message-id.test.ts` : même entrée et même clé, même empreinte ; autre clé, autre empreinte ; différente d'un HMAC fait avec la clé nue.
- `whatsapp-webhook-handler.int.test.ts` : CA1, **à écrire d'abord et à voir échouer**. `whatsapp-webhook.int.test.ts` et `auth-code-message.int.test.ts` : CA3, CA4.
- `whatsapp-code.int.test.ts` : CA2 et CA4 de bout en bout.
- `daily-purge.test.ts` et un test d'intégration de la suppression : CA5.
- À adapter, car ils cherchent `externalId` ou `refId` par l'identifiant en clair : `client-account`, `attach-proven-phone`, `pro-whatsapp-login`, `phone-proof`, `whatsapp-login` (`*.int.test.ts`) et `index.test.ts` (liste des exports).
- Attention : un contrôle « compte 0 » fait avec l'identifiant en clair passerait toujours ; le faire avec l'empreinte.

## Correction

## Tests

## Comment tester
- Test ciblé :
- Sur l'appareil de test :

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
