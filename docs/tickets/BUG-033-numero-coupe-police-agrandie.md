# BUG-033 — Le numéro de téléphone ne se lit pas en entier dans son champ quand la police est à 200 %

- **Statut** : corrigé, PR #131
- **Gravité** : mineure (le numéro reste entier dans le champ et part en entier, mais on ne peut pas le relire)
- **Taille** : S
- **Étape** : 9 — Le compte client et la connexion du professionnel par WhatsApp
- **Trouvé le** : 24/12/2026, par la recette PO du ticket 040-y
- **Tickets liés** : 040-y (constat), 040-a, 040-b, 040-c (écrans) ; **à corriger avant 040-z** (allumage de `PRO_WHATSAPP_LOGIN_VISIBLE`)
- **Branche** : `fix/BUG-033-numero-coupe-police-agrandie`

## Étapes pour reproduire
1. Lancer le site avec `PRO_WHATSAPP_LOGIN_VISIBLE=true`, fenêtre de 360 px de large, police du navigateur à 200 % (1 rem = 32 px).
2. Ouvrir P1 (`/pro/connexion`), P2 (« Votre profil », champ du numéro) ou « Connexion par WhatsApp » (Réglages, changer de numéro).
3. Taper « 0612345678 », puis quitter le champ.

## Attendu
Le numéro se lit en entier : « Utilisable à 200 % sans texte coupé ni chevauchement » (`docs/design/principes.md`).

## Obtenu
On voit environ 6 chiffres sur 9 (« 6 12 18 8… »), en français comme en arabe. Vu sur les captures du 040-y, à 360 px ; non reproduit sur l'appareil.

À confirmer par le test, avant correction : 320 px sur ces trois écrans, et 320 et 360 px sur C2, C6 et C7 (champ sans préfixe, « +212 » ou un autre indicatif tapé dans le champ).

## Piste
Deux causes : « +212 » occupe plus du tiers de la ligne, et les marges intérieures du champ, en `rem`, doublent avec la police (28 px de chaque côté au lieu de 14).

- Champ à préfixe : `apps/web/src/auth-code/whatsapp-code-form.tsx` (branche `phonePrefix` : P1 et P9) et `apps/web/src/app/(app)/pro/(espace)/profil/profile-form.tsx` (P2), deux copies du même bloc.
- Champ sans préfixe : `TextField` (`apps/web/src/components/ui/text-field.tsx`), employé par `whatsapp-code-form.tsx` (C6, C7) et `apps/web/src/booking/booking-form.tsx` (C2).

## Solution (designer, 24/12/2026)
CSS seulement, sans JavaScript de mesure. **À police normale, rien ne change**, à 320 px comme sur ordinateur. Aucun texte nouveau ni modifié.

### Règle 1 — Marges intérieures plafonnées (tous les champs de numéro)
Marges de gauche et de droite du champ : `min(0.875rem, 14px)` au lieu de `0.875rem` (`px-3.5`). Identique à police normale ; 28 px gagnés à 200 %. Même principe que `px-[min(1rem,16px)]`, déjà employé sur P2. Les autres `TextField` (nom, e-mail, code) ne changent pas.

### Règle 2 — « +212 » passe au-dessus du numéro quand la place manque (P1, P2, P9)
Requête de conteneur sur la largeur du champ : **moins de 16 em → deux lignes** ; 16 em ou plus → une ligne, comme aujourd'hui.

- Le conteneur (`@container`) est une enveloppe neuve autour du cadre, pas le cadre lui-même : un élément ne peut pas répondre à sa propre requête. Variante Tailwind : `@max-[16em]:`. Employer `em`, qui suit la police agrandie, et non des pixels ; pas de `@media`, dont les `em` ignorent la taille posée sur `html`.
- Pourquoi 16 em : à police normale, le champ le plus étroit (P1 à 320 px) fait 280 px, soit 17,5 em, donc une ligne. À 200 %, il fait 10 em à 360 px et 8,75 em à 320 px, donc deux lignes. Une ligne demande environ 14 em pour « 06 12 34 56 78 ».

| | Une ligne (aujourd'hui) | Deux lignes (moins de 16 em) |
|---|---|---|
| Cadre | bord, fond, arrondi, contour de focus autour du tout | **les mêmes**, autour des deux lignes ; direction en colonne |
| « +212 » | à gauche, trait vertical à sa droite | première ligne, dans le cadre, **sans trait** ; mêmes graisse et couleur ; marge haute 0,5 rem, marge basse 0 |
| Numéro | à droite du trait | seconde ligne, toute la largeur, même taille de texte ; marge haute 0,25 rem, marge basse 0,5 rem ; au moins 48 px de haut |
| Alignement | — | « +212 » et le premier chiffre commencent au même endroit (marge de la règle 1) |

```
 Une ligne                      Deux lignes
┌───────┬─────────────────┐    ┌───────────────────┐
│ +212  │ 6 12 34 56 78   │    │ +212              │
└───────┴─────────────────┘    │ 6 12 34 56 78     │
                               └───────────────────┘
```

« +212 » reste **dans** le cadre : l'indicatif et le numéro se lisent comme un seul numéro, et « +212 » ne se confond pas avec l'étiquette.

### Règle 3 — Champ sans préfixe : les chiffres s'ajustent à la largeur (C2, C6, C7)
Le numéro porte son indicatif (« +212 6 12 34 56 78 », « +33 6 12 34 56 78 ») et un champ d'une ligne ne peut pas passer à la ligne. Le texte **du champ seul** prend la taille `min(1rem, 8.75cqi)`, `cqi` étant mesuré sur une enveloppe `@container` autour du champ.

- À police normale : toujours 1 rem (le plafond ne joue que sous 183 px de large).
- À 200 % : environ 28 px pour un champ de 320 px, 24 px pour 280 px, 22 px pour 256 px (C2 à 320 px), au lieu de 32 px. C'est toujours au moins 1,4 fois la taille normale. Étiquette, aide, erreur et bouton restent à 200 %.
- **Compromis assumé** : un numéro entier un peu moins agrandi vaut mieux qu'un numéro coupé à pleine taille. Il ne concerne pas P1, P2 et P9, où le numéro garde ses 200 %.
- Le numéro étranger n'est ni regroupé, ni modifié, ni précédé d'un « +212 » fixe.
- Limite acceptée : au-delà de 12 chiffres avec l'indicatif, un numéro peut encore défiler dans le champ.

### Français, arabe, thèmes et états
- **Arabe** : le bloc à préfixe garde `dir="ltr"`. Sur deux lignes, « +212 » et le numéro sont donc **tous deux à gauche** du cadre, comme aujourd'hui, l'étiquette et l'aide restant à droite. Sans préfixe, le numéro s'écrit de gauche à droite, à la place qu'il a aujourd'hui dans le champ.
- **Thèmes A, B, C et identité du produit (P1, C6, C7)** : mêmes couleurs, aucun nouveau jeton.
- **Vide** : « +212 » en haut, ligne de saisie vide dessous, d'au moins 48 px.
- **Erreur** : bord framboise autour des deux lignes, message sous le cadre.
- **Envoi en cours, hors ligne** : inchangés.
- **Lecteur d'écran et clavier** : « +212 » reste `aria-hidden` ; étiquette, aide et erreur restent reliées ; un seul arrêt de tabulation.

### Code
Conseillé : un seul composant de champ de numéro dans `components/ui/`, avec ou sans préfixe, pour ne pas écrire ces règles trois fois. Il garde ce qui distingue les écrans aujourd'hui (`autoComplete`, `enterKeyHint`, `maxLength`, `readOnly`, espacement des chiffres de P2, regroupement à la sortie du champ avec préfixe seulement). `FieldFrame` et les autres champs ne changent pas.

### Critères d'acceptation
- [x] CA1 : à 320 et 360 px, police à 200 %, `fr` et `ar`, « 6 12 34 56 78 » se lit en entier sur P1, P2 et « Connexion par WhatsApp », et « 06 12 34 56 78 » aussi pendant la saisie. Le texte du numéro y mesure 32 px.
- [x] CA2 : dans ces cas, « +212 » est au-dessus du numéro, dans le même cadre, sans trait, aligné à gauche avec le premier chiffre, y compris en arabe.
- [x] CA3 : à 320 et 360 px, police à 200 %, `fr` et `ar`, « +212 6 12 34 56 78 » et « +33 6 12 34 56 78 » se lisent en entier sur C2, C6 et C7. Le texte du champ y mesure au moins 22 px, et la valeur saisie n'est pas modifiée.
- [x] CA4 : à police normale, à 320 px, 360 px et sur ordinateur, les six écrans sont identiques à avant : « +212 » sur la même ligne, mêmes marges, même hauteur, texte à 16 px.
- [x] CA5 : ni chevauchement ni défilement horizontal de la page à 200 % ; le contour de focus et le bord d'erreur entourent tout le cadre ; la ligne de saisie fait au moins 48 px de haut.
- [x] CA6 : le nom accessible et la description du champ ne changent pas ; axe sans violation grave ; aucune mesure en JavaScript.
- [x] CA7 : `pnpm check` et `pnpm test:e2e` verts ; captures validées par le porteur.

### Tests attendus
- **À écrire d'abord et à voir échouer** : CA1 à 360 px sur P1.
- Agrandir par `enlargeText(page)` (`e2e/tests/support/page-checks.ts`), jamais par `addStyleTag` (`docs/tests.md`, partie 1.2).
- Fonction commune dans `page-checks.ts` : largeur du texte ≤ largeur utile du champ (`clientWidth` moins les marges intérieures). Mesurer le texte dans un `span` temporaire qui reprend police, graisse, taille, espacement des lettres et chiffres tabulaires du champ. Ne pas se fier au seul `scrollWidth` d'un `input`, qui peut varier selon le navigateur. Attendre `document.fonts.ready`.
- Compléter les specs existantes : `connexion-whatsapp-pro` (P1), `preuve-du-numero` (P2), `reglages-whatsapp` (P9), `reserver-sans-compte` (C2), `compte-client-connexion` (C6), et la spec qui couvre « Ajouter mon numéro » (C7). P1, P2 et P9 avec `@pro-whatsapp-on`.
- Cas : 320 et 360 px × `fr` et `ar` × police normale et 200 % ; position de « +212 » par rapport au champ ; `layoutProblems` ; axe à 200 %. P2 et C2 aussi dans le thème « Nuit et safran », dont les chiffres paraissent les plus larges.

### Captures à fournir au porteur
Planches avant/après, numéro rempli, `fr` et `ar` :
1. P1, P2 et « Connexion par WhatsApp » à 200 %, à 320 et 360 px (thèmes répartis sur P2 et P9) ; une avec le champ en erreur.
2. C2, C6 et C7 à 200 %, à 320 et 360 px, dont une avec un numéro en « +33 ».
3. Les six écrans à police normale, à 360 px et sur ordinateur, pour montrer que rien ne change.

À faire valider en particulier : « +212 » au-dessus du numéro, et les chiffres un peu moins agrandis sur C2, C6 et C7.

## Correction
Un seul composant, `PhoneField` (`apps/web/src/components/ui/phone-field.tsx`), avec ou sans `prefix`, remplace les deux copies du bloc « +212 » (P1 et P9, P2) et les deux `TextField` de numéro (C6 et C7, C2). CSS seulement :
- règle 1 : marges `min(0.875rem, 14px)`, aussi pour la marge de gauche de « +212 » (alignement avec le premier chiffre) ;
- règle 2 : `@max-[16em]/phone:` passe le cadre en colonne, retire le trait et pose les marges de la fiche ; ligne de saisie d'au moins 48 px ;
- règle 3 : `min(1rem, 8.75cqi)` sur le texte du champ sans préfixe.

Points d'attention pour la revue :
- le conteneur `@container/phone` est l'enveloppe `FieldFrame` du champ (par sa `className`), qui a exactement la largeur du cadre : pas de `div` de plus. `FieldFrame` et `TextField` ne sont pas modifiés ;
- sur P2, l'étiquette, l'erreur et l'aide passent maintenant par `FieldFrame`, comme les autres champs ; l'icône « œil barré » est dans l'aide, comme pour l'adresse (040-y) ;
- la marge commune `px-3.5` des champs est remplacée par une classe importante (`!`), dans le champ de numéro seulement.

### Reprise après la CI de la PR #131 (24/12/2026)
Douze échecs, sur P1, C6 et C7, Chromium seulement. Deux causes :
- **Erreur de mesure du test** : sur un `input`, `clientWidth` exclut déjà les marges intérieures dans Chromium (pas dans WebKit), et le test les retirait une seconde fois. À 320 px, la place était de 250 px, pas de 222 : pour 244,3 et 246,5 px de texte, le numéro n'était pas coupé en CI. La même erreur existait sur le poste, cachée par une police plus étroite.
- **Réserve trop faible** : ces trois écrans écrivent le texte courant dans la police du système (`system-ui`). Celle de la CI a les largeurs de DejaVu Sans (0,636 em par chiffre, contre 0,54 pour Segoe UI) ; il ne restait que 1,4 à 2,3 %. Dans une police un peu plus large (Verdana), C2, C6 et C7 étaient vraiment coupés de quelques pixels à 320 px.

Un vrai téléphone pouvait donc être touché, mais seulement avec une police système aussi large (police choisie par la personne) ; avec Roboto (environ 0,56 em par chiffre), il restait plus de 10 %. Calcul, non vérifié sur appareil.

Correction : sous 16 em de large, la marge du côté **vide** du champ (à droite ; à gauche sans préfixe en arabe) passe de 14 à 4 px. Le numéro ne bouge pas et garde sa taille ; il gagne 10 px. Écart à la règle 1 du designer (14 px des deux côtés), sans effet visible tant que le numéro tient. Une police encore plus large que Verdana peut toujours dépasser.

## Tests
Plan : `docs/tests.md`, partie 7.71. Tests écrits d'abord et vus échouer sur les six écrans à 320 et 360 px, police à 200 % (P1 compris) ; aucun écart à police normale.

- Format, lint, types : verts. Tests unitaires : `apps/web` 1162 sur 1162 (sans les tests d'intégration), racine 99 sur 99.
- e2e BUG-033 : 68 sur 68 sur les 4 projets (Chromium et WebKit, téléphone et ordinateur), plus les 8 séries de captures.
- Les six specs liées et `votre-profil`, en entier : 587 réussis, 52 sautés, **1 échec**, dans `reglages-whatsapp`, « coller au clavier » (040-y), WebKit téléphone : le collage n'a rien mis dans le champ. Rejoué seul : 10 sur 10. Cause supposée, non prouvée : le presse-papiers du poste, partagé avec les autres tests et agents en cours. À surveiller en CI.
- Police normale, avant et après comparés au pixel : 20 captures sur 28 identiques ; sur les 8 autres, quelques points isolés diffèrent de 4 niveaux sur 255 au plus (rendu des bords), aucun déplacement.

Reprise après la CI :
- les largeurs de la CI sont reproduites dans un navigateur Linux avec DejaVu Sans comme police du système : 244,3 et 246,5 px ;
- e2e BUG-033, 4 projets, avec une police large en plus (B033-06) : 68 sur 68 sous Windows ; 68 sur 68 sous Linux ; 68 sur 68 sous Linux avec DejaVu Sans. 64 échecs sur 68 avec le nouveau contrôle avant la correction ;
- après fusion de `develop`, les six specs liées et `votre-profil`, en entier : 567 réussis, 52 sautés, 21 échecs, tous WebKit ; les 21 rejoués seuls : 21 sur 21. Pendant ces passages, les connexions à la base par les ports publiés de Docker se bloquaient par moments (journal du serveur : « connection timeout » ; un premier passage entier a été perdu ainsi) ;
- types et lint verts, tests unitaires de `apps/web` : 1228 sur 1228 ;
- captures refaites et comparées au pixel à la version validée : les 30 à 200 % sont identiques ; police normale, 22 sur 28 identiques, les 6 autres à 4 niveaux sur 255 au plus.

CA7 : la suite complète passe en CI ; captures à valider par le porteur. **Non vérifié sur appareil.**

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web build:e2e`, puis, depuis `e2e/`, `pnpm exec playwright test connexion-whatsapp-pro preuve-du-numero reglages-whatsapp reserver-sans-compte compte-client-connexion compte-client-email -g "BUG-033"`.
- Sur l'appareil de test : police du système au maximum, puis zoom du texte de Chrome à 200 %, sur P1 et C2. Le zoom de page rétrécit la largeur utile au lieu d'agrandir le `rem` : ce cas n'est pas couvert par les tests ci-dessus, noter ce qu'on voit.

## Fichiers modifiés
- `apps/web/src/components/ui/phone-field.tsx` (nouveau)
- `apps/web/src/auth-code/whatsapp-code-form.tsx`, `apps/web/src/booking/booking-form.tsx`, `apps/web/src/app/(app)/pro/(espace)/profil/profile-form.tsx`
- `e2e/tests/support/page-checks.ts` et les six specs `connexion-whatsapp-pro`, `preuve-du-numero`, `reglages-whatsapp`, `reserver-sans-compte`, `compte-client-connexion`, `compte-client-email`
- `e2e/tests/captures-bug033.spec.ts` (nouveau)
- `docs/tests.md`

## Revue + QA (24/12/2026)

**Verdict : vert.** Le numéro se lit en entier sur les six écrans à 200 %, rien ne bouge à police normale. Restent la suite complète en CI et la validation des captures par le porteur (CA7).

### Tests
- Lint et types : verts. `@rdv/web`, unitaires et intégration : 1350 sur 1350.
- e2e, les six specs liées et `votre-profil`, 4 projets : 587 réussis, 52 sautés, 1 échec, dans `votre-profil` (P2, 320 px, 200 %, arabe, WebKit téléphone) : délai de 30 s dépassé en attendant que « Continuer » soit stable, 12 tests simultanés et un autre worktree en e2e sur le poste. Rejoué seul : 15 sur 15, puis sans échec dans deux séries chargées. Attribué à la charge, non prouvé (trace non gardée) ; à regarder si la CI le reproduit.
- Lancés sur le port 3126 : 3116 était pris par un autre worktree.

### Critères d'acceptation
- CA1 à CA3 : ✅ tests BUG-033, `fr` et `ar`, 4 projets, et planches 1 et 2 relues.
- CA4 : ✅ mêmes tests, et 28 captures comparées au pixel (voir plus bas).
- CA5 : ✅ `layoutProblems`, test du bord d'erreur et du contour de focus, planche « P1 en erreur ».
- CA6 : ✅ description vérifiée sur P1, P2 et C2 ; ailleurs, identifiants et ordre (erreur puis aide) inchangés, relus dans le code ; axe ; aucune mesure en JavaScript.
- CA7 : ⚠️ suite complète en CI ; captures à valider par le porteur.

### Points examinés
- **Conteneur** : `@container/phone` est sur la `div` de `FieldFrame`, ancêtre du cadre, de « +212 » et du champ : la requête répond au bon élément. Écart à la fiche (pas d'enveloppe neuve) accepté : même largeur, une `div` de moins, conteneur nommé.
- **Comportement** : `autoComplete`, `enterKeyHint`, `maxLength`, `readOnly`, `name` et valeur de départ identiques sur les six écrans ; regroupement avec préfixe seulement (P1, P2, P9) ; espacement des chiffres sur P2 seulement. La clé de remontage couvre maintenant aussi l'étiquette et l'aide : sans effet visible.
- **Huit captures différentes** : 8 à 61 points par image, 4 niveaux sur 255 au plus, tous sur des arrondis, y compris d'éléments que le ticket ne touche pas (champ du nom de P2, boutons de C6). C'est le lissage des coins, qui varie d'un rendu à l'autre, pas un effet du ticket.
- **« Coller au clavier »** : cause confirmée. Un texte coupé dans un WebKit se colle dans un autre WebKit lancé à part ; pas entre deux Chromium.

### Revue de code
Bloquant, important, mineur : aucun.

### Petites corrections faites par la QA (commit séparé)
- `reglages-whatsapp`, « coller au clavier » : vrai collage gardé sur Chromium ; sur WebKit, événement `paste` puis saisie du texte d'un coup, sans presse-papiers du poste. 40 sur 40 (4 projets, 10 fois). Ce qui n'est plus prouvé sur WebKit : le raccourci clavier du navigateur lui-même.
- `docs/tests.md` : règle sur le copier-coller (1.2), contre-épreuve (7.71).

### Contre-épreuve
Conteneur `phone` retiré, taille `cqi` retirée, regroupement pendant la frappe : 13 échecs sur 13, sur P1, P2, P9, C2, C6, C7 et « coller au clavier » (Chromium et WebKit). Annulée, `git diff` vide, site reconstruit.

### Non vérifié
- Appareil réel, zoom du texte de Chrome Android, TalkBack et VoiceOver.
- Suite complète (`pnpm check`, `pnpm test:e2e`) : en CI.

## Revue + QA, complément (24/12/2026)

**Verdict : vert** sur la reprise après la CI (`383f39c`, `19b970d`). La CI de la PR #131 n'était pas finie à la fin de cette passe (e2e en cours).

- **Mesure** : confirmée hors du site, sur un `input` de 280 px avec 14 px de marges et 1,5 px de bord. `clientWidth` vaut 250 dans Chromium et 278 dans WebKit. La nouvelle mesure (largeur moins bords et marges) et le défilement par `scrollLeft` s'accordent sur les deux moteurs. L'ancien test comptait bien les marges deux fois dans Chromium.
- **Contre-épreuve**, P1 et C6, `fr` et `ar`, Chromium et WebKit : champ réellement coupé (marge de 80 px) → « coupé » et « le champ défile » signalés dans les 8 cas. Marge remise à 14 px → signalée dans les 8 cas ; sur C6, la réserve manque aussi, et le numéro en Verdana est vraiment coupé dans WebKit (250 px pour 249,3).
- **Marge de 4 px** : du bon côté (à droite ; à gauche sur C6 en arabe). Numéro trop long, à 320 px et 200 %, avec et sans le focus : il s'arrête à 4 px du bord, bord et contour de focus entiers. Seul `phone-field.tsx` change : les autres champs gardent leurs marges.
- **Polices du poste** : la réserve est calculée en em avec des largeurs fixes, vérifiées sur Verdana (0,636 par chiffre, 0,352 par espace). Avec « Arial Narrow » imposée, elle signale toujours la marge de 14 px sur C6 ; sur P1, où la place suffit, c'est le contrôle de la marge qui la signale. Avec Verdana dès le départ, aucun écart. Le contrôle « coupé » dépend encore de la police affichée, ce qui est voulu : il échouerait avec une police système plus large que Verdana, où le numéro serait vraiment coupé.
- **e2e** BUG-033 et « coller au clavier », 4 projets, port 3185 : 72 sur 72, sans rejeu.

Remarques : aucune bloquante, importante ni mineure sur le code. L'écart à la règle 1 du designer est sans effet visible tant que le numéro tient.

Non vérifié : appareil réel ; navigateur Linux avec DejaVu Sans (non rejoué ici, couvert par la CI).

## PR

PR #131. Captures validées par le porteur le 2026-12-24 (« oui je valide les deux »). La suite e2e complète est celle de la CI de la PR.
