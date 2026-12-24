# Tri des tickets restants : code faisable sans comptes / ce qui attend les comptes

- **Auteur** : architecte
- **Date** : 2026-12-24
- **Demande** : chef de projet, après la consigne du porteur « tout le code faisable sans ses comptes fini avant le 31/12/2026 ».
- **Base lue** : `develop` à jour (commit 5dc48d2, PR #119), fiches de `docs/tickets/`, `packages/integrations`, `apps/web/src/server`, `apps/web/src/auth`, `apps/jobs`, `render.yaml`, `docs/deploiement.md`.
- **Rien n'est modifié** : ni fiche ni code. Les sous-tickets ci-dessous sont des **propositions** ; le PO fixe l'ordre et les textes, le chef de projet crée les fiches.

## 1. Tickets non terminés

Statut autre que « terminé » ou « corrigé » au 2026-12-24 :

| Ticket | Nature | Ce qui reste |
|---|---|---|
| 012 | branchement Resend | tout (aucun code d'envoi réel) |
| 021 (parent), 021-z | rappels WhatsApp réels | allumage, modèles Meta, essais ; le vrai client Meta **existe déjà** (`cloud-api-whatsapp-client.ts`, 021-a) |
| 022 (parent), 022-z | visio LiveKit réelle | essais, webhook déclaré, modèle `rappel_visio` ; le vrai service **existe et a été essayé** par le porteur le 2026-12-18 |
| 026 | Play Store en test fermé | tout |
| 027 (parent), 027-z | rendre visible le compte client | **du code reste** (proposition sur C3, témoin de préremplissage, liens « Mes rendez-vous », lignes de la page « Confidentialité », e-mail d'ajout d'adresse) ; le code de connexion WhatsApp part **toujours vers le faux** (`apps/web/src/server/whatsapp/auth-code-whatsapp-client.ts`) |
| 028 | mise en production | garde de configuration, plan Render de production, pas-à-pas ; le reste est aux comptes |
| 029 | vérification finale | la partie automatique peut tourner dès maintenant avec les faux |
| 040 (parent), 040-z | rendre visible la connexion WhatsApp du professionnel | trois retouches (CA6 à CA8) et les tests « interrupteur allumé » |
| 013, 027-g | terminés, mais essai réel en attente | seulement l'essai avec les clés Google (B) |

## 2. Faits vérifiés dans le code (2026-12-24)

1. **WhatsApp** : `CloudApiWhatsAppClient` (Graph API v27.0, vérifiée le 2026-12-16), `createWhatsAppClient` (`WHATSAPP_MODE`), signature des webhooks, abonnement (GET), lecture des événements : faits. La tâche planifiée (`apps/jobs/src/index.ts`) choisit déjà le client par `WHATSAPP_MODE`. **Mais** le site envoie les codes de connexion par un faux **codé en dur** (`getAuthCodeWhatsAppClient`), même avec `WHATSAPP_MODE=real` : à brancher (sous-ticket 027-y).
2. **Forme du message `code_connexion`** (`whatsapp-code-services.ts`) : code dans le corps et dans le bouton (`urlButton: { index: 0, value: code }`). C'est la forme que Meta documente pour un modèle d'authentification à bouton « Copier le code » : bouton créé en `otp`/`copy_code`, envoyé en `sub_type: "url"`, `index: "0"` (documentation Meta « Copy code authentication templates », lue le 2026-12-24). Le code est en chiffres : l'encodage d'URL du client ne le change pas. À confirmer par l'aperçu de Meta au 027-z (déjà prévu dans la fiche).
3. **E-mail** : seulement l'interface `EmailSender` et `FakeEmailSender`. `getEmailSender()` (`apps/web/src/auth/server.ts`) rend toujours le faux. `EmailMessage` n'a ni langue ni HTML : impossible aujourd'hui d'afficher un e-mail arabe de droite à gauche (CA2 du 012).
4. **Visio** : `LiveKitVideoService`, `createVideoService` (`LIVEKIT_MODE`), webhook LiveKit : faits et essayés en recette. Rien à coder pour le 022-z, sauf le modèle `rappel_visio` (partie des modèles Meta).
5. **Notifications** : vrai envoi déjà branché (clés VAPID seulement).
6. **Production** : une seule garde existe (`assertProductionPrivacySettings` dans `next.config.ts`, marqueur `SEARCH_INDEXING=1`). Rien ne vérifie `SITE_URL`, `BETTER_AUTH_URL`, les modes « réels » ni les interrupteurs. Le jeu de démonstration ne refuse que `NODE_ENV=production`, absent pendant le build Render : la garde `DEMO_DATA=allowed` du CA7 du 028 **n'existe pas**.
7. **Render** : `render.yaml` ne décrit que la recette (gratuite) ; la tâche planifiée est en commentaire (elle coûte, accord de dépense du porteur). Render accepte depuis février 2026 un **chemin de fichier personnalisé** par Blueprint (journal des changements de Render, lu le 2026-12-24) : un `render.production.yaml` peut être fusionné **sans effet** tant que le porteur n'a pas créé le Blueprint de production.
8. **Android** : `release.yml` fabrique déjà l'`.aab` ; `ANDROID_CERT_SHA256` accepte plusieurs empreintes (celle du Play Store s'ajoute).

## 3. Documentation officielle vérifiée le 2026-12-24

- **Resend**, envoi : `POST https://api.resend.com/emails`, `Authorization: Bearer <clé>`, corps `from` (avec nom affiché possible), `to`, `subject`, `text`, `html` ; en-tête facultatif `Idempotency-Key` (256 caractères au plus, valable 24 h) ; réponse `{ "id": "…" }`. https://resend.com/docs/api-reference/emails/send-email
- **Resend**, erreurs : 400/422 champs invalides ; 401 clé absente ou invalide ; **403 `validation_error` « vous ne pouvez envoyer qu'à votre propre adresse »** sans domaine vérifié, et 403 domaine d'expéditeur non vérifié ; 429 `rate_limit_exceeded`, `daily_quota_exceeded`, `monthly_quota_exceeded` ; 500 `application_error` ; 503 `service_unavailable`. https://resend.com/docs/api-reference/errors
- **Resend**, débit : 10 requêtes par seconde par équipe ; en-têtes `retry-after`, `ratelimit-*`, `x-resend-daily-quota` (offre gratuite, remis à zéro à minuit UTC). Le chiffre du quota gratuit (100 par jour, 3 000 par mois d'après la fiche 012) n'est pas écrit sur cette page : à relever sur la page des prix au ticket. https://resend.com/docs/api-reference/rate-limit
- **Meta**, modèles : création `POST /{version}/{WABA-ID}/message_templates` (`name`, `language`, `category`, `components`) ; liste et état `GET /{version}/{WABA-ID}/message_templates?name=…` (champ `status`). https://developers.facebook.com/documentation/business-messaging/whatsapp/reference/whatsapp-business-account/template-api
- **Meta**, authentification « Copier le code » : un seul bouton, libellé de 25 caractères au plus, ni adresse, ni média, ni émoji dans le corps ; refaire un GET après création (Meta change le type du bouton en URL). https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/authentication-templates/copy-code-button-authentication-templates/
- **Render**, chemin de Blueprint personnalisé : https://render.com/changelog/blueprints-now-support-custom-filenames-and-paths

## 4. A — Code faisable et testable maintenant

Règle commune : aucun appel réseau réel en test (fonction `fetch` remplacée, comme `cloud-api-whatsapp-client.test.ts`) ; aucun interrupteur allumé en recette par ces tickets ; aucune clé dans le dépôt. Noms de variables fixés ici pour que les tickets avancent en parallèle : **`EMAIL_MODE`** (`fake` par défaut | `real`), **`EMAIL_FROM`** (expéditeur, par ex. `Rendo <…>`), `RESEND_API_KEY` (déjà dans `.env.example`).

### 012-a — Client Resend réel, choisi par `EMAIL_MODE` (S)
- **Périmètre** : `ResendEmailSender implements EmailSender` écrit contre l'API ci-dessus ; `createEmailSender({ mode, apiKey, from, fake })` et `readEmailMode` sur le modèle de `createWhatsAppClient` (valeur inconnue refusée ; `real` sans clé ni expéditeur refusé) ; `getEmailSender()` passe par cette fabrique ; `.env.example` et le tableau des variables de `docs/deploiement.md` complétés.
- **Règles** : délai de 10 s par tentative ; **3 tentatives** au plus, espacées (par ex. 0,5 s puis 1,5 s, ou `retry-after` s'il est plus court que 3 s), seulement sur réseau coupé, délai dépassé, 429 `rate_limit_exceeded`, 500, 503 ; **jamais** sur 400, 401, 403, 422 ni sur un quota journalier ou mensuel ; **une même `Idempotency-Key`** (UUID tiré une fois par message) pour les trois tentatives, pour ne jamais envoyer deux codes ; `EmailSendError` porte une cause classée (`REJECTED`, `QUOTA`, `UNAVAILABLE`, `SANDBOX_RECIPIENT` pour le 403 « votre propre adresse ») ; journal avec `maskEmailAddress` seulement, jamais le corps (il contient le code) ni la clé ; adresse `.invalid` refusée sans appel.
- **Fichiers** : `packages/integrations/src/email/resend-email-sender.ts` (+ `.test.ts`), `create-email-sender.ts` (+ `.test.ts`), `index.ts` ; `apps/web/src/auth/server.ts` ; `.env.example` ; `docs/deploiement.md` (tableau seulement).
- **Tests** : corps et en-têtes exacts ; nouvelle tentative avec la même clé d'idempotence ; pas de nouvelle tentative sur 403 et 422 ; classement du 403 « propre adresse » ; délai dépassé ; aucune adresse complète ni clé dans le journal ; mode `fake` par défaut ; mode inconnu refusé. Le message « réessayez » existant à l'écran reste vrai (test d'intégration existant avec `shouldFail` à garder vert).
- **Dépend de** : rien. **Parallèle** : oui.

### 012-b — E-mails lisibles en arabe, expéditeur et texte de l'ajout d'adresse (S)
- **Périmètre** : `EmailMessage` reçoit `locale` ; le vrai envoi ajoute une version HTML **minimale** (aucune image, aucun style distant) : texte échappé dans `<div dir="rtl" lang="ar">` (ou `dir="ltr" lang="fr"`), `<br>` pour les retours à la ligne ; le texte simple reste envoyé. Nom d'expéditeur (texte du PO, CA « Textes exacts » du 012). Réserve de la recette PO du 027-e reportée au 027-z : l'ajout d'adresse (`attachProvenEmail`, type `change-email`) prend `email.addEmailCode.subject`/`.body` au lieu de `email.loginCode` (textes de la fiche 027-e, recette PO du 19/12) ; **la fiche 027-z est à mettre à jour par le PO** pour noter que ce point est fait ici.
- **Fichiers** : `packages/integrations/src/email/` (rendu HTML, tests), `apps/web/src/auth/login-code-email.ts` (+ test), le constructeur de l'e-mail d'ajout d'adresse, `packages/i18n` (deux clés fr/ar).
- **Tests** : HTML échappé (`<`, `&`), `dir` et `lang` selon la langue ; faux `EmailSender` : sujet `addEmailCode` pour un ajout d'adresse, `loginCode` pour une connexion ; clés présentes en fr et ar (contrôle de clés existant).
- **Dépend de** : 012-a (mêmes fichiers). Arabe dans la relecture de la décision 55 (B).

### 021-y — Modèles WhatsApp décrits dans le dépôt, script de dépôt et d'état (M)
- **Pourquoi** : huit dépôts à faire en recette (quatre modèles × fr, ar), **à refaire sur le compte de production** au 028, avec des règles de Meta faciles à rater (pas de variable en début ni en fin de corps, espaces insécables, ordre des boutons). Les écrire une fois, contrôlées par des tests, évite les refus et les écarts avec les écrans (P6 montre l'aperçu du message).
- **Périmètre** :
  1. `packages/integrations/src/whatsapp/templates/` : définitions de `rappel_sur_place`, `rappel_visio`, `annulation_par_le_professionnel` (catégorie `UTILITY`) et `code_connexion` (`AUTHENTICATION`, recommandation de sécurité, expiration 5 min, bouton `copy_code`) en `fr` et `ar`, **construites à partir des clés `whatsapp.*`** de `packages/i18n` (une seule source de texte), avec variables nommées et exemples. Le bouton URL de `rappel_visio` porte la base d'adresse fixe (`https://rendo.ma/visio/{{1}}` : d'où la décision du PO du 2026-12-16, domaine acheté avant le dépôt).
  2. Commandes `pnpm --filter @rdv/integrations wa:templates:print` (JSON prêt à coller dans le gestionnaire WhatsApp, sans aucun secret), `wa:templates:submit` et `wa:templates:status` (Graph API, `WHATSAPP_WABA_ID` et `WHATSAPP_TOKEN` lus dans l'environnement du terminal du porteur, jamais écrits dans un fichier), et `wa:hello` (envoie le modèle `hello_world` fourni par Meta au numéro donné : vérifie jeton et identifiant du numéro **avant** l'acceptation des modèles). Aucune de ces commandes ne tourne en CI.
- **Fichiers** : `packages/integrations/src/whatsapp/templates/*.ts` (+ tests), `packages/integrations/scripts/*.mjs`, `package.json` du paquet, `docs/deploiement.md` (usage).
- **Tests** : le corps de chaque modèle, variables remplacées par les exemples, est **identique** à `buildReminderMessage` / `buildCancelledByProMessage` ; aucune variable en premier ni en dernier ; longueurs (corps 1 024, pied 60, bouton 25 caractères) ; ordre des boutons (« Je confirme », « J'annule », « Rejoindre la visio » en n° 2, constante déjà utilisée par `send-due-reminders.ts`) ; espaces insécables gardés en fr ; libellés des boutons identiques à ceux que lit `readReminderReplyButton` (sinon les réponses ne seraient pas reconnues) ; requêtes Graph exactes avec `fetch` simulé ; aucun jeton dans la sortie.
- **Dépend de** : rien (textes déjà fixés par le PO). **Parallèle** : oui. Vérifier le jour du ticket la forme exacte des champs (`parameter_format`, exemples nommés) dans la documentation Meta, avec la date.

### 027-y — Codes de connexion WhatsApp par le client choisi par `WHATSAPP_MODE` (S)
- **Périmètre** : `getAuthCodeWhatsAppClient()` passe par `createWhatsAppClient({ mode: WHATSAPP_MODE, accessToken, phoneNumberId, fake: { outboxDirectory, messageIdPrefix } })`. Sans danger avant le 027-z : C6, la preuve sur P2 et la connexion WhatsApp du professionnel restent fermées par `CLIENT_ACCOUNT_VISIBLE` et `PRO_WHATSAPP_LOGIN_VISIBLE`. Commentaires du fichier et de `whatsapp-code-services.ts` mis à jour.
- **Tests** : `fake` ou absent → faux avec le dossier de dépôt (les e2e ne changent pas) ; `real` → vrai client ; `real` sans clés → erreur claire au premier usage, sans clé dans le message ; test du corps envoyé pour `code_connexion` par `buildTemplateRequestBody` (corps `[code]`, bouton `sub_type: "url"`, `index: "0"`).
- **Dépend de** : rien. **Parallèle** : oui.

### 027-z-a — Partie « code » du 027-z, derrière `CLIENT_ACCOUNT_VISIBLE` (M)
- **Périmètre** (tout est déjà spécifié dans la fiche 027-z, « Décisions » du 2026-12-19 et du 2026-12-23) : encadré « Créer mon compte » sur C3 (bouton à contour, sous « Terminé ») ; action `startClientAccountFromBookingAction(slug)` et témoin signé `rdv_login_prefill` (10 min, `Path=/connexion`), `booking-receipt-cookie.ts` rendu générique ; `findBookingReceiptPhone` dans `@rdv/db` ; numéro prérempli sur `/connexion`, aucun code envoyé sans appui, témoin effacé après connexion ; `getSessionUser()` complété du numéro prouvé ; cas « même numéro » et « autre numéro » sur C3 ; liens `clientAppointment.myAppointments` (bas de C4) et `booking.footer.myAppointments` (pied de C1) ; lignes « compte client » de « Confidentialité » et de `/suppression-compte` sous `isClientAccountVisible()`, en gardant les clés du 027-g ; `privacy.section.cookies.7` ; `privacy.retention.4` remplacé ; `privacy.updatedOnWithClientAccount`.
- **Ne fait pas** : allumer l'interrupteur, le modèle Meta, l'essai réel (B).
- **Tests** : unitaires du témoin (signature, expiration, chemin) ; intégration de `findBookingReceiptPhone` (rendez-vous annulé → rien ; cloisonnement) ; e2e sur le serveur de test **avec** l'interrupteur allumé (C3 → C6 prérempli → code du faux → C7) et **sans** (rien d'affiché, `/connexion` introuvable) ; axe et captures dans les trois thèmes pour C3 (matrice réduite, 6 captures) ; test `privacy-cookies-listed`.
- **Captures** : à faire valider par le porteur (changement visible, même s'il reste caché en recette).
- **Dépend de** : rien de A. **Pas en même temps** qu'un ticket qui touche `privacy.json`, C1, C3 ou C4.

### 040-y — Retouches et tests du 040-z (S)
- **Périmètre** : CA6 (regroupement par paires du nouveau numéro dans « Connexion par WhatsApp » ; ligne de P9 et carte de P11 lisibles au-dessus de la barre du bas sur téléphone) ; CA7 (icône « œil barré » décorative sur l'aide de l'adresse de P2, pour un professionnel entré par WhatsApp) ; CA8 (maquette `p1-connexion-whatsapp.md`, partie 6, alignée : documentation seulement) ; CA5 pour la partie tests : e2e des parcours P1/P2/P9 avec `PRO_WHATSAPP_LOGIN_VISIBLE=true`, sans changer la valeur par défaut du code (faux).
- **Tests** : e2e de la saisie groupée ; contrôle de la barre du bas à 320 px et police 200 % ; captures des trois thèmes pour P2 et le sous-écran.
- **Dépend de** : rien. **Parallèle** avec 027-z-a (écrans différents), pas avec un ticket sur P2, P9 ou P11.

### 028-a — Garde de configuration de production et garde du jeu de démonstration (M)
- **Périmètre** : un module unique `apps/web/src/server/production-config.ts` (fonction pure `findProductionConfigProblems(env)` qui rend des **noms** de réglages, jamais de valeurs), appelé par `next.config.ts` (build et démarrage, comme la garde du 037) et par le démarrage de `apps/jobs`. Marqueur de production : `SEARCH_INDEXING=1`, comme le 037 (un seul marqueur dans le projet). En production, refus si : `SITE_URL` absente, pas en HTTPS ou pas sur le domaine du produit ; `BETTER_AUTH_URL` différente de `SITE_URL` ; `EMAIL_MODE`, `WHATSAPP_MODE`, `LIVEKIT_MODE` différents de `real` ou clés manquantes (`RESEND_API_KEY`, `EMAIL_FROM` sur le domaine du produit ; `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` ; trois clés LiveKit) ; une seule des deux clés Google ; `REMINDERS_VISIBLE`, `VIDEO_VISIBLE`, `CLIENT_ACCOUNT_VISIBLE`, `PRO_WHATSAPP_LOGIN_VISIBLE` pas à `true` (décision du 2026-12-15 : les deux derniers vrais dès l'ouverture) ; `STAGING_MANAGE_LINK_VISIBLE`, `FAKE_EMAIL_OUTBOX_DIR`, `FAKE_WHATSAPP_OUTBOX_DIR`, `PUSH_MODE=fake` présents. Hors production : **avertissements** au journal seulement (par ex. `REMINDERS_VISIBLE=true` avec `WHATSAPP_MODE` faux, interrupteur du compte client allumé avec WhatsApp faux). Jeu de démonstration : `db:seed` refuse quand `RENDER=true` sans `DEMO_DATA=allowed` (CA7 du 028) ; `render.yaml` de la recette reçoit `DEMO_DATA=allowed`.
- **Tests** : unitaires, un cas par règle ; aucun nom de valeur dans les messages ; recette actuelle (variables connues) → aucun refus ; test du refus du jeu de démonstration.
- **Dépend de** : noms fixés ci-dessus (pas d'attente du 012-a). **Parallèle** : oui.
- **Attention** : la ligne `DEMO_DATA=allowed` de `render.yaml` et la garde de `seed.ts` vont **dans la même PR** ; la garde seule casserait le build de la recette.

### 028-b — Plan Render de production dans un fichier à part (S)
- **Périmètre** : `render.production.yaml` : site `rendo` (branche `main`, offre payante, `preDeployCommand: pnpm db:deploy`, **sans** `db:seed`, `healthCheckPath: /api/health`), tâche planifiée `rendo-jobs` (toutes les 5 min, `BETTER_AUTH_SECRET` repris du site), base `rendo-db` (PostgreSQL 18, Francfort, offre payante, aucune connexion depuis Internet) ; valeurs publiques écrites (`SITE_URL`, `BETTER_AUTH_URL`, `SEARCH_INDEXING=1`, modes `real`, interrupteurs `true`) ; toutes les clés en `sync: false`. Aucun effet à la fusion : le porteur crée lui-même le Blueprint en donnant ce chemin. Offres et sauvegarde continue à vérifier dans la documentation Render le jour du ticket (date notée).
- **Tests** : `tests/render-blueprint.test.ts` étendu : aucun secret, branche `main`, pas de `db:seed`, région Francfort, variables exigées par 028-a toutes déclarées (le test lit la liste de 028-a s'il est fusionné, sinon une liste écrite).
- **Dépend de** : 028-a pour la liste des variables (ou écrite en double puis reliée). **Parallèle** : oui.

### 028-c — Pas-à-pas des comptes, dans l'ordre (S, devops)
- **Périmètre** : dans `docs/deploiement.md`, un chapitre par compte, vérifié dans la documentation officielle le jour du ticket (dates notées) : **Resend** (compte, clé à droits « envoi seulement », `EMAIL_MODE`, `EMAIL_FROM`, limite « propre adresse » sans domaine ; plus tard enregistrements DNS du domaine) ; **Meta recette** (compte développeur, appli, portefeuille, numéro de test, destinataires déclarés, utilisateur système et jeton permanent, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, adresse du webhook de la recette et champs `messages` à cocher, usage des commandes du 021-y) ; **LiveKit** (adresse du webhook, clé de signature, projet de production UE) ; **production** (ordre : domaine → DNS → Blueprint `render.production.yaml` → Resend domaine → Meta vérification d'entreprise, numéro dédié, nom affiché, nouveaux dépôts de modèles → LiveKit production → Google : client de production et publication de l'écran d'autorisation → `ANDROID_CERT_SHA256` → alerte de panne Render) ; **passage de la recette en payant** (chapitre existant, à compléter).
- **Dépend de** : 012-a, 021-y, 028-b pour les noms et commandes (peut commencer en parallèle et se finir après eux).

### 026-a — Dossier de la fiche Play Store (S, devops + PO + designer)
- **Périmètre** : `docs/play-store/` : textes de la fiche fr et ar (PO : titre, description courte, longue, vouvoiement) ; réponses au questionnaire « sécurité des données » tirées de l'architecture, partie 9, et de la page « Confidentialité » (relues par le PO) ; réponses de la classification du contenu ; adresses à déclarer (`/confidentialite`, `/suppression-compte`) ; pas-à-pas de la console (CA1), vérifié dans l'aide Google Play le jour du ticket.
- **Dépend de** : rien. **Parallèle** : oui.

### 026-b — Captures et visuels de la fiche (S, designer + développeur)
- **Périmètre** : spec Playwright `e2e/tests/captures-play-store.spec.ts` (jeu de démonstration, téléphone, fr et ar, aux dimensions exigées par Google Play, à relever dans son aide le jour du ticket) ; icône 512 × 512 et image de présentation 1 024 × 500 (designer, identité du produit). Captures validées par le porteur.
- **Dépend de** : 027-z-a et 040-y si les captures doivent montrer le compte client et la connexion WhatsApp (sinon, à refaire). **Parallèle** avec 026-a.

### 029-a — Parcours de bout en bout des sept points et des précisions (M, qa)
- **Périmètre** : CA1 du 029 : un parcours par point (1 à 7) et par précision, Chromium et WebKit, téléphone et ordinateur, fr et ar, sur un serveur de test **où tous les interrupteurs sont allumés** et tous les services faux ; réunis dans `docs/tests.md`. Réutilise les specs existantes au lieu de les recopier ; CA2 ter (corriger et supprimer de bout en bout) inclus.
- **Dépend de** : 027-z-a, 040-y (sinon parcours incomplets). Pas de verdict final ici : le verdict du 029 se donne après les essais réels (B).

### 029-b — Contrôle axe de tous les écrans dans les trois thèmes (S, qa)
- **Périmètre** : CA2 : C1 à C7, P1 à P11, présentation, « Confidentialité », `/suppression-compte`, écrans à thème dans A, B, C ; compléter les trous de la couverture actuelle plutôt que tout refaire ; aucune violation critique ou sérieuse.
- **Dépend de** : 027-z-a (C3 complété). **Parallèle** avec 029-a, 029-c, 029-d.

### 029-c — Mesure de performance reproductible (S, devops)
- **Périmètre** : CA4 : commande locale qui construit le site, lance Lighthouse mobile avec réseau lent simulé sur C1 (trois thèmes) et la page de présentation, et compare au budget (partie 11 et complément du 2026-12-15 : 150 Ko de JavaScript initial pour la présentation, 180 Ko pour C1, affichage principal ≤ 2,5 s). Nouvelle dépendance de développement : version figée dans le ticket, accord de l'architecte (pas en CI au début : coût en minutes).
- **Dépend de** : rien. **Parallèle** : oui.

### 029-d — Relecture de sécurité (S, relecteur)
- **Périmètre** : CA6 : inventaire des routes et actions serveur, chacune avec son test « A ne voit rien de B » (fiches BUG pour les trous) ; aucun secret, numéro ou adresse complète dans les journaux (recherche dans le code des `console.*` et `log(`) ; en-têtes de sécurité présents ; garde de 028-a relue.
- **Dépend de** : 028-a de préférence. **Parallèle** : oui.

### Ordre et parallélisme proposés

| Vague | Sous-tickets (en parallèle) | Remarque |
|---|---|---|
| 1 (dès maintenant) | 012-a, 021-y, 027-y, 027-z-a, 040-y, 028-a, 026-a, 029-c | fichiers disjoints ; 027-z-a et 040-y ne touchent pas les mêmes écrans |
| 2 | 012-b (après 012-a), 028-b (après 028-a), 028-c (fin après 012-a, 021-y, 028-b), 026-b (après 027-z-a et 040-y) | |
| 3 | 029-a, 029-b, 029-d | les fiches BUG trouvées se corrigent avant le 31/12 |

Total : **15 sous-tickets** (4 M : 021-y, 027-z-a, 028-a, 029-a ; 11 S). Tenable avant le 31/12 si la vague 1 part le 24 ou le 25.

À ne pas confondre avec du code « sans compte » : **passer la recette en payant** (activer la tâche planifiée dans `render.yaml`, offres payantes) se prépare sur une branche en quelques lignes, mais **sa fusion vaut accord de dépense** du porteur (Render synchronise le Blueprint). Sans la tâche planifiée, aucun rappel réel ne part et aucun compte supprimé n'est effacé : c'est le premier prérequis du 021-z.

## 5. B — Ce qui attend les comptes ou la mise en ligne

| Ticket | Ce qui attend |
|---|---|
| 012 | compte Resend, clé (droits « envoi seulement ») saisie dans Render, `EMAIL_MODE=real`, essai réel sur la boîte du porteur (CA6), recette PO de l'e-mail reçu ; envoi à tous seulement avec le domaine vérifié (028) |
| 013, 027-g | clés Google de recette saisies, essais réels (CA7, CA12) |
| 021-z | domaine acheté **avant** le dépôt des modèles (décision du PO du 2026-12-16), recette passée en payant (tâche planifiée), comptes Meta et numéro de test, destinataires déclarés, clés saisies, webhook déclaré, dépôt et acceptation des modèles (relecture arabe native avant), `WHATSAPP_MODE=real` et `REMINDERS_VISIBLE=true`, essais CA4/CA5 et suppression de compte, limites notées |
| 022-z | `rappel_visio` accepté, webhook LiveKit déclaré, `VIDEO_VISIBLE` aussi sur la tâche planifiée, essais Android, iPhone emprunté, 4G, coupure ; console LiveKit sans enregistrement ; mesure des données d'une séance |
| 026 | compte Google Play (25 USD), fiche remplie, `.aab` envoyé, empreinte de la clé du Play Store ajoutée à `ANDROID_CERT_SHA256`, APK installé à la main désinstallé, 12 testeurs pendant 14 jours si compte personnel |
| 027-z | `code_connexion` accepté (texte imposé relevé par l'aperçu de Meta), relecture arabe native (décision 55), `CLIENT_ACCOUNT_VISIBLE=true` en recette, essai réel, captures validées |
| 040-z | `PRO_WHATSAPP_LOGIN_VISIBLE=true` en recette, essai réel (ordinateur et appli Android), chronométrage des deux chemins, essais du plafond abaissé et du client devenu professionnel |
| 028 | domaine et DNS, Blueprint de production créé (dépense), vérification d'entreprise Meta, numéro dédié et nom affiché, modèles redéposés, projet LiveKit de production, domaine vérifié chez Resend, client Google de production et écran publié, toutes les clés saisies, lecture de `X-Forwarded-For` derrière Render vérifiée, alerte de panne, essai complet en production, formalité CNDP (hors ticket) |
| 029 | TalkBack et VoiceOver, iPhone, chronométrage par une personne extérieure, « visio en un geste » sur Android et iPhone, recette PO générale, verdict final |
| 021, 022, 027, 040 (parents) | se ferment avec leur ticket « z » |

## 6. Points pour le porteur (par le chef de projet)

1. **Passer la recette en payant** (tâche planifiée ≈ 1 $ par mois minimum, site et base ≈ 13 $ par mois, budget déjà accepté) : premier prérequis des essais réels du 021-z. *Recommandation : oui, dès que les comptes Meta sont ouverts.* **Par défaut : oui à ce moment-là.**
2. **Domaine `rendo.ma`** : à acheter **avant** le dépôt des modèles WhatsApp (l'adresse de la visio est fixée dans `rappel_visio`). *Recommandation : l'acheter en même temps que l'ouverture des comptes Meta.* **Par défaut : oui.**
