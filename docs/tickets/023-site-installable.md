# Ticket 023 — Site installable : icône, plein écran, page hors ligne (PWA)

- **Statut** : terminé — fusionné dans develop (19/12/2026, PR #88)
- **Taille** : S
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Ticket parent** : aucun
- **Dépendances** : 007, 032-a ; identité du produit validée (icône de l'appli) ; nom du produit choisi (nom affiché sous l'icône) ; maquette de la page « hors ligne » validée
- **Besoins** : périmètre point 7 (appli mobile) ; décision « iPhone : le professionnel ajoute le site à son écran d'accueil » ; architecture parties 3.1, 5.3 (rien hors ligne), 7.2 ; ADR 001
- **Recette PO** : requise (nom, icône, texte hors ligne)
- **Maquette** : `docs/design/maquettes/site-installable.html` et `.md` (designer, 2026-12-19) — à valider par le porteur
- **Branche** : `feature/023-site-installable`

## Besoin (porteur)
« Le pro […] utilise aussi l'app mobile quand il est en dehors du bureau » (décision 15.2) ; « le professionnel sur iPhone ajoute le site à son écran d'accueil » (décision 17.2).

## Objectif
Le site peut être ajouté à l'écran d'accueil (Android et iPhone) avec son icône et s'ouvre en plein écran ; sans réseau, une page simple l'explique. C'est aussi la base de l'appli Android (ticket 025) et des notifications (ticket 024).

## Critères d'acceptation
- [ ] CA1 : manifeste (nom, nom court, icônes à toutes les tailles demandées, y compris « masquable », couleurs, adresse de départ = agenda du professionnel, affichage plein écran) ; icônes Apple pour l'écran d'accueil de l'iPhone.
- [ ] CA2 : service worker **minimal** : page « hors ligne » seulement ; aucune donnée métier mise en cache (partie 5.3) ; mise à jour du service worker sans bloquer l'utilisateur.
- [ ] CA3 : la page de réservation C1 reste dans son budget de performance (le service worker n'alourdit pas le premier chargement).
- [ ] CA4 : critères d'installation de Chrome remplis (vérifiés par Lighthouse) ; essai : ajout à l'écran d'accueil sur le téléphone Android du porteur, et sur un iPhone si disponible (sinon noté).
- [ ] CA5 : tests automatiques (manifeste valide, page hors ligne) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit : manifeste, icônes, couleurs du manifeste et page « hors ligne » (une seule appli pour tous les professionnels, ADR 007) ; la couleur de barre de chaque page reste celle de son jeu (032-b)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-19 (`docs/revues/2026-12-19-maquettes-etape-8-po.md`). Ils remplacent la partie 9 de la maquette `site-installable.md`. Arabe : **relecture native à faire avant la fusion** ; « Wi-Fi » isolé. Les textes de la page hors ligne sont tirés des fichiers de traduction au moment de la fabrication du site (page gardée hors ligne, les deux langues sur la même page).

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `manifest.name` / `manifest.shortName` | Rendo | — (un seul manifeste, en français ; le nom est le même partout, décision 29) | ☑ 2026-12-19 |
| `manifest.description` | Vos rendez-vous clients en un seul endroit. | — (manifeste en français seulement) | ☑ 2026-12-19 |
| `offline.pageTitle` (onglet) | Hors ligne · غير متصل — Rendo | (la même) | ☑ 2026-12-19 |
| `offline.title` | Pas de connexion internet | لا يوجد اتصال بالإنترنت | ☑ 2026-12-19 |
| `offline.body` | Cette page a besoin d'internet pour s'afficher. Vérifiez votre Wi-Fi ou vos données mobiles. | تحتاج هذه الصفحة إلى الإنترنت لتظهر. تحقّقوا من شبكة Wi-Fi أو من بيانات الهاتف. (modifié à la recette du 19/12/2026 : « الـ » remplacé par « شبكة », voir « Recette PO ») | ☑ 2026-12-19 |
| `offline.auto` | Elle s'ouvrira toute seule quand la connexion reviendra. | ستُفتح تلقائيًا عند عودة الاتصال. | ☑ 2026-12-19 |
| `offline.retry` | Réessayer | إعادة المحاولة | ☑ 2026-12-19 |
| `offline.retrying` | Nouvel essai… | محاولة جديدة… | ☑ 2026-12-19 |
| `offline.stillOffline` | Toujours pas de connexion. Réessayez dans un instant. | لا يزال الاتصال مقطوعًا. أعيدوا المحاولة بعد قليل. | ☑ 2026-12-19 |

## Hors périmètre
- Données disponibles hors ligne (exclu, partie 5.3).
- Invitation à installer affichée au professionnel : non prévue dans le périmètre.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-19, architecte (`docs/revues/2026-12-19-maquettes-etape-8-architecte.md`, partie 2 ; ADR 009 proposée) : `display: standalone` confirmé ; manifeste servi par `/manifest.webmanifest` (gestionnaire de route), `id`/`start_url` `/pro`, `scope` `/`, relié seulement sur `/`, `/ar`, P1 et `/pro/…` (jamais sur C1 à C7 ni les pages communes) ; service worker `/sw.js` **sans aucun cache**, la page hors ligne étant écrite dans son code à la fabrication (aussi servie à `/hors-ligne` pour les tests) ; « Réessayer » = `HEAD /hors-ligne` sans cache ; CA4 sans Lighthouse (catégorie PWA retirée) : test du manifeste, onglet Application de Chrome et téléphone.
- 2026-12-19, PO (`docs/revues/2026-12-19-maquettes-etape-8-po.md`) : textes fixés. Page hors ligne à l'identité du produit, en français et en arabe sur la même page (S-066), sous réserve de la réponse du porteur à la question 1. Manifeste unique, en français (le nom « Rendo » est le même dans les deux langues). Aucune invitation à installer (hors périmètre, confirmé).

## Réalisation (développeur, 19/12/2026)

Fait selon l'ADR 009 et l'avis de l'architecte (partie 2), la maquette validée (décision 52) et les textes du PO. Aucune nouvelle dépendance.

- **CA1, manifeste** : `/manifest.webmanifest` (gestionnaire de route, statique), `id` et `start_url` `/pro`, `scope` `/`, `display` `standalone`, `name`/`short_name` « Rendo », description du PO, `lang` `fr`, `dir` `ltr`, couleurs `#f6f1e9` ; icônes 192 et 512 « any », 512 « maskable » et 512 « monochrome », chacune dans son fichier (`public/icons/`) ; aucun `prefer_related_applications`, `related_applications` ni `shortcuts`. Relié (avec `appleWebApp` : plein écran et nom « Rendo » sur iPhone) à `/`, `/ar`, P1 et toutes les pages de l'espace `/pro/…` ; **jamais** à C1 à C7, `/suppression-compte`, `/confidentialite`, « introuvable », `/hors-ligne`.
- **Icônes** : `scripts/build-icons.mjs` étendu (dessins `installAny`, `installMaskable`, `installMonochrome`, liste `INSTALL_ICONS`) ; masquable et monochrome dans le cercle central de 66 % (vérifié par le calcul dans le test). **Icône d'iPhone (`apple-icon.png`) passée sur fond crème plein, trait prune** (planche 2c de la maquette validée le 19/12 ; le ticket 053 l'avait faite sur fond prune).
- **CA2, service worker** `/sw.js` (statique, `no-cache`) : **aucun cache** ; ne traite que les navigations `GET` ; page hors ligne (503, `no-store`) seulement en cas d'échec réseau, une erreur du serveur passe telle quelle ; préchargement des navigations ; `skipWaiting` + `clients.claim`, aucun rechargement forcé. Inscrit par un petit script en ligne (< 300 octets, après `load`, `updateViaCache: "none"`) dans les trois mises en page racines, **seulement dans le site fabriqué** (pas en `pnpm dev`).
- **Page hors ligne** : document HTML construit par une fonction pure à partir des fichiers de traduction (clés `offline.*`), écrit dans `/sw.js` et servi aussi à `/hors-ligne` (`noindex` par balise et en-tête `X-Robots-Tag`). Identité du produit (`data-theme="brand"`), français (`h1`) puis arabe (`h2`, `lang="ar" dir="rtl"`, « Wi-Fi » isolé dans `<bdi>`), côte à côte au-delà de 56 em ; logo non cliquable (symbole + nom en tracés), dessin en pointillé caché au lecteur d'écran et masqué sous 20 em ; aucune ressource externe ni police téléchargée. « Réessayer » : « Nouvel essai… » (au moins une seconde), `HEAD /hors-ligne` sans cache, rechargement si le réseau répond, sinon encadré gris `offline.stillOffline` dans la zone `role="status"` du bloc touché, focus gardé. Retour du réseau (`online`) : un seul rechargement.
- **CA3** : `/sw.js` n'est demandé qu'après le chargement de la page ; le script d'inscription fait moins de 300 octets ; la page de réservation C1 ne charge rien d'autre (pas de manifeste).
- **CA4** (corrigé par l'architecte, sans Lighthouse) : critères d'installation de Chrome vérifiés par les tests unitaire et e2e du manifeste. Onglet « Application » de Chrome et installation sur le téléphone : **non faits** (voir plus bas).

### Fichiers modifiés
- Nouveaux : `apps/web/src/installable/` (`web-manifest.ts`, `offline-page.ts`, `service-worker.ts`, `service-worker-registration.tsx` et leurs tests), `apps/web/src/app/manifest.webmanifest/route.ts`, `apps/web/src/app/sw.js/route.ts`, `apps/web/src/app/hors-ligne/route.ts`, `apps/web/src/styles/themes/offline-page-colors.ts` (+ test), `apps/web/public/icons/*.png` (4), `packages/i18n/src/messages/{fr,ar}/offline.json` et `manifest.json`, `e2e/tests/site-installable.spec.ts`, `e2e/tests/captures-023.spec.ts`.
- Modifiés : `apps/web/scripts/build-icons.mjs` et `.d.mts`, `apps/web/src/app/apple-icon.png`, `apps/web/src/app-icons.test.ts`, `packages/i18n/src/messages/index.ts`, `apps/web/src/landing/landing-metadata.ts`, `landing-root.tsx`, `logo-symbol.tsx` (tracé exporté), `components/product-wordmark.tsx` (tracés exportés), `app/(app)/layout.tsx`, `app/(app)/pro/(espace)/layout.tsx`, `app/(app)/(produit)/pro/connexion/page.tsx`, `e2e/playwright.config.ts`.

### Comment tester
- `pnpm check` (vert : 762 tests de `apps/web`, 181 i18n, 537 domain, 285 db, 130 integrations, 48 jobs, 71 racine ; build : `/manifest.webmanifest`, `/sw.js`, `/hors-ligne` statiques).
- `E2E_PORT=3651 pnpm test:e2e site-installable` (36 réussis, 4 sautés : coupure réseau vérifiée sous Chromium seulement). Avec `icones-du-site`, `adresse-inconnue`, `pro-connexion`, `presentation` : 364 réussis.
- À la main : `pnpm build` puis `pnpm start`, ouvrir `/`, puis couper le réseau (outils du navigateur, « Offline ») et ouvrir `/pro` : page hors ligne. `/hors-ligne` la montre avec le réseau.
- Captures (non versionnées) : `docs/captures/023/` (page hors ligne téléphone et ordinateur, vraie coupure sur `/pro`, essai raté fr et ar, 320 px à 200 %, icônes avec découpes rond / carré arrondi / goutte et monochrome). Refaire : `CAPTURES_DIR=… pnpm exec playwright test captures-023 --project=chromium-phone --project=chromium-desktop` depuis `e2e/`.

### Points d'attention pour la revue
- **Service worker bloqué par défaut dans Playwright** (`serviceWorkers: "block"` dans `playwright.config.ts`) : Playwright ne voit pas les navigations relayées par un service worker, ce qui fausserait les `page.route` et `setOffline` des autres tests. Il est permis et vérifié dans `site-installable.spec.ts` (navigations normales, 404 qui passe, coupure réseau, `caches.keys()` vide). Conséquence : le reste de la suite tourne sans service worker.
- **`/pro/compte-supprime` n'est pas relié au manifeste**, bien que sous `/pro/` : le compte vient d'être supprimé, proposer d'installer Rendo y serait déplacé ; c'est une page « commune » du groupe `(produit)`. À confirmer par l'architecte.
- **Icône d'iPhone changée** (crème au lieu de prune), d'après la maquette validée le 19/12 (la plus récente) : visible pour qui a déjà ajouté le site à l'écran d'accueil.
- Le fichier arabe `manifest.json` reprend le texte français (le manifeste est en français seulement, PO) : seules les valeurs `fr` sont lues.
- Textes arabes : **relecture native à faire avant la fusion** (fiche).
- Le gestionnaire `push` et `notificationclick` viendra au ticket 024 dans le même `/sw.js`.
- **Non vérifié sur appareil** : installation réelle sur le téléphone Android du porteur, onglet « Application » de Chrome, iPhone (pas d'iPhone disponible), mode sombre forcé et police système au maximum sur un vrai téléphone, suggestion d'installation affichée d'elle-même par Chrome (à observer). Lecteur d'écran non essayé à la main (ordre du clavier et axe vérifiés par les tests).

## Revue + QA (19/12/2026)

**Verdict : vert.** Le service worker ne garde rien, ne touche qu'aux navigations `GET`, laisse passer les erreurs du serveur, les formulaires, la connexion et le cookie de session ; le manifeste n'est relié qu'aux pages prévues ; textes, icônes et page hors ligne conformes à la maquette validée. Aucun bloquant.

### Suite complète
- `pnpm check` : vert ; racine 71, i18n 181, domain 537, db 285, integrations 130, web 762, jobs 48 ; 0 échec. Build : `/manifest.webmanifest`, `/sw.js`, `/hors-ligne` statiques.
- e2e liés (`E2E_PORT=3661`) : `site-installable`, `choisir-un-creneau`, `logo-espace-pro`, `themes`, `icones-du-site`, `presentation`, `adresse-inconnue`, `pro-connexion` : **662 réussis, 0 échec**, 178 sautés (service worker sous Chromium seulement, projets « views-off »).
- Instabilité vue et écartée : au premier passage, « affichage principal ≤ 2,5 s » de `presentation` a échoué (chromium-phone, plusieurs builds en même temps sur le poste) ; rejoué seul 10 fois : 1 216 à 1 640 ms, 10/10 réussis. Le test tourne sans service worker ; rien à imputer au ticket.

### Critères d'acceptation
- CA1 : ✅ `web-manifest.test.ts` + e2e « critères d'installation de Chrome, icônes servies » (champs, 4 icônes à la bonne taille, PNG) ; icône d'iPhone 180 × 180 opaque, fond crème, trait prune : conforme à la planche 2c validée (fichier ouvert et comparé). Le script des icônes redonne des fichiers identiques.
- CA2 : ✅ `service-worker.test.ts` (aucun `caches`, 503 seulement sur échec réseau, 404/500 transmis, `POST` et requêtes non-navigation ignorés, `skipWaiting` + `clients.claim` sans rechargement) ; e2e : `caches.keys()` vide, vraie 404 transmise, coupure réseau, « Réessayer », retour du réseau ; **ajout QA** : connexion, session glissante et réservation C1 → C3 avec le service worker actif.
- CA3 : ✅ budgets de C1 (`choisir-un-creneau`) et de la présentation verts avec l'inscription (script de moins de 300 octets, après `load`) ; aucun manifeste sur C1.
- CA4 : ✅ en partie (critères vérifiés par test, comme décidé par l'architecte) ; ⚠️ onglet « Application » de Chrome et installation sur le téléphone **non faits**.
- CA5 : ✅ tests présents, suite verte ; captures `docs/captures/023/` relues (fr et ar, essai raté, 320 px à 200 %, icônes) ; **validation du porteur à obtenir**.

### Conditions de vérification
- Identité du produit : ✅ (`brand`, `color-scheme: light`) ; police agrandie et 320 px : ✅ (e2e, axe) ; téléphone et ordinateur : ✅ ; fr et ar (RTL, « Wi-Fi » isolé) : ✅ ; hors ligne : ✅ (Chromium) ; états chargement (« Nouvel essai… ») et erreur (encadré gris) : ✅ ; clavier : ✅ (ordre fr → ar) ; lecteur d'écran : non essayé à la main ; thème sombre : sans objet (une seule identité claire), assombrissement forcé non vérifié sur appareil.

### Points demandés par le chef de projet
- **Le service worker sur les pages des clients** : il **s'y inscrit, volontairement** (ADR 009 : « inscrit sur toutes les pages, y compris celles des clients » ; sinon pas de page hors ligne pour eux). Ce qui ne doit pas y être, c'est le **manifeste** (pas de proposition d'installer) : vérifié et contre-éprouvé.
- **Blocage par défaut dans Playwright** : justifié (sous service worker, Playwright ne voit plus les `Set-Cookie` des navigations relayées, et `page.route`/`setOffline` ne s'appliquent plus aux navigations). Pour vérifier qu'il ne masque rien, la QA a relancé 8 fichiers de parcours principaux (connexion, réservation, suppression de compte, C4, session glissante, réglages, votre compte, introuvable) **avec le service worker permis**, sous Chromium : 333 réussis, 2 échecs, tous deux de `session-glissante` ; cause : l'en-tête `Set-Cookie` n'est pas visible de Playwright sur une réponse relayée, **le navigateur, lui, prolonge bien le cookie** (vérifié : 60 jours). Faux défaut. Deux e2e ajoutés en permanence (T023-07) pour garder ce point sous test ; pas besoin d'en faire plus.
- **`/pro/compte-supprime` non relié** : d'accord (page commune du groupe `(produit)`, compte déjà supprimé ; l'avis de l'architecte range « suppression » parmi les pages communes).
- **Icône d'iPhone sur fond crème** : conforme à la planche 2c (« fond crème plein, sans transparence ») ; `docs/tests.md` (T053-06) mis à jour.

### Revue de code
Bloquant :
- (aucun)
Important :
- (aucun)
Mineur :
- `packages/i18n/src/messages/ar/offline.json` (`body`) — à l'écran, le passage à la ligne tombe entre « الـ » et « Wi-Fi » (capture `hors-ligne-telephone.png`) : l'article se retrouve seul en fin de ligne. Proposition pour la relecture native : espace insécable entre « الـ » et « Wi-Fi ». Texte du PO, non modifié par la QA.
- Pas de procédure écrite pour retirer le service worker en urgence (servir un `/sw.js` qui se désinscrit, ou une 404 qui le fait tomber à la vérification suivante). Rien ne presse (il ne garde rien et se met à jour à chaque visite grâce à `no-cache` + `updateViaCache: "none"`) ; une ligne dans `docs/deploiement.md` au ticket 025 suffirait.
- La page hors ligne répond en 503 : sans effet dans le navigateur, à observer dans l'appli Android (025).
- Le script d'inscription en ligne repose sur `'unsafe-inline'` de la politique de sécurité (CSP) actuelle : si elle passe un jour à des « nonces », il faudra l'y inclure (sinon l'inscription échoue sans bruit).

### Petites corrections faites par la QA (commit séparé)
- Aucune.

### Tests ajoutés par la QA
- `site-installable.spec.ts`, « parcours principaux avec le service worker actif » : connexion par code, espace `/pro`, session prolongée (cookie lu dans le navigateur) ; réservation C1 → C2 → C3 enregistrée en base (Chromium, téléphone et ordinateur).
- `docs/tests.md` : section 7.42 (T023-01 à T023-13).

### Contre-épreuves
- `service-worker.ts` : réponse non `ok` remplacée par la page hors ligne + appel à `caches.open` → « erreur du serveur (404, 500) » et « n'appelle jamais le stockage de cache » échouent ; annulée.
- Manifeste ajouté à la mise en page `(app)` (donc aux pages des clients) → e2e « jamais aux pages des clients ni aux pages communes » échoue ; annulée.
- `service-worker.ts` : `fetch(request.url, { credentials: "omit" })` sans préchargement → e2e ajouté « connexion par code… » échoue ; annulée, site refabriqué, `git diff` vide.

### Non vérifié
- **Non vérifié sur appareil** : installation sur le téléphone Android du porteur, onglet « Application » de Chrome, suggestion d'installation de Chrome, mode sombre forcé et police système au maximum sur un vrai téléphone.
- **iPhone / WebKit** : service worker et page hors ligne non vérifiés (Playwright WebKit sauté ; pas d'iPhone).
- Lecteur d'écran à la main.
- Textes arabes : **relecture native à faire avant la fusion** (fiche).

## Recette PO (19/12/2026)

**Verdict : accepté avec réserves**, à condition d'appliquer avant la PR la correction arabe ci-dessous (une seule valeur de traduction, dans ce ticket ; pas de nouveau ticket).
Recette **sur dossier** : lecture de la fiche (Réalisation, Revue + QA) et des captures `docs/captures/023/` (téléphone, ordinateur, essai raté fr et ar). **Non vérifié sur l'appareil de test** (installation sur le téléphone Android du porteur, iPhone, onglet « Application » de Chrome).

Ce qui a été vérifié :
- **Textes exacts** : français et arabe affichés conformes au tableau « Textes exacts » (titre, corps, phrase « Elle s'ouvrira toute seule… », « Réessayer », « Toujours pas de connexion… » / « لا يزال الاتصال مقطوعًا… » dans l'encadré gris). Vouvoiement respecté dans les deux langues (« Vérifiez », « تحقّقوا », « أعيدوا »). Nom « Rendo » et description du manifeste conformes.
- **Promesse « aucune donnée gardée »** : tenue. Le service worker n'ouvre aucun cache (`caches.keys()` vide, contre-épreuve faite par la QA), la page hors ligne est bâtie à partir des seuls fichiers de traduction et ne contient ni nom, ni rendez-vous, ni donnée d'un client. Rien de personnel ne reste dans le téléphone, ce qui est cohérent avec la partie 5.3 et la page « confidentialité ». Aucun texte visible ne promet davantage (pas de « vos données sont disponibles hors ligne »).
- **Manifeste absent des pages des clients** (C1 à C7) et des pages communes : vérifié par test et par contre-épreuve de la QA. Le client ne se voit jamais proposer d'installer Rendo : conforme au principe « le client n'installe rien ». Le service worker, lui, s'inscrit aussi chez le client, ce qui est voulu (page hors ligne claire au lieu de l'erreur du navigateur) et sans risque puisqu'il ne garde rien.
- `/pro/compte-supprime` non relié au manifeste : d'accord (proposer d'installer après une suppression de compte serait déplacé).
- Icône d'iPhone sur fond crème : conforme à la planche 2c validée le 19/12.

**Mineur arabe tranché (« الـ » seul en fin de ligne avant « Wi-Fi »)** : **reformulation**, pas d'espace insécable. Nouveau texte de `offline.body` (ar) :
« تحتاج هذه الصفحة إلى الإنترنت لتظهر. تحقّقوا من شبكة Wi-Fi أو من بيانات الهاتف. »
Raisons : « شبكة Wi-Fi » est la tournure courante au Maroc et en arabe standard ; « شبكة » est un mot entier, donc une coupure de ligne avant « Wi-Fi » reste lisible ; une espace insécable entre un article arabe et un mot latin dépend du moteur d'affichage (sens d'écriture mixte) et reste fragile. À faire par le développeur dans `packages/i18n/src/messages/ar/offline.json`, « Wi-Fi » toujours isolé dans `<bdi>` ; refaire la capture `hors-ligne-telephone.png`. Tableau « Textes exacts » mis à jour.

Réserves (ne bloquent pas la fusion) :
1. **Relecture native de l'arabe** : réserve générale du projet, à faire avant la publication publique, pas un blocage de ce ticket.
2. **Essai sur l'appareil** : ajout à l'écran d'accueil du téléphone Android du porteur (nom « Rendo », icône, ouverture en plein écran sur l'agenda, page hors ligne en mode avion) à faire au ticket 025 au plus tard ; iPhone à noter quand un appareil sera emprunté.
3. Les mineurs techniques de la QA (retrait d'urgence du service worker, réponse 503 dans l'appli Android, script et CSP) relèvent du ticket 025 ou de l'architecte, pas de la recette.

## PR
