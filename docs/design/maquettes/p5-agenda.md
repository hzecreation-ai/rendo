# Maquette — P5 Agenda, accueil de l'espace du professionnel (ticket 016)

*Version 2 du 2026-12-15, rédigée par le designer, après la décision 40 du porteur (agenda en trois affichages). Statut : **validée par le porteur le 2026-12-15 (décision 42)**. Écart à reporter sur la planche : s’il y a plusieurs nouveaux rendez-vous hors période, l’encadré mène au plus proche (ticket 016-a, `newAppointmentsBanner`). Textes : à relire par le product-owner ; **l'arabe est à faire relire par un locuteur natif**.*
*Planche : `p5-agenda.html`. Sources : décision 40 (`docs/decisions.md`) ; ticket 016 (CA1 à CA7 et décisions du 2026-12-15) ; ticket 011-b (bouton « Votre lien de réservation ») ; décisions 15.2, 26 (aucune mention de fuseau chez le professionnel), 38 ; `architecture.md` 7.2 ; `themes.md` (statuts, annulation, jour en cours) ; `elements-de-base.md` (menu, règle des 26 em).*

Ce qui reste de la version 1 (validé avec la décision 40) : le bouton « Votre lien de réservation » à contour en haut s'il y a des rendez-vous, plein si l'agenda est vide ; « Indiquer vos créneaux » sans créneaux ; les mots et icônes des statuts ; « Passé », « Nouveau » ; la mise à jour toutes les 30 s ; le menu (Agenda, Clients, Votre lien, Réglages) ; aucune mention de fuseau ; une seule action principale (ouvrir un rendez-vous). Ce qui change : la liste « fil des jours » est remplacée par **trois affichages, Jour, Semaine et Mois**.

---

## 1. Problème
Le professionnel ouvre son espace au bureau sur son ordinateur, ou dehors sur son téléphone, souvent d'un coup d'œil entre deux séances. Il veut savoir **qui vient, quand, en visio ou sur place**, et **si c'est confirmé ou annulé**. Il doit voir **aussitôt** un rendez-vous qui vient d'être pris (périmètre point 3), et retrouver son lien (décision 38). Le porteur veut en plus pouvoir regarder sa journée, sa semaine ou son mois (décision 40) : la semaine pour organiser, le mois pour voir les jours chargés.

## 2. Proposition

### 2.1 En haut de l'agenda (les trois affichages)
- Ligne du titre : « Votre agenda » et le bouton « Votre lien de réservation » (contour ; plein seulement si l'agenda est vide).
- **Choix de l'affichage** : trois liens côte à côte, « Jour », « Semaine », « Mois » (ordinateur : à gauche sous le titre ; téléphone : toute la largeur sous le bouton du lien). L'affichage en cours a un fond doux, un contour et le texte en gras.
- **Aujourd'hui** : bouton à contour (ordinateur : après le choix d'affichage ; téléphone : dans la barre du haut, à droite du titre). Il ramène à la période qui contient aujourd'hui, sans changer d'affichage.
- **Précédent / suivant** : deux boutons-flèches de 48 px, autour du titre de la période (téléphone) ou juste avant (ordinateur). Ils avancent d'un jour, d'une semaine ou d'un mois selon l'affichage.
- **Titre de la période** (`h2`) : « Aujourd'hui · Mardi 15 décembre » / « Demain, mercredi 16 décembre » / « Jeudi 17 décembre » (Jour) ; « 14 – 20 décembre 2026 » (Semaine ; « 28 décembre 2026 – 3 janvier 2027 » à cheval) ; « Décembre 2026 » (Mois). En Jour sur ordinateur, suivi du nombre de rendez-vous.

### 2.2 Affichage à l'ouverture et mémoire
- **Première ouverture** sur un appareil : « Jour » si l'écran est étroit (moins de 48 em, c'est-à-dire un téléphone), « Semaine » sinon (décision 40).
- Ensuite, **chaque appareil** rouvre l'agenda sur le **dernier affichage choisi avec le sélecteur** (Jour, Semaine ou Mois). Ouvrir un jour depuis le mois, ou « Voir ce jour », ne change pas ce choix.
- L'agenda rouvre toujours sur la période d'**aujourd'hui** (pas sur la dernière période regardée).
- L'affichage et la date sont dans l'adresse (exemple : `/pro?view=week&date=2026-12-14`) : le bouton « retour » du navigateur et un rechargement gardent la vue.

### 2.3 Jour (liste)
- La liste de la version 1, pour **un seul jour** : chaque rendez-vous est une ligne entière cliquable (ordinateur : heure de début et de fin · nom · mode · statut · chevron ; téléphone : trois lignes).
- Ordre : par heure de début ; à heure égale, le rendez-vous actif avant l'annulé.
- Passés du jour en texte pâle avec « Passé » ; les **jours passés** sont consultables avec la flèche (tout y est « Passé »).
- Jour sans rendez-vous : « Aucun rendez-vous ce jour-là. » et, s'il en existe un plus tard, « Prochain rendez-vous : {jour} à {heure} » avec « Voir ce jour ».

### 2.4 Semaine
- **Ordinateur (grille)** : sept colonnes, du lundi au dimanche ; une colonne d'heures. Hauteur : du début de la première plage de la semaine (ou du premier rendez-vous s'il est plus tôt) à la fin de la dernière ; 8 h à 20 h par défaut. Une heure = 4 em (64 px) ; **8 em** si la semaine contient un rendez-vous de moins de 30 min.
  - Chaque rendez-vous est un **bloc cliquable** placé à son heure, de la hauteur de sa durée : heure de début (ou début – fin pour 90 min et plus) ; icône du mode et nom ; statut en icône et en mot court (« Confirmé », « Réservé », « Annulé »). Un trait au début du bloc reprend la couleur du statut.
  - **Nombre de lignes d'un bloc** (règle du 2026-12-16, remplace « bloc de 30 min ou moins : une seule ligne ») : il dépend de la durée et de la hauteur d'heure, pour qu'aucune ligne ne soit jamais coupée ni rognée. La hauteur d'heure ne change pas pour autant (4 em, ou 8 em seulement s'il y a un rendez-vous de moins de 30 min).

    | Hauteur d'heure | 1 ligne | 2 lignes | 3 lignes |
    |---|---|---|---|
    | 4 em (64 px) | moins de 45 min | 45 à 59 min | 60 min et plus |
    | 8 em (128 px) | moins de 25 min | 25 à 29 min | 30 min et plus |

    | Lignes | Ligne 1 | Ligne 2 | Ligne 3 |
    |---|---|---|---|
    | 1 | icône du statut · heure de début · nom (« … ») | — | — |
    | 2 | icône du statut · heure de début (· « Nouveau ») | icône du mode · nom (« … ») | — |
    | 3 | heure de début, ou début – fin dès 90 min (· « Nouveau ») | icône du mode · nom (« … ») | icône du statut · mot court du statut |

    - Dans un bloc de 1 ou 2 lignes, le mot du statut n'est pas écrit : le statut se lit par **l'icône** (forme propre à chaque statut, jamais la couleur seule), par l'infobulle (`title` = le nom complet du bloc, statut compris, voir partie 9) et en un clic dans l'affichage Jour ou la fiche. L'icône est toujours en tête de ligne 1, à la même place que dans les blocs d'une ligne.
    - « Nouveau » : dans un bloc d'une ligne, l'étiquette passe avant le nom, qui se raccourcit d'autant.
    - Seuils calculés sur le bloc tel que dessiné (texte à 0,8125 em, interligne 1,3, marge intérieure 0,2 em en haut et en bas, 4 px d'écart entre blocs) : il faut environ 39 px pour 2 lignes et 56 px pour 3 ; les seuils gardent une marge pour l'arabe. Si le développeur change ces valeurs, il recalcule les seuils avec la même marge. Les durées sont en minutes réelles du rendez-vous, pas en hauteur mesurée : un même rendez-vous a toujours la même forme.
  - Nom trop long : il finit par « … » dans le bloc (exception à la règle « jamais de … » de la liste, qui reste vraie en Jour) ; il est entier dans l'infobulle (`title`), dans le nom lu par le lecteur d'écran et dans l'affichage Jour.
  - Passés : bloc sans fond, texte pâle. Annulés : fond gris, texte pâle. Nouveau : étiquette « Nouveau » à côté de l'heure.
  - Deux rendez-vous à la même heure (un annulé et une nouvelle réservation sur le créneau libéré) : ils se partagent la largeur, l'actif en premier.
  - Colonne d'aujourd'hui : en-tête aux valeurs « jour en cours » du thème.
- **Téléphone (proposition du designer : la semaine en liste)** : une grille de 7 colonnes laisserait moins de 45 px par jour à 360 px, sans place pour un nom, avec des cases trop petites pour le doigt. Les sept jours sont donc **l'un sous l'autre**, avec les lignes de l'affichage Jour ; un jour sans rendez-vous tient sur une ligne pâle « Aucun rendez-vous ». Si toute la semaine est vide : une seule carte (« Aucun rendez-vous cette semaine. » + prochain rendez-vous).
- Règle : grille si la zone de contenu fait au moins **48 em** de large ; liste en dessous (téléphone, fenêtre étroite, police agrandie sur ordinateur).

### 2.5 Mois
- Grille de 7 colonnes (lundi à dimanche), 5 ou 6 lignes. Chaque jour du mois est une **case cliquable** qui ouvre l'affichage Jour à cette date. Les cases hors du mois sont vides.
- Dans la case : le numéro du jour et **le nombre de rendez-vous non annulés** (ordinateur : « 3 rendez-vous » ; téléphone : « 3 », expliqué par une phrase sous la grille). Pas de nombre si 0. Un nombre plutôt qu'un point : il dit en plus combien.
- Aujourd'hui : numéro entouré aux valeurs « jour en cours » ; jours passés : numéro pâle.
- **Téléphone** : la grille va d'un bord à l'autre (cases de 48 px au moins à 360 px). Règle : grille si 7 × 48 px (336 px) tiennent ; sinon (320 px, police agrandie) **le mois en liste** : une ligne par jour qui a des rendez-vous (« Mardi 15 · 3 rendez-vous »), qui ouvre ce jour.

### 2.6 Nouveau rendez-vous
- Comme en version 1 : apparition sans recharger (30 s, retour sur l'onglet), étiquette « Nouveau » et fond doux, annonce au lecteur d'écran sans bouger le focus.
- **Nouveau** : s'il arrive **hors de la période affichée**, un encadré d'information le signale sous la barre (« Nouveau rendez-vous : Omar Kettani, mercredi 16 décembre à 9 h 00. Voir ce jour »). Plusieurs : « 3 nouveaux rendez-vous. » sans lien. L'encadré reste jusqu'à ce que le professionnel ouvre ce jour ou quitte l'agenda. Sans lui, un professionnel sur « Jour » au téléphone ne verrait pas une réservation pour la semaine prochaine.
- En Mois : le nombre du jour se met à jour ; pas d'étiquette dans la case.

### 2.7 Menu
Inchangé : Agenda, Clients, **Votre lien**, Réglages (ordinateur : sur le côté ; téléphone : en bas). « Clients » et « Réglages » n'apparaissent qu'avec leurs tickets (019, 020).

*Précision du 2026-12-16 (designer), logo* : en haut du menu sur le côté (ordinateur) et au début de la barre du haut (téléphone), le **logo complet de Rendo** : symbole « jour entouré » en prune `#5B2A63` et nom en encre prune `#2A1830`, Fraunces 600 (« Rendo ») ou Noto Naskh Arabic 600 (« روندو » sur une page en arabe), posé sans cadre sur le fond du thème ; il ne prend jamais les couleurs ni la police du thème et reste un lien vers l'agenda. Sur téléphone, le symbole est visible (il était caché). Règle complète, contrastes et critères : `docs/design/logo.md`, partie « Dans l'espace du professionnel ». Le même logo, sans lien, ouvre l'en-tête de la mise en route (P2, P3).

## 3. Justification
- **Trois affichages, un seul sélecteur en haut** (décision 40). Trois liens toujours visibles plutôt qu'une liste déroulante : un geste au lieu de deux, et on voit tout de suite où l'on est.
- **Le sélecteur n'est pas un bouton plein** : le choix en cours a l'allure de l'entrée active du menu (fond doux, gras), pas celle d'un bouton plein. La règle « une seule action principale » reste vraie : ouvrir un rendez-vous ; en état vide, le bouton du lien est le seul bouton plein.
- **Semaine en liste sur téléphone** : voir 2.4. Même lignes que Jour : rien de nouveau à apprendre, tout est lisible à 360 px, à 320 px et à 200 %.
- **Mois avec un nombre** : sur téléphone, un point ne dit pas si la journée est pleine ; le chiffre si.
- **Flèches plutôt que glissement du doigt** : visibles, utilisables au clavier et au lecteur d'écran. Le glissement n'est pas prévu.
- **Mémoire par appareil** : la décision 40 fixe « jour sur téléphone, semaine sur ordinateur ». Une mémoire commune au compte effacerait cette différence dès le premier choix. À confirmer par le PO (partie 11).
- **Encadré « nouveau » hors période** : le périmètre (point 3) veut que le professionnel voie aussitôt le rendez-vous ; avec trois affichages, il peut être hors de l'écran.
- **Aucune mention de fuseau** (décision 26).

## 4. Action principale (une seule)
**Ouvrir un rendez-vous** (ligne, bloc). Secondaires : choix de l'affichage, Aujourd'hui, flèches, « Votre lien de réservation » (contour), menu.
Agenda vide : « Votre lien de réservation » (plein). Sans créneaux et sans rendez-vous : « Indiquer vos créneaux » (plein), le lien à contour.
Erreur au premier affichage : « Réessayer » (plein). Période qui ne se charge pas : « Réessayer » (contour).

## 5. Règles d'affichage
| Règle | Détail |
|---|---|
| Rendez-vous montrés | Ceux de la période affichée, annulés compris ; on peut aller dans le passé comme dans l'avenir avec les flèches. |
| Agenda vide | Aucun rendez-vous (non annulé) aujourd'hui ni plus tard. Seul cas où le bouton du lien est plein. |
| Semaine | Du lundi au dimanche. |
| Heures | « 9 h 00 – 10 h 00 » (fr), « 09:00 – 10:00 » (ar) ; colonne de la grille : « 9 h » (fr), « 09:00 » (ar). Aucune mention de fuseau. |
| Statut | `BOOKED` → « Réservé » ; `CONFIRMED` → « Confirmé » ; `CANCELLED` par le client → « Annulé par le client » ; par le professionnel → « Annulé par vous ». Dans les blocs de la grille : « Annulé » (mot court). |
| Passé | Heure de fin passée : « Passé » (Jour, Semaine en liste), texte pâle ; dans la grille, bloc sans fond et pâle (la date le dit). |
| Nombre | Rendez-vous non annulés. Jour sur ordinateur : toujours ; titre de jour sur téléphone : à partir de 10 ; Mois : toujours (si plus de 0). |
| Grille de la semaine | Zone de contenu ≥ 48 em ; sinon liste. Heure = 4 em ; 8 em si un rendez-vous de moins de 30 min. Bloc d'au moins 24 px. Lignes d'un bloc : 1, 2 ou 3 selon la durée (2.4, règle du 2026-12-16). |
| Grille du mois | Largeur ≥ 336 px (7 × 48 px) et police normale ; sinon liste des jours qui ont des rendez-vous. |
| Ouverture | Dernier affichage choisi sur cet appareil ; à défaut Jour (< 48 em) ou Semaine ; toujours sur la période d'aujourd'hui. |
| Mise à jour | Toutes les 30 s et au retour sur l'onglet, pour la période affichée et les nouveaux rendez-vous ; sans recharger ni bouger le défilement ni le focus. |
| Jour en cours | Valeurs `--color-today-*` du thème (étiquette, en-tête de colonne, numéro de la case). |

## 6. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Normal : Semaine ordinateur | Grille | 1a (Argile, fr), 1b (Encre, ar) |
| Normal : Jour ordinateur | Liste, encadré « nouveau » hors période | 1c |
| Normal : Mois ordinateur | Grille avec « N rendez-vous » | 1d (Argile, fr), 1e (Encre, ar) |
| Normal : Jour téléphone | | 2a (Argile, fr), 2b (Nuit et safran, ar) |
| Normal : Semaine téléphone | Semaine en liste | 2c (Argile, fr), 2d (Encre, ar) |
| Normal : Mois téléphone | Grille bord à bord, nombre sous la date | 2e (Argile, fr), 2f (Nuit et safran, ar) |
| Agenda vide (créneaux indiqués) | Carte, **bouton plein** du lien, celui du haut disparaît ; même carte dans les trois affichages | 4a |
| Aucun créneau et aucun rendez-vous | Carte, « Indiquer vos créneaux » plein, lien à contour ; flèches masquées | 4b |
| Jour vide (autres rendez-vous ailleurs) | « Aucun rendez-vous ce jour-là. » + prochain rendez-vous, « Voir ce jour » | 4c |
| Semaine vide | Téléphone : une carte ; ordinateur : grille vide et la phrase dessous | 4d, 4e |
| Mois vide | Grille sans nombres, « Aucun rendez-vous ce mois-ci. » + prochain rendez-vous dessous | (comme 4e) |
| Chargement (changement de période) | Haut en place, squelette dans le contenu | 4f |
| Hors ligne | Encadré gris, « Dernière mise à jour », contenu gardé | 4g |
| Une autre période ne se charge pas | Encadré d'erreur, « Réessayer » à contour ; haut utilisable | 4h |
| Erreur au premier affichage | Inchangé (version 1) | 4i |
| Erreur d'une mise à jour | Rien les deux premières fois ; après trois échecs, encadré (texte d'erreur) | — |
| 15 min et nom très long dans la grille | Heure doublée, blocs d'une ligne, « … » | 4j |
| 30 rendez-vous un jour, nom de 80 caractères | Jour et Semaine en liste : tout affiché, nom à la ligne | (version 1, 3f) |
| Police à 200 % | « Menu » en haut ; « Aujourd'hui » entre les flèches ; sélecteur sur deux lignes si besoin ; Semaine et Mois en liste | 5a, 5b |
| 320 px | Mois en liste ; période longue sur deux lignes | 5c (Encre, ar), 5d |

## 7. Clavier et lecteur d'écran
- **Ordre** : menu → titre → « Votre lien de réservation » → choix de l'affichage (Jour, Semaine, Mois) → Aujourd'hui → précédent → suivant → contenu. Sur téléphone, « Aujourd'hui » est dans la barre du haut, juste après le titre ; le menu du bas vient après le contenu dans l'ordre du code.
- **Choix de l'affichage** : `<nav aria-label="Affichage de l'agenda">` avec trois liens ; l'affichage en cours porte `aria-current="true"` (« page en cours »). Ce sont de vrais liens (ils marchent sans JavaScript).
- **Flèches** : noms selon l'affichage (« Jour précédent », « Semaine suivante », « Mois précédent »…) ; icônes décoratives, retournées en arabe.
- **Changement de période** : le focus reste sur le bouton appuyé ; le titre de la période (`h2`, `aria-live="polite"`) est lu.
- **Jour** : liste de liens ; nom de chaque ligne : « 16 h 00 à 17 h 00, Youssef El Idrissi, visio, confirmé » (« …, passé » ; « nouveau, … »).
- **Semaine (grille)** : chaque jour est une `<section>` avec un titre `h3` (« mardi 15 décembre » ; « aujourd'hui, mardi 15 décembre ») ; les blocs sont une liste de liens dans l'ordre des heures, avec le nom complet, jour compris : « Mardi 15 décembre, 16 h 00 à 17 h 00, Youssef El Idrissi, visio, confirmé ». Ce nom ne dépend pas du nombre de lignes affichées (2.4) : un bloc d'une ligne annonce aussi le mode et le statut ; le texte visible et les icônes du bloc sont masqués au lecteur d'écran pour ne pas lire deux fois. L'infobulle (`title`) reprend ce même nom. La colonne des heures est décorative.
- **Mois** : `<table>` titrée par le `h2` ; en-têtes de colonnes `th scope="col"` (nom entier lu même si une lettre est affichée) ; chaque case est un lien : « Mardi 15 décembre, 3 rendez-vous » / « …, aucun rendez-vous » ; aujourd'hui : `aria-current="date"` et « Aujourd'hui, … ». Tab passe d'une case à l'autre (31 arrêts au plus) ; pas de flèches du clavier dans la grille (niveau « courant »).
- **Annonces** : nouveau rendez-vous dans `role="status"` (inchangé) ; l'encadré visible « nouveau » n'est pas annoncé une deuxième fois.

## 8. Thèmes, mode sombre, police, petit écran
- **Argile** (1a, 1c, 1d, 2a, 2c, 2e, 4, 5a, 5b, 5d), **Encre** (1b, 1e, 2d, 5c), **Nuit et safran** (2b, 2f) : mêmes places. Choix en cours du sélecteur : `--color-primary-soft` + contour `--color-primary-text`. Encre garde le trait de l'entrée active du menu.
- **Contrastes** : blocs de la grille : texte `--color-text` sur `--color-primary-soft` (plus de 12:1 dans les trois thèmes) ; mot du statut aux couleurs communes sur `--color-primary-soft` (5:1 au moins ; Argile #8A5300 sur #F6E3DA ≈ 5,1:1, à vérifier par l'outil au ticket) ; annulés et passés en `--color-text-muted` sur gris ou blanc (5,5:1 au moins) ; nombre du mois `--color-primary-text` sur `--color-primary-soft` (Argile ≈ 5,3:1 ; Encre et Nuit et safran plus). Trait du statut : décoratif, le mot est écrit.
- **Mode sombre** : `color-scheme: light` (comme le reste) ; à vérifier sur l'appareil.
- **Police à 200 %** : sous 26 em, « Menu » en haut ; « Aujourd'hui » passe entre les flèches et la période dessous ; le sélecteur passe sur deux lignes si besoin ; Semaine et Mois en liste ; icônes des lignes masquées sous 20 em.
- **320 px** : Mois en liste ; titre de période sur deux lignes entre les flèches ; rien ne déborde.

## 9. Critères d'acceptation (pour le développeur)
1. `/pro` affiche les rendez-vous du professionnel connecté seulement (test « A ne voit rien de B »), pour la période affichée.
2. Le choix « Jour / Semaine / Mois » est visible en haut, sans défiler, à 360 × 640 et 1280 × 720, `fr` et `ar` ; chacun est un lien qui marche sans JavaScript ; celui en cours a `aria-current="true"`.
3. Première ouverture sans choix enregistré : Jour à 360 px de large, Semaine à 1280 px. Après un choix avec le sélecteur, une nouvelle ouverture sur **le même appareil** montre cet affichage ; ouvrir un jour depuis le mois ne change pas le choix enregistré. L'ouverture montre toujours la période d'aujourd'hui.
4. Précédent / suivant changent d'un jour, d'une semaine (lundi à dimanche) ou d'un mois ; « Aujourd'hui » ramène à la période d'aujourd'hui ; le focus reste sur le bouton appuyé et le titre de la période est annoncé. Noms des boutons : `proAgenda.prev.*`, `proAgenda.next.*`, `proAgenda.goToToday`.
5. Semaine à 1280 px : grille 7 colonnes, chaque rendez-vous à sa place et à sa hauteur ; un rendez-vous de 15 min fait au moins 24 px de haut ; deux rendez-vous à la même heure ne se cachent pas. Sous 48 em de contenu (téléphone, 200 %) : semaine en liste, jours vides sur une ligne.
6. Mois : chaque jour du mois est un lien vers Jour à cette date, avec le nombre de rendez-vous non annulés ; à 360 px, chaque case fait au moins 48 × 48 px ; à 320 px ou à 200 %, le mois est en liste.
7. Chaque statut a son mot et son icône dans les trois affichages (mot court « Annulé » dans la grille) ; aucune information portée par la couleur seule. Dans la grille, le mot n'est écrit que dans les blocs de 3 lignes ; dans les blocs de 1 ou 2 lignes, l'icône du statut est en tête de la ligne 1, et le statut reste dans l'infobulle et dans le nom lu par le lecteur d'écran.
7 bis. Grille, `fr` et `ar`, trois thèmes, à 1280 px : avec l'heure à 4 em, un bloc de 40 min a 1 ligne, de 45 et 50 min 2 lignes (statut + heure ; mode + nom), de 60 min 3 lignes ; avec l'heure à 8 em, 20 min → 1 ligne, 25 min → 2, 30 min → 3. Aucune ligne n'est coupée ni rognée en hauteur (le bas de la dernière ligne reste dans le bloc). Le nom lu de chaque bloc est le même quel que soit son nombre de lignes (`proAgenda.appointmentLabelWithDay`, statut compris).
8. Une réservation faite depuis un autre navigateur apparaît en 30 s au plus sans recharger : avec « Nouveau » si elle est dans la période affichée, sinon par l'encadré `proAgenda.newAppointmentBanner` avec « Voir ce jour » ; `proAgenda.newAppointmentAnnounce` est annoncé ; focus et défilement ne bougent pas.
9. « Votre lien de réservation » visible sans défiler dans les trois affichages ; à contour s'il existe un rendez-vous aujourd'hui ou plus tard (aucun autre bouton plein) ; plein et seul si l'agenda est vide ; sans créneaux ni rendez-vous, « Indiquer vos créneaux » plein et le lien à contour.
10. Période vide : `proAgenda.emptyDay` / `emptyWeek` / `emptyMonth` ; « Prochain rendez-vous » et « Voir ce jour » seulement s'il y en a un plus tard.
11. Aucune mention « heure du Maroc » ni « GMT ».
12. Hors ligne : le contenu reste, `proAgenda.offline` et l'heure de la dernière mise à jour s'affichent ; changer de période hors ligne affiche `proAgenda.periodLoadFailed` et « Réessayer », le haut reste utilisable.
13. Au clavier : Tab atteint le menu, le lien, les trois affichages, Aujourd'hui, les flèches puis chaque rendez-vous ou case ; Entrée ouvre ; focus visible.
14. À 320 px et à 200 %, `fr` et `ar`, trois thèmes, trois affichages : aucun texte coupé (hors noms des blocs de la grille, qui ne s'affichent pas à 200 % puisque la semaine est en liste), aucun défilement horizontal.
15. axe sans violation critique ou sérieuse, trois thèmes, `fr` et `ar`, dans les trois affichages, avec des rendez-vous et dans les deux états vides.

## 10. Textes (pour relecture par le PO ; arabe à faire relire par un locuteur natif)

Textes de la version 1, inchangés : `proAgenda.title`, `proAgenda.openLink`, `proAgenda.today`, `proAgenda.tomorrowDay`, `proAgenda.dayCount`, `proAgenda.timeRange`, `proAgenda.status.*`, `proAgenda.past`, `proAgenda.new`, `proAgenda.newAppointmentAnnounce`, `proAgenda.newAppointmentsAnnounce`, `proAgenda.empty`, `proAgenda.linkHint`, `proAgenda.noSlots.*`, `proAgenda.offline`, `proAgenda.updateFailed`, `proAgenda.lastUpdate`, `proAgenda.loadFailed`, `proNav.*`, `proSpace.signOut`, `proSpace.homeLink`.

| Clé | Français | Arabe |
|---|---|---|
| `proAgenda.title` | Votre agenda | جدول مواعيدكم |
| `proAgenda.openLink` | Votre lien de réservation | رابط الحجز الخاص بكم |
| `proAgenda.today` | Aujourd'hui | اليوم |
| `proAgenda.tomorrowDay` | Demain, {jour} | غدًا، {jour} |
| `proAgenda.dayCount` | {n, plural, one {# rendez-vous} other {# rendez-vous}} | {n, plural, one {موعد واحد} two {موعدان} few {# مواعيد} many {# موعدًا} other {# موعد}} |
| `proAgenda.timeRange` | {début} – {fin} | {début} – {fin} |
| `proAgenda.status.booked` | Réservé | محجوز |
| `proAgenda.status.confirmed` | Confirmé | مؤكَّد |
| `proAgenda.status.cancelledByClient` | Annulé par le client | ألغاه الزبون |
| `proAgenda.status.cancelledByPro` | Annulé par vous | ألغيتموه |
| `proAgenda.past` | Passé | انتهى |
| `proAgenda.new` | Nouveau | جديد |
| `proAgenda.newAppointmentAnnounce` | Nouveau rendez-vous : {client}, {jour} à {heure}. | موعد جديد: {client}، {jour} على الساعة {heure}. |
| `proAgenda.newAppointmentsAnnounce` | {n} nouveaux rendez-vous. | {n} مواعيد جديدة. |
| `proAgenda.empty` | Aucun rendez-vous pour le moment. | لا توجد مواعيد حاليًا. |
| `proAgenda.linkHint` | Envoyez votre lien à vos clients : ils choisiront leur créneau, sans rien installer. | أرسلوا رابطكم إلى زبائنكم: سيختارون موعدهم دون تثبيت أي شيء. |
| `proAgenda.noSlots.title` | Vous n'avez pas encore de créneaux. | لم تحدّدوا أوقاتكم بعد. |
| `proAgenda.noSlots.text` | Vos clients ne peuvent pas encore réserver. Indiquez vos jours et vos heures. | لا يمكن لزبائنكم الحجز بعد. حدّدوا أيامكم وساعاتكم. |
| `proAgenda.noSlots.action` | Indiquer vos créneaux | تحديد أوقاتكم |
| `proAgenda.offline` | Vous semblez hors ligne. L'agenda sera mis à jour au retour du réseau. | يبدو أنكم غير متصلين بالإنترنت. سيتم تحديث جدول المواعيد عند عودة الاتصال. |
| `proAgenda.updateFailed` | L'agenda n'a pas pu être mis à jour. Nouvel essai dans un instant. | تعذّر تحديث جدول المواعيد. ستتم إعادة المحاولة بعد قليل. |
| `proAgenda.lastUpdate` | Dernière mise à jour : {heure} | آخر تحديث: {heure} |
| `proAgenda.loadFailed` | Votre agenda n'a pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض جدول مواعيدكم. أعيدوا المحاولة بعد قليل. |
| `proNav.agenda` / `proNav.clients` / `proNav.link` / `proNav.settings` | Agenda / Clients / Votre lien / Réglages | جدول المواعيد / الزبائن / رابطكم / الإعدادات |
| `proNav.label` / `proNav.menu` | Menu principal / Menu | القائمة الرئيسية / القائمة |

**Nouvelles clés (version 2)**

| Clé | Français | Arabe |
|---|---|---|
| `proAgenda.view.label` | Affichage de l'agenda | طريقة عرض جدول المواعيد |
| `proAgenda.view.day` | Jour | يوم |
| `proAgenda.view.week` | Semaine | أسبوع |
| `proAgenda.view.month` | Mois | شهر |
| `proAgenda.goToToday` | Aujourd'hui | اليوم |
| `proAgenda.prev.day` | Jour précédent | اليوم السابق |
| `proAgenda.next.day` | Jour suivant | اليوم التالي |
| `proAgenda.prev.week` | Semaine précédente | الأسبوع السابق |
| `proAgenda.next.week` | Semaine suivante | الأسبوع التالي |
| `proAgenda.prev.month` | Mois précédent | الشهر السابق |
| `proAgenda.next.month` | Mois suivant | الشهر التالي |
| `proAgenda.weekRange` | {début} – {fin} *(ex. « 14 – 20 décembre 2026 » ; « 28 décembre 2026 – 3 janvier 2027 »)* | {début} – {fin} *(« 14 – 20 دجنبر 2026 »)* |
| `proAgenda.monthTitle` | {mois} {année} *(« Décembre 2026 »)* | {mois} {année} *(« دجنبر 2026 »)* |
| `proAgenda.emptyDay` | Aucun rendez-vous ce jour-là. | لا توجد مواعيد في هذا اليوم. |
| `proAgenda.emptyWeek` | Aucun rendez-vous cette semaine. | لا توجد مواعيد في هذا الأسبوع. |
| `proAgenda.emptyMonth` | Aucun rendez-vous ce mois-ci. | لا توجد مواعيد في هذا الشهر. |
| `proAgenda.noAppointmentShort` | Aucun rendez-vous | لا مواعيد |
| `proAgenda.nextAppointment` | Prochain rendez-vous : {jour} à {heure} | الموعد القادم: {jour} على الساعة {heure} |
| `proAgenda.showDay` | Voir ce jour | عرض هذا اليوم |
| `proAgenda.newAppointmentBanner` | *(même texte que `newAppointmentAnnounce`, suivi du lien `showDay`)* | *(idem)* |
| `proAgenda.status.cancelledShort` | Annulé | ملغى |
| `proAgenda.appointmentLabel` | {début} à {fin}, {client}, {mode}, {statut} | {début} إلى {fin}، {client}، {mode}، {statut} |
| `proAgenda.appointmentLabelWithDay` | {jour}, {début} à {fin}, {client}, {mode}, {statut} | {jour}، {début} إلى {fin}، {client}، {mode}، {statut} |
| `proAgenda.monthDayLabel` | {jour}, {n, plural, =0 {aucun rendez-vous} one {# rendez-vous} other {# rendez-vous}} | {jour}، {n, plural, =0 {لا مواعيد} one {موعد واحد} two {موعدان} few {# مواعيد} many {# موعدًا} other {# موعد}} |
| `proAgenda.monthCountHint` | Le chiffre sous la date : le nombre de rendez-vous du jour. Touchez un jour pour le voir. | الرقم تحت التاريخ: عدد مواعيد ذلك اليوم. المسوا يومًا لعرضه. |
| `proAgenda.periodLoadFailed` | Cette période n'a pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض هذه الفترة. أعيدوا المحاولة بعد قليل. |
| `proAgenda.retry` *(reprend le « Réessayer » commun s'il existe)* | Réessayer | إعادة المحاولة |

Jours, mois et dates (« lun. », « mardi 15 décembre », « دجنبر », « ن ث ر خ ج س ح ») : formatés par la langue (`fr-MA`, `ar-MA`), pas par des clés. Mots « Visio » / « Sur place » : clés déjà fixées pour C1.

## 11. Points pour l'équipe
- **PO — mémoire du choix** : par appareil (proposition) ou par compte ? Par appareil respecte « jour sur téléphone, semaine sur ordinateur » (décision 40). Par défaut : par appareil.
- **PO — jours passés** : la version 1 ne montrait rien avant aujourd'hui (historique dans la fiche client). Avec les flèches, je propose de laisser voir les jours, semaines et mois passés (mêmes données, en « Passé »). À confirmer.
- **PO — encadré « nouveau » hors période** et « Prochain rendez-vous / Voir ce jour » : de la navigation seulement, pas une fonction nouvelle ; à confirmer dans le périmètre.
- **PO — « Annulé » court dans la grille** : le détail (par le client, par vous) reste dans le nom lu et en Jour.
- **Architecte — mémoire et premier rendu** : le serveur doit rendre le bon affichage sans clignotement. Proposition : un cookie par appareil (`agendaView`) écrit au choix du sélecteur ; sans cookie, le serveur ne connaît pas la largeur : soit l'indice « mobile » du navigateur (`Sec-CH-UA-Mobile`), soit un rendu en CSS des deux (Jour sous 48 em, Semaine au-dessus). À trancher.
- **Architecte — adresse** : `?view=day|week|month&date=AAAA-MM-JJ` (identifiants en anglais) ; navigation côté client avec mise à jour de l'adresse, et liens qui marchent sans JavaScript.
- **Architecte — données** : une requête par période (jour, semaine, mois) ; pour le mois, seulement les nombres par jour ; « prochain rendez-vous après la période » ; plages de la semaine pour borner la grille. Rendez-vous qui se chevauchent : seulement un annulé et un actif en principe ; prévoir le partage de largeur pour deux ou plus.
- **Architecte** : « Nouveau » depuis la dernière visite (point de la version 1, toujours ouvert). Par défaut : seulement pendant que la page est ouverte.
- **Notification sur le téléphone** : ticket 024 ; **statut des rappels** : ticket 021-f (sur P6). Rien ici.
- **Taille du ticket 016** : avec trois affichages, il passe de M à L ; l'architecte peut le découper (par exemple 016 Jour + sélecteur, 016-b Semaine, 016-c Mois).

## 12. Ce qui n'a pas pu être vérifié
- Rendu sur un vrai téléphone et dans l'appli Android, police système au maximum, mode sombre forcé.
- Contrastes mesurés à l'outil (les valeurs de la partie 8 sont calculées à la main pour les nouvelles combinaisons).
- Comportement de la mise à jour automatique en arrière-plan sur Android.
- Textes arabes, formes du pluriel, lettres des jours et nom du mois « دجنبر » non relus par un locuteur natif.

## Historique
- 2026-12-15 — création (designer).
- 2026-12-15 — version 2 (designer) : agenda en trois affichages Jour, Semaine, Mois (décision 40) ; sélecteur en haut, « Aujourd'hui », précédent / suivant ; ouverture en Jour sur téléphone et en Semaine sur ordinateur, puis dernier affichage choisi ; semaine en grille sur ordinateur et en liste sur téléphone ; mois avec un nombre par jour ; états vides par affichage ; encadré « nouveau » hors période ; nouvelles clés de texte.
- 2026-12-16 — précision (designer, question de la QA du ticket 016-b) : nombre de lignes d'un bloc de la grille selon sa durée (1, 2 ou 3 ; partie 2.4), pour que les séances de 31 à 59 min ne coupent plus la ligne du statut ; dans les blocs de 1 ou 2 lignes, l'icône du statut passe en tête de la ligne de l'heure et le mot n'est plus écrit (infobulle et nom lu inchangés) ; la hauteur d'heure reste 4 em (8 em seulement sous 30 min). Critères 7 et 7 bis, partie 9. Ne change pas ce que le porteur a validé.
