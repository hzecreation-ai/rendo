# Ticket 032-b — Le thème suit le professionnel : son espace et les pages de ses clients

- **Statut** : terminé — fusionné dans develop (2026-12-15, PR #19)
- **Taille** : M (S jusqu'au 2026-12-15 ; voir « Décisions »)
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : 032
- **Dépendances** : 002, 008, 032-a
- **Besoins** : décision 19.1 (le thème habille tout l'espace du professionnel et les pages de ses clients) et 19.2 (identité du produit ailleurs, thème A par défaut) ; architecture parties 5.2, 7 ; ADR 007
- **Recette PO** : requise pour les textes de la page « introuvable » seulement (CA9, ajouté le 2026-12-15)
- **Branche** : `feature/032-b-theme-du-professionnel`

## Besoin (porteur)
« Et ce thème est appliqué aussi à ses clients ! » ; « quand un pro crée son compte, il bascule vers la vraie app, en attribuant un thème par défaut (direction A) » (décision 19).

## Objectif
Chaque page sait sous quel jeu s'afficher, sans que les écrans aient à s'en occuper : l'espace du professionnel prend son thème ; les pages vues par ses clients prennent le thème du professionnel concerné ; les autres pages prennent l'identité du produit. Les écrans construits ensuite héritent de ce réglage.

## Critères d'acceptation
- [x] CA1 : fonction serveur unique qui donne le jeu d'une page : thème du professionnel connecté (espace `/pro/…` à partir de P2) ; thème du professionnel du lien (`/{slug}` et ses sous-pages) ; thème du professionnel du rendez-vous (`/rdv/{jeton}`, `/visio/{jeton}`) ; `brand` sinon. Testée pour chaque cas.
- [x] CA2 : mises en page Next.js de chaque groupe de pages créées ici avec `ThemeScope` (032-a) : espace du professionnel, pages du lien, pages du rendez-vous, pages du produit ; un écran ajouté plus tard dans un groupe prend son jeu sans code de plus.
- [x] CA3 : P1 (`/pro/connexion`), pages « introuvable » et « lien expiré » : identité du produit ; un professionnel inconnu ou un jeton invalide ne révèle aucun thème.
- [x] CA4 : nouveau compte : `CLAY` (A) dès P2, sans action du professionnel.
- [x] CA5 : le thème est lu avec le reste du profil, sans requête de plus par page ; la page du lien reste dans son budget de performance (partie 11).
- [x] CA6 : jeu de démonstration (`pnpm db:seed`) : **un professionnel fictif par thème** (A, B, C), utilisés par les tests de bout en bout et les captures.
- [x] CA7 : test « pages du produit sans thème de professionnel » : P1 et les pages communes portent `data-theme="brand"`, quelle que soit la session.
- [x] CA9 : **page « introuvable »** à l'identité du produit, un seul composant pour deux cas :
  - `app/(app)/not-found.tsx` (appelé par `notFound()` dans une page : lien de professionnel inconnu ou en cours de suppression, page masquée) : langue du visiteur (cookie), comme le reste de `(app)` ;
  - `app/global-not-found.tsx` (adresse qui ne correspond à rien) : remplace le contenu provisoire du ticket 039 ; **plus aucun import d'un chemin interne de Next.js** (`next/dist/…`). Cette page est générée à l'avance et ne peut pas lire le cookie : elle affiche son texte **dans les deux langues**, français puis arabe (bloc `lang="ar" dir="rtl"`), avec un lien vers l'accueil.
  - Statut 404 et `noindex` dans les deux cas ; test e2e de chaque cas, `fr` et `ar` (le test `adresse-inconnue` du 039 est adapté) ; axe sans violation critique ou sérieuse.
- [x] CA10 : **nom de l'autre langue en police du système** : variable commune `--font-system` définie une fois dans `common.css` (pile `system-ui, "Segoe UI", Tahoma, "Noto Sans Arabic", Arial, sans-serif`, la même que la police de secours), utilisée par le libellé du lien de langue dans les quatre jeux ; ce n'est pas un jeton de thème (la liste de `themes.md` partie 3 ne change pas). Même taille, graisse, couleur, soulignement et zone de 48 px qu'avant ; `lang` et `hreflang` inchangés. Tests : police calculée du libellé = pile du système (« العربية » en `fr`, « Français » en `ar`, quatre jeux) ; sur une page en français, Argile et Nuit et safran ne téléchargent **qu'un fichier de police** (aucun fichier arabe) ; 320 px à 200 % sans texte coupé ; captures avant / après du lien en Argile et Nuit et safran, en français, montrées au porteur avec une ligne d'explication (avis du designer, `docs/revues/2026-12-15-032a-points-visuels-designer.md`).
- [x] CA11 : **composant de chargement commun** (`components/ui/`) : icône et texte (`common.loading`) qui passe à la ligne entre les mots sans laisser les points de suspension seuls sur une ligne ; utilisé par la page d'exemple à la place du motif recopié ; e2e à 320 px / 200 % dans la police la plus large (Nuit et safran), `fr` et `ar`. Les écrans suivants l'utilisent au lieu de recopier le motif.
- [x] CA12 : **fond de la page** : en tirant la page au-delà de son bord (téléphone), le fond visible est celui du jeu affiché (`--color-bg`), pas un blanc par défaut : le jeu s'applique à `<html>` / `<body>` ou équivalent, sans script ; et **un seul `ThemeScope` par page** : test (unitaire ou e2e sur chaque mise en page créée ici) qui échoue si une page en contient deux (deux `data-theme` imbriqués ou deux balises `theme-color`).
- [x] CA8 : tests automatiques ; suite complète verte ; captures de P1 (produit) et d'une page de l'espace provisoire en A, B, C jointes à la PR.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) et l'identité du produit
- [ ] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : professionnel inconnu, jeton invalide, compte en cours de suppression
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `notFound.title` (fr) | Cette page est introuvable | ☑ (2026-12-15) |
| `notFound.title` (ar) | هذه الصفحة غير موجودة | ☑ (2026-12-15) |
| `notFound.text` (fr) | L'adresse a peut-être changé, ou la page n'existe plus. Si un professionnel vous a envoyé ce lien, demandez-lui le bon lien. | ☑ (2026-12-15) |
| `notFound.text` (ar) | ربما تغيّر العنوان، أو لم تعد الصفحة موجودة. إذا أرسل إليكم مهنيّ هذا الرابط، اطلبوا منه الرابط الصحيح. | ☑ (2026-12-15) |
| `notFound.home` (fr) | Aller à l'accueil | ☑ (2026-12-15) |
| `notFound.home` (ar) | الذهاب إلى الصفحة الرئيسية | ☑ (2026-12-15) |
| `notFound.metaTitle` (fr) — titre de l'onglet, cas 2 | Page introuvable · Rendo | ☑ (2026-12-15) |
| `notFound.metaTitle` (ar) — titre de l'onglet, cas 2 | الصفحة غير موجودة · روندو | ☑ (2026-12-15) |
| `notFound.metaTitleBilingual` (même texte dans `fr` et `ar`) — titre de l'onglet, cas 1 | Page introuvable · الصفحة غير موجودة · Rendo | ☑ (2026-12-15) |
| `landing.logo.homeLabel` (existante, réutilisée telle quelle) | fr : Rendo, accueil ; ar : روندو، الصفحة الرئيسية | ☑ (déjà fixée) |

Textes arabes : à faire relire par un locuteur natif (comme ceux du ticket 009).

Recette PO requise pour ces textes seulement (CA9).

## Hors périmètre
- Changer de thème (032-z).
- Image d'aperçu du lien dans le thème du professionnel (ticket 017).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : C4 ouvert depuis « Mes rendez-vous » (C7, identité du produit) s'affiche dans le thème du professionnel de ce rendez-vous (ADR 007).
- 2026-12-15, architecte (après la revue + QA du ticket 032-a ; ADR 007, « Complément du 2026-12-15 ») : CA10, CA11 et CA12 ajoutés.
  - CA10 : recommandation du designer confirmée. Une **variable commune `--font-system`** plutôt qu'un jeton par thème : la valeur est la même partout, et la liste de référence des jetons reste inchangée. Gain : 23 à 31 Ko de police en moins sur les pages en français d'Argile et de Nuit et safran (pages de réservation ouvertes depuis WhatsApp). Rien à demander au porteur : on l'informe en une ligne avec les captures ; s'il préfère l'ancien rendu, retour arrière sans coût.
  - CA11 et CA12 : points relevés par la QA du 032-a, à leur place ici parce que ce ticket pose le thème sur les vraies mises en page.
  - Taille : avec CA9 (page « introuvable ») et ces trois ajouts, le ticket passe de S à **M**. Si le développeur le juge encore trop gros, il le signale avant de commencer : CA10 et CA11 pourraient alors former un petit ticket à part.
- 2026-12-15, architecte (suite du ticket 039) : CA9 ajouté. La page « introuvable » soignée est faite ici, parce que c'est ce ticket qui pose l'identité du produit sur les pages communes (CA3) ; le ticket 014 la réutilise. Elle remplace le `global-not-found.tsx` provisoire du 039, qui importe un chemin interne de Next.js (sans garantie de stabilité) et s'affiche toujours en `fr`. **Langue** : la page des adresses inconnues est générée à l'avance (option `experimental.globalNotFound`) et ne lit pas le cookie ; la rendre à la demande pour lire le cookie n'est pas prévu par Next.js pour ce fichier. D'où un texte court **dans les deux langues** sur la même page, sans choix à faire par le visiteur ; la page appelée par `notFound()` dans `(app)` connaît la langue et n'en affiche qu'une. Maquette : le designer fixe la mise en page bilingue (petite planche, à valider avec les autres captures du ticket). Statut de recette PO passé à « requise » pour ces textes.
- 2026-12-15, PO : textes de la page « introuvable » fixés (tableau « Textes exacts »), d'après la maquette validée par le porteur (décision 36, `docs/design/maquettes/page-introuvable.md`, partie 9). Textes du designer repris, avec trois écarts :
  - `notFound.text` (fr) : « demandez-lui le bon » devient « demandez-lui le bon lien » : « le bon » seul, en fin de phrase, se lit mal à voix haute et au lecteur d'écran. L'arabe dit déjà « الرابط الصحيح ».
  - Logo : la clé existante est `landing.logo.homeLabel` (et non `product.logo.homeLabel`, nom donné par la maquette) ; elle est réutilisée sans copie. Aucun texte « accueil » ne fait doublon : `proLogin.backHome` (« Retour à l'accueil ») n'est pas repris, le visiteur arrive le plus souvent d'un lien WhatsApp et ne « revient » pas.
  - `notFound.metaTitle` retenue, avec le nom du produit, comme le titre existant `sampleElements.metaTitle` (« … · Rendo ») ; en arabe, le nom s'écrit « روندو », comme `landing.logo.name`. Pour la page bilingue (cas 1), une clé de plus, `notFound.metaTitleBilingual`, avec le même texte dans les deux fichiers : le titre est écrit en entier, le code n'assemble pas de morceaux.
  - Ce qui est vérifié : vouvoiement (pluriel poli en arabe : « إليكم », « اطلبوا ») ; aucune faute rejetée sur le visiteur (« a peut-être changé ») ; aucun « 404 » ni code ; phrases de 15 mots au plus ; une seule sortie proposée, l'accueil, puisque le produit n'a pas d'annuaire. Le texte reste juste dans tous les cas de CA9 (adresse mal tapée, professionnel inconnu ou en cours de suppression, page masquée) et ne révèle pas lequel.

- 2026-12-15, architecte (questions du développeur) :
  - `findAccessLinkProfessional` accepté tel quel : le jeton désigne et autorise l'accès, la fonction ne reçoit que son hash, vérifie usage et expiration et ne renvoie que le thème et la date de suppression. Troisième exception au cloisonnement écrite dans `docs/architecture.md`, partie 9.3. Hash SHA-256 en base64url gardé (jeton aléatoire de 128 bits : ni sel ni HMAC).
  - **Limite acceptée** : sans JavaScript, la page « introuvable » d'un lien inconnu est vide ; statut 404, titre et `noindex` corrects. Pas de vérification dans `proxy.ts` (lecture de base en plus et règle en double). À revoir seulement au ticket 014.

## Réalisation (développeur, 15/12/2026)

Ticket fait en entier (CA1 à CA12), sans découpage : CA10 et CA11 sont restés petits.

### Ce qui a été fait
- **CA1** : fonction unique `resolvePageTheme(area, lookups)` (`server/page-theme.ts`), appelée par `getPageTheme(area)` (`server/request-professional.ts`). Quatre cas : `product` → `brand` ; `pro-space` → thème du profil, Argile tant que le profil n'existe pas ; `booking-link` (`/{slug}`) et `appointment-link` (`/rdv/{jeton}`, `/visio/{jeton}`) → thème du professionnel, `brand` si lien inconnu, jeton invalide, expiré, d'un autre usage ou professionnel en cours de suppression. Valeur illisible → Argile (`professionalThemeSet`, jamais `brand`). Lectures dans `@rdv/db` : `findProfessionalBySlug`, `findAccessLinkProfessional` (`public-lookups.ts`, ne renvoie que `theme` et `deletionRequestedAt`).
- **CA2** : une mise en page par groupe, seul `ThemeScope` de ses pages : `(app)/pro/(espace)/layout.tsx` (espace), `(app)/[slug]/layout.tsx` (pages du lien), `(app)/rdv/[token]/layout.tsx` et `(app)/visio/[token]/layout.tsx` (composant commun `components/appointment-link-layout.tsx`), nouveau groupe `(app)/(produit)/layout.tsx` (pages du produit ; P1 y est déplacée, son adresse ne change pas).
- **CA3, CA7** : P1, les deux pages « introuvable » : `brand` avec ou sans session. Lien inconnu ou professionnel en cours de suppression : même page « introuvable », sans nom (titre de l'onglet compris) ni thème.
- **CA4** : rien à faire côté base (colonne `theme` à `CLAY` par défaut, ticket 002) ; avant le profil, la règle donne Argile.
- **CA5** : profil et session lus une fois par requête (`cache` de React) : mise en page et page partagent la même lecture (`getProfessionalOfUser`, `getVisibleProfessionalOfSlug`, `getSessionUser`). L'agenda provisoire ne refait plus sa propre requête.
- **CA6** : le jeu de démonstration avait déjà un professionnel par thème (002) ; il est maintenant **chargé avant les tests de bout en bout** (`playwright.config.ts`, commande du serveur) et utilisé par les tests et les captures (`/demo-salma`, `/demo-karim`, `/demo-yasmine`).
- **CA9** : un composant `components/not-found-view.tsx` (maquette validée, décision 36 ; textes `notFound.*` du PO recopiés tels quels, `landing.logo.homeLabel` réutilisée). Cas 1 `app/global-not-found.tsx` : français puis arabe, page préparée à l'avance, plus aucun import `next/dist/…` (test `no-next-internals.test.ts`). Cas 2 `app/(app)/not-found.tsx` : langue du cookie. 404 et `noindex` dans les deux cas.
- **CA10** : `--font-system` dans `common.css` ; utilisée par le libellé de `LanguageSwitcher`. Sur la page d'exemple en français, Argile et Nuit et safran passent de 2 fichiers de police à 1 (plus aucun fichier arabe).
- **CA11** : `components/ui/loading-indicator.tsx` (`LoadingIndicator`) : le dernier caractère et les points de suspension sont insécables ; en arabe, un liant sans largeur garde la forme liée de la lettre. Utilisé par la page d'exemple.
- **CA12** : chaque fichier de thème pose aussi ses valeurs sur `<html>` (`:root:has([data-theme=…])`, CSS seul) et `html { background-color: var(--color-bg) }`. Un seul jeu par page : test de code (`theme-scope-placement.test.ts`, couvre aussi `/rdv` et `/visio`) et contrôle dans le navigateur sur chaque page (`singleThemeOf`).

### Fichiers modifiés
- `apps/web/src/server/` : `page-theme.ts` (+ test), `request-professional.ts` (+ test d'intégration), `access-token.ts` (+ test).
- `apps/web/src/app/` : `global-not-found.tsx`, `(app)/not-found.tsx`, `(app)/(produit)/layout.tsx`, `(app)/(produit)/pro/connexion/*` (déplacés depuis `(app)/pro/connexion/`), `(app)/[slug]/layout.tsx` et `page.tsx`, `(app)/rdv/[token]/layout.tsx`, `(app)/visio/[token]/layout.tsx`, `(app)/pro/(espace)/layout.tsx` et `page.tsx`, `(app)/exemples/elements-de-base/page.tsx`, `globals.css`.
- `apps/web/src/components/` : `not-found-view.tsx`, `appointment-link-layout.tsx`, `ui/loading-indicator.tsx` (+ test), `ui/language-switcher.tsx`.
- `apps/web/src/styles/themes/` : `common.css`, `clay.css`, `night-saffron.css`, `ink.css`, `brand.css`, `theme-sets.ts`, `theme-tokens.test.ts`, `brand-image.test.ts`.
- `apps/web/src/auth/` : `server.ts` (session lue une fois par requête), `paths.ts` (`homePathOf`), `login-flow.ts` (commentaire).
- `apps/web/src/` : `no-next-internals.test.ts`, `theme-scope-placement.test.ts`.
- `packages/db/src/` : `public-lookups.ts` (+ test d'intégration), `index.ts`, `index.test.ts`.
- `packages/i18n/src/messages/` : `fr/notFound.json`, `ar/notFound.json`, `index.ts`.
- `e2e/` : `playwright.config.ts` (jeu de démonstration chargé), `tests/adresse-inconnue.spec.ts` (réécrit), `tests/theme-du-professionnel.spec.ts`, `tests/lien-de-langue.spec.ts`, `tests/captures-032b.spec.ts`, `tests/helpers/database.ts`, `tests/support/page-checks.ts`.

### Comment tester
1. `pnpm check` puis `E2E_PORT=3132 pnpm test:e2e` (15/12/2026 : 547 tests unitaires et d'intégration verts ; e2e 548 réussis, 168 sautés — mesures limitées à un navigateur, captures).
2. Ciblé : `pnpm --filter @rdv/web test page-theme`, `pnpm --filter @rdv/e2e exec playwright test theme-du-professionnel adresse-inconnue lien-de-langue`.
3. À la main : `pnpm db:seed`, puis `/demo-salma` (Argile), `/demo-karim` (Nuit et safran), `/demo-yasmine` (Encre), `/demo-inconnu` (introuvable, une langue), `/une/adresse/inconnue` (introuvable, deux langues).
4. Captures : `CAPTURES_DIR=<dossier> pnpm exec playwright test captures-032b --project chromium-phone --project chromium-desktop` depuis `e2e/`. Faites dans `docs/captures/032-b/` (non versionné, comme pour 033) : P1 ; espace provisoire en A, B, C ; pages du lien des trois professionnels de démonstration ; « introuvable » bilingue (téléphone, ordinateur, 320 px à 200 %) et cas 2 en `fr` et `ar` ; lien de langue avant / après en Argile et Nuit et safran (`lien-langue-*-avant.png` prises sur le code de `develop`). Ligne pour le porteur : « le mot العربية du lien de langue est écrit dans la police du téléphone, pour alléger la page ».

### Points d'attention pour la revue
- **Page provisoire `/{slug}`** (nom et métier seulement, aucun texte d'interface) : ajoutée pour que les pages du lien et le cas 2 de la page « introuvable » existent et soient testés ; le ticket 014 la remplace. Elle est publique (aucun professionnel réel n'a encore de lien).
- **`/rdv/{jeton}` et `/visio/{jeton}`** : mises en page sans page (rien n'y répond encore, « introuvable »). Le thème y est lu par le hash SHA-256 (base64url) du jeton (`server/access-token.ts`) : **le ticket 021-b doit reprendre ce hash** (ou le changer aux deux endroits). `findAccessLinkProfessional` lit un rendez-vous sans filtre de professionnel (le jeton vaut autorisation) mais n'en renvoie rien ; à valider par l'architecte au regard de la règle du ticket 002 (CA4).
- **Cas 2 sans JavaScript** : Next.js 16 sert `notFound()` comme un document d'erreur vide que le navigateur remplit (statut 404 et titre corrects, contenu affiché par le script) ; sans JavaScript, page blanche. Comportement de Next.js, déjà constaté au ticket 039 ; le cas 1 (adresse inconnue) est, lui, complet dans le HTML. Contournement possible plus tard (vérifier le lien dans `proxy.ts`, comme le suggère la documentation de Next.js) : à l'avis de l'architecte.
- **CA12** : `:has()` (Chrome 105, Safari 15.4) ; sur un navigateur plus ancien, seul le fond hors page reste blanc.
- **CA5, budget de la page du lien** : non mesuré ici (la page n'est qu'un écran provisoire) ; mesure au ticket 014 (CA6).
- `.env.local` non copié dans le worktree (copie refusée par les réglages) : inutile pour la suite de tests.
- Non vérifié sur l'appareil du porteur (téléphone Android, tirer la page au-delà du bord) ni dans un vrai Safari d'iPhone ; textes arabes non relus par un locuteur natif.

### Corrections après revue (15/12/2026)
- Page « introuvable » bilingue sur ordinateur : le trait vertical est maintenant **entre** le bloc français et le bloc arabe (porté par la fin du premier bloc, `border-e`, dans le sens de la page ; avant, `border-s` sur le bloc arabe en `dir="rtl"` le mettait au bord de la page). Test e2e qui vérifie le côté du trait.
- `/{slug}` : ce qui n'a pas la forme d'un lien (lettres latines minuscules, chiffres, tirets, ticket 009 CA4 ; règle `isWellFormedSlug` dans `@rdv/domain`) répond « introuvable » sans interroger la base (`/favicon.ico`, majuscules, accents). Tests : `slug.test.ts`, `public-lookups.test.ts` (aucune requête), e2e.
- Boutons pleine largeur seulement quand la colonne est très étroite pour sa police (requête de conteneur, moins de 16 em : 320 px à 200 %) ; inchangés à taille normale, sur téléphone comme sur ordinateur. Tests e2e dans les deux sens.
- Suite : `pnpm check` vert (560 tests unitaires et d'intégration), `E2E_PORT=3132 pnpm test:e2e` vert (562 réussis, 174 sautés). Captures de la page « introuvable » refaites dans `docs/captures/032-b/`.

## Revue + QA (15/12/2026)

**Verdict : vert.** Les douze critères sont tenus et testés ; deux points importants attendent l'avis de l'architecte (déjà saisi), sans bloquer le ticket.

### Suite complète
- Commandes : `pnpm install --frozen-lockfile`, `pnpm check`, `E2E_PORT=3142 pnpm test:e2e` (worktree `qa/032-b`, sans `.env.local`).
- `pnpm check` : vert (format, lint, types, build). Tests : domain 206, db 96, web 150, i18n 32, integrations 8, autres 55 = **547 réussis, 0 échec**.
- e2e : **548 réussis, 168 sautés, 0 échec** (sautés : mesures limitées à un navigateur, captures, Tab dans WebKit). Ajout QA ensuite : 4 tests (2 exécutés par projet Chromium), verts.
- Stabilité : `theme-du-professionnel` et `lien-de-langue` rejoués deux fois de suite (`--repeat-each 2`) : 116 réussis, 0 échec ; le jeu de démonstration se recharge sans erreur sur une base déjà remplie.

### Critères d'acceptation
- CA1 : ✅ `resolvePageTheme` (une seule règle, lectures injectées) ; chaque cas testé en unitaire et sur une vraie base (`request-professional.int.test.ts`), e2e pour `/{slug}` et l'espace. `/rdv` et `/visio` : pas encore de page, vérifiés en intégration seulement.
- CA2 : ✅ une mise en page par groupe (`(produit)`, `pro/(espace)`, `[slug]`, `rdv/[token]`, `visio/[token]`) ; garde-fou `theme-scope-placement.test.ts`.
- CA3 : ✅ lien inconnu, jeton mal formé / inconnu / expiré / d'un autre usage, professionnel en cours de suppression → `brand` ; `/{slug}` d'un professionnel en suppression → même 404, nom absent du HTML et du titre (e2e). `findAccessLinkProfessional` ne renvoie que `theme` et `deletionRequestedAt` (vérifié par `toEqual`). Le jeton n'est jamais gardé ni envoyé en clair à la base (hash SHA-256, forme vérifiée avant toute requête).
- CA4 : ✅ Argile sans profil, puis valeur par défaut `CLAY` de la base (intégration + e2e).
- CA5 : ✅ par lecture du code : `cache` de React partagé par mise en page, page et `generateMetadata` ; l'agenda ne refait plus sa requête. Budget de la page du lien non mesuré (page provisoire ; ticket 014, CA6).
- CA6 : ✅ jeu de démonstration chargé avant les e2e, utilisé par `theme-du-professionnel` et les captures.
- CA7 : ✅ P1 et « introuvable » en `brand`, même connecté en Encre (e2e).
- CA8 : ✅ suite verte ; captures faites par le développeur dans son worktree (non versionnées) : **non revues par la QA**.
- CA9 : ✅ cas 1 et cas 2 : 404, `noindex`, fr / ar, axe, 320 px à 200 %, clavier ; plus aucun `next/dist/…` (test). Textes `notFound.*` **identiques** au tableau du ticket (comparaison par script, fr et ar, les cinq clés) ; `landing.logo.homeLabel` réutilisée.
- CA10 : ✅ `--font-system` dans `common.css`, non redéfinie par un jeu (test) ; police calculée du libellé dans les quatre jeux, fr et ar ; un seul fichier de police en Argile et Nuit et safran (Chromium). 320 px à 200 % : couvert par les tests existants de la page d'exemple (quatre jeux, fr et ar).
- CA11 : ✅ `LoadingIndicator` ; « … » sur la même ligne que la lettre précédente à 320 px / 200 % en Nuit et safran, fr et ar.
- CA12 : ✅ `:root:has([data-theme=…])` + `html { background-color: var(--color-bg) }` ; fond de `<html>` vérifié sans JavaScript ; un seul `data-theme` et une seule `theme-color` vérifiés sur chaque page des e2e (le contrôle lui-même est testé sur une page à deux jeux).

### Conditions de vérification
- Trois thèmes et identité du produit : ✅ ; petit écran (320 px, 200 %) : ✅ ; français et arabe (RTL) : ✅ ; états d'erreur (inconnu, jeton invalide, suppression en cours) : ✅ ; clavier : ✅ (Chromium) ; axe : ✅. Thème sombre, hors ligne : sans objet.

### Revue de code
Architecture : `packages/domain` non touché ; `apps/web` → `@rdv/db` seulement par `src/index.ts` ; liste figée des exports de `@rdv/db` mise à jour. Pas de secret ni de donnée personnelle ajoutés.

Bloquant :
- (aucun)

Important (en attente de l'avis de l'architecte, déjà demandé) :
- `app/(app)/not-found.tsx`, cas 2 **sans JavaScript** : confirmé. Le HTML reçu pour `/lien-inconnu-…` a un `<body>` vide (`<div hidden>` puis scripts) ; le texte n'est que dans les données du script. Conséquence au-delà du « sans JavaScript » : sur un réseau lent, le client venu de WhatsApp voit une page blanche jusqu'au chargement des scripts. Le cas 1 est complet dans le HTML.
- `packages/db/src/public-lookups.ts`, `findAccessLinkProfessional` : lit `AccessLink` → `Appointment` sans filtre de professionnel. Ne renvoie que des champs du professionnel (vérifié), mais la lettre du ticket 002 (CA4) ne prévoit d'exception que pour la tâche planifiée et les webhooks « nommés comme tels ». À trancher : exception écrite (et peut-être un nom qui le dit), ou autre emplacement.

Mineur :
- `app/(app)/[slug]/layout.tsx` : toute adresse inconnue **à un seul niveau** (`/favicon.ico`, `/apple-touch-icon.png`, robots qui sondent) passe maintenant par `[slug]` : une requête à la base, puis le cas 2 (rendu par script) au lieu de la page bilingue statique. Proposition : refuser avant la base ce qui ne peut pas être un lien (règle du ticket 009, CA4 : minuscules latines, chiffres, tirets), par exemple dans `findProfessionalBySlug` ; à faire au plus tard avec 009.
- `server/access-token.ts` : le hash du jeton est défini ici, avant le ticket 021-b qui crée les jetons ; bien noté par le développeur, à reprendre au 021-b (un seul endroit).
- Maquette « introuvable », état 1c : « boutons pleine largeur » à 320 px / 200 % ; le bouton est `max-w-full`, pas `w-full`. Sans gêne mesurée (aucun texte coupé, 48 px tenus) ; à regarder sur les captures.

### Petites corrections faites par la QA
- Aucune.

### Tests ajoutés par la QA (commit séparé)
- `adresse-inconnue.spec.ts` « cas 2 … clavier, logo puis bouton, focus visible » (fr, ar) : ordre de la maquette (partie 6) pour le cas 2, qui n'était vérifié que pour le cas 1.
- `docs/tests.md`, partie 7.5 : plan de test du ticket.

### Contre-épreuves
- `page-theme.ts` : contrôle de suppression retiré pour `booking-link` → « professionnel en cours de suppression : identité du produit » rouge.
- `[slug]/page.tsx` : second `<ThemeScope>` ajouté → « aucun autre fichier de app/ ne pose de jeu » rouge.
- `clay.css` : `:root:has([data-theme="clay"])` retiré → « chaque jeu pose aussi ses valeurs sur <html> » rouge (et les tests de jetons d'Argile).
- `public-lookups.ts` : contrôle de l'usage du lien retiré → « lien d'un autre usage, expiré ou inconnu : null » rouge (intégration).
- Tout annulé, `git diff` vide après chaque essai.

### Non vérifié
- Non vérifié sur l'appareil du porteur (téléphone Android : tirer la page au-delà du bord ; ordinateur) ni dans un vrai Safari d'iPhone.
- Captures de CA8 et CA10 (avant / après du lien de langue) : faites par le développeur, non revues ici.
- `/rdv/{jeton}` et `/visio/{jeton}` dans le navigateur : aucune page encore (021-e, 022-c).
- Lecteur d'écran réel ; textes arabes non relus par un locuteur natif.

## Recette PO (15/12/2026)
Acceptée (sur dossier : ticket, fichiers de textes fr/ar, composants, captures 032-b, maquette) : les textes `notFound.*` et `landing.logo.homeLabel` sont identiques au tableau en français et en arabe. Vouvoiement respecté, français puis arabe sur la page bilingue, titres d'onglet conformes, aucun « 404 », aucun anglais, aucun code, rien qui révèle un professionnel. Le trait de séparation mal placé sur ordinateur a été corrigé ensuite (94f6d99). Arabe encore à faire relire par un locuteur natif.

## PR
