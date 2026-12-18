# Ticket 053 — Icône Rendo dans l'onglet du navigateur

- **Statut** : terminé — fusionné dans develop (18/12/2026, PR #86)
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : logo validé (décision 29, `docs/design/logo.md`, proposition 3 « Le jour entouré ») ; `apps/web/src/components/product-logo.tsx`
- **Besoins** : identité du produit (décisions 22 et 29)
- **Recette PO** : non requise (captures validées par le porteur)
- **Branche** : `fix/053-icone-onglet`

## Besoin (porteur)
2026-12-18 : « n'oublie pas de rajouter l'icone rendo sur l'app web pour qu'elle apparaisse sur la fenetre ouverte ! c'est petit ». Aujourd'hui, l'onglet du navigateur montre une icône vide.

## Objectif
L'icône de Rendo (symbole seul, jamais aux couleurs d'un thème) apparaît dans l'onglet du navigateur sur toutes les pages, et sur l'écran d'accueil d'un iPhone si on y ajoute le site.

## Critères d'acceptation
- CA1 : petite icône d'onglet d'après `docs/design/logo.md` (« Petite icône d'onglet : SVG, plus 32 et 16 px, dessin simplifié, sur son petit carré crème »), servie par les conventions de fichiers de Next.js (`app/icon.svg`, `app/favicon.ico` ou équivalent), sur toutes les pages (présentation, connexion, espace du pro, page publique d'un pro, pages du client), en fr et en ar.
- CA2 : icône d'écran d'accueil d'iPhone 180 × 180 (fond plein prune, sans transparence).
- CA3 : `/favicon.ico` et les adresses d'icônes répondent sans passer par la page d'un professionnel `[slug]` et sans requête à la base (voir la note du ticket 032-b).
- CA4 : l'icône ne change pas avec le thème du professionnel.
- CA5 : test e2e : chaque page type déclare l'icône et son adresse répond 200 avec le bon type.
- Hors périmètre : icônes de l'appli Android et du site installable (ticket 025).

## Réalisation
Fait le 2026-12-18.

- **Fichiers servis par les conventions de Next.js**, dans `apps/web/src/app/` (au-dessus des trois mises en page racines, donc sur toutes les pages, y compris « introuvable ») :
  - `icon.svg` : dessin simplifié (trait 7 au lieu de 5, point de rayon 8 au lieu de 5,5, dans le carré de 64), prune `#5B2A63` sur petit carré crème `#F6F1E9` arrondi ;
  - `favicon.ico` : deux PNG, 16 px (trait encore plus épais, 8, point 8,5) et 32 px ;
  - `apple-icon.png` : 180 × 180, fond plein prune sans coin arrondi ni transparence, trait crème, dessin d'origine avec de la marge.
  Next.js ajoute seul `<link rel="icon">` (ico et svg) et `<link rel="apple-touch-icon">` à chaque page.
- **Script** `apps/web/scripts/build-icons.mjs` (+ types `build-icons.d.mts`) : refait les trois fichiers depuis le tracé de `landing/logo-symbol.tsx` (`node scripts/build-icons.mjs` depuis `apps/web`). Les PNG sont dessinés par `next/og`, déjà présent avec Next.js : **aucune nouvelle dépendance**. Les fichiers produits sont versionnés ; le site ne les calcule pas.
- **CA3** : les trois adresses sont des fichiers statiques (`○` au build), servis avant `[slug]`, sans requête à la base. `/favicon.ico` ne passe plus par la page « introuvable » : retiré du test de `adresse-inconnue.spec.ts` (remplacé par `/apple-touch-icon.png`, adresse que Safari sonde, qui reste « introuvable » sans base). `icon`, `apple-icon` et `favicon.ico` étaient déjà des mots réservés (`slug.ts`).
- **CA4** : couleurs écrites dans les fichiers, aucune variable de thème.
- **Tests** : `apps/web/src/app-icons.test.ts` (5 tests : `icon.svg` identique au script, couleurs, ico 16 + 32 PNG, 180 × 180, assemblage du `.ico`) ; `e2e/tests/icones-du-site.spec.ts` (CA5 : les trois adresses répondent 200 avec `image/svg+xml`, `image/x-icon`, `image/png` ; présentation, connexion, page publique d'un pro en Nuit et safran, rendez-vous du client C4, « introuvable », en fr et en ar ; espace du pro en Argile et en Encre : `/pro`, `/pro/clients`, `/pro/reglages`). `e2e/tests/captures-053.spec.ts` : captures sur demande.

**Comment tester** : `pnpm dev`, ouvrir `/`, `/ar`, `/pro` : l'icône est dans l'onglet. Sur iPhone, « Sur l'écran d'accueil » : carré prune, trait crème.

**Captures** (`docs/captures/053/`, non versionné) : `icones-agrandies.png` (16, 32 et 180 px, agrandies et à taille réelle), `onglet-presentation.png`, `onglet-presentation-ar.png`, `onglet-agenda-pro.png`.

**Points d'attention pour la revue** :
- La barre d'onglets des captures est **reconstituée** (icône et titre réellement déclarés par la page) : un navigateur sans fenêtre n'a pas d'onglet, et Chromium avec fenêtre n'a pas pu être lancé dans l'environnement de l'agent. **Non vérifié dans un vrai onglet ni sur appareil** (ordinateur du porteur, iPhone).
- À 16 px, la boucle et le point restent lisibles, mais le croisement en haut à droite est petit (logo.md signalait le risque « cible ») : à juger sur un vrai écran.
- Icônes Android et site installable : hors périmètre (ticket 025).

## Revue + QA (18/12/2026)

**Verdict : vert**. Les cinq critères sont tenus ; icônes statiques, conformes à logo.md, identiques à ce que produit le script, sans dépendance ajoutée.

### Suite complète
- `pnpm install --frozen-lockfile` puis `pnpm check` : vert (format, lint, types, build). Tests unitaires et d'intégration : web 716, domain 529, db 269, i18n 165, integrations 130, jobs 40, e2e (vitest) 71 ; 0 échec.
- e2e liés (`E2E_PORT=3621`, 4 projets) : `icones-du-site.spec.ts` et `adresse-inconnue.spec.ts` : 88 réussis, 8 sautés (prévus par le fichier), 0 échec.

### Critères d'acceptation
- CA1 : ✅ `icon.svg` (dessin simplifié, carré crème arrondi) et `favicon.ico` (16 + 32) déclarés sur présentation, connexion, espace du pro (`/pro`, `/pro/clients`, `/pro/reglages`), page publique, rendez-vous du client, « introuvable », en fr et en ar (e2e).
- CA2 : ✅ `apple-icon.png` 180 × 180 ; PNG décodé par la QA : opaque partout (alpha 255), fond `#5B2A63`, trait `#F6F1E9`.
- CA3 : ✅ les trois adresses sont statiques au build (`○ /icon.svg`, `○ /apple-icon.png`, `favicon.ico` prérendu dans `.next/server/app`), servies avant `[slug]` ; `proxy.ts` ne les couvre pas (`matcher` limité à `/pro`, `/rdv`, `/visio`) ; `favicon.ico`, `icon`, `apple-icon` restent des mots réservés (`slug.ts`).
- CA4 : ✅ couleurs écrites en dur, ni `var(` ni `currentColor` (unitaire) ; même déclaration en Argile, Encre et Nuit et safran (e2e).
- CA5 : ✅ `icones-du-site.spec.ts` : 200 et types `image/svg+xml`, `image/x-icon`, `image/png`.

### Autres points vérifiés
- Couleurs conformes à `docs/design/logo.md` (prune `#5B2A63`, crème `#F6F1E9`, petit carré crème aux petites tailles, fond plein pour l'iPhone) ; tracé et point repris à l'identique de `landing/logo-symbol.tsx`.
- Fichiers générés : `node scripts/build-icons.mjs` relancé dans le worktree QA → `git status` vide, octets identiques.
- Aucune dépendance ajoutée (`package.json` et `pnpm-lock.yaml` inchangés) ; PNG dessinés par `next/og`.
- `adresse-inconnue.spec.ts` : intention gardée (adresse d'un niveau qui ne peut pas être un lien → « introuvable » à l'identité du produit, sans base) ; `/favicon.ico` remplacé par `/apple-touch-icon.png`, qui contient aussi un point et reste refusé par la forme.

### Conditions de vérification
- fr et ar : ✅ ; trois thèmes : ✅ ; Chromium et WebKit, téléphone et ordinateur : ✅ (4 projets e2e). Police agrandie, hors ligne, états vide/erreur : sans objet (aucun texte ni écran ajouté).

### Revue de code
Bloquant :
- (aucun)
Important :
- (aucun)
Mineur :
- `apps/web/src/app-icons.test.ts` : le test de CA2 vérifie le SVG source, pas l'opacité du PNG produit, et les PNG ne sont pas comparés au script en CI (rendu de `next/og`). Contrôlé à la main par la QA ; acceptable.
- À 16 px, le croisement du trait en haut à droite se perd presque (capture `icones-agrandies.png`) : l'icône peut rappeler une cible, risque déjà signalé par logo.md. À juger par le porteur sur un vrai onglet.

### Petites corrections faites par la QA (commit séparé)
- `apps/web/scripts/build-icons.mjs` : le commentaire citait `icons.test.ts` au lieu de `src/app-icons.test.ts`.

### Tests ajoutés par la QA
- Aucun ; cas de test notés dans `docs/tests.md` (7.40).

### Contre-épreuves
- `icon.svg` : `stroke-width="7"` → `"5"` → le test unitaire « icon.svg est le dessin simplifié du script » échoue ; annulé, `git diff` vide.
- `apple-icon.png` supprimé, site reconstruit → les 5 tests de `icones-du-site.spec.ts` (chromium-desktop) échouent ; fichier restauré, `git diff` vide.

### Non vérifié
- Vrai onglet de navigateur (les captures ont une barre d'onglets reconstituée), onglet sombre, ordinateur du porteur.
- Écran d'accueil d'un iPhone réel. **Non vérifié sur appareil.**

## PR
