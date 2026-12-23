# Maquette — Éléments de base (tickets 007 et 032-a)

*Version 1 du 2026-12-14, rédigée par le designer. Statut : **à valider par le porteur**. Textes : à relire par le product-owner ; **l'arabe est à faire relire par un locuteur natif**.*
*Planche : `elements-de-base.html` (double-clic pour l'ouvrir). Sources : `docs/design/themes.md`, `identite-du-produit.md`, `principes.md`, tickets 007 et 032-a, ADR 007.*

---

## 1. Problème
Tous les écrans du produit (une trentaine) reposent sur les mêmes briques : boutons, champs, cases, messages, menu, choix de la langue. Si chaque écran les redessine, le produit devient incohérent et chaque thème doit être vérifié trente fois. Le ticket 007 construit ces briques dans le thème « Argile » ; le ticket 032-a les fait vivre dans les quatre habillages (trois thèmes et identité du produit).

## 2. Proposition
Un seul jeu de briques, décrit par des **variables** (`--color-primary`, `--radius-button`…) dont seules les valeurs changent d'un habillage à l'autre. La planche montre chaque brique dans les quatre habillages, puis en arabe, puis l'en-tête et le menu du professionnel sur ordinateur et téléphone, l'en-tête de la mise en route, et le choix de la langue.

## 3. Justification
- Un thème ne change que l'habit (décision 19, `themes.md`) : les briques prouvent qu'aucune place ne bouge.
- Le bouton d'annulation à contour avec croix, le framboise réservé aux erreurs et le gris « Annulé » (validés le 2026-12-14) sont posés ici une fois pour toutes.
- Le menu du bas sur téléphone met les quatre entrées à portée du pouce (le professionnel utilise l'appli hors du bureau, souvent d'une main).
- Pendant la mise en route (P2 à P4), pas de menu : un seul chemin vers l'avant, ce qui sert la règle « prêt en deux minutes ».

## 4. Les briques

| Brique | Rôle | Règles |
|---|---|---|
| Bouton principal | L'unique action principale d'un écran | Plein, couleur du thème ; 52 px de haut au moins ; sur téléphone en bas, pleine largeur, toujours visible |
| Bouton secondaire | Action d'appoint (« Copier le lien ») | Contour de la couleur des bords de champs (3:1 au moins), fond blanc |
| Bouton d'annulation | Annuler un rendez-vous (écrans à venir) | Toujours à **contour framboise** de 2 px, avec une **croix** ; jamais plein |
| Bouton de danger plein | Seulement l'étape de confirmation (« Oui, annuler le rendez-vous ») | Framboise plein, texte blanc ; seul bouton principal de cette étape |
| Bouton désactivé | Rare : on préfère un bouton actif qui explique l'erreur | Fond et texte « désactivé » du thème (texte à 4:1 au moins) |
| Bouton en cours | Pendant un envoi | Le libellé dit ce qui se passe (« Enregistrement… ») ; rond qui tourne, immobile si le téléphone demande moins d'animations ; `aria-busy="true"` ; un second appui ne renvoie rien |
| Lien | Navigation secondaire | Souligné, couleur de texte de marque, zone de 48 px de haut |
| Champ | Saisie | Étiquette visible au-dessus (jamais un simple texte grisé dans le champ) ; aide en dessous ; 52 px de haut ; bord de 1,5 px ; en erreur, bord framboise de 2 px et message sous le champ, avec icône |
| Champ de gauche à droite | E-mail, lien, code | `dir="ltr"` ; dans une page arabe, aligné au début du champ (à droite) |
| Champ de nom | Nom affiché, métier | `dir="auto"` : un nom arabe tapé dans l'interface française s'écrit de droite à gauche, et l'inverse |
| Case en carte | Propositions de créneaux (P3) | Toute la carte est cliquable ; cochée = bord de 2 px, fond doux et coche blanche sur fond plein (pas seulement une couleur) |
| Choix à deux boutons | Visio ou sur place (P3) | Groupe de boutons radio ; le choix actif est plein **et** garde son icône et son mot |
| Pastilles de choix | Durée (P3) | Groupe de boutons radio ; s'enroulent sur plusieurs lignes quand la place manque |
| Message de réussite | Après une action | Fond vert pâle, trait vert au début, icône coche, texte de couleur normale ; `role="status"` |
| Message d'erreur | Échec d'une action | Fond framboise pâle, trait framboise, icône « ! », texte de couleur normale ; `role="alert"` |
| Message d'information | Une précision | Fond doux du thème, trait de la couleur du thème, icône « i » |
| Message hors ligne | Pas de réseau | Fond gris, trait gris, icône réseau barré ; `role="status"` |
| Squelette | Chargement **à l'intérieur** d'un écran déjà affiché (changement de jour sur C1, de période sur P5) | Blocs de la couleur des bords, à la place du contenu ; jamais un écran blanc. *Précisé le 2026-12-18 (ticket 046) : plus de squelette au changement d'écran dans l'espace du professionnel.* |
| Barre de chargement *(2026-12-18, ticket 046)* | Changement d'écran dans l'espace du professionnel | 4 px en haut de la fenêtre, toute la largeur, par-dessus la page ; trait `--color-primary` qui glisse sur un rail `--color-primary-soft` (sens de lecture) ; après 100 ms d'attente ; l'écran d'avant reste affiché ; pleine et immobile si moins d'animations ; cachée au lecteur d'écran, `common.loading` lu une fois après 1 s. Détail : `indicateur-de-chargement.md` |
| Pastille d'initiales | Représente le professionnel | Deux initiales ; en arabe, deux lettres séparées d'un espace |

**Messages encadrés, police agrandie et petit écran** *(règle du designer du 2026-12-19, BUG-021)*. Raison : à 320 px et police à 200 %, la colonne de texte ne faisait que ~122 px et les mots se coupaient au milieu (« WhatsAp / p. »).
- **Blancs plafonnés en px, jamais en `vw`** : marges intérieures `px-[min(0.875rem,14px)]`, écart icône-texte `gap-[min(0.625rem,10px)]`. Avec la police normale, mêmes valeurs qu'avant (14 et 10 px) ; avec une police agrandie, les blancs ne grandissent plus, le texte si.
- **Icône au-dessus du texte quand l'encadré est étroit** : l'encadré est un conteneur (`@container/message`) ; sous **15 rem** de large (16 em du texte du message), l'icône passe au-dessus, au début de la ligne (à droite en arabe, contre le trait), sans décalage vertical. Avec la police normale, ça n'arrive jamais sur un téléphone de 320 px ou plus.
- **Marges des écrans qui affichent un message, sur téléphone** : `px-5` devient `px-[min(1.25rem,20px)]`, `px-4` devient `px-[min(1rem,16px)]` ; les marges d'ordinateur ne changent pas.
- **Largeur minimale** : la colonne de texte est toujours au moins aussi large que le mot le plus long du message, en français et en arabe ; aucun mot n'est coupé, la ponctuation reste collée à son mot.
- `[overflow-wrap:anywhere]` reste sur les conteneurs des pages, comme filet pour les données sans espace (adresses, noms, numéros, liens) ; il n'est pas ajouté au composant.
- Classes exactes, écrans touchés et test : `docs/tickets/BUG-021-encadre-etroit-320px-200pc.md`, « Règle du designer (19/12/2026) ».

## 5. En-têtes et menu

**Espace du professionnel, ordinateur** : menu sur le côté (232 px), au début de la ligne (à gauche en français, à droite en arabe). Quatre entrées : **Agenda, Clients, Votre lien, Réglages** (les deux premières n'apparaissent qu'avec leurs tickets 016 et 019). Entrée active : fond doux et texte de marque ; dans « Encre », en plus, un trait de 3 px au début de l'entrée. En bas : initiales et nom du professionnel.

**Espace du professionnel, téléphone** : le titre de l'écran en haut ; les quatre entrées en bas, icône et mot, 56 px de haut. Entrée active : texte de marque en gras et pastille douce derrière l'icône.

**Règle nouvelle, police agrandie ou très petit écran** : quand l'écran fait **moins de 26 em de large** (mesure qui grandit avec la police choisie par la personne), le menu du bas est remplacé par un bouton « Menu » en haut, à la fin de la barre de titre ; il ouvre la liste des quatre entrées en plein écran. Raison : à 200 %, quatre mots côte à côte ne tiennent plus sur 360 px.

**Barre d'action du bas (téléphone)** : le bouton principal est en bas, pleine largeur. Cette barre reste fixée en bas de l'écran **seulement si l'écran fait au moins 30 em de haut** ; sinon (grande police, téléphone en paysage), elle se place à la fin du contenu pour ne pas cacher la moitié de l'écran.

**Mise en route (P2, P3, P4 au premier passage)** : pas de menu. À la place : le nom du produit et « Étape N sur 3 : … », avec une barre en trois morceaux (décorative, cachée au lecteur d'écran : le texte suffit). À 200 %, l'étape passe sous le nom.

**Choix de la langue** : un lien qui affiche l'autre langue, écrit dans cette langue, avec `lang` et `hreflang`. Il est sur la page de présentation et sur P1. Dans l'espace du professionnel, la langue se change dans les Réglages (ticket 020) ; pendant la mise en route, elle reste celle de P1. Raison : un lien de langue sur P2 ou P3 ferait perdre ce qui est déjà saisi.
*Précision du 2026-12-15 (designer, à appliquer au ticket 032-b)* : le libellé du lien (« العربية » sur une page française, « Français » sur une page arabe) est écrit dans la **police du système** (pile de secours `system-ui, "Segoe UI", Tahoma, "Noto Sans Arabic", Arial, sans-serif`), dans les quatre jeux ; taille, graisse, couleur, soulignement et zone de 48 px inchangés. Raison : sinon ce seul mot fait télécharger le fichier arabe de la police du thème (+30,7 Ko en Argile, +22,8 Ko en Nuit et safran). Détail et critères : `docs/revues/2026-12-15-032a-points-visuels-designer.md`.

## 6. Action principale
Sans objet (planche de briques). Règle rappelée : un écran = un seul bouton principal.

## 7. États montrés
Normal, survol (sur ordinateur seulement ; rien ne dépend du survol), focus clavier, désactivé, en cours, champ en erreur, réussite, erreur, information, hors ligne, squelette, police à 200 % (menu et en-tête de mise en route), arabe.

## 8. Clavier et lecteur d'écran
- Ordre de tabulation = ordre de lecture (de droite à gauche en arabe).
- Focus toujours visible : contour de 3 px de la couleur de focus du thème, décalé de 3 px.
- Menu : `<nav aria-label="Menu principal">`, entrée active avec `aria-current="page"`. Icônes décoratives cachées (`aria-hidden`).
- Bouton « Menu » (petite largeur) : `aria-expanded`, le focus va sur la première entrée à l'ouverture, Échap ferme et rend le focus au bouton.
- Champs : `<label for>`, aide et erreur reliées par `aria-describedby`, `aria-invalid="true"` en erreur.
- Cases et choix : vrais `<input type="checkbox">` et `<input type="radio">` dans un `<fieldset>` avec `<legend>` (visible ou réservée au lecteur d'écran) ; flèches pour passer d'un choix à l'autre.
- Messages : réussite et hors ligne en `role="status"`, erreur en `role="alert"`.
- Langue du lien de langue annoncée correctement grâce à `lang="ar"` ou `lang="fr"`.

## 9. Thèmes, mode sombre, police, petit écran
- **Trois thèmes et identité du produit** : mêmes places, mêmes tailles. Contrastes de `themes.md` et `identite-du-produit.md`.
- **Identité du produit, deux ajouts** (à valider, voir partie 12) : arrondi des **boutons** différent de celui des **champs** (pilule pour les boutons, 12 px pour les champs, comme sur la planche validée) ; couleurs « désactivé » : fond `#ECE6EE`, texte `#6E6072` (contraste calculé 4,8:1).
- **Mode sombre du téléphone** : la page déclare `color-scheme: light` (pas de thème sombre en V1). Si le navigateur assombrit lui-même la page, rien ne doit disparaître : à vérifier sur l'appareil de test (non vérifié ici).
- **Police à 200 %** : tailles en `em`/`rem`, aucune hauteur fixe sur un bloc de texte ; les pastilles de durée passent sur plus de lignes ; menu du bas remplacé par « Menu ».
- **320 px** : aucun défilement horizontal ; les boutons d'une rangée passent l'un sous l'autre.
- **Messages encadrés à 320 px et 200 %** *(2026-12-19, BUG-021)* : blancs plafonnés en px, icône au-dessus du texte sous 15 rem de large (voir partie 4) ; aucun mot coupé.

## 10. Critères d'acceptation (pour le développeur)
1. Les éléments n'utilisent que les variables de `themes.md` (et `--radius-button`, `--font-heading`) ; un test refuse tout code couleur écrit en dur hors des fichiers de thème.
2. Dans les quatre jeux, la page d'exemple interne montre les mêmes éléments aux mêmes places (comparaison de captures : seules couleurs, police et arrondis diffèrent).
3. Toute zone cliquable mesure au moins 48 × 48 px ; boutons d'au moins 52 px de haut.
4. Le contour de focus est visible sur chaque élément, dans les quatre jeux, en français et en arabe.
5. Le bouton d'annulation est à contour framboise avec une croix dans les trois thèmes ; aucun bouton de la couleur du thème n'a cette forme.
6. Un champ en erreur porte `aria-invalid="true"`, un bord framboise de 2 px et un message relié par `aria-describedby`.
7. Un champ e-mail, lien ou code porte `dir="ltr"` ; dans une page arabe, son texte est aligné à droite.
8. Un champ de nom porte `dir="auto"` : « نادية التازي » s'écrit de droite à gauche dans la page française.
9. À 360 px et police à 200 %, le menu du bas est remplacé par le bouton « Menu » ; le menu ouvert liste les quatre entrées ; Échap le ferme.
10. À 320 px et police à 200 %, la page d'exemple n'a aucun défilement horizontal, en français et en arabe, dans les quatre jeux.
11. Le lien de langue affiche « العربية » sur une page française et « Français » sur une page arabe, avec `lang` et `hreflang` ; la langue choisie est retenue (cookie).
12. Bouton en cours : `aria-busy="true"`, libellé « … en cours » lu par le lecteur d'écran, double appui sans effet.
13. axe ne signale aucune violation critique ou sérieuse dans les quatre jeux, en `fr` et `ar`.
14. *(2026-12-19, BUG-021)* À 320 px et police à 200 %, dans chaque message encadré, en `fr` et `ar` : chaque mot tient sur une seule ligne (rectangles d'un `Range` sur le mot au même `top`) et la colonne de texte est au moins aussi large que le mot le plus long ; l'icône est au-dessus du texte. Avec la police normale, de 320 à 1 280 px : icône à côté, marges et écarts identiques à avant.

## 11. Textes (pour relecture par le PO ; arabe à faire relire par un locuteur natif)

| Clé | Français | Arabe |
|---|---|---|
| `common.language.fr` | Français | Français *(écrit en français, partout)* |
| `common.language.ar` | العربية *(écrit en arabe, partout)* | العربية |
| `common.language.label` | Langue | اللغة |
| `common.error.generic` | Une erreur est survenue. Réessayez dans un instant. | حدث خطأ. أعيدوا المحاولة بعد قليل. |
| `common.loading` | Chargement… | جارٍ التحميل… |
| `common.saving` *(nouvelle)* | Enregistrement… | جارٍ الحفظ… |
| `common.retry` *(nouvelle)* | Réessayer | إعادة المحاولة |
| `common.optional` *(nouvelle)* | (facultatif) | (اختياري) |
| `common.offline` *(nouvelle ; remplace `commun.horsLigne` cité dans `themes.md`)* | Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez. | يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة. |
| `common.privacy` | Confidentialité | الخصوصية |
| `proNav.label` *(nouvelle)* | Menu principal | القائمة الرئيسية |
| `proNav.agenda` *(nouvelle)* | Agenda | جدول المواعيد |
| `proNav.clients` *(nouvelle)* | Clients | الزبائن |
| `proNav.link` *(nouvelle)* | Votre lien | رابطكم |
| `proNav.settings` *(nouvelle)* | Réglages | الإعدادات |
| `proNav.menu` *(nouvelle)* | Menu | القائمة |
| `proNav.closeMenu` *(nouvelle)* | Fermer le menu | إغلاق القائمة |
| `proSetup.step` *(nouvelle)* | Étape {n} sur 3 : {nom} | الخطوة {n} من 3: {nom} |
| `proSetup.step.profile` *(nouvelle)* | votre profil | ملفكم |
| `proSetup.step.slots` *(nouvelle)* | vos créneaux | أوقاتكم |
| `proSetup.step.link` *(nouvelle)* | votre lien | رابطكم |

Les clés marquées *(nouvelle)* ne figurent pas encore dans les tickets : le PO les ajoute au ticket 007 s'il les accepte.

## 12. Points pour l'équipe (aucune règle validée n'est modifiée ici)
- **Jeton en plus** : `--radius-button` (identique à `--radius-control` dans les trois thèmes ; pilule dans l'identité du produit). Sans lui, la piste « Carnet » validée ne peut pas avoir des boutons en pilule et des champs à 12 px. À ajouter à la liste de `themes.md` partie 3 et au test de complétude de 032-a (CA5). Décision à prendre par le chef de projet avec l'architecte.
- **Jeton en plus** : `--font-heading` (police des grands titres ; égale à `--font-family` dans les trois thèmes ; Fraunces ou Noto Naskh Arabic dans l'identité du produit).
- **Clé renommée** : `commun.horsLigne` (cité dans `themes.md`) devient `common.offline`, pour suivre les clés en anglais des tickets.
- **Couleurs « désactivé » de l'identité du produit** : absentes de `identite-du-produit.md` ; proposées ici.

## 13. Ce qui n'a pas pu être vérifié
- Contrastes nouveaux (désactivé de l'identité du produit) calculés à la main.
- Planche non ouverte sur un vrai téléphone, ni avec la police système au maximum (le 200 % est simulé en doublant la police de l'écran).
- Rendu quand le téléphone assombrit lui-même les pages.
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-14 — création (designer).
- 2026-12-14 — nom du produit (designer) : « RDV Pro » remplacé par « Rendo » et l'adresse d'exemple par `rendo.ma` dans la maquette (décision 28). Le symbole à côté du nom reste provisoire jusqu'au choix du logo (`docs/design/logo.md`).
