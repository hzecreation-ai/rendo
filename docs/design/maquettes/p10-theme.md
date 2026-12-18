# Maquette — P10 Thème (ticket 032-z)

*Version 1 du 2026-12-18, rédigée par le designer. Statut : **à valider par le porteur**. Textes : repris de `themes.md` partie 6 (planche validée le 2026-12-14, décision 22), **à fixer par le product-owner** sous les clés du ticket ; l'arabe est à faire relire par un locuteur natif.*
*Planche : `p10-theme.html`. Sources : ticket 032-z (CA1 à CA7) ; `themes.md` parties 2, 3, 6, 7 (polices du menu « Thème ») ; planche d'intention `identite/menu-theme.html` ; ADR 007 ; maquette C1 (contenu des miniatures).*

---

## 1. Problème
Le professionnel veut une page « à son image » (décision 19) sans être designer : il doit **voir à quoi ressemblera la page de ses clients** avant de choisir, **changer sans risque** (rien ne bouge tant qu'il n'a pas décidé) et **voir aussitôt** son espace changer.

## 2. Proposition
Le menu validé le 2026-12-14 (`themes.md` partie 6), dessiné en détail :
- **Trois cartes** (un groupe de boutons radio) : miniature de la page du client **rendue dans le thème** (initiales, nom, jours, heures), nom du thème, une phrase, et l'étiquette **« Thème actuel »** sur le thème en cours. À l'arrivée, la carte du thème actuel est sélectionnée.
- **Ordinateur** : à droite, un **aperçu plus grand** de la page du client dans le thème sélectionné, avec « Vos menus et votre agenda prendront aussi ce thème. »
- **Une seule action principale : « Appliquer ce thème »**, visible seulement si la carte choisie n'est pas le thème actuel ; sinon, à sa place : « C'est votre thème actuel. » Sous le bouton : « Vos clients le verront à leur prochaine visite. »
- **Sélectionner ne change rien d'autre** que l'aperçu ; quitter sans appliquer ne demande rien.
- **Appliquer** : « Application du thème… », puis **tout l'espace change sans recharger** et le message « Thème « {nom} » appliqué. Vos clients le verront à leur prochaine visite. »
- **Échec** : le thème reste l'ancien, la carte choisie reste sélectionnée, message d'erreur ou hors ligne.
- **Téléphone** : écran secondaire ouvert depuis les Réglages (flèche retour, pas de menu du bas) ; les miniatures suffisent ; bouton en bas, pleine largeur.

## 3. Justification
- **Planche déjà validée** : ce qui change ici est le détail (états, téléphone, arabe, 200 %), pas l'idée.
- **« Appliquer ce thème » plutôt qu'« Enregistrer »** (mot du ticket 032-z) : le libellé dit ce qui va se passer (`principes.md` 1) et c'est le texte validé dans `themes.md`. Au PO de reporter ce libellé dans le ticket.
- **Bouton caché quand rien ne changerait** : pas d'action inutile, pas de faux « enregistré ».
- **Le choix ne dépend pas de la couleur** : bord épais, coche pleine, nom écrit (032-z CA5).
- **Miniatures = vraie page réduite**, chacune sous son propre thème (`ThemeScope`, 032-z CA1) : le professionnel voit ce que verront ses clients, pas un nuancier.
- **Pas de lien « Changer le thème » sur P4** (évoqué comme possible dans `themes.md`) : non demandé par le ticket ; une seule entrée, les Réglages.

## 4. Action principale (une seule)
**Appliquer ce thème** (seulement si la carte choisie n'est pas le thème actuel).

## 5. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Arrivée | Thème actuel sélectionné, « C'est votre thème actuel. » | 2a (Argile fr) |
| Autre thème sélectionné | Aperçu (ordinateur) dans ce thème ; espace inchangé ; bouton visible | 1a (Argile fr), 2b (Argile ar) |
| Application en cours | « Application du thème… », `aria-busy`, double appui sans effet | 2c |
| Appliqué | Tout l'espace dans le nouveau thème ; message vert avec focus ; « Thème actuel » déplacé | 1b (Nuit et safran fr), 2d (Encre fr) |
| Échec / hors ligne | Encadré ; espace et thème enregistré inchangés ; choix gardé | 3a |
| Polices des autres thèmes qui tardent | Miniatures et aperçu dans la police de secours (`themes.md` 7.6) | — |
| Police à 200 % | Miniature au-dessus du texte ; aperçu de l'ordinateur sous la liste ; barre du bas non fixée | 3b |
| Nom et métier très longs | Passent à la ligne dans l'aperçu | 3c |
| Valeur de thème illisible en base | Affiché comme Argile (`themes.md` 8) | — |

## 6. Clavier et lecteur d'écran
- Ordre : (ordinateur : menu →) retour → titre → phrase → groupe des thèmes → bouton (ou « C'est votre thème actuel. ») → aperçu.
- Groupe : `<fieldset>` avec `<legend>` « Thèmes disponibles » (cachée à l'écran) ; Tab entre dans le groupe sur la carte choisie, les flèches changent de carte, Tab va au bouton.
- Chaque carte est lue : « Argile, thème actuel, Chaleureux : terre cuite et formes rondes, bouton radio, coché, 1 sur 3 ». Miniatures `aria-hidden` ; aperçu de l'ordinateur `role="img"` avec « Aperçu de votre page avec le thème {nom} » (mis à jour sans `aria-live`).
- Message de réussite : `role="status"`, reçoit le focus ; erreur : `role="alert"`.
- Titre de l'onglet : « Thème · Rendo ».

## 7. Thèmes, mode sombre, police, petit écran
- L'écran lui-même est dans le thème actuel ; chaque miniature dans son thème. Le bord de la carte choisie (3 px, `--color-primary`) a au moins 5,9:1 sur fond dans les trois thèmes ; les cartes non choisies ont le bord de champ (3:1 au moins).
- Le safran n'est jamais un texte (`themes.md` 3) : dans la miniature de B, il n'apparaît que comme une petite barre décorative.
- **Polices** : l'écran charge seulement le poids 600 des deux autres familles, à l'ouverture (`themes.md` 7.6). *Dans cette maquette, aucune police n'est téléchargée.*
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil.
- **Police à 200 % et 320 px** : rien de coupé, aucun défilement horizontal, bouton atteignable.

## 8. Critères d'acceptation (pour le développeur)
Reprennent les 10 critères de `themes.md` partie 6, et en plus :
1. Entrée « Thème » de P9 (valeur : nom du thème actuel) → P10 ; flèche ou lien « Réglages » pour revenir.
2. À l'ouverture, la carte du thème actuel est cochée et porte `proTheme.current` ; pas de bouton, `proTheme.alreadyCurrent` à sa place.
3. Cocher une autre carte : seul l'aperçu (ordinateur) change ; le bouton `proTheme.apply` apparaît ; quitter l'écran n'enregistre rien.
4. « Appliquer » : `Professional.theme` mis à jour pour le professionnel connecté seulement (test « A ne change pas le thème de B ») ; valeur hors liste refusée ; pendant l'envoi `proTheme.applying` et `aria-busy` ; double appui = un seul envoi.
5. Réussite : `data-theme` de l'espace change sans rechargement ; `proTheme.saved` dans `role="status"` avec focus ; `/{slug}` affiche le nouveau thème à l'ouverture suivante (cache invalidé, 032-z CA3) ; la ligne « Thème » de P9 suit.
6. Échec réseau ou serveur : `proTheme.error` ou `common.offline` ; `data-theme` et thème enregistré inchangés ; la carte choisie reste cochée.
7. Aucun rendez-vous, lien ni texte n'est modifié (032-z CA4).
8. Au clavier seul : Tab, flèches, Tab, Entrée ; focus visible à chaque étape, dans les trois thèmes.
9. À 320 px et à 200 %, `fr` et `ar` : aucun défilement horizontal, aucun texte coupé, bouton atteignable.
10. axe sans violation critique ou sérieuse dans les trois thèmes, `fr` et `ar`, à l'arrivée et avec une autre carte cochée.

## 9. Textes (repris de `themes.md` ; clés renommées selon le ticket 032-z ; à fixer par le PO)
| Clé (ticket 032-z) | Ancienne clé (`themes.md`) | Français | Arabe |
|---|---|---|---|
| `proSettings.theme` | `pro.settings.theme.row` | Thème | المظهر |
| `proTheme.pageTitle` *(onglet)* | — | Thème · Rendo | المظهر · روندو |
| `proTheme.title` | `pro.theme.title` | Thème | المظهر |
| `proTheme.intro` | `pro.theme.intro` | Choisissez l'allure de votre espace et de la page de vos clients. | اختاروا مظهر فضائكم وصفحة زبائنكم. |
| `proTheme.legend` | `pro.theme.legend` | Thèmes disponibles | المظاهر المتاحة |
| `proTheme.current` | `pro.theme.current` | Thème actuel | المظهر الحالي |
| `proTheme.name.clay` | `theme.clay.name` | Argile | صلصال |
| `proTheme.description.clay` | `theme.clay.description` | Chaleureux : terre cuite et formes rondes. | دافئ: لون الطين وأشكال مستديرة. |
| `proTheme.name.nightSaffron` | `theme.nightSaffron.name` | Nuit et safran | ليل وزعفران |
| `proTheme.description.nightSaffron` | `theme.nightSaffron.description` | Calme : indigo profond et touche de safran. | هادئ: نيلي عميق ولمسة زعفران. |
| `proTheme.name.ink` | `theme.ink.name` | Encre | حبر |
| `proTheme.description.ink` | `theme.ink.description` | Sobre : noir et blanc, lignes nettes. | بسيط: أبيض وأسود وخطوط واضحة. |
| `proTheme.preview.title` | `pro.theme.preview.title` | Aperçu de la page de vos clients | معاينة صفحة زبائنكم |
| `proTheme.preview.note` | `pro.theme.preview.note` | Vos menus et votre agenda prendront aussi ce thème. | ستأخذ قوائمكم ومواعيدكم هذا المظهر أيضًا. |
| `proTheme.preview.alt` | — | Aperçu de votre page avec le thème {name} | معاينة صفحتكم بمظهر {name} |
| `proTheme.apply` *(le ticket disait `save`)* | `pro.theme.apply` | Appliquer ce thème | تطبيق هذا المظهر |
| `proTheme.applyHelp` | `pro.theme.applyHelp` | Vos clients le verront à leur prochaine visite. | سيراه زبائنكم في زيارتهم القادمة. |
| `proTheme.applying` | `pro.theme.applying` | Application du thème… | جارٍ تطبيق المظهر… |
| `proTheme.saved` | `pro.theme.success` | Thème « {name} » appliqué. Vos clients le verront à leur prochaine visite. | تم تطبيق مظهر «{name}». سيراه زبائنكم في زيارتهم القادمة. |
| `proTheme.alreadyCurrent` | `pro.theme.alreadyCurrent` | C'est votre thème actuel. | هذا هو مظهركم الحالي. |
| `proTheme.error` | `pro.theme.error` | Le thème n'a pas pu être changé. Réessayez dans un instant. | تعذّر تغيير المظهر. أعيدوا المحاولة بعد قليل. |
| `proSettings.backLabel`, `common.offline` | — | *(P9, existant)* | |

Textes des miniatures (« Choisissez un créneau », jours, heures) : ceux de C1, dans la langue de l'interface ; nom, métier et initiales du professionnel connecté.

## 10. Questions et points pour l'équipe
- **Porteur** : rien de nouveau par rapport à la planche validée le 2026-12-14 ; il valide le dessin détaillé.
- **PO** : libellé « Appliquer ce thème » (validé) au lieu d'« Enregistrer » (ticket) ; noms arabes des thèmes à faire relire.
- **Architecte** : chargement des polices 600 des deux autres familles à l'ouverture de P10 seulement ; changement de `data-theme` sans rechargement (le menu et tout l'espace) ; invalidation du cache de `/{slug}` et de l'image d'aperçu du lien (ticket 017 : l'image prend les couleurs du thème).

## 11. Ce qui n'a pas pu être vérifié
- Rendu des trois polices côte à côte (non téléchargées ici) ; poids réel de l'écran.
- Rendu sur un vrai téléphone, dans l'appli Android, police système au maximum, mode sombre forcé.
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-18 — création (designer), d'après la planche d'intention validée le 2026-12-14.
