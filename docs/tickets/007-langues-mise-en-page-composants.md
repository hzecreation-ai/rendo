# Ticket 007 — Français et arabe, mise en page et éléments de base

- **Statut** : terminé — fusionné dans develop (2026-12-14, PR #10)
- **Taille** : M
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 001 ; système de thèmes du designer validé par le porteur, au moins le thème A « Argile » (`docs/design/`) ; composants de base décrits par le designer (boutons, champs, messages)
- **Besoins** : périmètre point 7 (français et arabe) ; règle de conception 3 ; accessibilité « courante » ; décision 19 (thèmes) ; architecture parties 2, 3.3, 4, 7, 10 ; ADR 001, 007
- **Recette PO** : requise (textes communs, choix de langue)
- **Branche** : `feature/007-langues-composants`

## Besoin (porteur)
« Français et arabe dès le lancement » (décision 13.5) ; « Vouvoiement partout » (décision 15.4) ; « une appli tellement simple à utiliser et ergonomique que ça donne envie de l'utiliser » (décision 7).

## Objectif
Chaque écran futur s'appuie sur une base commune : langue `fr` ou `ar` (droite à gauche) choisie et retenue, **jetons sémantiques** (noms de rôle des couleurs, police, arrondis, ombres) avec les valeurs du thème A « Argile », et quelques éléments accessibles réutilisables. Les thèmes B, C et l'identité du produit s'ajoutent au ticket 032-a sans toucher aux éléments. Aucun écran métier dans ce ticket.

## Critères d'acceptation
- [ ] CA1 : next-intl configuré dans `apps/web` avec `fr` et `ar` ; `<html lang dir>` posé par le serveur ; langue choisie retenue (cookie) ; langue proposée au premier passage selon le navigateur, `fr` par défaut.
- [ ] CA2 : messages dans `packages/i18n`, **un fichier par écran** (espace de noms), en `fr` et `ar`, pour que deux tickets menés en parallèle n'écrivent pas dans le même fichier ; test qui échoue si une clé existe dans une langue et pas dans l'autre.
- [ ] CA3 : jetons **sémantiques** du système de thèmes (noms en anglais, par ex. `--color-primary`, `--radius-card`, `--font-body`) déclarés dans `@theme` sans `inline`, avec les valeurs du thème A dans `styles/themes/clay.css` sous `[data-theme="clay"]` (ADR 007) ; les éléments n'utilisent que ces noms de rôle, jamais une couleur en dur ; police du thème A (Cairo) servie par notre site selon l'ADR 007 (`next/font`, `preload: false`, `display: 'swap'`, latin et arabe, deux graisses) ; tailles et espacements du designer ; propriétés logiques seulement (début / fin), aucune marge gauche / droite physique (règle de lint ou test).
- [ ] CA4 : éléments de base : bouton principal, bouton secondaire, champ de saisie avec étiquette et message d'erreur, message d'information, sélecteur de langue ; zones à toucher ≥ 48 px ; contrastes conformes à l'identité visuelle ; noms lisibles par les lecteurs d'écran.
- [ ] CA5 : page d'exemple interne (non liée depuis le produit, absente en production) qui montre ces éléments en `fr` et `ar`, pour la revue et la recette.
- [ ] CA6 : police agrandie à 200 % : rien n'est coupé ni superposé sur la page d'exemple (test Playwright avec capture en format téléphone et ordinateur, `fr` et `ar`).
- [ ] CA7 : contrôle axe sans violation critique ou sérieuse ; navigation au clavier avec contour de focus visible.
- [x] CA8 : tests automatiques ajoutés ; suite complète verte ; captures `fr` / `ar`, téléphone / ordinateur jointes à la PR et validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (seulement si l'identité visuelle validée en prévoit deux)
- [x] Thème A « Argile » seulement ; les trois thèmes et l'identité du produit au ticket 032-a (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : champ en erreur, bouton en cours d'envoi
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : libellés longs en arabe
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : lisible en plein jour sur téléphone
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent : polices et styles légers (pas de police téléchargée inutile)

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `common.language.fr` | « Français » dans les deux langues (nom de la langue écrit dans la langue elle-même) | ☑ (PO, 14/12/2026) |
| `common.language.ar` | « العربية » dans les deux langues | ☑ (PO, 14/12/2026) |
| `common.language.label` | « Langue » / « اللغة » | ☑ (PO, 14/12/2026) |
| `common.error.generic` | « Une erreur est survenue. Réessayez dans un instant. » / « حدث خطأ. أعيدوا المحاولة بعد قليل. » | ☑ (PO, 14/12/2026) |
| `common.loading` | « Chargement… » / « جارٍ التحميل… » | ☑ (PO, 14/12/2026) |
| `common.saving` *(nouvelle, proposée par la maquette ; bouton en cours)* | « Enregistrement… » / « جارٍ الحفظ… » | ☑ (PO, 14/12/2026) |

Textes de la page d'exemple interne (espace `sampleElements`, jamais montrée aux utilisateurs) : repris de la maquette « Éléments de base » ; l'arabe de `sampleElements.intro`, `disabled`, `longLabel` et `info` a été écrit par le développeur. Non relus par le PO ni par un locuteur natif.

## Hors périmètre
- Anglais (plus tard si besoin, décision 13.5).
- Les écrans eux-mêmes (tickets suivants).

## Questions au porteur
Aucune (le système de thèmes est validé avec le designer).

## Décisions
- 2026-12-14, architecte : depuis la décision 19, l'« identité visuelle » devient trois thèmes au choix du professionnel et une identité du produit. Ce ticket pose la base avec le thème A seulement (thème par défaut) ; le ticket 032-a ajoute B, C et l'identité du produit (ADR 007).
- 2026-12-14, architecte, après la revue + QA (trois points ouverts ; détail : ADR 007, « Complément du 2026-12-14 ») :
  1. **Pages rendues à la demande** : plusieurs mises en page racines. La mise en page actuelle (langue par cookie) passe dans le groupe `app/(app)/` et couvre tout le site sauf la page de présentation ; `/` et `/ar` auront chacune leur mise en page racine, qui fixe la langue (`setRequestLocale`) et reste rendue à l'avance (ticket 033). Un segment `[locale]` à la racine est rejeté : il entrerait en conflit avec `/{slug}` (étape 4). Déplacement fait par le nouveau ticket **039**, avant 008 et 032-a.
  2. **Clés vérifiées par TypeScript** : `use-intl` en dépendance directe de `apps/web`, à la version déjà verrouillée (aucune montée de version), augmentation `AppConfig` et garde-fou `@ts-expect-error` ; dans le ticket **039**, avant 008.
  3. **Jetons** : `--font-body` confirmé (et non `--font-family`) ; `--radius-button` et `--font-heading` confirmés et ajoutés à `docs/design/themes.md` partie 3 et au test de complétude du 032-a (CA5).
- 2026-12-14, architecte : `/langue` et `/exemples` ajoutés aux mots refusés comme lien de professionnel (ticket 009, CA4 ; architecture 7.0), comme le demandait la QA.

## Réalisation (développeur, 14/12/2026)

Langue `fr` / `ar` posée par le serveur (`<html lang dir>`), retenue par cookie `NEXT_LOCALE`, proposée au premier passage selon `Accept-Language`, `fr` par défaut. Messages dans `packages/i18n`, un fichier JSON par écran et par langue. Jetons sémantiques dans `@theme` (sans `inline`), valeurs du thème A dans `styles/themes/clay.css` sous `[data-theme="clay"]`, couleurs communes (statuts, framboise) dans `styles/themes/common.css`. Police Cairo par `next/font` (servie par notre site, `preload: false`, `swap`, latin + arabe, 400 et 600 ; c'est une police variable : un seul fichier par alphabet). Éléments : bouton principal / secondaire (désactivé, en cours), champ avec étiquette, aide et erreur, message (information, réussite, erreur), lien de langue. Page d'exemple interne `/exemples/elements-de-base`.

### Fichiers modifiés
- `packages/i18n/src/locales.ts` (+ test) : langues, cookie, choix de la langue d'après le navigateur, sens d'écriture.
- `packages/i18n/src/messages/{fr,ar}/common.json`, `sampleElements.json`, `messages/index.ts`, `messages.test.ts` (CA2 : clés identiques dans les deux langues, chaque fichier déclaré, aucun texte vide) ; `packages/i18n/src/index.ts`, `tsconfig.json` (types Node pour les tests).
- `apps/web/next.config.ts` (plugin next-intl), `src/i18n/request.ts`, `src/i18n/return-path.ts` (+ test), `src/i18n/locale-alignment.test.ts` (langues identiques à `@rdv/domain`).
- `apps/web/src/app/langue/route.ts` (+ test) : lien de langue sans JavaScript (cookie puis retour à la page, adresse de retour limitée à notre site).
- `apps/web/src/app/layout.tsx` (langue, sens, police ; titre « Rendo »), `src/fonts.ts`, `src/app/globals.css`, `src/styles/themes/clay.css`, `common.css`.
- `apps/web/src/components/ui/` : `button.tsx`, `text-field.tsx`, `message.tsx`, `language-switcher.tsx`, `icons.tsx`.
- `apps/web/src/app/exemples/elements-de-base/page.tsx`, `src/sample-pages.ts` (+ test) : page visible seulement en développement ou avec `ENABLE_SAMPLE_PAGES=1`.
- `tests/logical-properties.test.ts` : refuse toute marge, retrait, bord ou position gauche / droite écrits en dur dans `apps/web/src` (avec contre-épreuve).
- `e2e/tests/elements-de-base.spec.ts`, `e2e/playwright.config.ts` (`ENABLE_SAMPLE_PAGES=1` pour le serveur de test).

### Comment tester
- `pnpm check` puis `E2E_PORT=3170 pnpm test:e2e` (70 réussis, 2 sautés : Tab dans Safari).
- `pnpm dev` puis ouvrir `http://localhost:3000/exemples/elements-de-base` ; cliquer « العربية » ; recharger : l'arabe reste.
- Captures (fr / ar, téléphone / ordinateur, Chromium / WebKit, police normale et 200 %) : `docs/captures/007/` du dépôt principal (ignoré par Git).

### Points d'attention pour la revue
- **Nom des jetons** : `--font-body` (ticket, ADR 007) au lieu de `--font-family` (`themes.md`, maquette) ; ajout de `--radius-button` et `--font-heading` proposés par la maquette (partie 12, décision laissée au chef de projet et à l'architecte). Dans `@theme`, les jetons valent `unset` : sans `data-theme`, pas de couleur par défaut cachée.
- **Hors périmètre laissé à 032-a** : palette Tailwind non vidée, pas de test « couleur en dur », `data-theme` posé en dur sur la page d'exemple (pas de composant `ThemeScope`), contrastes non testés automatiquement.
- **Toutes les pages deviennent rendues à la demande** (la mise en page lit le cookie de langue). La page de présentation statique (`/`, `/ar`, ticket 033) devra fixer sa langue par l'adresse.
- **Nouvelles adresses** `/langue` et `/exemples` : à ajouter aux mots refusés comme lien de professionnel (ticket 009).
- **Vérification des clés par TypeScript** non branchée : l'augmentation `AppConfig` de next-intl n'atteint pas `use-intl` (non visible depuis `apps/web` avec pnpm). La parité fr / ar est vérifiée par test. À voir avec l'architecte.
- Cookie de langue sans `Secure` (préférence sans risque ; WebKit refuse les cookies `Secure` sur http://localhost en test).
- `ENABLE_SAMPLE_PAGES` n'est pas dans `.env.example` (fichier non lisible par l'agent) : à ajouter si utile.
- Page d'accueil provisoire (« RDV Pro ») non touchée : remplacée aux tickets 008 / 033.
- Police à 200 % : le bouton « Enregistrement… » débordait à 412 px ; corrigé (marge intérieure qui se réduit sur petit écran, retour à la ligne permis).
- **Non vérifié sur appareil** (téléphone Android du porteur), ni au lecteur d'écran réel (TalkBack / VoiceOver), ni avec le mode sombre forcé du téléphone.

## Revue + QA (14/12/2026)

**Verdict : vert.** Les huit critères sont tenus ; deux petits défauts trouvés en revue sont corrigés par la QA (commit séparé), le reste est mineur ou relève de 032-a et 033. Validation des captures par le porteur encore à obtenir (CA8).

### Suite complète
- Commande : `pnpm check` puis `E2E_PORT=3171 pnpm test:e2e`, dans le worktree QA (branche `qa/007`, après les corrections QA).
- Résultat : `pnpm check` vert (format, lint, types, build) ; tests unitaires et d'intégration : racine 55, `i18n` 22, `domain` 171, `db` 79 (+1 sauté), `web` 37 ; 0 échec. Playwright : 94 réussis, 2 sautés (Tab dans Safari), 0 échec (avant les ajouts QA : 70 réussis, 2 sautés, identique au développeur).

### Critères d'acceptation
- CA1 : ✅ `<html lang dir>` posé par le serveur (vu dans le HTML : `Accept-Language: ar-MA` → `lang="ar" dir="rtl"` ; cookie `xx` → `fr`) ; cookie `NEXT_LOCALE` un an, `HttpOnly`, `SameSite=Lax` ; tests unitaires et e2e.
- CA2 : ✅ un fichier par écran et par langue ; test de parité ; contre-épreuve faite (clé retirée → rouge).
- CA3 : ✅ jetons sans `inline`, valeurs de `clay.css` identiques à `themes.md` et à la planche (relu ligne à ligne) ; Cairo servie par notre site, `preload: false`, `swap`, latin + arabe : aucune requête hors du site, 2 fichiers (33 Ko latin + 31 Ko arabe, sous les 100 Ko de l'ADR) ; garde-fou gauche / droite avec contre-épreuve. Réserve mineure : `rounded-lg` du message est un arrondi Tailwind, pas un jeton (même valeur que la planche, 8 px).
- CA4 : ✅ bouton principal, secondaire, désactivé, en cours, pleine largeur ; champ avec étiquette, aide, erreur ; messages information / réussite / erreur ; lien de langue. Hauteurs ≥ 48 px et boutons ≥ 52 px (e2e) ; noms accessibles (axe, rôles `status` / `alert`). Contrastes : valeurs du designer reprises, non recalculées (test au 032-a).
- CA5 : ✅ page non liée ; **404 en production** sans `ENABLE_SAMPLE_PAGES` (vérifié avec `next start`) ; `render.yaml` ne pose pas cette variable. Le titre de la page partait dans la réponse 404 : corrigé par la QA.
- CA6 : ✅ test e2e fr / ar, téléphone et ordinateur ; ajout QA : 320 px à 200 %, et détection du texte qui déborde de son bouton (le test d'origine ne la voyait pas, voir contre-épreuves).
- CA7 : ✅ axe sans violation critique ou sérieuse (fr, ar, quatre projets) ; ordre de tabulation vérifié en arabe (boutons, champs, lien ; désactivé sauté) ; contour 3 px terre cuite visible (capture `ar-ordinateur-focus.png`).
- CA8 : ⚠️ tests ajoutés et suite verte ; captures prêtes, **validation du porteur à obtenir** (voir « Non vérifié »).

### Conditions de vérification
- Thème A seulement : ✅ ; police agrandie : ✅ (simulée, 200 % sur `html`) ; petit écran : ✅ (320, 393, 412 px) et ordinateur 1280 px ; hors ligne : sans objet ; états erreur / en cours : ✅ ; libellés longs en arabe : ✅ (retour à la ligne, rien de coupé) ; français et arabe : ✅ (icônes et trait des messages à droite, rond du bouton à droite, e-mail aligné à droite) ; chiffres 0-9 : sans objet (aucun chiffre sur la page) ; réseau lent : une seule famille, sans préchargement ; plein jour : contrastes du designer, non mesurés sur appareil.

### Conformité à la maquette validée (captures QA comparées à la planche, partie 1 et 2, panneau Argile)
Couleurs, arrondis (16 px), hauteurs (52 px), bord des champs (1,5 px, 2 px framboise en erreur), aide sous le champ, message d'erreur avec icône, messages à trait de 4 px au début, bouton en cours avec rond, lien de langue souligné : **conformes**. Écarts, tous hors des éléments demandés par CA4 (à placer dans un ticket, avis du PO) : la page d'exemple ne montre pas le lien texte, le bouton d'annulation à contour avec croix, le bouton de danger plein, les cases en carte, le choix à deux boutons, les pastilles de durée, le message hors ligne, le squelette ni la pastille d'initiales. Ordre des messages différent (information en premier) : sans effet.

### Revue de code
Bloquant :
- (aucun)

Important :
- `apps/web/src/app/layout.tsx` — la mise en page racine lit le cookie : **toutes les pages deviennent rendues à la demande**. Acceptable pour 007, mais incompatible avec la page de présentation statique `/` et `/ar` exigée par l'ADR 007 (ticket 033) : il faudra soit des groupes de pages avec leur propre mise en page racine, soit une langue lue dans l'adresse (`setRequestLocale`). À trancher par l'architecte **avant** 033 (avis QA : groupes de pages).
- Vérification des clés par TypeScript non branchée (point ouvert du développeur) : une faute de frappe dans `t("…")` ne se voit qu'à l'écran. La parité fr / ar est couverte, pas l'appel. Avis QA : à brancher avant les premiers écrans (008 et suivants), par exemple en déclarant `use-intl` comme dépendance directe de `apps/web` pour que l'augmentation `AppConfig` l'atteigne ; à voir avec l'architecte.

Mineur :
- `apps/web/src/components/ui/message.tsx:43` — `rounded-lg` : arrondi hors jetons (à remplacer par un jeton au 032-a, quand la palette Tailwind sera vidée).
- `packages/i18n/src/messages/messages.test.ts`, « contre-épreuve » : elle teste `flattenKeys` sur un objet écrit dans le test, pas la vraie comparaison ; la vraie contre-épreuve a été faite à la main par la QA.
- `e2e/tests/elements-de-base.spec.ts`, « couleurs du thème A seulement » : ne vérifie qu'une couleur ; le vrai garde-fou (« pas de couleur en dur ») est au 032-a.
- Page d'accueil provisoire : texte « RDV Pro » en dur, en français même avec `dir="rtl"` (connu, tickets 008 / 033).
- `/langue` change la langue par un simple lien GET : un autre site peut changer la langue du visiteur. Sans risque (simple préférence) ; noté.
- Champ e-mail à 320 px et 200 % : l'adresse est coupée dans le champ (le champ défile, comportement normal d'un champ).

Avis QA sur les points ouverts du développeur :
- `--font-body` au lieu de `--font-family` : **d'accord** (nom de l'ADR 007 et du ticket ; dans Tailwind, `--font-family` donnerait la classe `font-family`, ambiguë). Le designer met `themes.md` à jour.
- `--radius-button` et `--font-heading` : **d'accord**, indispensables à l'identité du produit (boutons en pilule, titres Fraunces) ; à ajouter à `themes.md` partie 3 et au test de complétude du 032-a. Décision au chef de projet avec l'architecte, comme le dit la maquette.
- Pages rendues à la demande : voir « Important ».
- Types des clés : voir « Important ».
- `ENABLE_SAMPLE_PAGES` à ajouter à `.env.example` en commentaire : utile, au devops.
- `/langue` et `/exemples` dans les mots refusés comme lien de professionnel (009) : **à reporter dans le ticket 009**.

### Petites corrections faites par la QA (commit séparé `36f1d5f`)
- `apps/web/src/i18n/return-path.ts` : un caractère non ASCII brut dans l'adresse de retour (`/langue?vers=ar&retour=/pro?q=ن`, ou une espace spéciale) provoquait une **erreur 500** (en-tête `Location` impossible) ; il renvoie maintenant à l'accueil. Le lien produit par le sélecteur, déjà encodé, n'est pas touché.
- `apps/web/src/app/exemples/elements-de-base/page.tsx` : `notFound()` aussi dans `generateMetadata` ; avant, la réponse 404 de production contenait le titre « Éléments de base · Rendo ».

### Tests ajoutés par la QA
- `adresse de retour…` : chemin encodé gardé ; caractère arabe ou espace idéographique non encodé refusé.
- e2e `à 320 px de large, rien n'est coupé ni superposé (fr / ar)`, à 200 %.
- e2e `layoutProblems` : détecte aussi un texte qui déborde de sa propre boîte (bouton).
- e2e `lien de langue fabriqué` : `//exemple.com`, `/\exemple.com`, `https://exemple.com`, `/نادية` restent sur notre site (303).

### Contre-épreuves
- `ml-1` ajouté au rond du bouton (`button.tsx`) → `propriétés logiques seulement` rouge ; annulé.
- Contrôle `//` retiré de `safeReturnPath` → 2 tests rouges (`return-path`, `route`) ; annulé.
- Clé `saving` retirée de `ar/common.json` → test de parité rouge ; annulé.
- Bouton à marge fixe `px-6` sans coupure des mots → test 200 % du développeur **vert** (il ne voyait pas le texte sortir du bouton) ; avec l'ajout QA, rouge à 320 px (« texte qui déborde : button « Enregistrement… » ») ; annulé.
- `git diff` vide après chaque annulation.

### Non vérifié
- **Non vérifié sur appareil** (téléphone Android du porteur) ; lecteur d'écran réel (TalkBack, VoiceOver) ; mode sombre forcé par le téléphone ; vraie taille de texte maximale du système (simulée).
- Contrastes non recalculés (test automatique prévu au 032-a).
- Textes arabes de la page d'exemple non relus par un locuteur natif ; textes `common.*` encore à fixer par le PO (recette PO requise).
- Validation des captures par le porteur (CA8). Captures QA : `docs/captures/007-qa/` du dépôt principal (ignoré par Git).

## Recette PO (14/12/2026)

**Verdict : acceptée.** Recette **sur dossier** : lecture du ticket, des fichiers de messages `packages/i18n/src/messages/{fr,ar}/common.json` et `sampleElements.json`, du sélecteur de langue (`language-switcher.tsx`) et des captures `docs/captures/007-qa/` (dépôt principal). Non faite sur appareil.

**Aucune correction de texte demandée.**

### Textes communs (`common.*`)
- Les six textes du code sont identiques à la table « Textes exacts », en français et en arabe. Ils sont fixés (provisoire levé) et cochés « Relu PO ».
- Vouvoiement : « Réessayez » ; en arabe, forme polie au pluriel « أعيدوا » (règle de `principes.md`, partie 3.2). Les autres textes sont des formes nominales (« جارٍ التحميل… », « جارٍ الحفظ… »), sans verbe à conjuguer.
- Message d'erreur générique : court, ne rejette pas la faute sur l'utilisateur, ne promet rien. Conforme.
- Arabe : standard simple, compréhensible au Maroc, sans darija. Conforme.

### Choix de langue
- Clair : le lien montre l'autre langue, écrite dans sa propre langue (« العربية » sur une page française, « Français » sur une page arabe), avec `lang` et `hreflang` pour une prononciation juste au lecteur d'écran. C'est l'usage le plus lisible pour quelqu'un qui ne lit pas la langue affichée. Pas de drapeau : bien (une langue n'est pas un pays).
- `common.language.label` (« Langue » / « اللغة ») ne sert pour l'instant que de titre sur la page d'exemple. À réutiliser seulement si un écran a besoin d'un titre visible ; le lien seul suffit en général.

### Page d'exemple interne (`sampleElements.*`, jamais montrée aux utilisateurs)
Relue aussi, bien qu'interne, parce que ses textes servent de modèle aux écrans suivants : vouvoiement partout (« Votre nom », « Indiquez… » / « اسمكم », « أدخلوا… », « زبائنكم ») ; arabe correct et naturel ; « Rendo » laissé en lettres latines dans le titre arabe, en attendant l'écriture arabe du nom (en attente du porteur, `principes.md`). Aucune correction.

### Parité des clés et périmètre
- Mêmes clés en `fr` et en `ar` dans les deux fichiers (vérifié à la lecture, en plus du test de parité).
- Rien hors du périmètre : aucun texte ne parle de paiement, d'annuaire, de métier particulier ni de thèmes visibles par le client.

### Réserves (non bloquantes, sans nouveau ticket)
- `principes.md` 3.2 demande une **relecture de l'arabe par un locuteur natif**. Les textes de ce ticket sont courts et relus par le PO ; la relecture native reste à organiser pour l'ensemble des textes arabes avant l'ouverture du pilote (elle ne bloque ni ce ticket ni le développement).
- Vocabulaire à garder constant dans les écrans suivants : « زبائن » (clients) est retenu ici ; ne pas le mélanger avec la forme marocaine « الزبناء ».

## Captures validées par le porteur (14/12/2026)
Le porteur a vu les captures `fr` / `ar`, téléphone / ordinateur et petit écran avec police agrandie (`docs/captures/007-qa/`) et donné son accord pour la fusion : « Oui pour tout ». CA8 tenu. Toujours **non vérifié sur appareil**.

## PR
