# BUG-055 — Plus aucun code WhatsApp ne part si la première demande après un démarrage vient d'une personne connectée

- **Statut** : revue + QA verte, à fusionner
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
`apps/web/src/auth-code/whatsapp-code.int.test.ts` et `apps/web/src/auth/attach-proven-email.int.test.ts` : instance utilisée par une autre copie du module ; rouge avant, vert après.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web test whatsapp-code`
- Sur l'appareil de test : à voir quand WhatsApp sera allumé.

## Revue + QA (28/12/2026)

**Verdict : vert.** Aucune remarque sur le code.

- **Panne confirmée**, serveur construit et neuf, première demande par une personne connectée sur `/pro` : « Le code n'a pas pu être envoyé », aucun message parti. Avec le correctif, même déroulé : le code part.
- **Ajout d'une adresse e-mail : même panne, reproduite.** L'écran répondait à tort « Cette adresse est déjà utilisée par un autre compte ». Avec le correctif, le code part.
- **Entrée par e-mail** : jamais touchée ; session bien ouverte dans les deux cas.
- **Aucun mélange de codes** : chaque demande a son propre contexte, commun ou non. Vingt numéros puis dix adresses en même temps, par les deux copies du module : chaque code n'ouvre que son compte. Six entrées simultanées dans le navigateur : réussies.
- **Autres variables de module** : aucune autre panne de ce genre. Limites d'essais en base ; e-mail, WhatsApp, visio, notifications et base déjà communs au processus ; réglages relus à chaque demande. Restent des témoins « déjà signalé » : au pire, une ligne de journal en double.
- **Tests** : `pnpm check` vert, 3 572 réussis. Ajoutés : demandes simultanées par WhatsApp ; ajout d'adresse par une autre copie, demandes simultanées.
- **Contre-épreuve**, annulée, `git diff` vide : sans le correctif, les trois tests échouent.
- **Non vérifié** : retour réel de Google après une instance ouverte par le relais (code relu) ; appareil de test ; vrai WhatsApp.
