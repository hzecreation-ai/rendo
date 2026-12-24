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

Test qui doit échouer avant la correction : après `recordWhatsAppEventForWebhook` avec un identifiant des exemples, aucune valeur de `ProcessedWebhook` ne contient l'identifiant d'origine. Pas écrit ici : le 026-a est un ticket de documentation, et la base locale était éteinte.

## Correction

## Tests

## Comment tester
- Test ciblé :
- Sur l'appareil de test :

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
