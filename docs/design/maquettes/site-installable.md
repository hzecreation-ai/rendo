# Maquette — Site installable : page « hors ligne », icône, écran de démarrage, barre du haut (ticket 023, et 025)

*Version 2 du 2026-12-19, rédigée par le designer. Statut : **validée par le porteur le 2026-12-19 (décision 52)**, avec un changement demandé par lui : **le nom « Rendo » sous le logo sur l'écran de démarrage** (partie 2.3, appliqué dans cette version). Textes exacts : **fixés par le product-owner dans le ticket 023** (« Textes exacts ») et le ticket 025 (nom de l'appli) ; ils remplacent les textes proposés de la version 1. L'arabe est à faire relire par un locuteur natif.*
*Planche : `site-installable.html`. Sources : tickets 023 (CA1 à CA5), 025 (CA1, conditions « identité du produit »), 006 (conclusions de l'essai : notifications et caméra marchent dans l'appli) ; `architecture.md` parties 5.3 (rien hors ligne), 7 (pages à l'identité du produit, dont « hors ligne ») ; `themes.md` partie 5 ; `logo.md` (décision 29 : icône sur fond crème, nom « Rendo » hors des pages ; logo complet, nom dessiné en tracés) ; `page-introuvable.md` (page bilingue validée, décision 36) ; `elements-de-base.md` (`common.offline`) ; avis du PO et de l'architecte du 2026-12-19 (`docs/revues/2026-12-19-maquettes-etape-8-po.md`, `…-architecte.md`) ; ADR 009 (proposée).*

---

## 1. Problème
- **Hors ligne.** Le professionnel ouvre son appli dans un couloir sans réseau, ou le client touche un lien dans un taxi entre deux antennes. Aujourd'hui, il tomberait sur l'écran d'erreur du navigateur (en anglais parfois, avec un dinosaure), ou sur un écran blanc dans l'appli Android. Il doit comprendre en un coup d'œil : « c'est le réseau, pas Rendo, et ça reviendra ».
- **Installation.** Le professionnel qui installe l'appli (Play Store, ou site ajouté à l'écran d'accueil sur iPhone) doit retrouver Rendo du premier coup parmi ses applis, et sentir qu'il ouvre « son » outil.

## 2. Proposition

### 2.1 La page « hors ligne » : identité du produit, en deux langues
- **Identité du produit** (crème, prune), **jamais le thème du professionnel**, pour trois raisons :
  1. La page est **écrite dans le code du service worker** (petit programme du site qui tourne en arrière-plan) au moment de la fabrication du site, et servie à la place de **n'importe quelle** page qui ne répond pas : agenda du professionnel, page de réservation d'un client, page de présentation. Le service worker ne sait pas à qui est la page demandée. Il ne garde **aucune copie de page** dans le téléphone (choix de l'architecte, ADR 009).
  2. Pour l'habiller du thème, il faudrait garder dans le téléphone le thème (et donc l'identité) du dernier professionnel vu : c'est une donnée métier gardée hors ligne, exclue par l'architecture (partie 5.3). Sur un téléphone partagé, un client pourrait voir les couleurs d'un autre professionnel.
  3. L'architecture classe déjà « hors ligne » parmi les pages communes à l'identité du produit (partie 7), comme « introuvable ».
- **Français puis arabe sur la même page**, comme la page « introuvable » (décision 36) : le service worker ne peut pas lire la langue choisie (elle est dans un cookie que son code ne voit pas). Sur téléphone, l'un sous l'autre ; sur ordinateur, côte à côte. Validé par le porteur (décision 52).
- **Contenu** : en-tête avec le logo (pas un lien : l'accueil ne s'ouvrirait pas non plus) ; un dessin, le trait du logo **interrompu en pointillé** autour d'un point vide (« le lien est coupé »), décoratif ; un titre, une phrase qui dit quoi vérifier, une phrase qui rassure (« elle s'ouvrira toute seule ») ; un bouton **« Réessayer »** par langue.
- **Retour automatique** : dès que le téléphone retrouve le réseau, la page demandée se recharge seule. « Réessayer » vérifie d'abord le réseau : s'il manque encore, le bouton ne recharge pas, il affiche un encadré gris « Toujours pas de connexion. Réessayez dans un instant. ».
- **Rien d'autre hors ligne** : pas d'agenda gardé, pas de liste de clients. Aucune donnée métier dans le téléphone (CA2, partie 5.3).
- **Aucune police téléchargée** : titres en police à empattements du système (Georgia, Times), texte en police du système ; logo et dessin dessinés dans la page. Elle s'affiche donc entière sans réseau.
- **Ne pas confondre** avec l'encadré `common.offline` (« Vous semblez hors ligne… ») des écrans déjà ouverts : lui reste affiché quand un bouton échoue sur un écran chargé. La page « hors ligne » ne sert que quand **une page entière** ne peut pas s'ouvrir.
- Une adresse visible, `/hors-ligne` (`noindex`), montre la même page, pour les captures et les tests.
- **Second cas, ajouté le 25/12/2026 (BUG-052)** : si le téléphone se dit connecté mais que Rendo ne répond pas, la même page montre d'autres textes (« Rendo ne répond pas pour le moment »), sans la phrase « elle s'ouvrira toute seule » ; l'encadré gris a l'icône d'information au lieu du Wi-Fi barré. Disposition et dessin inchangés. Textes exacts et comportement : `docs/tickets/BUG-052-serveur-injoignable-annonce-pas-d-internet.md`. Captures à valider par le porteur.

### 2.2 Ce que l'installation montre
- **Nom sous l'icône : « Rendo »**, en français comme en arabe (décision 29 : hors des pages, le nom reste « Rendo » ; fixé par le PO, ticket 025). Cinq lettres : jamais coupé.
- **Icône** : fond crème, trait prune (décision 29), dessin dans le cercle central de 66 % pour survivre aux découpes des téléphones (rond, carré arrondi, goutte) ; version **monochrome** (symbole seul) pour les téléphones qui mettent toutes les icônes à leurs couleurs ; version iPhone 180 × 180 à fond plein.
- **Barre du haut du téléphone** : crème au démarrage et sur les pages du produit ; dans l'espace du professionnel, la couleur de fond de son thème (règle déjà en place depuis le ticket 032-b). Toutes ces couleurs sont claires : l'heure et la batterie restent en foncé. Si l'appli Android garde le crème partout (à observer au ticket 025), c'est acceptable.
- **Affichage `standalone`** (confirmé par l'architecte) : plus de barre d'adresse, mais la barre du téléphone reste (heure, batterie). Pas de vrai plein écran (`fullscreen`), qui cache l'heure.
- **Adresse de départ** : l'agenda (`/pro`), CA1.
- **Où l'installation est possible** : le manifeste n'est relié qu'aux pages du professionnel, à P1 et à la page de présentation (`/`, `/ar`), jamais aux pages des clients ni aux pages communes (confirmé par l'architecte).
- **Ordinateur** : Chrome et Edge permettent d'installer le site dans une fenêtre à part ; rien à dessiner de plus. Aucune invitation à installer n'est affichée par Rendo (hors du périmètre du ticket).

### 2.3 L'écran de démarrage : le symbole, et le nom « Rendo » dessous (demande du porteur, décision 52)
**Ce que le porteur a demandé** : « je veux que le nom Rendo apparaisse aussi sous le logo ».

**Ce que l'on montre** : sur fond crème `#F6F1E9`, le **logo complet en hauteur** : le symbole « jour entouré » en prune `#5B2A63`, et **dessous, le nom « Rendo »** en encre prune `#2A1830`, dessiné comme dans le logo complet (`logo.md`) : Fraunces 600, **lettres en tracés** (pas un texte en police), pour un rendu identique sur tous les téléphones. Toujours « Rendo » en lettres latines, en français comme en arabe : c'est le nom de l'appli hors des pages (décision 29), et l'écran de démarrage ne connaît pas la langue choisie.

**Ce qu'Android permet vraiment** (vérifié le 2026-12-19, sources en fin de fiche) :

| Écran | Qui le dessine | Peut-on mettre le nom sous le symbole ? |
|---|---|---|
| **Écran de démarrage de l'appli du Play Store** (Trusted Web Activity) | L'appli elle-même (bibliothèque Android de Google pour ces applis) : **une image au choix**, centrée sur une couleur de fond, affichée jusqu'à ce que la première page soit prête | **Oui, entièrement.** L'image peut contenir le symbole et le nom. C'est l'écran que le professionnel voit le plus longtemps. |
| **Écran du système d'Android 12 et plus** (avant celui de l'appli, selon la version et le téléphone) | Android : **seulement l'icône de l'appli** au centre, sur une couleur de fond | **Non.** Android n'accepte que l'icône ; une « image de marque » est possible mais **tout en bas de l'écran**, pas sous le symbole, et Google la déconseille. Écartée. |
| **Site installé depuis Chrome** (sans le Play Store) | Chrome, à partir du manifeste | **Oui, mais pas à notre dessin** : Chrome met l'icône et le nom « Rendo » dessous, dans la police du téléphone. On ne peut pas le changer. |
| **iPhone** (site ajouté à l'écran d'accueil) | Rien par défaut : un fond uni | Seulement avec une image par taille d'écran d'iPhone (une quinzaine) : pas dans la première version (question au porteur, partie 10). |

**La solution la plus fidèle** (recommandée) :
1. L'image de démarrage de l'appli est le **logo complet en hauteur**, symbole et nom en tracés.
2. Le symbole est **exactement au centre de l'écran**, à la même place et à peu près à la même taille que l'icône qu'Android montre parfois juste avant. Le nom est **sous le centre**. Ainsi, si Android affiche d'abord son propre écran (icône seule), le passage à l'écran de Rendo ne fait **pas bouger le symbole** : on voit seulement le nom apparaître dessous. Même fond crème sur les deux écrans.
3. **À dire clairement au porteur** : sur certains téléphones récents, pendant une fraction de seconde au tout début, on verra **le symbole seul** (l'écran d'Android), puis le nom apparaîtra dessous. On ne peut pas l'éviter : c'est Android qui dessine ce premier écran. Sur le site installé depuis Chrome, le nom sera dans la police du téléphone.

**Mesures de l'image** (pour le devops et le développeur, ticket 025) :
- Image carrée de **320 × 320 dp** (la taille de base demandée pour ces applis), fond **transparent** ; la couleur crème vient du réglage de fond de l'écran (`backgroundColor` de Bubblewrap). Fichiers PNG pour chaque densité (320 px à 1 280 px), tirés d'un seul fichier SVG.
- **Symbole** : 112 × 112 dp, centré dans le carré (donc au centre de l'écran). Taille à ajuster sur le téléphone du porteur pour qu'il ne « saute » pas après l'écran d'Android.
- **Nom « Rendo »** : centré en largeur ; hauteur des capitales **30 dp** (environ 44 dp de corps) ; le haut des lettres à **24 dp sous le symbole**. Largeur ≈ 130 dp : il tient largement dans le carré, en mode portrait comme paysage.
- Couleurs : symbole prune `#5B2A63` (9,5:1 sur crème), nom encre prune `#2A1830` (14,7:1 sur crème).
- **Point technique pour le ticket 025** : Bubblewrap fabrique d'office l'image de démarrage à partir de l'**icône** (un seul réglage pour les deux). Pour avoir le nom sous le symbole, il faut **remplacer l'image de démarrage générée** par la nôtre, à chaque fabrication de l'appli (étape écrite dans le script de fabrication, pas faite à la main, sinon une nouvelle génération l'effacerait). L'icône de l'écran d'accueil, elle, reste **sans le nom** (le téléphone l'écrit déjà dessous).
- Le fond de l'écran d'Android 12 et plus doit être le même crème (`#F6F1E9`), sinon on verrait un changement de couleur entre les deux écrans.

**Ce qui est écarté** : le nom écrit en police (il pourrait s'afficher dans une autre police selon le téléphone) ; l'« image de marque » d'Android en bas de l'écran (pas sous le logo, déconseillée par Google, demande de modifier le thème généré) ; un écran de démarrage dessiné par le site lui-même après l'ouverture (il ajouterait une attente).

## 3. Justification
- **Page écrite dans le service worker, deux langues, sans police** : c'est ce qui marche **vraiment** sans réseau, sur tous les téléphones, sans rien garder de personnel.
- **« Réessayer » qui vérifie avant de recharger** : sur un réseau qui va et vient, recharger pour retomber sur la même page donne l'impression que le bouton ne fait rien.
- **Encadré gris, pas framboise** : ne pas avoir de réseau n'est pas une faute de la personne (même règle que `common.offline`).
- **Dessin issu du logo** : léger (quelques lignes), propre au produit, et cohérent avec le « jour vide » de la page « introuvable ».
- **Icône et démarrage aux couleurs de Rendo** : une seule appli pour tous les professionnels (ADR 007) ; le thème du professionnel commence dès son agenda.
- **Nom sous le symbole au démarrage** : demande du porteur ; le nom fait reconnaître l'appli dès l'ouverture, avant que le symbole soit connu. Le symbole au centre exact évite qu'il saute d'un écran à l'autre.

## 4. Action principale (une seule)
**Réessayer.** Comme sur la page « introuvable », le même geste est proposé une fois par langue (même action, même allure). Écran de démarrage : aucune action.

## 5. États

| État | Ce qu'on voit | Planche |
|---|---|---|
| Hors ligne, page demandée impossible à ouvrir | Logo, dessin, français puis arabe, « Réessayer » | 1a, 1d |
| Essai en cours | Bouton « Nouvel essai… » (désactivé), une à deux secondes | 1b |
| Essai raté | Encadré gris `offline.stillOffline`, dans la langue du bouton touché ; le bouton revient | 1b |
| Réseau revenu | La page demandée se recharge seule, sans geste | — |
| Réseau très lent (la page finit par venir) | Rien de plus : la page hors ligne n'apparaît que si la page demandée **échoue** (pas après un délai court) | — |
| Erreur du serveur (404, 500) | Pas la page hors ligne : l'erreur passe telle quelle (page « introuvable » ou erreur) | — |
| Police à 200 %, 320 px | Dessin masqué sous 20 em de large, tout passe à la ligne, page qui défile | 1c |
| Ordinateur | Les deux langues côte à côte ; sous 56 em, l'une sous l'autre | 1d |
| Première visite sans réseau (site jamais ouvert) | Écran du navigateur : le service worker n'est pas encore installé. Normal. | — |
| Vide, valeurs très longues | Sans objet : aucune donnée affichée | — |
| Démarrage de l'appli Android | Crème, symbole prune au centre, « Rendo » dessous | 2b |
| Démarrage, Android 12 et plus (si le téléphone montre d'abord son écran) | Un instant : symbole seul au centre ; puis le nom apparaît dessous, le symbole ne bouge pas | 2b |
| Démarrage, site installé depuis Chrome | Icône et « Rendo » dessous, police du téléphone (dessiné par Chrome) | 2b |
| Démarrage, téléphone en paysage | Même image, centrée | — |
| Icône sur l'écran d'accueil (Android, iPhone), icône à la couleur du téléphone | « Rendo » | 2a, 2c |
| Barre du haut | Crème, puis fond du thème du professionnel | 2d |

## 6. Clavier et lecteur d'écran
- Ordre : bouton français → bouton arabe (le logo n'est pas un lien, le dessin est caché).
- Titres : le titre français est le `h1`, le titre arabe un `h2` du même aspect ; chaque bloc est une `section` reliée à son titre ; le bloc arabe porte `lang="ar" dir="rtl"`.
- L'encadré « Toujours pas de connexion » est dans une zone `role="status"` : il est lu sans déplacer le focus, qui reste sur le bouton.
- `<title>` : « Hors ligne · غير متصل — Rendo ».
- TalkBack dans l'appli Android : même page, même ordre. L'écran de démarrage n'est pas lu (image du système, il dure un instant) ; TalkBack annonce l'appli « Rendo » à l'ouverture.

## 7. Identité, mode sombre, police, petit écran
- **Identité du produit** dans tous les cas (même dans l'espace d'un professionnel connecté).
- **Contrastes** (valeurs de `identite-du-produit.md`, formule WCAG 2) : texte `#2A1830` sur crème 14,7:1 ; texte secondaire `#5E4F63` sur crème 6,7:1 ; bouton prune, texte blanc 10,7:1 ; focus prune sur crème 9,5:1 ; encadré gris : texte `#2A1830` sur `#ECECEF` 14,0:1, trait `#4F4F5A` 6,9:1 ; bouton « Nouvel essai… » désactivé : `#6E6072` sur `#ECE6EE` 4,8:1. Symbole prune sur l'icône crème 9,5:1. Écran de démarrage : symbole 9,5:1, nom 14,7:1. Le pointillé du dessin est décoratif.
- **Barre du haut** : crème `#F6F1E9`, sable `#FBF6F1`, brume `#F7F7FB`, blanc : toutes claires, icônes du téléphone foncées (contraste de plus de 15:1 avec le noir du système).
- **Mode sombre** : `color-scheme: light` ; l'écran de démarrage reste crème même si le téléphone est en mode sombre (une seule identité, décision 22) : à vérifier sur l'appareil, comme l'assombrissement forcé des pages.
- **Police à 200 % et 320 px** : aucun défilement horizontal, boutons d'au moins 48 px de haut, dessin masqué sous 20 em. L'écran de démarrage est une image : il ne grandit pas avec la police (normal pour cet écran).

## 8. Critères d'acceptation (pour le développeur)
1. Téléphone en mode avion, site déjà ouvert une fois : ouvrir `/pro`, `/{slug}` ou `/` affiche la page hors ligne (`data-theme="brand"`), jamais la page d'erreur du navigateur ; dans l'appli Android aussi. Une erreur du serveur (404, 500) n'affiche pas la page hors ligne.
2. La page hors ligne ne charge **aucune** ressource externe ni police : elle s'affiche entière avec le réseau coupé (vérifié dans les outils du navigateur, onglet réseau vide).
3. **Aucun cache** : `caches.keys()` est vide dans le navigateur et le code de `/sw.js` n'appelle pas `caches` (test automatique) ; la page hors ligne est écrite dans `/sw.js` à la fabrication, et la même fonction sert `/hors-ligne` (`noindex`).
4. Contenu : français (`lang="fr"`, `h1`) puis arabe (`lang="ar" dir="rtl"`, `h2`) ; un bouton par langue ; logo non cliquable ; dessin `aria-hidden`.
5. « Réessayer » : si le réseau est revenu, la page demandée s'ouvre (même adresse) ; sinon, aucun rechargement, `offline.stillOffline` dans `role="status"`, focus sur le bouton.
6. Retour du réseau (événement `online`) : la page demandée se recharge seule, une fois.
7. Une nouvelle version du service worker s'installe sans bloquer ni recharger de force la page en cours (CA2).
8. Manifeste : `id` et `start_url` `/pro`, `scope` `/`, `name` et `short_name` « Rendo », `lang` `fr`, `dir` `ltr`, `display` `standalone`, `theme_color` et `background_color` `#F6F1E9`, icônes 192 et 512 (`any`), 512 `maskable` dans un fichier à part, 512 `monochrome` ; pas de `prefer_related_applications` ; icône Apple 180 × 180 sans transparence. Relié seulement à `/`, `/ar`, P1 et `/pro/…` (test : aucun `rel="manifest"` sur C1, C4, `/confidentialite`). **Preuve d'installation** : test unitaire du manifeste, onglet « Application » de Chrome sans erreur, installation réelle sur le téléphone du porteur (Lighthouse ne vérifie plus l'installation).
9. **Écran de démarrage de l'appli Android** : fond `#F6F1E9` ; image `splash` = logo complet en hauteur (symbole au centre, « Rendo » dessous, en tracés, mesures de la partie 2.3), en PNG pour chaque densité ; l'image générée par Bubblewrap à partir de l'icône est remplacée **par le script de fabrication** (une nouvelle génération ne la perd pas) ; l'icône de l'écran d'accueil reste sans le nom.
10. Sur le téléphone du porteur : nom « Rendo » sous l'icône ; à l'ouverture, écran crème avec le symbole prune et « Rendo » dessous ; si Android montre d'abord son propre écran, le symbole ne change ni de place ni de fond au passage ; barre du haut crème puis couleur du thème dans l'espace.
11. À 320 px et police à 200 %, `fr` et `ar` : aucun texte coupé, aucun défilement horizontal ; axe sans violation critique ou sérieuse sur la page hors ligne.

## 9. Textes
Les textes exacts sont **ceux du ticket 023** (« Textes exacts », fixés par le PO le 2026-12-19) et du ticket 025 (nom de l'appli « Rendo ») ; ils remplacent la partie 9 de la version 1 de cette fiche. Changement visible sur la planche : `offline.auto` devient « Elle s'ouvrira toute seule quand la connexion reviendra. » (« ستُفتح تلقائيًا عند عودة الاتصال. ») ; `offline.body` en arabe : « … تحقّقوا من الـ Wi-Fi أو من بيانات الهاتف. ». Manifeste unique, en français (le nom est le même partout).

L'écran de démarrage ne porte **aucun texte traduit** : le nom « Rendo » y est dessiné (image), identique dans les deux langues.

## 10. Points pour l'équipe
- **Porteur** :
  - Écran de démarrage : le nom est sous le symbole dans l'appli du Play Store. **À savoir** : sur certains téléphones récents, Android montre une fraction de seconde le symbole seul avant notre écran ; c'est Android qui le dessine, on ne peut pas y ajouter le nom. *Rien à décider ; tu le verras sur ton téléphone au ticket 025.*
  - **iPhone** : pas d'écran de démarrage dessiné dans la première version (il faudrait une image par taille d'iPhone) ; l'iPhone affiche un instant un fond uni. *Par défaut : on n'en fait pas* ; à rouvrir si beaucoup de professionnels sont sur iPhone (comme l'App Store).
- **Devops (025)** : remplacer l'image de démarrage générée par Bubblewrap dans le script de fabrication ; `backgroundColor`, `themeColor`, `navigationColor` `#F6F1E9` ; même crème pour le fond de l'écran d'Android 12 et plus ; vérifier sur le téléphone que la barre suit la couleur de chaque page dans l'appli (sinon crème : acceptable).
- **Designer** : livrer le SVG du logo complet en hauteur (nom en tracés) et les PNG de l'écran de démarrage, avec les icônes, avant le ticket 025 ; puis l'icône 512 × 512 et l'image de présentation 1024 × 500 pour la fiche du Play Store (ticket 026 ; même crème, même symbole, sans texte inventé).

## 11. Ce qui n'a pas pu être vérifié
- Rendu sur un vrai téléphone, dans l'appli Android, police système au maximum, mode sombre forcé.
- **Écran du système d'Android 12 et plus devant celui de l'appli** : sa présence et sa durée dépendent de la version d'Android, du téléphone et de la bibliothèque de l'appli ; la documentation ne le dit pas pour ces applis. À observer sur le téléphone du porteur au ticket 025 (taille du symbole à ajuster pour qu'il ne saute pas).
- Façon dont l'appli met à l'échelle l'image de démarrage sur un très grand ou très petit écran (la documentation ne précise pas) : à vérifier au ticket 025.
- Rendu de l'icône découpée par chaque marque de téléphone, et de l'icône monochrome (couleurs choisies par le téléphone).
- Couleur de la barre du haut dans l'appli quand on change de page (comportement de Chrome dans l'appli, à essayer au ticket 025).
- Le nom « Rendo » de la planche est écrit en Georgia (police du poste) : le vrai fichier sera en Fraunces 600, en tracés.
- Textes arabes non relus par un locuteur natif.

Sources consultées le 2026-12-19 : [Android, écrans de démarrage (Android 12 et plus : icône seule, image de marque en bas déconseillée)](https://developer.android.com/develop/ui/views/launch/splash-screen) ; [Chrome, guide d'intégration des Trusted Web Activities (image de démarrage au choix, 320 × 320 dp de base)](https://developer.chrome.com/docs/android/trusted-web-activity/integration-guide) ; [Bubblewrap, `twa-manifest.json` (`iconUrl` sert à l'icône et à l'écran de démarrage)](https://github.com/GoogleChromeLabs/bubblewrap/blob/main/packages/cli/README.md).

## Historique
- 2026-12-19 — création (designer). Statut : à valider par le porteur.
- 2026-12-19 — **validée par le porteur (décision 52)**, avec le nom « Rendo » sous le logo sur l'écran de démarrage. Version 2 (designer) : partie 2.3 (écran de démarrage avec le nom, ce qu'Android permet, mesures de l'image) ; corrections de l'architecte (page hors ligne écrite dans le service worker, aucun cache, manifeste complet et relié seulement aux pages du professionnel, preuve d'installation sans Lighthouse) ; textes renvoyés au ticket 023 (PO).
