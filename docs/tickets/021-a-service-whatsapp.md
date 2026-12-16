# Ticket 021-a — Service WhatsApp : interface, faux et signature des webhooks

- **Statut** : en revue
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

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
