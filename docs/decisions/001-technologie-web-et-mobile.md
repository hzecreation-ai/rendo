# ADR 001 — Technologie pour le web et le mobile

- **Statut** : accepté (2026-12-14, par le porteur : « Je valide tout »)
- **Besoins** : périmètre points 1 à 7 (`CLAUDE.md`), surtout le point 7 « en français et en arabe, sur le web et en appli mobile » ; trois règles de conception ; contexte d'usage (décision 15.2) ; accessibilité « courante » (décision 15.8). ADR liées : 002, 003, 005.
- **Ticket** : 001 (squelette du projet + CI), après validation.

## Contexte
Deux publics : le **client**, surtout sur téléphone, arrive par un lien WhatsApp ou Instagram et réserve dans son navigateur sans rien installer, iPhone compris ; le **professionnel**, surtout sur ordinateur, et sur une appli mobile hors du bureau. Le porteur veut les deux « aussi soignés l'un que l'autre ». Contraintes : réseau mobile parfois faible, aperçu du lien quand on le colle dans WhatsApp, visio dans le navigateur, arabe de droite à gauche, accessibilité courante, notifications au professionnel, tests automatiques, et une équipe d'agents sans mémoire. Le poste du porteur est sous Windows, sans Mac. Une autre appli du porteur, en Android natif (Kotlin, Compose), n'a pas de serveur.

Documentation vérifiée le 2026-12-14 :
- Flutter, FAQ web : le web Flutter « n'est pas adapté aux sites statiques au contenu textuel » et ne se prête pas bien à l'indexation ; usages conseillés : PWA, applis d'une page, applis mobiles existantes — https://docs.flutter.dev/platform-integration/web/faq
- Compose Multiplatform : iOS « Stable », web (Kotlin/Wasm) « Beta » — https://kotlinlang.org/docs/multiplatform/supported-platforms.html
- Expo Router : rendu statique ; pour un rendu à chaque requête (une page par professionnel avec son aperçu), sortie `server` ; `generateMetadata()` depuis le SDK 58 ; Expo 58.1.3 — https://docs.expo.dev/router/web/static-rendering/
- Trusted Web Activity : publier son propre site (PWA) comme appli Android, affiché par Chrome en plein écran, lien prouvé par Digital Asset Links ; outil Bubblewrap (1.28.1) — https://developer.chrome.com/docs/android/trusted-web-activity , https://registry.npmjs.org/@bubblewrap/cli/latest
- Web Push sur iPhone : iOS/iPadOS 16.4 et plus, seulement pour un site ajouté à l'écran d'accueil, demande déclenchée par un geste — https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
- App Store, règle 4.2 : l'appli doit aller « au-delà d'un site web reconditionné » — https://developer.apple.com/app-store/review/guidelines/
- Apple Developer Program : 99 USD par an ; organisation : D-U-N-S, site web — https://developer.apple.com/programs/enroll/
- Google Play : 25 USD une fois ; compte personnel créé après le 2023-11-13 : test fermé de 12 testeurs pendant 14 jours — https://support.google.com/googleplay/android-developer/answer/6112435 , https://support.google.com/googleplay/android-developer/answer/14151465
- Parts de marché au Maroc, novembre 2026 : Android 77,82 %, iOS 22,16 % — https://gs.statcounter.com/os-market-share/mobile/morocco
- GitHub Actions : machine macOS 0,062 USD la minute (pour fabriquer une appli iPhone sans Mac) — https://docs.github.com/en/billing/reference/actions-runner-pricing
- Versions : Next.js 16.5.1, React 19.3.1, next-intl 4.17.3, Tailwind CSS 4.3.5 (registre npm).

## Options
1. **Flutter partout (web, Android, iPhone)** : une base de code, en Dart, déjà installé. **Rejetée** : la page de réservation, écran le plus important pour le client, serait lourde à charger sur réseau mobile, sans aperçu de lien natif (il faudrait un second serveur pour les balises), avec une accessibilité web moins bonne (lecteur d'écran, police agrandie). La documentation Flutter elle-même déconseille ce type de page.
2. **React Native avec Expo (web, Android, iPhone)** : une base de code, kits de visio disponibles, fabrication iPhone possible dans le cloud d'Expo. **Rejetée** : le web passe par une couche d'adaptation (react-native-web) moins légère et moins accessible que du HTML ; la bascule français ↔ arabe (droite à gauche) est délicate sur mobile ; plus de pièces à maintenir pour un gain (appli iPhone native) que le porteur n'a pas encore demandé.
3. **Kotlin Multiplatform + Compose** : proche de l'autre appli du porteur, en Android natif. **Rejetée** : web encore en bêta, et un Mac est obligatoire pour iPhone.
4. **Web pour le client + appli Android native (Kotlin) pour le professionnel**, comme l'autre appli du porteur. **Rejetée** : deux bases de code et deux interfaces pour le professionnel (ordinateur et téléphone), donc deux fois le travail et deux fois les défauts.
5. **Application web Next.js soignée, installable (PWA), publiée sur le Play Store en Trusted Web Activity** ; sur iPhone, le professionnel ajoute le site à son écran d'accueil. **Retenue** : une seule base de code et une seule interface, rendu côté serveur (page légère, aperçu du lien natif par page), HTML accessible, droite à gauche natif du web, tous les kits de visio web disponibles, tests automatiques très outillés (Playwright teste aussi le moteur de Safari), aucune dépendance à un Mac.
6. **Variante de 5 avec Capacitor** (le site emballé dans une appli native) : nécessaire seulement pour l'App Store. **Gardée en réserve** pour le jour où le porteur voudra l'App Store (Mac ou machine macOS dans le cloud, compte Apple, fonctions natives à ajouter pour passer la règle 4.2).

## Décision
- Une application **Next.js 16 (App Router)**, **React 19**, **TypeScript**, rendu côté serveur, styles **Tailwind CSS 4** avec propriétés logiques (marges « début / fin » plutôt que « gauche / droite ») pour l'arabe.
- **PWA** : manifeste, icônes, service worker minimal (notifications et page « hors ligne »). Aucune donnée métier hors ligne.
- **Android** : Trusted Web Activity générée par **Bubblewrap** dans `apps/android`, publiée par le porteur sur le Play Store. Le site sert `/.well-known/assetlinks.json`.
- **iPhone** : pas d'App Store en V1 (question 2 de l'architecture) ; site ajouté à l'écran d'accueil.
- **Langues** : next-intl, messages ICU, `fr` et `ar` ; `<html lang dir>` posé par le serveur.
- **Budget de la page de réservation** : JavaScript initial ≤ 100 Ko compressé, affichage principal ≤ 2,5 s en réseau mobile lent simulé. *Corrigé le 2026-12-15 (ADR 007, complément 2)* : JavaScript initial ≤ 180 Ko pour C1 et ≤ 150 Ko pour la page de présentation, le socle de Next.js 16 et React 19 pesant à lui seul 134,4 Ko ; l'affichage principal ≤ 2,5 s ne change pas.
- Interdits : pas de seconde base de code d'interface ; pas de bibliothèque d'interface qui force la gauche / droite physique.

## Choix du porteur
Questions 1 (technologie) et 2 (iPhone) de `docs/architecture.md`, partie 13.

**Réponse du porteur (2026-12-14)** : « Je valide tout ». Question 1 : oui, un seul site web qui sert aussi d'appli Android sur le Play Store. Question 2 : pas d'App Store en V1 ; le professionnel sur iPhone ajoute le site à son écran d'accueil. Noté aussi dans `docs/decisions.md` (décision 17).

## Conséquences
- \+ Une seule base de code pour le client, le professionnel, l'ordinateur et le téléphone.
- \+ La page la plus importante (réservation depuis WhatsApp) est la plus légère possible.
- \+ Aucune dépendance au Mac.
- − L'appli Android n'est « que » le site : pas de fonction propre au téléphone (sans objet pour le périmètre actuel).
- − Sur iPhone, les notifications exigent d'ajouter le site à l'écran d'accueil ; pas de présence sur l'App Store.
- − Les notifications dans l'appli Play Store (délégation de notifications de la TWA) sont à prouver par un petit ticket d'essai.
- Garde-fou : Lighthouse en CI sur la page de réservation (budget ci-dessus) ; tests Playwright en Chromium et WebKit, en fr et en ar, formats téléphone et ordinateur.
