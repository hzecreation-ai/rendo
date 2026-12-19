# Ticket 025 — Appli Android : projet, lien vérifié avec le site, fabrication signée

- **Statut** : en revue
- **Taille** : M
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Ticket parent** : aucun
- **Dépendances** : 005, 006 (conclusions de l'essai), 023 ; nom du produit choisi ; clé de signature de l'appli créée et gardée par le porteur, secrets de CI saisis par lui ; dépôt GitHub (pour le workflow `release.yml`)
- **Besoins** : périmètre point 7 (appli mobile) ; décision « un seul site web qui sert aussi d'appli Android sur le Play Store » ; architecture parties 3.1, 12.2 ; ADR 001
- **Recette PO** : requise (nom de l'appli, icône, écran de démarrage)
- **Maquette** : `docs/design/maquettes/site-installable.html` et `.md`, partie 2 (icône, nom, écran de démarrage, barre du haut ; designer, 2026-12-19) — à valider par le porteur
- **Branche** : `feature/025-appli-android`

## Besoin (porteur)
« Technologie : un seul site web très soigné, qui sert aussi d'appli Android sur le Play Store » (décision 17.1).

## Objectif
`apps/android` contient le projet de l'appli (Trusted Web Activity générée par Bubblewrap 1.28.1) qui ouvre le site en plein écran sans barre d'adresse ; le site prouve le lien avec l'appli ; un workflow lancé à la main fabrique l'appli signée. Réalisé par le `devops`.

## Critères d'acceptation
- [x] CA1 : projet Bubblewrap dans `apps/android` (identifiant d'appli, nom, icône, couleurs, adresse de départ, délégation des notifications selon les conclusions du ticket 006) ; versions de JDK et de SDK Android notées dans `CLAUDE.md` (prérequis) et `docs/deploiement.md`.
- [x] CA2 : `/.well-known/assetlinks.json` servi par le site, avec l'empreinte de la clé de signature fournie **par le porteur** (et, plus tard, celle de la signature du Play Store) ; variable d'environnement, jamais en dur.
- [x] CA3 : `.github/workflows/release.yml` lancé à la main : fabrique l'appli signée avec les secrets de CI (noms seulement dans `docs/deploiement.md`), actions figées par SHA, artefact gardé peu de temps ; aucun envoi automatique au Play Store.
- [x] CA4 : pas-à-pas pour le porteur : créer et garder sa clé de signature (et sa copie de secours), saisir les secrets ; la clé n'est jamais dans le dépôt ni dans un journal.
- [ ] CA5 : essai sur le téléphone Android du porteur (installation directe de l'appli fabriquée) : plein écran sans barre d'adresse (preuve que le lien est vérifié), connexion, agenda, notifications (ticket 024), visio côté professionnel (si 022-z est fait), en `fr` et `ar`.
- [ ] CA6 : liens externes (WhatsApp, Google) ouverts correctement depuis l'appli ; retour arrière cohérent.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit pour l'icône, le nom et l'écran de démarrage (une seule appli pour tous) ; dans l'appli, l'espace du professionnel s'affiche dans son thème (essai avec au moins deux thèmes, ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : page hors ligne du ticket 023
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : professionnel hors du bureau
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur : téléphone seulement (appli Android)
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant) : TalkBack
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| Nom de l'appli (sous l'icône) | Rendo (en français comme en arabe, décision 29 ; identique à `manifest.shortName`, ticket 023) | ☑ 2026-12-19 |

## Hors périmètre
- Publication sur le Play Store (ticket 026) ; App Store (exclu en V1, décision 17.2).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-19, architecte (`docs/revues/2026-12-19-maquettes-etape-8-architecte.md`, partie 2.3 ; ADR 009 proposée) : identifiant de l'appli `ma.rendo.app` (constante, définitif après la première publication) ; `assetlinks.json` lit une liste d'empreintes SHA-256 séparées par des virgules dans le réglage `ANDROID_CERT_SHA256` (validées, 404 si absent ou invalide) ; Bubblewrap : `startUrl` `/pro`, `display` `standalone`, couleurs `#F6F1E9`, `enableNotifications: true` ; JDK 17 exactement, build-tools 36.1.0, Android 36 (essai 006).

## Réalisation (développeur, 19/12/2026)

### Ce qui a été fait
- **Projet de l'appli** (`apps/android`, CA1) : `twa-manifest.json` pour Bubblewrap 1.28.1 : `ma.rendo.app`, nom et nom d'icône « Rendo », départ `/pro`, `standalone`, crème `#F6F1E9` pour la barre du haut, la barre de navigation, leurs versions sombres et le fond de démarrage (une seule identité, même en mode sombre), notifications déléguées à l'appli (`enableNotifications`, essai 006), icônes « any », masquable et monochrome du ticket 023. L'adresse du site et la version ne sont pas dans le dépôt : mises à la fabrication. Le projet Gradle n'est pas versionné : Bubblewrap le régénère à chaque fabrication (`bubblewrap update`).
- **Atelier de fabrication** : `apps/android/Dockerfile` (repris de l'essai 006 : JDK Temurin 17.0.21.1 **figé par empreinte**, Node 24.24.0, outils Android 17093898, build-tools 36.1.0, Android 36, Bubblewrap 1.28.1) et `apps/android/fabriquer.sh` (vérifie adresse, version, clé et mot de passe ; sert les icônes ; génère le projet ; **remplace l'écran de démarrage** par le nôtre pour les cinq densités, à chaque fabrication ; construit et signe `.apk` et `.aab` ; écrit l'empreinte). Mot de passe passé par variables d'environnement (`-storepass:env`), jamais sur une ligne de commande ni dans le journal.
- **Écran de démarrage** (maquette `site-installable.md`, partie 2.3, décision 52) : symbole prune au centre exact, « Rendo » en tracés (Fraunces 600, le même tracé que le logo) en encre prune dessous, capitales de 30 dp, 24 dp sous le symbole, sur fond transparent (le crème vient de l'appli). Produit par `apps/web/scripts/build-icons.mjs` (aucune dépendance de plus : `next/og`, comme les icônes) : `apps/android/splash/splash.svg` et un PNG par densité (320 à 1 280 px). Taille du symbole calculée pour coïncider avec l'écran d'Android 12+ s'il apparaît (icône adaptative montrée sur 240 dp, icône masquable posée par Bubblewrap avec 8,5 dp de marge) : boîte de 125 dp (la maquette proposait 112 dp « à ajuster »).
- **Lien vérifié** (CA2) : `/.well-known/assetlinks.json` (`apps/web/src/app/.well-known/assetlinks.json/route.ts`, logique dans `apps/web/src/installable/android-asset-links.ts`) : lit `ANDROID_CERT_SHA256` à chaque appel (liste séparée par des virgules, mise en majuscules, doublons retirés, format `^([0-9A-F]{2}:){31}[0-9A-F]{2}$`), `application/json` sans redirection ; absent ou invalide → 404 et un avertissement au journal (sans la valeur). Identifiant `ma.rendo.app` en constante, vérifié égal au `packageId` du projet de l'appli. Réglage ajouté à `render.yaml` (`sync: false`) et à `.env.example`.
- **Workflow `release.yml`** (CA3) : lancé à la main seulement ; vérifie version et adresse ; construit l'atelier ; décode la clé dans un dossier temporaire du runner, la monte en lecture seule dans le conteneur, l'efface (`shred`) même en cas d'échec ; artefact `appli-android` (`.apk`, `.aab`, empreinte) gardé 3 jours ; aucun envoi au Play Store ; actions figées par SHA (les mêmes que `ci.yml`) ; jeton en lecture seule. Secrets : `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD` ; variable : `ANDROID_SITE_HOST`. Version : entrée du workflow, sinon `appVersion` du projet (0.1.0) ; numéro interne = MAJEUR × 10 000 + MINEUR × 100 + CORRECTIF.
- **Documentation** (CA4) : `docs/deploiement.md` : parties « Versions », « Publication » (atelier et versions, secrets attendus, pas-à-pas du porteur en six étapes : créer la clé avec `keytool`, la garder avec ses copies de secours, saisir les secrets GitHub, lancer `release.yml`, poser `ANDROID_CERT_SHA256` chez Render, installer l'appli et ce qu'il doit voir), « Retirer le service worker en urgence » (point de la QA du 023 : procédure seulement, aucun changement du service worker), tableau des variables de Render. `apps/android/LISEZMOI.md` (fabrication d'essai par un agent, points connus). `CLAUDE.md` (prérequis Android : JDK 17, build-tools 36.1.0, Android 36, dans l'atelier Docker) et `docs/architecture.md` (même ligne ; question « version de JDK » marquée levée) : hors du code du ticket, demandés par la fiche.
- **Essai sur émulateur** (Android 16, « Medium Phone » API 36.1, Chrome du Play Store) : appli fabriquée par `fabriquer.sh` avec une **clé jetable** (créée, utilisée puis effacée dans le dossier temporaire de l'agent ; jamais dans le dépôt), ouverte sur la recette. Captures dans `docs/captures/025/` (ignoré par Git) : `0-icone-ecran-accueil.png` (icône et nom « Rendo » dans la liste des applis), `1-ecran-de-demarrage.png`, `2-appli-ouverte-p1-fr.png`, `3-appli-ouverte-p1-ar.png` (la bulle « Translate page? » est celle de Chrome, l'émulateur étant en anglais). La recette ne connaît pas l'empreinte de la clé jetable : le plein écran sans barre d'adresse a été obtenu en demandant au Chrome de l'émulateur d'ignorer la vérification pour cette adresse (réglage de test) ; sans ce réglage, l'appli s'ouvre avec la barre d'adresse, comme attendu.

### Fichiers modifiés
- Nouveaux : `apps/android/{Dockerfile,fabriquer.sh,twa-manifest.json,LISEZMOI.md}`, `apps/android/splash/` (SVG et 5 PNG), `apps/web/src/app/.well-known/assetlinks.json/route.ts`, `apps/web/src/installable/android-asset-links.ts` et `.test.ts`, `tests/android-app.test.ts`, `e2e/tests/appli-android.spec.ts`.
- Modifiés : `.github/workflows/release.yml` (réécrit), `apps/web/scripts/build-icons.mjs` et `.d.mts` (écran de démarrage ; icônes existantes inchangées, octet pour octet), `apps/web/src/app-icons.test.ts`, `e2e/playwright.config.ts` (empreinte fictive sur le deuxième serveur, tests `@android-linked` ; empreinte vide forcée sur le premier), `render.yaml`, `.env.example`, `docs/deploiement.md`, `CLAUDE.md`, `docs/architecture.md`, cette fiche.

### Comment tester
- `pnpm check` (vert le 19/12 : 94 tests du dépôt dont 15 nouveaux ; `apps/web` 806 ; domain 537 ; db 286 ; i18n 185 ; integrations 130 ; jobs 48 ; build). E2E liés : `E2E_PORT=3691 pnpm --filter @rdv/e2e test:e2e appli-android icones-du-site` (28 réussis).
- Fabrication locale avec une clé jetable : `apps/android/LISEZMOI.md` (atelier 1 min 30 la première fois, fabrication 1 min 15). Vérifier le message « Écran de démarrage remplacé » et les fichiers de sortie.
- `release.yml` : ne peut tourner qu'avec les secrets du porteur (non lancé).

### Points d'attention pour la revue
- **Bubblewrap 1.28.1 : `enableSiteSettingsShortcut` doit rester `true`.** À `false`, l'appli plante au démarrage sur Android 16 (« Component class R.u does not exist » : la classe de « Gérer l'espace » est renommée par la minification). Garde-fou dans `tests/android-app.test.ts`. Conséquence visible : un raccourci « paramètres du site » à l'appui long sur l'icône (texte de Chrome, pas une clé du PO) et le bouton « Gérer l'espace » des réglages de l'appli, qui sert aussi au retrait d'urgence décrit dans `docs/deploiement.md`.
- **Écran d'Android 12+ (icône seule)** : non observé sur l'émulateur Android 16 (le thème de l'appli générée est transparent, Android ne dessine pas son écran) : notre écran apparaît directement. À observer sur le téléphone du porteur.
- **Heure et batterie en blanc sur crème pendant l'écran de démarrage** (une à deux secondes ; foncées dès que la page s'affiche) : vient du code Java généré par Bubblewrap ; non corrigé (il faudrait modifier ce code à chaque fabrication). À trancher par le PO après essai sur le téléphone.
- Barre du haut dans l'appli : crème sur P1 (vu sur l'émulateur) ; couleur du thème dans l'espace du professionnel non vérifiée (pas de connexion sur l'émulateur).
- `release.yml` construit l'atelier Docker à chaque lancement (≈ 1 min 30) : pas de cache, choix volontaire (lancé rarement, à la main).
- Le dossier `essais/006-android` reste en place (jetable, non touché).
- Avertissement `Écran P4 : lecture du lien impossible` dans le journal du build : déjà présent, sans lien avec ce ticket.

### Non vérifié (à faire par le porteur)
- **CA5 et CA6 : non vérifiés sur appareil.** À faire sur le téléphone du porteur après la fusion, une fois sa clé créée, les secrets saisis et `ANDROID_CERT_SHA256` posé chez Render (pas-à-pas : `docs/deploiement.md`, « Procédure pas à pas : appli Android ») : plein écran sans barre d'adresse grâce à la vraie vérification, connexion, agenda (au moins deux thèmes), notifications (ticket 024), visio si 022-z, `fr` et `ar`, liens WhatsApp et Google, retour arrière, mode avion (page hors ligne), police au maximum, TalkBack.
- Le workflow `release.yml` n'a pas tourné (il lui faut les secrets du porteur) : la fabrication qu'il lance est celle essayée sur le poste.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
