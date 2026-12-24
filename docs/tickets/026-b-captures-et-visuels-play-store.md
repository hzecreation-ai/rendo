# Ticket 026-b — Captures et visuels de la fiche Play Store

- **Statut** : terminé, PR #142
- **Taille** : S
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Ticket parent** : 026
- **Dépendances** : 027-x, 040-y
- **Besoins** : périmètre point 7 ; ADR 001, 007 ; `docs/design/identite-du-produit.md`
- **Recette PO** : requise (choix des écrans, textes éventuels)
- **Branche** : `feature/026-b-captures-et-visuels-play-store`

## Besoin (porteur)
« Donc tout doit être soigné » (décision 15.2). La fiche du Play Store est la première image de l'appli.

## Objectif
Les captures `fr` et `ar`, l'icône et l'image de présentation sont prêtes, aux dimensions de Google Play, et se refabriquent par une commande. Réalisé par le `designer-ux` et le `developpeur`.

## Périmètre
1. Spec de captures sur le jeu de démonstration, format téléphone, `fr` et `ar`.
2. Icône 512 × 512 et image de présentation 1 024 × 500, identité du produit.

## Fichiers concernés
- `e2e/tests/captures-play-store.spec.ts` (nouveau ; modèle : les `captures-*.spec.ts` existants, qui ne tournent qu'avec `CAPTURES_DIR`)
- `docs/play-store/visuels/` : fichiers retenus et leur source
- À lire : icônes du ticket 023, `docs/design/identite-du-produit.md`

## Critères d'acceptation
- [x] CA1 : dimensions, nombre, format et poids relevés dans l'aide officielle de Google Play, date et adresse notées ; un contrôle vérifie la taille de chaque image.
- [x] CA2 : six écrans, confirmés par le PO le 2026-12-24, dans l'ordre et l'état fixés dans « Décisions ». Même liste en `fr` et `ar`.
- [x] CA3 : seulement des personnes fictives du jeu de démonstration ; aucun vrai numéro, aucune vraie adresse, aucun visage réel ; rien des outils de développement.
- [x] CA4 : heure et date maîtrisées : deux lancements donnent les mêmes écrans.
- [x] CA5 : la spec ne tourne ni dans `pnpm test:e2e` ni en CI sans `CAPTURES_DIR`.
- [x] CA6 : icône et image de présentation lisibles en petit, sans mention des thèmes ; elles ne citent aucune marque d'un tiers.
- [x] CA7 : images validées par le porteur ; `pnpm check` vert. Les douze captures : validées par le porteur le 2026-12-24 (« Oui, je valide ») ; CI de la PR #142 verte.

## Tests attendus
La spec elle-même, lancée en `chromium-phone`, et le contrôle des dimensions.

## Sécurité
Vérifier chaque image avant de la versionner : le dépôt est public.

## Changement visible
Pas dans le produit, mais **images publiques : validation du porteur obligatoire**.

## Travail en parallèle
Après 027-x et 040-y, sinon les captures sont à refaire. Compatible avec 026-a. Si un écran demande un interrupteur allumé, utiliser les serveurs existants de `e2e/playwright.config.ts` ; ne pas modifier ce fichier (029-a).

## Conditions de vérification
- [x] Petit écran : format téléphone
- [x] Français et arabe (droite à gauche)
- Autres : sans objet

## Textes exacts
Fixés par le PO le 2026-12-24 :
- **Image de présentation** : le nom « Rendo » seul, en lettres latines, la même image pour `fr` et `ar` (décision 29). Ni accroche, ni autre texte.
- **Captures** : aucune légende, aucun texte ajouté, aucun cadre de téléphone.
- **Icône** : aucun texte.

## Hors périmètre
- Textes de la fiche (026-a) ; mise en ligne (026) ; captures pour tablette, sauf si Google les exige.

## Questions au porteur
Aucune, hormis la validation des images.

## Décisions
- 2026-12-24, architecte : reprend la partie « captures, icône, image de présentation » du CA2 du 026.
- 2026-12-24, PO : **liste des écrans confirmée**, dans cet ordre (les premiers sont les plus vus) :
  1. **Agenda**, affichage Jour, avec plusieurs rendez-vous, visio et sur place.
  2. **Page de réservation vue par le client** (C1), avec des créneaux libres et leur mode.
  3. **Lien de réservation** à partager.
  4. **Créneaux** du professionnel, avec une plage en visio et une plage sur place.
  5. **Clients** : la liste, avec les nombres de rendez-vous ; pas la fiche, qui montre un numéro.
  6. **Visio** : l'écran d'entrée du professionnel, caméra coupée, donc sans visage ni image de test. Il porte la phrase « La visio n'est jamais enregistrée. ».
- 2026-12-24, PO : thème « Argile » (celui par défaut) dans les deux langues, et noms en arabe pour les captures arabes. Le professionnel arabe du jeu de démonstration est en « Encre » : la spec change son thème et ajoute les rendez-vous utiles dans sa base de test, sans modifier le jeu de démonstration. Le rappel WhatsApp n'est pas capturé : ce n'est pas un écran de l'appli, et il montrerait la marque d'un tiers.
- 2026-12-24, PO : pas de texte sur l'image de présentation, parce que Google conseille de limiter les accroches et de ne pas y répéter l'icône [F] (aide de Google Play, « Add preview assets », `https://support.google.com/googleplay/android-developer/answer/9866151?hl=en`, lue le 2026-12-24). Le designer évite donc de reprendre l'icône telle quelle à côté du nom. La même page demande au moins quatre captures de 1 080 × 1 920 px pour que l'appli puisse être mise en avant : à viser au CA1.
- 2026-12-24, porteur (transmis par le chef de projet) : **image de présentation et icône validées** (« Oui, je valide tout »), telles que rendues depuis `image-de-presentation.svg` et `rendo-maskable-512.png`. Ces deux dessins ne changent plus. Les captures restent à lui montrer : le CA7 reste ouvert.

## Réalisation (développeur, 24/12/2026)
Douze captures, l'image de présentation et l'icône sont dans `docs/play-store/visuels/`, refaites par deux commandes et contrôlées par un test. Deux lancements des captures donnent des fichiers identiques à l'octet près.

### Fichiers modifiés
- `e2e/tests/captures-play-store.spec.ts` : la spec (cinquième serveur, réglé comme la future production) ; recharge le jeu de démonstration dans la base des tests, puis le complète.
- `e2e/scripts/play-store-captures.mjs`, `fixed-clock.cjs` : la commande et l'horloge arrêtée du site. `play-store-graphics.mjs` : image de présentation et icône. `e2e/package.json` : les deux commandes.
- `tests/play-store-visuals.test.ts` : dimensions, format, poids, métadonnées ; refuse toute image non prévue dans le dossier.
- `docs/play-store/visuels/` (images, mode d'emploi), `docs/tests.md` 7.77.

Ni le produit, ni le jeu de démonstration, ni `e2e/playwright.config.ts` ne changent ; aucune dépendance ajoutée.

### Comment tester
Commandes dans `docs/play-store/visuels/LISEZMOI.md`, partie 0 ; cas dans `docs/tests.md`, 7.77.

### Points d'attention pour la revue
- **Adresse `rendo.ma`** (écran 3) : le serveur des tests affiche une adresse locale et refuse `SITE_URL=https://rendo.ma` (garde de production). La spec remplace l'adresse dans la réponse reçue par le navigateur, sur cet écran seulement. Les liens montrés sont `salma-idrissi` et `yasmine-tazi`, et non `demo-…`.
- **Noms** : personnes du jeu de démonstration, sauf « Mehdi Sebti » (recette PO, R1). En arabe, leurs noms sont transcrits, et la cliente « سلمى » reçoit un nom de famille. « Fatima-Zahra Bennani » est raccourci. « Yasmine Tazi », professionnelle du jeu, est ici une cliente. « Omar Benjelloun » est laissé de côté : c'est aussi le nom d'une personnalité marocaine.
- **Écrans 4 et 5 défilés** : la semaine du professionnel (visio et sur place) et la liste des clients sont plus bas que le haut de l'écran. Le titre et les totaux de « Vos clients » ne sont donc pas sur l'image.
- **Marques de tiers sur l'écran 3** : le bouton « Partager sur WhatsApp » et la phrase sur Instagram font partie de l'écran choisi. Au PO de confirmer, puisque le rappel WhatsApp a été écarté pour cette raison.
- **« Mars 2027 »** est lisible sur l'écran 2 ; la date se change en un seul endroit.
- Non vérifié : `pnpm check` complet et suite e2e (CI) ; relecture de l'arabe par un locuteur natif.

## Revue + QA (24/12/2026)

**Verdict : vert.** Images conformes, reproductibles et contrôlées ; aucun effet sur le produit ni sur les autres tests. Le CA7 reste ouvert (validation des captures par le porteur). Aucune image modifiée par la QA.

### Tests
- En local : `format:check`, `lint`, `typecheck` verts ; tests racine 180 sur 180, dont 16 pour les visuels ; spec des captures 2 sur 2 (`E2E_PORT=3211`).
- Suite complète : en CI (PR #142). À la rédaction, `check`, `integration`, `build` et `e2e build du site` verts, parties e2e en attente : **à relire avant la fusion**.

### Critères d'acceptation
- CA1 : ✅ tailles, format et poids conformes au tableau du mode d'emploi. Les pages de Google n'ont pas été relues par la QA.
- CA2, CA3 : ✅ quatorze images regardées une à une : noms fictifs, ni numéro ni adresse e-mail, aucune trace locale, caméra coupée. Coupes normales d'un écran qui défile.
- CA4 : ✅ un nouveau lancement donne douze fichiers identiques à l'octet près à ceux versionnés ; image de présentation et icône aussi.
- CA5 : ✅ sans `CAPTURES_DIR`, 2 tests sautés ; avec, mais sans la commande, refus « Horloge non arrêtée » et aucune image. En CI, le seul job qui pose `CAPTURES_DIR` ne lance que `captures-022`.
- CA6 : ✅ nom lisible à 256 px de large ; entier avec les deux rognages (trait entier avec le premier, coupé sur les côtés avec le carré, comme annoncé). Icône opaque, coins crème.
- CA7 : ouvert.

### Revue de code
- `fixed-clock.cjs` n'est chargé que par `play-store-captures.mjs` et n'agit que sur `next` et `seed.mjs` ; rien dans `apps/`, `packages/` ni `playwright.config.ts` ne change.
- L'adresse `rendo.ma` n'est remplacée que dans la réponse de `/pro/lien` (écran 3).

Bloquant, important : (aucun)

Mineur :
- **Écran 4, dernière ligne de pixels** : sous la barre « Enregistrer », on devine le contenu qui défile (quatre points gris en arabe, deux coins clairs en français), sur 1 pixel de 1 920. Invisible à taille normale ; probablement un arrondi de la barre collante à l'échelle 2,5. Rien à refaire pour la fiche.

### Petites corrections faites par la QA
- Mode d'emploi, partie 6 : rognages et petite taille désormais regardés.

### Contre-épreuves
Sur `fr/6-visio.png`, puis annulées (`git status` vide) : hauteur de 1 919 px, canal alpha ajouté, métadonnées Exif, image retirée ; et une septième image ajoutée au dossier. Le contrôle échoue à chaque fois, sur le bon fichier.

### Non vérifié
- Rendu dans la Play Console et sur un téléphone ; relecture de l'arabe par un locuteur natif.
- Reproductibilité sur un autre poste (police du système dans la visio).

## Recette PO (24/12/2026)
**Verdict : accepté avec une réserve (R1), à lever avant de montrer les captures au porteur.** Recette sur dossier : les douze captures, l'image de présentation, l'icône, le mode d'emploi et la spec. Aucune commande lancée. Non vérifié sur l'appareil.

1. **Écran 3 (WhatsApp, Instagram) : admis tel quel [P].** C'est l'écran réel de l'appli ; les marques y sont de simples mots qui décrivent l'usage, avec une icône de bulle générique et aucun logo. Le rappel WhatsApp reste écarté : il aurait montré l'interface d'un tiers. La description porte déjà « WhatsApp est une marque de Meta ; Rendo n'est pas un produit de Meta. »
   - Google Play vise les « personnages ou logos » de tiers sans autorisation, et l'usage d'une marque qui prête à confusion sur l'origine de l'appli [F]. Meta demande de ne pas laisser croire à un partenariat et de ne pas faire de sa marque l'élément le plus visible [F].
   - Risque restant, faible : aucune de ces pages ne traite d'une capture d'une autre appli qui écrit ces noms. Meta demande aussi de ne pas traduire ses noms, alors que nos textes arabes les écrivent en lettres arabes, comme dans tout le produit. Google tranche à l'examen.
   - Repli si Google refuse : retirer l'écran 3 dans les deux langues. Il en reste cinq, au-dessus des quatre visées.
2. **Écrans 4 et 5 défilés : acceptés, ne pas recadrer.** On voit ce qui était demandé : visio et sur place sur l'un, nombres de rendez-vous par client sur l'autre. « 7 clients » et l'onglet actif situent l'écran 5.
3. **Noms : un à changer (R1).** « Mehdi Lahlou » est aussi le nom d'un universitaire marocain connu : même règle que pour « Omar Benjelloun ». Les autres sont plausibles et courants ; une recherche rapide n'a pas montré de personnalité connue du même nom, ce qui ne prouve pas qu'il n'y en a aucune. Les différences entre langues (Léa Martin et عبد الرحمن الصقلي ; Yasmine Tazi cliente ou professionnelle) ne gênent pas : chaque fiche ne montre que sa langue.
4. **« Mars 2027 » : non gênant.** Un calendrier a une date. Refaire les captures si la fiche est publiée après le 16 mars 2027, ou quand la date paraît ancienne.
5. **Texte de remplacement fixé** (`playStore.featureGraphic.alt`, 140 caractères au plus), sans changement par rapport à la proposition :
   - `fr` : « Le nom Rendo entouré d'un trait de stylo, comme un jour dans un carnet, sur fond prune. »
   - `ar` : « اسم Rendo محاط بخط قلم، كما نحيط يومًا في مفكرة، على خلفية بنفسجية داكنة. » (à joindre à la relecture par une personne de langue maternelle, décision 55)
6. **Fidélité : conforme**, si la version publiée correspond aux captures. À vérifier avant la mise en ligne (026), sinon refaire ou retirer l'écran concerné :
   - `rendo.ma` est l'adresse réellement en service (écran 3) ;
   - la visio est ouverte (écrans 1, 2, 4 et 6 ; ticket 022-z) ;
   - le compte client est ouvert : l'écran 2 montre « Mes rendez-vous », qui dépend de `CLIENT_ACCOUNT_VISIBLE`.

**R1 (développeur)** : dans `CLIENTS` de `e2e/tests/captures-play-store.spec.ts`, remplacer « Mehdi Lahlou » par « **Mehdi Sebti** » et « مهدي لحلو » par « **مهدي السبتي** » ; refaire les captures. Ce nom fictif n'est pas dans le jeu de démonstration : le PO l'admet pour le CA3, et le jeu de démonstration ne change pas. Dans la partie 5 du mode d'emploi, passer les textes de « proposés » à « fixés par le PO le 2026-12-24 ».

**R1 levée (développeur, 24/12/2026)** : nom changé dans la spec, captures refaites après la fusion de `develop` (seul l'écran 5 change, dans les deux langues), partie 5 du mode d'emploi mise à jour. Écrans 1 et 5 regardés en `fr` et `ar`.

Le CA7 reste ouvert : les captures refaites sont à valider par le porteur.

Sources lues le 2026-12-24 : Google Play, « Add preview assets » (`https://support.google.com/googleplay/android-developer/answer/9866151?hl=en`) et propriété intellectuelle (`https://support.google.com/googleplay/android-developer/answer/9888072?hl=en`) ; Meta, marques WhatsApp (`https://www.meta.com/brand/resources/whatsapp/whatsapp-brand/`) et Instagram (`https://www.meta.com/brand/resources/instagram/instagram-brand/`).

## PR
