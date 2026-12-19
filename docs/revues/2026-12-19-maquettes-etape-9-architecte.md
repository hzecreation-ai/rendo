# Avis de l'architecte — maquettes de l'étape 9 (compte client, connexion par WhatsApp)

*2026-12-19, architecte. Avant le code. Porte sur `docs/design/maquettes/c6-compte-client.md`, `c7-mes-rendez-vous.md`, `c3-proposition-compte.md`, `p1-connexion-whatsapp.md`, `p2-preuve-du-numero.md`, `p9-connexion-whatsapp.md` (versions 1 du 2026-12-19) et les fiches 027-a à 027-e, 027-z, 040-a à 040-c. Références : décisions 33 à 35 (`docs/decisions.md`), ADR 005 (compléments 1 et 2), ADR 004, ADR 007.*

**Verdict** : les six maquettes sont **faisables avec la stack figée, sans nouvelle dépendance ni nouveau service**. Trois changements aux fiches : (1) un **sous-ticket 027-f** (S) pour signaler un numéro sans WhatsApp quand Meta le dit après l'envoi ; (2) le **plafond général** des codes WhatsApp passe de 300 à **50 par 24 h** (réglable), parce que 300 dépasse la limite de Meta (250 destinataires par 24 h, partagée avec les rappels) ; (3) la page « Confidentialité » et la page `/suppression-compte` sont mises à jour **dans 027-z** (le compte client devient visible à ce moment-là). Aucune question pour le porteur.

Documentation vérifiée le 2026-12-19 :
- Meta, codes d'erreur : 131026 = « message non remis » (numéro sans WhatsApp, conditions d'utilisation non acceptées, application trop ancienne) ; les erreurs arrivent « soit dans la réponse de l'API, soit par webhook » ; la page **ne dit pas** lequel des deux pour 131026 — [error-codes](https://developers.facebook.com/documentation/business-messaging/whatsapp/support/error-codes).
- Meta, limites d'envoi : 250 numéros différents par 24 h glissantes au départ, hors fenêtre de service client ; la page ne fait pas d'exception pour les modèles d'authentification — [messaging-limits](https://developers.facebook.com/documentation/business-messaging/whatsapp/messaging-limits).
- Better Auth, plugin « numéro de téléphone » : `otpLength` 6, `expiresIn` 300 s, `allowedAttempts` 3 (au-delà : code effacé, réponse 403, il faut un nouveau code), `signUpOnVerification` (`getTempEmail`, `getTempName`), `updatePhoneNumber` dans `verify` (session exigée). La page **ne dit pas** si un nouveau code remplace l'ancien et remet les essais à zéro — [better-auth.com/docs/plugins/phone-number](https://www.better-auth.com/docs/plugins/phone-number).
- Faits du code relus le 2026-12-19 : témoin signé `rdv_booking` (`apps/web/src/booking/booking-receipt-cookie.ts`) ; action POST de C3 qui lit ce témoin (`app/(app)/[slug]/merci/actions.ts`) ; limiteur `consumeRateLimit` sur empreinte HMAC (`apps/web/src/server/rate-limit.ts`, règles dans `packages/domain/src/rate-limit/rate-limit.ts`) ; classement des erreurs Meta, `NOT_ON_WHATSAPP` = 131026 (`packages/integrations/src/whatsapp/cloud-api-whatsapp-client.ts`) ; statuts des messages inconnus ignorés par le webhook (`apps/web/src/server/whatsapp/whatsapp-webhook-handler.ts`, `packages/db/src/whatsapp-webhook.ts`) ; « Voir plus » de P8 par lots de 20 (`CLIENT_HISTORY_PAGE_SIZE`, `readShownCount`, paramètre `?n=`) ; `ProgressLink` et `NavigationProgress` (`apps/web/src/navigation/`) montés seulement dans `pro/(espace)/layout.tsx` ; aucun plafond général d'envoi WhatsApp dans le code aujourd'hui.

---

## 1. Adresses — confirmées

| Adresse | Écran | Groupe de routes (Next.js) | Ticket |
|---|---|---|---|
| `/connexion` | C6, WhatsApp d'abord | `app/(app)/(produit)/connexion/` (identité du produit, comme `/pro/connexion`) | 027-a |
| `/connexion?moyen=email` | C6, formulaire e-mail affiché d'emblée (sans JavaScript, et lien « Le code n'arrive pas ? ») | même page ; seule valeur lue : `email` ; toute autre valeur = WhatsApp | 027-d |
| `/connexion?retour=/mes-rendez-vous…` | retour après connexion | `retour` accepté **seulement** pour `/mes-rendez-vous` et ses sous-adresses, même règle que `safeProReturnPath` (`apps/web/src/auth/pro-return-path.ts`) : nouvelle fonction `safeClientReturnPath` à côté ; sinon C7 | 027-a |
| `/mes-rendez-vous` | C7 | `app/(app)/(produit)/mes-rendez-vous/` | 027-b |
| `/mes-rendez-vous/{id}` | C4 ouvert depuis C7, **dans le thème de son professionnel** | `app/(app)/mes-rendez-vous/[id]/` (hors du groupe `(produit)`, avec sa propre mise en page qui résout le thème, comme `rdv/[token]/layout.tsx`) ; `{id}` = identifiant du rendez-vous (UUID aléatoire, aucune donnée personnelle) ; refusé s'il n'a pas la forme d'un UUID | 027-b |
| `/mes-rendez-vous/ajouter-numero` | sous-écran « Ajouter mon numéro WhatsApp » | `(produit)` ; un segment fixe passe avant `[id]` dans Next.js | 027-d |
| `/mes-rendez-vous/ajouter-adresse` | sous-écran « Ajouter mon adresse e-mail » | `(produit)` | 027-e |
| `/pro/reglages/whatsapp` | sous-écran « Connexion par WhatsApp » | `pro/(espace)/reglages/whatsapp/`, comme `notifications`, `theme`, `compte` ; constante `PRO_WHATSAPP_LOGIN_PATH` dans `apps/web/src/auth/paths.ts` | 040-c |

Précisions :
- Les deux dossiers `mes-rendez-vous` (un dans `(produit)`, un hors) ne donnent jamais la même adresse : Next.js l'accepte. Ils partagent la mise en page racine `(app)` : pas de rechargement complet entre C7 et C4. À vérifier au premier `pnpm build` de 027-b.
- Accès à `/mes-rendez-vous/{id}` : **session du client** et rendez-vous lié à son numéro prouvé (partie 8) ; sinon **« introuvable » (404)**, jamais « interdit » (on ne dit pas qu'un rendez-vous existe). Sans session : C6 avec `retour`.
- Mise en page de `[id]` : nouvelle zone `{ kind: "client-account-appointment"; userId; appointmentId }` dans `PageArea` (`apps/web/src/server/page-theme.ts`), résolue par la fonction d'accès de la partie 8 ; inconnue → identité du produit et 404.
- Actions de C4 ouvert depuis C7 : **mêmes composants** (`apps/web/src/client-appointment/client-appointment-actions.tsx`, `client-appointment-view.ts`) et **mêmes fonctions de la base**, avec une entrée par compte au lieu du jeton : `applyClientReply…` et `createJoinVideoLink…` reçoivent le rendez-vous vérifié par la fonction d'accès. « Rejoindre la visio » crée un lien `JOIN_VIDEO` et ouvre **C5 `/visio/{jeton}` tel qu'il est** (rien de neuf dans la visio). Notification au professionnel : même appel `notifyProfessionalAfterResponse` que `rdv/[token]/actions.ts`. On ne crée **pas** de lien `MANAGE` pour ouvrir C4 depuis C7 : un tel lien expire après le rendez-vous, et les rendez-vous passés doivent s'ouvrir.
- Mots réservés : `connexion` et `mes-rendez-vous` le sont déjà (ticket 009). Rien à ajouter.
- P11 « Changer » (maquette P9) : lien vers `/pro/reglages/whatsapp` ; P9 et P11 par `ProgressLink`, comme les autres lignes des Réglages.

## 2. Comment sait-on qu'un numéro n'a pas WhatsApp ?

**Deux moments possibles**, que le code sait déjà distinguer :
1. **Tout de suite** : Meta refuse l'envoi avec le code 131026 → `WhatsAppSendError` de type `NOT_ON_WHATSAPP` (déjà en place, ticket 021-a). L'écran affiche l'encadré 4g aussitôt ; **aucun code n'est compté** comme envoyé (pas d'`UsageEvent`), mais la tentative compte pour la limitation de débit.
2. **Quelques secondes plus tard** : Meta accepte l'envoi (réponse avec un identifiant de message), puis envoie un **statut « failed »** par webhook avec 131026. C'est le cas le plus courant pour un message à un numéro sans WhatsApp ; la documentation officielle ne le dit pas explicitement pour ce code (vérifié le 2026-12-19), donc on traite les deux cas. Un message non remis n'est **pas facturé** (facturation par message livré, partie 8.1 de l'architecture).

**Décision** pour le second cas (sous-ticket **027-f**, S, voir la fiche) :
- Nouvelle petite table `AuthCodeMessage` : `id` (UUID), `waMessageId` (unique), `phoneKey` (empreinte HMAC du numéro, comme `rateLimitKey` : jamais le numéro en clair), `status` (`SENT`, `DELIVERED`, `READ`, `FAILED`), `errorCode`, `createdAt`, `expiresAt` (24 h). Effacée par la purge quotidienne de `apps/jobs` (à côté de `deleteExpiredVerifications`).
- Webhook : dans `recordWhatsAppEventForWebhook` (`packages/db/src/whatsapp-webhook.ts`), un statut dont le message n'est pas un rappel est cherché dans `AuthCodeMessage` avant d'être classé `UNKNOWN_MESSAGE`. Rien d'autre ne change dans le webhook.
- Écran du code (composant commun à C6, C7 « ajouter le numéro », P1, P2, P9) : l'action d'envoi renvoie l'`id` opaque du message ; avec JavaScript, l'écran demande l'état **toutes les 3 s pendant 30 s au plus** (action serveur qui ne rend que l'état, jamais le numéro) et s'arrête dès `DELIVERED`, `READ` ou `FAILED`. `FAILED` + 131026 → encadré 4g ; autre échec → « envoi impossible » (4h).
- Sans JavaScript, et en filet de sécurité : « Recevoir un nouveau code » regarde d'abord le dernier message de ce numéro (par `phoneKey`) ; s'il a échoué en 131026 dans les 24 h, l'écran montre 4g **sans renvoyer de code** (économie et protection de la limite de Meta).
- Le lien permanent « Le code n'arrive pas ? Recevez-le par e-mail » (C6) et « Recevoir plutôt un code par e-mail » (P1, 040-b CA6) reste la sortie dans tous les cas.
- Texte de 4g (PO) : prudent, « ce numéro ne semble pas avoir WhatsApp », car 131026 couvre aussi une application trop ancienne.
- 027-a ne traite que le premier cas (réponse immédiate) ; 027-f ajoute le second. Le faux `WhatsAppClient` doit pouvoir simuler les deux (statut envoyé au faux webhook dans les tests).

## 3. Passer le numéro de C3 à C6 sans le mettre dans l'adresse

**Décision : un second témoin signé, sur le modèle exact de `rdv_booking`, qui ne contient que l'identifiant du rendez-vous.**
- Sur C3, « Créer mon compte » est un **formulaire POST sans champ** (comme le lien de recette du ticket 044 dans `app/(app)/[slug]/merci/page.tsx`) : il marche sans JavaScript et l'adresse ne porte rien.
- Action serveur `startClientAccountFromBookingAction(slug)` (à côté de `openStagingManagePageAction`, même fichier `merci/actions.ts`) : revérifie `CLIENT_ACCOUNT_VISIBLE`, lit `rdv_booking` (même contrôle), pose le témoin **`rdv_login_prefill`** = `{appointmentId}.{expiresAtMs}.{signature}`, `HttpOnly`, `SameSite=Lax`, `Secure` en HTTPS, **`Path=/connexion`**, valable **10 minutes**, puis redirige (303) vers `/connexion?retour=/mes-rendez-vous`.
- Réutiliser `booking-receipt-cookie.ts` : en faire un outil générique (préfixe de clé et durée en paramètres), avec le préfixe propre `login-prefill:` pour que les deux signatures ne se remplacent jamais.
- `/connexion` (rendue à chaque requête, `private, no-store`) lit le témoin et une nouvelle fonction de `@rdv/db`, `findBookingReceiptPhone(db, appointmentId)` (même famille d'exception que `findBookingReceipt…`, partie 9.3 de l'architecture), qui ne rend **que** le numéro d'un rendez-vous non annulé. Le numéro est écrit dans la valeur du champ ; **aucun code n'est envoyé** sans appui (choix par défaut du designer, question 2).
- Le témoin est effacé après une connexion réussie ; sinon il expire seul. Témoin absent, faux ou expiré → champ avec « +212 » seulement.
- **Session client sur C3** : C3 est déjà rendue à chaque requête ; elle lit la session par `getSessionUser()` (`apps/web/src/auth/server.ts`), à compléter avec le numéro prouvé (`phoneNumber`). Même numéro que la réservation → `booking.done.inAccount` et le lien vers C7 ; autre numéro → rien ; pas de session → l'encadré.
- **Page « Confidentialité »** : ce témoin ajoute une ligne à la partie « Cookies » (le test `privacy-cookies-listed` le vérifie et échouera sans elle ; voir partie 9).

## 4. Rendez-vous passés de C7 par lots de 20 — validé

- **Oui**, 20 par lot, tous les rendez-vous à venir affichés. C'est la même règle et le même code que l'historique de P8 : `CLIENT_HISTORY_PAGE_SIZE` (20), `readShownCount` (`packages/domain/src/clients/client-list.ts`), paramètre `?n=40` (lien ordinaire, marche sans JavaScript, garde la position).
- Lecture par une seule requête bornée (`take: n + 1` pour savoir s'il en reste), tri du plus récent au plus ancien ; borne haute de `n` comme P8.
- Pas besoin d'en parler au porteur : choix technique sans effet sur le périmètre.

## 5. Nom et métier enregistrés avant le code sur P2 — validé

- **Oui.** Le premier « Continuer » enregistre le nom, le métier et le lien (`slug`) par `saveProfessionalProfile`, puis appelle `attachProvenPhone`. Raison : un professionnel qui passe à WhatsApp et ne revient pas tout de suite ne perd rien.
- Aucun risque nouveau : un profil sans créneaux est déjà enregistré avant P3 aujourd'hui ; `getProOnboardingStep` (avec `isPhoneProofRequired` vrai) le renvoie sur P2 tant que le numéro n'est pas prouvé, donc l'espace reste fermé.
- **Précision importante** : interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé, ce premier enregistrement **n'écrit pas** `Professional.declaredPhoneE164`. Sinon l'unicité de cette colonne ferait refuser un numéro seulement déclaré par un autre professionnel (`PhoneTakenError`), ce qui contredit « la preuve l'emporte » (040-a CA4). Le numéro n'est écrit qu'à la preuve, dans `User.phoneNumber`. S'il quitte P2 avant le code, il retrouve son nom et son métier ; le champ du numéro est vide (sauf compte ancien à numéro déclaré, CA5).
- « 3 essais remis à zéro au nouveau code » : oui, comme P1. La documentation de Better Auth ne le dit pas : **test d'intégration obligatoire** dans 027-a (3 erreurs, nouveau code, le bon code passe ; l'ancien code ne passe plus).

## 6. La règle de chargement du ticket 046 vaut-elle pour C7 → C4 ?

**Oui, même composant, sans squelette.**
- `ProgressLink` (`apps/web/src/navigation/progress-link.tsx`) sert pour les lignes de C7, le lien « Mes rendez-vous » de C4 ouvert depuis C7, « Voir les rendez-vous plus anciens » et les liens vers les deux sous-écrans.
- `NavigationProgress` est monté dans **les deux** mises en page : `(produit)/mes-rendez-vous/layout.tsx` et `mes-rendez-vous/[id]/layout.tsx`. La barre prend la couleur `--color-primary` de la page de départ (prune sur C7, couleur du thème sur C4). Aucune nouvelle maquette : c'est la direction A validée le 2026-12-18.
- **Pas de `loading.tsx`** sous `/mes-rendez-vous` : il remplacerait l'écran d'avant par un squelette à chaque navigation, contraire à 046. Les blocs gris de la planche 7a ne sont **pas faits** : C7 est rendue par le serveur et arrive complète ; à la première ouverture, c'est l'indicateur du navigateur. Point à confirmer par le designer (simple retrait de la planche).
- Le commentaire de `progress-link.tsx` (« à utiliser dans l'espace du professionnel ») est à élargir dans 027-b.

## 7. Coût et limitation des codes WhatsApp

**Coût** : ≈ 0,023 USD ≈ **0,23 DH par code livré** (ADR 004 ; non livré = non facturé). Pilote : ≈ 100 codes clients + ≈ 30 codes professionnels par mois ≈ **30 DH par mois** (déjà dans la partie 8.4 de l'architecture). Un numéro étranger est facturé au tarif de son pays (non vérifié) : d'où le plafond à part ci-dessous.

**Limites** (nouvelles règles `WHATSAPP_CODE_RATE_LIMITS` dans `packages/domain/src/rate-limit/rate-limit.ts`, appliquées par `consumeRateLimit` ; **les mêmes compteurs** pour C6, C7 « ajouter le numéro », P1, P2 et P9, parce que la clé est le numéro E.164, pas l'écran) :

| Règle | Valeur | Raison |
|---|---|---|
| Par numéro | 3 codes / 15 min et 10 / 24 h | confirmé (040-a CA7) |
| Par adresse IP | **10 codes / 15 min et 50 / 24 h** | remplace « 10 par heure » de 040-a : les opérateurs mobiles partagent leurs adresses (même raison que la réservation, ticket 015) |
| Vérification par adresse IP | 60 / 15 min | règle existante `PRO_LOGIN_RATE_LIMITS.verifyCodePerIp`, reprise telle quelle |
| **Plafond général** | **50 codes / 24 h** (fenêtre fixe), réglage `WA_AUTH_DAILY_CAP`, valeur par défaut 50 | remplace « 300 » de 040-a : la limite de Meta est de **250 destinataires par 24 h, partagée avec les rappels**. 300 codes pourraient bloquer les rappels du lendemain. 50 couvre largement le pilote (≈ 5 codes par jour) et borne le pire cas à ≈ 12 DH par jour. À remonter (par exemple 500) quand Meta passe le compte à 2 000. |
| Plafond des numéros **non marocains** | **10 codes / 24 h**, compris dans les 50 | un client à l'étranger reste servi ; une attaque vers des numéros étrangers (tarifs plus chers, non vérifiés) reste bornée |

- Ordre des contrôles : format du numéro → limites par adresse IP → par numéro → plafond général → contrôle « déjà pris » (`attachProvenPhone`) → envoi. Le contrôle « déjà pris » est donc lui aussi limité (on ne peut pas s'en servir pour deviner les numéros des autres).
- Au-delà du plafond général : message « réessayez plus tard » (`RATE_LIMITED`, même texte que « trop de demandes ») et **ligne d'alerte** dans le journal à 80 % puis à 100 % (sans numéro).
- Comptage : `UsageEvent` `WA_AUTH` à chaque envoi accepté par Meta, avec `professionalId` si le compte a un espace professionnel (040-a CA8, 040-b CA3), vide sinon.
- Où : le plafond général et les règles ci-dessus sont écrits **dans 027-a** (premier envoi de code), pas dans 040-a ; 040-a les reprend. Réservation et rappels ne passent pas par ce plafond (ils ont le leur ou n'en ont pas besoin au pilote).

## 8. Sécurité du rattachement des fiches client par numéro prouvé

Règle de base inchangée (ADR 005) : une fiche `Client` n'est reliée à un compte que par un numéro **prouvé** par un code WhatsApp, jamais par une adresse e-mail ni par un numéro tapé sans code.

**Comment** :
1. **Au moment de la preuve** (création, ajout, changement de numéro) : crochets Better Auth `databaseHooks.user.create.after` / `update.after` (décision de 027-a du 2026-12-15) : `updateMany` des fiches de ce numéro → `userId` ; détacher celles de l'ancien numéro ; effacer les `declaredPhoneE164` identiques.
2. **À la création d'une fiche** (réservation) : `findOrCreateClient` (`packages/db/src/professional-scope.ts`) pose `userId` du compte dont `phoneNumber` est ce numéro, dans la même requête.
3. **À chaque nouvelle session** (`session.create.after`) : même `updateMany`, idempotent. Il rattrape la seule course possible (fiche créée pendant la preuve du numéro).
4. **Lecture** : une seule porte d'entrée dans `@rdv/db`, `forClientAccount(db, userId)`, qui filtre **à la fois** `Client.userId = userId` **et** `Client.phoneE164 = User.phoneNumber` (numéro prouvé). Un lien resté par erreur ne montre donc rien. C'est une troisième exception au cloisonnement « par professionnel » (partie 9.3), écrite dans l'architecture. Fonctions nommées `listClientAccount…` / `findClientAccount…`.

**Tests obligatoires** (027-a, 027-b) : client A ne voit rien de B, ni par C7 ni par `/mes-rendez-vous/{id}` (404) ; compte par e-mail sans numéro → aucune fiche ; code reçu sur un numéro **déclaré** par un professionnel → n'ouvre jamais son compte ; changement de numéro (040-c) → les anciennes fiches disparaissent de C7 ; compte supprimé (027-c) → `userId` remis à vide ; un `User` qui a aussi un espace professionnel ne voit dans C7 que les rendez-vous **où il est client**, jamais les clients de son agenda.

**Risques connus, acceptés** (à relire par le PO, rien à coder de plus en V1) :
- **Numéro recyclé** par l'opérateur : le nouveau titulaire qui prouve le numéro voit l'historique de l'ancien. Il recevait déjà ses rappels : le risque existe sans compte. Si le PO le juge utile après le pilote : limiter « Passés » aux 12 derniers mois.
- **Réservation faite avec le numéro de quelqu'un d'autre** : le rendez-vous apparaît dans le compte du vrai titulaire (comme le rappel arrive déjà sur son WhatsApp). Il peut l'annuler.
- **Session de 60 jours** sur un téléphone prêté : « Se déconnecter » existe sur C7 ; pas de liste des appareils en V1.
- Code deviné : 3 essais par code et 10 codes par jour et par numéro, soit 30 essais sur un million de codes possibles : environ 1 chance sur 30 000 par jour et par numéro visé. Accepté.

## 9. Page « Confidentialité » (ticket 037, fusionné) : quoi ajouter

**Oui**, la page doit changer, et le changement se fait **dans 027-z** (le compte devient visible à ce moment-là ; avant, rien de faux n'est écrit). Pour le professionnel, ce qui touche ses codes WhatsApp se fait dans **040-z**. Contenu à écrire par le PO (fr, ar) :

| Partie | Ajout | Ticket |
|---|---|---|
| 2. Données, client | « Si vous créez un compte : votre numéro WhatsApp vérifié, et votre adresse e-mail si vous l'ajoutez. » | 027-z |
| 4. Destinataires, Meta | les **codes de connexion** s'ajoutent aux rappels et messages d'annulation (numéro du client ; numéro du professionnel avec 040-z) | 027-z, 040-z |
| 4. Destinataires, Resend | l'adresse e-mail **du client qui en a ajouté une**, pour son code (aujourd'hui : « du professionnel » seulement) | 027-z |
| 5. Durées | « Votre compte client : jusqu'à ce que vous le supprimiez depuis « Mes rendez-vous ». Vos rendez-vous restent chez chaque professionnel. » ; `retention.4` (codes) reste vraie : l'état d'envoi des codes (`AuthCodeMessage`, partie 2) est effacé dans les 24 h | 027-z |
| 6. Droits, client | « Vous pouvez supprimer votre compte depuis « Mes rendez-vous ». » | 027-z |
| 7. Cookies | ligne pour `rdv_login_prefill` : « Après une réservation, de quoi préremplir votre numéro sur la page de connexion, gardé 10 minutes au plus. » ; la session du client est couverte par `cookies.1` (le PO peut y ajouter « 60 jours, prolongée à chaque visite », réserve de sa recette du 037) | 027-z |
| `/suppression-compte` | la phrase prévue pour le client (place jaune de `suppression-compte.html`) | 027-z |

Le test `privacy-cookies-listed` (ticket 037) garantit la ligne du cookie ; une phrase du PO par ajout, relue en arabe.

## 10. Autres points des maquettes

- **Textes communs des codes** (C6, partie 10) : oui, un seul espace de noms `authCode.*` dans `packages/i18n` et **un seul composant d'écran du code** (saisie, « Recevoir un nouveau code », états 4a à 4i, interrogation de l'état d'envoi), écrit par 027-a, repris par 027-d, 027-e, 040-a, 040-b, 040-c. Les clés propres à un écran gardent leur préfixe (`clientLogin.*`, `proLogin.*`…). Le PO fixe les textes.
- **Numéro seulement « déclaré » tapé sur P1** (P1, partie 10) : confirmé, comme 040-b CA4 : compte neuf, la preuve tranche.
- **P9** : l'ancien numéro reste valable jusqu'au bon code sur le nouveau (Better Auth ne change `phoneNumber` qu'à `verify` avec `updatePhoneNumber`) ; les sessions ouvertes ne sont **pas** fermées. Confirmé.
- **« Visio ouverte » sur C7** : `isVideoAccessOpen` (`packages/domain/src/video/video-access.ts`), la même règle que l'agenda ; calcul sur le serveur.
- **Lien « Espace professionnel »** en bas de C6 : simple lien vers `/pro/connexion`, aucun effet technique.

## 11. Ordre des tickets

`027-a` → (`027-b` et `027-f` en parallèle : `027-f` ne touche pas C7) → `027-c` → `027-d` → `027-e` → `027-z` ; `040-a` après `027-d` ; `040-b` et `040-c` ensemble après `040-a` (et `027-e` pour `040-b`) ; `040-z` après `027-z`. Seul changement : l'ajout de `027-f`, qui doit être fusionné avant `027-z`.
