# Ticket 039 — Socle des pages : mise en page de l'application à part, clés de traduction vérifiées

- **Statut** : terminé — fusionné dans develop (2026-12-15, PR #14)
- **Taille** : S
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 007 (fusionné). **À faire avant 008 et 032-a** (qui partent tous deux de cette base), et donc avant 033.
- **Besoins** : aucun besoin nouveau ; suite de la revue + QA du ticket 007 (partie « Important », deux points) ; ADR 007, partie « Complément du 2026-12-14 » ; architecture parties 4 et 7.0
- **Recette PO** : sans objet (aucun texte, aucune règle ; voir CA4 pour la seule exception possible)
- **Branche** : `feature/039-socle-pages-cles`

## Besoin (porteur)
Aucun besoin du porteur : ticket technique demandé par l'architecte le 2026-12-14 après la revue du ticket 007. Sans lui, la page de présentation ne pourrait pas être rendue à l'avance (ADR 007), et une faute de frappe dans une clé de traduction ne se verrait qu'à l'écran, en arabe ou en français.

## Objectif
1. La mise en page racine actuelle (langue lue dans le cookie) ne couvre plus que « l'application » ; la place est libre pour les deux mises en page de la page de présentation (`/` et `/ar`, ticket 033), rendues à l'avance.
2. Une clé de traduction inexistante dans `t("…")` fait échouer `pnpm typecheck`.

Aucun changement visible : mêmes adresses, mêmes pages, même rendu.

## Critères d'acceptation
- [x] CA1 : **groupe de pages `(app)`** : `apps/web/src/app/layout.tsx` devient `apps/web/src/app/(app)/layout.tsx`, sans changement de contenu (langue par cookie, `lang`, `dir`, police) ; la page d'exemple (`exemples/…`) et la page d'accueil provisoire (`page.tsx`) passent dans `(app)/`. Il n'existe plus de `app/layout.tsx`. Les gestionnaires de routes (`langue/route.ts`, `api/…`) restent où ils sont (ils n'ont pas de mise en page). Les adresses ne changent pas.
- [x] CA2 : **adresse inconnue** : `/une/adresse/inconnue` répond toujours 404 (test e2e). Si Next.js ne la sert plus correctement sans mise en page racine commune, ajouter `app/global-not-found.tsx` (option `experimental.globalNotFound`, prévue par Next.js pour plusieurs mises en page racines) : page minimale, langue `fr`, `data-theme="clay"` en attendant l'identité du produit (032-a). Choix et raison écrits dans « Réalisation ».
- [x] CA3 : **clés vérifiées par TypeScript** : `use-intl` ajouté en dépendance directe de `apps/web` **à la version déjà verrouillée** (4.16.2 à ce jour, celle qu'utilise next-intl 4.17.3 : aucune montée de version) ; `pnpm why use-intl` ne montre qu'une seule copie. Fichier de déclaration `apps/web/src/i18n/app-config.ts` : `declare module "next-intl" { interface AppConfig { Locale: AppLocale; Messages: Messages } }` (types de `@rdv/i18n`), inclus par le `tsconfig` de `apps/web`.
- [x] CA4 : **garde-fou** : fichier de vérification de types (compilé par `pnpm typecheck`, jamais exécuté) avec un appel valide et des appels faux marqués `// @ts-expect-error` : clé inexistante avec `getTranslations` (serveur) et avec `useTranslations`, espace de noms inexistant, langue autre que `fr` / `ar`. Si l'augmentation cesse de s'appliquer, les `@ts-expect-error` deviennent inutiles et `pnpm typecheck` échoue. Contre-épreuve faite à la main dans les deux sens et notée. Les appels existants (`common.*`, `sampleElements.*`) passent sans changement ; si un appel existant est faux, il est corrigé (seule exception à « aucun texte » : signaler au PO toute clé ajoutée).
- [x] CA5 : suite complète verte (`pnpm check` puis `pnpm test:e2e`), mêmes nombres de tests e2e qu'avant plus ceux de ce ticket ; captures inutiles (aucun changement visible).

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [ ] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

Sans objet : aucun écran ni comportement modifié. Le test e2e existant de la page d'exemple (`fr` / `ar`, cookie, `<html lang dir>`) doit rester vert tel quel.

## Textes exacts
Aucun texte visible nouveau.

## Hors périmètre
- Les mises en page de la page de présentation (`/`, `/ar`) et la langue fixée par l'adresse : ticket 033.
- Vérification des **arguments** des messages (`{nom}`…) par TypeScript (option expérimentale `createMessagesDeclaration` de next-intl) : non retenue pour l'instant ; la parité `fr` / `ar` reste vérifiée par le test du ticket 007.
- Toute montée de version (next-intl, use-intl, Next.js).
- La page « introuvable » soignée (maquette, textes) : avec les pages qui l'utilisent (014, 032-b).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : ticket créé après la revue + QA du ticket 007 (deux points « Important »). Raisons et détail : ADR 007, « Complément du 2026-12-14 », points 1 et 2. Ticket à part, et non au début de 008, parce que 008 et 032-a doivent partir en parallèle de la même base : le déplacement de la mise en page racine fait une seule fois, avant eux, évite qu'ils se gênent ; et la vérification des clés doit exister **avant** les premiers écrans. Ordre : 039 juste après 007, à confirmer par le PO.
- 2026-12-15, architecte, après la revue + QA :
  1. **Dépendance directe `use-intl` : retirée**, mais pas dans ce ticket (PR #14 verte, on n'y touche plus). Raisons : le développeur et la QA ont prouvé, sans cache incrémental, qu'elle ne sert pas à l'augmentation `AppConfig` (lien retiré : `tsc` vert, garde-fou actif ; `app-config.ts` retiré : 5 × TS2578) ; elle oblige à suivre à la main la version de `use-intl` de next-intl à chaque montée, sous peine de deux copies. Le garde-fou `translation-keys.type-test.ts` reste : si l'augmentation cesse un jour de s'appliquer, `pnpm typecheck` le dira. Le retrait est fait **au début du ticket 008** (CA0) ; CA3 de ce ticket est remplacé par cette décision pour la suite. Le complément de l'ADR 007 (point 2) est corrigé.
  2. **`app/global-not-found.tsx`** : accepté tel quel en provisoire (import interne `next/dist/client/components/builtin/not-found`, 404 toujours en `fr`). Son remplacement par la page « introuvable » soignée, et le choix de sa langue, sont confiés au ticket **032-b** (CA9 et décision) ; le ticket 014 réutilise cette page pour un lien de professionnel inconnu (décision ajoutée).

## Réalisation (développeur, 15/12/2026)

### Fichiers modifiés
- `apps/web/src/app/(app)/layout.tsx` (déplacé depuis `app/layout.tsx`), `(app)/page.tsx`, `(app)/exemples/elements-de-base/page.tsx` (déplacés) : contenu inchangé ; seuls les chemins relatifs des `import` prennent un niveau (`../../fonts`, `../globals.css`, `../../../../components/…`). `globals.css`, `langue/route.ts` et `api/…` restent à leur place.
- `apps/web/src/app/global-not-found.tsx` (nouveau) et `apps/web/next.config.ts` (`experimental.globalNotFound: true`) : CA2.
- `apps/web/src/i18n/app-config.ts` (nouveau) : augmentation `AppConfig` (`Locale: AppLocale`, `Messages: Messages` de `@rdv/i18n`), incluse par le `tsconfig` de `apps/web` (dossier `src`).
- `apps/web/src/i18n/translation-keys.type-test.ts` (nouveau) : garde-fou CA4, compilé par `pnpm typecheck`, jamais importé ni exécuté (Vitest ne prend que `*.test.ts`).
- `apps/web/package.json` et `pnpm-lock.yaml` : `use-intl` 4.16.2 en dépendance directe ; le fichier de verrouillage ne gagne que les 3 lignes du lien dans l'importeur `apps/web` ; `pnpm install --frozen-lockfile` passe ; une seule copie (`node_modules/.pnpm/use-intl@4.16.2…`).
- `e2e/tests/adresse-inconnue.spec.ts` (nouveau) : 2 tests × 4 projets.

### Choix
- **CA2, `global-not-found` nécessaire**, constaté par le test e2e : sans ce fichier, `/une/adresse/inconnue` répond bien 404, mais Next.js sert sa page 404 nue (son propre `<html>` sans `lang`, sans `globals.css`) ; le test échouait sur `lang` dans les 4 projets. Avec le fichier, la page reprend le **contenu de la page 404 intégrée de Next.js** (`next/dist/client/components/builtin/not-found`, celui que le site affichait déjà avant ce ticket sous l'ancienne mise en page racine) : aucun texte nouveau, aucune clé. Différences avec avant : `lang="fr"` `dir="ltr"` toujours (avant : langue du cookie) et `data-theme="clay"`, comme demandé par CA2.
- **Import d'un chemin interne de Next.js** (`next/dist/…`) : choisi pour ne créer aucun texte ; il peut bouger à une montée de version de Next (le typage et le build le signaleraient). La page soignée de 014 / 032-b le remplacera.
- **`notFound()` appelé dans une page de `(app)`** (page d'exemple coupée) : vérifié à la main en production locale, réponse 404 ; rendu identique à celui d'avant le ticket (contre-épreuve faite avec les fichiers de `develop` : même document `<html id="__next_error__">` dans les deux cas). Ce cas n'est pas servi par `global-not-found`.

### Contre-épreuve de CA4 (faite à la main)
- **Sans l'augmentation** (`app-config.ts` absent) : `pnpm --filter @rdv/web typecheck` **rouge**, 5 erreurs « Unused '@ts-expect-error' directive » (les 5 appels faux : clé inexistante avec `getTranslations` et avec `useTranslations`, espace de noms inexistant avec chacun, langue `en`).
- **Avec l'augmentation** : **vert**. En retirant les `@ts-expect-error`, chaque ligne donne bien l'erreur attendue (clé refusée ; espace de noms refusé ; `locale: "fr" | "ar"` attendu).
- Appels existants (`common.*`, `common.language.*`, `sampleElements.*`) : tous justes ; aucune correction, aucune clé ajoutée (rien à signaler au PO).

### Constat pour l'architecte (piste « dépendance directe »)
La dépendance directe à `use-intl` est faite comme demandé, mais **ce n'est pas elle qui fait marcher l'augmentation** : en retirant temporairement le lien `apps/web/node_modules/use-intl`, `tsc` reste vert, garde-fou compris (sans cache incrémental). Une déclaration écrite en fichier « script » (sans `import`) marche aussi. La cause du non-fonctionnement au ticket 007 n'a pas pu être reproduite (sans doute l'emplacement ou l'inclusion du fichier de déclaration). La dépendance directe ne coûte rien aujourd'hui, mais devra suivre la version de `use-intl` de next-intl à chaque montée de version (sinon deux copies). À l'architecte de dire s'il la garde ou la retire ; le garde-fou protège dans les deux cas.

### Résultat de la suite (15/12/2026)
- `pnpm check` : vert. Tests unitaires et d'intégration : 373 réussis (racine 55, i18n 22, domain 171, db 88, web 37).
- `pnpm test:e2e` (port 3139) : 102 réussis, 2 sautés (saut existant : touche Tab sous Safari), 0 échec. Avant le ticket : 94 réussis ; + 8 pour ce ticket.
- Build : `/_not-found` statique ; les autres pages restent rendues à la demande, comme avant.

### Comment tester
1. Suite complète : `pnpm check` puis `pnpm test:e2e` → vert.
2. Test ciblé : `pnpm --filter @rdv/web typecheck` ; contre-épreuve : retirer temporairement `apps/web/src/i18n/app-config.ts` → rouge (5 × TS2578).
3. Test e2e ciblé : `pnpm --filter @rdv/e2e test:e2e adresse-inconnue` ; contre-épreuve : retirer `app/global-not-found.tsx` et l'option → rouge sur `lang`.
4. Sur l'appareil de test : sans objet (aucun changement visible).

### Points d'attention pour la revue
- Import interne `next/dist/client/components/builtin/not-found` dans `global-not-found.tsx` (option expérimentale de Next.js) : provisoire.
- Constat ci-dessus sur `use-intl` (décision de l'architecte).
- La 404 des adresses inconnues est désormais toujours en français, même pour un visiteur au cookie `ar` (le texte affiché reste celui, en anglais, de Next.js, comme avant).
- Non vérifié sur appareil : sans objet (aucun changement visible).

## Revue + QA (15/12/2026)

**Verdict : vert**. Les cinq critères sont tenus, la suite est verte, les deux garde-fous (clés, 404) échouent bien quand on casse ce qu'ils protègent ; aucun changement visible hors de la 404 des adresses inconnues.

### Suite complète
- Commandes : `pnpm install --frozen-lockfile`, `pnpm check`, `E2E_PORT=3150 pnpm test:e2e` (worktree `qa/039`, commit 393dd51).
- `pnpm check` : vert (format, lint, types, build). Tests : racine 55, i18n 22, domain 171, db 88, web 37 = **373 réussis**, 0 échec.
- `pnpm test:e2e` : **102 réussis, 2 sautés** (Tab sous Safari, saut existant), 0 échec ; 94 avant le ticket + 8 (2 tests × 4 projets).
- Build : `/_not-found` statique, option `globalNotFound` signalée par Next ; `/`, `/exemples/…`, `/langue`, `/api/health` toujours à la demande.

### Critères d'acceptation
- CA1 : ✅ lecture du diff (déplacements à l'identique, seuls les chemins des `import` changent ; plus de `app/layout.tsx` ; `langue/` et `api/` à leur place) ; serveur de production local : `/` 200, `/langue` 303, `/une/adresse/inconnue` 404, `/exemples/elements-de-base` 404 sans `ENABLE_SAMPLE_PAGES` ; e2e `home` et `elements-de-base` (fr / ar, cookie, `<html lang dir>`) verts sans modification.
- CA2 : ✅ e2e `adresse inconnue` (4 projets) ; `global-not-found.tsx` nécessaire (contre-épreuve ci-dessous) ; choix écrit dans « Réalisation ».
- CA3 : ✅ `use-intl` 4.16.2 direct, verrou : 3 lignes dans l'importeur `apps/web` ; `pnpm -r why use-intl` et `node_modules/.pnpm` : une seule copie ; `app-config.ts` inclus par `src`.
- CA4 : ✅ garde-fou relu (5 appels faux, 2 appels justes par côté) ; contre-épreuve refaite (ci-dessous) ; appels existants justes.
- CA5 : ✅ voir « Suite complète ».

### Conditions de vérification
Sans objet (aucun écran modifié) ; le test e2e de la page d'exemple fr / ar est resté vert tel quel.

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- `apps/web/src/i18n/app-config.ts` : le commentaire disait que la dépendance directe à `use-intl` sert à ce que l'augmentation atteigne `AppConfig` ; la contre-épreuve montre le contraire. Corrigé par la QA (commit séparé).
- `apps/web/src/app/global-not-found.tsx` : import d'un chemin interne de Next.js (`next/dist/client/components/builtin/not-found`). Pas de garantie de stabilité entre versions, mais une disparition casserait `pnpm typecheck` et le build, jamais en silence ; acceptable en provisoire. **À reporter dans 032-b (ou 014)** : remplacer cet import par la page « introuvable » soignée et décider sa langue (la page est statique : elle ne peut pas lire le cookie sans devenir dynamique). Ni 014 ni 032-b ne mentionnent encore `global-not-found`.
- 404 toujours en `fr` (point d'attention 3) : régression **acceptable**. Le texte affiché est l'anglais de Next.js, comme avant ; avant, `lang="ar"` sur ce texte anglais était tout aussi faux. Avec `data-theme="clay"`, l'aspect change peu : la page intégrée de Next pose ses propres couleurs de fond et de texte (noir sur blanc, inversé en mode sombre) ; aucune capture comparée. Seul effet : `lang`/`dir` fixes ; `dir="ltr"` est même plus juste pour un texte anglais.
- `e2e/tests/adresse-inconnue.spec.ts` : le filtre `!error.includes("404")` est large (toute erreur contenant « 404 » est ignorée) ; suffisant aujourd'hui, à resserrer si la page soignée charge des ressources.

### Avis sur la dépendance directe `use-intl` (pour l'architecte)
Contre-épreuve refaite sans cache incrémental (`tsc --noEmit --incremental false` dans `apps/web`) : lien `apps/web/node_modules/use-intl` supprimé → **vert**, et le garde-fou reste actif (sans `app-config.ts` : 5 × TS2578). L'augmentation de `next-intl` atteint l'interface réexportée de `use-intl` par la résolution propre à `next-intl`. **Avis QA : la retirer**. Elle n'apporte rien de prouvé et ajoute une contrainte : suivre à la main la version de `use-intl` de next-intl à chaque montée, sous peine de deux copies (et alors d'une augmentation qui viserait la mauvaise). Le garde-fou protège dans les deux cas : si un jour elle redevient nécessaire, `pnpm typecheck` le dira. L'architecte tranche.

### Petites corrections faites par la QA (commit séparé)
- Commentaire de `apps/web/src/i18n/app-config.ts` remis en accord avec la contre-épreuve (aucun changement de code).

### Tests ajoutés par la QA
- Aucun test de code ; `docs/tests.md`, partie 7.1 (cas S-01 à S-04).

### Contre-épreuves
- `app-config.ts` retiré → `tsc` rouge, 5 × TS2578 aux lignes 21, 24, 27, 37, 40 du garde-fou ; remis → vert.
- Clé `t("intro")` changée en `t("intr0")` dans la page d'exemple → `tsc` rouge (TS2345, clé refusée) ; annulé.
- Lien `use-intl` retiré → `tsc` vert, garde-fou actif ; lien remis par `pnpm install --frozen-lockfile`.
- `global-not-found.tsx` retiré et `globalNotFound: false` → e2e `adresse inconnue` (chromium-phone) rouge : `lang` attendu `fr`, reçu absent ; le second test (statut 404 seul) reste vert, ce qui confirme le constat du développeur. Annulé, build refait.
- `git diff` vide après chaque contre-épreuve.

### Points vérifiés à la main
- 404 avec le cookie `NEXT_LOCALE=ar` : `<html lang="fr" dir="ltr" data-theme="clay">`.
- `notFound()` de la page d'exemple (sans `ENABLE_SAMPLE_PAGES`) : 404, document `<html id="__next_error__">`, titre « Rendo », `noindex` ; ce cas n'est pas servi par `global-not-found`. Pas comparé moi-même à `develop` (comparaison faite par le développeur).

### Non vérifié
- Sur appareil : sans objet (aucun changement visible hors de la 404 provisoire).
- Comportement en mode développement (`pnpm dev`) de `global-not-found` : seul le build de production a été essayé.

## Recette PO (JJ/MM/AAAA)
Sans objet.

## PR
