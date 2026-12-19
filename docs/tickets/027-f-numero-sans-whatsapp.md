# Ticket 027-f — Numéro sans WhatsApp signalé après l'envoi du code

- **Statut** : en revue
- **Taille** : S
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : 027-a (écran du code commun, envoi par `WhatsAppClient`) ; 021-d (webhook WhatsApp) ; maquette C6 validée (encadré 4g) ; textes fixés par le PO
- **Besoins** : décision 17.7 (code sur WhatsApp, jamais de SMS) ; architecture parties 8.1, 9.3 ; avis de l'architecte `docs/revues/2026-12-19-maquettes-etape-9-architecte.md`, partie 2
- **Recette PO** : requise (texte de l'encadré 4g)
- **Branche** : `feature/027-f-numero-sans-whatsapp`

## Besoin (porteur)
« Ni mot de passe ni SMS » (décision 17.7). Un client ou un professionnel qui tape un numéro sans WhatsApp doit le savoir vite et se voir proposer l'e-mail, au lieu d'attendre un code qui n'arrivera jamais.

## Objectif
Quand Meta signale, quelques secondes après l'envoi, que le code n'a pas pu être remis parce que le numéro n'a pas WhatsApp (code 131026), l'écran du code l'affiche (encadré 4g) et propose l'e-mail. Le cas où Meta refuse tout de suite est déjà traité par 027-a.

## Critères d'acceptation
- [ ] CA1 : table `AuthCodeMessage` (`id`, `waMessageId` unique, `phoneKey` = empreinte HMAC du numéro comme `rateLimitKey`, `status`, `errorCode`, `createdAt`, `expiresAt` = 24 h) ; aucun numéro en clair ; ligne écrite à chaque code accepté par Meta.
- [ ] CA2 : webhook : un statut dont le message n'est pas un rappel est cherché dans `AuthCodeMessage` (`recordWhatsAppEventForWebhook`) et met à jour son état ; le reste du webhook ne change pas ; idempotent.
- [ ] CA3 : écran du code (composant commun de 027-a) : avec JavaScript, état demandé toutes les 3 s pendant 30 s au plus par une action serveur qui reçoit l'`id` opaque et ne rend que l'état ; arrêt dès `DELIVERED`, `READ` ou `FAILED`. `FAILED` + 131026 → encadré 4g ; autre échec → « envoi impossible ».
- [ ] CA4 : « Recevoir un nouveau code » : si le dernier code de ce numéro a échoué en 131026 dans les 24 h, encadré 4g **sans nouvel envoi** (marche aussi sans JavaScript).
- [ ] CA5 : purge quotidienne de `apps/jobs` : lignes expirées effacées (test d'intégration).
- [ ] CA6 : tests : faux `WhatsAppClient` et faux webhook (échec immédiat, échec après coup, remis) ; un autre client ne peut rien lire avec un `id` deviné (aucune donnée personnelle rendue) ; Playwright Chromium et WebKit `fr` et `ar` sur C6 ; suite complète verte ; captures validées par le porteur.
- [ ] CA7 : derrière `CLIENT_ACCOUNT_VISIBLE` (C6) ; P1, P2 et P9 en profitent par le composant commun, derrière `PRO_WHATSAPP_LOGIN_VISIBLE`.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : l'interrogation s'arrête sans message d'erreur si le réseau coupe
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` : client qui passe à WhatsApp puis revient
- [x] Français et arabe (droite à gauche)

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `authCode.error.noWhatsApp` *(encadré 4g, C6 ; clé existante du 027-a, reprise telle quelle pour le cas « après coup »)* | fr : Ce numéro ne semble pas avoir WhatsApp. Vérifiez-le, ou recevez plutôt un code par e-mail. — ar : يبدو أن هذا الرقم لا يستعمل واتساب. تحققوا منه، أو تلقوا رمزًا عبر البريد الإلكتروني. | ☐ (proposition du développeur : texte déjà relu pour le refus immédiat au 027-a ; à confirmer par le PO pour le cas « après coup » à la recette) |
| `authCode.error.sendFailed` *(4h, autre échec après coup ; clé existante)* | inchangé (027-a) | ☑ (027-a) |

## Hors périmètre
- SMS (jamais).
- Prévenir le professionnel qu'un client n'a pas WhatsApp (déjà fait pour les rappels, ticket 021-c).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-19, architecte : sous-ticket créé après les maquettes de l'étape 9 (question du designer, `c6-compte-client.md` partie 10). La documentation de Meta ne dit pas si 131026 arrive dans la réponse ou par webhook (vérifié le 2026-12-19) : 027-a traite la réponse, ce ticket le webhook. À fusionner avant 027-z ; peut être fait en parallèle de 027-b (ne touche pas C7).

## Réalisation (développeur, 19/12/2026)

Ce qui est fait :
- **CA1** : table `AuthCodeMessage` (migration `20261219120000_auth_code_message`, énumération `AuthCodeMessageStatus`) : `id` UUID, `waMessageId` unique, `phoneKey`, `status`, `errorCode`, `createdAt`, `expiresAt` (+ 24 h), index `(phoneKey, createdAt)` et `expiresAt`. `phoneKey` = HMAC-SHA-256 du numéro E.164 avec la clé des compteurs (`rateLimitHashKey`, tirée de `BETTER_AUTH_SECRET`) et un préfixe propre `auth-code-phone:` (même principe que `verification-id:`, ADR 005 complément 3). Une ligne écrite après chaque code accepté par Meta, dans `createWhatsAppCodeServices().sendCode` ; si l'écriture échoue, le code est parti quand même (journal sans numéro, pas d'identifiant rendu, l'écran ne demande alors rien).
- **CA2** : `recordWhatsAppEventForWebhook` : un statut dont le message n'est pas un rappel est cherché dans `AuthCodeMessage` (ligne verrouillée `FOR UPDATE`, même transaction et même `ProcessedWebhook` : idempotent) ; règle `nextAuthCodeMessageStatus` (comme les rappels : jamais de retour en arrière, `FAILED` seulement depuis `SENT`), premier code de Meta gardé dans `errorCode`. Nouvelles issues `AUTH_CODE_STATUS_UPDATED` / `AUTH_CODE_STATUS_UNCHANGED` ; un code non remis est noté au journal (codes de Meta seulement). Rien d'autre ne change dans le webhook.
- **CA3** : l'état de l'écran porte `deliveryId` (identifiant opaque, gardé par `sanitizeWhatsAppCodeState` seulement s'il a la forme d'un UUID). Le composant commun `WhatsAppCodeForm` reçoit une action facultative `checkDelivery` ; au second temps, `startDeliveryPolling` (boucle testable sans React) la rappelle toutes les 3 s pendant 30 s au plus et s'arrête dès `DELIVERED`/`READ`, `FAILED` ou identifiant inconnu ; hors ligne ou erreur : arrêt sans message. `NO_WHATSAPP` → encadré 4g (`authCode.error.noWhatsApp`), autre échec → 4h (`sendFailed`). Action de C6 : `clientLoginDeliveryAction` (relit `CLIENT_ACCOUNT_VISIBLE`, ne rend qu'un état parmi `PENDING`, `DELIVERED`, `NO_WHATSAPP`, `FAILED`, `UNKNOWN`).
- **CA4** : « Recevoir un nouveau code » : après les limites par adresse IP et par numéro (pour ne pas servir de sonde), si le dernier code de ce numéro (par `phoneKey`, moins de 24 h) a échoué en 131026 → encadré 4g, ni envoi, ni compteur du plafond général, ni `UsageEvent`. Marche sans JavaScript (e2e).
- **CA5** : `deleteExpiredAuthCodeMessages` appelée par `runDailyPurge` (`apps/jobs`), journal du nombre seulement.
- **CA7** : derrière `CLIENT_ACCOUNT_VISIBLE` (action d'envoi et action d'état). P1, P2, P9 et C7 en profiteront en passant leur propre `checkDelivery` au composant commun (rien à faire dans le parcours).
- **Encadré 4g** : même clé et même emplacement que l'encadré « pas de WhatsApp » existant de C6 : le lien « recevoir plutôt un code par e-mail » que branche le 027-d dans cet encadré vaudra donc aussi pour le cas « après coup ». C7 et le formulaire e-mail ne sont pas touchés.

### Fichiers modifiés
- `packages/domain/src/auth/auth-code-delivery.ts` (+ test), `packages/domain/src/index.ts`
- `packages/db/prisma/schema.prisma`, `packages/db/prisma/migrations/20261219120000_auth_code_message/migration.sql`
- `packages/db/src/auth-code-message.ts` (+ `auth-code-message.int.test.ts`), `whatsapp-webhook.ts`, `index.ts`, `index.test.ts` (exports figés), `domain-enums.test.ts`, `schema.int.test.ts` (14 tables avec `id`)
- `apps/web/src/auth-code/` : `whatsapp-code-state.ts`, `whatsapp-code-flow.ts` (+ test), `whatsapp-code-services.ts`, `whatsapp-code-delivery.ts` (nouveau), `delivery-polling.ts` (+ test, nouveau), `whatsapp-code-form.tsx`, `whatsapp-code.int.test.ts`
- `apps/web/src/app/(app)/(produit)/connexion/actions.ts`, `page.tsx`
- `apps/web/src/server/whatsapp/whatsapp-webhook-handler.ts`
- `apps/jobs/src/daily-purge.ts` (+ test), `scheduled-pass.test.ts`
- `e2e/playwright.config.ts` (`WHATSAPP_APP_SECRET` de test, sans valeur secrète), `e2e/tests/helpers/client-login.ts` (`sendWhatsAppStatus` : faux webhook signé), `e2e/tests/numero-sans-whatsapp.spec.ts`, `e2e/tests/captures-027f.spec.ts`

### Comment tester
1. Suite complète : `pnpm check` vert le 19/12/2026 (domain 578, db 312, web 975, jobs 48, integrations 165, i18n 207, racine 94 ; build OK). E2E liés seulement (consigne) : `E2E_PORT=3831 pnpm --filter @rdv/e2e test:e2e numero-sans-whatsapp compte-client-connexion` → 81 passés, 3 sautés (Chromium et WebKit, téléphone et ordinateur, fr et ar, sans JavaScript, hors ligne, 320 px à 200 %, axe). `pnpm test:e2e` complet non lancé.
2. Tests ciblés : `pnpm --filter @rdv/web test whatsapp-code`, `pnpm --filter @rdv/web test delivery-polling`, `pnpm --filter @rdv/db test auth-code-message`.
3. Captures (non versionnées) : `docs/captures/027-f/` (`c6-{fr,ar}-{telephone,ordinateur,320px-200pc}-4g-sans-whatsapp.png`), refaites par `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-027f --project=chromium-phone-views-off --project=chromium-desktop-views-off`.
4. Sur l'appareil : **non vérifié sur appareil** (le faux WhatsApp reste branché jusqu'au 027-z ; le vrai 131026 de Meta ne pourra être vu qu'alors).

### Points d'attention pour la revue
- La règle CA4 ne s'applique qu'à « Recevoir un nouveau code » (texte du CA) : « Changer de numéro » puis un nouvel envoi du même numéro repart (cas d'un WhatsApp installé entre-temps) ; borné par les 3 codes / 15 min du numéro.
- Un refus immédiat (027-a) n'écrit pas de ligne (pas d'identifiant de message chez Meta) : il est déjà dit tout de suite.
- L'action d'état n'a pas de limitation de débit propre : elle ne lit qu'une ligne par clé primaire, ne rend qu'un état, et l'identifiant est un UUID aléatoire. À ajouter si la revue le juge utile.
- Un onglet mis de côté (passage à WhatsApp) retarde les minuteries : au retour, une dernière demande part, puis l'interrogation s'arrête si les 30 s sont passées.
- Capture arabe à 320 px / 200 % : l'encadré est étroit (le point final passe seul à la ligne, et le numéro rappelé au-dessus se coupe en « 38 / .36 ») ; c'est le rendu existant du composant `Message` et du rappel du numéro (027-a, BUG-020), pas modifié ici. À signaler au designer si besoin.
- Le texte de 4g est celui du 027-a (☐ ci-dessus pour la recette du PO).

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
