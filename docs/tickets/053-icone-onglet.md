# Ticket 053 — Icône Rendo dans l'onglet du navigateur

- **Statut** : en revue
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

## Revue + QA

## PR
