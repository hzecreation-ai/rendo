# Maquette — Indicateur de chargement de l'espace du professionnel (ticket 046)

*Version 1 du 2026-12-18, rédigée par le designer. Statut : **à valider par le porteur**. Aucun texte nouveau : seule la clé existante `common.loading` est lue par le lecteur d'écran.*
*Planches : `p7-clients.html` (planche 3c, refaite) et `p8-fiche-client.html` (planche 4a, refaite). Sources : ticket 046 (CA1 à CA5) ; réserve de la recette PO du ticket 019 (18/12/2026) ; `principes.md` 1, 4, 5, 6 ; `themes.md` 3 ; `elements-de-base.md` 4 et 5 ; maquettes P4 à P9.*

---

## 1. Problème
Hors du bureau, sur un réseau mobile faible, le professionnel appuie sur « Clients » (ou sur une ligne de l'agenda, de ses clients, d'une fiche) et **rien ne bouge** pendant une ou deux secondes. Il croit que l'appui n'a pas été pris, appuie de nouveau, ou pense que l'appli est en panne. Aujourd'hui, les maquettes prévoyaient un squelette (blocs gris) à l'arrivée, mais il n'apparaît qu'une fois la nouvelle page commencée : pendant l'attente, l'écran reste figé.

## 2. Proposition (direction A, validée par le porteur le 2026-12-18)
**Une fine barre de la couleur du thème, tout en haut de la fenêtre, qui court de gauche à droite (de droite à gauche en arabe) pendant l'attente ; l'écran d'avant reste affiché et utilisable jusqu'à l'arrivée du suivant.**

- **Forme** : une barre de **4 px** de haut, sur toute la largeur de la fenêtre. Un rail pâle (`--color-primary-soft`) et, dessus, un trait plein (`--color-primary`) d'environ un tiers de la largeur qui glisse du début à la fin du rail, puis repart (environ 1,2 s par passage). Pas de pourcentage : on ne sait pas combien de temps il reste.
- **Place** : posée **par-dessus** le haut de l'écran (elle ne pousse rien, la page ne saute pas).
  - **Téléphone** (et appli Android) : collée sous la barre d'état du téléphone, sur le haut de la barre de titre. Le pouce est en bas (menu du bas), mais une ligne qui bouge en haut se voit du coin de l'œil.
  - **Ordinateur** : tout en haut de la fenêtre, au-dessus du menu de côté et du contenu, sur toute la largeur.
- **Quand** : elle apparaît **100 ms après l'appui** si l'écran suivant n'est pas encore là (rien ne clignote quand le réseau est rapide), et disparaît dès que l'écran suivant est affiché (fondu de 150 ms).
- **Ce qui déclenche la barre** : tout passage d'un écran à l'autre dans l'espace du professionnel : les quatre entrées du menu (Agenda, Clients, Votre lien, Réglages, et le bouton « Menu » à police agrandie), chaque ligne de P5, P7, P8 et P9, les flèches « Retour », et « Voir plus de clients » / « Voir les rendez-vous plus anciens » s'ils attendent le réseau.
- **Ce qui ne la déclenche pas** : la frappe dans « Chercher un client » (le nombre de résultats se met à jour seul, la liste affichée reste en place) ; les boutons qui envoient quelque chose (« Enregistrer », « Oui, supprimer ce client »…) : ils gardent leur état « en cours » à eux (« Enregistrement… », `elements-de-base.md`) ; le changement de jour, de semaine ou de mois de l'agenda garde son état décrit dans P5 (planche 4f) **et** affiche la barre.
- **Plus de squelette au changement d'écran** : l'écran d'avant reste visible jusqu'à ce que le suivant soit prêt, puis il est remplacé d'un coup. Le professionnel garde quelque chose à lire, et ne voit jamais un écran vide ni gris. Les maquettes P3, P4, P6, P7, P8 et P9 sont mises à jour en ce sens (partie 10).
- **Second appui** : sur la même entrée ou la même ligne, **sans effet** (la barre continue, une seule navigation). Sur une autre entrée, le professionnel change d'avis : c'est **le dernier appui qui compte**, la barre continue sans repartir de zéro.
- **Le menu plein écran** (police agrandie, bouton « Menu ») se referme dès l'appui sur une entrée ; on voit alors l'écran d'avant avec la barre.

### Direction B (non recommandée)
La même barre, **plus** l'entrée du menu ou la ligne appuyée qui prend tout de suite le fond doux du thème et un petit rond qui tourne à sa fin. Plus visible sous le pouce, mais deux signes au lieu d'un, deux entrées du menu qui semblent « actives » en même temps, et un rond de plus à faire tenir à 200 % et à 320 px. **Je recommande A** : un seul signe, toujours au même endroit, quel que soit l'écran.

## 3. Justification
- **Une barre plutôt qu'un rond au milieu** : un rond centré cache le contenu et fait croire que tout est bloqué ; la barre laisse lire et laisse changer d'avis.
- **Toujours au même endroit** : un seul signe pour toute l'appli, appris une fois.
- **100 ms de délai** : sous ce seuil, l'œil ne perçoit pas d'attente ; afficher la barre plus tôt la ferait clignoter à chaque appui au bureau. 100 ms laisse de la marge sous les 200 ms du ticket (CA1).
- **Pas de squelette** : sur un réseau lent, le squelette remplaçait un écran lisible par des blocs gris ; c'est exactement l'impression de « panne » à éviter.
- **Pas de texte visible** : « Chargement… » écrit à l'écran ajouterait une ligne qui fait bouger la page ; la barre suffit à l'œil, le lecteur d'écran a son annonce.

## 4. Action principale
Sans objet : l'indicateur n'est pas une action. Il ne cache ni ne désactive l'action principale de l'écran affiché.

## 5. Couleurs par thème
La barre utilise les variables du thème (aucune couleur écrite en dur). Seuil retenu : **3:1** pour un élément graphique qui porte un sens (`principes.md` 4). Valeurs de `themes.md` partie 3.

| Thème | Trait (`--color-primary`) | Rail (`--color-primary-soft`) | Trait sur rail | Trait sur le fond de la page | Trait sur blanc (barre de titre) |
|---|---|---|---|---|---|
| Argile | `#A63D1F` | `#F6E3DA` | 5,1:1 | 5,9:1 (sable) | 6,3:1 |
| Nuit et safran | `#3A35A8` | `#ECEBFB` | 7,9:1 | 8,7:1 (brume) | 9,3:1 |
| Encre | `#16161D` | `#F4F4F2` | 16,3:1 | 18,0:1 | 18,0:1 |

Le rail est décoratif (aucun seuil) ; c'est le trait qui doit se voir. Le safran de Nuit et safran n'est **pas** utilisé (2,2:1 sur blanc). Mouvement réduit : la barre est pleine en `--color-primary`, mêmes contrastes.

**Mode sombre du téléphone** : la page déclare `color-scheme: light` ; si le navigateur assombrit lui-même les pages, la barre doit rester visible (à vérifier sur l'appareil).

## 6. Arabe (droite à gauche)
- Le trait glisse **de droite à gauche** (du début à la fin de la ligne en arabe), comme la lecture. À écrire avec des propriétés logiques ou en inversant le sens de l'animation sous `[dir="rtl"]` ; aucun `left` / `right` en dur.
- Place, hauteur, couleurs et délai identiques au français.
- Annonce lue : « جارٍ التحميل… » (`common.loading`, déjà traduit).

## 7. Mouvement réduit
Si le téléphone ou l'ordinateur demande moins d'animations (`prefers-reduced-motion: reduce`) : **aucun glissement**. La barre apparaît **pleine sur toute la largeur**, immobile, en `--color-primary`, au même délai, et disparaît sans fondu à l'arrivée. Son apparition et sa disparition suffisent comme signe.

## 8. Clavier et lecteur d'écran
- **Barre** : purement visuelle, cachée au lecteur d'écran (`aria-hidden="true"`), jamais atteignable au clavier, ne prend jamais le focus.
- **Annonce** : une zone invisible `role="status"` (polie), placée une seule fois dans la mise en page de l'espace, **vide au repos**. Elle reçoit `common.loading` (« Chargement… » / « جارٍ التحميل… ») **si l'attente dure plus d'une seconde**, **une seule fois par changement d'écran** (pas de répétition tant que ça charge, même après un second appui), puis elle est vidée à l'arrivée. Pas d'annonce de fin : l'arrivée est annoncée par le titre du nouvel écran (comportement existant de l'espace).
  - Raison du seuil d'une seconde : au bureau, les écrans arrivent en quelques centaines de millisecondes ; annoncer « Chargement… » à chaque fois couperait la lecture du titre suivant. *Point pour le PO, voir partie 12.*
- **Focus** : il reste sur le lien appuyé pendant l'attente ; à l'arrivée, rien ne change par rapport à aujourd'hui.
- **Pas d'`aria-busy` sur l'écran d'avant** : il reste lisible et utilisable tant que le suivant n'est pas là.
- Au clavier, Entrée sur un lien déclenche la même barre qu'un appui.

## 9. Tous les états
| État | Ce qu'on voit | Planche |
|---|---|---|
| Réseau rapide (écran prêt en moins de 100 ms) | Rien : l'écran change directement | — |
| Réseau lent, appui sur une entrée du menu | Écran d'avant intact, barre qui court en haut ; entrée du menu inchangée tant que l'écran n'est pas arrivé | P7 3c (Nuit et safran, fr) |
| Réseau lent, appui sur une ligne (P5, P7, P8, P9) | Écran d'avant intact, barre en haut | P8 4a (Argile, ar) |
| Attente de plus d'une seconde | Barre ; « Chargement… » lu une fois | — |
| Second appui sur le même lien | Rien de plus ; une seule navigation | — |
| Appui sur un autre lien pendant l'attente | La barre continue ; l'écran qui s'affiche est le dernier demandé | — |
| Bouton « retour » du navigateur pendant l'attente | La barre disparaît ; on reste sur l'écran affiché | — |
| Coupure de réseau pendant l'attente, ou erreur | La barre disparaît ; l'écran d'arrivée affiche son message habituel (`common.offline` ou « … n'a pas pu s'afficher » et « Réessayer ») ; si l'écran d'arrivée n'a pas pu s'ouvrir du tout, l'écran d'avant reste, avec `common.offline` dans son encadré gris | — |
| Attente très longue (plus de 10 s) | La barre continue tant que le navigateur attend ; pas de texte en plus | — |
| Fiche introuvable | La barre disparaît ; page « introuvable » habituelle, toujours en 404 (CA2) | — |
| Recherche dans « Vos clients » | Pas de barre, pas de squelette ; nombre de résultats mis à jour | — |
| « Voir plus » qui attend le réseau | Barre en haut ; la liste affichée reste ; pas de squelette (CA2) | — |
| Sans JavaScript | Pas de barre (elle n'existe que si le JavaScript tourne) ; le navigateur montre son propre chargement ; les liens marchent normalement (CA4) | — |
| Mouvement réduit | Barre pleine immobile | — |
| Police à 200 %, 320 px | Barre identique (4 px, toute la largeur) : elle ne dépend pas de la taille du texte et ne prend aucune place dans la page | — |
| Première ouverture de l'appli ou rechargement complet | Pas de barre (rien n'est encore chargé) : chargement du navigateur ou écran de démarrage de l'appli Android | — |

## 10. Mise à jour des autres maquettes
Les états « Chargement » qui montraient un **squelette à l'arrivée sur l'écran** sont remplacés par la règle ci-dessus (écran d'avant + barre) : P3 (3a), P4 (3a), P6 (3c), P7 (3c, planche refaite), P8 (4a, planche refaite), P9 (3b). La brique « Squelette » de `elements-de-base.md` reste valable **à l'intérieur d'un écran** déjà affiché (changement de jour sur C1, changement de période sur P5) ; la brique « Barre de chargement » y est ajoutée. `principes.md` partie 6 est précisée.

Les pages du client (C1 à C5) ne sont **pas** concernées par ce ticket.

## 11. Critères d'acceptation (pour le développeur)
1. Après un appui (ou Entrée au clavier) sur une entrée du menu ou sur une ligne de P5, P7, P8, P9, avec un réseau ralenti (Playwright), une barre `data-testid="nav-progress"` apparaît entre 100 et 200 ms après l'appui, en haut de la fenêtre, sur toute la largeur, et disparaît quand le nouvel écran est affiché.
2. Pendant l'attente, l'écran d'avant reste affiché en entier (aucun squelette, aucun écran vide) ; la barre ne décale aucun élément (position mesurée du titre identique avec et sans barre).
3. La barre utilise `--color-primary` et `--color-primary-soft` ; aucun code couleur en dur ; contrastes de la partie 5 vérifiés dans les trois thèmes.
4. En `dir="rtl"`, le trait part de la droite ; en `fr`, de la gauche (capture ou position mesurée en cours d'animation).
5. Avec `prefers-reduced-motion: reduce` (émulé par Playwright), la barre est pleine et immobile (aucune animation CSS active sur elle).
6. La barre porte `aria-hidden="true"` et n'est pas focalisable. Une zone `role="status"` unique contient `common.loading` seulement si l'attente dépasse 1 s, une seule fois par navigation, et est vide au repos et après l'arrivée.
7. Deux appuis rapides sur le même lien ne produisent qu'une seule requête de navigation (compte des requêtes dans Playwright) ; un appui sur un autre lien pendant l'attente affiche l'écran du dernier lien.
8. La frappe dans « Chercher un client » n'affiche pas la barre ; « Voir plus de clients » ne remplace pas la liste par un squelette.
9. Une fiche introuvable répond 404 ; une coupure réseau pendant l'attente fait disparaître la barre et affiche `common.offline`.
10. Sans JavaScript, aucune barre n'est rendue dans le HTML (pas de barre bloquée) et tous les liens du menu fonctionnent.
11. À 320 px et police à 200 %, `fr` et `ar`, trois thèmes : la barre fait 4 px et toute la largeur ; aucun défilement horizontal.
12. axe sans violation critique ou sérieuse pendant l'attente (barre visible), trois thèmes, `fr` et `ar`.
13. Essai sur le téléphone Android du porteur, réseau 3G (CA5 du ticket) : la barre se voit en plein jour en Argile.

## 12. Textes
Aucun texte nouveau.

| Clé | Français | Arabe | Où |
|---|---|---|---|
| `common.loading` *(existante)* | Chargement… | جارٍ التحميل… | Lue seulement, par la zone `role="status"` |
| `common.offline` *(existante)* | Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez. | يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة. | Coupure pendant l'attente |

## 13. Questions et points pour l'équipe
- **Porteur — la forme** : direction A (une fine barre en haut, l'écran d'avant reste affiché) ou B (la même barre et l'entrée appuyée marquée) ? *Par défaut : A.*
- **PO — annonce après une seconde seulement** : le CA1 du ticket dit « annoncé au lecteur d'écran » ; la maquette propose de ne l'annoncer que si l'attente dépasse 1 s, une fois. À confirmer en recette.
- **PO — CA3 précisé** : second appui sur le **même** lien sans effet ; appui sur **un autre** lien = changement d'avis accepté (le dernier compte). À confirmer.
- **Architecte** : la barre suit l'état de navigation du routeur (sans rien charger de plus que l'espace du professionnel) ; pas de fichier de chargement par écran qui afficherait un squelette ; « Voir plus » branché sur le même état s'il passe par l'adresse.

## 14. Ce qui n'a pas pu être vérifié
- Visibilité de la barre de 4 px en plein soleil sur le téléphone du porteur, et dans l'appli Android (barre d'état aux couleurs du thème).
- Rendu quand le téléphone assombrit lui-même les pages.
- Comportement réel avec TalkBack (ordre de l'annonce « Chargement… » et du titre du nouvel écran).

## Historique
- 2026-12-18 — création (designer).
