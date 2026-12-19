# Ticket 027-f — Numéro sans WhatsApp signalé après l'envoi du code

- **Statut** : terminé — fusionné dans develop (19/12/2026, PR #100)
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
| `authCode.error.noWhatsApp` *(encadré 4g, C6 ; clé existante du 027-a, reprise telle quelle pour le cas « après coup »)* | fr : Ce numéro ne semble pas avoir WhatsApp. Vérifiez-le, ou recevez plutôt un code par e-mail. — ar : يبدو أن هذا الرقم لا يستعمل واتساب. تحققوا منه، أو تلقوا رمزًا عبر البريد الإلكتروني. | ☑ (PO, 19/12/2026 : validé tel quel pour le cas « après coup » ; voir « Recette PO ») |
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

## Revue + QA (19/12/2026)

**Verdict : vert.** Les sept critères sont tenus, la vie privée aussi : aucun numéro en clair, l'action d'état ne rend qu'un état, le webhook est idempotent et ne revient jamais en arrière. Aucun bloquant. L'encadré étroit à 320 px et 200 % est classé en BUG-021 (mineur, il vient d'avant ce ticket).

### Suite complète
- `pnpm check` (worktree `qa/027-f`, develop fusionné, donc avec le 027-b) : vert. Racine 94, i18n 211, domain 578, integrations 165, db 319, web 991, jobs 48 ; format, lint, types, build OK. Après l'ajout de la QA : web 994 (+3).
- `E2E_PORT=3841 pnpm --filter @rdv/e2e test:e2e numero-sans-whatsapp compte-client-connexion etat-des-rappels` : 121 réussis, 11 sautés, 0 échec (Chromium et WebKit, téléphone et ordinateur). Les sauts sont voulus : test arabe au numéro étranger limité à un projet, cas propres à un projet.
- `numero-sans-whatsapp` rejoué seul avec `--repeat-each=2` : 56/56, rien d'instable (interrogation toutes les 3 s).
- Il n'existe pas d'e2e propre au webhook. Le webhook est couvert par les tests d'intégration (`auth-code-message.int.test.ts`, `whatsapp-code.int.test.ts`, qui passent par le vrai `handleWhatsAppWebhook` signé) et, côté rappels, par `etat-des-rappels`.
- Migration : sur une base jetable (`rdv_qa_027f_diff`, créée puis supprimée sur le PostgreSQL partagé), `prisma migrate deploy` puis `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma` donnent « No difference detected ».

### Critères d'acceptation
- CA1 : ✅ Table conforme : UUID, `waMessageId` unique, `phoneKey` = HMAC-SHA-256 du numéro E.164 avec `auth-code-phone:` + clé des compteurs, `status`, `errorCode`, `createdAt`, `expiresAt` à 24 h. La migration ne contient aucune colonne qui puisse porter le numéro (le test d'intégration vérifie la liste des champs et l'absence du numéro sous 3 formes). Une ligne par code accepté ; aucune ligne pour un refus immédiat.
- CA2 : ✅ Le repli vers `AuthCodeMessage` se fait seulement quand aucun rappel ne porte l'identifiant, dans la même transaction que `ProcessedWebhook`, avec la ligne verrouillée (`FOR UPDATE`). La règle `nextAuthCodeMessageStatus` est la même que pour les rappels : `FAILED` seulement depuis `SENT`, et un statut final ne change plus. Un événement rejoué donne `DUPLICATE`. Le chemin des rappels n'a pas changé (diff relu, `etat-des-rappels` vert). Le journal ne note que les codes de Meta.
- CA3 : ✅ Une demande toutes les 3 s, 10 au plus. Arrêt sur toute réponse définitive. Hors ligne ou erreur : arrêt sans message. `NO_WHATSAPP` → 4g, autre échec → 4h, et aucun code technique n'est affiché (e2e).
- CA4 : ✅ La règle est lue après les limites par IP et par numéro (on ne peut pas s'en servir pour sonder des numéros) et avant la part « étranger » et le plafond général : ni envoi, ni `UsageEvent`, ni compteur général. Elle marche depuis un autre navigateur (recherche par empreinte) et sans JavaScript (e2e). Au-delà de 24 h, l'envoi repart.
- CA5 : ✅ `deleteExpiredAuthCodeMessages` est appelée par `runDailyPurge` (échéance atteinte comprise) et ne journalise que le nombre.
- CA6 : ✅ Les tests demandés sont là : faux WhatsApp, faux webhook signé (échec immédiat, échec après coup, remis), identifiant deviné ou mal formé → `UNKNOWN`, e2e sur 4 projets en fr et ar. Captures : elles restent à valider par le porteur.
- CA7 : ✅ pour C6 : `CLIENT_ACCOUNT_VISIBLE` est relu par l'action d'envoi et par l'action d'état (test unitaire ajouté par la QA). P1, P2, P9 et C7 n'utilisent pas encore le parcours WhatsApp commun : ils devront passer leur propre `checkDelivery` dans leurs tickets.

### Conditions de vérification
- Police agrandie et petit écran : rien ne déborde (e2e 320 px à 200 %, fr et ar), mais des mots se coupent dans l'encadré : **BUG-021**.
- Hors ligne : l'interrogation s'arrête sans message (unitaire et e2e).
- États : en attente, remis (aucun encadré, plus aucune demande, e2e), 4g et 4h.
- Client qui passe à WhatsApp puis revient : minuteries retardées simulées (une dernière demande, puis arrêt).
- Arabe : textes identiques à la fiche, de droite à gauche, numéro rappelé de gauche à droite (captures), axe sans violation bloquante.
- Thème sombre et valeurs extrêmes : sans objet.

### Sécurité et vie privée (points demandés)
- **Numéro en clair** : jamais, ni dans la table, ni dans les journaux (codes de Meta seulement), ni dans l'état rendu au navigateur (identifiant UUID seulement).
- **Action `clientLoginDeliveryAction`** : elle ne rend que l'un des 5 états, sans numéro, sans code et sans identifiant de Meta. L'identifiant est vérifié (forme UUID, minuscules) avant toute lecture ; la lecture se fait par clé primaire avec `expiresAt > maintenant`. Un identifiant deviné ou étranger donne `UNKNOWN`. Un identifiant valide mais étranger rendrait l'état d'un envoi anonyme, sans rien qui le relie à une personne, et un UUID v4 (122 bits) ne se devine pas.
- **Pas de limitation de débit propre** : acceptable. Il n'y a rien à énumérer (UUID aléatoire), la réponse ne contient aucune donnée personnelle et le coût est d'une lecture par clé primaire, du même ordre que l'affichage d'une page publique. La protection générale de l'hébergeur suffit.
- **Faux webhook de l'e2e** : il n'y a pas de route de test. Les tests signent un corps et l'envoient au vrai `/api/webhooks/whatsapp`, qui refuse tout si `WHATSAPP_APP_SECRET` est absente. La clé de test (`"e2e-only-whatsapp-app-secret-not-used-anywhere-else"`) n'existe que dans `e2e/playwright.config.ts` ; elle est passée aux serveurs de test au lancement et ne se retrouve ni dans `apps/web/src`, ni dans le build `.next` (recherche faite). Ce n'est pas une vraie valeur.
- **Idempotence et rappels** : voir CA2.

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- **Choix du développeur, « Changer de numéro » puis renvoi au même numéro** : accepté. Ce renvoi reste borné par les limites du numéro (3 par 15 min, 10 par 24 h) et de l'IP, et il couvre le cas d'un WhatsApp installé entre-temps. Il consomme le plafond général, comme tout envoi.
- `whatsapp-code-form.tsx`, `useDeliveryError` : l'encadré trouvé après coup reste affiché si le client tape ensuite un mauvais code (on voit alors l'erreur du champ et l'encadré 4g). C'est cohérent (le numéro n'a toujours pas WhatsApp) ; à revoir seulement si le PO le juge gênant.
- Le texte de 4g propose « recevez plutôt un code par e-mail », mais le lien vers l'e-mail n'arrive qu'au 027-d. Ce défaut vient du 027-a ; le PO l'a déjà noté pour la recette.
- La page « Confidentialité » dit déjà que les codes sont « effacés dans les 24 heures ». L'empreinte du numéro et l'état de l'envoi, gardés 24 h, entrent dans cette phrase ; le PO peut vouloir la préciser au moment de la recette.
- Les actions serveur de Next passent l'une après l'autre : un appui sur « Continuer » pendant une demande d'état attend sa fin, qui ne prend qu'une lecture par clé primaire. Négligeable.

### Affichage (320 px, police à 200 %)
Pas corrigé dans cette passe, parce que ce n'est ni simple ni sans risque. Le numéro rappelé passe à la ligne entre deux groupes de chiffres, ce qui est permis, et l'ordre de droite à gauche est juste. Le rendre insécable ferait déborder la ligne : le numéro entier est plus large que la colonne. Dans l'encadré, la colonne de texte ne fait qu'environ 128 px, parce que les marges, l'icône et l'écart sont en rem et doublent avec la police. Sur le conteneur de la page, `[overflow-wrap:anywhere]` coupe alors les mots trop longs, ce qui donne « WhatsAp / p. » et le point arabe seul sur sa ligne. La correction touche le composant commun `Message` et demande une décision du designer : **BUG-021**.

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA
- `apps/web/src/app/(app)/(produit)/connexion/actions.test.ts` (3 tests). Interrupteur éteint → « introuvable », sans lecture de la base. Identifiants mal formés ou d'un autre type venus du navigateur (`""`, `wamid.…`, injection SQL, numéro, nombre, `null`, objet) → `UNKNOWN`, sans lecture. Identifiant valide → l'état seul.

### Contre-épreuves (chaque mutation annulée, `git diff` vide ensuite)
- Interrupteur retiré de `clientLoginDeliveryAction` → 1 échec (test QA).
- Règle CA4 placée après le plafond général (`whatsapp-code-flow.ts`) → 1 échec (« … sans nouvel envoi ni plafond général »).
- `FAILED` permis depuis `DELIVERED` (`auth-code-delivery.ts`) → 1 échec.
- Test `navigator.onLine` retiré (`delivery-polling.ts`) → 1 échec (« réseau coupé »).
- Repli du webhook vers `AuthCodeMessage` retiré (`whatsapp-webhook.ts`) → 3 échecs d'intégration.
- Fenêtre de 24 h retirée de `findLatestAuthCodeMessageState` → 1 échec d'intégration.

### Non vérifié
- **Non vérifié sur appareil** (téléphone Android du porteur) ; vrai 131026 de Meta (faux WhatsApp jusqu'au 027-z).
- Lecteur d'écran réel ; relecture de l'arabe par une personne arabophone.
- `pnpm test:e2e` complet non lancé (seulement les e2e liés).
- Captures : relues par la QA, **à valider par le porteur**.

## Recette PO (19/12/2026)

**Verdict : accepté avec réserves.** Recette **sur dossier** (fiche, parties Réalisation et Revue + QA, six captures `c6-{fr,ar}-{telephone,ordinateur,320px-200pc}-4g-sans-whatsapp.png`). **Non vérifié sur l'appareil de test** : le faux WhatsApp reste branché jusqu'au 027-z, le vrai 131026 de Meta ne pourra être vu qu'alors (essai réel du 027-z, CA4).

1. **Encadré 4g, `authCode.error.noWhatsApp` : validé tel quel, fr et ar** (case cochée dans « Textes exacts »).
   - fr : « Ce numéro ne semble pas avoir WhatsApp. Vérifiez-le, ou recevez plutôt un code par e-mail. »
   - ar : « يبدو أن هذا الرقم لا يستعمل واتساب. تحققوا منه، أو تلقوا رمزًا عبر البريد الإلكتروني. »
   - Raisons : « ne semble pas » reste prudent, ce qui convient au cas « après coup » : l'écran vient de dire « Nous avons envoyé un code… », et l'échec 131026 peut aussi venir d'un numéro mal tapé ou d'un WhatsApp désinstallé. Le texte n'accuse pas le client et propose tout de suite une issue. Il vouvoie, en arabe aussi (pluriel de politesse, comme les autres textes `authCode.*`). Une seule clé pour les deux moments (refus immédiat et après coup), c'est plus simple et c'est cohérent : le client n'a pas à savoir quand Meta a répondu.
   - Le point mineur de la QA est accepté : l'encadré reste affiché si le client tape ensuite un mauvais code. L'information reste vraie, et le client voit pourquoi le code n'arrive pas.
   - L'arabe entre dans la relecture par une personne de langue maternelle prévue avant d'allumer `CLIENT_ACCOUNT_VISIBLE` (décision 55, fiche 027-z).

2. **Lien vers l'e-mail apporté par le 027-d : acceptable.** L'écran reste caché derrière `CLIENT_ACCOUNT_VISIBLE` jusqu'au 027-z, et le 027-d figure déjà dans les dépendances du 027-z. Aucun client ne verra donc « recevez plutôt un code par e-mail » sans le lien. Condition (réserve) : à la recette du 027-z, vérifier que le lien e-mail est bien présent dans l'encadré 4g dans les deux cas (refus immédiat et après coup), en fr et en ar. Ce point est noté dans la fiche 027-z.

3. **Page « Confidentialité » : un texte, porté par le 027-z** (pas de nouveau ticket). La phrase actuelle « Les codes de connexion : valables 5 minutes, puis effacés dans les 24 heures » ne dit pas qu'on garde aussi, 24 h, une trace de l'envoi. La donnée n'est collectée qu'une fois l'écran visible : la correction doit donc arriver au plus tard avec le 027-z, qui complète déjà cette page (décision de l'architecte du 2026-12-19, point 4). Texte fixé :
   | Clé | Français | Arabe |
   |---|---|---|
   | `privacy.retention.4` *(remplace le texte actuel)* | Les codes de connexion et la trace de leur envoi, sans votre numéro : les codes sont valables 5 minutes, puis tout est effacé dans les 24 heures. | رموز الدخول وأثر إرسالها، دون رقمكم: الرموز صالحة لمدة 5 دقائق، ثم يُحذف كل شيء خلال 24 ساعة. |
   « Sans votre numéro » est exact : la table ne garde qu'une empreinte, pas le numéro. On n'en dit pas plus (pas de jargon technique sur la page). Changer `privacy.updatedOn` avec le reste du 027-z.

4. **BUG-021 : ne bloque pas le 027-f, mais bloque le 027-z.** Rien ne déborde et le défaut vient d'avant ce ticket (composant `Message`). En revanche, la capture arabe à 320 px / 200 % montre un mot par ligne et le point seul sur sa ligne : c'est difficile à lire, et le niveau d'accessibilité « courant » choisi par le porteur demande un produit utilisable avec une police très agrandie. Le client voit cet écran sur son téléphone, souvent avec une grande police. Le BUG-021 doit donc être corrigé avant d'allumer le compte client. Il est ajouté aux dépendances du 027-z.

Réserves suivies dans la fiche 027-z (aucun nouveau ticket) : lien e-mail vérifié dans l'encadré 4g ; texte `privacy.retention.4` ; BUG-021 corrigé avant l'ouverture.

## PR
