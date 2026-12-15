# Ticket 033 — Page de présentation du produit

- **Statut** : en revue
- **Taille** : M
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 039 (mise en page de l'application dans le groupe `(app)`) ; 008 (P1 existe) ; 032-a (identité du produit) ; maquette de la page de présentation validée (téléphone et ordinateur, `fr` et `ar`) ; **nom du produit choisi par le porteur** (titre, logo) ; textes fixés par le PO
- **Besoins** : décision 19.2 (« une page qui représente notre outil, qui est très bien designée ») ; accroche (décision 5, réécrite au vouvoiement) ; périmètre point 7 ; architecture parties 7.0, 11 ; ADR 007
- **Recette PO** : requise (tous les textes, promesses faites sur la page)
- **Branche** : `feature/033-page-de-presentation`

## Besoin (porteur)
« Je pense à avoir une page qui représente notre outil, qui est très bien designée... Ensuite quand un pro crée son compte, il bascule vers la vraie app, en attribuant un thème par défaut (direction A) » (décision 19.2).

## Objectif
À l'adresse du produit, une page soignée, rapide sur téléphone, en français (`/`) et en arabe (`/ar`), présente le produit à un professionnel et l'amène à créer son compte (P1). Elle porte l'identité du produit, jamais un thème de professionnel.

## Critères d'acceptation
- [ ] CA1 : page conforme à la maquette, à `/` (`fr`) et `/ar` (`ar`, de droite à gauche) ; sélecteur de langue qui passe d'une adresse à l'autre ; `data-theme="brand"`.
- [ ] CA1 bis : deux mises en page racines minces, `app/(landing)/layout.tsx` + `page.tsx` (`/`, `fr`) et `app/ar/layout.tsx` + `page.tsx` (`/ar`, `ar`), autour d'un même composant partagé qui reçoit la langue ; chacune appelle `setRequestLocale` en premier, pose `lang`, `dir`, `data-theme="brand"` et ne charge que les polices de l'identité du produit ; métadonnées par `getTranslations({ locale, namespace })` ; `src/i18n/request.ts` prend la langue imposée sans lire ni cookie ni en-tête (sinon comportement inchangé) ; la page d'accueil provisoire de `(app)` est supprimée (ADR 007, complément, point 1).
- [ ] CA2 : action principale « Créer mon compte » → P1. La page est **identique pour tous** (rendue à l'avance) : un professionnel déjà connecté qui suit « Créer mon compte » ou « Se connecter » arrive dans son espace parce que P1 le redirige (ticket 008). La variante « Ouvrir votre espace » de la maquette n'est pas faite (décision ci-dessous).
- [ ] CA2 bis : les liens vers le reste du site (P1, « Mes rendez-vous », confidentialité) passent par `/langue?vers=<langue de la page>&retour=…` : un visiteur venu de `/ar` arrive sur P1 en arabe (test e2e). Le lien de langue mène directement de `/` à `/ar` et inversement. Pas de redirection automatique de `/` selon la langue du navigateur.
- [ ] CA3 : la page présente l'outil lui-même, avec ce qui est dans le périmètre de `CLAUDE.md` : lien à partager, réservation, rappel WhatsApp avec « je confirme / j'annule », visio ; **aucun prix, aucun témoignage, aucun chiffre inventé** ; aucune promesse de paiement, d'annuaire ou de fonction propre à un métier.
- [ ] CA3 bis : **aucune mention des thèmes** (précision du porteur du 2026-12-14) : ni vitrine des trois thèmes, ni phrase sur le thème attribué à l'inscription ; test automatique qui vérifie l'absence des noms des thèmes et des clés `proTheme.*` sur la page, en `fr` et `ar`.
- [ ] CA4 : page rendue à l'avance (statique), sans donnée de professionnel ni de client, **prouvé par un test** qui échoue si `/` ou `/ar` deviennent rendues à la demande (lecture du résultat de `next build`, moyen au choix du développeur) ; liens vers la page de confidentialité (ticket 037, lien ajouté par lui si cette page arrive après).
- [ ] CA5 : légèreté : JavaScript initial ≤ 100 Ko compressé ; affichage principal ≤ 2,5 s en réseau mobile lent simulé ; polices dans le budget de l'ADR 007 ; aucune vidéo ; images dimensionnées, au format moderne, chargées en différé hors du premier écran ; mesure Lighthouse ajoutée à la CI.
- [ ] CA6 : référencement : titre et description par langue ; `canonical` et `hreflang` (`fr`, `ar`, `x-default`) ; image d'aperçu du produit (identité du produit) ; `sitemap.xml` et `robots.txt` servis **en production seulement** (la recette reste interdite aux moteurs, ticket 005) ; `/pro/…`, `/rdv/…`, `/visio/…`, `/mes-rendez-vous`, `/langue` jamais indexés ; règle pour les pages `/{slug}` appliquée selon la décision du PO ci-dessous.
- [ ] CA7 : tant que cette page n'est pas fusionnée, `/` redirige vers P1 (ticket 008) ; après, `/` est la page de présentation et P1 reste à `/pro/connexion`.
- [ ] CA8 : accessibilité : titres hiérarchisés, contrastes de l'identité du produit, navigation au clavier, police à 200 % sans texte coupé ; contrôle axe sans violation critique ou sérieuse.
- [ ] CA9 : tests automatiques (Playwright Chromium et WebKit, `fr` et `ar`, téléphone et ordinateur, balises de référencement, redirection avant et après) ; suite complète verte ; captures validées par le porteur ; essai sur son téléphone en recette.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Identité du produit (pas de thème de professionnel) : vérifiée une fois, avec le test « pas de thème de professionnel » (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : 320, 360 px ; 1280, 1440 px
- [x] Hors ligne / réseau lent
- [ ] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : titres longs en arabe
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : professionnel qui ouvre le lien sur son téléphone, puis revient sur son ordinateur
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `landing.meta.title` / `landing.meta.description` | à fixer par le PO (fr, ar ; dépend du nom du produit) | ☐ |
| `landing.hero.title` (accroche au vouvoiement) / `landing.hero.subtitle` | à fixer par le PO | ☐ |
| `landing.cta.createAccount` / `landing.cta.openSpace` | à fixer par le PO | ☐ |
| `landing.section.*` (blocs de présentation, fixés avec la maquette) | à fixer par le PO | ☐ |
| `landing.footer.privacy` / `landing.footer.language` | à fixer par le PO | ☐ |

## Hors périmètre
- Prix, abonnement, paiement ; témoignages ; chiffres d'usage ou de résultats ; blog ; formulaire de contact (non prévus).
- **Les thèmes** : jamais présentés ni évoqués sur cette page ; ils n'apparaissent que dans l'espace du professionnel, au menu « Thème » (ticket 032-z). Le thème A est attribué d'office à la création du compte, sans écran ni texte qui l'annonce.
- Annuaire ou recherche de professionnels (« Ce que le produit ne fait pas », point 3).
- Sous-domaine ou nom de domaine propre au professionnel (partie 13.4).
- Achat du nom de domaine et mise en production (ticket 028).

## Questions au porteur
Aucune (il choisit le nom du produit et valide la maquette avec le designer).

## Décisions
- 2026-12-14, architecte : adresses `/` et `/ar` (Google recommande une adresse par langue) ; page statique ; budget identique à C1 (ADR 007).
- 2026-12-14, porteur (rapporté par le chef de projet), en voyant un brouillon du designer : « faut pas parler de theme sur la page ! » → CA3, CA3 bis et « Hors périmètre ».
- 2026-12-14, architecte : indexation des pages `/{slug}` des professionnels par les moteurs de recherche **à trancher par le PO** avant le développement ; proposition : non indexées en V1 (chaque professionnel amène ses clients par son lien ; moins d'exposition pour les métiers sensibles).
- 2026-12-14, architecte (après la revue + QA du ticket 007 ; détail : ADR 007, « Complément du 2026-12-14 », point 1) :
  - **Rendu à l'avance** : plusieurs mises en page racines. Le reste du site garde la sienne, langue par cookie, dans le groupe `(app)` (déplacement fait par le ticket 039) ; `/` et `/ar` ont chacune une mise en page racine mince qui fixe sa langue (`setRequestLocale`). Rejeté : un segment `[locale]` à la racine, qui entrerait en conflit avec les pages des professionnels `/{slug}` (étape 4).
  - **Professionnel connecté** : page identique pour tous ; P1 redirige un professionnel connecté vers son espace. La variante d'en-tête « Ouvrir votre espace » (maquette, planche 4a) n'est **pas** retenue en V1 : il faudrait du JavaScript qui interroge le serveur ou une page rendue à la demande. La clé `landing.cta.openSpace` n'est donc pas utilisée.
  - **« Mes rendez-vous »** : lien affiché seulement quand le compte client est visible (`CLIENT_ACCOUNT_VISIBLE`, lu à la construction ; ticket 027-z) ; il mène à `/mes-rendez-vous`, qui conduit à C6 sans session (ticket 027-b).
  - **Langue** : les liens vers le reste du site passent par `/langue` avec la langue de la page ; pas de redirection automatique de `/` (Google la déconseille, et la page ne serait plus rendue à l'avance). Le PO peut rouvrir ce dernier point.

## Réalisation (développeur, 15/12/2026)

Page de présentation à `/` (français) et `/ar` (arabe), conforme à la maquette, rendue à l'avance, identité du produit « Carnet ». `/` ne redirige plus vers P1 (CA7) ; P1 reste à `/pro/connexion`.

- **Mises en page racines** (CA1 bis) : `app/(landing)/layout.tsx` + `page.tsx` et `app/ar/layout.tsx` + `page.tsx`, minces, autour de `LandingRoot` (`lang`, `dir`, `ThemeScope theme="brand"`, une seule police : Fraunces en `fr`, Noto Naskh Arabic en `ar`) et de `LandingPage` ; `setRequestLocale` appelé en premier dans chaque mise en page et page ; métadonnées par `getTranslations({ locale, namespace })`. La page provisoire `app/(app)/page.tsx` est supprimée.
- **`src/i18n/request.ts`** : langue imposée d'abord (`locale`, puis `requestLocale`, fonction `imposedLocale` testée) ; sans elle, cookie puis navigateur, comme avant.
- **Liens** (CA2, CA2 bis) : « Créer votre compte » (haut et bas) et « Se connecter » → `/langue?vers=<langue de la page>&retour=/pro/connexion` ; lien de langue direct `/` ↔ `/ar` (`lang`, `hreflang`) ; aucune redirection selon le navigateur ou le cookie.
- **Contenu** (CA3, CA3 bis) : textes de la maquette (espace de noms `landing`, `packages/i18n/src/messages/{fr,ar}/landing.json`) ; exemples (page de réservation et rappels) en HTML et CSS, `role="img"` décrits ; ni thèmes, ni prix, ni paiement (test automatique en `fr` et `ar`, avec les noms des thèmes en arabe et `proTheme`).
- **Logo** : symbole de la proposition 3 « Le jour entouré » (dessin de la planche `identite/logo.html`) + nom en police des titres ; en-tête arabe avec « روندو » (décision 29) ; lien « Rendo, accueil ».
- **Référencement** (CA6) : titre, description, canonique, `hreflang` fr / ar / x-default, Open Graph, image d'aperçu 1200 × 630 (symbole crème sur prune, `opengraph-image.tsx`, dessinée à la construction). Deux réglages d'environnement : `SITE_URL` (adresse publique ; à défaut `RENDER_EXTERNAL_URL`, puis le poste local) et `SEARCH_INDEXING=1` (production seulement). Sans `SEARCH_INDEXING` : `noindex, nofollow`, `/robots.txt` « tout interdit », `/sitemap.xml` 404. Avec : `robots.txt` interdit `/pro`, `/pro/`, `/rdv/`, `/visio/`, `/mes-rendez-vous`, `/langue`, `/api/`, `/exemples/` et annonce le plan du site (`/` et `/ar`).
- **Pages `/{slug}`** : rien de nouveau, elles gardent le `noindex` de la mise en page `(app)` (proposition « non indexées en V1 » appliquée de fait ; décision du PO toujours à écrire dans ce ticket).

Mesures (Chromium téléphone, site construit) : polices 17,7 Ko (`fr`) et 67,1 Ko (`ar`), une seule famille ; affichage principal 924 ms (`fr`) et 972 ms (`ar`) en réseau mobile lent simulé (150 ms, 1,6 Mbit/s, processeur ÷ 4) ; **JavaScript 134,4 Ko compressés** (voir points d'attention) ; aucune image ni vidéo téléchargée.

### Fichiers modifiés
- Nouveaux : `apps/web/src/app/(landing)/{layout,page,opengraph-image}.tsx`, `apps/web/src/app/ar/{layout,page,opengraph-image}.tsx`, `apps/web/src/app/robots.txt/route.ts`, `apps/web/src/app/sitemap.xml/route.ts`, `apps/web/src/landing/` (`landing-page.tsx`, `landing-root.tsx`, `landing-metadata.ts`, `logo-symbol.tsx`, `preview-image.tsx`, `site-links.ts` + test), `apps/web/src/seo/site.ts` + test, `apps/web/src/i18n/imposed-locale.ts` + test, `apps/web/src/styles/themes/brand-image.ts` + test, `packages/i18n/src/messages/{fr,ar}/landing.json`, `e2e/tests/presentation.spec.ts`, `e2e/tests/captures-presentation.spec.ts`.
- Modifiés : `apps/web/src/i18n/request.ts`, `apps/web/src/components/ui/icons.tsx` (icônes lien, message, visio, lieu, personne, agenda, liste, globe), `packages/i18n/src/messages/index.ts`, `e2e/tests/home.spec.ts` et `e2e/tests/pro-connexion.spec.ts` (plus de renvoi de `/` vers P1).
- Supprimé : `apps/web/src/app/(app)/page.tsx`.

### Comment tester
- `pnpm check` puis `pnpm test:e2e` (ici avec `E2E_PORT=3200`) : 510 tests unitaires et d'intégration verts ; e2e 420 réussis, 112 sautés (mesures limitées à un navigateur, captures).
- Preuve du rendu à l'avance : `presentation.spec.ts`, « rendue à l'avance (CA4) » : lit `apps/web/.next/prerender-manifest.json` (`/` et `/ar` présents, P1 absent) et vérifie `x-nextjs-cache: HIT`.
- À la main : `pnpm build` puis `pnpm --filter @rdv/web start`, ouvrir `/` et `/ar`, suivre « Créer votre compte » depuis `/ar` (P1 en arabe).
- Captures : `CAPTURES_DIR=<dossier> pnpm exec playwright test captures-presentation --project chromium-phone --project chromium-desktop` depuis `e2e/` (faites dans `docs/captures/033/`, non versionné : fr et ar, téléphone et ordinateur, 320 px à 200 %).

### Points d'attention pour la revue
1. **Budget JavaScript non tenu (CA5)** : 134,4 Ko compressés pour 100 Ko. La page n'a **aucun** composant client : c'est le socle de Next.js 16 et React 19 (amorçage du routeur et React), le même sur toutes les pages ; les polyfills (`nomodule`) ne sont pas téléchargés par un navigateur récent. Le même budget vaut pour C1 (ticket 014) : **décision de l'architecte nécessaire** (relever le budget, ou une autre façon de servir ces pages). Le test strict est gardé et marqué `test.fail` : il doit échouer tant que le budget n'est pas tenu, et Playwright signalera le jour où il passe. L'affichage principal, lui, est sous 1 s en réseau lent.
2. **Lighthouse en CI non ajouté** : ce serait une nouvelle dépendance (et du travail sur `.github/`, rôle du devops ; ticket 031 le prévoit). À la place, mesures Playwright dans le job e2e de la CI : JavaScript, polices, images et vidéos, affichage principal en réseau lent simulé (réglages de Lighthouse mobile).
3. **Textes** : ceux de la maquette, **à fixer par le PO** (case « Relu PO » non cochée). « Créer **votre** compte » (planche validée, vouvoiement) et non « Créer mon compte » du ticket : le PO tranche (maquette, partie 10). Nom arabe « روندو » dans l'en-tête (décision 29, relecture par des locuteurs natifs à faire). Clés ajoutées par rapport au tableau : `landing.logo.*`, `landing.nav.label`, `landing.example.page.*`, `landing.section.clients.exampleAlt`, `landing.meta.imageAlt`. Le lien de langue reprend `common.language.*` (pas de `landing.footer.language`).
4. **Non faits, par décision du ticket** : lien « Mes rendez-vous » (attend `CLIENT_ACCOUNT_VISIBLE`, ticket 027-z) ; lien « Confidentialité » (ajouté par le ticket 037) ; variante « Ouvrir votre espace » (clé `landing.cta.openSpace` non créée).
5. **Illustration aux couleurs d'Argile** : comme la maquette, la page d'exemple porte `data-theme="clay"`, **à l'intérieur** de l'illustration `role="img"` seulement, avec la police de la page (sinon Cairo serait téléchargé). Un test vérifie que la page est en `brand` et que ce seul autre jeu est dans l'illustration. Si la revue préfère une illustration aux couleurs du produit, c'est une ligne. L'illustration est en tailles fixes (comme une image) : elle ne grandit pas avec la police agrandie, sinon elle se déchirait à 320 px.
6. **Logo provisoire** : dessin de la planche, nom en police et non en tracés (critère 2 de `logo.md`) ; l'image d'aperçu n'a que le symbole (le nom viendra avec les fichiers définitifs du designer).
7. **Production (ticket 028)** : poser `SITE_URL=https://rendo.ma` et `SEARCH_INDEXING=1`. Disponibilité de `RENDER_EXTERNAL_URL` pendant la construction chez Render **[NON VÉRIFIÉ]** (sans lui, la recette prend `http://localhost:3000` pour les adresses absolues ; sans effet sur l'indexation, interdite).
8. **Mots à refuser comme lien de professionnel** (ticket 009) : ajouter `robots.txt`, `sitemap.xml` et `opengraph-image` à `ar`, `langue`…
9. `requestLocale` lit l'en-tête `X-NEXT-INTL-LOCALE` sur les pages du groupe `(app)` (comportement de next-intl) : une requête fabriquée peut y choisir la langue, valeur validée (`fr` / `ar`) ; sans conséquence.
10. **Non vérifié** : essai sur le téléphone du porteur, lecteur d'écran réel, mode sombre forcé par le téléphone, iPhone (WebKit seulement en automatique), Firefox. Test clavier fait dans Chromium (Safari ne met pas le focus sur les liens avec Tab par défaut).

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
