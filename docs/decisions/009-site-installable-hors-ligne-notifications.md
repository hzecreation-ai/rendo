# ADR 009 — Site installable, page hors ligne et notifications : un seul service worker, sans cache

- **Statut** : proposé (2026-12-19, architecte ; à accepter avec la validation des maquettes de l'étape 8)
- **Besoins** : périmètre point 7 (appli mobile) ; décision 17.8 (notifications au professionnel) ; architecture parties 5.3 (rien hors ligne), 7, 9 ; ADR 001 (site + TWA), ADR 007 (identité du produit)
- **Ticket** : 023 (manifeste, service worker, page hors ligne), 024 (notifications), 025 (appli Android, `assetlinks.json`)

## Contexte
L'étape 8 rend le site installable (Android, iPhone, ordinateur), affiche une page « hors ligne » quand une page ne peut pas s'ouvrir, et envoie des notifications au professionnel (Web Push). L'architecture interdit de garder des données métier sur le téléphone (partie 5.3). Les clients ne doivent pas se voir proposer d'« installer » la page de réservation, dont l'appli s'ouvrirait sur la connexion du professionnel. Détail et vérifications : `docs/revues/2026-12-19-maquettes-etape-8-architecte.md`.

Documentation vérifiée le 2026-12-19 :
- [web.dev, critères d'installation de Chrome](https://web.dev/articles/install-criteria) : manifeste (nom, icônes 192 et 512, `start_url`, `display`), HTTPS ; aucun service worker exigé.
- [Chrome, nouveaux critères](https://developer.chrome.com/blog/update-install-criteria) : Lighthouse a retiré sa catégorie PWA.
- [Next.js, manifeste](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/manifest) : convention à la racine de `app`, sans moyen documenté de limiter les pages reliées.
- [npm, web-push 4.0.0](https://registry.npmjs.org/web-push/latest) : déjà retenue (architecture 3.3).

## Options
1. **Service worker avec cache** (la page hors ligne préchargée dans le stockage de cache, par exemple avec une bibliothèque comme Workbox ou Serwist). Rejetée : dépendance de plus, liste de fichiers à tenir, risque de garder par erreur une page ou une réponse d'API (donnée métier), mise à jour du cache à gérer.
2. **Service worker sans cache, page hors ligne écrite dans son code** (texte HTML produit à la fabrication à partir des fichiers de traduction). **Retenue** : rien n'est stocké, la page se met à jour avec le code, aucune dépendance.
3. **Pas de service worker**. Rejetée : pas de page hors ligne, pas de notifications.

Pour le manifeste : la convention `app/manifest.ts` (rejetée : on ne choisit pas les pages reliées) ou un **gestionnaire de route** `/manifest.webmanifest` relié page par page par les métadonnées (**retenu**).

## Décision
- **Un seul service worker**, `/sw.js` (portée `/`), servi par un gestionnaire de route rendu à la fabrication, `Cache-Control: no-cache`. Il contient la page hors ligne (identité du produit, fr puis ar, sans police ni ressource externe) et les gestionnaires `push` et `notificationclick`. **Il n'appelle jamais le stockage de cache** (`caches`).
- Il ne traite que les navigations `GET` ; la page hors ligne n'est servie qu'en cas d'**échec réseau** (pas pour une erreur du serveur). Préchargement de navigation activé. `skipWaiting()` et `clients.claim()` ; aucun rechargement forcé.
- Inscrit sur toutes les pages (y compris celles des clients) dans le site fabriqué seulement, après le chargement de la page.
- `/hors-ligne` : même page, visible, `noindex`, pour les tests et les captures.
- **Manifeste** : `/manifest.webmanifest`, `id` et `start_url` `/pro`, `scope` `/`, `display` `standalone`, couleurs `#F6F1E9`, icônes 192, 512, 512 `maskable` à part, `monochrome`. Relié seulement sur `/`, `/ar`, P1 et `/pro/…` ; **jamais** sur les pages des clients ni les pages communes.
- **Appli Android** : identifiant `ma.rendo.app` (constante) ; `assetlinks.json` lit les empreintes dans `ANDROID_CERT_SHA256` (liste séparée par des virgules).
- **Notifications** : clés `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` saisies par le porteur, une paire par environnement, jamais changées en service ; `subject` = adresse `https://` du site ; abonnements limités aux services connus (Google, Mozilla, Apple, Microsoft) ; envoi après la réponse (`after()`), `TTL` 24 h, `urgency: "high"`, `topic` = identifiant du rendez-vous sans tirets ; contenu : titre, texte mis en forme par le serveur (date entière, décision du PO), adresse de P6, étiquette ; ni numéro, ni identifiant de client. Désabonnement de l'appareil à la déconnexion.

Hors périmètre : données hors ligne, invitation à installer affichée par Rendo, notifications au client.

## Choix du porteur
Aucun choix technique ne lui revient ici. Les choix visibles (page hors ligne à l'identité du produit, contenu des notifications, activation depuis les Réglages) sont posés par les maquettes du designer.

## Conséquences
- \+ Aucune donnée gardée sur le téléphone par le site (partie 5.3 tenue par construction) ; aucune nouvelle dépendance.
- \+ La page hors ligne et les notifications suivent les fichiers de traduction, sans étape de fabrication à part.
- − La page hors ligne n'existe qu'à partir de la deuxième visite (normal pour un service worker).
- − Les tests hors ligne automatiques tournent sous Chromium seulement ; l'iPhone est vérifié à la main.
- Garde-fou : test « `/sw.js` n'appelle pas `caches` » et `caches.keys()` vide après navigation ; test du HTML de C1, C4 et `/confidentialite` sans `rel="manifest"` ; tests unitaires du manifeste, de `assetlinks.json`, du contenu des notifications (aucun numéro, aucun identifiant de client) et de la liste blanche des services.
