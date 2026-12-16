# Ticket 017 — Aperçu du lien quand il est collé dans WhatsApp ou Instagram

- **Statut** : terminé — fusionné dans develop (2026-12-16, PR #34)
- **Taille** : M (revue par l'architecte le 2026-12-15 : image fabriquée par professionnel, voir « Questions à l'architecte », question 3)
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
   - **Réponse (2026-12-15, architecte)** :
     - **Ce que Meta écrit** (page « Link Previews » de la plateforme WhatsApp Business, [lue le 2026-12-15](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/)) [VÉRIFIÉ] : image `og:image` **sous 600 Ko**, d'au moins 300 px de large, rapport largeur/hauteur de 4:1 au plus, adresse **absolue** ; `og:title`, `og:description` et **`og:url`** non vides, dans le `<head>` ; le `<head>` doit se trouver **dans les 300 premiers Ko du HTML** (c'est l'origine probable du « 300 Ko » souvent cité) ; `og:url` sans paramètre de session ni d'identification ; description de 80 caractères environ, titre sur deux lignes au plus. Aucun format d'image imposé. Rien sur la mémoire (cache) de WhatsApp.
     - **Le « 300 Ko »** vient d'éditeurs de sites (Wix, Rank Math) qui constatent des images non affichées au-delà [NON VÉRIFIÉ chez Meta]. **Retenu : seuil du test à 300 Ko** (marge sous les 600 Ko officiels, et sous les constats), PNG, 1200 × 630 (rapport 1,9:1).
     - **Format : PNG.** `ImageResponse` ne produit que du PNG (Satori puis Resvg) [VÉRIFIÉ le 2026-12-15, [Next.js, page mise à jour le 2026-12-15](https://nextjs.org/docs/app/api-reference/functions/image-response)] ; un JPEG demanderait une conversion par `sharp`, inutile : aplats de couleur, quelques formes et deux lettres se compressent très bien en PNG (quelques dizaines de Ko attendus [estimation, à mesurer]). Poids mesurés dans les trois thèmes, `fr` et `ar`, notés dans « Réalisation » ; test automatique ≤ 300 Ko.
     - **À ajouter aux balises (CA1)** : `og:url` = adresse absolue `https://<domaine>/{slug}` sans paramètre, `og:type` = `website`, `og:image:type` = `image/png`. `og:locale` : reprendre la constante de la page de présentation (ticket 033 : `fr_MA`, `ar_MA`) plutôt que `fr_FR`, pour une seule règle dans le site (sans effet visible connu ; le PO peut s'y opposer).
     - **Balises dans le `<head>` pour les robots** : Next.js 16 peut envoyer les métadonnées après le début de la page pour les navigateurs, et les met dans le `<head>` pour les robots qu'il reconnaît [NON VÉRIFIÉ que les robots de WhatsApp et de Meta (`WhatsApp/…`, `facebookexternalhit`) sont dans sa liste par défaut]. Test obligatoire : `/{slug}` demandé avec ces deux `User-Agent` renvoie les balises `og:*` **dans le `<head>`**, dans les 300 premiers Ko ; sinon, régler `htmlLimitedBots` dans `next.config`.
2. **Police dans l'image** : police du thème (Cairo, Readex Pro, IBM Plex Sans existent en `ttf`) ou police du produit ; rendu des lettres arabes isolées par le moteur d'image de Next.js.
   - **Réponse (2026-12-15, architecte)** : **police du thème**, fichiers `ttf` **statiques** (pas la version « variable » : Satori dessine une police variable dans sa graisse par défaut [VÉRIFIÉ le 2026-12-15, [Satori](https://github.com/vercel/satori)], on n'aurait pas la graisse 600).
     - Fichiers : par famille, graisse **600** pour les initiales et **400** pour « rendo.ma » (la planche l'écrit en graisse normale) : Cairo (A), Readex Pro (B) ; pour Encre (C), IBM Plex Sans pour des initiales latines, **IBM Plex Sans Arabic** pour des initiales arabes (le choix suit l'**écriture des initiales**, pas la langue du professionnel : un nom latin d'un professionnel en arabe garde IBM Plex Sans). Pris aux dépôts officiels des familles (licence OFL, fichier de licence copié à côté), rangés dans `apps/web/assets/og-fonts/`, **hors** de `next/font` (qui ne fournit que du `woff2`, refusé par `ImageResponse`). Lus une fois au chargement du module (`readFile`), runtime Node ; **une seule famille passée par image**. Taille des fichiers notée dans « Réalisation » ; si un fichier dépasse 300 Ko, le réduire aux lettres utiles (latin, arabe, chiffres, « . »).
     - **Arabe** : les initiales sont des lettres **isolées** séparées d'une espace : aucune liaison de lettres n'est demandée au moteur, le risque de l'ADR 007 (« arabe mal lié ») ne se pose pas. Risque restant : **l'ordre** des deux lettres (Satori n'applique qu'un algorithme bidirectionnel simplifié [VÉRIFIÉ, même source]). Parade si la capture montre l'ordre inversé : dessiner chaque initiale dans sa propre boîte, dans l'ordre voulu (première initiale à droite), sans compter sur le moteur. Essai avec « نادية التازي » (→ « ن ت ») noté dans « Réalisation ».
     - **Image générique** : aucune police si possible : le symbole et le nom « Rendo » en tracés (SVG) du logo, comme le prévoyait le ticket 033 ; sinon Fraunces en `ttf` statique. Sans police, elle ne peut pas échouer pour une police manquante : c'est ce qui en fait une bonne image de secours.
3. **Fabrication et cache** : image fabriquée à la demande et gardée en cache (adresse versionnée par thème et nom, CA2 quinquies) ou fabriquée à l'enregistrement du profil ; coût sur l'hébergement Render.
   - **Réponse (2026-12-15, architecte)** : **fabriquée à la demande**, adresse versionnée, longue durée de cache. Pas de fabrication à l'enregistrement du profil : il faudrait stocker les images (le disque d'un service web Render n'est pas permanent ; des images dans la base, c'est du poids et une étape de plus à chaque changement de thème ou de nom) pour un gain nul.
     - **Adresse** : gestionnaire de route `GET /api/apercu/{slug}/{version}` (runtime Node ; `api` est déjà un mot refusé comme lien de professionnel). `version` = 10 premiers caractères hexadécimaux du SHA-256 de (nom affiché, thème, langue du professionnel, `PREVIEW_IMAGE_DESIGN_VERSION`, constante à augmenter quand le dessin change). La langue y entre car l'image est inversée en arabe. `generateMetadata` de `/{slug}` calcule la même version et écrit l'adresse absolue (`metadataBase` = `siteOrigin`, comme la page de présentation).
     - **Réponses** : version à jour → PNG avec `Cache-Control: public, max-age=31536000, immutable` ; version périmée (ancien partage) → l'image **actuelle**, `max-age=300` ; `slug` inconnu ou compte en suppression → 404. Une petite mémoire dans le serveur (les 100 dernières images, clé `slug` + version, quelques Mo au plus) évite de redessiner quand WhatsApp, Instagram et les téléphones de chaque destinataire viennent la chercher, et amortit des appels répétés.
     - **Échec de fabrication (CA2 sexies)** : la page ne peut pas savoir à l'avance que l'image échouera ; c'est donc **l'adresse de l'image** qui répond avec l'**image générique** (dessinée dans le même processus, sans police ni donnée), `max-age=300`, et l'erreur est journalisée avec l'identifiant du professionnel, jamais son nom. `og:image` pointe directement vers l'image générique seulement si les données du professionnel ne permettent pas de calculer la version. Limite : si WhatsApp a déjà gardé l'image générique pour cette adresse, elle reste jusqu'au prochain changement de nom ou de thème (accepté, cas rare).
     - **Image générique** : une seule, fixe, dessinée **à la construction** du site (route statique, `GET /api/apercu/rendo`) et reprise par la page de présentation (`opengraph-image.tsx` de `(landing)` et `ar`, ticket 033), qui passe au dessin du CA3. Lien inconnu : `generateMetadata` renvoie les balises génériques ; vérifier par un test qu'elles sont bien dans la page « introuvable » rendue par `notFound()` [comportement de Next.js NON VÉRIFIÉ].
     - **Coût sur Render** : aucun service ni abonnement en plus ; quelques dizaines à quelques centaines de millisecondes de calcul par image nouvelle sur le service web existant [estimation, à mesurer en recette], une fois par version grâce aux caches. Négligeable au pilote.
     - **Taille du ticket : M** (route d'image, polices, versions, image de secours, balises, tests dans 3 thèmes × 2 langues).

## Décisions
- 2026-12-14, architecte : l'aperçu du lien d'un professionnel suit son thème ; l'aperçu générique suit l'identité du produit (ADR 007).
- 2026-12-15, porteur (décision 40.6) : **version A** : image avec les initiales du professionnel, aux couleurs de son thème, fabriquée pour chaque professionnel. Objectif et critères réécrits par le PO d'après la fiche de la maquette.
- 2026-12-15, PO : **écart corrigé avec `docs/design/themes.md`** (partie 5, ligne « Aperçu du lien dans WhatsApp ») : ce document proposait « trois images préparées une fois, une par thème, sans texte » (proposition validée avec les thèmes le 2026-12-14, décision 22) ; la décision 40.6, plus récente, la remplace par la version A. La ligne de `themes.md` est mise à jour et datée.
- 2026-12-15, PO : **image de secours** = image générique du produit (fichier fixe déjà nécessaire pour CA3), et non « version B du thème » comme le proposait la fiche (partie 6) : cela éviterait de dessiner et tenir trois images de plus pour un cas rare. Si le designer préfère la version B en secours, il le note ici.
- 2026-12-15, PO : textes fixés (tableau ci-dessus). Écarts avec la fiche : `preview.imageAlt` dit « aux couleurs de sa page » (plus naturel que « sur les couleurs ») ; en arabe, forme neutre « بألوان صفحة الحجز » (« aux couleurs de la page de réservation ») au lieu de « صفحته », masculin, pour convenir à une professionnelle comme à un professionnel. Variables nommées en anglais (`{name}`, `{profession}`).
- 2026-12-15, architecte : réponses aux questions 1 à 3 (section « Questions à l'architecte »). En bref : PNG 1200 × 630, test à 300 Ko au plus (Meta écrit 600 Ko, [page lue le 2026-12-15](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/)) ; `og:url`, `og:type` et `og:image:type` ajoutés ; balises dans le `<head>` pour les robots de WhatsApp et de Meta (test) ; police du thème en `ttf` statique, une famille par image, choisie selon l'écriture des initiales ; image fabriquée à la demande à l'adresse `/api/apercu/{slug}/{version}`, cache d'un an, image générique en secours servie par la même adresse ; ticket passé en M. Architecture 7.0 et 13.2 mises à jour.

## Réalisation (développeur, 16/12/2026)

Fait :
- **Balises** (CA1, CA3, CA4) : `generateMetadata` de `/{slug}` ajoute `og:title`, `og:description` (ou `descriptionNoJob`, point final du métier retiré), `og:image` absolue et versionnée avec `og:image:width`/`height`/`type`/`alt`, `og:site_name` « Rendo », `og:locale` (`fr_MA`/`ar_MA`, constante unique partagée avec la page de présentation comme le propose l'architecte), `og:url` sans paramètre, `og:type` ; **dans la langue du professionnel** (traducteur `createTranslator` sur `Professional.locale`), le titre de l'onglet restant dans celle du visiteur. Lien inconnu ou compte en suppression : la page « introuvable » du groupe `(app)` porte les balises génériques (langue du visiteur). Vérifié : Next.js 16.5.1 met les balises dans le `<head>` pour `WhatsApp/…` et `facebookexternalhit` (liste `htmlLimitedBots` par défaut, aucun réglage nécessaire) ; test e2e avec les deux robots.
- **Image** (CA2 à CA2 sexies) : `ImageResponse` de `next/og` (aucune dépendance ajoutée). `GET /api/apercu/{slug}/{version}` : version = 10 caractères hexadécimaux du SHA-256 de (nom, thème, langue, `PREVIEW_IMAGE_DESIGN_VERSION`) ; version à jour → `max-age=31536000, immutable` ; ancienne version → image actuelle, `max-age=300` ; inconnu ou en suppression → 404 ; échec du dessin → image générique, `max-age=300`, journal `{ professionalId, error }` sans nom. Mémoire des 100 dernières images. Image générique fixe `GET /api/apercu/rendo`, dessinée à la construction, aussi reprise par la page de présentation (`opengraph-image.tsx` de `/` et `/ar`, qui passe au dessin du CA3). Dessin de la planche à l'échelle : pastille 300 px au centre (arrondis 144 px / rond / 48 px), initiales 128 px graisse 600, deux colonnes de trois créneaux 192 × 60 bord 4 px, la deuxième de la colonne de début pleine (à droite en arabe), filet safran 16 px, « rendo.ma » 26 px. Initiales : `initialsOf` de `@rdv/domain` (même fonction que C1, CA2 ter) ; initiales arabes dessinées une case par lettre, la première à droite (parade de l'architecte, sans compter sur le moteur). Adresse en bas : domaine de `SITE_URL` (sinon `RENDER_EXTERNAL_URL`), sinon `rendo.ma`.
- **Poids mesurés** (CA2, polices du thème, 16/12/2026) : « Nadia Tazi » Argile 32,6 Ko, Nuit et safran 33,4 Ko, Encre 20,3 Ko ; « نادية التازي » Argile 32,9 Ko, Nuit et safran 32,6 Ko, Encre 20,0 Ko (fr et ar à 0,1 Ko près) ; générique 31,5 Ko. Test automatique ≤ 300 Ko (valeur de l'architecte, page Meta lue le 2026-12-15 : 600 Ko).
- **Polices (CA2 bis)** : téléchargées le 16/12/2026 avec l'accord du porteur (« oui télécharge les polices »), `ttf` statiques des dépôts officiels à une version figée, licence OFL à côté : Cairo 3.116 (`github.com/Gue3bara/Cairo`, étiquette `v3.116` : la dernière version publiée en statique ; le site affiche la 3.130 variable), Readex Pro (`github.com/googlefonts/readexpro`, commit `563dfbb`), IBM Plex Sans et IBM Plex Sans Arabic (`github.com/IBM/plex`, commit `ba3013d`), Fraunces 72 pt (`github.com/undercasetype/Fraunces`, commit `7ccdec3`). Adresses exactes dans `apps/web/assets/og-fonts/LISEZMOI.md`. `google/fonts` ne publie plus que les versions variables de quatre de ces familles, que le moteur dessinerait dans leur graisse par défaut. Fichiers de 96 à 246 Ko (1,6 Mo en tout), lus par le serveur seulement ; pas de réduction aux lettres utiles (chacun est sous 300 Ko, et il faudrait un outil de plus). `PREVIEW_IMAGE_DESIGN_VERSION` passe à 2. Une famille par image : Cairo (A), Readex Pro (B), IBM Plex Sans ou IBM Plex Sans Arabic selon l'écriture des initiales (C), Fraunces (générique). Sans fichier, aucune police n'est cherchée sur Internet (initiales latines en police par défaut, initiales arabes → image générique).
- **Essai d'un nom arabe** « نادية التازي » dans les trois thèmes, fr et ar : les deux lettres isolées s'affichent, dans le bon ordre (la première à droite), avec la police du thème. Avec la règle actuelle de `initialsOf` elles valent « ن ا » (voir « Points d'attention »). Dans Argile, les lettres arabes de Cairo sont un peu basses dans la pastille (métriques de la police) ; elles restent entières dans la pastille.
- Textes : nouvel espace de noms `preview` (fr, ar), textes exacts du tableau ; aucun « : ; ! ? » en français, donc rien à faire pour la règle des espaces du ticket 041.

### Corrections après la revue + QA (développeur, 16/12/2026)
- **Bloquant (polices cherchées sur Internet)** : l'image d'un professionnel n'est dessinée que si **chaque lettre à dessiner** (initiales et adresse du site) est dans la table `cmap` des deux fichiers de la police du thème. Nouveau `apps/web/src/link-preview/font-coverage.ts` : lecture des sous-tables Unicode, formats 4 et 12, sans dépendance. Sinon `PreviewFontMissingError`, et l'image générique est servie. Sans le fichier du thème, plus de repli sur la police par défaut du moteur, même pour des initiales latines. L'image générique ne garde Fraunces que si cette police a toutes ses lettres ; sinon elle passe à la police par défaut, qui couvre l'ASCII de « Rendo » et de l'adresse (punycode). Le test de la QA est réactivé tel quel et passe : aucun `fetch` pour Ɣ, Ɛ, Ẓ, ڭ, ݣ dans les trois thèmes.
  - Défense supplémentaire sur le chargeur de secours lui-même : **impossible**. `ImageResponse` lui passe toujours `loadDynamicAsset` et n'a pas d'option pour le couper (lu dans `next/dist/compiled/@vercel/og/index.node.js`, Next.js 16.5.1). Remplacer `fetch` le temps du dessin toucherait toutes les requêtes du serveur en même temps. La parade est donc de ne jamais lui donner une lettre absente.
- **Mineurs** :
  - Nouveau test de l'ordre des initiales arabes (« ن س » : « ن » à droite) dans les trois thèmes. Contre-épreuve faite : avec le sens inversé, les trois tests échouent.
  - `/api/apercu/rendo` est gardée un jour (`Cache-Control: public, max-age=86400`), vérifié en e2e.
  - Commentaires de `preview-fonts.ts` et `LISEZMOI.md` corrigés.
- **Résultats** : `pnpm check` vert (web 337, domain 401, db 148, i18n 74, integrations 8, racine 55) ; e2e liés (port 3280) : 390 réussis, 102 sautés (« views-off »), 0 échec.
- **CA3, page de présentation** : les textes de `/` et `/ar` restent ceux du ticket 033 : titre « Rendo — vos rendez-vous clients en un seul endroit », phrase `landing.meta.description`, texte de remplacement `landing.meta.imageAlt` (en arabe « شعار روندو »). Seule l'image passe au dessin générique du CA3. Raison : ce sont les textes d'une page déjà validée et fusionnée (ticket 033, recette PO faite). Ils servent aussi au titre de l'onglet et au référencement (`<title>`, `description`). En arabe, le nom « روندو » y suit la règle des pages arabes du site, alors que le CA3 écrit « Rendo » (décision 29 : nom latin hors des en-têtes arabes). Remplacer ces textes par `preview.generic.*` changerait une page validée sans décision. **À trancher par le PO à la recette** ; non modifié.

### Fichiers modifiés
- `packages/domain/src/link-preview/link-preview.ts` (+ test) : métier de la phrase, écriture et cases des initiales ; export dans `packages/domain/src/index.ts`.
- `packages/i18n/src/messages/fr/preview.json`, `ar/preview.json`, `messages/index.ts`.
- `apps/web/src/link-preview/` : `preview-fonts.ts`, `preview-image.tsx`, `preview-version.ts`, `preview-image-store.ts`, `preview-metadata.ts`, `png-test-reader.ts` (lecture de PNG pour les tests) et leurs tests.
- `apps/web/src/styles/themes/preview-image-colors.ts` (+ test : égalité avec les jetons CSS des thèmes), `brand-image.ts` et son test (couleurs du CA3).
- `apps/web/src/app/api/apercu/[slug]/[version]/route.ts`, `apps/web/src/app/api/apercu/rendo/route.ts`.
- `apps/web/src/app/(app)/[slug]/page.tsx`, `apps/web/src/app/(app)/not-found.tsx`, `apps/web/src/app/(landing)/opengraph-image.tsx`, `apps/web/src/app/ar/opengraph-image.tsx` ; `apps/web/src/landing/preview-image.tsx` supprimé (remplacé) ; `OPEN_GRAPH_LOCALES` déplacé de `landing/landing-metadata.ts` vers `seo/site.ts`.
- `apps/web/src/link-preview/font-coverage.ts` (+ test) : lettres dessinables d'une police (table `cmap`).
- `apps/web/assets/og-fonts/` : `LISEZMOI.md` (sources et dates), dix fichiers `ttf` et quatre licences OFL.
- `e2e/tests/apercu-du-lien.spec.ts`.

### Comment tester
- `pnpm check` ; `E2E_PORT=3280 pnpm test:e2e apercu-du-lien presentation choisir-un-creneau adresse-inconnue`.
- À la main : `pnpm dev`, puis `curl -A "WhatsApp/2.23" http://localhost:3000/demo-salma` (balises `og:` dans le `<head>`) et ouvrir l'adresse de `og:image` ; `/api/apercu/rendo`.
- Captures (non versionnées) : `docs/captures/017/apercu-{clay,night-saffron,ink}-{fr,ar}.png`, `…-{fr,ar}-nom-arabe.png` (« نادية التازي ») et `apercu-generique.png`.

### Résultats (16/12/2026, avec les polices)
- `pnpm check` vert : domain 401, i18n 74, db 148, integrations 8, web 329 (dont les 3 tests « nom arabe », qui tournent maintenant), racine 55 ; lint, types, construction.
- E2E liés (port 3280) : 390 réussis, 102 sautés (projets « views-off »), 0 échec ; dont `apercu-du-lien.spec.ts` 11 tests × 4 projets.
- Comparaison avec la planche : tests de pixels (fond, filet, forme pleine du bon côté, bords, pastille dans le carré 285–915, arrondis) + captures relues à l'œil.

### Points d'attention pour la revue
- **Polices** : fichiers binaires versionnés (1,6 Mo) ; Cairo en 3.116 statique alors que le site affiche la 3.130 variable (voir plus haut).
- **Initiales arabes** : `initialsOf` (C1) donne aujourd'hui « ن ا » pour « نادية التازي » (article « ال » non sauté). Règle tranchée par le PO le 16/12/2026 : avis `docs/revues/2026-12-16-initiales-nom-arabe-po.md` (registre `docs/sources.md`, S-039) ; la correction de `initialsOf` se fait dans un bug séparé (BUG-006), après ce ticket. L'image suit `initialsOf` (CA2 ter) et suivra donc la correction d'elle-même ; les tests du 017 ne figent plus « ن ا » (nom arabe sans article, « نادية سلمي » → « ن س »). Après BUG-006, refaire la capture « نادية التازي ».
- **Ligne de base** : l'image n'utilise aucune position gauche/droite (règle des propriétés logiques) ; l'inversion arabe est dessinée par l'ordre des colonnes.
- **Adresse « rendo.ma »** de l'image générique : lue à la construction ; si `SITE_URL` et `RENDER_EXTERNAL_URL` sont absents au build, « rendo.ma » est écrit.
- Twitter (`twitter:*`) non ajouté (non demandé).
- **Non vérifié** : CA5 (essai réel dans WhatsApp sur le téléphone, WhatsApp Web, Instagram) : demande une adresse publique (recette) ; non vérifié sur appareil.

## Revue + QA (16/12/2026)

**Verdict après contre-vérification : vert** (voir « Contre-vérification » en fin de section). Verdict de la première passe, gardé pour mémoire :

**Verdict : rouge.** Tout est conforme et bien testé, sauf un point : pour certaines lettres absentes de la police du thème, le moteur d'image va chercher une police chez Google Fonts en envoyant les initiales (bloquant 1). La correction est courte.

### Suite complète (décision 43)
- `pnpm install --frozen-lockfile` puis `pnpm check` : vert (format, lint, types, construction) ; racine 55, i18n 74, domain 401, integrations 8, db 148, web 329 ; 0 échec.
- E2E liés au ticket (`E2E_PORT=3310`, `apercu-du-lien presentation choisir-un-creneau adresse-inconnue`) : 390 réussis, 102 sautés (projets « views-off »), 0 échec, rejoué deux fois. La CI passe la suite complète.

### Critères d'acceptation
- CA1 : ✅ test e2e (robots `WhatsApp/…` et `facebookexternalhit`, balises dans le `<head>`, avant 300 Ko ; langue du professionnel avec les cookies `ar`/`fr`/aucun), tests unitaires de `preview-metadata`, et `curl` sur le site construit. `og:url`, `og:type`, `og:image:type` présents.
- CA2 : ✅ PNG 1200 × 630, 20 à 34 Ko (tests unitaires dans 3 thèmes × fr/ar et e2e sur les trois démos ; seuil 300 Ko).
- CA2 bis : ✅ captures relues à l'œil contre la planche (`apercu-du-lien.md`, partie 5) : fond, filet safran, pastille 300 px et arrondis, colonnes de créneaux, colonne pleine à droite en arabe, « rendo.ma », aucun autre texte. Tests de pixels. Polices du thème (Cairo, Readex Pro, IBM Plex Sans / Sans Arabic). Dans Argile, les lettres arabes de Cairo sont un peu basses dans la pastille (déjà noté par le développeur) : entières, acceptable.
- CA2 ter : ✅ `initialsOf` (même fonction que C1). Les tests ne figent pas « ن ا » (`link-preview.test.ts` et `preview-image-store.test.ts` utilisent « نادية سلمي » ou le résultat de `initialsOf`) : BUG-006 ne les cassera pas.
- CA2 quater : ✅ test de pixels (pastille dans 285–915).
- CA2 quinquies : ✅ tests unitaires (nom, thème, langue) et e2e (thème puis nom changés en base → nouvelle adresse) ; ancienne adresse → image actuelle, 5 min.
- CA2 sexies : ✅ tests unitaires : image générique, 5 min, journal `{ professionalId, error }` sans le nom ; base illisible → générique, journal avec le seul nom de l'erreur.
- CA3 : ✅ pour le lien inconnu et le compte en suppression (e2e). ⚠️ page de présentation : voir « Important 1 ».
- CA4 : ✅ e2e (aucun client ni numéro dans les balises) ; l'image ne reçoit que thème, initiales, sens et domaine (type `ProfessionalPreviewDrawing`) ; le nom n'est pas lisible dans l'adresse (empreinte).
- CA5 : ⚠️ non vérifié (essai réel dans WhatsApp, WhatsApp Web, Instagram : demande la recette en ligne). **Non vérifié sur appareil.**
- CA6 : ✅ sauf la garantie « aucune police sur Internet » (bloquant 1).

### Conditions de vérification
- Trois thèmes × fr/ar + générique : ✅ (tests et captures). Recadrage en carré : ✅ (CA2 quater). États : sans métier, inconnu, en suppression, échec du dessin : ✅. Valeurs extrêmes : nom très long, un seul mot, sans lettre, nom arabe, métier avec point : ✅. Slugs bizarres (`%00`, `..%2F..%2Fetc`, 3 000 caractères, majuscules, `%E2%80%AE`, `/api/apercu/rendo/1`, `/api/apercu/api/1`) sur le site construit : 404 sans contenu ni journal ; version de 3 000 caractères : image actuelle, 5 min. Téléphone réel : non vérifié.

### Revue de code
Bloquant :
1. `apps/web/src/link-preview/preview-image.tsx` (`renderProfessionalPreviewPng`) et `packages/domain/src/link-preview/link-preview.ts` (`initialsScript`) — **le moteur va chercher des polices sur Internet**. `ImageResponse` de Next.js passe toujours à Satori un `loadAdditionalAsset` qui, pour toute lettre absente des polices fournies, appelle `https://fonts.googleapis.com/css2?family=…&text=<initiales>` (vu dans `next/dist/compiled/@vercel/og/index.node.js`, `loadDynamicAsset`). `initialsScript` accepte tout `\p{Script=Latin}` et tout `\p{Script=Arabic}`, bien plus large que les polices. Essai de la QA (fetch espionné) : Ɣ et Ɛ (alphabet amazigh en lettres latines) dans les trois thèmes, ڭ et ݣ (le « g » marocain, ex. « ݣسوس ») dans Argile et Nuit et safran, Ẓ dans Argile → appel réseau ; sans réseau, la pastille reste vide sans erreur. Conséquences : initiales envoyées à Google (vie privée), réponse lente, et le commentaire « aucune police n'est jamais cherchée sur Internet » (`preview-fonts.ts`, `LISEZMOI.md`, « Réalisation ») est faux. **Correction proposée** : ne déclarer « latin » ou « arabic » que des lettres que les polices ont vraiment (liste fermée par famille, ou lecture de la table des caractères des `ttf` au chargement, sans dépendance) ; sinon `PreviewFontMissingError` → image générique. Test reproducteur ajouté, désactivé : « aucune police n'est cherchée sur Internet, quelles que soient les initiales acceptées » (`preview-image.test.tsx`), à réactiver.

Important :
1. Page de présentation (`/`, `/ar`) : seule l'image passe au dessin du CA3 ; titre, phrase et texte de remplacement restent ceux du ticket 033 (« Rendo — vos rendez-vous clients… », `landing.meta.imageAlt`, en arabe « شعار روندو »), alors que le CA3 demande `preview.generic.*` (« Rendo », l'accroche, « شعار Rendo »). Probablement voulu (textes validés au 033), mais l'écart n'est pas noté dans « Réalisation » : au PO de trancher à la recette, puis le noter.

Mineur :
1. Ordre des deux initiales arabes (première à droite) : vérifié seulement à l'œil sur les captures ; aucun test ne casserait si `row-reverse` était retiré.
2. `/api/apercu/rendo` répond `Cache-Control: public, max-age=0, must-revalidate` (réglage par défaut d'une route statique) : sans effet connu sur WhatsApp ; un `max-age` d'un jour éviterait des appels répétés.
3. Dossier des polices lu par `process.cwd()` : juste au build et au démarrage de Render (`cd apps/web && next start`) et des e2e (même commande, polices bien utilisées : images de 20 à 34 Ko) ; à revoir si le site passe un jour en `output: "standalone"`.
4. `docs/tests.md` avait deux sections « 7.9 » (016-a) : non corrigé (hors ticket).

Polices : licences OFL présentes pour les cinq familles (Plex et Plex Arabic partagent `IBMPlex-OFL.txt`), sources à version figée notées dans `LISEZMOI.md` ; fichiers lus par le serveur seulement. Journaux : aucun nom ni numéro (identifiant et nom de l'erreur). Mémoire : clé `slug/version calculée`, donc une version inventée ne crée pas d'entrée ; borne de 100 testée.

### Tests ajoutés par la QA
- `preview-image.test.tsx`, « aucune police n'est cherchée sur Internet, quelles que soient les initiales acceptées » : **désactivé** (`it.skip`), échoue aujourd'hui (« clay « ƔT » : fetch appelé 1 fois ») ; à réactiver avec la correction du bloquant 1.

### Contre-épreuves
- `preview-image.tsx` : colonne de début toujours pleine (`hasFilledSlot={true}`) → les 3 tests `ar` de pixels échouent ; annulé.
- `preview-image-store.ts` : borne `maxEntries + 1` → « oublie les plus anciennes au-delà de la limite » échoue ; annulé, `git diff` vide.

### Non vérifié
- CA5 : WhatsApp sur le téléphone du porteur, WhatsApp Web, Instagram (recette en ligne nécessaire). Non vérifié sur appareil.
- Arabe relu par un locuteur natif.
- Comportement sur Render même (lecture des polices) : déduit de la commande de démarrage de `render.yaml`, identique à celle des e2e.

### Contre-vérification (16/12/2026, après les corrections du développeur, `4fb3504`)
**Verdict : vert.** Le bloquant 1 est corrigé ; les mineurs 1 et 2 aussi ; l'important 1 est noté dans « Réalisation » et reste à trancher par le PO à la recette.

- Diff `efa0a0a..4fb3504` relu : `font-coverage.ts` lit la table `cmap` (sous-tables Unicode, formats 4 et 12, glyphe 0 exclu ; police illisible → aucune lettre) ; `renderProfessionalPreviewPng` exige chaque lettre des initiales et de l'adresse dans les deux fichiers de la police du thème, sinon `PreviewFontMissingError` → image générique ; plus de repli sur la police par défaut pour un professionnel ; l'image générique ne garde Fraunces que si elle a toutes les lettres (sinon police par défaut, ASCII). Commentaires et `LISEZMOI.md` désormais justes. Cache d'un jour sur `/api/apercu/rendo`, testé en e2e. Rien à redire.
- Sonde `fetch` espionné (fichier temporaire, supprimé), trois thèmes : « Ɣita Ɛli », « Ẓahra Tazi », « ڭمال ݣريم », « Ɣ », « ݣ », « ẓ ɣ » → image générique, ou image du thème quand la police a vraiment la lettre (Ẓ dans Nuit et safran et Encre ; ڭ et ݣ dans Encre) ; « Nadia Tazi », « Élodie Çelik », « نادية التازي », « محمد » → image du thème (fond du thème vérifié) ; image générique avec `rendo.ma` et une adresse punycode. **Aucun appel réseau** ; seul appel : une adresse `data:` du moteur lui-même (chargement de son code au premier dessin, rien ne sort).
- Contre-épreuve : contrôle `fontsCoverText` neutralisé → la sonde et le test « aucune police n'est cherchée sur Internet » échouent ; annulé, `git diff` vide.
- Suite : `pnpm install --frozen-lockfile` puis `pnpm check` vert (racine 55, i18n 74, domain 401, integrations 8, db 148, web 337 ; 0 échec). E2E (décision 43, `E2E_PORT=3310`) `apercu-du-lien.spec.ts presentation.spec.ts` : 160 réussis, 44 sautés, 0 échec.

Correction faite par la QA (commit séparé) :
- Mineur : le test réactivé « aucune police n'est cherchée sur Internet » **échouait lancé seul** (`-t`) : au premier dessin du fichier, le moteur charge son code par un `fetch` d'adresse `data:`, compté comme un appel. Il ne passait dans la suite que parce que d'autres tests dessinaient avant lui. Le test ne compte plus que les adresses autres que `data:` ; passe seul trois fois, et échoue toujours si le contrôle `cmap` est retiré.

Non vérifié (inchangé) : CA5 dans WhatsApp, WhatsApp Web et Instagram (recette en ligne nécessaire), **non vérifié sur appareil** ; arabe relu par un locuteur natif ; lecture des polices sur Render même.

## Recette PO (JJ/MM/AAAA)

## PR
