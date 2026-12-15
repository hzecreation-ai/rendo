# ADR 007 — Thèmes du professionnel, identité du produit et page de présentation

- **Statut** : accepté (2026-12-14, par le porteur : « Je valide tout », décision 22 de `docs/decisions.md` ; son choix de fond est la décision 19)
- **Besoins** : décision 19 du porteur (« multi site » : un thème par professionnel, A par défaut, page de présentation du produit) ; principe « Multi site » de `CLAUDE.md` ; périmètre point 7 (français et arabe, web et mobile) ; accessibilité « courante » ; contexte d'usage (réseau mobile faible). ADR liées : 001 (technologie, budget de la page de réservation), 005 (comptes et connexion).
- **Ticket** : fiche parent 032 (032-a, 032-b, 032-z) ; 033 (page de présentation) ; 007 (éléments de base).

## Contexte
Le porteur a décidé le 2026-12-14 (décision 19) que chaque professionnel a « sa page à son image » : il choisit un **thème** dans un menu parmi trois, A « Argile » (par défaut pour tout nouveau compte), B « Nuit et safran », C « Encre ». Le thème habille **tout l'espace du professionnel** (tous ses menus) **et les pages vues par ses clients**. Pas de choix libre des couleurs ni des polices. Le produit garde **sa propre identité**, différente des trois thèmes, sur une **page de présentation** « très bien designée » d'où le professionnel crée son compte. La page du professionnel reste à l'adresse `/{slug}` du produit.

Chaque thème est un jeu de couleurs, une police, des arrondis et des ombres (`docs/design/identite-visuelle.md`) : Cairo (A) ; Readex Pro (B) ; IBM Plex Sans avec IBM Plex Sans Arabic (C). Le designer en fait en ce moment un **système de thèmes** (noms et valeurs des réglages). Cette fiche décide **la mécanique** ; le designer décide le visuel.

Contraintes : la page de réservation (C1) doit rester légère (JavaScript initial ≤ 100 Ko compressé, affichage principal ≤ 2,5 s sur réseau mobile lent, partie 11 de l'architecture) ; aucun clignotement d'un thème à l'autre au chargement ; arabe de droite à gauche ; contrastes conformes dans chaque thème ; une seule base de code et des tests sobres.

Documentation vérifiée le 2026-12-14 :
- Tailwind CSS 4, « Theme variables » : les réglages déclarés dans `@theme` créent les classes utilitaires **et** deviennent des variables CSS ordinaires (`:root { --color-… }`) ; une classe utilitaire fait référence à la variable, sauf avec `@theme inline`, qui recopie la valeur ; un espace de noms entier peut être vidé (`--color-*: initial`) pour ne garder que nos propres réglages ; espaces `--font-*`, `--radius-*`, `--shadow-*` — https://tailwindcss.com/docs/theme **[VÉRIFIÉ le 2026-12-14]**. La page ne décrit pas le changement de thème en redéfinissant les variables sous un sélecteur : c'est du CSS standard (les variables se résolvent à l'endroit où elles sont définies, ce que la page explique pour `@theme inline`), à prouver par un test au ticket 032-a.
- Tailwind CSS 4, « Dark mode » : variante déclenchée par un attribut de données (`@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *))`) — https://tailwindcss.com/docs/dark-mode **[VÉRIFIÉ le 2026-12-14]**. Nous n'en avons pas besoin : nos thèmes changent les **valeurs** des variables, pas les classes.
- Next.js, `next/font` (page mise à jour le 2026-11-23) : les polices Google sont **téléchargées à la construction du site et servies par notre site ; le navigateur n'envoie aucune requête à Google** ; `display: 'swap'` par défaut ; `preload` vrai par défaut ; le préchargement se fait **par route** : une police appelée dans une mise en page est préchargée sur toutes les routes de cette mise en page, dans la mise en page racine sur toutes les routes ; option `variable` pour exposer la police dans une variable CSS, à brancher dans Tailwind — https://nextjs.org/docs/app/api-reference/components/font **[VÉRIFIÉ le 2026-12-14]**.
- MDN, `unicode-range` : si la page n'utilise aucun caractère de la plage d'une police, ce fichier n'est pas téléchargé — https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/unicode-range **[VÉRIFIÉ le 2026-12-14]**. Le fait plus général qu'une police déclarée mais **non utilisée** par le texte affiché n'est pas téléchargée est le comportement courant des navigateurs **[NON VÉRIFIÉ dans un texte officiel]** : il sera mesuré par un test au ticket 032-a.
- Next.js, `ImageResponse` (image d'aperçu du lien, page mise à jour le 2026-11-23) : polices `ttf`, `otf` ou `woff` seulement (pas `woff2`) ; mise en page en flexbox ; 500 Ko au plus pour l'ensemble — https://nextjs.org/docs/app/api-reference/functions/image-response **[VÉRIFIÉ le 2026-12-14]**. Le bon rendu de l'arabe dans ces images **[NON VÉRIFIÉ]** : déjà prévu au ticket 017.
- Next.js, `generateMetadata` (page mise à jour le 2026-12-01) : `alternates.canonical` et `alternates.languages` produisent les balises `canonical` et `hreflang` — https://nextjs.org/docs/app/api-reference/functions/generate-metadata **[VÉRIFIÉ le 2026-12-14]**.
- Google Search Central, sites multilingues : Google recommande **une adresse différente pour chaque langue**, plutôt que des cookies ou les réglages du navigateur — https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites **[VÉRIFIÉ le 2026-12-14]**.
- Licences des polices : les trois familles sont sous licence libre OFL d'après le designer (`docs/design/identite-visuelle.md`) **[NON VÉRIFIÉ ici]** ; existence de versions « variables » (un seul fichier pour toutes les graisses) **[NON VÉRIFIÉ]**, à voir au ticket 032-a.

## Options

### 1. Comment appliquer un thème
1. **Feuille de style construite par thème** (trois fichiers CSS compilés, l'un choisi à l'affichage). **Rejetée** : trois constructions à tenir, cache plus compliqué, et rien de plus que l'option 3.
2. **Couleurs écrites dans le code des écrans selon le thème** (`theme === 'ink' ? 'bg-…' : 'bg-…'`). **Rejetée** : chaque écran devrait connaître les trois thèmes ; oublis et contrastes impossibles à garantir.
3. **Variables CSS sémantiques posées par le serveur** : les écrans n'utilisent que des noms de rôle (`bg-primary`, `text-muted`, `rounded-card`, `shadow-card`, `font-body`…) déclarés une fois dans `@theme` ; un bloc CSS par thème redéfinit leurs **valeurs** sous `[data-theme="…"]` ; le serveur pose l'attribut `data-theme` dans le HTML d'après le professionnel concerné. **Retenue** : un seul fichier de styles, aucun JavaScript, aucun clignotement (le HTML arrive déjà avec le bon thème), et un écran écrit une fois s'affiche juste dans les trois thèmes.
4. **Thème choisi dans le navigateur** (script qui lit le thème puis l'applique). **Rejetée** : clignotement au chargement, JavaScript en plus sur la page de réservation, et le navigateur du client ne connaît pas le thème du professionnel.

### 2. Les polices
1. **Polices chargées chez Google Fonts.** **Rejetée** : l'adresse IP de chaque client part chez Google ; requête vers un autre site sur un réseau lent.
2. **Les trois familles déclarées dans la mise en page racine avec préchargement** (réglage par défaut de `next/font`). **Rejetée** : le préchargement se fait par route, pas par thème ; chaque page préchargerait **toutes** les familles, soit environ trois fois plus de polices sur C1.
3. **Les familles servies par notre site (`next/font`), préchargement désactivé, chacune exposée dans une variable CSS ; le thème choisit la sienne.** **Retenue** : le navigateur ne télécharge que la famille utilisée par le texte affiché, et seulement les alphabets présents (latin, arabe). Le texte s'affiche tout de suite avec la police du téléphone puis bascule (`swap`) : l'affichage n'attend pas la police.
4. **Une police unique pour tous les thèmes.** Écartée : contraire à la décision 19 (chaque thème a sa police).

### 3. Où ranger le thème
1. **Colonne `theme` sur `Professional`**, liste fermée, valeur par défaut A. **Retenue** : un seul choix par professionnel, lu à chaque affichage avec le reste du profil, sans requête de plus.
2. Table de réglages à part (clé, valeur). **Rejetée** : plus de code pour un seul réglage.

### 4. La page de présentation
1. **Page du même site Next.js, rendue à l'avance (statique), à `/` en français et `/ar` en arabe.** **Retenue** : même dépôt et mêmes outils ; page très légère ; deux adresses, donc deux langues trouvables par les moteurs de recherche (recommandation de Google).
2. Site à part (outil de création de site, autre hébergeur). **Rejetée** : un second outil à tenir, une autre identité à recopier, et le passage vers la création du compte serait moins fluide.
3. Une seule adresse `/`, langue selon le cookie. **Rejetée** : un moteur de recherche ne verrait qu'une langue.

## Décision

### Identifiants (code en anglais)
- Thèmes : `CLAY` (A « Argile »), `NIGHT_SAFFRON` (B « Nuit et safran »), `INK` (C « Encre »). Dans le CSS : `data-theme="clay"`, `"night-saffron"`, `"ink"`. Identité du produit : `data-theme="brand"`, **jamais proposée dans le menu**.
- Base de données : énumération Prisma `Theme { CLAY NIGHT_SAFFRON INK }` ; colonne `Professional.theme`, obligatoire, **par défaut `CLAY`**.
- `packages/domain` : la liste des thèmes et le thème par défaut (constantes pures) ; aucune couleur dans `domain`.

### Application d'un thème
- Les jetons (« design tokens » : les réglages nommés de couleurs, polices, arrondis, ombres) sont **sémantiques** et en anglais : par exemple `--color-primary`, `--color-primary-hover`, `--color-on-primary`, `--color-primary-soft`, `--color-accent`, `--color-page`, `--color-surface`, `--color-text`, `--color-text-muted`, `--color-border-input`, `--color-border-subtle`, `--color-disabled`, `--color-on-disabled`, `--radius-control`, `--radius-card`, `--radius-pill`, `--shadow-card`, `--font-body`, `--icon-stroke`. **La liste exacte vient du système de thèmes du designer** (`docs/design/themes.md`, parties 3 et 4 ; les noms ci-dessus ne sont que des exemples : voir « Complément du 2026-12-14 », point 3).
- Les **couleurs d'état** (confirmé, en attente, annulé ou erreur) sont **communes** aux trois thèmes et à l'identité du produit (`docs/design/identite-visuelle.md`).
- `@theme` déclare ces jetons **sans `inline`** (pour que les classes utilitaires lisent la variable) et **vide la palette par défaut de Tailwind** (`--color-*: initial`, `--font-*: initial`) : une couleur hors du système (`bg-red-500`, code couleur en dur) n'existe pas et ne peut pas être utilisée.
- Un fichier par jeu de valeurs dans `apps/web` (`styles/themes/clay.css`, `night-saffron.css`, `ink.css`, `brand.css`), chacun sous son sélecteur `[data-theme="…"]`. Coût : quelques centaines d'octets de CSS par thème.
- **Le serveur pose `data-theme`** sur l'élément racine de chaque groupe de pages (mise en page Next.js), jamais le navigateur :
  - espace du professionnel (P2 à P11) : thème du professionnel connecté ;
  - pages vues par ses clients : C1 à C3 (`/{slug}`) d'après le professionnel du lien ; C4 et C5 (`/rdv/{jeton}`, `/visio/{jeton}`) d'après le professionnel du rendez-vous ; C4 ouvert depuis « Mes rendez-vous » d'après le professionnel de ce rendez-vous ;
  - tout le reste : identité du produit (liste ci-dessous).
- La couleur de la barre du navigateur (`theme-color`) suit le jeu affiché, par page.
- Changer de thème (menu « Thème », écran P10) enregistre la colonne puis **invalide le cache** des pages du professionnel ; l'affichage suivant prend le nouveau thème, chez lui comme chez ses clients. Aucun rendez-vous, aucun lien n'est modifié.

### Où s'applique l'identité du produit (et jamais un thème)
| Endroit | Pourquoi |
|---|---|
| Page de présentation (`/`, `/ar`) | Elle représente le produit (décision 19.2). |
| P1 Connexion / inscription du professionnel (`/pro/connexion`) | On ne connaît pas encore le professionnel ; c'est la suite de la page de présentation. Dès P2, son thème s'applique (A pour un nouveau compte). |
| C6 Connexion du client et C7 « Mes rendez-vous » | Pages communes à plusieurs professionnels. |
| Pages communes : confidentialité, demande de suppression de compte, page « introuvable », lien expiré, page « hors ligne » | Aucun professionnel n'est connu, ou la page vaut pour tous. |
| Icône, nom et écran de démarrage de l'appli Android ; icône du site ajouté à l'écran d'accueil ; manifeste | **Une seule appli pour tous** les professionnels. À l'intérieur de l'appli, l'espace du professionnel prend son thème. |
| E-mail du code de connexion ; icône des notifications | Messages du produit. |
| Aperçu générique du lien (page de présentation, professionnel inconnu) | Partage du produit lui-même. |

**Aperçu du lien d'un professionnel** (`/{slug}` collé dans WhatsApp) : l'image prend les **couleurs de son thème** (c'est sa page), avec la police de son thème si l'arabe s'y affiche bien, sinon la police du produit (essai au ticket 017). Un petit rappel du produit reste possible ; le designer en décide. Les messages WhatsApp sont du texte : aucun thème.

**Écran de visio (C5)** : sous le thème du professionnel ; le designer décide s'il garde un fond sombre commun (proposition de `docs/design/identite-visuelle.md`).

La police de l'identité du produit est choisie par le designer ; **recommandation** : réutiliser l'une des trois familles, pour ne pas ajouter une quatrième police à tenir. Sinon, même règle de chargement.

### Polices
- Les familles des thèmes (Cairo ; Readex Pro ; IBM Plex Sans et IBM Plex Sans Arabic) et celle du produit sont chargées par `next/font` (servies par notre site), **`preload: false`**, `display: 'swap'`, alphabets latin et arabe, deux graisses (400 et 600) ou une police variable si elle existe et pèse moins.
- Chacune est exposée dans une variable (`--font-cairo`, `--font-readex`, `--font-plex`, `--font-plex-arabic`) ; chaque jeu de thème fixe `--font-body` sur la sienne, plus une police de secours du système.
- Résultat attendu : une page ne télécharge **qu'une famille** (deux pour C en arabe : Plex Arabic pour le texte, Plex Sans pour les chiffres et les noms en lettres latines), et seulement les alphabets affichés. *Corrigé le 2026-12-15 (ticket 032-a)* : **une seule famille partout**, y compris C en arabe (IBM Plex Sans Arabic contient les lettres latines et les chiffres) ; budget confirmé à 100 Ko, mesuré sur le **corps des fichiers** (voir « Complément du 2026-12-15 »).
- **Effet sur le budget de la page de réservation (partie 11)** : aucun sur le JavaScript (les polices ne sont pas du JavaScript) ; le texte s'affiche sans attendre la police. Nouvelle règle du budget : **une seule famille téléchargée par page** (C en arabe : deux) et **au plus 100 Ko de polices transférées sur C1** dans chaque thème et chaque langue [ESTIMATION à confirmer par mesure au ticket 032-a ; si une famille dépasse, le designer et l'architecte réduisent : une graisse de moins, ou police variable]. Sans préchargement, la police arrive un peu plus tard qu'avec : c'est accepté, puisque le texte est lisible tout de suite.

### Page de présentation
- **Adresse** : `/` (français) et `/ar` (arabe), liées par `hreflang` et une adresse canonique ; sélecteur de langue qui mène d'une adresse à l'autre. Le reste du site garde la langue par cookie (inchangé). Le mot `ar` (comme `fr`, `en`, `pro`, `confidentialite`, `suppression-compte`) rejoint la liste des mots refusés comme lien de professionnel (ticket 009).
- **Rendu** : page rendue à l'avance au moment de la construction (statique), servie telle quelle ; aucune donnée de professionnel ni de client ; un professionnel déjà connecté voit son accès à son espace (détail visuel : designer). *Précisé le 2026-12-14 (complément, point 1)* : la page est **identique pour tous** ; un professionnel connecté qui suit « Créer votre compte » ou « Se connecter » est envoyé dans son espace par P1.
- **Légèreté** : même budget que C1 (JavaScript initial ≤ 100 Ko compressé — *150 Ko pour cette page et 180 Ko pour C1 depuis le 2026-12-15, voir « Complément 2 du 2026-12-15 »* —, affichage principal ≤ 2,5 s sur réseau mobile lent, polices ≤ 100 Ko) ; pas de vidéo ; images au format moderne, dimensionnées, chargées en différé sous la ligne de flottaison ; mesure Lighthouse en CI.
- **Référencement** : titre et description par langue ; image d'aperçu du produit ; `sitemap.xml` et `robots.txt` **en production seulement** (la recette reste interdite aux moteurs, ticket 005) ; pages indexables : la page de présentation et la page de confidentialité ; jamais `/pro/…`, `/rdv/…`, `/visio/…`, `/mes-rendez-vous`. Indexation des pages `/{slug}` des professionnels : **à trancher par le PO** au ticket 033, proposition « non indexées en V1 ».
- **Deux langues** : mêmes textes en `fr` et `ar`, vouvoiement, fixés par le PO ; accroche réécrite au « vous » (`docs/design/principes.md`, 3.4).
- **Action principale** : « Créer mon compte » → P1 ; tant que la page n'existe pas, `/` redirige vers P1.
- **Contenu** : la page présente l'outil lui-même, avec ce qui est dans le périmètre de `CLAUDE.md` (lien à partager, réservation, rappel WhatsApp avec « je confirme / j'annule », visio), **sans prix, sans témoignage et sans chiffre inventé**.
- **Les thèmes n'y sont pas mentionnés** (précision du porteur du 2026-12-14 : « faut pas parler de theme sur la page ! ») : ni vitrine des trois thèmes, ni phrase sur le thème attribué à l'inscription. Même règle pour P1 (connexion et inscription). Les thèmes n'apparaissent que dans l'espace du professionnel, au menu « Thème » (P10). Le thème A est attribué d'office à la création du compte, **sans écran ni texte qui l'annonce**.

### Ce qui reste hors périmètre
Choix libre des couleurs et des polices ; logo ou photo téléversés ; plus de trois thèmes ; un thème différent pour l'espace du professionnel et pour ses clients ; sous-domaine par professionnel ; nom de domaine propre au professionnel ; thème sombre (question du designer, sans réponse à ce jour : rien n'est prévu en V1). Aucun ticket n'est créé pour ces points (partie 13.4 de l'architecture).

### Stratégie de test
Trois thèmes × deux langues × deux tailles d'écran = **douze combinaisons par écran**. Le thème ne change **ni le comportement ni les textes**, seulement l'apparence. D'où :
1. **Une fois pour tous les écrans** (ticket 032-a) :
   - test unitaire : chaque jeu (A, B, C, produit) définit **tous** les jetons ; aucun manque ;
   - test unitaire : les **contrastes** de chaque jeu sont calculés automatiquement (formule WCAG 2) pour les paires déclarées par le designer (texte sur fond, texte sur bouton principal, bords de champs, contour du focus) : 4,5:1 pour le texte, 3:1 pour les bords et le focus ;
   - garde-fou : palette par défaut de Tailwind vidée, et test qui refuse un code couleur en dur hors des fichiers de thème ;
   - test de réseau (Playwright) : sur C1, dans chaque thème et chaque langue, **une seule famille** de police est téléchargée (deux pour C en arabe) et le total reste sous le seuil.
2. **Par écran** (chaque ticket d'écran) :
   - les tests de **comportement** (Playwright, `fr` et `ar`, téléphone et ordinateur, Chromium et WebKit) tournent dans le **thème A** seulement, comme prévu avant les thèmes ;
   - **captures en matrice réduite** : 6 captures au lieu de 12, qui couvrent chaque paire (thème et langue, thème et taille, langue et taille) au moins une fois : A-fr-téléphone, A-ar-ordinateur, B-ar-téléphone, B-fr-ordinateur, C-fr-téléphone, C-ar-ordinateur ; jointes à la PR et validées par le porteur ;
   - **contrôle axe dans les trois thèmes** (format téléphone, en `fr`) : le contraste dépend du thème, pas de la langue ;
   - **police agrandie à 200 %** : dans le thème A (`fr` et `ar`, comme avant) **et** dans le thème dont la police est la plus large (mesuré au ticket 032-a ; a priori B, Readex Pro), en `ar` à 320 px ;
   - écrans à l'identité du produit (P1, C6, C7, page de présentation, pages communes) : vérifiés **une fois**, dans l'identité du produit, plus un test qui prouve qu'aucun thème de professionnel ne s'y applique.
3. **Données d'essai** : le jeu de démonstration (`pnpm db:seed`) a **un professionnel par thème** ; les tests ouvrent simplement sa page ou se connectent en son nom. Aucun mécanisme spécial « forcer le thème » dans le produit.
4. **Performance** : Lighthouse sur C1 dans les trois thèmes (les polices diffèrent), et sur la page de présentation.
5. **Sur appareil** : essai du porteur dans le thème A (et dans le thème qu'il choisit pour lui-même) ; les autres thèmes par les captures.

**Ce que cette stratégie ne couvre pas** : 6 des 12 combinaisons ne sont pas capturées écran par écran (par exemple B en `fr` sur téléphone) ; la police agrandie n'est pas vérifiée dans chaque thème ; les thèmes B et C ne sont pas essayés à la main sur appareil à chaque ticket ; le lecteur d'écran n'est essayé que dans un thème (il ne dépend pas des couleurs) ; le rendu quand le téléphone force lui-même un mode sombre. La vérification finale (ticket 029) repasse les parcours principaux dans les trois thèmes.

## Choix du porteur
Décision 19 du 2026-12-14 (« toutes ces directions proposées doivent être au choix via un menu thème » ; thème habillant tout l'espace du professionnel et ses clients ; page du produit « très bien designée » ; thème A par défaut). Précision du porteur du 2026-12-14, en voyant un brouillon du designer : « faut pas parler de theme sur la page ! » — la page de présentation et P1 ne parlent pas des thèmes (partie « Page de présentation » ci-dessus). La mécanique ci-dessus ne demande pas de choix au porteur. Elle lui demande deux validations visuelles, dans le cadre du jalon 3 bis : le **système des trois thèmes** et l'**identité du produit** (couleurs, police, logo une fois le nom choisi), avant le premier écran codé.

## Conséquences
- \+ Un écran s'écrit une fois et s'affiche dans les trois thèmes et l'identité du produit ; ajouter un thème plus tard = un fichier de valeurs et ses captures.
- \+ Aucun JavaScript ni clignotement : le HTML arrive avec le bon thème ; la page de réservation reste dans son budget.
- \+ Les contrastes de chaque thème sont vérifiés automatiquement, une fois pour tous les écrans.
- − Travail en plus : un jeu de jetons et une police par thème, plus l'identité du produit (ticket 032-a, M) ; le thème qui suit le professionnel (032-b, S) ; le menu « Thème » (032-z, S) ; la page de présentation (033, M).
- − Vérification en plus : 6 captures par écran au lieu de 2 à 4, et un contrôle axe dans chaque thème ; la maquette de chaque écran doit être validée dans les trois thèmes (le designer peut ne dessiner que A et laisser les autres aux captures, à sa décision).
- − Le thème A, par défaut, est celui où l'annulation (rouge) se distingue le moins de l'action principale (terre cuite) : le designer fixe une règle pour les boutons qui détruisent (par exemple contour, icône et mot, jamais le bouton plein du thème).
- − Un aperçu de lien déjà partagé dans WhatsApp n'est pas mis à jour quand le professionnel change de thème (WhatsApp garde l'image en mémoire) [NON VÉRIFIÉ, comportement courant].
- Garde-fou : test de complétude et de contraste des jetons ; palette Tailwind vidée et test « pas de couleur en dur » ; test réseau « une seule famille de police » sur C1 ; test « pages du produit sans thème de professionnel » ; Lighthouse en CI sur C1 et la page de présentation.

## Complément du 2026-12-14 (architecte, après la revue + QA du ticket 007)
Trois points laissés ouverts par le ticket 007. Ils précisent la mise en œuvre de cette fiche sans changer aucun choix validé par le porteur ; aucun ne lui demande de décision.

Documentation vérifiée le 2026-12-14 :
- Next.js, `layout.js` (page mise à jour le 2026-12-01) : on peut avoir **plusieurs mises en page racines** ; « toute mise en page sans `layout.js` au-dessus d'elle est une mise en page racine », par groupes de pages `(nom)` ou en omettant `app/layout.js` ; passer d'une mise en page racine à une autre recharge toute la page ; une mise en page racine placée sous un segment variable (`app/[lang]/layout.js`) donne des « paramètres racines » lisibles par `next/root-params` — https://nextjs.org/docs/app/api-reference/file-conventions/layout **[VÉRIFIÉ le 2026-12-14]**.
- Next.js, groupes de pages (page mise à jour le 2025-06-16) : deux groupes ne doivent pas mener à la même adresse ; sans `app/layout.js`, la page d'accueil `/` doit être dans l'un des groupes — https://nextjs.org/docs/app/api-reference/file-conventions/route-groups **[VÉRIFIÉ le 2026-12-14]**.
- Next.js, `not-found.js` (page mise à jour le 2026-11-23) : `global-not-found.js`, **expérimental** (option `experimental.globalNotFound`), sert la page 404 des adresses inconnues quand l'application a plusieurs mises en page racines — https://nextjs.org/docs/app/api-reference/file-conventions/not-found **[VÉRIFIÉ le 2026-12-14]**. Le comportement exact sans ce fichier, avec nos groupes, **[NON VÉRIFIÉ]** : test au ticket 039.
- next-intl, routage et configuration : sans `next/root-params`, next-intl rend les pages **à la demande** dès qu'une fonction de traduction tourne côté serveur ; `setRequestLocale(locale)`, appelé dans chaque mise en page et chaque page, permet le rendu à l'avance ; `getRequestConfig` peut recevoir une langue imposée par l'appelant (`getTranslations({ locale, namespace })`) ; `next/root-params` est la méthode actuelle mais suppose une mise en page racine sous un segment `[locale]` ; il ne fonctionne pas dans les actions serveur ni les gestionnaires de routes — https://next-intl.dev/docs/routing/setup, https://next-intl.dev/docs/usage/configuration, https://next-intl.dev/blog/nextjs-root-params **[VÉRIFIÉ le 2026-12-14]**.
- next-intl, TypeScript : vérification des clés par augmentation de l'interface `AppConfig` du module `next-intl` (`Locale`, `Messages`) ; arguments des messages vérifiés seulement avec l'option expérimentale `createMessagesDeclaration` — https://next-intl.dev/docs/workflows/typescript **[VÉRIFIÉ le 2026-12-14]**. La cause exacte du non-fonctionnement constaté au ticket 007 (interface déclarée dans `use-intl`, que pnpm ne rend pas visible depuis `apps/web`) **[NON VÉRIFIÉE dans un texte officiel]** : la piste « dépendance directe » est prouvée ou écartée par le garde-fou du ticket 039.

### 1. Page de présentation rendue à l'avance, reste du site en langue par cookie
**Problème** : depuis le ticket 007, la mise en page racine unique lit le cookie de langue ; toutes les pages sont donc rendues à la demande, et `/`, `/ar` ne peuvent pas être statiques. Une mise en page racine pose `<html lang dir>` et ne connaît pas l'adresse de la page qu'elle entoure : la langue d'une page statique doit donc être connue **par la mise en page elle-même**.

**Options** :
1. **Segment `[locale]` à la racine** (`app/[locale]/…`, méthode recommandée par next-intl avec `next/root-params`). **Rejetée** : il occuperait le premier niveau d'adresse, déjà pris par les pages des professionnels `/{slug}` (étape 4) ; Next.js refuse deux segments variables de noms différents au même niveau. Il obligerait aussi à préfixer toutes les adresses par la langue, alors que le reste du site garde la langue par cookie (choix de cette fiche).
2. **Réécriture d'adresse** (`/` et `/ar` réécrites vers une page cachée `…/[lang]`). **Rejetée** : deux adresses par page à tenir et à exclure de l'index, pour le même résultat que l'option 3.
3. **Plusieurs mises en page racines, langue fixée par le fichier** (avis de la QA). **Retenue** :
   - `app/(app)/layout.tsx` : la mise en page actuelle, langue par cookie, inchangée. Elle couvre tout le reste : espace du professionnel (`/pro/…`), pages des clients (`/{slug}`, `/rdv/…`, `/visio/…`), C6, C7, pages communes, page d'exemple. Ces pages restent rendues à la demande, ce qui ne coûte rien : elles dépendent déjà de la session, du professionnel ou du jeton.
   - `app/(landing)/layout.tsx` et `page.tsx` : `/`, en français.
   - `app/ar/layout.tsx` et `page.tsx` : `/ar`, en arabe (mise en page racine de son dossier).
   - Les deux mises en page de la page de présentation sont minces : elles appellent un même composant partagé avec la langue (`fr` ou `ar`), posent `lang`, `dir`, `data-theme="brand"`, et ne chargent que les polices de l'identité du produit.
   - Les gestionnaires de routes (`/langue`, `/api/…`) restent hors des groupes.
4. Une page de présentation hors de Next.js. Déjà rejetée (option 4.2 ci-dessus).

**Langue fixée par l'adresse** : dans ces deux mises en page et leurs pages, `setRequestLocale(locale)` est appelé en premier, et les métadonnées utilisent `getTranslations({ locale, namespace })`. `src/i18n/request.ts` regarde d'abord la langue imposée (`locale`, puis `requestLocale`) ; s'il y en a une, valide, il **ne lit ni cookie ni en-tête**. Sinon, rien ne change : cookie, puis langue du navigateur, puis `fr`. On garde `setRequestLocale` (méthode « ancienne » de next-intl, toujours prise en charge dans la version figée 4.17.3) parce que la méthode nouvelle exige l'option 1.

**Conséquences** :
- Le premier déplacement (`app/layout.tsx` → `app/(app)/layout.tsx`) est fait **une fois, tôt**, par le petit ticket 039, avant 008 et 032-a, pour que les tickets menés en parallèle ne déplacent pas les mêmes fichiers. Le ticket 033 ajoute les deux mises en page de la page de présentation et supprime la page d'accueil provisoire de `(app)` (deux groupes ne peuvent pas servir `/`).
- Passer de la page de présentation à P1 recharge toute la page (changement de mise en page racine) : sans effet, c'est un lien ordinaire.
- **Page identique pour tous** : la page statique ne sait pas qui est connecté. « Créer votre compte » et « Se connecter » mènent à P1, qui envoie un professionnel déjà connecté dans son espace (ticket 008) ; « Mes rendez-vous » mène à `/mes-rendez-vous`, qui envoie un client non connecté vers C6 (noté au ticket 027-b) ; ce lien n'apparaît sur la page de présentation qu'une fois le compte client rendu visible (interrupteur `CLIENT_ACCOUNT_VISIBLE`, lu à la construction de la page, ticket 027-z). La variante d'en-tête « Ouvrir votre espace » (maquette, planche 4a) **n'est pas retenue en V1** : elle demanderait soit du JavaScript qui interroge le serveur (poids, clignotement), soit une page rendue à la demande.
- **La langue suit le visiteur** : les liens de la page de présentation vers le reste du site (P1, « Mes rendez-vous », confidentialité) passent par `/langue?vers=<langue de la page>&retour=…`, qui retient la langue dans le cookie puis renvoie à la page voulue : un professionnel venu de `/ar` arrive sur P1 en arabe. Le lien de langue de la page de présentation mène directement à l'autre adresse (`/` ↔ `/ar`), sans cookie. `/langue` n'est pas indexée (`robots.txt`).
- **Pas de redirection automatique** de `/` vers `/ar` selon la langue du navigateur ou le cookie : Google déconseille de rediriger d'après la langue supposée du visiteur (le robot ne verrait jamais l'une des deux pages), et la page resterait à la demande. Le lien de langue est visible en haut de page. Le PO peut rouvrir le point.
- **Adresses inconnues** : sans `app/layout.tsx`, la page 404 des adresses qui ne correspondent à rien est vérifiée au ticket 039 ; au besoin `app/global-not-found.tsx` (expérimental, prévu pour ce cas). *Précisé le 2026-12-15* : le 039 a montré que ce fichier est nécessaire (sans lui, Next.js sert une 404 nue, sans `lang` ni styles). Il est provisoire (import interne de Next.js, toujours en `fr`) ; le ticket 032-b le remplace par la page « introuvable » à l'identité du produit, avec un texte court dans les deux langues, puisque cette page générée à l'avance ne peut pas lire le cookie.
- **Preuve** : le ticket 033 ajoute un test qui échoue si `/` ou `/ar` cessent d'être rendues à l'avance (lecture du résultat de `next build`, au choix du développeur).

### 2. Clés de traduction vérifiées par TypeScript
**Problème** : une faute de frappe dans `t("…")` ne se voit qu'à l'écran ; le test du ticket 007 vérifie la parité `fr` / `ar` des fichiers, pas les appels.

**Décision** : augmentation `AppConfig` du module `next-intl` (`Locale` = `AppLocale`, `Messages` = type des messages français de `@rdv/i18n`), dans `apps/web/src/i18n/app-config.ts`. Pour qu'elle atteigne l'interface déclarée dans `use-intl`, **`use-intl` devient une dépendance directe de `apps/web`, à la version déjà verrouillée** (celle qu'installe next-intl ; ce n'est pas une montée de version). Garde-fou : un fichier de vérification de types avec des appels faux marqués `@ts-expect-error`, pour que `pnpm typecheck` échoue si l'augmentation cesse un jour de s'appliquer. Arguments des messages (`{nom}`) : non vérifiés pour l'instant (option expérimentale ; la parité des fichiers et les tests d'écran suffisent).

**Où** : ticket 039, avant 008 (premier écran qui ajoute beaucoup de clés). Rejeté : « au début de 008 » (008 et 032-a doivent partir de la même base ; et 008 est déjà de taille M).

**Si la dépendance directe ne suffit pas** : le développeur de 039 le prouve par le garde-fou, n'élargit pas le levage de paquets de pnpm pour tout le dépôt de sa propre initiative, et revient vers l'architecte.

**Corrigé le 2026-12-15 (après le ticket 039)** : la contre-épreuve du développeur et de la QA montre que la dépendance directe à `use-intl` **n'est pas nécessaire** : l'augmentation du module `next-intl` atteint l'interface de `use-intl` par la résolution propre à next-intl. Elle est retirée au début du ticket 008. Seuls restent `app-config.ts` et le garde-fou `@ts-expect-error`.

### 3. Noms des jetons
- **`--font-body`** est le nom officiel de la police du texte courant (remplace `--font-family` de `themes.md` et de la maquette). Raison : dans Tailwind, l'espace `--font-*` donne la classe `font-body` ; `--font-family` donnerait `font-family`, ambigu.
- **`--font-heading`** (police des grands titres) et **`--radius-button`** (arrondi des boutons) sont **ajoutés** à la liste des jetons de chaque jeu. Dans les trois thèmes : `--font-heading` = `--font-body`, `--radius-button` = `--radius-control`. Dans l'identité du produit : titres en Fraunces / Noto Naskh Arabic, boutons en pilule, champs à 12 px ; sans ces deux jetons, la piste « Carnet » validée par le porteur ne peut pas s'afficher.
- La liste de référence est **`docs/design/themes.md`, parties 3 et 4**, mise à jour le 2026-12-14 ; c'est elle que suit le test de complétude du ticket 032-a. Les noms d'exemple de la partie « Application d'un thème » ci-dessus qui en diffèrent (`--color-page`, `--color-border-subtle`, `--color-disabled`, `--color-on-disabled`, `--icon-stroke`) sont remplacés par ceux de `themes.md` (`--color-bg`, `--color-border`, `--color-disabled-bg`, `--color-disabled-text` ; le trait des icônes est commun à tous les thèmes, ce n'est pas un jeton).

## Complément du 2026-12-15 (architecte, après la revue + QA du ticket 032-a)
Mesures du ticket 032-a (page d'exemple, Chromium, en-têtes compris) : Argile 64,2 Ko ; Nuit et safran 54,2 Ko ; Encre 40,0 Ko en `fr`, **98,8 Ko en `ar`** (IBM Plex Sans Arabic : 4 fichiers, 400 et 600, alphabets arabe et latin ; pas de version « variable ») ; identité du produit 18,4 Ko en `fr`, 68,5 Ko en `ar`.

1. **Budget de polices : 100 Ko par page, confirmé, mesuré sur le corps des fichiers** (sans les en-têtes HTTP).
   - Les en-têtes dépendent de l'hébergeur (Render ajoute les siens) et pas de nos choix : les compter ferait échouer le test pour une raison étrangère aux polices.
   - **Pas de marge à 110 Ko.** La page d'exemple charge déjà les quatre fichiers de Plex Sans Arabic (les deux graisses, l'arabe et le latin) : un vrai écran arabe en Encre ne peut rien ajouter de plus, sauf un alphabet supplémentaire (par exemple « latin étendu » pour un nom avec des lettres rares). Ça, c'est un vrai changement de budget, que le test doit signaler.
   - **On ne retire pas la graisse 600 de Plex Sans Arabic** : le navigateur fabriquerait un faux gras pour les titres et les boutons d'Encre en arabe, moins net que le thème validé par le porteur.
   - **Si le test échoue un jour** : regarder quel fichier s'est ajouté. Si c'est un alphabet rare, l'architecte décide (le limiter ou relever le seuil, décision datée). Ne jamais relever le seuil sans décision écrite.
2. **Encre en arabe : une seule famille** (IBM Plex Sans Arabic, qui contient les lettres latines et les chiffres), au lieu de deux. Rendu identique sur les captures (avis de la QA) ; un fichier de moins. La règle devient : **une seule famille de police par page, dans tous les jeux et toutes les langues.**
3. **Nom de l'autre langue dans la police du système** (avis du designer, `docs/revues/2026-12-15-032a-points-visuels-designer.md`) : **confirmé**, au ticket 032-b. Le mot « العربية » sur une page française faisait télécharger tout le fichier arabe de la police du thème (+23 à +31 Ko). Mise en œuvre : une **variable commune `--font-system`**, définie une seule fois dans `common.css` (la pile du système déjà utilisée comme police de secours), et non un jeton par thème : elle ne varie pas d'un thème à l'autre, et la liste de référence de `themes.md` partie 3 ne change pas. Les jeux ne la redéfinissent pas ; leur pile de secours peut la reprendre.

## Complément 2 du 2026-12-15 (architecte, ticket 033) — budget de JavaScript initial
**Décision : 150 Ko pour une page sans code client propre (page de présentation `/` et `/ar`), 180 Ko pour C1 ; l'affichage principal ≤ 2,5 s reste le critère qui compte.**
- **Constat** (ticket 033) : 134,4 Ko compressés sur `/` et `/ar`, alors que la page n'a **aucun** composant client. C'est le socle de Next.js 16 et React 19, chargé sur toutes les pages. Le seuil de 100 Ko, fixé le 2026-12-14 (ADR 001, partie 11 de l'architecture) **avant** de mesurer ce socle, ne peut donc être tenu par aucune page. Ce qu'il protégeait est tenu : affichage principal ≈ 950 ms en réseau mobile lent simulé (budget 2,5 s), polices 17,7 Ko (`fr`) et 67,1 Ko (`ar`).
- **Servir ces pages autrement : écarté.** Next.js n'a pas de réglage simple pour livrer une page sans son socle. Une page HTML à part, ou un second outil pour elle seule, ferait deux façons de construire le site, et casserait le lien de langue, le passage vers la connexion et les tests communs, pour gagner une trentaine de Ko sur un écran déjà affiché en moins d'une seconde. Pas proportionné.
- **Nouveaux seuils** : **150 Ko** pour la page de présentation (socle mesuré + ≈ 15 Ko de marge pour les mises à jour mineures de Next.js et React) ; **180 Ko** pour C1 (ticket 014 : même socle + ≈ 45 Ko pour le choix du jour et de l'heure, son seul code client). Toute autre page publique sans code client propre (confidentialité, suppression de compte, introuvable) suit le seuil de 150 Ko si un ticket la mesure.
- **Mesure, inchangée** : somme des **corps transférés** (compressés, sans les en-têtes HTTP, comme pour les polices) des ressources de type `script` reçues au chargement de la page, dans Chromium, sur le site construit pour la livraison (`pnpm test:e2e`, serveur `next start`, compression gzip). En production, Render peut compresser mieux (Brotli) : la mesure du test est donc prudente.
- **`test.fail` retiré** : un test marqué « échec attendu » ne protège plus rien (une hausse à 200 Ko passerait inaperçue). Il est remplacé par le test strict au nouveau seuil, qui passe aujourd'hui.
- **Si le test échoue un jour** : regarder ce qui a grossi. Code de la page → l'alléger dans le ticket. Socle, après une montée de version de Next.js ou de React (toujours par un ticket) → l'architecte décide, par une décision datée. Ne jamais relever le seuil sans décision écrite.
- Remplace, pour le JavaScript, le « ≤ 100 Ko » de l'ADR 001, de la partie 11 de l'architecture, de la partie « Page de présentation » ci-dessus (Légèreté) et des tickets 014 (CA6) et 033 (CA5). Les autres budgets (affichage principal 2,5 s, polices 100 Ko) ne changent pas.
