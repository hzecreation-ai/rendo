# Ticket 021-a — Service WhatsApp : interface, faux et signature des webhooks

- **Statut** : terminé — fusionné dans develop (2026-12-16, PR #39)
- **Taille** : S
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : 021
- **Dépendances** : 001
- **Besoins** : périmètre point 4 ; architecture parties 4 (`integrations`), 8.1, 9.3, 11 (services externes) ; ADR 004
- **Recette PO** : sans objet
- **Branche** : `feature/021-a-service-whatsapp`

## Besoin (porteur)
« WhatsApp : en direct avec Meta, sans intermédiaire » (décision 17.4). Le travail ne doit pas attendre l'ouverture des comptes Meta.

## Objectif
`packages/integrations` contient un client WhatsApp Cloud API derrière une interface, et un faux qui le remplace partout en local, en test et en recette. Aucun appel réel n'est fait dans ce ticket.

## Critères d'acceptation
- [x] CA1 : interface `WhatsAppClient` : envoyer un modèle (nom, langue, variables du corps, variable du bouton lien) et recevoir l'identifiant du message ; erreurs typées (numéro sans WhatsApp, limite atteinte, refus, panne).
- [x] CA2 : implémentation réelle écrite d'après la documentation officielle de Meta (version de l'API et date de vérification notées en commentaire et dans « Réalisation ») ; délai d'attente ; jamais appelée en test.
- [x] CA3 : faux : garde les messages envoyés (pour les tests), écrit dans le journal un résumé avec numéro masqué, peut simuler chaque erreur.
- [x] CA4 : fonction de vérification de la signature `X-Hub-Signature-256` des webhooks (clé secrète de l'appli) ; tests : signature juste acceptée, fausse ou absente refusée.
- [x] CA5 : fonction de lecture d'un webhook en événements typés : réponse par bouton (`button.payload`, `context.id`), statut de livraison (`sent`, `delivered`, `read`, `failed`), message libre ; exemples de charges tirés de la documentation officielle, rejoués en test.
- [x] CA6 : `integrations` ne dépend que de `domain` (règle ESLint) ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : délai dépassé
- [x] États vide, chargement, erreur : chaque erreur typée
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : variables en arabe, nom très long
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun.

## Hors périmètre
- Envoi planifié (021-c), route de webhook (021-d), branchement réel (021-z).

## Questions au porteur
Aucune.

## Décisions

## Réalisation (développeur, 16/12/2026)

Tout est dans `packages/integrations/src/whatsapp/`, exporté par `packages/integrations/src/index.ts`. Aucune dépendance ajoutée (`fetch` et `node:crypto` de Node), aucun appel réseau réel, aucune clé.

- **CA1** : `WhatsAppClient.sendTemplate({ to, templateName, language, bodyVariables, urlButton? })` rend `{ messageId }`. Variables du corps par position (liste) ou par nom (objet), selon la déclaration du modèle chez Meta. Bouton lien : `{ index, value }`, l'index compte **tous** les boutons du modèle (dans `rappel_visio`, « Rejoindre la visio » est le n° 2). Erreur typée `WhatsAppSendError` : `kind` = `NOT_ON_WHATSAPP`, `RATE_LIMITED`, `REJECTED` ou `UNAVAILABLE`, plus `metaCode`, `isTimeout` et `isRetryable` (vrai pour limite et panne).
- **CA2** : `CloudApiWhatsAppClient`, écrit d'après la documentation officielle de Meta **lue le 2026-12-16**, **API Graph v27.0** (la plus récente du journal des versions de Meta ce jour-là ; constante `WHATSAPP_GRAPH_API_VERSION`). Pages lues : modèles utilitaires (syntaxe d'envoi et réponse), envoi de messages, composants (bouton lien, valeur encodée), codes d'erreur. Délai d'attente 10 s par défaut (`AbortSignal.timeout`), dépassé → `UNAVAILABLE` avec `isTimeout`. Codes de Meta classés : 131026 → sans WhatsApp ; 4, 80007, 130429, 131048, 131056, 131064 → limite ; 1, 2, 131000, 131016, 133004 → panne ; tout autre code → refus ; sans code : HTTP 429 → limite, 5xx → panne. Le message d'erreur ne recopie jamais le texte de Meta (il peut citer le numéro) ni le jeton. Tests avec une fausse fonction `fetch` passée au constructeur : le vrai réseau n'est jamais touché.
- **CA3** : `FakeWhatsAppClient` garde les envois (`sentMessages`, `lastMessageTo`), rend `wamid.FAKE-1`, `-2`…, écrit `[WhatsApp factice] modèle rappel_sur_place (fr) à +2126••••78 : wamid.FAKE-1` (ni variables, ni jeton du lien, numéro masqué par `maskPhoneNumber` du domaine). Chaque erreur se simule à chaque envoi (`failWith`) ou pour le prochain seulement (`failNextSendWith`, empilable).
- **CA4** : `isValidWhatsAppSignature(corpsBrut, entête, cléSecrète)` (HMAC-SHA256 du corps brut, comparaison à temps constant) ; refuse signature absente, vide, sans `sha256=`, tronquée, non hexadécimale, faite avec une autre clé, corps modifié, et tout quand la clé est vide. `signWhatsAppWebhookBody` sert aux tests et aux faux webhooks de la recette. Valeur de référence du test calculée hors du code par `openssl`.
- **CA5** : `parseWhatsAppWebhook(charge)` → liste d'événements aux noms de `WebhookEventKind` du schéma : `BUTTON_REPLY` (`payload`, `text`, `contextMessageId` = `context.id`), `STATUS` (`SENT`, `DELIVERED`, `READ`, `FAILED`, codes d'erreur), `INBOUND_TEXT` (identifiant et type seulement, **jamais le texte**, décision du PO). Chaque événement porte un `eventId` pour l'idempotence (`ProcessedWebhook.externalId`) : identifiant du message, ou `<messageId>:<statut>` pour un statut. Ne lève jamais d'erreur ; élément incomplet ou statut hors liste ignoré. Exemples officiels recopiés tels quels de la documentation (pages « button », « status », « text ») dans `fixtures/` et rejoués.
- **CA6** : `integrations` n'importe que `@rdv/domain` (type `Locale`, `maskPhoneNumber`) ; la règle ESLint existante passe.
- En plus, petit et utile au 021-c : `createWhatsAppClient({ mode, accessToken, phoneNumberId })` choisit le faux (`WHATSAPP_MODE` absent ou `fake`) ou le vrai (`real`, exige jeton et identifiant du numéro) ; toute autre valeur est refusée. Le paquet ne lit pas l'environnement : l'appli passe les valeurs. Test : en `fake`, même avec des clés, aucun appel réseau.

### Fichiers modifiés
- `packages/integrations/src/index.ts` (exports)
- `packages/integrations/src/whatsapp/whatsapp-client.ts` (interface, erreurs)
- `packages/integrations/src/whatsapp/cloud-api-whatsapp-client.ts` (+ `.test.ts`)
- `packages/integrations/src/whatsapp/fake-whatsapp-client.ts` (+ `.test.ts`)
- `packages/integrations/src/whatsapp/create-whatsapp-client.ts` (+ `.test.ts`)
- `packages/integrations/src/whatsapp/webhook-signature.ts` (+ `.test.ts`)
- `packages/integrations/src/whatsapp/webhook-events.ts` (+ `.test.ts`)
- `packages/integrations/src/whatsapp/fixtures/*.json` (7 exemples officiels de Meta)
- `docs/deploiement.md` (ligne `WHATSAPP_MODE` dans les variables de la recette)

### Comment tester
- `pnpm --filter @rdv/integrations test` (82 tests du paquet, dont 74 nouveaux pour WhatsApp).
- `pnpm check` : vert le 16/12/2026 (domain 416, i18n 104, integrations 82, db 148, web 340, plus les 55 tests des outils ; lint, types, build). Pas de test de bout en bout : rien de visible.

### Conditions de vérification
- Hors ligne / réseau lent : réseau coupé → `UNAVAILABLE` ; délai dépassé (simulé à 20 ms) → `UNAVAILABLE` avec `isTimeout`. Testé.
- Chaque erreur typée : simulée par le faux et produite par le vrai client à partir des codes de Meta. Testé.
- Valeurs extrêmes : variables en arabe et nom très long (379 caractères) gardés tels quels par le faux et dans le corps envoyé ; corps en arabe pour la signature. Testé.
- Thème, police agrandie, petit écran, usage réel : sans objet (rien de visible).

### Points d'attention pour la revue
- **Charge des boutons** : les pages de Meta lues ne montrent pas comment donner une charge propre (`CONFIRM`/`CANCEL`) aux boutons « réponse rapide » à l'envoi ; sans elle, `button.payload` vaut le libellé du bouton (exemple officiel). Le 021-d devra donc reconnaître le libellé en fr et en ar, ou le 021-z vérifier la syntaxe de la charge dans la documentation et l'ajouter à `WhatsAppTemplateMessage`.
- **Statut `read`** : la page officielle des statuts n'a pas d'exemple `read` ; le test reprend l'exemple `sent` officiel avec le statut changé.
- **Numéro absent** : depuis les noms d'utilisateur WhatsApp, une charge peut n'avoir que `from_user_id` (exemples officiels) ; `fromPhoneE164` est donc facultatif. Le lien d'une réponse au rappel se fait par `context.id`, pas par le numéro.
- Le classement des codes d'erreur suit la page de Meta du 2026-12-16 ; à revoir au 021-z avec les vrais retours (en particulier 131026, qui peut aussi arriver plus tard par un statut `failed`).
- Variable d'environnement nouvelle : `WHATSAPP_MODE` (rôle ci-dessus), notée dans `docs/deploiement.md` ; **non ajoutée à `.env.example`** (à faire par le porteur ou au 021-c). Les quatre autres (`WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`) y figuraient déjà.
- Fichier partagé avec le 021-b : `packages/integrations/src/index.ts` seulement si le 021-b y ajoute aussi des exports (ajout en fin de fichier, conflit simple à résoudre).

## Revue + QA (16/12/2026)

**Verdict : vert**. Service WhatsApp conforme aux six critères ; signature, masquage et mode par défaut solides et prouvés par contre-épreuve ; une petite correction faite par la QA (horodatage hors limites).

### Suite complète
- Commande (décision 43) : `pnpm install --frozen-lockfile` puis `pnpm check` ; pas de test de bout en bout (rien de visible).
- Résultat : vert, avant et après la correction de la QA. Outils 55, i18n 104, domain 416, integrations 82 (dont 74 pour WhatsApp), db 148, web 340 ; format, lint, types, build réussis ; 0 échec.

### Critères d'acceptation
- CA1 : ✅ lecture de `whatsapp-client.ts` : `sendTemplate` → `{ messageId }` ; `WhatsAppSendError` à quatre `kind`, `metaCode`, `isTimeout`, `isRetryable` (limite et panne seulement).
- CA2 : ✅ `CloudApiWhatsAppClient` : version `v27.0` et date de lecture (2026-12-16) en commentaire et dans « Réalisation » ; délai 10 s (`AbortSignal.timeout`) ; testé uniquement avec une fausse fonction `fetch` passée au constructeur ; aucun test n'atteint le vrai réseau. Le corps envoyé (variables par position ou `parameter_name`, bouton `sub_type: "url"` avec `index` en texte et valeur encodée, `language.code`) et le classement des codes correspondent aux pages citées tel que le développeur les résume ; les pages elles-mêmes n'ont pas été relues (consigne : rien télécharger).
- CA3 : ✅ faux : `sentMessages`, `lastMessageTo`, `wamid.FAKE-n`, journal `[WhatsApp factice] … à +2126••••78 : …` sans variables ni jeton du lien ; chaque erreur simulable (`failWith`, `failNextSendWith` empilable).
- CA4 : ✅ HMAC-SHA256 du corps brut (texte ou octets), `timingSafeEqual` sur deux tampons de 32 octets (longueur garantie par l'expression `^[0-9a-f]{64}$` avant la comparaison, donc jamais d'exception) ; refus d'une clé vide, d'un en-tête absent, vide, sans `sha256=`, `sha1=`, tronqué, trop long, non hexadécimal, d'une autre clé, d'un corps modifié d'un espace ; valeur de référence calculée hors du code. Aucun contournement trouvé.
- CA5 : ✅ `parseWhatsAppWebhook` : bouton (`payload`, `text`, `context.id`), statuts `sent`/`delivered`/`read`/`failed` (codes d'erreur), message libre réduit à identifiant + type + expéditeur (le texte n'est jamais lu ni recopié) ; 7 exemples officiels rejoués ; ne lève jamais (undefined, null, texte, tableau, autre `object`, autre `field`, éléments incomplets). Identifiant de déduplication : `messageId` pour un message reçu, `<messageId>:<STATUT>` pour un statut (pas de collision entre les deux, un statut répété par Meta est bien reconnu).
- CA6 : ✅ `integrations` n'importe que `@rdv/domain` (`Locale`, `maskPhoneNumber`) et `node:crypto` ; aucune dépendance ajoutée ; lint vert.
- En plus : `createWhatsAppClient` : absent ou vide → faux ; `fake` → faux sans aucun appel à `fetch`, même avec des clés ; `real` sans jeton ou sans identifiant → refus ; valeur inconnue (`REAL`, `vrai`) → refus.

### Conditions de vérification
- Hors ligne / réseau lent : ✅ réseau coupé → `UNAVAILABLE` ; délai dépassé (20 ms) → `UNAVAILABLE` + `isTimeout`.
- États d'erreur : ✅ chaque erreur typée, côté faux et côté vrai client (codes de Meta et statuts HTTP sans code).
- Valeurs extrêmes : ✅ variables en arabe, nom de 379 caractères, corps arabe signé ; horodatage démesuré (ajouté par la QA).
- Thème, police agrandie, petit écran, usage réel : sans objet (rien de visible).

### Revue de code
Bloquant :
- (aucun)

Important (pour les tickets suivants, pas pour celui-ci) :
- 021-c : un délai dépassé (`isTimeout`) ou une réponse 200 illisible sont classés `UNAVAILABLE`, donc `isRetryable`, alors que Meta a pu accepter le message. Un réessai aveugle peut envoyer **deux rappels** au client. Le 021-c doit en tenir compte (par ex. pas de réessai automatique d'un rappel après un délai dépassé, ou un seul réessai tardif tracé).
- 021-d : `isValidWhatsAppSignature` doit recevoir le corps **brut** (`await request.text()` ou `arrayBuffer()`), lu avant tout `JSON.parse` ; c'est écrit en tête du fichier, à rappeler dans le ticket 021-d.
- Charge des boutons (déjà relevé par le développeur) : sans charge déclarée à l'envoi, `payload` = libellé ; à trancher au 021-d / 021-z.

Mineur :
- `fake-whatsapp-client.ts` : `sentMessages` grandit sans limite dans un processus qui dure (recette) et garde en mémoire les jetons de lien. Volume de la recette faible : acceptable ; à plafonner si le faux sert longtemps en recette.
- `cloud-api-whatsapp-client.test.ts` : les codes 1, 131064 et 133004 sont classés mais pas dans le tableau de test (les autres le sont).
- `create-whatsapp-client.ts` : le message d'erreur recopie la valeur de `WHATSAPP_MODE` ; sans risque (ce n'est pas un secret), noté pour mémoire.
- `WHATSAPP_MODE` absent de `.env.example` (signalé par le développeur ; la QA n'y touche pas).

Sécurité et vie privée : aucun jeton, clé, numéro complet, variable de message ni jeton de lien dans un journal ou un message d'erreur (le texte de Meta n'est jamais recopié ; la cause d'une coupure réseau est l'erreur de `fetch`, qui ne contient pas l'en-tête `Authorization`).

### Petites corrections faites par la QA (commit séparé)
- `webhook-events.ts`, `readTimestamp` : un horodatage de plus de 13 chiffres donnait une `Invalid Date` (qui aurait fait échouer l'écriture en base au 021-d) au lieu d'être ignoré comme un horodatage illisible ; une ligne de garde ajoutée.

### Tests ajoutés par la QA
- « élément incomplet (sans identifiant, horodatage illisible ou hors limites) » : cas `timestamp: "99999999999999"` ajouté (ignoré, les autres gardés).

### Contre-épreuves
- `timingSafeEqual(...)` remplacé par `return true` → 2 échecs (« corps modifié », « autre clé ») ; annulée.
- Refus de la clé vide retiré → « refuse tout quand la clé secrète manque » échoue ; annulée.
- Contrôle `^[0-9a-f]{64}$` retiré → 3 échecs (tronquée, trop longue, non hexadécimale) ; annulée.
- `maskPhoneNumber(message.to)` remplacé par le numéro entier → 2 échecs du faux ; annulée.
- Mode vide → `real` → « sans réglage, c'est le faux » échoue ; annulée.
- Garde de la date invalide retirée → le test ajouté échoue ; annulée.
- `git diff` vide après chaque contre-épreuve.

### Non vérifié
- Pages de la documentation de Meta (version v27.0, codes d'erreur, syntaxe des boutons) : non relues, consigne de ne rien télécharger ; la cohérence est vérifiée avec ce que le développeur en cite. À revérifier au 021-z avec un vrai envoi.
- Aucun envoi réel ni webhook réel de Meta (comptes pas encore ouverts) : 021-z.
- Pas d'essai sur appareil : sans objet (rien de visible).

## Recette PO (JJ/MM/AAAA)

## PR
