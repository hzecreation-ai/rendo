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
- Les jetons (« design tokens » : les réglages nommés de couleurs, polices, arrondis, ombres) sont **sémantiques** et en anglais : par exemple `--color-primary`, `--color-primary-hover`, `--color-on-primary`, `--color-primary-soft`, `--color-accent`, `--color-page`, `--color-surface`, `--color-text`, `--color-text-muted`, `--color-border-input`, `--color-border-subtle`, `--color-disabled`, `--color-on-disabled`, `--radius-control`, `--radius-card`, `--radius-pill`, `--shadow-card`, `--font-body`, `--icon-stroke`. **La liste exacte vient du système de thèmes du designer.**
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
- Résultat attendu : une page ne télécharge **qu'une famille** (deux pour C en arabe : Plex Arabic pour le texte, Plex Sans pour les chiffres et les noms en lettres latines), et seulement les alphabets affichés.
- **Effet sur le budget de la page de réservation (partie 11)** : aucun sur le JavaScript (les polices ne sont pas du JavaScript) ; le texte s'affiche sans attendre la police. Nouvelle règle du budget : **une seule famille téléchargée par page** (C en arabe : deux) et **au plus 100 Ko de polices transférées sur C1** dans chaque thème et chaque langue [ESTIMATION à confirmer par mesure au ticket 032-a ; si une famille dépasse, le designer et l'architecte réduisent : une graisse de moins, ou police variable]. Sans préchargement, la police arrive un peu plus tard qu'avec : c'est accepté, puisque le texte est lisible tout de suite.

### Page de présentation
- **Adresse** : `/` (français) et `/ar` (arabe), liées par `hreflang` et une adresse canonique ; sélecteur de langue qui mène d'une adresse à l'autre. Le reste du site garde la langue par cookie (inchangé). Le mot `ar` (comme `fr`, `en`, `pro`, `confidentialite`, `suppression-compte`) rejoint la liste des mots refusés comme lien de professionnel (ticket 009).
- **Rendu** : page rendue à l'avance au moment de la construction (statique), servie telle quelle ; aucune donnée de professionnel ni de client ; un professionnel déjà connecté voit son accès à son espace (détail visuel : designer).
- **Légèreté** : même budget que C1 (JavaScript initial ≤ 100 Ko compressé, affichage principal ≤ 2,5 s sur réseau mobile lent, polices ≤ 100 Ko) ; pas de vidéo ; images au format moderne, dimensionnées, chargées en différé sous la ligne de flottaison ; mesure Lighthouse en CI.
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
