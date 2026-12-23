# BUG-021 — C6 : à 320 px avec la police à 200 %, l'encadré d'erreur est si étroit que les mots se coupent au milieu

- **Statut** : corrigé — fusionné dans develop (19/12/2026, PR #107)
- **Gravité** : mineure (rien ne déborde et tout reste lisible, mais la lecture est hachée ; accessibilité de niveau « courant », cas extrême)
- **Trouvé le** : 19/12/2026, par la QA du ticket 027-f (signalé par le développeur, vu sur ses captures)
- **Tickets liés** : 027-a (écran C6, composant `Message`), 027-f (encadré 4g « après coup »), BUG-020 (même largeur extrême, champ du code)
- **Branche** : `fix/BUG-021-encadre-etroit-320px`

## Étapes pour reproduire
1. Allumer `CLIENT_ACCOUNT_VISIBLE`, ouvrir `/connexion` dans une fenêtre de 320 px de large, police à 200 %.
2. Demander un code ; au second temps, faire arriver un statut « failed » 131026 (e2e : `sendWhatsAppStatus`), ou appuyer sur « Recevoir un nouveau code » après un refus.
3. Regarder l'encadré 4g, en français et en arabe, et la phrase « Nous avons envoyé un code … au {numéro}. » au-dessus.

## Attendu
Le texte de l'encadré passe à la ligne entre les mots ; aucun mot n'est coupé ; la ponctuation reste collée à son mot.

## Obtenu
Captures du développeur (non versionnées) : `c6-{fr,ar}-320px-200pc-4g-sans-whatsapp.png`.
- La colonne de texte de l'encadré ne fait qu'environ 128 px (à 200 %, 1 rem = 32 px) : marges de la page `px-5` (2 × 40 px), marges de l'encadré `px-3.5` (2 × 28 px), trait de 4 px, icône (~1 em) et écart `gap-2.5` (20 px), tous en rem, donc doublés avec la police.
- Un mot plus large que cette colonne est coupé n'importe où par `[overflow-wrap:anywhere]`, posé sur le conteneur de la page (`connexion/page.tsx`) : « WhatsAp / p. » en français ; en arabe, « الإلكتروني / . » (le point final seul sur sa ligne), un mot par ligne.
- Le numéro rappelé au-dessus passe à la ligne entre deux groupes de chiffres (« +212 6 19 51 38 / .36 » en arabe, « … 69 / 09. » en français). C'est un passage à la ligne permis (espace entre les groupes) et l'ordre est juste de droite à gauche ; l'empêcher (`whitespace-nowrap`) ferait déborder la ligne à cette largeur (le numéro entier fait plus que la colonne), donc ce n'est **pas** la correction.

Le test e2e « 320 px, police à 200 % : l'encadré 4g ne déborde pas (fr et ar) » (`e2e/tests/numero-sans-whatsapp.spec.ts`) est vert : il mesure le débordement, pas la coupure des mots. Pas de test reproducteur désactivé : il faut d'abord que le designer fixe la règle (largeur minimale de la colonne de texte).

## Piste
Décision de disposition à prendre par le designer (composant commun `Message`, utilisé partout) :
- marges de l'encadré et de l'écran bornées en px sur petit écran (par ex. `px-[min(0.875rem,3vw)]`, même principe que la correction du BUG-020) ;
- ou icône au-dessus du texte quand l'encadré est étroit (requête de conteneur sur `Message`).
Test à écrire avec la correction : à 320 px et 200 %, la colonne de texte de l'encadré fait au moins la largeur du mot le plus long du message (aucune coupure dans un mot), fr et ar.

## Correction

### Règle du designer (19/12/2026)

**Choix : (c), les deux ensemble.** Ni (a) ni (b) ne suffit seul. Calcul à 320 px et police à 200 % (1 rem = 32 px, texte du message `text-message` = 30 px, icône 1,25 em = 37,5 px) :

| Disposition | Colonne de texte (C6, marges `px-5`) | Tient « automatiquement » (~7,7 em ≈ 231 px) ? |
|---|---|---|
| Aujourd'hui | 320 − 80 − 56 − 4 − 37,5 − 20 ≈ **122 px** | non (ni « WhatsApp. ») |
| (a) seule : marges plafonnées | 320 − 40 − 28 − 4 − 37,5 − 10 ≈ **200 px** | non |
| (b) seule : icône au-dessus | 320 − 80 − 56 − 4 = **180 px** | non |
| **(c) les deux** | 320 − 40 − 28 − 4 = **248 px** (8,3 em) | **oui** |

Sur P2 et P9 (marges `px-4`), (c) donne 256 px.

**Pas de `vw`** : la leçon du BUG-020, c'est qu'une borne en `vw` change l'aspect avec la police normale dès 320-480 px (3 vw = 10,8 px à 360 px, alors que `px-3.5` fait 14 px). On plafonne donc en **px**, à la valeur exacte qu'a la classe avec la police normale : `min(1.25rem, 20px)` vaut 20 px tant que 1 rem ≤ 16 px. Avec la police normale, rien ne change sur aucune largeur ; avec une police agrandie, les blancs s'arrêtent de grandir, et le texte, les icônes et les zones à toucher continuent de grandir.

**1. Composant `Message`** (`apps/web/src/components/ui/message.tsx`)
- Racine (fond, trait, rôle, `ref`) : `@container/message rounded-lg border-s-4 px-[min(0.875rem,14px)] py-3 text-message text-text` + classes du genre. Elle ne fait plus `flex`.
- Enfant unique, nouveau : `<div className="flex items-start gap-[min(0.625rem,10px)] @max-[15rem]/message:flex-col @max-[15rem]/message:gap-1">`, qui contient l'icône et la colonne de texte d'aujourd'hui.
- Icône : `mt-[0.15em] @max-[15rem]/message:mt-0` (+ couleur du genre). Taille inchangée (1,25 em).
- Colonne de texte : `min-w-0` inchangé, rien d'autre.
- **Seuil** : `15rem` = 16 em du texte du message (en `rem` pour qu'il n'y ait aucun doute sur l'unité de la requête de conteneur). Police normale : 240 px ; l'encadré fait 280 px à 320 px et 320 px à 360 px → icône à côté, **comme aujourd'hui**. Police à 200 % : 480 px → icône au-dessus sur tout téléphone. Police à 125 % à 360 px : encadré 320 px > 300 px → icône à côté, colonne de 13,6 em.
- Icône au-dessus = au **début de la ligne** (`items-start` dans une colonne) : à gauche en français, **à droite en arabe**, contre le trait (`border-s` suit déjà le sens). Ordre de lecture inchangé (icône décorative, `aria-hidden` inchangé).
- `py-3` reste en rem (le haut et le bas ne prennent pas de largeur).
- Attention à la requête de conteneur : un élément `container-type: inline-size` ne prend plus la largeur de son contenu. Vérifier qu'aucun `Message` n'est dans un parent qui le rétrécit à son contenu (`self-start`, `inline-block`, `w-fit`, ligne `flex` sans `flex-1`) ; s'il y en a un, lui donner `w-full`. Tous les usages vus aujourd'hui sont dans des colonnes `flex-col`.

**2. Marges des écrans qui affichent un `Message`, sur téléphone seulement** (les marges d'ordinateur, `min-[36em]:px-8`, `@min-[56em]/frame:px-10`, etc., ne changent pas)
- `px-5` → `px-[min(1.25rem,20px)]` ; `px-4` → `px-[min(1rem,16px)]`.
- Écrans touchés :
  - C6 `connexion/page.tsx` : bloc principal (ligne 157) **et** pied de page (ligne 186), pour que le pied reste aligné sur le contenu ;
  - C7 `mes-rendez-vous/page.tsx` (`px-4`, ligne 99), `mes-rendez-vous/ajouter-numero/page.tsx` (ligne 98), `mes-rendez-vous/ajouter-adresse/page.tsx` (ligne 92) ;
  - P2 `pro/(espace)/profil/profile-form.tsx` : les quatre blocs `px-4 pt-4` (lignes 335, 351, 370, 410) et les deux barres du bas `px-4 pt-3` (lignes 386, 586) ;
  - P9 `pro/(espace)/reglages/whatsapp/page.tsx` (ligne 99) ;
  - P1 `pro/connexion` : même règle sur le bloc qui contient ses encadrés, si ses marges sont en `px-4`/`px-5`.
- Règle générale pour la suite : **tout nouvel écran** qui affiche un `Message` sur téléphone prend ces deux classes plafonnées. Les autres écrans ne sont pas repris dans ce bug.
- En-têtes (`px-4` du logo et du choix de la langue) : inchangés.

**3. `[overflow-wrap:anywhere]` : on le garde, où il est.** Il sert de filet pour les données saisies (adresse e-mail, nom, numéro, lien) qui n'ont pas d'espace : sans lui, elles débordent de l'écran. Avec la nouvelle largeur, il ne coupe plus les mots des textes du produit, et la ponctuation reste collée (« WhatsApp. », « الإلكتروني. »). On **ne l'ajoute pas** au composant `Message` (il en hérite déjà) et on n'y met pas `hyphens-auto` (coupure à la française mal gérée sur certains Chrome Windows, et sans objet en arabe).

**Ce qui ne bouge pas** : tailles des textes et des icônes, zones à toucher (48 px, en rem, elles grandissent toujours avec la police), couleurs et thèmes (aucune variable nouvelle), contrastes, rôles ARIA, aspect avec la police normale sur toutes les largeurs.

**Critères d'acceptation et test à écrire** (e2e, Chromium et WebKit, `fr` et `ar`)
1. À 320 px et police à 200 % : C6 encadré 4g (`authCode.error.noWhatsApp`), C6 « codes suspendus » (`authCode.error.codesPausedUseEmail`), P2 et P9 « codes suspendus » en arabe, C6 hors ligne (`common.offline`) :
   - **aucun mot coupé** : pour chaque mot du texte de l'encadré (suite de caractères entre deux espaces, ponctuation comprise ; un mot à trait d'union compte comme deux mots coupés après le trait), tous les rectangles d'un `Range` posé sur ce mot ont le même `top` (une seule ligne) ;
   - **largeur** : la largeur de la colonne de texte est ≥ la largeur du mot le plus long du message, mesurée sur une copie du mot en `white-space: nowrap` dans la même police ;
   - l'icône est au-dessus du texte (son `bottom` ≤ `top` du texte), au début de la ligne : à gauche en `fr`, à droite en `ar` ;
   - aucun défilement horizontal de la page (test actuel gardé).
2. À 320, 360, 412 et 1 280 px avec la police normale : icône **à côté** du texte, marges de l'écran 20 px (C6) / 16 px (P2, P9), marges intérieures de l'encadré 14 px, écart icône-texte 10 px : valeurs identiques à `develop` (comparer les `getComputedStyle`).
3. Contre-épreuve : avec l'ancien `Message` remis par-dessus, le critère 1 est rouge (fr et ar).
4. Captures 320 px / 200 % fr et ar, et 360 px police normale, avant et après, à faire valider par le porteur (changement visible).

### Réalisation (19/12/2026, développeur)
Règle du designer appliquée telle quelle.
- **`Message`** : racine `@container/message` avec `px-[min(0.875rem,14px)]` et `py-3`, sans `flex` ; enfant unique `flex items-start gap-[min(0.625rem,10px)] @max-[15rem]/message:flex-col @max-[15rem]/message:gap-1` ; icône `mt-[0.15em] @max-[15rem]/message:mt-0` ; colonne `min-w-0` inchangée. Pas de `[overflow-wrap:anywhere]` ajouté (laissé sur les conteneurs des pages).
- **Marges des écrans, sur téléphone seulement** : `px-5` → `px-[min(1.25rem,20px)]` sur C6 (bloc principal et pied), `ajouter-numero`, `ajouter-adresse` ; `px-4` → `px-[min(1rem,16px)]` sur `mes-rendez-vous` (colonne, ligne 99), P2 (`profile-form.tsx` : quatre blocs et deux barres du bas), P9. Marges d'ordinateur et en-têtes inchangés.
- **P1** concerné : son `main` (`pro/connexion/page.tsx`, `px-5`) contient les encadrés du formulaire → `px-[min(1.25rem,20px)]`.
- **Parents qui rétrécissent** : relu chaque usage de `Message`. Un seul cas : l'agenda (`agenda-screen.tsx`, encadré « période non chargée » dans une colonne `items-start`, à côté du bouton « Réessayer ») → l'encadré est enveloppé dans un `div` `w-full`. `delete-client-controls.tsx` garde son `[&>div]:px-2` sous 20 em (plus précis que la classe plafonnée : il s'applique toujours).
- CSS produit vérifié : `@container message not (min-width:15rem)` et `padding-inline:min(.875rem,14px)`.

**Points d'attention pour la revue**
- Le test « police normale » compare des valeurs fixes (20/16 px, 14 px, 10 px, icône à côté), et la contre-épreuve montre que develop donne les mêmes. Seules les largeurs 320 et 360 px sont testées, pas 412 ni 1 280 px. Sur ordinateur, les classes d'ordinateur (`min-[36em]:px-8`…) priment comme avant.
- L'aide de mesure `e2e/tests/support/message-layout.ts` repère l'icône (premier `svg`) et la colonne (son voisin) sans dépendre de l'imbrication. C'est ce qui permet à la contre-épreuve de mesurer l'ancien `Message`. Un mot tient sur une ligne si les hauts de ses rectangles diffèrent de moins d'une demi-hauteur de rectangle.
- **Non vérifié sur l'appareil de test** (téléphone du porteur, police au maximum).

## Tests
- **Nouveaux e2e** (Chromium et WebKit, téléphone et ordinateur, fr et ar), décrits par `BUG-021` :
  - à 320 px et 200 %, aucun mot coupé, colonne ≥ mot le plus long, icône au-dessus et au début de la ligne. Écrans : C6 encadré 4g et « hors ligne » (`numero-sans-whatsapp.spec.ts`), C6 « envoi suspendu » (`compte-client-email.spec.ts`), P2 « codes suspendus » (`preuve-du-numero.spec.ts`), P9 « codes suspendus » (`reglages-whatsapp.spec.ts`) et P1 « hors ligne » (`pro-connexion.spec.ts`). Marges de l'écran plafonnées : 20 px sur C6 et P1, 16 px sur P2 et P9 ;
  - à 320 et 360 px avec la police normale (C6 4g) et à 360 px (P2, P9) : icône à côté, marges de l'écran 20/16 px, marges intérieures 14 px, écart 10 px.
- **Contre-épreuve** (worktree jetable de develop + nouveaux tests) : **48 échecs sur 48** à 200 %, en fr et en ar. Exemples : « WhatsApp. », « الإلكتروني. », « connexion, », « demanderons » coupés ; colonne de 122,5 px. Les **32 tests en police normale sont verts** : même disposition que develop.
- `pnpm check` vert : domain 580, web 1 193, db 335, integrations 166, i18n 215, jobs 56, tests de la racine du dépôt 94 ; format, lint, types et build OK.
- e2e `numero-sans-whatsapp compte-client mes-rendez-vous ajouter-adresse preuve-du-numero votre-profil reglages-whatsapp pro-connexion` (`E2E_PORT=3961`) : **641 réussis, 15 sautés, 0 échec**. Après la correction de l'aide de mesure, les 80 tests `BUG-021` ont été rejoués : **80/80**.
- Captures avant/après (non versionnées) dans `docs/captures/BUG-021/avant/` et `docs/captures/BUG-021/apres/`. Elles couvrent C6 4g et P2 « codes suspendus », en fr et en ar, à 320 px et 200 % et à 360 px avec la police normale. Elles sont produites par `captures-bug021.spec.ts` (avec `CAPTURES_DIR`). **À faire valider par le porteur.**

## Comment tester
- Tests ciblés : `E2E_PORT=3841 pnpm --filter @rdv/e2e test:e2e numero-sans-whatsapp compte-client-email preuve-du-numero reglages-whatsapp pro-connexion --grep BUG-021`
- Sur l'appareil de test : police du téléphone au maximum, C6, second temps, encadré 4g.

## Fichiers modifiés
- `apps/web/src/components/ui/message.tsx`
- `apps/web/src/app/(app)/(produit)/connexion/page.tsx` (C6)
- `apps/web/src/app/(app)/(produit)/mes-rendez-vous/page.tsx`, `ajouter-numero/page.tsx`, `ajouter-adresse/page.tsx` (C7)
- `apps/web/src/app/(app)/(produit)/pro/connexion/page.tsx` (P1)
- `apps/web/src/app/(app)/pro/(espace)/profil/profile-form.tsx` (P2)
- `apps/web/src/app/(app)/pro/(espace)/reglages/whatsapp/page.tsx` (P9)
- `apps/web/src/app/(app)/pro/(espace)/(menu)/agenda-screen.tsx` (`w-full` autour d'un encadré)
- `e2e/tests/support/message-layout.ts` (nouveau), `e2e/tests/captures-bug021.spec.ts` (nouveau)
- `e2e/tests/numero-sans-whatsapp.spec.ts`, `compte-client-email.spec.ts`, `preuve-du-numero.spec.ts`, `reglages-whatsapp.spec.ts`, `pro-connexion.spec.ts`

## Revue + QA (19/12/2026)

**Verdict : vert.** La règle du designer est appliquée à la lettre sur C6, C7 (trois pages), P1, P2, P9 et l'agenda. Aucun autre usage de `Message` n'est rétréci. Avec la police normale, rien ne bouge, sauf l'encadré « période non chargée » de P5, élargi comme le prévoit la règle (à montrer au porteur avec les captures).

### Suite complète
- `pnpm install --frozen-lockfile`, `pnpm db:generate`, `pnpm check` : vert. domain 580, web 1 193, db 335, integrations 166, i18n 215, jobs 56, racine 94 ; format, lint, types, build OK.
- e2e ciblés (pas de suite complète, base partagée) : `E2E_PORT=3981 pnpm --filter @rdv/e2e test:e2e captures-bug021 numero-sans-whatsapp compte-client preuve-du-numero reglages-whatsapp pro-connexion agenda` : **701 réussis, 107 sautés, 0 échec, 0 instable** (5,4 min).

### Critères d'acceptation
- 1 (320 px, 200 %, aucun mot coupé, colonne ≥ mot le plus long, icône au-dessus) : ✅ tests `BUG-021` des cinq fichiers, fr et ar, 4 projets. Capture arabe vue : icône à droite contre le trait, « الإلكتروني. » entier.
- 2 (police normale, valeurs de `develop`) : ✅ tests à 320/360 px, **et** comparaison QA à 360, 412 et 1 280 px contre `origin/develop` (worktree jetable, supprimé). La géométrie de chaque élément de l'encadré et la capture de l'encadré sont **identiques** sur C6 4g, P2 et P9 « codes suspendus » et P5 « hors ligne » (seule l'heure « Dernière mise à jour » diffère), en fr et ar, sur Chromium téléphone et ordinateur. Écart unique : voir « Important ».
- 3 (contre-épreuve) : ✅ refaite (voir plus bas).
- 4 (captures avant/après) : ⚠️ à valider par le porteur.
- Sens de droite à gauche : ✅ icône au début de la ligne (à droite), mesurée par `isIconAtLineStart` et vue sur capture.

### Conditions de vérification
- Police à 200 % : ✅ ; petit écran (320 px) : ✅ ; grand écran (1 280 px) : ✅ ; hors ligne : ✅ (C6, P1, P5) ; erreur : ✅ ; thèmes : sans objet (aucune couleur touchée) ; fr/ar : ✅.

### Revue de code
Bloquant :
- (aucun)

Important :
- `agenda-screen.tsx:514` : avec la police normale, l'encadré « Cette période n'a pas pu s'afficher » de P5 prend désormais **toute la largeur** de la colonne (944 px au lieu de 451 px à 1 280 px en fr ; 380 px au lieu de 352 px à 412 px en ar). C'est la conséquence voulue du `w-full` prescrit par le designer : un conteneur `inline-size` ne peut pas prendre la largeur de son texte. L'encadré s'aligne maintenant sur l'encadré « hors ligne » juste au-dessus. Pas à corriger, mais **à montrer au porteur** avec les captures, car c'est un changement visible hors des écrans du bug.

Mineur :
- Relecture de tous les usages de `Message` (35 fichiers). Tous sont dans des colonnes `flex-col` étirées, dans un bloc ou dans une cellule pleine (`col-span-2 basis-full`, `min-[56em]:basis-full` de la barre de C4) ; seul l'agenda était en `items-start`. Le `self-start` de la colonne de la visio (`video-prejoin.tsx`) agit sur l'axe vertical de la grille, sans effet sur la largeur. `delete-client-controls.tsx` (`[&>div]:px-2`, `[&_svg]:hidden`) vise toujours la racine et l'icône : OK. Aucune requête de conteneur **sans nom** (`@max-[…]:`) dans le contenu d'un encadré : la nouvelle racine `@container/message` ne capte donc aucune règle existante. Page de présentation et confidentialité : aucun `Message`.
- `message-layout.ts` : robuste (icône = premier `svg`, colonne = son voisin, sans dépendre de l'imbrication ; tolérance d'une demi-ligne). Limite connue : la largeur d'un mot est mesurée dans le style de son premier nœud de texte (un mot à cheval sur un `bdi` gras serait un peu sous-estimé) ; sans effet sur les textes testés.
- « Comment tester » ne cite pas l'agenda : il n'a pas de test `BUG-021` (son `w-full` n'est vérifié que par la comparaison QA).

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA
- Aucun versionné. Spec jetable de comparaison à `develop` (72 cas, supprimée) ; cas décrits dans `docs/tests.md`, partie 7.57.

### Contre-épreuves
- `message.tsx` de `develop` remis (marges des écrans gardées), tests `BUG-021` sur Chromium téléphone : **12 échecs** à 200 % (« icône beside, attendue au-dessus », « colonne de 170,5 px < « demanderons » (174,5 px) »), **8 verts** en police normale. Annulé, `git status` propre.

### Non vérifié
- **Non vérifié sur l'appareil de test** (téléphone du porteur, police au maximum).
- Comparaison à `develop` faite sous Chromium seulement (pas WebKit).
- Écrans sans e2e à 200 % (P6, P7/P8, P11, C1 à C4) : relus, pas mesurés.
