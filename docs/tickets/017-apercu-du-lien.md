# Ticket 017 — Aperçu du lien quand il est collé dans WhatsApp ou Instagram

- **Statut** : à faire
- **Taille** : S (à revoir en M par l'architecte si la fabrication de l'image par professionnel le demande)
- **Étape** : 4 — Le client réserve
- **Ticket parent** : aucun
- **Dépendances** : 014, 032-b ; identité visuelle validée ; maquette de l'aperçu validée le 2026-12-15 (décision 40)
- **Maquette de référence** : `docs/design/maquettes/apercu-du-lien.html` (planche) et `apercu-du-lien.md` (fiche : règles de l'image, cas particuliers), version 1 du 2026-12-15, **validée par le porteur le 2026-12-15, version A** (décision 40.6 : image avec les initiales du professionnel). En cas d'écart entre la fiche et ce ticket, **ce ticket l'emporte** pour les textes et l'image de secours.
- **Besoins** : périmètre point 2 ; décisions 19 (page à l'image du professionnel), 22, 29 (logo, nom « Rendo » hors des pages en arabe), 40 ; architecture parties 3.2 (aperçu du lien), 7, 13.2 (taille d'image acceptée par WhatsApp) ; ADR 001, 007
- **Recette PO** : requise (titre, description, image, essai réel dans WhatsApp)
- **Branche** : `feature/017-apercu-du-lien`

## Besoin (porteur)
« Lien de réservation à partager » (décision 13.8) : le professionnel le colle dans WhatsApp ou Instagram ; un aperçu clair (nom, métier) donne confiance au client.

## Objectif
Quand le lien `/{slug}` est collé dans WhatsApp ou Instagram, un aperçu s'affiche avec un titre (« {nom} · Prendre rendez-vous »), une phrase (métier et action) et une image **fabriquée par le serveur pour chaque professionnel** : ses **initiales** dans sa pastille, au centre, **aux couleurs de son thème** (version A, décision 40.6 ; ADR 007). L'aperçu générique (lien inconnu, page de présentation) est aux couleurs du produit.

## Critères d'acceptation
- [ ] CA1 : `/{slug}` porte `og:title` (`preview.title`), `og:description` (`preview.description`, ou `preview.descriptionNoJob` sans métier : jamais de point ni d'espace en tête), `og:image` (1200 × 630, avec `og:image:width` et `og:image:height`), `og:image:alt` (`preview.imageAlt`), `og:site_name` = « Rendo », `og:locale` (`fr_FR` ou `ar_MA`), **dans la langue du professionnel** (`Professional.locale`), quelle que soit la langue du visiteur. Un métier qui finit déjà par un point n'en reçoit pas un second.
- [ ] CA2 : image en PNG (ou JPEG si l'architecte le préfère pour le poids), 1200 × 630 ; **poids sous le seuil vérifié pour WhatsApp** (300 Ko visé, à vérifier sur la documentation officielle ou par essai ; plafond `ImageResponse` 500 Ko) ; valeur retenue, source et date notées dans « Décisions » (voir « Questions à l'architecte »).
- [ ] CA2 bis (version A, fiche partie 5) : fond `--color-bg` du thème (Nuit et safran : filet safran de 16 px en haut) ; **pastille d'initiales** de 300 × 300 px au centre, couleurs `--color-avatar-*` et arrondi du thème à l'échelle (Argile 144 px, Nuit et safran rond, Encre 48 px), initiales en 128 px graisse 600 ; deux colonnes de trois formes de créneaux décoratives (192 × 60 px, bord `--color-border-input` 4 px, fond blanc, la deuxième de la colonne de début pleine `--color-primary`) ; « rendo.ma » (domaine lu dans la configuration) en 26 px `--color-text-muted`, centré en bas. **Aucun autre texte dans l'image : ni le nom, ni le métier, ni de mot traduit.** En arabe, l'image est inversée (colonne pleine à droite). Police du thème si elle existe en `ttf`, `otf` ou `woff` et affiche correctement les lettres arabes isolées, sinon police du produit ; choix noté dans « Réalisation ».
- [ ] CA2 ter : initiales calculées **comme la pastille de la page C1** (deux premières lettres des deux premiers mots du nom ; une seule lettre si un seul mot ; en arabe, deux lettres isolées séparées d'une espace) : même fonction que la page, pas de seconde règle.
- [ ] CA2 quater : le **carré central** (pixels 285 à 915 en largeur) contient la pastille entière (WhatsApp sur ordinateur et certains affichages recadrent l'image en carré).
- [ ] CA2 quinquies : l'adresse de l'image change quand le **thème** ou le **nom** du professionnel change (version dans l'adresse), pour que les nouveaux partages prennent la nouvelle image ; un aperçu déjà partagé garde l'ancienne (limite acceptée, ADR 007).
- [ ] CA2 sexies : si la fabrication de l'image échoue, les balises restent et `og:image` pointe vers **l'image générique du produit** (fichier fixe) ; l'erreur est journalisée sans donnée personnelle.
- [ ] CA3 : lien inconnu et page de présentation → aperçu générique : `preview.generic.title`, `preview.generic.description` (l'accroche validée), image générique fixe (fond `#F6F1E9`, symbole « jour entouré » prune 220 px, « Rendo » en Fraunces 88 px `#2A1830`, « rendo.ma » en bas), `og:image:alt` = `preview.generic.imageAlt`.
- [ ] CA4 : aucune donnée de client (nom, numéro, rendez-vous) dans les balises ni dans l'image ; l'aperçu ne dit rien des disponibilités (un professionnel sans créneau a le même aperçu).
- [ ] CA5 : essai réel en recette : lien collé dans WhatsApp sur le téléphone du porteur (thème Argile au moins, un professionnel au nom latin et un au nom arabe), dans WhatsApp Web, et dans Instagram si possible ; captures jointes.
- [ ] CA6 : tests automatiques des balises (avec et sans métier, `fr` et `ar`, lien inconnu), de la taille et du poids de l'image dans les trois thèmes `fr` et `ar`, et comparaison de captures de l'image avec la planche ; essai d'un nom arabe noté dans « Réalisation » ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre : sans objet
- [x] Dans les trois thèmes (A, B, C) : une image par thème en `fr` et en `ar`, plus l'aperçu générique ; essai réel dans WhatsApp au moins dans le thème A
- [ ] Police agrandie (taille de texte maximale du système) : sans objet (rendu par la messagerie)
- [x] Petit écran (et grand écran / paysage si pertinent) : aperçu dans WhatsApp sur téléphone et WhatsApp Web (recadrage en carré)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : professionnel sans métier, inconnu, fabrication de l'image en échec
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom très long (titre coupé par la messagerie, image inchangée), nom d'un seul mot (une initiale), nom arabe, métier qui finit par un point
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [ ] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant) : texte de remplacement de l'image seulement (CA1)
- [x] Réseau lent : image légère

## Textes exacts
Fixés par le PO le 2026-12-15 d'après la fiche de la maquette validée. **Tout l'arabe est à faire relire par un locuteur natif avant la recette** ; le relecteur peut corriger l'arabe sans repasser par le PO, en le notant ici. Les aperçus sont lus hors du site (WhatsApp, Instagram) : le nom du produit y reste « Rendo », aussi en arabe (décision 29).

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `preview.title` *(même texte que `booking.chooseSlot.pageTitle`, ticket 014)* | {name} · Prendre rendez-vous | {name} · حجز موعد | ☑ 2026-12-15 |
| `preview.description` | {profession}. Choisissez votre créneau et réservez en ligne. | {profession}. اختاروا موعدكم واحجزوا عبر الإنترنت. | ☑ 2026-12-15 |
| `preview.descriptionNoJob` *(nouvelle)* | Choisissez votre créneau et réservez en ligne. | اختاروا موعدكم واحجزوا عبر الإنترنت. | ☑ 2026-12-15 |
| `preview.imageAlt` *(nouvelle)* | Initiales de {name} aux couleurs de sa page | الأحرف الأولى من اسم {name} بألوان صفحة الحجز | ☑ 2026-12-15 |
| `preview.generic.title` | Rendo | Rendo | ☑ 2026-12-15 |
| `preview.generic.description` *(accroche validée, décision du 2026-12-14 ; même texte que `product.home.headline`)* | Que vous soyez prof, coach ou autre, gérez tous vos rendez-vous clients en un seul endroit. | سواء كنتم أساتذة أو مدربين أو غير ذلك، أديروا جميع مواعيد زبائنكم في مكان واحد. | ☑ 2026-12-15 |
| `preview.generic.imageAlt` *(nouvelle)* | Logo de Rendo | شعار Rendo | ☑ 2026-12-15 |

## Hors périmètre
- Photo du professionnel (non prévue ; il reste représenté par ses initiales).
- Nom ou métier écrits dans l'image (le titre et la phrase les disent déjà ; évite les noms coupés et l'arabe mal lié par le moteur d'image).
- Mettre à jour un aperçu déjà partagé quand le professionnel change de thème ou de nom : WhatsApp garde l'image en mémoire (limite acceptée, ADR 007).
- Trois images fixes par thème (version B, non retenue par le porteur).

## Questions au porteur
Aucune (version A choisie, décision 40.6).

## Questions à l'architecte (posées par le designer et le PO le 2026-12-15 ; réponse notée et datée ici avant le développement)
1. **Poids et format de l'image** : seuil réel accepté par WhatsApp pour afficher une grande image d'aperçu (300 Ko souvent cité, non vérifié) ; PNG ou JPEG ; poids obtenu avec `ImageResponse` dans les trois thèmes. Source et date à noter.
2. **Police dans l'image** : police du thème (Cairo, Readex Pro, IBM Plex Sans existent en `ttf`) ou police du produit ; rendu des lettres arabes isolées par le moteur d'image de Next.js.
3. **Fabrication et cache** : image fabriquée à la demande et gardée en cache (adresse versionnée par thème et nom, CA2 quinquies) ou fabriquée à l'enregistrement du profil ; coût sur l'hébergement Render.

## Décisions
- 2026-12-14, architecte : l'aperçu du lien d'un professionnel suit son thème ; l'aperçu générique suit l'identité du produit (ADR 007).
- 2026-12-15, porteur (décision 40.6) : **version A** : image avec les initiales du professionnel, aux couleurs de son thème, fabriquée pour chaque professionnel. Objectif et critères réécrits par le PO d'après la fiche de la maquette.
- 2026-12-15, PO : **écart corrigé avec `docs/design/themes.md`** (partie 5, ligne « Aperçu du lien dans WhatsApp ») : ce document proposait « trois images préparées une fois, une par thème, sans texte » (proposition validée avec les thèmes le 2026-12-14, décision 22) ; la décision 40.6, plus récente, la remplace par la version A. La ligne de `themes.md` est mise à jour et datée.
- 2026-12-15, PO : **image de secours** = image générique du produit (fichier fixe déjà nécessaire pour CA3), et non « version B du thème » comme le proposait la fiche (partie 6) : cela éviterait de dessiner et tenir trois images de plus pour un cas rare. Si le designer préfère la version B en secours, il le note ici.
- 2026-12-15, PO : textes fixés (tableau ci-dessus). Écarts avec la fiche : `preview.imageAlt` dit « aux couleurs de sa page » (plus naturel que « sur les couleurs ») ; en arabe, forme neutre « بألوان صفحة الحجز » (« aux couleurs de la page de réservation ») au lieu de « صفحته », masculin, pour convenir à une professionnelle comme à un professionnel. Variables nommées en anglais (`{name}`, `{profession}`).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
