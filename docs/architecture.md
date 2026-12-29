# Architecture — RDV Pro (nom de travail provisoire)

> Tenu par l'agent `architecte`, une fois `docs/besoins.md` validé. Jalon 2 : **validé par le porteur** avant le code.
> Chaque choix important a son ADR dans `docs/decisions/` (modèle : `docs/modeles/adr.md`).
> Légende : **[VÉRIFIÉ le 2026-12-14]** = lu ce jour dans la documentation officielle (lien donné) ; **[NON VÉRIFIÉ]** = source officielle non lue, chiffre à confirmer ; **[ESTIMATION]** = calcul de l'architecte.

- **Statut** : validé par le porteur le 2026-12-14 (« Je valide tout ») ; complété le 2026-12-14 après les décisions 19 et 20 (thèmes, page de présentation, dépôt public, confidentialité, corriger et supprimer, mode par plage horaire) : ces ajouts sont à valider avec le découpage (jalon 3). Complété le 2026-12-15 après la décision 33 (le professionnel peut aussi entrer par un code WhatsApp, ticket 040 ; ADR 005, complément), puis après les décisions 34 et 35 (e-mail et numéro, deux identifiants prouvés et uniques ; ADR 005, complément 2).
- **Sources** : `CLAUDE.md` (périmètre en 7 points et précisions), `docs/decisions.md` (décisions 1 à 20), `docs/besoins.md` (validé le 2026-12-14), `docs/etude-marche.md`, `docs/revues/2026-12-14-ordre-des-etapes-po.md`, `research_notes/…/faisabilite_couts_regles.md` (chiffres du 2026-12-13, revérifiés ici quand ils servent).
- **ADR** : 001 technologie web et mobile ; 002 serveur, données, hébergement ; 003 visio ; 004 rappels WhatsApp ; 005 comptes et connexion ; 006 heures et fuseaux horaires ; 007 thèmes du professionnel, identité du produit et page de présentation (proposé) ; 008 agenda ; 009 site installable et notifications ; 010 administration et abonnement (accepté le 2026-12-28).

---

## 1. Résumé (pour le porteur)

1. On construit **un seul site web**, très soigné sur téléphone comme sur ordinateur. Le client y réserve depuis le lien reçu sur WhatsApp, sans rien installer ; le professionnel y gère son agenda depuis son ordinateur.
2. L'**appli mobile du professionnel** est ce même site, présenté comme une vraie appli sur le Play Store (Android). Sur iPhone, le professionnel « ajoute le site à son écran d'accueil » : il a une icône et des notifications, sans passer par l'App Store pour l'instant (question 2).
3. Une seule base de code, en TypeScript (un langage très répandu pour le web) : moins de travail, moins d'erreurs, et la même qualité partout.
4. Les **rappels** partent par **WhatsApp** avec deux boutons « Je confirme » / « J'annule » et un bouton « Rejoindre la visio ». Le professionnel voit la réponse dans son agenda.
5. La **visio** s'ouvre dans le navigateur, sans compte ni installation, grâce à un service spécialisé (LiveKit) ; elle reste utilisable en coupant la caméra si le réseau est faible.
6. **Connexion** : le professionnel entre avec son compte Google ou un code reçu par e-mail ; le client avec un code reçu sur WhatsApp. Aucun mot de passe, aucun SMS (trop cher au Maroc). *Depuis le 2026-12-15 (décision 33)* : à l'étape 9, le professionnel peut aussi entrer avec un code reçu sur WhatsApp (ticket 040). *Depuis le 2026-12-15 (décisions 34 et 35)* : le professionnel a toujours une adresse e-mail **et** un mobile marocain (numéro donné sur « Votre profil », vérifié par un code WhatsApp à l'étape 9) ; le client crée son compte par son numéro ou son adresse et peut ajouter l'autre ; dès que les deux sont vérifiés, on entre par l'un ou l'autre ; une adresse et un numéro n'appartiennent qu'à un seul compte.
7. Les données sont gardées dans une base hébergée en **Europe** (Francfort, en Allemagne). Les pays de l'Union européenne figureraient sur la liste de la CNDP des pays qui protègent assez les données ; nous n'avons pas pu relire la liste en vigueur : à confirmer.
8. **Ce que ça coûte** : environ **400 à 700 DH au départ** (compte Play Store, nom de domaine pour un an, carte SIM pour WhatsApp), puis **400 à 1 100 DH par mois** pendant un pilote de 30 professionnels, puis **environ 45 DH par mois et par professionnel actif** qui fait 20 visios (20 DH sans visio), à comparer au prix visé de 50 à 150 DH. Détail en partie 8.4.
9. Une nouvelle qui simplifie : depuis le **20 septembre 2026, le Maroc est revenu définitivement à l'heure GMT** ; il n'y a plus de changement d'heure pendant le ramadan. Le produit saura quand même suivre un futur changement.
10. Les **12 questions** de la partie 13 ont été tranchées le 2026-12-14 : tu as accepté toutes les réponses proposées par défaut.
11. **Chaque professionnel a sa page à son image** (décision 19) : il choisit l'un des trois **thèmes** (A « Argile » par défaut, B « Nuit et safran », C « Encre ») dans un menu « Thème » ; le thème habille tout son espace et les pages vues par ses clients. Techniquement, un thème est un jeu de réglages (couleurs, police, arrondis, ombres) que le serveur applique à la page avant de l'envoyer : aucun clignotement, et la page de réservation reste légère, car le téléphone ne télécharge que la police du thème affiché. Le produit garde sa propre identité sur une **page de présentation** soignée, en français et en arabe, d'où le professionnel crée son compte (ADR 007).
12. **Décisions 20** : dépôt GitHub **public** (relecture de tout ce qui sera publié avant le premier envoi) ; page « confidentialité » ; le professionnel corrige son nom et son métier, supprime un client, supprime son compte, et le client supprime le sien ; le mode (visio ou sur place) se choisit **par plage horaire**. Aucun coût mensuel nouveau.

---

## 2. Contraintes structurantes (rappel des besoins)

- **Périmètre de la première version : 7 points, ni plus ni moins** (`CLAUDE.md`, validé le 2026-12-14). Rien d'autre n'est construit ; les idées hors périmètre sont listées en partie 13.4.
- **Simplicité d'abord** et trois règles : prêt en deux minutes ; visio en un geste depuis le rappel ; un écran, une seule action principale.
- **Deux publics, deux appareils** : le client surtout sur téléphone, dans le navigateur, par un lien WhatsApp, sans rien installer (y compris sur iPhone) ; le professionnel surtout sur ordinateur, et sur l'appli mobile hors du bureau. Les deux tailles d'écran sont aussi soignées l'une que l'autre.
- **Réseau mobile parfois faible** : page de réservation légère, visio qui se dégrade proprement.
- **Français et arabe** dès le lancement (arabe de droite à gauche) ; saisies libres acceptant l'alphabet arabe et latin (darija). **Vouvoiement partout.**
- **Accessibilité « courante »** : police très agrandie, clavier, lecteur d'écran sur les parcours principaux.
- **Rappels et visio inclus dans l'abonnement**, jamais facturés au client ; **compter l'usage par professionnel** pour fixer un plafond après le pilote.
- **Pas de paiement** dans l'appli ; pas d'annuaire ; pas de fonction propre à un métier. *Précisé le 2026-12-28 (décision 57)* : rien n'est facturé au client ; l'abonnement du professionnel est encaissé hors de l'appli et noté à la main (ADR 010).
- **Clients à l'étranger** (autre fuseau horaire).
- **Données personnelles** : le moins possible ; chaque professionnel ne voit que ses clients ; formalité CNDP (loi 09-08).
- **Multi site** (décision 19) : trois thèmes au choix du professionnel, appliqués à tout son espace et aux pages de ses clients ; pas de choix libre des couleurs ni des polices ; le produit a sa propre identité et une page de présentation ; la page du professionnel reste à `/{slug}`.
- **Corriger et supprimer** (décision 20.3) : nom et métier corrigeables ; suppression d'un client, du compte du professionnel (depuis l'appli et par un lien web, exigence de Google Play) et du compte du client.
- **Dépôt public** (décision 20.1) : tout ce qui est versionné est visible de tous ; aucun secret ni donnée personnelle, historique compris.
- **Équipe** : agents sans mémoire, poste Windows sans Mac. Outils de développement : Node, pnpm, Docker et GitHub CLI (versions exactes dans `CLAUDE.md`, partie « Commandes exactes »).

---

## 3. Stack technique (détail : ADR 001 et 002)

### 3.1 Le choix en une phrase
Une application web **Next.js** (TypeScript, rendu côté serveur), installable (PWA), publiée sur le Play Store sous forme de **Trusted Web Activity** ; un serveur dans la même application ; **PostgreSQL** ; hébergement **Render** à Francfort ; visio **LiveKit Cloud** ; rappels **WhatsApp Cloud API** de Meta en direct.

Termes : *PWA* = site qu'on peut installer comme une appli (icône, plein écran, notifications). *Trusted Web Activity (TWA)* = méthode officielle de Google pour publier un site comme appli Android sur le Play Store ; l'appli affiche le site en plein écran avec le moteur de Chrome.

### 3.2 Comparaison des technologies (résumé ; détail ADR 001)

| Critère | Web Next.js + PWA + TWA (**retenu**) | Flutter (web + mobile) | React Native / Expo (web + mobile) | Kotlin Multiplatform + Compose | Web client + appli Android native pro |
|---|---|---|---|---|---|
| Page de réservation sur téléphone, réseau faible | Excellente : HTML rendu par le serveur, peu de JavaScript | Faible : moteur graphique lourd à télécharger ; Flutter se dit lui-même inadapté aux contenus « type document » | Correcte | Faible (web en bêta) | Excellente |
| Aperçu du lien dans WhatsApp / Instagram | Natif (balises par page, image générée) | Demande un serveur à part | Possible (SDK 58, rendu serveur) | Demande un serveur à part | Natif |
| Visio dans le navigateur, iPhone compris | Oui (WebRTC) | Oui côté client web, mais le web Flutter est lourd | Oui | Incertain | Oui |
| Arabe de droite à gauche | Natif du web (`dir="rtl"`, propriétés logiques CSS) | Bon | Moyen (bascule délicate sur mobile) | Bon | Bon, mais deux fois à faire |
| Accessibilité (police agrandie, clavier, lecteur d'écran) | La meilleure (HTML sémantique) | Moyenne sur le web (arbre de sémantique simulé) | Correcte | Faible sur le web | Bonne, mais deux fois |
| Kit de visio | LiveKit, Daily, Whereby… (web) | LiveKit, Daily (Flutter) | LiveKit, Daily (RN) | Limité | Deux kits (web + Android) |
| Notifications au professionnel | Web Push (Android ; iPhone si ajouté à l'écran d'accueil, iOS 16.4+) | Natives | Natives | Natives | Natives (Android) |
| Tests automatiques | Vitest + Playwright (Chrome et moteur Safari) : très outillé | Bons en mobile, faibles en web | Moyens | Moyens | Deux chaînes de test |
| Bases de code | **Une** | Une | Une | Une | **Deux** |
| Appli iPhone sans Mac | Pas d'App Store en V1 ; PWA sur iPhone | Mac ou build dans le cloud | Build cloud Expo possible | Mac obligatoire | Pas d'iPhone |

Versions et sources : partie 3.3 et ADR 001.

### 3.3 Outils retenus et versions stables vérifiées

| Brique | Choix | Version vérifiée le 2026-12-14 | Source |
|---|---|---|---|
| Moteur JavaScript | Node.js LTS | **24.24.0** (« Maintenance LTS » jusqu'au 2028-04-30). Node 22 installé s'arrête le 2027-04-30 : à remplacer. | [nodejs.org](https://nodejs.org/en/about/previous-releases), [calendrier](https://github.com/nodejs/Release) |
| Gestionnaire de paquets | pnpm | **10.22.0** (déjà installé ; figé dans `packageManager`). Dernière : 12.29.0, montée à décider plus tard. | [npm](https://registry.npmjs.org/pnpm/latest) |
| Langage | TypeScript | 7.0.2 publié ; **compatibilité avec Next 16.5 à confirmer au ticket 001**, sinon dernière 6.x | [npm](https://registry.npmjs.org/typescript/latest) |
| Application web + serveur | Next.js (App Router) | **16.5.1** | [npm](https://registry.npmjs.org/next/latest) |
| Interface | React | **19.3.1** | [npm](https://registry.npmjs.org/react/latest) |
| Styles | Tailwind CSS (variantes `rtl:`, propriétés logiques) | **4.3.5** | [npm](https://registry.npmjs.org/tailwindcss/latest) |
| Traductions | next-intl (messages ICU, fr / ar) | **4.17.3** (compatible Next 16) | [npm](https://registry.npmjs.org/next-intl/latest) |
| Numéros de téléphone | libphonenumber-js | **1.13.18** | [npm](https://registry.npmjs.org/libphonenumber-js/latest) |
| Base de données | PostgreSQL | **18** (18.7 ; fin de support 2030-11-14) | [postgresql.org](https://www.postgresql.org/support/versioning/) |
| Accès aux données | Prisma ORM | **7.10.1** (dernière stable ; l'étiquette npm `latest` pointe une 8.0.0-rc : ne pas l'utiliser) | [npm](https://registry.npmjs.org/-/package/prisma/dist-tags) |
| Connexion | Better Auth (plugins e-mail OTP, numéro de téléphone, Google) | **1.7.30** | [npm](https://registry.npmjs.org/better-auth/latest), [doc](https://www.better-auth.com/docs/plugins/phone-number) |
| Visio (navigateur) | livekit-client + @livekit/components-react | **2.26.3** / **2.9.26** | [npm](https://registry.npmjs.org/livekit-client/latest) |
| Visio (serveur) | livekit-server-sdk | **2.20.2** | [npm](https://registry.npmjs.org/livekit-server-sdk/latest) |
| Notifications | web-push | **4.0.0** | [npm](https://registry.npmjs.org/web-push/latest) |
| Appli Android | Bubblewrap CLI (génère la TWA) | **1.28.1** | [npm](https://registry.npmjs.org/@bubblewrap/cli/latest), [doc TWA](https://developer.chrome.com/docs/android/trusted-web-activity) |
| Tests unitaires | Vitest | **5.1.2** | [npm](https://registry.npmjs.org/vitest/latest) |
| Tests de bout en bout | Playwright + @axe-core/playwright | **1.66.0** / **4.14.1** | [npm](https://registry.npmjs.org/@playwright/test/latest) |
| Qualité | ESLint + Prettier | dernières stables, figées au ticket 001 | — |

Les versions sont **figées** (fichier de verrouillage `pnpm-lock.yaml`) au ticket 001 ; toute montée de version passe par un ticket.

### 3.4 Proposition pour la section « Stack » de `CLAUDE.md` (à recopier après validation)
> TypeScript partout. Application web Next.js 16 (App Router, rendu serveur) avec React 19, Tailwind CSS 4 et next-intl (fr, ar). Serveur dans la même application (gestionnaires de routes et actions serveur) ; tâche planifiée séparée pour les rappels. PostgreSQL 18 avec Prisma 7. Connexion Better Auth. Visio LiveKit Cloud. Rappels WhatsApp Cloud API (Meta). Appli Android = Trusted Web Activity générée par Bubblewrap. Hébergement Render (Francfort). Tests : Vitest, Playwright, axe. Dépôt pnpm à espaces de travail (`apps/`, `packages/`).

---

## 4. Modules et packages

Dépôt unique, espaces de travail pnpm. Code et identifiants en anglais.

```
rdv-pro/
├── apps/
│   ├── web/            Next.js : pages client et professionnel, API, webhooks, PWA (manifeste, service worker)
│   ├── jobs/           Petits scripts lancés par la tâche planifiée : envoi des rappels dus, purge des jetons expirés
│   └── android/        Projet TWA généré par Bubblewrap (Gradle) : icône, nom, lien vérifié vers le site
├── packages/
│   ├── domain/         Logique métier PURE (aucune entrée-sortie) : créneaux, fuseaux, statuts, rappels à planifier, compteurs d'usage
│   ├── db/             Schéma Prisma, migrations, client, couche d'accès « par professionnel »
│   ├── integrations/   Clients des services externes derrière des interfaces : whatsapp, livekit, email, webpush ; et leurs « faux » pour les tests
│   └── i18n/           Messages fr / ar (ICU), noms des modèles WhatsApp, formats de date
├── e2e/                Tests Playwright
├── docker-compose.yml  PostgreSQL 18 local (développement et tests d'intégration)
└── .env.example        Liste des variables, sans aucune valeur
```

**Thèmes** (ADR 007) : la liste des thèmes et le thème par défaut sont des constantes de `packages/domain` ; les jeux de valeurs (couleurs, police, arrondis, ombres) sont des fichiers CSS de `apps/web` (`styles/themes/clay.css`, `night-saffron.css`, `ink.css`, `brand.css` pour l'identité du produit) ; les écrans n'utilisent que des noms de rôle (`bg-primary`, `rounded-card`, `font-body`…).

**Dépendances autorisées** (vérifiées par une règle ESLint `import/no-restricted-paths` ou équivalent) :
- `domain` ne dépend de rien (ni base, ni réseau, ni React).
- `db` dépend de `domain` (types) seulement.
- `integrations` dépend de `domain` (types) seulement ; jamais de `db`.
- `i18n` ne dépend de rien.
- `apps/web` et `apps/jobs` assemblent `domain`, `db`, `integrations`, `i18n`.
- Aucun module n'appelle directement l'API de Meta ou de LiveKit hors de `integrations`.

---

## 5. Modèle de données

### 5.1 Projet antérieur du porteur : ce qu'on reprend
Un projet antérieur du porteur, examiné par l'architecte à partir du relevé fait par le chef de projet.

| Élément | Sort | Pourquoi |
|---|---|---|
| PostgreSQL + Prisma | **Repris** (même outil, version 7) | Bon choix, déjà connu du porteur ; migrations sûres. |
| Route `/api/health` qui vérifie la base | **Repris (l'idée)** | Utile pour l'hébergeur et la surveillance. |
| `Availability` (jour de semaine 0–6, `HH:MM` début/fin) | **Repris presque tel quel** | Bon modèle de créneaux hebdomadaires ; on ajoute le fuseau horaire du professionnel et la durée des rendez-vous. |
| `Tenant` (le coach) | **Adapté** → `Professional` | L'e-mail et `googleId` passent dans les tables de connexion (Better Auth) ; on ajoute métier, lien de réservation, langue, fuseau. `logoUrl` et `primaryColor` écartés (hors périmètre). |
| `User` (le client, lié à un seul coach, e-mail unique) | **Adapté**, séparé en deux | Ici un client peut réserver chez plusieurs professionnels, d'abord **sans compte**, et il est joint par **WhatsApp** : on garde une fiche `Client` **par professionnel** identifiée par son **numéro de téléphone**, et un compte de connexion (`User`) facultatif qui relie ces fiches. Plus d'e-mail unique obligatoire. |
| `Appointment` (`date`, `googleMeetLink`, 4 statuts) | **Adapté** | Ajout de la fin / durée, du mode (visio ou sur place), du fuseau du client, des statuts « confirmé / annulé par le client » ; le lien Google Meet est remplacé par une salle de visio intégrée. |
| `Message` (messagerie) | **Écarté** | La messagerie n'est pas dans le périmètre. |
| `src/app.js` Express, `database.js`, JavaScript CommonJS, aucun test | **Écartés** | Next.js porte déjà le serveur ; TypeScript et tests dès le premier ticket. |
| Fichiers de réglages locaux | **Jamais repris** | Propres à ce projet antérieur. |

Conclusion : on **repart d'un dépôt neuf** en reprenant les idées et le schéma ci-dessus, pas les fichiers.

### 5.2 Entités (PostgreSQL)

Toutes les heures sont des instants UTC (`timestamptz`) ; voir partie 6.2. Identifiants : UUID.

| Entité | Champs principaux | Règles |
|---|---|---|
| `User` (Better Auth) | id, name, email?, emailVerified, phoneNumber? (E.164), phoneNumberVerified, createdAt | Une personne qui peut se connecter. Professionnel s'il a un `Professional`. *Complété le 2026-12-15 (décision 33, ADR 005)* : `phoneNumber` **unique** (contrainte de la base) ; un numéro vérifié = un seul `User`, qui peut porter à la fois un espace professionnel et un compte client (écrans séparés). Compte créé par code WhatsApp : adresse provisoire en `.invalid`, jamais affichée ni écrite. Pas de fusion automatique de deux `User`. *Précisé le 2026-12-15 (décisions 34 et 35, ADR 005 complément 2)* : seuls les identifiants **prouvés** ouvrent un compte : `email` avec `emailVerified` vrai (code e-mail ou Google), `phoneNumber` toujours vérifié (`CHECK "phoneNumber" IS NULL OR "phoneNumberVerified"`, format E.164 contrôlé). `email` unique, toujours en minuscules sans espaces (crochet Better Auth + `CHECK`). Adresse provisoire : `u-<uuid>@rendo.invalid`, sans numéro. Un identifiant prouvé par un autre `User` est refusé (jamais de fusion). Quand `phoneNumber` est posé ou change : les fiches `Client` de ce numéro sont reliées, celles de l'ancien numéro détachées, et les numéros **déclarés** identiques des autres professionnels sont effacés (« la preuve l'emporte »). |
| `Session`, `Account`, `Verification` (Better Auth) | tables standard | Sessions par cookie `httpOnly` ; `Account` porte la liaison Google. |
| `Professional` | id, userId (unique), displayName, profession (texte libre), slug (unique, lien de réservation), timeZone (IANA, défaut `Africa/Casablanca`), locale (`fr`/`ar`), appointmentDurationMin, theme (`CLAY`/`NIGHT_SAFFRON`/`INK`, défaut `CLAY`), deletionRequestedAt?, createdAt | Le métier n'est qu'un texte ; aucune règle n'en dépend. `theme` : ADR 007 (A « Argile » = `CLAY`). `deletionRequestedAt` : suppression du compte en cours (partie 5.5). *Modifié le 2026-12-14 : `defaultMode` retiré (le mode est porté par la plage horaire), `theme` et `deletionRequestedAt` ajoutés.* *Ajouté le 2026-12-15 (décisions 34 et 35, ticket 009)* : `declaredPhoneE164?` — numéro WhatsApp **déclaré** sur P2 sans code (mobile marocain, `CHECK ^\+212[67][0-9]{8}$`, unique). Il n'ouvre **aucun** compte (la connexion ne lit que `User.phoneNumber`) ; il est effacé quand le professionnel le prouve (040-a), quand un autre compte prouve ce numéro, ou avec le `Professional`. Unicité entre numéros déclarés et prouvés tenue par le code (ADR 005, complément 2, point 3). *Ajouté le 2026-12-29 (décision 63, ticket 060)* : `isSlugFollowingName` (faux par défaut) — vrai de la création du profil jusqu'à ce que le lien soit figé (partie 5.5) ; tant qu'il est vrai, corriger son nom sur P2 change `slug`. |
| `WeeklyAvailability` | id, professionalId, weekday (0 = dimanche … 6), startLocal `HH:MM`, endLocal `HH:MM`, mode (`VIDEO`/`IN_PERSON`) | Heures **locales du professionnel**, dans son fuseau. `mode` : visio ou sur place **pour cette plage** (décision 20.4) ; une nouvelle plage est proposée en `VIDEO`. Deux plages d'un même jour ne se chevauchent pas, quel que soit leur mode. |
| `Client` | id, professionalId, displayName, phoneE164, userId? (si le client a un compte), createdAt | Unique (professionalId, phoneE164). Fiche vue **seulement** par ce professionnel. `userId` remis à vide si le compte du client est supprimé. |
| `Appointment` | id, professionalId, clientId, startsAt, endsAt, mode (recopié de la plage au moment de la réservation ; un changement de plage ne modifie pas les rendez-vous déjà pris), status, clientTimeZone (IANA donné par le navigateur), videoRoomName?, confirmedAt?, cancelledAt?, cancelledBy?, createdAt | Contrainte PostgreSQL d'exclusion : deux rendez-vous non annulés d'un même professionnel ne se chevauchent pas (`EXCLUDE USING gist`, extension `btree_gist`). *Complété le 2026-12-15 (ticket 015, une migration)* : `bookedName` (nom tapé sur C2 pour **ce** rendez-vous, obligatoire, 1 à 60 caractères ; la fiche `Client` garde son premier nom : un parent peut réserver pour deux enfants avec son numéro ; l'agenda montre `bookedName`) ; `bookingKey?` (UUID unique tiré par le serveur au rendu de C2 : un double envoi du même formulaire ne crée qu'un rendez-vous) ; `clientTimeZone` devient **facultatif** (inconnu sans JavaScript). *Modifié le 2026-12-25 (ticket 058)* : `clientTimeZone` n'est plus demandé, lu ni écrit (aucun usage, décision 25) ; la colonne est effacée par la migration `20261224160000_drop_client_time_zone` (seconde PR). |
| `AccessLink` | id, appointmentId, purpose (`MANAGE`, `JOIN_VIDEO`), tokenHash, expiresAt | Lien personnel envoyé dans le rappel ; seul le **hash** du jeton est gardé. |
| `Reminder` | id, appointmentId, kind (`DAY_BEFORE`, `HOUR_BEFORE`, `CANCELLED_BY_PROFESSIONAL`), templateName, locale (`fr`/`ar`), dueAt, attempts (0 à 3), sentAt?, waMessageId?, status (`PLANNED`, `SENT`, `DELIVERED`, `READ`, `FAILED`, `SKIPPED`), errorCode? | Porte **tous les messages WhatsApp liés à un rendez-vous** (le nom `Reminder` est gardé). `waMessageId` relie la réponse du client (bouton) au rendez-vous. Unique (appointmentId, kind). Message d'annulation (`CANCELLED_BY_PROFESSIONAL`, modèle `annulation_par_le_professionnel`, sans bouton) : créé `PLANNED` avec `dueAt` = instant de l'annulation, seulement si le rendez-vous n'a pas encore commencé ; envoyé par la tâche planifiée à son passage suivant (5 minutes au plus) ; jamais mis à `SKIPPED` par l'annulation, contrairement aux deux rappels. Chaque envoi réussi compte un `UsageEvent` `WA_UTILITY` (refId = id du `Reminder`). *Précisé le 2026-12-16* : la **langue du rendez-vous** est la `locale` du rappel `DAY_BEFORE` (toujours créé à la réservation, langue de C2) ; pas de colonne sur `Appointment` ; le message d'annulation la recopie ; C4 l'utilise après le cookie de langue et avant le navigateur (ticket 021-e). |
| `UsageEvent` | id, professionalId?, kind (`WA_UTILITY`, `WA_AUTH`, `VIDEO_PARTICIPANT_MINUTES`), quantity, occurredAt, refId | Compteur d'usage ; agrégé par professionnel et par mois. Jamais purgé. *Corrigé le 2026-12-24 (BUG-031)* : pour `WA_AUTH`, `refId` est l'**empreinte** de l'identifiant du message chez Meta, jamais l'identifiant (voir sous le tableau). |
| `AuthCodeMessage` (ticket 027-f) | id, waMessageId (unique, **empreinte** depuis le 2026-12-24, BUG-031), phoneKey (empreinte du numéro), status, errorCode?, createdAt, expiresAt | État d'envoi d'un code de connexion WhatsApp ; périmé après 24 heures, effacé par la purge quotidienne. |
| `PushSubscription` | id, userId, endpoint, p256dh, auth, createdAt | Notifications au professionnel. |
| `ProcessedWebhook` | provider, externalId (unique), kind (par ex. `BUTTON_REPLY`, `STATUS`, `INBOUND_TEXT`, `LIVEKIT_EVENT` ; ajouté le 2026-12-14 pour compter les messages libres sans garder leur texte), receivedAt | Rend le traitement des webhooks idempotent (un même événement reçu deux fois n'est traité qu'une fois). *Corrigé le 2026-12-24 (BUG-031)* : pour WhatsApp, `externalId` est l'**empreinte** de l'identifiant de l'événement (statut compris) ; pour LiveKit, son UUID tel quel. Lignes des deux fournisseurs effacées **14 jours** après `receivedAt` par la purge quotidienne : Meta renvoie un événement pendant 7 jours au plus, le double laisse une marge. |

**Administration et abonnement** (*validé le 2026-12-28, décisions 57 et 58, ADR 010*) :

| Entité | Champs principaux | Règles |
|---|---|---|
| `SubscriptionEntry` | id, number (ordre, unique), professionalId?, kind (`PAYMENT`, `EXTENSION`, `VIDEO_ACTIVATED`), submissionKey (UUID unique), recordedAt, voidedAt?, voidReason? ; paiement : plan (`WITHOUT_VIDEO`, `WITH_VIDEO`, décision 59), months (1 ou 12), amountCentimes, currency (`MAD`), method (`CASH`, `BANK_TRANSFER`), receivedOn, note? ; prolongation : days (1 à 365), reason ; visio activée en cours de période : reason | Registre unique des paiements, des jours offerts et des activations de la visio. Ni modifié ni effacé : seule la dernière ligne non annulée s'annule, avec un motif. L'échéance se calcule (partie 6.1). À l'effacement du compte : prolongations et activations supprimées, paiements gardés avec `professionalId`, `note` et `voidReason` vides. |
| `SubscriptionSuspension` | id, professionalId, suspendedAt, reason, liftedAt? | Suspension à la main ; une seule ouverte par professionnel ; réactiver pose `liftedAt`. Effacé avec le compte. |
| `AdminAction` | id, occurredAt, kind (liste fermée), actorUserId, professionalId?, targetId?, dueBefore?, dueAfter?, statusBefore?, statusAfter? | Journal des actions, écrit dans la transaction de l'action ; ajout et lecture seulement. Le motif se lit sur la ligne visée. |
| `SubscriptionNotice` | id, professionalId, kind, eventKey, status, attempts, lastAttemptAt?, sentAt? | E-mails d'abonnement ; unique (professionalId, kind, eventKey). |
| `TwoFactor`, `User.twoFactorEnabled` (Better Auth) | tables du greffon « double vérification » | Second facteur de l'administrateur seulement. |
| `Session.adminVerifiedAt?` | instant | Dernier second facteur réussi sur cette session. |

Pas de table « abonnement » ni de colonne d'état ou de formule du jour : les deux se calculent (partie 6.1).

**Identifiants de message WhatsApp** (*ajouté le 2026-12-24, BUG-031*) : un identifiant de Meta (`wamid.…`) contient un numéro de téléphone lisible en clair. `ProcessedWebhook`, `AuthCodeMessage` et `UsageEvent` (`WA_AUTH`) n'en gardent donc qu'une empreinte HMAC-SHA-256, calculée dans `@rdv/db` (`hashWhatsAppMessageId`) avec une clé tirée de `BETTER_AUTH_SECRET` et réservée à cet usage. **`Reminder.waMessageId` reste en clair** : la fiche `Client` du rendez-vous porte déjà le numéro et les deux s'effacent ensemble ; avec une empreinte, un changement de clé ferait perdre les réponses « J'annule » en attente.

**Statuts d'un rendez-vous** : `BOOKED` (réservé) → `CONFIRMED` (le client a appuyé sur « Je confirme ») ; `BOOKED`/`CONFIRMED` → `CANCELLED` (par le client ou le professionnel) ; après l'heure de fin, un rendez-vous non annulé compte comme passé (`COMPLETED`, calculé, sans action du professionnel). `NO_SHOW` (rendez-vous manqué) est prévu dans le modèle mais **n'est pas utilisé en V1** : marquer une absence n'est pas dans le périmètre (partie 13.4). Transitions définies et testées dans `domain`.

**Statistiques (point 6 du périmètre)** : calculées à la volée par requête (nombre de rendez-vous par client et par période, par statut) ; pas de table dédiée.

### 5.3 Stockage, migrations, sauvegardes
- Une seule base PostgreSQL managée (Render, Francfort). Sauvegarde continue avec retour en arrière possible sur 3 jours (offre « Hobby ») ou 7 jours (offre « Pro ») [VÉRIFIÉ le 2026-12-14, [Render](https://render.com/docs/postgresql-backups)].
- Migrations Prisma versionnées, appliquées au déploiement (`prisma migrate deploy`) ; chaque migration est testée en CI sur une base vide.
- Rien n'est stocké sur le téléphone hors du cache du navigateur (pas de données hors ligne).

### 5.4 Secrets
- Variables d'environnement seulement : `DATABASE_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID/SECRET`, `RESEND_API_KEY`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `LIVEKIT_URL/API_KEY/API_SECRET`, `VAPID_PUBLIC_KEY/PRIVATE_KEY`.
- En local : `.env.local` (ignoré par Git). En ligne : variables de Render, saisies **par le porteur**. Dans le dépôt : `.env.example` sans aucune valeur.
- *Validé le 2026-12-28 (ADR 010)*, réglages saisis par le porteur : `ADMIN_EMAIL`, `ADMIN_SETUP_ALLOWED` (le temps de poser le second facteur), `SUBSCRIPTION_STARTS_ON` (ouverture de l'abonnement, sur le site et la tâche), quatre prix `SUBSCRIPTION_{MONTHLY,YEARLY}_PRICE_{WITHOUT,WITH}_VIDEO_CENTIMES` (décision 59), `SUBSCRIPTION_INSTRUCTIONS_FR` et `SUBSCRIPTION_INSTRUCTIONS_AR` (consignes de paiement). S'il manque un réglage `SUBSCRIPTION_…`, l'abonnement reste fermé et l'administration le nomme. La tâche planifiée reçoit les mêmes, et les réglages d'e-mail.
- Jamais de secret dans les journaux ; les numéros de téléphone sont masqués dans les journaux (`+2126••••12`).
- **Dépôt public** (décision 20.1, ajouté le 2026-12-14) : avant le premier envoi, le tech-lead relit tout ce qui sera publié, **historique compris** (secrets, données personnelles, chemins du poste de travail, fichiers qui n'ont pas à être publics) et le porteur donne son accord (ticket 030). Ensuite : l'analyse des secrets de GitHub tourne d'office et gratuitement sur un dépôt public, sur tout l'historique [VÉRIFIÉ le 2026-12-14, [GitHub](https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning)] ; le blocage d'un envoi qui contient un secret (« push protection ») est à vérifier et activer au ticket 030 [NON VÉRIFIÉ]. Les données de démonstration sont fictives.

### 5.5 Corriger et supprimer (décision 20.3, ajouté le 2026-12-14)
| Action | Qui | Effet sur les données |
|---|---|---|
| Corriger son nom affiché et son métier | professionnel (écran P11 « Votre compte ») | `Professional.displayName`, `profession` modifiés ; le **lien (`slug`) ne change pas** (il a déjà été partagé) ; les messages déjà envoyés restent tels quels, les suivants prennent le nouveau nom. |
| Supprimer un client | professionnel (fiche client P8) | Suppression de la fiche `Client` et, en cascade, de ses rendez-vous, messages (`Reminder`) et liens personnels (`AccessLink`). Aucun message n'est envoyé au client. Les `UsageEvent` restent (ils ne contiennent aucune donnée personnelle). Le compte du client, s'il existe, n'est pas touché. |
| Supprimer son compte de professionnel | professionnel (P11), ou par la page web `/suppression-compte` qui explique la démarche (exigence de Google Play) | **En deux temps.** 1) Tout de suite : `deletionRequestedAt` posé, sessions supprimées, connexion refusée, `/{slug}` répond « introuvable », rendez-vous à venir annulés par le professionnel (message WhatsApp d'annulation planifié, comme au ticket 018). 2) La tâche planifiée efface ensuite tout (`User`, `Account`, `Session`, `Professional` et, en cascade, créneaux, clients, rendez-vous, messages, liens, compteurs, abonnements aux notifications) dès que les messages d'annulation sont partis ou en échec, et au plus tard **1 heure** après la demande. Règle exacte à confirmer par le PO (ticket 036). |
| Supprimer son compte de client | client (C7 « Mes rendez-vous ») | Suppression du `User` du client et de ses sessions ; `Client.userId` remis à vide sur toutes ses fiches. Les fiches et rendez-vous restent chez chaque professionnel, qui peut les supprimer (ligne 2). *Complété le 2026-12-15 (ticket 040)* : si ce `User` a aussi un espace professionnel, seul le lien avec les fiches est défait ; le `User` reste. À l'inverse, la suppression du compte professionnel efface aussi le compte client porté par le même numéro. |

*Précisé le 2026-12-29 (décision 63, ticket 060)* : **pendant la mise en route seulement**, le lien suit le nom corrigé sur P2. Il est figé pour toujours dès que les premiers créneaux sont enregistrés, ou dès que Rendo montre son lien au professionnel (P4, P9, P11), même sans créneau : il a alors pu être partagé. P11 ne le change jamais. Les comptes créés avant le ticket 060 gardent leur lien.

*Ajouté le 2026-12-15 (décision 34, R16 du PO)* : l'adresse et le numéro d'un compte supprimé sont **libérés** à l'effacement du `User` (tout de suite pour le client ; à la fin de l'effacement, une heure au plus, pour le professionnel : pendant cette heure, ils sont encore refusés comme « déjà utilisés ») ; une nouvelle inscription avec eux crée un compte neuf.

*Validé le 2026-12-28 (ADR 010)* : quand le compte d'un professionnel est effacé, ses paiements notés restent **sans lien avec lui** (date, montant, durée, formule, moyen ; ni nom, ni note).

---

## 6. Logique métier

Toute la logique vit dans `packages/domain`, en fonctions pures testables sans base ni réseau.

### 6.1 Règles principales
- **Créneaux libres** = créneaux hebdomadaires du professionnel, découpés selon la durée, dans son fuseau, convertis en instants UTC, moins les rendez-vous non annulés, moins le passé (délai minimal de réservation : 4 heures, fixé par le PO). Horizon : 30 jours glissants (PO). **Chaque créneau libre porte le mode de sa plage** (visio ou sur place), affiché à côté de l'heure ; le rendez-vous le recopie (décision 20.4).
- **Réservation** : vérification du créneau côté serveur, puis insertion protégée par la contrainte d'exclusion (deux clients sur le même créneau : le second reçoit « ce créneau vient d'être pris »).
- **Fiche client** : à la réservation, on retrouve la fiche du professionnel par numéro de téléphone, sinon on la crée. Un client qui revient sans compte retrouve donc son historique chez ce professionnel.
- **Rappels à planifier** : à la création ou au déplacement d'un rendez-vous, `domain` calcule les rappels (`DAY_BEFORE` 24 h avant l'instant du rendez-vous (ADR 006), `HOUR_BEFORE` à H-1 ; un rappel dont l'heure est déjà passée est `SKIPPED`). Le nombre de rappels est un réglage (question 6).
- **Réponse au rappel** : « Je confirme » → `CONFIRMED` ; « J'annule » → `CANCELLED` (par le client) et le créneau redevient libre ; réponse sur un rendez-vous déjà passé ou annulé → ignorée et notée.
- **Annulation par le professionnel** (question 12, validée le 2026-12-14) : le rendez-vous passe à `CANCELLED`, le créneau redevient libre, les rappels restants sont `SKIPPED`, et le client reçoit un message WhatsApp automatique (modèle « utilitaire » `annulation_par_le_professionnel`, compté dans l'usage). La trace de ce message est gardée dans `Reminder` (type `CANCELLED_BY_PROFESSIONAL`, partie 5.2).
- **Fenêtre d'accès à la visio** : de 15 minutes avant le début à 30 minutes après la fin (valeurs par défaut, réglables).
- **Compteurs d'usage** : messages WhatsApp envoyés et minutes de visio, par professionnel et par mois ; fonction `isOverMonthlyCap()` prévue mais **sans plafond** tant que le porteur ne l'a pas fixé.
- **Corriger et supprimer** : règles de la partie 5.5 ; la suppression du compte d'un professionnel annule d'abord ses rendez-vous à venir (même effet qu'une annulation par le professionnel), puis tout est effacé.
- **Thème** : le thème d'un professionnel ne change aucune règle métier ; il ne sert qu'à l'affichage (ADR 007).
- **Abonnement** (*validé le 2026-12-28, ADR 010*) : état **calculé à chaque lecture**, jamais enregistré. Échéance (dernier jour couvert) : 30 jours après l'inscription ou après l'ouverture de l'abonnement, puis chaque ligne non annulée du registre, dans l'ordre où elle a été notée. Un paiement **reçu** au plus tard le 7e jour de grâce suit l'échéance ; reçu après, il part du jour où il est **noté**. Le jour de référence du mois est gardé (31 janvier, 28 février, 31 mars). États : `NOT_OPEN`, `TRIAL`, `ACTIVE`, `GRACE` (7 jours), `SUSPENDED_UNPAID`, `SUSPENDED_MANUALLY`, `DELETING`. Jours civils à l'heure du Maroc. Tableau et 13 exemples vérifiés : ADR 010, partie 2. Il reste juste si la tâche planifiée ne tourne pas.
- **Suspension** (*même date*) : refusée dans `bookAppointment` seulement ; la page du client affiche alors un texte propre, sans créneau ni raison. Rendez-vous pris, rappels, réponses, annulation, visio, liens et espace du professionnel n'en dépendent pas (seuls un bandeau, « Votre lien » et P12 la signalent). Deux causes, mêmes effets pour le client : grâce finie, ou suspension à la main.
- **Formules « Sans visio » et « Avec visio »** (*2026-12-28, décision 59, ADR 010, partie 2 ter*) : la formule du jour est **calculée** avec l'échéance, à partir de la formule cochée sur chaque paiement ; un paiement en avance ne change la formule qu'au lendemain de l'échéance en cours. Visio comprise pendant l'essai et tant que l'abonnement n'est pas ouvert. Sans visio, `bookAppointment` refuse une nouvelle réservation en visio, C1 n'affiche plus ces plages et P3 n'en propose plus ; les plages enregistrées sont gardées. Visios déjà réservées, rappels et salle ne lisent jamais la formule.
- **Prolonger, suspendre, réactiver** (*même date*, ADR 010, partie 2 bis) : prolonger ajoute des jours offerts (1 à 365), sauf pendant une suspension à la main. La suspension à la main l'emporte sur les dates, n'arrête pas le décompte et n'est pas levée par un paiement. Réactiver la lève sans ajouter de jour : si la grâce est finie, les réservations restent fermées.
- **E-mails d'abonnement** (*même date*) : ceux liés aux dates partent de la tâche planifiée à partir de 9 h, après les rappels, au plus un par professionnel (la situation du jour), aucun pendant une suspension à la main ; plafond quotidien, pour laisser passer les codes de connexion. « Paiement reçu » et « suspendu à la main » partent du site, juste après l'action. Un échec ne change jamais l'état.

### 6.2 Heures et fuseaux horaires (détail : ADR 006)
- **Fait nouveau** : décret n° 2.26.530 du 2026-06-25 (BO n° 7521) — le Maroc est revenu **définitivement à GMT (UTC+0) le 2026-09-20 à 2 h** ; la base de fuseaux horaires de référence (IANA, version 2026c et suivantes, dernière 2026f du 2026-10-27) ne prévoit plus aucun changement pour `Africa/Casablanca` [VÉRIFIÉ le 2026-12-14, [tz africa](https://raw.githubusercontent.com/eggert/tz/main/africa), [tz NEWS](https://raw.githubusercontent.com/eggert/tz/main/NEWS), [Le360](https://fr.le360.ma/societe/retour-definitif-a-lheure-gmt-dimanche-20-septembre-2026_ZI5T7JUP7VG7ZLP7KJVY3CGA3E/)]. La consigne « le Maroc change d'heure pendant le ramadan » ne vaut donc plus ; la conception reste prête pour un futur changement.
- **Stockage** : instants en UTC ; disponibilités en heure locale + fuseau IANA du professionnel ; ~~fuseau IANA du client (lu dans son navigateur à la réservation)~~ (plus gardé depuis le ticket 058, 2026-12-25).
- **Calcul côté serveur** : toutes les conversions se font sur le serveur, dont la base de fuseaux est tenue à jour (garde-fou : un test vérifie que `Africa/Casablanca` est à UTC+0 en mars 2027, pendant le ramadan). Raison : beaucoup de téléphones non mis à jour croient encore le Maroc à UTC+1 ; le navigateur du client ne doit pas recalculer l'heure du Maroc lui-même.
- **Affichage** : le client voit l'heure dans **son** fuseau ; si ce fuseau diffère de celui du professionnel, l'heure du professionnel est ajoutée en clair (« 18 h 00 à Paris — 17 h 00 au Maroc »). Le rappel WhatsApp écrit toujours le fuseau en clair. Chiffres occidentaux (0–9) aussi en arabe (`ar-MA`, `nu-latn`) — à confirmer par le designer.

---

## 7. Écrans et navigation

Règle : **un écran, une action principale** (en gras ci-dessous). Chaque écran existe en fr et en ar, sur téléphone et sur ordinateur. Les maquettes viennent du designer (jalon 3 bis) ; cette liste n'est qu'un squelette.

**Thème ou identité du produit** (ADR 007, ajouté le 2026-12-14) : les écrans du professionnel à partir de P2, et les écrans C1 à C5 vus par ses clients, prennent le **thème du professionnel** (A « Argile » pour un nouveau compte) ; ils existent donc dans les trois thèmes. Prennent l'**identité du produit**, jamais un thème : la page de présentation, P1, C6, C7, les pages communes (confidentialité, suppression de compte, « introuvable », lien expiré, « hors ligne »), l'icône et le nom de l'appli Android, le manifeste, l'e-mail du code de connexion. L'aperçu du lien d'un professionnel prend les couleurs de son thème ; l'aperçu générique, l'identité du produit.

### 7.0 Pages du produit (ajouté le 2026-12-14)
| Écran | Adresse | Action principale |
|---|---|---|
| Page de présentation | `/` (français), `/ar` (arabe) ; rendue à l'avance, indexée en production ; présente l'outil (lien, réservation, rappel WhatsApp, visio), sans prix, témoignage ni chiffre inventé, et **sans parler des thèmes** (porteur, 2026-12-14) | **Créer mon compte** (vers P1) |
| Conditions de l'abonnement | `/conditions` | aucune (page d'information, en ligne quand les réglages de l'abonnement sont complets ; liens depuis P12, la page de présentation et les e-mails d'abonnement ; ticket 059-p) |
| Confidentialité | `/confidentialite` | aucune (page d'information, liens depuis C2, P1, P9, la page de présentation et l'appli) |
| Demande de suppression de compte | `/suppression-compte` | aucune (explique comment supprimer son compte ; lien exigé par Google Play) |

Les adresses du professionnel sont regroupées sous `/pro/…` (P1 : `/pro/connexion`). Mots refusés comme lien de professionnel : notamment `pro`, `ar`, `fr`, `en`, `connexion`, `rdv`, `visio`, `api`, `mes-rendez-vous`, `confidentialite`, `suppression-compte`, `langue`, `exemples` (liste complète au ticket 009).

**Mises en page racines** (ajouté le 2026-12-14, ADR 007, complément, point 1) : la page de présentation a deux mises en page racines minces (`app/(landing)/` pour `/`, `app/ar/` pour `/ar`) qui fixent leur langue et restent rendues à l'avance ; tout le reste du site est dans le groupe `app/(app)/`, langue par cookie, rendu à la demande. Les gestionnaires de routes (`/langue`, `/api/…`) sont hors des groupes. Les clés de traduction sont vérifiées par TypeScript (ticket 039).

### 7.1 Client (navigateur du téléphone, sans installation)
| Écran | Adresse | Action principale |
|---|---|---|
| C1 Choisir un créneau | `/{slug}` (lien partagé) | **Choisir un créneau** (jour puis heure ; le mode, visio ou sur place, est écrit à côté de chaque heure) |
| C2 Vos coordonnées | `/{slug}/reserver?creneau=2026-12-16T09:00Z` (instant de début en UTC, seul paramètre ; le mode est retrouvé par le serveur ; précisé le 2026-12-15, ticket 015) | **Réserver** (nom + numéro WhatsApp, mention d'information sur les rappels) |
| C3 Rendez-vous réservé | `/{slug}/merci` (sans paramètre : la réservation est retrouvée par un témoin signé d'une heure, partie 9.3) | **Terminé** ; proposition secondaire : créer un compte |
| C4 Votre rendez-vous | `/rdv/{jeton}` (lien dans le texte du rappel) | Selon le moment : **Rejoindre la visio**, sinon **Annuler** |
| C5 Visio | `/visio/{jeton}` (bouton du rappel) | **Entrer** (aperçu caméra/micro, puis la salle : micro, caméra, raccrocher) |
| C6 Connexion client | `/connexion` | **Recevoir le code sur WhatsApp**, puis **Valider** ; *depuis le 2026-12-15 (décision 34, ticket 027-d)* : lien « Recevoir plutôt un code par e-mail », un seul formulaire de code visible à la fois |
| C7 Mes rendez-vous | `/mes-rendez-vous` | **Ouvrir un rendez-vous** (chez tous les professionnels où le numéro **prouvé** est connu) ; en secondaire : **Supprimer mon compte** (avec confirmation) ; *depuis le 2026-12-15* : compte sans numéro → liste vide et une seule action **Ajouter mon numéro WhatsApp** (027-d, décision 35.3) ; compte sans adresse → ajouter son adresse, en secondaire (027-e) |

*Ajouté le 2026-12-19 (maquettes de l'étape 9, avis `docs/revues/2026-12-19-maquettes-etape-9-architecte.md`)* : C6 accepte `?moyen=email` (formulaire e-mail affiché d'emblée) et `?retour=` (seulement `/mes-rendez-vous…`) ; un rendez-vous ouvert depuis C7 est à `/mes-rendez-vous/{id}`, dans le thème de son professionnel, accès par la session (sinon 404) ; sous-écrans `/mes-rendez-vous/ajouter-numero` et `/mes-rendez-vous/ajouter-adresse`. Le numéro de la réservation passe de C3 à C6 par un témoin signé (`rdv_login_prefill`, partie 9.3), jamais par l'adresse. Professionnel : `/pro/reglages/whatsapp` (ticket 040-c).

*Ajouté le 2026-12-15 (ticket 015)* : retours vers C1 par `/{slug}?jour=AAAA-MM-JJ` (date du Maroc), avec `&erreur=creneau-pris` ou `&erreur=creneau-indisponible` après un échec de réservation ; aucune donnée du client dans les adresses. Image d'aperçu du lien (ticket 017) : `/api/apercu/{slug}/{version}` (version = empreinte du nom, du thème et de la langue), image générique `/api/apercu/rendo`.

« Un geste » (règle 2) : le bouton **Rejoindre la visio** du rappel WhatsApp ouvre C5 directement. Le navigateur demande ensuite l'accès à la caméra et au micro : cette autorisation est imposée par les navigateurs et ne peut pas être évitée ; on la limite à une seule fois.

### 7.2 Professionnel (ordinateur ; téléphone par l'appli)
| Écran | Action principale |
|---|---|
| P1 Connexion / inscription (`/pro/connexion`, identité du produit) | **Continuer avec Google** (ou code par e-mail ; à partir du ticket 040-b, « Recevoir plutôt un code sur WhatsApp » remplace le formulaire e-mail à la demande : un seul formulaire de code visible à la fois) |
| P2 Votre profil (nom affiché, métier ; *depuis le 2026-12-15, décisions 34 et 35* : numéro WhatsApp obligatoire, mobile marocain, jamais montré aux clients ; déclaré sans code au ticket 009, prouvé par un code WhatsApp à partir de 040-a ; adresse e-mail demandée et prouvée par un code e-mail pour qui est entré par WhatsApp, 040-b). Tout écran de l'espace renvoie ici tant qu'il manque un identifiant. | **Continuer** |
| P3 Vos créneaux (jours et heures, durée, visio ou sur place **pour chaque plage** ; propositions prêtes à cocher ; *2026-12-28, décision 59* : formule sans visio, plus de choix « visio », plages en visio gardées et marquées fermées) | **Enregistrer** |
| P4 Votre lien | **Partager sur WhatsApp** (copier en secondaire) |
| P5 Agenda (accueil) | **Ouvrir un rendez-vous** ; mise à jour automatique (toutes les 30 s et au retour sur l'onglet). *Précisé le 2026-12-15 (ticket 016, ADR 008)* : trois affichages, Jour, Semaine, Mois (décisions 40 et 42) ; adresse `/pro?view=day\|week\|month&date=AAAA-MM-JJ` (liens qui marchent sans JavaScript) ; affichage d'ouverture choisi **par le serveur** (adresse, sinon cookie `agendaView` posé par le sélecteur, sinon classe d'appareil : Jour sur téléphone, iPhone et appli Android compris, Semaine sinon) ; données par `GET /api/pro/agenda` (navigation et mise à jour) ; sélecteur caché derrière `AGENDA_VIEWS_VISIBLE` jusqu'au 016-c |
| P6 Rendez-vous | **Rejoindre la visio** (près de l'heure), sinon **Annuler** |
| P7 Clients (liste, nombre de rendez-vous) | **Ouvrir un client** |
| P8 Fiche client (historique, nombre de rendez-vous) | **Voir un rendez-vous** ; en secondaire : **Supprimer ce client** (avec confirmation) |
| P9 Réglages (créneaux, langue, lien, notifications, **thème**, **votre compte**, **connexion par WhatsApp** (ticket 040-c : changer son numéro, par un code WhatsApp sur le nouveau ; « relier » n'a plus lieu d'être depuis la décision 34), confidentialité, déconnexion) | une action par sous-écran |
| P10 Thème (ajouté le 2026-12-14) : les trois thèmes, chacun avec un aperçu de la page du client | **Enregistrer** le thème choisi |
| P11 Votre compte (ajouté le 2026-12-14) : nom affiché et métier ; en bas, la suppression du compte | **Enregistrer** ; en secondaire : **Supprimer mon compte** (confirmation qui redit l'effet) |
| P12 Votre abonnement (`/pro/reglages/abonnement`, *validé le 2026-12-28, ADR 010*) : état, échéance, formule et changement à venir, suite, comment payer. La même page partout, **sans prix, ni consignes, ni lien de paiement** (règles de Google Play ; décision 58.1). Cachée tant que l'abonnement n'est pas ouvert, sauf compte suspendu à la main | aucune (page d'information) |

*Validé le 2026-12-28 (ADR 010)* : un bandeau dans l'agenda mène à P12, de 7 jours avant l'échéance à la fin de la grâce, puis pendant toute suspension ; « Votre lien » (P4) prévient quand les réservations sont fermées.

P1 → P4 forment le parcours « prêt en deux minutes » (règle 1) ; le chronométrer fait partie de la recette. Le choix du thème n'est **pas** dans ce parcours : un nouveau compte reçoit le thème A, qu'il change quand il veut dans les Réglages (décision 19.2).

**Notifications** au professionnel (nouveau rendez-vous, confirmation, annulation) : Web Push, gratuit ; sur Android via l'appli Play Store, sur iPhone seulement si le site est ajouté à l'écran d'accueil (iOS 16.4 ou plus) [VÉRIFIÉ le 2026-12-14, [WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)]. Interprétation de « le voit aussitôt » : à confirmer (question 8).

### 7.3 Administration (validé le 2026-12-28, ADR 010)
Réservée au porteur, à l'identité du produit, sans lien depuis le site ; « introuvable » pour tous les autres. En français seulement (PO). Vérifiée sur ordinateur et sur téléphone.

| Écran | Adresse | Action principale |
|---|---|---|
| A1 Code de vérification (et mise en place du second facteur) | `/admin/verification` | **Valider** |
| A2 Professionnels : nom, état, échéance ; un champ de recherche ; abonnement ouvert ou non, et ce qui manque ; les quatre prix en DH ; alerte si la date d'ouverture suspend déjà des comptes | `/admin` | **Ouvrir un professionnel** |
| A3 Fiche d'un professionnel : coordonnées, état et échéance, suspension à la main, historique (paiements, prolongations, suspensions, avec échéance avant et après), e-mails non envoyés, compteurs de ce mois et depuis le début ; jamais un client ni un rendez-vous | `/admin/professionnels/{id}` | **Noter un paiement** (seule action principale, dans tous les états ; absente, comme « Prolonger », tant que l'abonnement n'est pas ouvert). En secondaire, sous « Autres actions », chacune avec une confirmation qui montre l'effet : **Activer la visio** (s'il reste des jours payés sans visio), **Prolonger**, **Suspendre** ou **Réactiver** (une seule des deux affichée). « Annuler cette ligne » sur la dernière ligne non annulée seulement, avec motif |
| A4 Journal des actions | `/admin/journal` | aucune |

---

## 8. Services externes

### 8.1 WhatsApp Cloud API de Meta (détail : ADR 004)
- **Usage** : rappels (modèle « utilitaire » avec boutons) et codes de connexion (modèle « authentification » `code_connexion`) : du client, et, depuis la décision 33 du 2026-12-15, aussi du professionnel (ticket 040, même modèle, mobiles marocains seulement). Les codes comptent dans la limite de destinataires par 24 h, partagée avec les rappels.
- **Comment** : un numéro WhatsApp **de la plateforme** ; le nom du professionnel est une variable du message. Modèles validés par Meta, en fr et en ar, vouvoiement.
  - Boutons : jusqu'à 10 au total, dont au plus 2 boutons « lien » ; un bouton lien accepte **une** variable en fin d'adresse ; les boutons « réponse rapide » sont regroupés à part [VÉRIFIÉ le 2026-12-14, [Meta, composants](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/components)]. Rappel visio : « Je confirme », « J'annule », « Rejoindre la visio » (`https://<domaine>/visio/{jeton}`). Rappel sur place : les deux premiers seulement.
  - Un modèle avec réponse rapide et un autre type de bouton ne s'affiche pas sur WhatsApp ordinateur (le client est sur téléphone : accepté).
  - Réponse : webhook `messages` de type `button`, avec `context.id` = identifiant du message d'origine [VÉRIFIÉ le 2026-12-14, [Meta, webhook button](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/button)]. Signature du webhook vérifiée (en-tête `X-Hub-Signature-256`, clé secrète de l'appli).
  - Messages libres du client (en darija ou autre) : non traités en V1. *Précisé le 2026-12-14 (décision du PO)* : on garde **seulement la trace** de l'événement (`ProcessedWebhook` de type `INBOUND_TEXT`, pour l'idempotence et le comptage), **jamais le texte** ; pas de réponse automatique. Le texte des rappels dit que ce numéro ne lit pas les messages.
  - *Précisé le 2026-12-14 (décision du PO)* : le lien vers C4 « Votre rendez-vous » est placé **dans le texte** des deux rappels, en fin de message, et non dans un bouton : au-delà de trois boutons, WhatsApp cache les suivants, et « Rejoindre la visio » doit rester à un geste.
- **Limites** : un nouveau portefeuille d'entreprise peut écrire à **250 personnes différentes par 24 h** ; vérification de l'entreprise ou 2 000 messages de qualité en 30 jours pour passer à 2 000, puis 10 000, 100 000, illimité [VÉRIFIÉ le 2026-12-14, [Meta, limites](https://developers.facebook.com/documentation/business-messaging/whatsapp/messaging-limits)]. 250 suffit pour le pilote. *Précisé le 2026-12-19* : la limite compte les numéros différents joints hors fenêtre de service client, sans exception pour les codes [VÉRIFIÉ le 2026-12-19, même page] ; d'où le plafond de 50 codes par 24 h (partie 9.3). Un numéro sans WhatsApp (erreur 131026) peut être signalé dans la réponse ou plus tard par un statut « failed » du webhook ; la documentation ne précise pas lequel [VÉRIFIÉ le 2026-12-19, [Meta, codes d'erreur](https://developers.facebook.com/documentation/business-messaging/whatsapp/support/error-codes)] : les deux sont traités (tickets 027-a et 027-f).
- **Tarif** : facturation **par message livré** depuis le 2025-07-01 ; le Maroc a ses propres tarifs depuis le **2026-10-01** ; les messages utilitaires sont payants même dans les 24 h après un message du client ; changements de prix seulement au 1er jour d'un trimestre, avec un mois de préavis [VÉRIFIÉ le 2026-12-14, [Meta, tarifs](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)]. Montant Maroc : **0,023 USD** (utilitaire et authentification), 0,0414 USD (marketing) [NON VÉRIFIÉ sur la grille Meta, illisible par l'outil ; confirmé par [Gupshup](https://partner-docs.gupshup.io/changelog/october-2026) et cohérent avec [Gallabox](https://docs.gallabox.com/pricing-and-billing/whatsapp-pricing/rate-card.md), qui affiche 0,0264 soit 0,023 + 15 % de marge]. Soit **≈ 0,23 DH par rappel**. Un client à l'étranger est facturé au tarif de **son** pays [tarifs des autres pays NON VÉRIFIÉS].
- **Hors réseau / panne** : un rappel en échec est marqué `FAILED` et visible du professionnel ; pas de nouvel essai automatique au-delà de 3 tentatives sur 30 minutes.

### 8.2 LiveKit Cloud (détail : ADR 003)
- **Usage** : salle de visio à deux, dans le navigateur, sans compte ni installation ; **pas d'enregistrement**.
- **Comment** : le serveur crée la salle (2 participants maximum) et remet un jeton d'accès court au moment d'entrer ; interface **construite par nous** avec `@livekit/components-react` (fr/ar, droite à gauche, gros boutons accessibles). Navigateurs : Chrome Android, Safari iPhone (iOS 14.3+ pour WebRTC dans WebKit).
- **Réseau mobile instable** : qualité adaptée automatiquement (plusieurs résolutions envoyées, seule celle utile est reçue), reconnexion automatique, relais TURN fourni par LiveKit Cloud (passe les réseaux d'opérateurs restrictifs) ; bouton **couper la caméra** pour passer en audio seul ; résolution limitée à 540p pour économiser les données ; message clair et bouton **Réessayer** si la connexion tombe.
- **Comptage** : webhooks `participant_joined` / `participant_left` / `room_finished`, signés (jeton JWT avec empreinte sha256) [VÉRIFIÉ le 2026-12-14, [LiveKit webhooks](https://docs.livekit.io/home/server/webhooks/)] → `UsageEvent` en minutes-participant.
- **Tarif** [VÉRIFIÉ le 2026-12-14, [LiveKit](https://livekit.com/pricing)] : Build gratuit (5 000 minutes, 50 Go) ; Ship 50 USD/mois (150 000 minutes, 250 Go, puis 0,0005 USD/min et 0,12 USD/Go) ; Scale 500 USD/mois (1,5 M minutes, 3 To, puis 0,0004 USD/min et 0,10 USD/Go).
- **Où vont les données** : données de projet stockées dans la région choisie à la création — **choisir « Union européenne (Francfort) »** ; le flux audio-vidéo passe par le serveur LiveKit le plus proche, sans garantie d'Europe (épingler une région demande l'offre Scale) [VÉRIFIÉ le 2026-12-14, [données](https://docs.livekit.io/deploy/admin/regions/data-residency), [épinglage](https://docs.livekit.io/deploy/admin/regions/region-pinning.md)].

### 8.3 Autres services
| Service | Usage | Coût | Source |
|---|---|---|---|
| Render (Francfort) | Site + serveur, tâche planifiée, PostgreSQL | Web 7 USD/mois (512 Mo), PostgreSQL dès 6 USD/mois, tâche planifiée 0,00016 USD/min ; espace « Hobby » 0 USD | [VÉRIFIÉ le 2026-12-14, [tarifs](https://render.com/pricing), [régions](https://render.com/docs/regions)] |
| Resend | E-mail du code de connexion du professionnel | Gratuit jusqu'à 3 000 e-mails/mois (100/jour) | [VÉRIFIÉ le 2026-12-14, [Resend](https://resend.com/pricing)] |
| Google (connexion) | « Continuer avec Google » | Gratuit (portée nom + e-mail seulement) | [NON VÉRIFIÉ : conditions de l'écran d'autorisation Google] |
| Web Push (Google, Apple, Mozilla) | Notifications au professionnel | Gratuit | standard du web |
| Google Play | Publier l'appli Android | 25 USD une fois ; compte personnel : test fermé avec **12 testeurs pendant 14 jours** avant publication | [VÉRIFIÉ le 2026-12-14, [inscription](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en), [test](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)] |
| Apple Developer (seulement si App Store) | Publier sur iPhone | 99 USD/an ; organisation : numéro D-U-N-S et site web | [VÉRIFIÉ le 2026-12-14, [Apple](https://developer.apple.com/programs/enroll/)] |

### 8.4 Ce que ça coûte

**Taux de change retenu** : **1 USD ≈ 10,1 DH** et **1 EUR ≈ 11,0 DH** (cours de référence de Bank Al-Maghrib début décembre 2026 relayés par la presse : dollar entre 10,016 et 10,092 DH, euro à 10,964 DH le 2026-12-02 — [Bladi](https://www.bladi.net/envoyer-euros-maroc-rapporte-dirhams-debut-octobre,125398.html), [Hespress](https://fr.hespress.com/499384-le-dirham-se-deprecie-de-08-face-au-dollar.html)) [NON VÉRIFIÉ sur bkam.ma]. Les notes de recherche utilisaient 9,2 DH : les coûts en dollars sont donc **environ 10 % plus chers** que dans l'étude. Prix hors taxes.

**Hypothèses de calcul** [ESTIMATION] : une séance de visio = 45 min à deux = 90 minutes-participant et environ **0,7 Go** de données (≈ 1 Mbit/s reçu par personne) ; 2 rappels WhatsApp par rendez-vous.

**(a) Frais fixes**
| Poste | Montant | Statut |
|---|---|---|
| Compte Google Play (une fois) | 25 USD ≈ **250 DH** | vérifié |
| Nom de domaine (par an) | ≈ 120 à 400 DH selon `.com` ou `.ma` | estimé, non vérifié |
| Numéro de téléphone dédié à WhatsApp (carte SIM) | ≈ 20 à 50 DH | estimé |
| Comptes Meta, LiveKit, Render, Resend, GitHub | 0 DH à l'ouverture | vérifié (offres gratuites) |
| Compte Apple, **seulement si App Store** (par an) | 99 USD ≈ **1 000 DH/an**, plus la fabrication sur Mac (voir question 2) | vérifié |
| Formalité CNDP | 0 DH | non vérifié |

**(b) Pendant un pilote de 30 professionnels** (chacun 20 rendez-vous par mois dont 10 en visio) [ESTIMATION]
| Poste | Calcul | Par mois |
|---|---|---|
| Hébergement production (Render) | 7 (web) + 6 (base) + ≈ 1 (tâche planifiée) USD | ≈ 14 USD ≈ **140 DH** |
| Environnement de recette (facultatif, conseillé) | même chose | ≈ 14 USD ≈ **140 DH** |
| Rappels WhatsApp | 30 × 20 × 2 = 1 200 messages × 0,023 USD | ≈ 28 USD ≈ **280 DH** |
| Codes de connexion client | ≈ 100 × 0,023 USD | ≈ **25 DH** |
| Codes de connexion professionnel par WhatsApp (ajouté le 2026-12-15, décision 33) | ≤ 30 × 1 × 0,023 USD (sessions de 60 jours : au plus un code par mois et par professionnel) ; plus un code à l'inscription pour prouver le numéro (décision 35 : ≈ 7 DH une fois pour 30 professionnels) | ≈ **7 DH** |
| Visio | 300 séances = 27 000 min, 210 Go : dépasse l'offre gratuite → offre Ship | 50 USD ≈ **505 DH** |
| E-mails | offre gratuite | 0 DH |
| **Total** | | **≈ 1 100 DH** (≈ 950 DH sans recette ; les codes WhatsApp du professionnel n'y changent rien à l'arrondi) |

Si le pilote fait **moins de 55 séances de visio par mois**, la visio reste dans l'offre gratuite et le total tombe vers **400 à 600 DH**.

**(c) Ensuite, par professionnel actif et par mois** (profil « moyen » de l'étude : 40 rendez-vous dont 20 en visio ; à partir de quelques centaines de professionnels) [ESTIMATION]
| Poste | Calcul | Par professionnel |
|---|---|---|
| Rappels WhatsApp | 80 × 0,023 USD | ≈ 1,85 USD ≈ **19 DH** |
| Visio LiveKit | 20 séances × (90 min × 0,0004–0,0005 USD + 0,7 Go × 0,10–0,12 USD) ; forfait mensuel absorbé par le volume | ≈ 2,1 à 2,6 USD ≈ **21 à 26 DH** |
| Hébergement, e-mails | partagés | ≈ **2 DH** |
| **Total** | | **≈ 42 à 47 DH** (≈ **21 DH** sans visio) |

**Comparaison** au prix visé de 50 à 150 DH par mois : à 50 DH la marge est presque nulle pour un professionnel qui fait 20 visios ; à 100 DH elle est confortable. La visio et la quantité de données qu'elle consomme sont la principale incertitude : elles seront **mesurées pendant le pilote** grâce aux compteurs d'usage, avant de fixer le plafond. Pour mémoire, avec Daily (autre service de visio) la visio coûterait ≈ 64 à 73 DH par professionnel « moyen », soit un total ≈ 85 à 95 DH.

Non comptés ici : support, comptabilité, encaissement de l'abonnement, appli iPhone.

*Complété le 2026-12-14* : les décisions 19 et 20 ne changent **aucun coût mensuel** : les polices sont gratuites (licence libre) et servies par notre site, la page de présentation est servie par le même hébergement, et un dépôt public ne coûte rien. Elles ajoutent du **travail** (12 tickets de plus, partie « Historique ») et des vérifications (captures dans trois thèmes).

---

## 9. Sécurité et vie privée

### 9.1 Données gardées (le minimum)
- **Professionnel** : nom affiché, métier (texte libre), e-mail ou compte Google, langue, fuseau, créneaux ; numéro WhatsApp **obligatoire** (mobile marocain), qui sert seulement à se connecter et n'est jamais montré aux clients (décisions 34 et 35 du 2026-12-15 ; remplace « facultatif »).
- **Client** : nom tel qu'il le saisit, numéro WhatsApp, rendez-vous et leurs statuts ; adresse e-mail **seulement** s'il choisit de l'ajouter à son compte (décision 34).
- **Techniques** : sessions, journaux (sans numéro complet), compteurs d'usage, abonnements aux notifications.
- **Jamais** : contenu des visios (aucun enregistrement), mot de passe, adresse postale, motif du rendez-vous, notes de séance.

### 9.2 Où elles vont
| Donnée | Hébergement | Hors du Maroc ? |
|---|---|---|
| Base de données, site | Render, Francfort (Allemagne) | Oui, Union européenne. Les États de l'UE figurent sur la liste CNDP des pays à protection suffisante (délibérations 465-2013 et 236-2015) [NON VÉRIFIÉ : liste en vigueur] |
| Rappels et codes WhatsApp (numéro, nom du professionnel, date et heure ; numéro du professionnel quand un code lui est envoyé, depuis le 2026-12-15) | Meta | Oui |
| Flux audio-vidéo (non enregistré) ; données de projet | LiveKit Cloud (société américaine) ; données de projet en UE ; flux par le serveur le plus proche | Oui |
| E-mail du professionnel (code de connexion) ; e-mail du client qui en a ajouté un (depuis le 2026-12-15) | Resend (société américaine) | Oui |
| Connexion Google | Google | Oui |

### 9.3 Règles de conception
- **Chaque professionnel ne voit que ses clients** : toutes les lectures passent par une couche d'accès qui exige l'identifiant du professionnel de la session ; aucune requête « sans filtre » hors des tâches d'administration. Garde-fou : tests d'intégration « professionnel A ne voit ni ne modifie rien de B » sur chaque route.
- Un client connecté ne voit que les rendez-vous liés à **son** numéro vérifié.
- *Ajouté le 2026-12-15 (décisions 34 et 35, ADR 005 complément 2)* : un identifiant n'ouvre un compte que s'il a été **prouvé** (code ou Google). Un numéro saisi sans code est rangé à part (`Professional.declaredPhoneE164`), jamais dans `User.phoneNumber`, que la connexion par WhatsApp lit : sinon un code reçu par le vrai titulaire du numéro ouvrirait le compte. Tests : un code reçu sur un numéro déclaré par un autre ne donne accès à rien ; aucune fiche reliée par une adresse e-mail.
- Liens personnels (rappel, visio) : jeton aléatoire de 128 bits, seul son hash est stocké, expiration après le rendez-vous.
- *Ajouté le 2026-12-15 (ticket 032-b, architecte)* : **exception au cloisonnement (ticket 002, CA4) : accès par lien personnel.** Une fonction de `@rdv/db` peut lire un rendez-vous sans identifiant de professionnel si elle part du **hash** d'un jeton de lien personnel (SHA-256 en base64url), vérifie son usage (`purpose`) et son expiration, et ne renvoie que ce que la page de ce lien doit afficher. Le nom de la fonction commence par `findAccessLink…`.
- Webhooks Meta et LiveKit : signature vérifiée, traitement idempotent. Trace gardée 14 jours, sans numéro : l'identifiant WhatsApp n'y est qu'une empreinte (partie 5.2 ; 2026-12-24, BUG-031).
- Limitation de débit sur la réservation, l'envoi de codes et la connexion (anti-abus et anti-facture). Codes WhatsApp : compteurs par numéro **communs** au client et au professionnel, plus un plafond global quotidien (ticket 040, 2026-12-15). Codes par e-mail : par adresse 5 par quart d'heure et, depuis le 2026-12-24 (BUG-041), 10 par jour, comme par numéro WhatsApp. *Réservation (ticket 015, 2026-12-15)* : par adresse IP 20 envois par 15 min et 200 par jour (large : les opérateurs mobiles partagent leurs adresses) ; par numéro 5 par heure et 10 par jour ; par professionnel 40 par heure. Ces règles ne protègent pas seules le plafond WhatsApp de toute la plateforme (250 destinataires par 24 h, partie 8.1) : plafond global d'envoi au ticket 021.
- *Ajouté le 2026-12-15 (ticket 015)* : **page « Rendez-vous réservé » (C3)** : retrouvée par un témoin (cookie) `HttpOnly` signé (HMAC, clé tirée de `BETTER_AUTH_SECRET`), valable une heure, limité au chemin `/{slug}`, effacé par le navigateur au bout de cette heure (corrigé le 2026-12-24, BUG-041 ; le texte disait « à la fermeture du navigateur »), qui ne contient que l'identifiant du rendez-vous ; page en `Cache-Control: private, no-store`. Deuxième exception au cloisonnement, du même type que celle des liens personnels : une fonction `findBookingReceipt…` de `@rdv/db` lit ce rendez-vous à partir de l'identifiant signé **et** du professionnel du lien, et ne renvoie que ce que C3 affiche.
- *Ajouté le 2026-12-15 (ticket 016, ADR 008)* : **agenda du professionnel**. La route `GET /api/pro/agenda` exige la session (refus 401 ou 403, jamais de renvoi) et ne lit que par `forProfessional` ; réponse `private, no-store`, sans numéro de téléphone ; test « A ne voit rien de B » par la page (`?date=`) et par la route. Cookie de préférence `agendaView` (`day`, `week` ou `month`, `Path=/pro`, un an, `HttpOnly`) : aucune donnée personnelle, à citer dans la page « confidentialité » (ticket 037). Le navigateur ne convertit jamais d'heure au fuseau du Maroc (partie 6.2) : le serveur envoie dates locales et heures mises en forme.
- *Ajouté le 2026-12-19 (maquettes de l'étape 9, avis `docs/revues/2026-12-19-maquettes-etape-9-architecte.md`)* :
  - **Troisième exception au cloisonnement : accès par compte client.** Une seule porte d'entrée `forClientAccount(db, userId)` dans `@rdv/db` (fonctions `listClientAccount…` / `findClientAccount…`), qui filtre **à la fois** `Client.userId` et `Client.phoneE164 = User.phoneNumber` (numéro prouvé). Rattachement des fiches au moment de la preuve, à la création d'une fiche et à chaque nouvelle session. Risques acceptés : numéro recyclé par l'opérateur, réservation faite avec le numéro d'un autre (le rappel lui arrive déjà).
  - **Témoin `rdv_login_prefill`** (C3 → C6) : même forme que `rdv_booking` (identifiant du rendez-vous signé, préfixe de clé propre), `Path=/connexion`, 10 minutes ; lu par `findBookingReceiptPhone`, qui ne rend que le numéro. Cité dans la page « confidentialité ».
  - *Ajouté le 2026-12-23 (BUG-026, décision de l'architecte dans la fiche)* : **cookie `rdv_google_origin`** : écran qui a lancé « Continuer avec Google », valeur `pro` ou `client` (liste fermée, jamais une adresse, aucune donnée personnelle), `Path=/api/auth/callback/google`, 1 h, `HttpOnly`, `SameSite=Lax`, `Secure` en HTTPS. Posé par les actions de P1 et de C6 à chaque départ vers Google (le dernier départ gagne) ; lu seulement par la route de retour, et seulement quand Better Auth ne connaît plus l'écran de départ (ligne d'état consommée ou effacée, `state` absent) : C6 pour `client`, sinon P1. **Jamais effacé par la route de retour** : il expire seul après 1 h ou il est remplacé au départ suivant (un retour rejoué par « précédent » puis rechargement doit encore le trouver). Cité dans la page « confidentialité » (`privacy.section.cookies.6`).
  - **Codes WhatsApp** : limites communes à tous les écrans (par numéro 3 / 15 min et 10 / 24 h ; par adresse IP 10 / 15 min et ~~50~~ **15 / 24 h**, corrigé le 2026-12-19 au ticket 027-a : une seule adresse IP ne doit jamais pouvoir épuiser le plafond général) et **plafond général de 50 codes par 24 h** (`WA_AUTH_DAILY_CAP`), dont 10 vers des numéros non marocains, pour ne jamais prendre aux rappels la limite de Meta (partie 8.1). Ordre des contrôles : adresse IP, numéro, part « étranger », plafond général (une demande refusée ne consomme aucun compteur placé après). État d'envoi des codes gardé 24 h dans `AuthCodeMessage` (empreinte du numéro, jamais le numéro), pour signaler un numéro sans WhatsApp (ticket 027-f).
  - **Lignes `Verification` des codes WhatsApp** (2026-12-19, ADR 005, complément 3) : identifiant `phone-number-otp-<numéro>` enregistré sous une **empreinte HMAC** (option `verification.storeIdentifier` de Better Auth) ; le code reste en clair cinq minutes au plus, sans le numéro à côté.
- *Validé le 2026-12-28 (décision 57, ADR 010)* : **administration**.
  - Un seul compte, désigné par le réglage `ADMIN_EMAIL` de l'hébergeur (jamais dans le dépôt) et reconnu par son adresse prouvée. Second facteur obligatoire : code d'une application d'authentification, avec codes de secours. Accès de 2 heures ; nouveau code avant une action qui écrit si le dernier date de plus de 15 minutes.
  - Garde `requireAdmin` sur chaque page et chaque action ; 404 pour tous les autres ; limitation de débit propre ; journal `AdminAction`. Aucune prise d'identité d'un professionnel.
  - **Quatrième exception au cloisonnement** : porte d'entrée `forAdmin(db)` de `@rdv/db`. Elle lit le professionnel, ses coordonnées, ses paiements, jours offerts et suspensions, le journal et des **sommes** de `UsageEvent` ; jamais `Client`, `Appointment`, `Reminder` ni `AccessLink`, et jamais `UsageEvent.refId`.
- HTTPS partout, cookies `httpOnly`, `Secure`, `SameSite=Lax` ; en-têtes de sécurité (CSP).
- Pas de secret dans le dépôt (partie 5.4) ; journaux sans données personnelles complètes.
- Suppression : le professionnel peut supprimer un client (et ses rendez-vous) ; la suppression d'un compte professionnel supprime toutes ses données ; le client peut supprimer son compte. Règles détaillées en partie 5.5 (complété le 2026-12-14, décision 20.3).
- Information des personnes : une page « confidentialité » publique (`/confidentialite`, fr et ar) dit qui édite le produit, comment le joindre, quelles données sont gardées, où elles vont (partie 9.2), combien de temps, et comment les corriger ou les supprimer ; lien depuis le formulaire C2, P1, les Réglages, la page de présentation et l'appli (exigé par Google Play ; demandé par la CNDP pour les formulaires).

### 9.4 Rappels factuels
- La loi 09-08 prévoit une **formalité auprès de la CNDP** (déclaration, ou autorisation pour les données sensibles) avant de traiter des données personnelles, et l'encadrement des transferts hors du Maroc (WhatsApp, visio, hébergement).
- Pour un psychologue, un thérapeute ou un médecin, la simple liste de ses rendez-vous peut révéler un état de santé ; d'où le choix de ne garder ni motif ni note.

---

## 10. Gestion des erreurs

- **Client** : messages courts au vouvoiement, en fr et en ar, avec une action (« Ce créneau vient d'être pris. Choisissez-en un autre. ») ; jamais de code technique.
- **Réseau faible** : la page de réservation fonctionne sans JavaScript lourd ; formulaires renvoyés par le serveur ; double envoi impossible (clé d'idempotence par réservation).
- **Visio** : navigateur non compatible détecté avant d'entrer (message et conseil d'ouvrir le lien dans Chrome ou Safari, utile pour le navigateur intégré d'Instagram) ; caméra refusée : explication et entrée en audio seul possible.
- **WhatsApp** : échec d'envoi → statut `FAILED` visible du professionnel ; numéro sans WhatsApp → idem.
- **Services externes** : délais d'attente, 3 tentatives espacées ; un webhook reçu deux fois n'est traité qu'une fois.
- **Serveur** : erreurs journalisées sans données personnelles ; route `/api/health` surveillée par l'hébergeur.

---

## 11. Stratégie de test

| Niveau | Outil | Portée | Seuil / règle |
|---|---|---|---|
| Unitaire logique métier | Vitest | `packages/domain` : créneaux, fuseaux (dont Maroc UTC+0, client à Paris, à Montréal), statuts, rappels, compteurs | couverture ≥ 90 % des lignes |
| Données | Vitest + PostgreSQL 18 (Docker en local, service en CI) | migrations, contrainte anti-chevauchement, cloisonnement entre professionnels | chaque migration et chaque route testées |
| Services externes | Vitest + faux clients (`integrations/fakes`) | envoi WhatsApp, webhooks (signature, bouton, doublon), jetons LiveKit, webhooks LiveKit | aucun appel réseau réel en test |
| Interface et parcours | Playwright (Chromium et WebKit, formats téléphone et ordinateur, fr et ar) | les 7 points du périmètre ; « prêt en deux minutes » | parcours principaux verts |
| Accessibilité | @axe-core/playwright ; essais police 200 % et clavier | pages C1 à C5, P1 à P8 | aucune violation « critique » ou « sérieuse » |
| Performance | Lighthouse (mobile, réseau lent simulé) sur C1, dans les trois thèmes, et sur la page de présentation | page de réservation, page de présentation | JavaScript initial compressé ≤ 180 Ko pour C1 et ≤ 150 Ko pour la page de présentation (corps transférés des scripts, sans en-têtes ; 100 Ko jusqu'au 2026-12-15, intenable : le socle Next.js 16 + React 19 pèse 134,4 Ko ; ADR 007, complément 2) ; affichage principal ≤ 2,5 s ; **une seule famille de police téléchargée** (dans tous les thèmes et toutes les langues, depuis le 2026-12-15), **≤ 100 Ko de polices**, mesurés sur le corps des fichiers, sans en-têtes HTTP (confirmé le 2026-12-15 après les mesures du ticket 032-a ; ADR 007, complément du 2026-12-15) |
| Thèmes (ajouté le 2026-12-14, ADR 007) | Vitest (jetons), Playwright (captures, réseau), axe | chaque jeu (A, B, C, produit) complet ; contrastes calculés automatiquement ; aucune couleur hors des fichiers de thème ; par écran : comportement testé dans le thème A, **6 captures** en matrice réduite (A-fr-téléphone, A-ar-ordinateur, B-ar-téléphone, B-fr-ordinateur, C-fr-téléphone, C-ar-ordinateur), axe dans les trois thèmes, police à 200 % dans A et dans le thème à la police la plus large | voir ADR 007, « Stratégie de test », et ce qu'elle ne couvre pas |
| Administration et abonnement (validé le 2026-12-28, ADR 010) | Vitest (domaine et PostgreSQL), Playwright | les 13 exemples de dates du besoin (10.3) ; état la veille, le jour et le lendemain de chaque limite ; annulation de la dernière ligne ; suspension par la date et à la main, mêmes effets, seulement sur les nouvelles réservations ; réactivation avant et après la fin de la grâce ; une ligne au journal par action ; `forAdmin` sans aucune donnée de client ni de rendez-vous (données témoins et requêtes émises) ; garde présente sur chaque page et action, 404 pour tous les autres ; relances sans doublon, reprise après une panne | tous verts avant de rendre la fonction visible |
| Manuel | vrais téléphones | visio Android/Chrome et iPhone/Safari, rappel WhatsApp réel, aperçu du lien dans WhatsApp et Instagram, lecteur d'écran (TalkBack, VoiceOver) ; le porteur essaie dans le thème A (et le sien), les autres par les captures | protocole dans `docs/tests.md` |

---

## 12. Build, CI et publication

### 12.1 Intégration continue (GitHub Actions, Linux)
Jobs : `changes` (filtre de chemins) → `check` (format, lint, types, tests unitaires) ; `integration` (avec service PostgreSQL 18) ; `e2e` (Playwright Chromium + WebKit) ; `build` (Next.js). Jobs en parallèle après `changes`. Détail dans `docs/deploiement.md` (devops).

*Complété le 2026-12-14* : le dépôt sera **public** (décision 20.1) ; les minutes de vérification ne sont donc plus une contrainte. La CI est un ticket à part (031), après la relecture de ce qui sera publié (030) et la création du dépôt par le porteur ; le squelette (001) ne dépend plus du dépôt distant.

### 12.2 Environnements et publication
- **Recette** : branche `develop` déployée sur Render (environnement séparé, numéro WhatsApp de test de Meta, projet LiveKit de test).
- **Production** : branche `main`, déployée seulement après tag de version et accord du porteur.
- **Appli Android** : projet TWA (`apps/android`) construit par un workflow `release.yml` lancé à la main ; signé avec la clé du porteur (secrets de CI) ; le fichier `/.well-known/assetlinks.json` du site prouve le lien site ↔ appli. Le porteur publie lui-même sur le Play Store.
- **iPhone** : pas d'App Store en V1 (question 2).

### 12.3 Proposition pour « Commandes exactes » de `CLAUDE.md` (à recopier après validation et ticket 001)
**Prérequis d'environnement (OBLIGATOIRE)** : Node **24.24.0** (LTS) ; pnpm **10.22.0** (`corepack enable`) ; Docker 28 (PostgreSQL 18 local) ; fichier `.env.local` copié de `.env.example`, rempli par le porteur pour les clés réelles (les tests n'en ont pas besoin). Pour l'appli Android seulement : JDK 17 exactement, build-tools 36.1.0 et plateforme Android 36 (Bubblewrap 1.28.1), fournis par l'atelier Docker `apps/android/Dockerfile` [VÉRIFIÉ au ticket 025 le 2026-12-19 ; le Java 23 du poste est refusé].

| Besoin | Commande proposée |
|---|---|
| Installer | `pnpm install --frozen-lockfile` |
| Suite complète (= CI) | `pnpm check` (format, lint, types, unitaires, intégration, build) puis `pnpm test:e2e` |
| Corriger la mise en forme | `pnpm format` |
| Tests d'un seul module / d'un seul test | `pnpm --filter @rdv/domain test` ; `pnpm --filter @rdv/domain test -- slots.test.ts` |
| Lancer en local | `docker compose up -d db` puis `pnpm db:migrate` puis `pnpm dev` |
| Build de livraison | web : `pnpm build` ; Android : workflow `release.yml` |

Commandes à autoriser dans `.claude/settings.json` (proposition au devops) : `pnpm install`, `pnpm check`, `pnpm format`, `pnpm test*`, `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm dev`, `pnpm db:*`, `pnpm --filter * *`, `pnpm exec playwright *`, `docker compose up -d db`, `docker compose ps`, `docker compose logs *`. Pas de `docker compose down -v` ni de suppression de volume (base partagée entre agents).

### 12.4 Appareil de test (proposition)
Téléphone Android du porteur (Chrome, WhatsApp) : ouvrir l'adresse de recette ; appli installée depuis la piste de test fermé du Play Store. **Un iPhone est nécessaire** pour vérifier la visio côté client dans Safari (question 11).

---

## 13. Points incertains et décisions demandées au porteur

### 13.1 Questions au porteur (une proposition par défaut pour chacune ; tu peux toutes les accepter d'un coup)

> **Réponse du porteur, 2026-12-14 : « Je valide tout ».** Les douze réponses par défaut ci-dessous sont donc des décisions. Elles sont reprises dans `docs/decisions.md` (décision 17) et dans les ADR concernées.

1. **La technologie** : un seul site web très soigné, qui sert aussi d'appli Android sur le Play Store. *Recommandation : oui. C'est la solution la plus simple, une seule base de code, et la meilleure pour le client qui arrive depuis WhatsApp sans rien installer.* **Par défaut : oui.**
2. **L'iPhone dans la première version.** Au Maroc, en novembre 2026, 78 % des téléphones sont sous Android et 22 % sous iPhone ([StatCounter](https://gs.statcounter.com/os-market-share/mobile/morocco)). Le **client** sur iPhone est servi de toute façon (visio dans Safari). La question ne concerne que **l'appli du professionnel**. Publier sur l'App Store demande : un compte Apple à 99 USD par an (≈ 1 000 DH), un Mac pour fabriquer l'appli — tu n'en as pas : soit une machine Mac louée à la minute dans GitHub (≈ 0,6 DH la minute, quelques dirhams par version), soit un Mac d'occasion (plusieurs milliers de dirhams, non vérifié) — et Apple refuse les applis qui ne sont « qu'un site emballé » : il faudrait y ajouter des fonctions propres au téléphone. *Recommandation : pas d'App Store en V1 ; un professionnel sur iPhone ajoute le site à son écran d'accueil (icône et notifications). On rouvre la question si le pilote montre beaucoup de professionnels sur iPhone.* **Par défaut : pas d'App Store en V1.**
3. **Où héberger les données.** *Recommandation : en Europe (Francfort, Allemagne), chez un hébergeur simple (Render) à ≈ 140 DH par mois. Les pays de l'Union européenne figureraient sur la liste de la CNDP des pays à protection suffisante (liste en vigueur non relue, voir 13.2). Un hébergement au Maroc est possible mais plus cher et plus lourd à gérer (non chiffré), et la visio et WhatsApp passent de toute façon par l'étranger.* **Par défaut : Europe.**
4. **WhatsApp : en direct avec Meta ou par un intermédiaire ?** En direct : aucun surcoût, mais c'est toi qui ouvres les comptes. Intermédiaire : Twilio ajoute 0,005 USD par message (+ 22 %) ; 360dialog 49 € par mois et par numéro ([Twilio](https://www.twilio.com/en-us/whatsapp/pricing), [360dialog](https://360dialog.com/pricing)) ; leur aide à l'ouverture ne t'évite pas la vérification de l'entreprise. *Recommandation : en direct.* **Par défaut : en direct.** Ce que tu devras faire toi-même : un compte Facebook ; un « portefeuille d'entreprise » Meta ; la **vérification de l'entreprise** avec des justificatifs au nom légal de l'activité (en général : document d'immatriculation — par exemple carte d'auto-entrepreneur ou registre de commerce et ICE —, justificatif d'adresse, site web et e-mail au nom de domaine) [liste exacte NON VÉRIFIÉE : à lire dans l'aide Meta au moment de la démarche] ; un **numéro de téléphone dédié** ; un **nom affiché** accepté par Meta ; une **carte de paiement** pour les messages. Je préparerai un pas-à-pas.
5. **Au nom de qui ouvrir les comptes** (Meta, Google Play, plus tard Apple) ? La vérification Meta et un compte Apple « organisation » demandent une **structure légale** ; un compte Google Play personnel impose un test fermé de 12 testeurs pendant 14 jours. *Recommandation : au nom de ta structure (auto-entreprise ou société) si tu en as une ou peux en créer une avant le pilote ; sinon comptes personnels pour démarrer.* **Par défaut : ta structure si elle existe, sinon à ton nom.**
6. **Combien de rappels par rendez-vous ?** Chaque rappel coûte ≈ 0,23 DH. *Recommandation : deux — la veille (avec « Je confirme / J'annule ») et une heure avant (avec « Rejoindre la visio » pour les rendez-vous en visio).* **Par défaut : deux.**
7. **Connexion.** *Recommandation : le professionnel se connecte avec Google ou un code reçu par e-mail ; le client avec un code reçu sur WhatsApp (≈ 0,23 DH par connexion, rare car la session dure longtemps). Pas de mot de passe, pas de SMS (≈ 2 DH le SMS).* **Par défaut : oui.**
8. **Notification sur le téléphone du professionnel** quand un client réserve, confirme ou annule. C'est notre façon de tenir « il le voit aussitôt » quand il n'est pas devant l'agenda ; c'est gratuit. **Par défaut : oui.**
9. **Le nom du produit** est à choisir **avant** d'ouvrir le compte WhatsApp (Meta contrôle le nom affiché), le Play Store et le nom de domaine. *Recommandation : le choisir pendant la phase design ; « RDV Pro » ne sert qu'à travailler.* **Par défaut : à décider avant le ticket « rappels WhatsApp ».**
10. **Budget et paiement des services** : environ 400 à 1 100 DH par mois pendant le pilote, payés en dollars par carte. Un particulier a une enveloppe de 20 000 DH par an pour les achats en ligne à l'étranger (étude de marché, Office des changes) ; le pilote tient dedans, la suite non. *Recommandation : accepter ce budget pilote ; vérifier avec ta banque la carte à utiliser.* **Par défaut : accepté.**
11. **Un iPhone pour les essais** : la visio du client sur iPhone doit être essayée en vrai au moins avant le pilote. *Recommandation : en emprunter un aux moments d'essai.* **Par défaut : emprunté au besoin.**
12. **Quand le professionnel annule un rendez-vous**, comment le client est-il prévenu ? Le périmètre ne le dit pas : il prévoit seulement que le client annule depuis le rappel. *Recommandation : le client reçoit automatiquement un message WhatsApp (≈ 0,23 DH, un modèle de message de plus), sur le même principe que le rappel. Sans cela, il risque de se connecter ou de se déplacer pour rien.* **Par défaut : oui, message WhatsApp automatique.** Si la réponse est non, le professionnel prévient lui-même son client. (Question ajoutée à la relecture du chef de projet.)

### 13.2 Points incertains (techniques, à lever dans les tickets)
- Grille officielle Meta du Maroc non lue directement (0,023 USD confirmé par deux intermédiaires) ; tarifs des pays de la diaspora non lus.
- Consommation réelle de données d'une visio sur réseau marocain (hypothèse 0,7 Go par séance) : à mesurer au pilote ; c'est le principal poste variable.
- Notifications Web Push et visio (caméra, micro) dans l'appli Play Store : **levé le 2026-12-14** par l'essai du ticket 006 sur le téléphone Android du porteur : les notifications arrivent appli ouverte, en arrière-plan et fermée ; caméra et micro fonctionnent, leur autorisation étant gérée par Chrome (paramètres du site).
- Compatibilité TypeScript 7 / Next.js 16.5 : tranchée au ticket 001 (2026-12-14). TypeScript **6.0.3** et ESLint **9.39.5** retenus, car les outils de lint n'acceptent pas encore TypeScript 7 ni ESLint 10. ESLint 9 n'est plus suivi par ses auteurs : à rouvrir dès que `eslint-config-next` accepte ESLint 10.
- Aperçu du lien dans WhatsApp (taille d'image acceptée) : à vérifier sur appareil. *Précisé le 2026-12-15 (ticket 017)* : Meta écrit « moins de 600 Ko, 300 px de large au moins, rapport 4:1 au plus » et demande `og:url` et un `<head>` dans les 300 premiers Ko du HTML [VÉRIFIÉ le 2026-12-15, [Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/)] ; on vise 300 Ko au plus (PNG). Reste à voir sur appareil : l'affichage réel et la durée de mémoire de WhatsApp.
- Liste CNDP en vigueur des pays « à protection suffisante » : non relue.
- Version de JDK attendue par Bubblewrap 1.28 : **levé** (tickets 006 et 025) : JDK 17 exactement, dans l'atelier Docker `apps/android/Dockerfile`.
- *Ajoutés le 2026-12-14 (ADR 007)* : poids réel des polices des trois thèmes (et existence de versions « variables ») ; téléchargement d'une seule famille par page sans préchargement (à prouver par un test au ticket 032-a) ; rendu de l'arabe dans l'image d'aperçu du lien selon la police du thème (ticket 017) ; mise à jour de l'aperçu déjà partagé dans WhatsApp après un changement de thème (probablement non) ; blocage des envois contenant un secret sur GitHub (ticket 030).
- *Ajoutés le 2026-12-28 (ADR 010)* : page « Votre abonnement » dans l'appli Android et règles de paiement de Google Play, à relire avant la publication ([Google](https://support.google.com/googleplay/android-developer/answer/10281818?hl=en)) ; saisie des consignes de paiement sur plusieurs lignes chez Render [NON VÉRIFIÉ, ticket 059-c].

### 13.3 Précisions laissées au PO et au designer (sans nouvelle fonction)
Durée par défaut d'un rendez-vous, délai minimal pour réserver, horizon de réservation, textes exacts des modèles WhatsApp (fr, ar, vouvoiement), réponse aux messages libres envoyés au numéro WhatsApp, chiffres arabes ou occidentaux en arabe, ce que voit le client « avec compte » au-delà de la liste de ses rendez-vous.

### 13.4 Hors périmètre, à décider plus tard
- E-mail de confirmation au client.
- SMS de secours quand WhatsApp échoue.
- Synchronisation avec Google Agenda.
- Enregistrement des visios.
- Séances de groupe.
- Paiement du client au professionnel (exclu par le porteur).
- Marquer un rendez-vous comme manqué (absence du client).
- Rendez-vous ajouté à la main par le professionnel ; congés et jours bloqués.
- Rappels envoyés depuis le propre numéro WhatsApp du professionnel.
- Adresse du lieu pour les rendez-vous sur place.
- ~~Encaissement de l'abonnement~~ : entré dans le périmètre le 2026-12-28 (décision 57), noté à la main (ADR 010). Restent à plus tard : **paiement en ligne par carte**, factures produites par l'appli, d'autres offres que les deux formules de la décision 59, plusieurs administrateurs, plafond mensuel d'usage (après le pilote).
- Appli iPhone sur l'App Store.
- *Ajoutés le 2026-12-14 (décision 19, ADR 007)* : choix libre des couleurs et des polices par le professionnel ; logo ou photo téléversés ; plus de trois thèmes ; thème différent pour l'espace du professionnel et pour ses clients ; sous-domaine par professionnel ; nom de domaine propre au professionnel ; thème sombre (question du designer en attente).
- *Ajouté le 2026-12-17 (décision 47)* : rôle « assistant » (secrétaire) qui gère les rendez-vous d'un professionnel avec son propre compte ; droits à définir ; à rouvrir après les entretiens de terrain.

---

## Historique
- 2026-12-14 — création (architecte), statut brouillon à valider par le porteur ; ADR 001 à 006 proposées.
- 2026-12-14 — relecture du chef de projet : versions d'outils et retour du Maroc à GMT recoupés (registre npm, base de fuseaux IANA) ; réserve ajoutée sur la liste CNDP (résumé et question 3) ; « rendez-vous manqué » sorti de la V1 (5.2, 13.4) ; question 12 ajoutée (client prévenu quand le professionnel annule) ; visio dans l'appli Play Store ajoutée à l'essai prévu (13.2).
- 2026-12-14 — **validé par le porteur** (« Je valide tout ») : les douze réponses par défaut de la partie 13.1 sont acceptées ; ADR 001 à 006 passées au statut « accepté » ; règle « annulation par le professionnel » ajoutée en 6.1.
- 2026-12-14 — découpage en tickets (architecte) : modèle de données complété en 5.2 pour garder la trace du message WhatsApp envoyé au client quand le professionnel annule (question 12) : `Reminder` reçoit le type `CANCELLED_BY_PROFESSIONAL` et les champs `templateName`, `locale`, `attempts` ; renvoi ajouté en 6.1. Aucun autre choix validé n'est modifié. Tickets : `docs/tickets/LISEZMOI.md`.
- 2026-12-14 — décisions 19 et 20 du porteur et avis du PO intégrés (architecte). **Ce qui change** : thèmes par professionnel et identité du produit (ADR 007 proposée ; résumé 11, parties 2, 4, 7, 11, 13.2, 13.4) ; modèle de données : `Professional.theme` (défaut `CLAY`) et `deletionRequestedAt` ajoutés, `defaultMode` remplacé par `WeeklyAvailability.mode` (mode par plage horaire, décision 20.4) ; nouvelle partie 5.5 « Corriger et supprimer » (décision 20.3) ; dépôt public (5.4, 12.1, décision 20.1) ; page de présentation, page de confidentialité, page de suppression de compte, écrans P10 « Thème » et P11 « Votre compte » (partie 7) ; budget de polices ajouté à la partie 11 ; coûts mensuels inchangés (8.4) ; deux décisions du PO reportées en 8.1 (lien vers C4 dans le texte du rappel ; messages libres : la trace seulement, d'où `ProcessedWebhook.kind`). **Pourquoi** : décisions du porteur du 2026-12-14 (19, 20) et avis du PO (`docs/revues/2026-12-14-ordre-des-etapes-po.md`). Aucun autre choix validé n'est modifié. Découpage : 53 tickets (12 de plus).
- 2026-12-14 — trois points ouverts par la revue du ticket 007 (architecte) : plusieurs mises en page racines pour garder la page de présentation rendue à l'avance (7.0) ; clés de traduction vérifiées par TypeScript ; noms des jetons `--font-body`, `--radius-button`, `--font-heading`. Détail : ADR 007, « Complément du 2026-12-14 ». Nouveau ticket technique 039 (S), avant 008 et 032-a. **Pourquoi** : la mise en page unique, qui lit le cookie de langue, rendait toutes les pages à la demande, contrairement à l'ADR 007. Aucun choix du porteur n'est modifié.
- 2026-12-15 — décision 33 du porteur intégrée (architecte). **Ce qui change** : le professionnel peut aussi entrer par un code reçu sur WhatsApp, à l'étape 9, avec le mécanisme du client (027-a) ; Google et l'e-mail restent ; le ticket 008 ne change pas. Résumé 6 ; 5.2 (`User.phoneNumber` unique, un numéro = un seul `User`, pas de fusion automatique) ; 5.5 (suppression d'un compte qui est à la fois professionnel et client) ; 7.2 (P1 : un seul formulaire de code visible à la fois ; P9 : « Connexion par WhatsApp ») ; 8.1 (usage du modèle `code_connexion`) ; 8.4 (≈ 7 DH par mois en plus pendant le pilote) ; 9.1, 9.2, 9.3. Nouveau ticket 040 (M), après 027-z ; 028 et 029 en dépendent. ADR 005, complément du 2026-12-15. **Pourquoi** : demande du porteur pendant la revue du 008 (« pas que le mail »). Une question au porteur (un seul compte, relié depuis les Réglages ; proposition par défaut dans le ticket 040).
- 2026-12-15 — décisions 34 et 35 du porteur et avis du PO (`docs/revues/2026-12-15-decision-34-identifiants-po.md`) intégrés (architecte). **Ce qui change** : résumé 6 ; 5.2 (`User` : seuls les identifiants prouvés ouvrent un compte, contraintes `CHECK`, adresse en minuscules ; `Professional.declaredPhoneE164` pour le numéro saisi sans code ; « la preuve l'emporte ») ; 5.5 (identifiants libérés à l'effacement) ; 7.1 (C6 : e-mail au choix ; C7 : ajouter l'autre identifiant) ; 7.2 (P2 : numéro obligatoire ; P9 : changer de numéro) ; 8.4 (un code de plus par professionnel à l'inscription, ≈ 7 DH une fois) ; 9.1 (numéro du professionnel obligatoire, e-mail du client facultatif), 9.2, 9.3. Ticket 009 passé de S à M ; ticket 040 devenu une fiche parent (040-a, 040-b, 040-c, 040-z) ; nouveaux sous-tickets 027-d et 027-e. ADR 005, complément 2. **Pourquoi** : décision 34 (« les 2 info sont obligatoires […] email et tel uniques ») et décision 35 (« Oui, les 3 »). Aucune question au porteur.
- 2026-12-15 — budget de JavaScript initial (architecte, après la mesure du ticket 033) : 150 Ko pour la page de présentation, 180 Ko pour C1, au lieu de 100 Ko (partie 11). **Pourquoi** : le socle de Next.js 16 + React 19 pèse 134,4 Ko sur une page sans code client ; l'affichage principal (≈ 950 ms) tient largement son budget de 2,5 s. ADR 007, complément 2 ; ADR 001 annotée.
- 2026-12-15 — réponses aux questions des tickets 015 et 017 (architecte). **Ce qui change** : 5.2 (`Appointment.bookedName` et `bookingKey` ajoutés, `clientTimeZone` facultatif ; migration du ticket 015) ; 7.1 (adresses de C2, C3, retours vers C1, image d'aperçu) ; 9.3 (valeurs de la limitation de débit de la réservation ; témoin signé de C3, exception au cloisonnement) ; 13.2 (limites d'image de WhatsApp vérifiées chez Meta). Ticket 017 passé de S à M. **Pourquoi** : un parent qui réserve pour deux enfants avec son numéro verrait le mauvais nom dans l'agenda ; C3 ne doit montrer le numéro qu'au navigateur qui a réservé ; aucun choix du porteur n'est modifié.
- 2026-12-15 — réponses aux questions du ticket 016-a (agenda en trois affichages, décisions 40 et 42) (architecte). **Ce qui change** : 7.2 (P5 : adresse, affichage d'ouverture choisi par le serveur, route de données, interrupteur) ; 9.3 (route de l'agenda, cookie `agendaView`) ; ADR 008 proposée. Aucune migration ; aucun choix du porteur modifié. **Pourquoi** : ouvrir le bon affichage dès le premier rendu, sans clignotement, y compris sur iPhone (Safari n'envoie pas l'indice « mobile ») ; garder les heures calculées par le serveur (ADR 006) pour les trois affichages.
- 2026-12-16 — réponses aux questions de l'étape 5 (architecte). **Ce qui change** : 5.2 (langue du rendez-vous = `locale` du rappel `DAY_BEFORE`, aucune migration) ; interrupteur `REMINDERS_VISIBLE` étendu à P6 (S-046), défaut faux définitif, posé sur Render seulement avec `WHATSAPP_MODE=real` ; langue de C4 : cookie, puis langue du rendez-vous (passée par le relais `proxy.ts`), puis navigateur. Détail : tickets 018, 021, 021-c, 021-e. **Pourquoi** : ne jamais annoncer au professionnel un message qui ne part pas ; ouvrir C4 dans la langue du rappel lu par le client. Aucun choix du porteur modifié.
- 2026-12-23 — BUG-026 (architecte). **Ce qui change** : 9.3 (cookie `rdv_google_origin`, jamais effacé par la route de retour). **Pourquoi** : un retour de Google dont Better Auth a perdu l'état renvoyait le client sur P1 au lieu de C6. Aucun choix du porteur modifié.
- 2026-12-24 — BUG-031 (architecte). **Ce qui change** : 5.2 et 9.3 (empreinte des identifiants de message WhatsApp, purge de `ProcessedWebhook` à 14 jours, ligne `AuthCodeMessage` ajoutée au tableau). **Pourquoi** : ces identifiants contiennent un numéro et survivaient à la suppression du client. Aucune migration, aucun choix du porteur modifié.
- 2026-12-28 — administration et abonnement, **proposé** (architecte). **Ce qui change** : ADR 010 ; 2, 5.2, 5.4, 5.5, 6.1, 7.2 (P12), 7.3 (A1 à A4), 9.3, 11, 13.2, 13.4. **Pourquoi** : décision 57 du porteur, qui fait entrer l'encaissement noté à la main dans le périmètre. À valider par le porteur avec le besoin et les maquettes, avant le code.
- 2026-12-28 — prolonger, suspendre et réactiver à la main, **proposé** (architecte). **Ce qui change** : ADR 010 (1, 2, 2 bis, 3, 5 à 8, garde-fous, tailles) ; 5.2, 6.1, 7.2, 7.3 (A3), 11. La période d'un paiement n'est plus écrite mais calculée. **Pourquoi** : trois actions promises au porteur manquaient ; annuler une ligne ancienne doit replacer les suivantes.
- 2026-12-28 — alignement sur le besoin du PO (`docs/besoins.md`, partie 10) et découpage, **proposé** (architecte). **Ce qui change** : ADR 010 réécrite ; 5.2 (un seul registre `SubscriptionEntry` au lieu de deux tables, journal avec valeurs avant et après), 5.4 (consignes par langue), 5.5, 6.1 (jour noté, jour de référence, dernière ligne seule annulable, e-mails), 7.2 (P12 unique sans prix ni consignes, bandeau, P4), 7.3, 9.3, 11, 13.2. Tickets 059-a à 059-z. **Pourquoi** : le chef de projet a tranché en faveur du PO ; une seule ligne annulable rend le calcul plus simple.
- 2026-12-28 — administration et abonnement : **validés par le porteur** (décision 58).
- 2026-12-28 — deux formules, sans et avec visio (architecte). **Ce qui change** : ADR 010 (1, 2 ter, 7, 8) ; 5.2, 5.4, 5.5, 6.1, 7.2 (P3, P12), 7.3 (A2, A3), 13.4. Tickets 059-q et 059-r ajoutés. **Pourquoi** : décision 59 du porteur ; remarques de la QA du 059-c (borne d'un prix, prix affichés en DH, alerte sur la date d'ouverture).
- 2026-12-29 — lien de réservation pendant la mise en route (architecte). **Ce qui change** : 5.2 (`Professional.isSlugFollowingName`, migration additive du ticket 060) ; 5.5 (moment où le lien est figé). **Pourquoi** : décision 63 du porteur ; « aucun créneau » ne suffit pas comme signal, car « Votre lien » s'ouvre avant les premiers créneaux.
