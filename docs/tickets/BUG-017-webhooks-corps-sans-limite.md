# BUG-017 — Les webhooks WhatsApp et LiveKit lisent le corps en entier, sans borne de taille, avant la signature

- **Statut** : à corriger
- **Gravité** : majeure (sécurité : un envoi énorme et non signé peut saturer la mémoire du serveur)
- **Trouvé le** : 18/12/2026, par la QA du ticket 021-d (déjà relevé, sans fiche, à la QA du 022-b)
- **Tickets liés** : 021-d, 022-b, 021-z
- **Branche** : `fix/BUG-017-webhooks-corps-sans-limite`

## Étapes pour reproduire
1. Envoyer un `POST` de plusieurs centaines de Mo sur `/api/webhooks/whatsapp` (ou `/api/webhooks/livekit`), sans signature.
2. La route appelle `request.text()` : tout le corps est chargé en mémoire avant que la signature soit regardée.
3. Le relais (`proxy.ts`) ne couvre pas `/api/webhooks/…`, donc la borne de 10 Mo de Next.js (`proxyClientMaxBodySize`) ne s'applique pas non plus.

## Attendu
Un corps plus grand qu'une borne raisonnable (proposition : 1 Mio pour WhatsApp ; quelques dizaines de Ko pour LiveKit) est refusé par un 413, sans être lu en entier, avant toute vérification de signature et toute base.

## Obtenu
Lecture de code, et test reproducteur : un corps signé de 2 Mio donne 200 (`expected 200 to be 413`). Non reproduit sur la recette (pas d'envoi de gros volume sur Render).

## Piste
- Dans les deux routes : refuser d'abord sur `Content-Length` s'il dépasse la borne, puis lire le flux (`request.body`) en comptant les octets et en s'arrêtant au-delà (un envoi « chunked » n'a pas de `Content-Length`).
- Calculer la signature sur les **octets** lus (`Uint8Array`, accepté par `isValidWhatsAppSignature`), puis décoder en UTF-8 pour `JSON.parse` : on évite au passage que le décodage de `request.text()` retire une BOM ou remplace des octets invalides.
- Une petite fonction commune dans `apps/web/src/server/` pour les deux routes.

## Correction

## Tests
- Reproducteur désactivé : `apps/web/src/app/api/webhooks/whatsapp/route.test.ts`, `it.skip("BUG-017 : corps de plus de 1 Mio refusé (413), même bien signé")` — à activer.
- À ajouter : le même pour LiveKit ; corps sans `Content-Length` au-delà de la borne → 413 ; corps juste sous la borne → traité normalement.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web test whatsapp/route` et `livekit`.
- Sur l'appareil de test : sans objet.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
