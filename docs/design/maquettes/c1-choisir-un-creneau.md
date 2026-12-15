# Maquette — C1 Choisir un créneau (ticket 014)

*Version 1 du 2026-12-15, rédigée par le designer. Statut : **à valider par le porteur**. Textes : à relire par le product-owner ; **l'arabe est à faire relire par un locuteur natif**.*
*Planche : `c1-choisir-un-creneau.html`. Sources : ticket 014 (CA1 à CA10) ; décisions 19, 20.4, 25, 26 ; `architecture.md` 6.1, 7.1, 10, 11 ; `themes.md` partie 5 ; `principes.md` parties 2, 3, 4, 5, 6, 7 ter.*

---

## 1. Problème
Le client a reçu un lien sur WhatsApp ou Instagram. Il l'ouvre sur son téléphone, souvent dans le navigateur intégré de l'appli, parfois sur un réseau faible. Il veut **vérifier qu'il est chez le bon professionnel**, **trouver une heure qui lui va** et savoir **si c'est en visio ou sur place**, sans compte, sans rien installer, en quelques secondes.

## 2. Proposition
De haut en bas, une seule colonne sur téléphone :
1. **Le professionnel** : pastille d'initiales, nom, métier (s'il l'a donné). Au bout de la ligne, le lien de langue (« العربية » / « Français »).
2. **« Choisissez un créneau »** et la durée : « Rendez-vous de 60 min ».
3. **Une bande de jours** qui commence **aujourd'hui** et va jusqu'à 30 jours (horizon fixé par le PO) : chaque case montre le jour abrégé et le numéro. Les jours avec des heures libres ont un point ; les jours sans heure libre sont en pointillés, plus pâles, et ne réagissent pas. On la fait glisser du doigt ; deux boutons flèches « Jours précédents » / « Jours suivants » font la même chose (exception admise par `principes.md` partie 2 : la case suivante est toujours visible en partie). Au-dessus, le mois du jour choisi.
4. **Le premier jour qui a des heures libres est déjà choisi** : le client voit des heures sans rien toucher.
5. **Les heures du jour choisi**, sous le titre du jour (« Mercredi 16 décembre ») et une petite mention, dite **une seule fois** : « Heures du Maroc (GMT) ». Les heures sont rangées sous « Matin », « Après-midi », « Soir ». Chaque heure est une case avec **l'heure en gras** et, dessous, **le mode en mot avec son icône** (caméra « Visio », repère « Sur place »).
6. **Un appui sur une heure ouvre directement « Vos coordonnées » (C2)** avec ce créneau. Pas de bouton « Continuer » (question 1 au porteur).
7. En bas : « Rendez-vous gérés avec Rendo » et « Confidentialité » (le lien arrive avec le ticket 037 ; « Mes rendez-vous » s'ajoutera au ticket 027-z, `principes.md` 7 ter).

Sur **ordinateur** : deux colonnes, le professionnel dans une carte au début de la ligne (à gauche en français, à droite en arabe), les jours et les heures à côté ; les heures en 4 colonnes.

## 3. Justification
- **Un écran, une action** (règle 3) : la seule chose à faire est choisir une heure. Les heures sont donc les seuls éléments qui « appellent » ; il n'y a pas de bouton plein sur l'écran normal.
- **Un geste de moins** : choisir l'heure *est* l'action. Ajouter « Continuer » demanderait un appui de plus à chaque client. Une erreur d'appui se rattrape d'un geste sur C2 (« Changer »).
- **Sans JavaScript** (CA7) : jours et heures sont de simples liens rendus par le serveur ; la page marche avant la fin du chargement, utile sur réseau faible et dans les navigateurs d'Instagram et de WhatsApp.
- **Le mode sous chaque heure** (décision 20.4, CA4) : pas d'étape de choix en plus ; un mot et une icône, jamais la couleur seule. Le mode est écrit même quand toutes les heures ont le même, pour que le client ne se trompe jamais.
- **Heures du Maroc** (décisions 25 et 26) : une seule heure, celle du Maroc, une seule mention discrète près du titre du jour, pas de bandeau. Forme « 9 h 00 » en français et « 09:00 » en arabe (CA10).
- **Bande de jours plutôt que semaine de 7 cases** : sept cases de 48 px ne tiennent pas sur un téléphone de 360 px (il faudrait 372 px au moins, marges comprises). La bande garde des cases de 56 × 72 px, faciles à toucher.
- **« Matin, Après-midi, Soir »** : avec des rendez-vous de 15 minutes, un jour compte jusqu'à 50 heures ; les trois titres aident à les parcourir, sans rien cacher.
- **Pas de photo, pas d'image** : page légère (budget de 180 Ko de scripts et 2,5 s d'affichage, ticket 014 CA6) ; initiales comme partout.

## 4. Action principale (une seule)
**Choisir une heure** (une case d'heure = un lien vers C2). Secondaires : choix du jour, flèches de la bande, lien de langue, liens du bas.
Exception : si les créneaux n'ont pas pu s'afficher, « Réessayer » (bouton plein) devient la seule action.

## 5. Règles d'affichage
| Règle | Détail |
|---|---|
| Premier affichage | Jour choisi = premier jour qui a au moins une heure libre ; la bande s'ouvre sur lui. |
| Début et fin de la bande | Aujourd'hui (date du Maroc) jusqu'au dernier jour de l'horizon (30 jours). « Jours précédents » est grisé au début, « Jours suivants » à la fin. |
| Jour sans heure libre | Case en pointillés, texte pâle, non cliquable (`aria-disabled`), annoncé « aucun créneau libre ». Point masqué. Pas de couleur seule : bord, texte et comportement changent. |
| Jour choisi | Case pleine de la couleur du thème, texte blanc ; `aria-current="date"`. |
| Mois | Celui du jour choisi (« Décembre 2026 » ; « دجنبر 2026 »). |
| Périodes | Matin : avant 12 h ; Après-midi : de 12 h à avant 18 h ; Soir : 18 h et après. Une période vide n'a pas de titre. |
| Heures | « 9 h 00 » (fr), « 09:00 » (ar), toujours avec les minutes, sur 24 heures. |
| Mention de l'heure | `booking.chooseSlot.timeZoneNote`, une seule fois, à côté du titre du jour ; jamais sur une case d'heure. Écrite seulement si le fuseau du professionnel est `Africa/Casablanca` ou `Africa/El_Aaiun` (CA10). |
| Durée | Celle du professionnel (P3). |
| Métier absent | La ligne du métier disparaît ; rien d'autre ne bouge. |
| Initiales | Deux premières lettres des deux premiers mots du nom affiché ; une seule lettre si un seul mot. En arabe, les deux lettres séparées d'une espace (comme `elements-de-base.md`). |

## 6. États
| État | Ce qu'on voit | Planche |
|---|---|---|
| Normal, modes mêlés | Jours, heures sous trois titres, mode sous chaque heure | 1a, 1b, 2a |
| Un seul mode, peu de jours | Jours en pointillés, mode toujours écrit | 1c |
| Bande glissée | « Jours précédents » actif | 2b |
| Chargement (changement de jour avec JavaScript) | Titre du jour à jour, cases d'heures en squelette ; « Chargement… » lu ; seulement si la réponse tarde plus de 300 ms | 3a |
| Premier jour libre lointain | Bande ouverte sur ce jour, jours précédents en pointillés | 3b |
| Aucun créneau libre (30 jours) ou professionnel sans plage | Encadré d'information `booking.chooseSlot.noSlot` ; ni bande ni heures | 3c |
| Créneau pris entre-temps (retour de C2) | Encadré d'erreur en haut, lu (`role="alert"`, focus sur l'encadré) ; même jour choisi ; l'heure prise a disparu | 3d |
| Hors ligne | Encadré gris `common.offline` quand un appui échoue ; le reste reste visible | 3e |
| Erreur du serveur | Encadré d'erreur + « Réessayer » (bouton plein) | 3f |
| Nom et métier très longs, nom arabe sur page française | Passent à la ligne, jamais « … » ; `dir="auto"` | 3g |
| 50 heures le même jour | Tout est affiché, en colonnes, sous les trois titres | 3h |
| Police à 200 % | Bande de jours plus haute, heures sur une colonne, pastille masquée sous 20 em | 4a |
| 320 px, arabe | Quatre jours et demi visibles ; rien ne déborde | 4b |
| Lien inconnu | Page « introuvable » du ticket 032-b (identité du produit) | (maquette `page-introuvable.html`) |

## 7. Clavier et lecteur d'écran
- Ordre : lien de langue → titre → durée → « Jours précédents » → jours (dans l'ordre de la bande) → « Jours suivants » → titre du jour et mention de l'heure → heures, période par période → liens du bas.
- Titres : un seul `h1`, « Choisissez un créneau », sur téléphone comme sur ordinateur ; le nom du professionnel est un texte fort dans l'en-tête (ou la carte sur ordinateur) ; `h2` = le jour choisi ; `h3` = Matin, Après-midi, Soir. Titre de l'onglet : « {nom} · Prendre rendez-vous ».
- La bande est une liste (`<ul>`) de liens ; chaque jour a un nom complet : « mercredi 16 décembre » ; jour sans heure : « dimanche 20 décembre, aucun créneau libre » (élément non focalisable). Le jour choisi porte `aria-current="date"`.
- Chaque heure est un lien dont le nom complet est « 9 h 00, visio » / « 09:00، فيديو » ; les icônes sont décoratives.
- Quand un jour est choisi avec JavaScript : le focus reste sur la case du jour ; une zone `role="status"` annonce « Mercredi 16 décembre : 8 créneaux libres. » (`booking.chooseSlot.dayAnnounce`).
- « Créneau pris » : encadré `role="alert"`, qui reçoit le focus à l'arrivée.
- Langue de la page : `lang` et `dir` sur `html` ; le lien de langue porte `lang` et `hreflang`.

## 8. Thèmes, mode sombre, police, petit écran
- **Thème du professionnel** (`themes.md` partie 5) : Argile (1a, 1b, 2a, 3), Nuit et safran (2b, 4a), Encre (1c). Mêmes places ; seuls couleurs, police et arrondis changent. En Argile, les cases d'heure sont des pilules ; en Encre, des rectangles à 6 px.
- **Contrastes** : bord des cases d'heure et de jour = `--color-border-input` (3,1 à 3,5:1) ; texte du mode = `--color-text-muted` (6,6:1 au moins sur blanc) ; jour choisi : texte blanc sur la couleur du thème (6,3:1 à 18:1). Les jours sans heure (texte « désactivé », 4:1 au moins) n'ont pas de seuil obligatoire mais restent lisibles.
- **Mode sombre du téléphone** : `color-scheme: light` (pas de thème sombre en V1). À vérifier sur l'appareil : si le navigateur assombrit la page, la case du jour choisi doit rester distincte (non vérifié).
- **Police à 200 %** : tailles en `em` ; la bande garde des cases qui grandissent ; heures sur une colonne ; la pastille d'initiales est masquée quand l'en-tête fait moins de 20 em.
- **320 px** : la page ne défile jamais de côté ; seule la bande glisse.

## 9. Critères d'acceptation (pour le développeur)
1. `/{slug}` affiche nom, métier (s'il existe), durée, la bande de jours et les heures du premier jour libre, **sans attendre le JavaScript** (rendu serveur ; vérifié JavaScript coupé : choisir un autre jour puis une heure mène à C2).
2. La bande commence au jour du Maroc d'aujourd'hui et finit au dernier jour de l'horizon (30 jours) ; navigateur réglé sur `Europe/Paris` à 23 h 30 heure de Paris (22 h 30 au Maroc) : la bande commence au jour du Maroc et les heures sont identiques à celles d'un navigateur réglé sur `Africa/Casablanca`.
3. Le jour choisi à l'ouverture est le premier jour qui a au moins une heure libre.
4. Un jour sans heure libre n'est pas un lien, porte `aria-disabled="true"` et un nom qui contient `booking.chooseSlot.dayUnavailable`.
5. Chaque case d'heure affiche l'heure (« 9 h 00 » / « 09:00 ») et le mode en mot (`booking.chooseSlot.mode.video` ou `.inPerson`) avec son icône ; son nom accessible contient les deux.
6. `booking.chooseSlot.timeZoneNote` apparaît exactement une fois dans la page, et jamais si le fuseau du professionnel n'est pas `Africa/Casablanca` ni `Africa/El_Aaiun`.
7. Un appui sur une heure ouvre C2 avec ce créneau et son mode, en un seul geste.
8. Retour de C2 avec « créneau pris » : le même jour est choisi, l'heure prise n'est plus proposée, `booking.error.slotTaken` est affiché en `role="alert"` et reçoit le focus.
9. Aucun créneau libre sur 30 jours, ou professionnel sans plage : `booking.chooseSlot.noSlot` avec le nom du professionnel ; ni bande ni heure.
10. Toutes les cases (jour, heure, flèches, liens) mesurent au moins 48 × 48 px ; 8 px d'écart entre deux cases.
11. À 320 px et police à 200 %, `fr` et `ar`, dans les trois thèmes : aucun défilement horizontal de la page (seule la bande glisse), aucun texte coupé, toutes les heures atteignables.
12. Au clavier seul : on atteint chaque jour libre et chaque heure dans l'ordre de lecture (de droite à gauche en arabe) ; focus visible ; les flèches de la bande déplacent la bande et gardent le focus sur la flèche.
13. axe sans violation critique ou sérieuse dans les trois thèmes, `fr` et `ar`.
14. Une seule famille de police téléchargée ; budget de performance du ticket 014 (CA6) tenu dans les trois thèmes.

## 10. Textes (pour relecture par le PO ; arabe à faire relire par un locuteur natif)

| Clé | Français | Arabe |
|---|---|---|
| `booking.chooseSlot.title` | Choisissez un créneau | اختاروا موعدًا |
| `booking.chooseSlot.pageTitle` *(titre de l'onglet)* | {nom} · Prendre rendez-vous | {nom} · حجز موعد |
| `booking.chooseSlot.duration` | Rendez-vous de {minutes} min | موعد مدته {minutes} دقيقة |
| `booking.chooseSlot.daysLabel` *(lu seulement)* | Jours | الأيام |
| `booking.chooseSlot.previousDays` *(lu seulement)* | Jours précédents | الأيام السابقة |
| `booking.chooseSlot.nextDays` *(lu seulement)* | Jours suivants | الأيام التالية |
| `booking.chooseSlot.dayUnavailable` *(lu seulement, ajouté au nom du jour)* | aucun créneau libre | لا يوجد موعد متاح |
| `booking.chooseSlot.timeZoneNote` | Heures du Maroc (GMT) | بتوقيت المغرب (GMT) |
| `booking.chooseSlot.period.morning` | Matin | صباحًا |
| `booking.chooseSlot.period.afternoon` | Après-midi | بعد الظهر |
| `booking.chooseSlot.period.evening` | Soir | مساءً |
| `booking.chooseSlot.mode.video` | Visio | فيديو |
| `booking.chooseSlot.mode.inPerson` | Sur place | حضوريًا |
| `booking.chooseSlot.dayAnnounce` *(lu seulement)* | {jour} : {n} créneaux libres. | {jour}: {n} مواعيد متاحة. |
| `booking.chooseSlot.noSlot` | {nom} n'a aucun créneau libre pour le moment. Revenez dans quelques jours. | لا توجد لدى {nom} مواعيد متاحة حاليًا. عودوا بعد بضعة أيام. |
| `booking.chooseSlot.loadFailed` | Les créneaux n'ont pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض المواعيد. أعيدوا المحاولة بعد قليل. |
| `booking.error.slotTaken` | Ce créneau vient d'être pris. Choisissez-en un autre. | تم حجز هذا الموعد للتو. اختاروا موعدًا آخر. |
| `booking.footer.poweredBy` | Rendez-vous gérés avec Rendo | تُدار المواعيد عبر روندو |
| `common.privacy` | Confidentialité | الخصوصية |
| `common.offline` | *(existant)* | *(existant)* |
| `common.retry` | *(existant)* | *(existant)* |
| `common.loading` | *(existant)* | *(existant)* |

Jours abrégés dans les cases : français « lun. mar. mer. jeu. ven. sam. dim. » ; arabe « اثنين، ثلاثاء، أربعاء، خميس، جمعة، سبت، أحد » (sans article, pour tenir dans la case ; **à confirmer par le relecteur natif**). Mois : noms en usage au Maroc (`principes.md` 3.2). `{n}` en arabe suit les règles du pluriel (un, deux, de 3 à 10, 11 et plus) : message au format ICU.

## 11. Points pour l'équipe
- **Titre de l'onglet** : « {nom} · Prendre rendez-vous » / « {nom} · حجز موعد » (`booking.chooseSlot.pageTitle`, même texte que le titre de l'aperçu du lien, ticket 017).
- **Signature « Rendez-vous gérés avec Rendo »** : discrète, utile au bouche-à-oreille ; sans lien vers la page de présentation pour ne pas faire sortir le client du parcours (à confirmer par le PO).
- **Mention « (GMT) »** : la fiche 014 note que « (GMT) » n'était pas repris ; la décision 26 du porteur (« Heure du Maroc (GMT) ») est plus récente et l'emporte. Le texte du tableau des textes exacts du ticket 014 (« Heures du Maroc (GMT) ») est donc juste.
- **Annonce lue au changement de jour** : clé nouvelle, à ajouter au ticket.

## 12. Ce qui n'a pas pu être vérifié
- Rendu dans le navigateur intégré de WhatsApp et d'Instagram, sur un vrai téléphone, police système au maximum, mode sombre forcé.
- Le glissement de la bande au doigt (simulé ici par un défilement).
- Textes arabes et abréviations des jours non relus par un locuteur natif.

## Historique
- 2026-12-15 — création (designer).
