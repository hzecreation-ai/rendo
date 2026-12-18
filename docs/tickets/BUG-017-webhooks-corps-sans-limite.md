# BUG-017 — Les webhooks WhatsApp et LiveKit lisent le corps en entier, sans borne de taille, avant la signature

- **Statut** : en revue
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
Faite le 18/12/2026 (branche `fix/BUG-017-webhooks-corps-sans-limite`).

- **Lecture bornée commune** : `apps/web/src/server/read-limited-body.ts` (`readLimitedBody(request, maxBytes)`). Refus immédiat si `Content-Length` annonce plus que la borne (rien n'est lu) ; sinon lecture du flux en comptant les octets, arrêt et annulation du flux dès le dépassement (envoi « chunked » sans `Content-Length`, ou longueur annoncée fausse). Rend les **octets** reçus.
- **Bornes** : 1 Mio pour WhatsApp (`WHATSAPP_WEBHOOK_MAX_BODY_BYTES`), 64 Kio pour LiveKit (`LIVEKIT_WEBHOOK_MAX_BODY_BYTES` ; un événement pèse environ 1 Ko). Au-delà : **413** sans cache, journal « Webhook … refusé » avec `reason: "BODY_TOO_LARGE"`, avant signature et base.
- **Signature WhatsApp sur les octets reçus** (point mineur de la QA du 021-d) : la route passe les octets à `handleWhatsAppWebhook` (qui accepte `string | Uint8Array`) ; décodage UTF-8 **strict** ensuite (`fatal: true`) : un corps signé qui n'est pas de l'UTF-8 valide donne 400, jamais « réparé ». Une BOM en tête ne fait plus refuser un envoi juste.
- **Base ouverte après la signature** (point mineur de la QA du 021-d) : dans les deux routes, `db` est un accesseur (`get db()`) qui n'appelle `getDb()` qu'au premier usage, après la signature. Sans `DATABASE_URL`, un envoi non signé reçoit 401 et non 500.
- **LiveKit** : la signature reste calculée sur le texte décodé (`parseLiveKitWebhook` de `@rdv/integrations` prend une chaîne, comme le SDK officiel) ; non changé, hors du périmètre.

Contre-épreuves (chaque fois annulée, `git diff` vide ensuite) :
- Borne retirée dans les deux routes → 7 tests rouges (dont le reproducteur : `expected 200 to be 413`). Avec un flux sans fin, le processus de test tombait faute de mémoire : c'est le défaut lui-même ; les flux de test sont désormais limités à 100 morceaux pour qu'un échec reste une assertion.
- `getDb()` appelé avant la signature (deux routes) → 10 tests rouges, dont les deux « 401, la base n'est jamais ouverte ».
- Signature calculée sur le texte décodé (WhatsApp) → 2 tests rouges (BOM, UTF-8 invalide).
- Contrôle de `Content-Length` retiré → 3 tests rouges (flux lu alors qu'il ne devait pas l'être).
- Décodage non strict → 1 test rouge (UTF-8 invalide accepté).

## Tests
- Reproducteur **réactivé** : `apps/web/src/app/api/webhooks/whatsapp/route.test.ts`, « BUG-017 : corps de plus de 1 Mio refusé (413), même bien signé » (vérifie aussi que la base n'est pas ouverte).
- Ajoutés, route WhatsApp : 1 Mio + 1 octet → 413 ; exactement 1 Mio signé → 200 ; `Content-Length` de 2 Mio → 413 sans lire le flux ; envoi par morceaux sans `Content-Length` → 413, lecture arrêtée au 17ᵉ morceau de 64 Kio ; BOM en tête signée → 200 ; UTF-8 invalide signé → 400 ; signature fausse sans base → 401, `getDb` jamais appelé (`getDb` remplacé dans ce fichier par une fonction qui échoue).
- Ajoutés, route LiveKit (nouveau `apps/web/src/app/api/webhooks/livekit/route.test.ts`) : 64 Kio + 1 → 413 ; exactement 64 Kio signé → 200 ; `Content-Length` trop grand → 413 sans lecture ; par morceaux → 413 au 5ᵉ morceau de 16 Kio ; signature fausse et clés absentes → 401 sans ouvrir la base.
- Ajoutés, lecture bornée (`apps/web/src/server/read-limited-body.test.ts`, 7 tests) : octets rendus tels quels (BOM, octet invalide), borne exacte acceptée, un octet de trop refusé, `Content-Length` trop grand sans lecture, morceaux au-delà arrêtés tôt, morceaux sous la borne réassemblés, corps vide.
- Suite complète `pnpm check` (18/12/2026, base partagée 5433) : verte ; racine 71, i18n 145, domain 488, integrations 130, db 240, web 616, jobs 40, soit **1 730 tests, 0 échec, 0 ignoré** ; build vert (`/api/webhooks/whatsapp` et `/api/webhooks/livekit` présentes). Pas d'e2e (rien de visible).

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web test whatsapp/route` et `livekit`.
- Sur l'appareil de test : sans objet.

## Fichiers modifiés
- `apps/web/src/server/read-limited-body.ts` (nouveau) et `read-limited-body.test.ts` (nouveau)
- `apps/web/src/app/api/webhooks/whatsapp/route.ts` et `route.test.ts`
- `apps/web/src/app/api/webhooks/livekit/route.ts` et `route.test.ts` (nouveau)
- `apps/web/src/server/whatsapp/whatsapp-webhook-handler.ts` (corps en octets, décodage strict)

### Points d'attention pour la revue
- Bornes choisies : 1 Mio (WhatsApp) et 64 Kio (LiveKit, pris dans « quelques dizaines de Ko »). À confirmer au 021-z avec de vrais envois de Meta.
- Le relais `proxy.ts` n'est pas modifié : la borne vit dans les routes.
- Point mineur de la QA du 021-d **non traité** ici (hors du sujet) : un événement qui échoue toujours bloque les suivants de la même requête.
- Non vérifié : gros envoi réel sur Render (la plateforme ou Next.js pourraient déjà couper avant) ; vrai webhook de Meta et de LiveKit (021-z).

## Revue + QA (JJ/MM/AAAA)
