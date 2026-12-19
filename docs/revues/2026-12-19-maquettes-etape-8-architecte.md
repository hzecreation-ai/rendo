# Avis de l'architecte — maquettes de l'étape 8 (site installable, notifications, confidentialité)

*2026-12-19, architecte. Avant le code. Porte sur `docs/design/maquettes/site-installable.md`, `notifications.md`, `confidentialite.md` (versions 1 du 2026-12-19) et les fiches 023, 024, 025, 026, 037. Décision technique consignée dans l'ADR 009 (`docs/decisions/009-site-installable-hors-ligne-notifications.md`, proposée).*

**Verdict** : les trois maquettes sont **faisables avec la stack figée, sans nouvelle dépendance** (`web-push` 4.0.0 est déjà prévue par l'architecture, partie 3.3 ; licence MPL-2.0, Node ≥ 16, vérifié le 2026-12-19 sur [npm](https://registry.npmjs.org/web-push/latest)). Trois corrections à reporter dans les critères des maquettes : (1) la page « Confidentialité » a **deux adresses** (`/confidentialite` et `/ar/confidentialite`), comme `/suppression-compte`, et non une adresse avec la langue par cookie ; (2) le service worker ne garde **aucun cache** (la page hors ligne est écrite dans son code) ; (3) Lighthouse ne vérifie plus l'installation : la preuve passe par un test du manifeste et l'essai sur le téléphone.

Documentation vérifiée le 2026-12-19 :
- Render, durée des journaux : 7 jours (espace Hobby), 14 jours (Pro), 30 jours (Scale, Enterprise) — [render.com/docs/logging](https://render.com/docs/logging).
- Chrome, critères d'installation : HTTPS ; manifeste avec `name` ou `short_name`, icônes 192 et 512, `start_url`, `display` parmi `fullscreen`, `standalone`, `minimal-ui`, `window-controls-overlay`, `prefer_related_applications` absent ou faux ; un geste et 30 s sur la page — [web.dev/articles/install-criteria](https://web.dev/articles/install-criteria).
- Lighthouse a **retiré la catégorie PWA** (version 12, suite aux nouveaux critères de Chrome) ; les vérifications d'installation restent dans les outils du navigateur (onglet Application) — [blog Chrome](https://developer.chrome.com/blog/update-install-criteria), [notes de version Lighthouse](https://www.github.com/GoogleChrome/lighthouse/releases).
- Next.js, manifeste : convention `app/manifest.(json|webmanifest|ts)` à la racine de `app` (doc mise à jour le 2026-03-03) — [nextjs.org](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/manifest). La doc ne dit pas comment limiter le lien à certaines pages : on n'utilise donc **pas** cette convention (voir 2.1).
- Faits du code relus le 2026-12-19 : codes de connexion 6 chiffres, **5 minutes**, 3 essais, empreinte seule (`packages/domain/src/auth/login-code.ts`, `apps/web/src/auth/auth.ts`) ; session 60 jours glissants ; cookies `rendo.session_token` (`__Secure-` en HTTPS), `NEXT_LOCALE` (1 an), `rdv_booking` (1 h), `agendaView` (1 an), `rdv_client_deleted` (1 min) ; `PushSubscription.endpoint` unique (schéma) ; mots réservés `hors-ligne`, `sw.js`, `manifest.webmanifest` déjà présents (`slug.ts`) ; CSP `default-src 'self'` et `'unsafe-inline'` pour scripts et styles (`security-headers.ts`) ; aucune purge de la table `Verification` aujourd'hui.

---

## 1. Page « Confidentialité » (037)

### 1.1 Réglages : noms et validation
Noms **confirmés** : `CONTACT_EMAIL` (déjà en place, ticket 036), `PRIVACY_CONTROLLER_NAME`, `CNDP_RECEIPT`. Ce ne sont pas des secrets (valeurs publiques), mais ils ne sont **jamais écrits dans le dépôt** (décision du porteur du 2026-12-18) : `.env.example` vide, `render.yaml` en `sync: false`, valeurs fictives dans `e2e/playwright.config.ts` et les tests (`contact@example.invalid`, `Exemple SARL`).

Un seul module `apps/web/src/server/privacy-settings.ts`, lu **à chaque requête** (comme `readContactEmail`, qu'il réutilise tel quel) :

| Réglage | Valide si | Sinon |
|---|---|---|
| `CONTACT_EMAIL` | règle actuelle de `readContactEmail` (adresse valide, mise en minuscules) | `null` : phrase omise |
| `PRIVACY_CONTROLLER_NAME` | espaces du bord retirés, espaces multiples réduits à un ; 2 à 120 caractères ; aucun caractère de contrôle | `null` : ligne omise |
| `CNDP_RECEIPT` | espaces du bord retirés ; 1 à 40 caractères parmi lettres latines, chiffres, espace, `/`, `.`, `-`, commençant par une lettre ou un chiffre | `null` : ligne omise, **un** avertissement au journal (nom du réglage seulement) |

**Aucune valeur par défaut dans le code** (« Exemple SARL » ne doit jamais pouvoir sortir en production) : les valeurs fictives vivent dans la configuration des tests.

**« Le site refuse de démarrer en production sans eux »** : d'accord sur le but, pas sur le moyen « planter le serveur à l'exécution » (la recette tourne aussi en `NODE_ENV=production`, et un serveur qui tombe coupe aussi la réservation des clients). Le seul marqueur de production du projet est `SEARCH_INDEXING=1` (`seo/site.ts`). Règle proposée :
- si `SEARCH_INDEXING=1` et que `PRIVACY_CONTROLLER_NAME` ou `CONTACT_EMAIL` manque ou est invalide, **`next.config.ts` lève une erreur claire** (« Réglage PRIVACY_CONTROLLER_NAME manquant : la page Confidentialité serait fausse ») ; ce fichier est lu à la fabrication **et** au démarrage : chez Render, le déploiement échoue et **l'ancienne version reste en ligne** ;
- ailleurs (poste, tests, recette) : lignes omises, comme sur `/suppression-compte` aujourd'hui ;
- la même garde couvre `/suppression-compte` (même réglage `CONTACT_EMAIL`), ce qui lève le risque noté au ticket 036 ;
- tests unitaires de la fonction de garde (présent, absent, invalide, avec et sans `SEARCH_INDEXING`).

### 1.2 Durées à afficher (`privacy.section.retention.items`)
| Ligne | Valeur | Condition technique |
|---|---|---|
| Codes de connexion | « valables **5 minutes** ; seule une empreinte est gardée, effacée dans les **24 heures** » | Ajouter la purge des lignes `Verification` expirées à la purge quotidienne de `apps/jobs` (03:00, tâche du ticket 021-c), avec un test d'intégration. On ne compte pas sur Better Auth pour effacer les codes jamais utilisés (rien dans le projet ne le garantit aujourd'hui). Les codes WhatsApp de l'étape 9 passent par la même table. |
| Journaux techniques | « sans numéro complet ; effacés au bout de **7 jours** » | Durée de Render pour l'espace **Hobby** (vérifiée le 2026-12-19). À changer en 14 jours si l'espace passe en Pro. Les journaux de la CI ne contiennent aucune donnée personnelle (rétention 7 jours côté GitHub, `deploiement.md`). |
| Session (pour la partie « Cookies ») | « 60 jours, prolongée quand vous revenez » | `SESSION_EXPIRES_IN_S`. |
| Appareils où les notifications sont activées | « jusqu'à ce que vous les désactiviez, vous déconnectiez de cet appareil ou supprimiez votre compte ; un appareil qui ne répond plus est retiré tout seul » | Voir 3.4 (déconnexion) et 3.3 (réponse 404 ou 410). |

Les autres durées de la maquette (copies de secours 7 jours, effacement du compte dans l'heure, cookies) sont exactes.

### 1.3 Destinataire « notifications » (`privacy.section.recipients.push`)
Les notifications passent par le service de notification **du navigateur ou du téléphone**, que nous ne choisissons pas : Google (Chrome, appli Android), Apple (iPhone), Mozilla (Firefox), Microsoft (Edge). Proposition de texte au PO : « Les notifications du professionnel, chiffrées : le service ne peut pas les lire. — Google, Apple, Microsoft ou Mozilla selon votre appareil ; sociétés américaines. » Ce que ce service voit : l'adresse d'abonnement de l'appareil, l'heure et la taille du message ; pas son contenu (chiffrement de bout en bout, norme RFC 8291).

### 1.3 bis Pays de Resend (demandé par le PO, fiche 037)
Resend est une société américaine. La région d'envoi se choisit **à la création du domaine d'envoi** parmi Virginie du Nord (`us-east-1`), Irlande (`eu-west-1`), São Paulo, Tokyo ; la doc ne donne pas de région par défaut ([Resend, régions](https://resend.com/docs/dashboard/domains/regions), vérifié le 2026-12-19). Recommandation au devops (domaine d'envoi, ticket 028) : **Irlande**. Texte proposé au PO : « L'adresse e-mail, pour envoyer un code de connexion. — Société américaine ; envoi depuis l'Irlande (Union européenne). » Tant que le domaine n'est pas créé en Irlande : « États-Unis ».

### 1.4 Cookies : liste exacte (à donner au PO)
| Cookie | Raison | Durée |
|---|---|---|
| `rendo.session_token` (`__Secure-rendo.session_token` en HTTPS) et autres `rendo.*` posés par la connexion | garder la connexion | 60 jours glissants |
| `NEXT_LOCALE` | langue choisie | 1 an |
| `rdv_booking` | afficher la confirmation de réservation (C3) | 1 heure au plus, effacé à la fermeture du navigateur |
| `agendaView` | affichage de l'agenda choisi (professionnel) | 1 an |
| `rdv_client_deleted` | confirmation après suppression d'un client (professionnel) | 1 minute au plus |

Rien d'autre aujourd'hui. Le service worker ne pose **aucun** cookie et ne garde aucune donnée (partie 2). Un test peut figer cette liste : chaque `cookies.set` du code doit avoir son nom dans un tableau de référence, sinon le test échoue (et rappelle de mettre la page à jour).

### 1.5 Adresses, langue, retour aux réglages
- **Deux adresses**, comme `/suppression-compte` (ticket 036) : `/confidentialite` (français, groupe `(landing)`) et `/ar/confidentialite` (arabe, mise en page `ar/`), rendues à chaque requête (`connection()`, pour lire les réglages). `alternates` : `canonical` sur sa propre adresse, `languages` fr, ar et `x-default` = français ; les deux ajoutées au plan du site (`seo/site.ts` l'annonce déjà). Le lien de langue passe d'une adresse à l'autre. **Corriger le CA1 de la maquette** (« même adresse, langue par cookie »).
- Ligne de P9 : vers l'adresse de la langue du professionnel, avec `?depuis=reglages`.
- `?depuis=reglages` : accepté ; **seule** la valeur `reglages` est lue, le lien est fixe (`/pro/reglages`), jamais une adresse tirée du paramètre. L'adresse canonique reste sans paramètre (pas de doublon pour les moteurs).
- Indexable en production : oui (pas de `noindex`) ; `confidentialite` est déjà un mot réservé.

---

## 2. Site installable et page hors ligne (023, 025)

### 2.1 Manifeste
- `display: "standalone"` **confirmé** (barre du téléphone gardée).
- Servi par un gestionnaire de route `app/manifest.webmanifest/route.ts` (type `application/manifest+json`), **pas** par la convention `app/manifest.ts`, pour choisir les pages qui s'y relient.
- Contenu : `id: "/pro"`, `start_url: "/pro"`, `scope: "/"`, `name` et `short_name` « Rendo », `description` (texte du PO), `lang: "fr"`, `dir: "ltr"`, `display: "standalone"`, `theme_color` et `background_color` `#F6F1E9`, icônes PNG 192 et 512 (`any`), 512 `maskable` **dans un fichier à part** (pas `"any maskable"`), 512 `monochrome`. Rien d'autre : pas de `shortcuts`, pas de `related_applications` ni `prefer_related_applications` (ce dernier empêcherait l'installation). `id` explicite : changer plus tard `start_url` ne créera pas une « autre » appli.
- **Relié** (`metadata.manifest` et `appleWebApp: { capable: true, title: "Rendo" }`) sur : `/`, `/ar`, P1 et toutes les pages `/pro/…`. **Non relié** sur : C1 à C7 (`/{slug}…`, `/rdv/…`, `/visio/…`, `/connexion`, `/mes-rendez-vous`) et les pages communes (confidentialité, suppression, introuvable, hors ligne). C'est la proposition du designer ; elle est juste : sans manifeste, Chrome ne propose pas d'installer la page d'un client.
- `scope: "/"` **confirmé** : dans l'appli installée, les liens internes (confidentialité, aperçu de sa propre page) restent dans l'appli.
- Garde-fou : test Playwright qui lit le HTML de C1, C4 et `/confidentialite` (aucun `rel="manifest"`) et celui de l'agenda (un seul) ; test unitaire des champs du manifeste (dont 192, 512, `maskable`, `prefer_related_applications` absent).
- Chrome sur Android peut afficher **de lui-même** une petite suggestion d'installation sur les pages du professionnel. Rendo n'affiche aucune invitation (hors périmètre), mais n'empêche pas celle de Chrome. Si le PO la trouve gênante après essai : quelques lignes (`beforeinstallprompt` + `preventDefault`), à noter dans 023.
- iPhone : le professionnel doit ajouter le site **depuis une page du professionnel** (P1 ou l'écran « Notifications ») pour que l'icône ouvre `/pro` en plein écran ; c'est bien ce que dit l'écran 3b de la maquette des notifications. À essayer sur un iPhone emprunté (iOS peut garder l'adresse de la page où l'on était : sans gravité, c'est une page `/pro`).
- **CA4 de 023 à corriger** : Lighthouse ne vérifie plus l'installation. Preuve = test unitaire du manifeste + onglet « Application » de Chrome (aucune erreur d'installation) + installation réelle sur le téléphone du porteur.

### 2.2 Service worker : sans aucun cache
Choix (ADR 009) : **la page hors ligne est écrite dans le code du service worker**, en texte, au moment de la fabrication ; le service worker n'utilise **pas** le stockage de cache du navigateur. Raisons : rien à garder, donc rien à oublier d'effacer (partie 5.3 tenue par construction) ; la page se met à jour d'elle-même quand son texte change (le code du service worker change, le navigateur installe la nouvelle version) ; pas de liste de fichiers à précharger.

- `/sw.js` : gestionnaire de route `app/sw.js/route.ts` rendu à la fabrication (`dynamic = "force-static"`), `Content-Type: text/javascript; charset=utf-8`, `Cache-Control: no-cache`. Le HTML de la page hors ligne est construit par une fonction pure (textes tirés de `@rdv/i18n`, couleurs de `brand`, logo et dessin en SVG en ligne, aucune police ni ressource externe), et la même fonction sert `/hors-ligne` (page visible, `noindex`, pour les captures, Playwright et axe). `hors-ligne` et `sw.js` sont déjà des mots réservés.
- Inscription : petit script dans les **trois** mises en page racines (`(landing)`, `ar`, `(app)`), après l'événement `load`, `navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" })`, **seulement** dans le site fabriqué (pas en `pnpm dev`). Il est donc aussi inscrit sur les pages des clients (sinon pas de page hors ligne pour eux) ; ce n'est pas un manifeste : aucune invitation à installer.
- `fetch` : ne traite **que** les navigations (`request.mode === "navigate"`, `GET`) ; réponse du réseau (avec le préchargement de navigation, `navigationPreload`, activé à l'activation, pour ne rien ralentir) ; **seulement en cas d'échec réseau** → la page hors ligne (`503`, `Cache-Control: no-store`). Une erreur du serveur (404, 500) passe telle quelle. Toutes les autres requêtes (API, images, scripts) ne sont pas touchées.
- Mise à jour : `skipWaiting()` à l'installation, `clients.claim()` à l'activation. Sans danger ici (aucun cache, aucun fichier versionné) ; aucune page n'est rechargée de force (CA2).
- « Réessayer » : `fetch("/hors-ligne", { method: "HEAD", cache: "no-store" })` (page fixe, ne touche pas la base) ; succès → `location.reload()` ; échec → `offline.stillOffline` dans `role="status"`. Événement `online` → un seul rechargement. Ne pas se fier à `navigator.onLine` seul.
- Script et styles de la page hors ligne en ligne : permis par la CSP actuelle.
- Le même fichier porte les gestionnaires `push` et `notificationclick` du ticket 024 (un seul service worker sur `/`).
- **CA2 et CA3 de la maquette à reformuler** : « `caches.keys()` est vide et le code de `/sw.js` n'appelle pas `caches` » (test) au lieu de « le cache ne contient que la page hors ligne ». Test Playwright hors ligne (`context.setOffline(true)`) en **Chromium seulement** (WebKit de Playwright ne gère pas bien les service workers) ; iPhone : essai à la main si un iPhone est disponible.
- Budget de C1 (CA3 de 023) : le script d'inscription fait quelques centaines d'octets ; `sw.js` est chargé après l'affichage. Mesure Lighthouse habituelle de C1 à refaire.

### 2.3 Appli Android (025) et lien vérifié
- La Trusted Web Activity vérifie le **domaine entier** (pas un chemin) : toutes les pages du site s'ouvrent sans barre d'adresse dans l'appli, y compris une page de client ouverte par le professionnel. C'est voulu.
- Configuration Bubblewrap (`apps/android/twa-manifest.json`) : `startUrl` `/pro`, `display` `standalone`, `themeColor`, `navigationColor` et `backgroundColor` `#F6F1E9`, `enableNotifications: true` (délégation, essai 006), icônes du ticket 023. L'adresse du site n'est pas écrite dans le dépôt (même procédé que l'essai 006 : remplacée à la fabrication).
- Identifiant de l'appli : **`ma.rendo.app`** (proposé ; l'essai utilisait `ma.rendo.essai`). Public et **définitif après la première mise en ligne sur le Play Store** : constante dans le code (`apps/web` pour `assetlinks.json`, `apps/android`), pas un réglage.
- `/.well-known/assetlinks.json` : gestionnaire de route, relation `delegate_permission/common.handle_all_urls`, identifiant `ma.rendo.app`, empreintes lues dans **`ANDROID_CERT_SHA256`** : une ou plusieurs empreintes SHA-256 séparées par des virgules (clé du porteur, puis clé de signature du Play Store au ticket 026). Chaque empreinte validée (`^([0-9A-F]{2}:){31}[0-9A-F]{2}$`, mise en majuscules) ; réglage absent ou invalide → 404 et un avertissement au journal. Réponse `application/json`, sans redirection (exigence de vérification d'Android).
- Barre du haut : la couleur de chaque page dans l'appli est à observer au ticket 025 ; crème partout est acceptable (avis du designer, partagé).
- Point pour le porteur au ticket 026 : l'appli installée à la main (signée par sa clé) et celle du Play Store (signée par Google) portent le même identifiant mais pas la même signature : il faudra **désinstaller** la première avant d'installer la seconde.
- Détection « dans l'appli Android » (pour choisir les étapes `denied.app` de 024) : à l'ouverture, `document.referrer` commence par `android-app://ma.rendo.app` ; l'information est gardée pour l'onglet (`sessionStorage`, un simple indicateur, aucune donnée).

---

## 3. Notifications Web Push (024)

### 3.1 Clés VAPID
- Réglages `VAPID_PUBLIC_KEY` et `VAPID_PRIVATE_KEY` (déjà dans `.env.example` et l'architecture, partie 5.4), **saisis par le porteur** chez Render, une paire **différente** pour la recette et la production. Tirage : outil fourni par `web-push` (aucune dépendance de plus), écrit dans un fichier hors du dépôt sans être affiché, comme à l'essai 006 ; pas-à-pas du devops dans `deploiement.md`.
- **Ne jamais changer les clés** une fois en service : tous les abonnements deviennent inutilisables (chaque professionnel doit réactiver). Si cela arrive : supprimer tous les `PushSubscription` de l'environnement.
- Contrôle : au premier usage, le serveur vérifie que la clé publique correspond à la clé privée (calcul local) ; clés absentes ou incohérentes → l'écran affiche « Pas disponibles ici » et `PushSender` ne fait rien, avec un avertissement au journal. Pas de blocage du démarrage (la fonction n'est pas indispensable au reste du site).
- La clé publique est donnée à l'écran « Notifications » par le serveur (propriété de page, lue à la requête), pas par une variable `NEXT_PUBLIC_…` figée à la fabrication.
- Contact VAPID (`subject`) : l'adresse `https://` du site (`siteOrigin`), pas une adresse e-mail (aucune donnée personnelle envoyée aux services ; Apple refuse un contact invalide — à confirmer à l'essai en recette sur iPhone).

### 3.2 Abonnement
- Route `POST /api/pro/notifications/abonnement` (session de professionnel obligatoire, 401/403 sinon) et `DELETE` (par `endpoint`). Enregistrement par `upsert` sur `endpoint` (déjà unique) : un navigateur réabonné par un autre compte passe à ce compte.
- **Liste blanche des services** (comme l'essai 006, contre l'envoi vers n'importe quelle adresse) : `https` seulement, hôtes `fcm.googleapis.com`, `updates.push.services.mozilla.com`, `web.push.apple.com`, `*.notify.windows.com` ; sinon 400.
- 10 appareils au plus par compte (le plus ancien retiré).
- Échec à l'enregistrement : `pushSubscription.unsubscribe()` côté navigateur, pour ne pas laisser d'abonnement à moitié (CA7 de la maquette).
- État affiché (CA1 de la maquette) : `Notification.permission`, `permissions.query({ name: "notifications" })` avec `onchange` **et** nouveau calcul au retour sur l'écran (`visibilitychange`, car `onchange` n'est pas fiable partout), `registration.pushManager.getSubscription()`. iPhone hors écran d'accueil : `PushManager` absent et `navigator.standalone` faux sur un iPhone ou iPad → étapes « Sur l'écran d'accueil » ; `PushManager` absent en écran d'accueil → iOS trop ancien.
- `Notification.requestPermission()` appelé **seulement** dans le gestionnaire du clic (CA2) : confirmé.

### 3.3 Envoi, appli fermée
- `PushSender` dans `packages/integrations` (interface + faux), `web-push` derrière. Appelé seulement depuis `apps/web` (réservation, webhook WhatsApp pour « Je confirme » / « J'annule », C4) : `apps/jobs` n'en a pas besoin (une annulation par le professionnel ne notifie pas).
- Après l'enregistrement, **après la réponse** (`after()` de Next.js) : l'action ne ralentit pas et n'échoue jamais à cause d'une notification (CA6). Délai d'attente de 5 s par envoi ; envois des appareils en parallèle ; erreurs au journal sans l'adresse d'abonnement.
- Options d'envoi : `TTL` **24 heures** (proposition du designer, acceptée) ; `urgency: "high"` (réveille un Android en veille) ; `topic` = identifiant du rendez-vous **sans tirets** (32 caractères, autorisé par la norme) : une notification pas encore livrée est remplacée par la plus récente du même rendez-vous.
- Réponse 404 ou 410 → abonnement supprimé (CA3) ; autres erreurs → journal, rien d'autre.
- Contenu chiffré (JSON) : `title`, `body`, `url` (`/pro/rendez-vous/{id}`), `tag` (identifiant du rendez-vous). **Rien d'autre** : ni numéro, ni identifiant de client, ni mode, ni métier. Texte entièrement mis en forme par le serveur (langue du professionnel, heure du Maroc) : le téléphone ne calcule aucune heure (partie 6.2).
- Avec un `TTL` de 24 h, « demain à 14 h 30 » pourrait arriver le lendemain et devenir faux. Le PO a tranché le même jour (fiche 024, S-062) : **toujours la date entière** (« mardi 22 décembre à 14 h 30 »). Cela règle le problème sans rien de plus côté technique.
- Service worker, `push` : `event.waitUntil(registration.showNotification(title, { body, tag, renotify: true, icon, badge, lang, dir, data: { url } }))`, **toujours** une notification affichée (sinon Chrome affiche un message générique et Safari retire l'abonnement après quelques envois muets). `icon` : icône crème et prune ; `badge` : symbole blanc sur transparent (`logo.md`). `renotify: true` : la mise à jour d'un même rendez-vous sonne de nouveau.
- `notificationclick` : fermer la notification, chercher une fenêtre du site (`clients.matchAll({ type: "window", includeUncontrolled: true })`), l'amener devant et l'envoyer sur `url`, sinon `clients.openWindow(url)` (dans l'appli Android, c'est l'appli qui s'ouvre : essai 006). Seules les adresses commençant par `/pro/` sont acceptées.
- **Session expirée → P1 puis P6** : P1 ne revient pas encore à l'adresse demandée. À ajouter au ticket 024 : paramètre `retour` sur P1, avec une règle comme `safeReturnPath` mais limitée aux adresses `/pro/…`.
- Notification d'essai : affichée par le service worker sans passer par le serveur (`registration.showNotification`) : confirmé.
- « Appli fermée » : marche dans l'appli Android et Chrome (essai 006, 2026-12-14). Sur ordinateur, Chrome et Edge doivent être lancés (au moins en arrière-plan) : une phrase de plus n'est pas nécessaire, l'écran dit déjà « sur cet ordinateur et ce navigateur ».

### 3.4 Vie privée
- **Déconnexion** : avant de déconnecter, la page désabonne l'appareil en cours (`unsubscribe()` + `DELETE`). Sinon, un ordinateur partagé continuerait à recevoir les noms des clients. Sans JavaScript, l'abonnement reste et sera retiré au premier 404/410 : acceptable. Suppression du compte : déjà en cascade (partie 5.5).
- Variante A (nom + moment) : sans objection technique ; le contenu est chiffré jusqu'au téléphone, l'écran verrouillé dépend du réglage du téléphone (exact).

---

## 4. Ce qui change dans les fiches (proposé, à reprendre par le chef de projet)
- **023** : CA1 `standalone` ; CA2 « aucun cache » (et non « page hors ligne en cache ») ; CA4 sans Lighthouse (test du manifeste + onglet Application + téléphone) ; manifeste relié seulement aux pages du professionnel, P1 et la présentation.
- **024** : `topic`, `urgency`, `TTL` 24 h, date entière (décision du PO), liste blanche des services, `after()`, désabonnement à la déconnexion, `retour` sur P1 limité à `/pro/…`.
- **025** : identifiant `ma.rendo.app`, réglage `ANDROID_CERT_SHA256` (liste), JDK 17 exactement, build-tools 36.1.0, plateforme Android 36 (essai 006).
- **026** : empreinte du Play Store ajoutée à `ANDROID_CERT_SHA256` ; désinstaller l'appli d'essai avant celle du Play Store.
- **037** : deux adresses, trois réglages validés, garde de production dans `next.config.ts`, purge des codes, durées et cookies ci-dessus, destinataire « notifications ».

## 5. Points incertains (à lever dans les tickets)
- Rendu de la couleur de la barre du haut par page dans l'appli Android (025).
- Comportement d'iOS pour l'adresse d'ouverture d'un site ajouté depuis une page `/pro/…` et refus éventuel d'Apple d'un contact VAPID (024, essai sur iPhone emprunté).
- Suggestion d'installation affichée par Chrome sur les pages du professionnel (023, à observer).
- Espace Render : si la production passe en espace Pro, la durée des journaux devient 14 jours (texte de 037 à changer).

## 6. Questions au porteur
Aucune nouvelle question technique. L'identifiant `ma.rendo.app` est définitif après publication : il est noté pour qu'il le voie au ticket 025, sans choix de sa part (proposition par défaut).

Sources : [Render, journaux](https://render.com/docs/logging) ; [web.dev, critères d'installation](https://web.dev/articles/install-criteria) ; [Chrome, nouveaux critères et retrait de la catégorie PWA de Lighthouse](https://developer.chrome.com/blog/update-install-criteria) ; [Lighthouse, notes de version](https://www.github.com/GoogleChrome/lighthouse/releases) ; [Next.js, manifeste](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/manifest) ; [npm, web-push](https://registry.npmjs.org/web-push/latest). Consultés le 2026-12-19.
