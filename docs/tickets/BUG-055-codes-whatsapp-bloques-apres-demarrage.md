# BUG-055 — Plus aucun code WhatsApp ne part si la première demande après un démarrage vient d'une personne connectée

- **Statut** : en revue
- **Gravité** : majeure
- **Trouvé le** : 28/12/2026, par le développeur du 059-k
- **Tickets liés** : 021-e, 040, 057, 059-k
- **Branche** : `fix/BUG-055-codes-whatsapp-bloques`

## Étapes pour reproduire
1. Démarrer un serveur neuf, WhatsApp allumé.
2. Première demande : une personne déjà connectée ouvre `/pro`.
3. Demander ensuite un code de connexion par WhatsApp.

## Attendu
Le code part.

## Obtenu
« Le code n'a pas pu être envoyé », pour tout le monde, jusqu'au redémarrage suivant. Reproduit sur un serveur neuf.

## Piste
Le relais (`proxy.ts`) et les pages partagent l'instance de Better Auth, mais chacun a sa copie de `auth.ts`, donc sa propre variable pour recevoir le code. Le code de preuve d'une adresse e-mail ajoutée au compte passe par le même mécanisme (lecture de code, non reproduit).

## Correction
`apps/web/src/auth/auth.ts` : les deux variables sont communes à tout le processus, comme l'instance. Rien d'autre ne change.

## Tests
`apps/web/src/auth-code/whatsapp-code.int.test.ts` : instance utilisée par une autre copie du module ; rouge avant, vert après.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web test whatsapp-code`
- Sur l'appareil de test : à voir quand WhatsApp sera allumé.
