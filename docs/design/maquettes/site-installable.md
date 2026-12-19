# Maquette — Site installable : page « hors ligne », icône, écran de démarrage, barre du haut (ticket 023, et 025)

*Version 1 du 2026-12-19, rédigée par le designer. Statut : **à valider par le porteur**. Textes : **proposés par le designer, à fixer par le product-owner** (ticket 023, « Textes exacts ») ; l'arabe est à faire relire par un locuteur natif.*
*Planche : `site-installable.html`. Sources : tickets 023 (CA1 à CA5), 025 (CA1, conditions « identité du produit »), 006 (conclusions de l'essai : notifications et caméra marchent dans l'appli) ; `architecture.md` parties 5.3 (rien hors ligne), 7 (pages à l'identité du produit, dont « hors ligne ») ; `themes.md` partie 5 ; `logo.md` (décision 29 : icône sur fond crème, nom « Rendo » hors des pages) ; `page-introuvable.md` (page bilingue validée, décision 36) ; `elements-de-base.md` (`common.offline`).*

---

## 1. Problème
- **Hors ligne.** Le professionnel ouvre son appli dans un couloir sans réseau, ou le client touche un lien dans un taxi entre deux antennes. Aujourd'hui, il tomberait sur l'écran d'erreur du navigateur (en anglais parfois, avec un dinosaure), ou sur un écran blanc dans l'appli Android. Il doit comprendre en un coup d'œil : « c'est le réseau, pas Rendo, et ça reviendra ».
- **Installation.** Le professionnel qui installe l'appli (Play Store, ou site ajouté à l'écran d'accueil sur iPhone) doit retrouver Rendo du premier coup parmi ses applis, et sentir qu'il ouvre « son » outil.

## 2. Proposition

### 2.1 La page « hors ligne » : identité du produit, en deux langues
- **Identité du produit** (crème, prune), **jamais le thème du professionnel**. C'est mon choix, pour trois raisons :
  1. La page est **un seul fichier gardé dans le téléphone** par le service worker (petit programme du site qui tourne en arrière-plan), servi à la place de **n'importe quelle** page qui ne répond pas : agenda du professionnel, page de réservation d'un client, page de présentation. Le service worker ne sait pas à qui est la page demandée.
  2. Pour l'habiller du thème, il faudrait garder dans le téléphone le thème (et donc l'identité) du dernier professionnel vu : c'est une donnée métier gardée hors ligne, exclue par l'architecture (partie 5.3). Sur un téléphone partagé, un client pourrait voir les couleurs d'un autre professionnel.
  3. L'architecture classe déjà « hors ligne » parmi les pages communes à l'identité du produit (partie 7), comme « introuvable ».
- **Français puis arabe sur la même page**, comme la page « introuvable » (décision 36) : le service worker ne peut pas lire la langue choisie (elle est dans un cookie que son code ne voit pas). Sur téléphone, l'un sous l'autre ; sur ordinateur, côte à côte.
- **Contenu** : en-tête avec le logo (pas un lien : l'accueil ne s'ouvrirait pas non plus) ; un dessin, le trait du logo **interrompu en pointillé** autour d'un point vide (« le lien est coupé »), décoratif ; un titre, une phrase qui dit quoi vérifier, une phrase qui rassure (« elle s'ouvrira toute seule ») ; un bouton **« Réessayer »** par langue.
- **Retour automatique** : dès que le téléphone retrouve le réseau, la page demandée se recharge seule. « Réessayer » vérifie d'abord le réseau : s'il manque encore, le bouton ne recharge pas, il affiche un encadré gris « Toujours pas de connexion. Réessayez dans un instant. ».
- **Rien d'autre hors ligne** : pas d'agenda gardé, pas de liste de clients. Aucune donnée métier dans le téléphone (CA2, partie 5.3).
- **Aucune police téléchargée** : titres en police à empattements du système (Georgia, Times), texte en police du système ; logo et dessin dessinés dans la page. Elle s'affiche donc entière sans réseau.
- **Ne pas confondre** avec l'encadré `common.offline` (« Vous semblez hors ligne… ») des écrans déjà ouverts : lui reste affiché quand un bouton échoue sur un écran chargé. La page « hors ligne » ne sert que quand **une page entière** ne peut pas s'ouvrir.

### 2.2 Ce que l'installation montre
- **Nom sous l'icône : « Rendo »**, en français comme en arabe (décision 29 : hors des pages, le nom reste « Rendo »). Cinq lettres : jamais coupé.
- **Icône** : fond crème, trait prune (décision 29), dessin dans le cercle central de 66 % pour survivre aux découpes des téléphones (rond, carré arrondi, goutte) ; version **monochrome** (symbole seul) pour les téléphones qui mettent toutes les icônes à leurs couleurs ; version iPhone 180 × 180 à fond plein.
- **Écran de démarrage de l'appli Android** : fond crème `#F6F1E9`, symbole prune au centre, sans texte. Puis l'agenda (ou P1 si la session a expiré).
- **Barre du haut du téléphone** : crème au démarrage et sur les pages du produit ; dans l'espace du professionnel, la couleur de fond de son thème (règle déjà en place depuis le ticket 032-b). Toutes ces couleurs sont claires : l'heure et la batterie restent en foncé.
- **Affichage `standalone`** : plus de barre d'adresse, mais la barre du téléphone reste (heure, batterie). Je déconseille le vrai plein écran (`fullscreen`), qui cache l'heure : gênant pour quelqu'un qui gère des rendez-vous. C'est le sens que je donne à « plein écran » dans le ticket ; à confirmer par l'architecte.
- **Adresse de départ** : l'agenda (`/pro`), CA1.
- **Ordinateur** : Chrome et Edge permettent d'installer le site dans une fenêtre à part ; rien à dessiner de plus. Aucune invitation à installer n'est affichée par Rendo (hors du périmètre du ticket).

## 3. Justification
- **Un seul fichier, deux langues, sans police** : c'est ce qui marche **vraiment** sans réseau, sur tous les téléphones, sans rien garder de personnel.
- **« Réessayer » qui vérifie avant de recharger** : sur un réseau qui va et vient, recharger pour retomber sur la même page donne l'impression que le bouton ne fait rien.
- **Encadré gris, pas framboise** : ne pas avoir de réseau n'est pas une faute de la personne (même règle que `common.offline`).
- **Dessin issu du logo** : léger (quelques lignes), propre au produit, et cohérent avec le « jour vide » de la page « introuvable ».
- **Icône et démarrage aux couleurs de Rendo** : une seule appli pour tous les professionnels (ADR 007) ; le thème du professionnel commence dès son agenda.

## 4. Action principale (une seule)
**Réessayer.** Comme sur la page « introuvable », le même geste est proposé une fois par langue (même action, même allure).

## 5. États

| État | Ce qu'on voit | Planche |
|---|---|---|
| Hors ligne, page demandée impossible à ouvrir | Logo, dessin, français puis arabe, « Réessayer » | 1a, 1d |
| Essai en cours | Bouton « Nouvel essai… » (désactivé), une à deux secondes | 1b |
| Essai raté | Encadré gris `offline.stillOffline`, dans la langue du bouton touché ; le bouton revient | 1b |
| Réseau revenu | La page demandée se recharge seule, sans geste | — |
| Réseau très lent (la page finit par venir) | Rien de plus : la page hors ligne n'apparaît que si la page demandée **échoue** (pas après un délai court) | — |
| Police à 200 %, 320 px | Dessin masqué sous 20 em de large, tout passe à la ligne, page qui défile | 1c |
| Ordinateur | Les deux langues côte à côte ; sous 56 em, l'une sous l'autre | 1d |
| Première visite sans réseau (site jamais ouvert) | Écran du navigateur : la page n'est pas encore gardée. Normal. | — |
| Vide, valeurs très longues | Sans objet : aucune donnée affichée | — |
| Démarrage de l'appli Android | Crème, symbole prune | 2b |
| Icône sur l'écran d'accueil (Android, iPhone), icône à la couleur du téléphone | « Rendo » | 2a, 2c |
| Barre du haut | Crème, puis fond du thème du professionnel | 2d |

## 6. Clavier et lecteur d'écran
- Ordre : bouton français → bouton arabe (le logo n'est pas un lien, le dessin est caché).
- Titres : le titre français est le `h1`, le titre arabe un `h2` du même aspect ; chaque bloc est une `section` reliée à son titre ; le bloc arabe porte `lang="ar" dir="rtl"`.
- L'encadré « Toujours pas de connexion » est dans une zone `role="status"` : il est lu sans déplacer le focus, qui reste sur le bouton.
- `<title>` : « Hors ligne · غير متصل — Rendo ».
- TalkBack dans l'appli Android : même page, même ordre.

## 7. Identité, mode sombre, police, petit écran
- **Identité du produit** dans tous les cas (même dans l'espace d'un professionnel connecté).
- **Contrastes** (valeurs de `identite-du-produit.md`, formule WCAG 2) : texte `#2A1830` sur crème 14,7:1 ; texte secondaire `#5E4F63` sur crème 6,7:1 ; bouton prune, texte blanc 10,7:1 ; focus prune sur crème 9,5:1 ; encadré gris : texte `#2A1830` sur `#ECECEF` 14,0:1, trait `#4F4F5A` 6,9:1 ; bouton « Nouvel essai… » désactivé : `#6E6072` sur `#ECE6EE` 4,8:1. Symbole prune sur l'icône crème 9,5:1. Le pointillé du dessin est décoratif.
- **Barre du haut** : crème `#F6F1E9`, sable `#FBF6F1`, brume `#F7F7FB`, blanc : toutes claires, icônes du téléphone foncées (contraste de plus de 15:1 avec le noir du système).
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil quand le téléphone assombrit lui-même les pages.
- **Police à 200 % et 320 px** : aucun défilement horizontal, boutons d'au moins 48 px de haut, dessin masqué sous 20 em.

## 8. Critères d'acceptation (pour le développeur)
1. Téléphone en mode avion, site déjà ouvert une fois : ouvrir `/pro`, `/{slug}` ou `/` affiche la page hors ligne (`data-theme="brand"`), jamais la page d'erreur du navigateur ; dans l'appli Android aussi.
2. La page hors ligne ne charge **aucune** ressource externe ni police : elle s'affiche entière avec le réseau coupé (vérifié dans les outils du navigateur, onglet réseau vide).
3. Le cache du service worker ne contient que la page hors ligne (et ses éventuels petits fichiers) : aucune réponse de `/pro/…`, `/api/…`, `/{slug}` ni `/rdv/…` (CA2, test automatique sur la liste du cache).
4. Contenu : français (`lang="fr"`, `h1`) puis arabe (`lang="ar" dir="rtl"`, `h2`) ; un bouton par langue ; logo non cliquable ; dessin `aria-hidden`.
5. « Réessayer » : si le réseau est revenu, la page demandée s'ouvre (même adresse) ; sinon, aucun rechargement, `offline.stillOffline` dans `role="status"`, focus sur le bouton.
6. Retour du réseau (événement `online`) : la page demandée se recharge seule.
7. Une nouvelle version du service worker s'installe sans bloquer ni recharger de force la page en cours (CA2).
8. Manifeste : `name` et `short_name` « Rendo », `start_url` `/pro`, `display` `standalone`, `theme_color` et `background_color` `#F6F1E9`, icônes 192 et 512 (dont `maskable`) et monochrome ; icône Apple 180 × 180 sans transparence ; Lighthouse : critères d'installation remplis (CA4).
9. Sur le téléphone du porteur : nom « Rendo » sous l'icône, écran de démarrage crème avec le symbole prune, barre du haut crème puis couleur du thème dans l'espace.
10. À 320 px et police à 200 %, `fr` et `ar` : aucun texte coupé, aucun défilement horizontal ; axe sans violation critique ou sérieuse sur la page hors ligne.

## 9. Textes proposés (à fixer par le PO ; arabe à faire relire par un locuteur natif)

| Clé | Français | Arabe |
|---|---|---|
| `manifest.name` / `manifest.shortName` | Rendo | Rendo *(le même : décision 29)* |
| `manifest.description` | Vos rendez-vous clients en un seul endroit. | *(manifeste en français seulement ; voir 10)* |
| `offline.pageTitle` *(onglet)* | Hors ligne · غير متصل — Rendo | (la même) |
| `offline.title` | Pas de connexion internet | لا يوجد اتصال بالإنترنت |
| `offline.body` | Cette page a besoin d'internet pour s'afficher. Vérifiez votre Wi-Fi ou vos données mobiles. | تحتاج هذه الصفحة إلى الإنترنت لتظهر. تحققوا من شبكة Wi-Fi أو من بيانات الهاتف. |
| `offline.auto` | Elle s'ouvrira toute seule dès que la connexion revient. | ستُفتح تلقائيًا بمجرد عودة الاتصال. |
| `offline.retry` | Réessayer | إعادة المحاولة |
| `offline.retrying` | Nouvel essai… | محاولة جديدة… |
| `offline.stillOffline` | Toujours pas de connexion. Réessayez dans un instant. | لا يزال الاتصال مقطوعًا. أعيدوا المحاولة بعد قليل. |

Règles suivies : vouvoiement ; phrases de 15 mots au plus ; on dit quoi vérifier, sans accuser ; « Wi-Fi » isolé dans la phrase arabe. Les textes de cette page sont **écrits dans le fichier gardé hors ligne** au moment de la fabrication du site (ils ne peuvent pas venir du serveur à ce moment-là) : ils restent tirés des fichiers de traduction, à la fabrication.

## 10. Points pour l'équipe
- **Porteur — page hors ligne à l'identité du produit, en deux langues** (question 1 du `LISEZMOI.md`). *Par défaut : oui.*
- **Architecte** :
  - `display: standalone` plutôt que `fullscreen` (barre du téléphone gardée).
  - Où relier le manifeste : je propose **seulement** les pages du professionnel, P1 et la page de présentation, pas les pages des clients (C1 à C5). Sinon, Chrome peut proposer à un client d'« installer » la page de réservation, qui s'ouvrirait ensuite sur la connexion du professionnel (`start_url` `/pro`). La portée (`scope`) reste `/` pour que les liens internes (confidentialité, suppression du compte) restent dans l'appli.
  - Comment « Réessayer » teste le réseau (petite requête sans cache) et comment les textes fr et ar entrent dans le fichier hors ligne à la fabrication.
- **Devops (025)** : couleurs de l'écran de démarrage et de la barre du téléphone dans la configuration Bubblewrap (`#F6F1E9`) ; vérifier sur le téléphone que la barre suit bien la couleur de chaque page dans l'appli (sinon elle reste crème : acceptable).
- **PO** : manifeste en français seulement (le nom est identique ; la description n'est presque jamais affichée), ou un manifeste par langue ? *Par défaut : un seul, en français.*
- **Pour le ticket 026** (fiche du Play Store) : icône 512 × 512 et image de présentation 1024 × 500 à préparer par le designer **après** validation de cette maquette (même crème, même symbole, sans texte inventé).

## 11. Ce qui n'a pas pu être vérifié
- Rendu sur un vrai téléphone, dans l'appli Android, police système au maximum, mode sombre forcé.
- Rendu de l'icône découpée par chaque marque de téléphone, et de l'icône monochrome (couleurs choisies par le téléphone).
- Couleur de la barre du haut dans l'appli quand on change de page (comportement de Chrome dans l'appli, à essayer au ticket 025).
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-19 — création (designer). Statut : à valider par le porteur.
