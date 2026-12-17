# Maquette — C5 Visio : entrée, salle à deux, erreurs (tickets 022-c, 022-e) et boutons « Rejoindre la visio » (ticket 022-d)

*Version 1 du 2026-12-17, rédigée par le designer. Statut : **validée par le porteur le 2026-12-17** (décision 46, « oui pour tout » : les cinq propositions de la partie 10 sont retenues). Textes : **fixés par le product-owner le 2026-12-17** (`docs/revues/2026-12-17-maquette-c5-visio-po.md`, partie 3, qui l'emporte sur la partie 9 ci-dessous) ; l'arabe est à faire relire par un locuteur natif.*
*Planche : `c5-visio.html`. Sources : tickets 022 (fiche parent), 022-b (fenêtre, refus, 2 participants, nom affiché), 022-c, 022-d, 022-e ; 021-b (expiration du lien `JOIN_VIDEO` = fin de la fenêtre) ; `architecture.md` 6.1 (fenêtre : 15 min avant, 30 min après la fin), 7.1 (C5, C4 ; « un geste »), 7.2 (P6), 8.1 (bouton du rappel), 8.2 (réseau mobile instable, 540p, couper la caméra, « Réessayer ») ; ADR 003 (entrée avec aperçu et « Entrer », salle à deux tuiles, trois boutons, jamais d'enregistrement) ; décisions 16.5, 25, 26, 45 ; `principes.md` 1, 3, 4, 5, 6, 7 ; `themes.md` 4, 5 (entrée au thème du professionnel, salle sombre et commune) ; maquettes C4 et P6 de l'étape 5 (zones jaunes réservées) ; `messages-whatsapp.md` 3.2 (rappel visio, bouton « Rejoindre la visio » / « الانضمام إلى الفيديو »).*

---

## 1. Problème
Le jour du rendez-vous, le client (surtout sur téléphone, parfois à l'étranger, souvent sur réseau mobile) doit se retrouver face au professionnel **depuis le bouton de son rappel WhatsApp**, sans compte, sans rien installer, sans se perdre dans une autorisation de caméra. Le professionnel (surtout sur ordinateur, parfois dans l'appli) doit entrer depuis son rendez-vous. Pendant la séance, il ne faut que l'essentiel : se voir, s'entendre, couper le micro ou la caméra, partir. Et quand quelque chose ne va pas (réseau faible, navigateur intégré d'Instagram, caméra refusée, trop tôt, lien périmé), chacun doit comprendre **quoi faire**.

## 2. Proposition

### 2.1 Le chemin (planche 0)
1. Rappel WhatsApp (modèle `rappel_visio`, textes de l'étape 5) → appui sur **« Rejoindre la visio »** → l'écran d'entrée s'ouvre (`/visio/{jeton}`).
2. La demande d'accès à la caméra et au micro **part toute seule à l'arrivée**, une seule fois pour les deux, avec l'explication affichée en même temps (question 1).
3. **« Entrer dans la visio »** → la salle.
Trois appuis, dont un imposé par le navigateur. Professionnel : agenda → P6 → « Rejoindre la visio » → entrée → « Entrer dans la visio ».

### 2.2 L'écran d'entrée (planches 1a à 1f, 3a, 3c) — thème du professionnel
- Client : en-tête du professionnel (initiales, nom, métier, lien de langue) comme C1 à C4 ; titre **« Votre visio »** ; jour et heure avec « (heure du Maroc, GMT) ».
- Professionnel : sans menu, lien **« Retour au rendez-vous »** en haut ; titre **« Visio avec {client} »** ; jour, heure de début et de fin, sans mention de fuseau.
- **Aperçu de sa propre caméra** (en miroir), étiquette « Vous » avec un petit indicateur de niveau du micro (décoratif).
- Deux boutons bascule **Micro** et **Caméra** (couper avant d'entrer) : coupé = fond gris clair, icône barrée **et** mot changé (« Micro coupé », « Caméra coupée »).
- **Une seule action principale : « Entrer dans la visio »** ; dessous, « Rien n'est enregistré. » (fait d'architecture, rassure).
- **Aucun champ** : le nom montré à l'autre est celui de la réservation (client) ou le nom affiché du professionnel (022-b, CA3).
- Téléphone : bouton en bas, pleine largeur. Ordinateur : aperçu à gauche (16:9), panneau à droite (inversé en arabe).

### 2.3 La salle (planches 2a à 2d, 3b) — sombre, commune à tous
- L'image de l'autre occupe l'écran, **entière** (`object-fit: contain`) : jamais coupée, un prof peut montrer une feuille ; bandes noires si les formats diffèrent (téléphone tenu droit contre ordinateur en largeur).
- Sa propre image en petit dans le coin haut de fin (téléphone) ou bas de fin (ordinateur), en miroir.
- Étiquette du nom en bas de début de l'image, sur fond noir à 72 % ; icône « micro barré » quand l'autre a coupé son micro.
- Caméra de l'autre coupée : initiales dans un rond et « Caméra coupée » ; le son continue.
- En bas : **trois boutons ronds de 56 px avec leur mot** : « Micro », « Caméra », « Raccrocher ». Ordre de lecture : micro, caméra, raccrocher (inversé en arabe). Téléphone en largeur : en colonne sur le côté de fin.
- Seul dans la salle : sa propre image en grand et « En attente de {nom}. Restez sur cette page : la visio commence dès son arrivée. »
- Aucun son à l'arrivée de l'autre ; annonce au lecteur d'écran (« {nom} a rejoint la visio. »).
- **Raccrocher sans confirmation** (question 5) → page « Vous avez quitté la visio » avec « Revenir dans la visio » (à contour) tant que la visio est ouverte ; professionnel : « Retour au rendez-vous » (plein) en plus.
- Rien d'autre : ni discussion écrite, ni partage d'écran, ni enregistrement, ni minuteur.

### 2.4 Erreurs et cas limites (planches 1d à 1f, 4a à 4k) — ticket 022-e sauf mention
| Cas | Où | Ce qu'on voit | Action principale |
|---|---|---|---|
| Caméra refusée, micro accepté (022-c, CA4) | entrée, thème | `video.error.cameraDenied` + comment autoriser | **Entrer sans caméra** ; « Réessayer » à contour |
| Micro et caméra refusés (022-c) | entrée, thème | `video.error.permissionsDenied` + comment autoriser | **Réessayer** ; lien « Entrer quand même » |
| Caméra ou micro occupé, absent (022-c) | entrée, thème | `video.error.deviceUnavailable` | **Réessayer** |
| Connexion faible (la sienne) | salle | bandeau `video.network.weak`, conseil de couper la caméra | — (bouton Caméra juste dessous) |
| Connexion faible (l'autre) | salle | bandeau `video.network.weakOther` | — |
| Connexion perdue, reconnexion automatique | salle | voile sur l'image figée, `video.network.reconnecting` | — (Raccrocher reste possible) |
| Reconnexion échouée (≈ 30 s) | salle | `video.error.connectionLost` | **Réessayer** (rentre directement) |
| Navigateur qui ne permet pas la visio (ex. navigateur intégré d'Instagram) | page, thème, **avant** toute demande | `video.error.unsupportedBrowser.*` | **Copier le lien** → `video.linkCopied` |
| Trop tôt (ex. bouton du rappel de la veille) | page, thème | jour et heure d'ouverture, carte du rendez-vous | aucune ; la page passe seule à l'entrée à l'heure d'ouverture (question 4) |
| Terminé | page, thème | `video.error.ended` | aucune (pro : « Retour au rendez-vous ») |
| Annulé (par l'un ou l'autre) | page, thème | `video.error.cancelled` | client : **Choisir un autre créneau** (C1) ; pro : « Retour au rendez-vous » |
| Lien expiré, inconnu ou mal formé | page, **identité du produit** | la page « lien plus valable » de C4 (3a), mêmes clés | aucune |
| Déjà deux personnes | page, thème | `video.error.roomFull` | **Réessayer** |
| L'autre est parti | salle | `video.room.otherLeft` | — |
| Service de visio injoignable à l'entrée | entrée | `video.error.serverUnavailable` sous le bouton | **Entrer dans la visio** (réessaie) |

Remarque (021-b) : le lien `JOIN_VIDEO` du client expire à la fin de la fenêtre ; après, il voit donc la page « lien plus valable », jamais « terminé ». « Terminé » sert surtout au professionnel. Une séance en cours n'est **jamais coupée** à la fermeture de la fenêtre (décision du PO, 022-b) : on ne peut seulement plus entrer ni revenir.

### 2.5 Boutons « Rejoindre la visio » (planches 6a à 6g) — ticket 022-d
Remplacent les zones jaunes de C4 et P6 (étape 5). Seulement pour un rendez-vous en **visio**, non annulé, et avec l'interrupteur `VIDEO_VISIBLE` allumé.

| Moment | C4 (client) | P6 (professionnel) |
|---|---|---|
| Avant l'ouverture | phrase sous la carte : `appointment.videoOpensAt` (heure avec `time.oneZone`) + `clientAppointment.videoNoInstall` ; barre inchangée (« Je confirme » si réservé, « Annuler ») | phrase dans la carte « Rendez-vous » : `appointment.videoOpensAt` (heure sans mention) ; « Annuler » seul |
| Fenêtre ouverte, avant le début | **Rejoindre la visio** (plein, en haut de la barre) ; « Annuler le rendez-vous » (contour) dessous ; **« Je confirme » disparaît** (question 3) ; phrase `appointment.videoOpenNow` | **Rejoindre la visio** (plein) au bout de la ligne du nom, avant « Annuler » (contour) ; téléphone : au-dessus d'« Annuler » ; étiquette « Visio ouverte » |
| Fenêtre ouverte, après le début | **Rejoindre la visio** seul ; la phrase « Votre rendez-vous a commencé… » (étape 5) est remplacée par `appointment.videoOpenNow` | **Rejoindre la visio** seul ; même remplacement de `proAppointment.started` |
| Après la fenêtre | état « Passé » de l'étape 5 (« Choisir un autre créneau ») | état « Passé » de l'étape 5 |
| Annulé | état « Annulé » de l'étape 5, aucun bouton visio | idem |

- À l'heure d'ouverture, une page restée ouverte **se met à jour seule** (le bouton apparaît, `role="status"` annonce « La visio est ouverte. ») ; sans JavaScript, au prochain chargement.
- **Agenda (P5, 022-d CA3)** : un rendez-vous en visio dont la fenêtre est ouverte porte l'étiquette **« Visio ouverte »** (icône caméra, couleur douce du thème) ; un appui ouvre P6. Grille de la semaine : icône caméra en tête du bloc et « visio ouverte » ajouté au nom lu.

## 3. Justification
- **Demande d'accès dès l'arrivée** (question 1) : un bouton « Activer la caméra » ajouterait un appui à chaque visio ; l'explication est à l'écran au moment où le navigateur pose sa question (CA1 de 022-c : « une seule demande, expliquée juste avant »). Le geste du rappel suffit à déclencher la demande sur les navigateurs visés (à confirmer par l'architecte).
- **Garder « Entrer dans la visio »** (question 2, ADR 003) : on se voit avant d'être vu, on peut couper sa caméra d'abord. Entrer directement surprendrait (image envoyée sans le savoir).
- **Aucun champ sur l'entrée** : le nom est connu ; un champ coûterait un geste et du clavier sur téléphone.
- **Salle sombre et commune** (règle validée, `themes.md` 5) : l'image ressort, les commandes sont les mêmes pour tous ; police du système (rien à télécharger, réseau faible).
- **Mots sous les boutons** : les icônes seules (micro, caméra, téléphone) ne suffisent pas à tous ; l'état « coupé » se lit par la forme (icône barrée), la couleur (clair) **et** le mot.
- **Image entière** : rien n'est caché de ce que montre l'autre (cahier, tableau, geste sportif).
- **Raccrocher sans confirmation** (question 5) : la règle « confirmation courte » de `principes.md` 1 vise ce qui détruit ; raccrocher ne détruit rien, et « Revenir dans la visio » rattrape l'erreur en un geste.
- **« Trop tôt » qui bascule seul** (question 4) : le client arrivé 20 minutes en avance n'a rien à faire ; il n'a pas à recharger.
- **« Je confirme » disparaît dans la fenêtre** (question 3) : une seule action principale ; rejoindre la visio vaut présence. L'état reste « Réservé » côté professionnel (pas de confirmation implicite).
- **Lien plus valable = page de C4** : un seul composant, mêmes textes, on ne dit pas si le lien a existé.
- **Navigateur qui ne convient pas détecté avant** toute demande : sinon le client accepterait une autorisation pour rien ; « Copier le lien » parce qu'aucune appli ne permet d'ouvrir Chrome ou Safari de façon fiable depuis une page.

## 4. Action principale (une seule par état)
Entrée : **Entrer dans la visio** (ou **Entrer sans caméra**, ou **Réessayer**). Salle : aucune action pleine ; trois commandes égales, « Raccrocher » distingué par sa couleur et son icône. Erreurs : voir le tableau 2.4. C4 et P6 dans la fenêtre : **Rejoindre la visio**.

## 5. États (récapitulatif)
| État | Planche |
|---|---|
| Entrée : demande d'accès en cours | 1a |
| Entrée : prête (fr, ar ; caméra coupée avant d'entrer) | 1b, 1c, 3a, 3c |
| Entrée : caméra refusée / tout refusé / appareil occupé / connexion en cours | 1d, 1e, 1f |
| Salle : seul ; à deux ; caméra de l'autre coupée ; micro coupé ; en largeur | 2a, 2b, 2c, 2d |
| Salle ordinateur | 3b |
| Connexion faible ; reconnexion ; échec | 4a, 4b, 4c |
| Navigateur incompatible (avec « Lien copié ») | 4d |
| Trop tôt ; terminé ; annulé ; lien plus valable ; salle pleine | 4e, 4f, 4g, 4h, 4i |
| Après « Raccrocher » ; l'autre est parti | 4j, 4k |
| Police 200 % à 320 px (entrée fr, salle ar) ; noms très longs | 5a, 5b, 5c |
| C4 : avant l'ouverture, fenêtre avant le début, après le début | 6a, 6b, 6c |
| P6 : fenêtre ouverte (ordinateur, téléphone), avant l'ouverture | 6d, 6e, 6f |
| P5 : « Visio ouverte » | 6g |
| Chargement de l'entrée | page rendue par le serveur (en-tête, titre, heure) ; l'aperçu montre « En attente de votre réponse… » jusqu'à la réponse (1a) |
| Hors ligne à l'arrivée | la page ne s'affiche pas (navigateur) ; hors ligne après l'affichage : « Entrer » donne `video.error.serverUnavailable` |

## 6. Clavier et lecteur d'écran
- **Entrée** : ordre en-tête → lien de langue → titre `h1` → heure → aperçu (`aria-label` « Votre image », l'indicateur de niveau est caché) → Micro → Caméra → « Entrer dans la visio ». Bascules = `<button aria-pressed>` ; `true` = allumé ; leur nom est le mot visible (« Micro » / « Micro coupé »). L'attente de l'autorisation est dans `role="status"` ; les erreurs dans `role="alert"`.
- **Salle** : titre caché `h1` « Visio avec {nom} » ; à l'arrivée, le focus va sur le groupe de commandes (premier bouton) ; Tab : Micro → Caméra → Raccrocher ; aucun piège, aucun raccourci caché ; Échap ne raccroche pas. Les vidéos ne sont pas atteignables au clavier ; elles ont un nom (« Image de {nom} », « Votre image »).
- Annonces polies (`role="status"`) : arrivée et départ de l'autre, connexion faible, reconnexion, « La visio est ouverte. » ; l'arrivée de l'autre ne déplace pas le focus.
- Pages d'erreur : le titre `h1` reçoit le focus (`tabindex="-1"`) quand l'écran change sans rechargement (4c, 4j).
- Contour du focus : 3 px, décalé de 3 px ; couleur du thème à l'entrée, **blanc** dans la salle.
- Langue : `lang`/`dir` de la page ; noms en lettres latines dans une page arabe isolés (`<bdi>`).
- Titre de l'onglet : « Visio · {nom} » (nom de l'autre personne).

## 7. Thèmes, mode sombre, police, petit écran
- **Entrée et pages d'erreur** : thème du professionnel du rendez-vous (Argile 1a, 1b, 1c, 1f, 3a, 4d, 4e, 4i, 4j ; Nuit et safran 1d, 3c, 4g ; Encre 1e, 4f). Mêmes places dans les trois. Bascule coupée : couleurs communes « annulé » (#4F4F5A sur #ECECEF, 6,9:1 ; bord 3:1 au moins). Étiquette « Visio ouverte » : `--color-primary-text` sur `--color-primary-soft` (5,1:1 Argile, 7,9:1 Nuit et safran, 16,3:1 Encre, valeurs de `themes.md`).
- **Lien plus valable** : identité du produit (page 3a de C4).
- **Salle** : couleurs communes de la planche 7 (`--room-*`), `color-scheme: dark`, police du système. Contrastes : texte 16,4:1, texte secondaire 9,3:1, bord des boutons 5,4:1, icône sur bouton 12,1:1, « Raccrocher » #E8476F 4,9:1 sur le fond avec icône blanche 3,8:1 (seuil 3:1 pour une icône), avertissement 9,2:1, focus blanc 18,4:1. Le framboise commun (#B0144A) n'est pas utilisé dans la salle (2,7:1).
- **Mode sombre du téléphone** : l'entrée déclare `color-scheme: light` comme le reste (pas de thème sombre en V1) ; la salle est sombre dans tous les cas.
- **Police à 200 %** : ronds des commandes fixes en px (56 px), mots en `em` qui passent à la ligne, les trois boutons se partagent la largeur ; étiquettes de nom sur l'image plafonnées à 18 px ; sa propre image passe à 72 px sans étiquette ; à l'entrée, aperçu en 16:9, bascules l'une sous l'autre, bouton non fixé (sous 30 em de haut, règle de C3). Initiales et métier de l'en-tête masqués sous 20 em.
- **320 px** : rien ne déborde ; trois commandes tiennent (3 × 96 px).
- **En largeur** (téléphone tourné) : commandes en colonne sur le côté de fin, image sur toute la hauteur.
- **Réseau** : 540p au plus, plusieurs qualités envoyées, reconnexion automatique (ADR 003) ; pas d'image ni de police en plus dans la salle.

## 8. Critères d'acceptation (pour le développeur)
**022-c (entrée et salle)**
1. `/visio/{jeton}` avec un jeton `JOIN_VIDEO` valable, rendez-vous en visio dans sa fenêtre : écran d'entrée au thème du professionnel, titre `video.prejoin.title`, jour et heure avec `time.oneZone` ; côté professionnel (depuis P6), `video.prejoin.titlePro` et heure sans mention de fuseau.
2. Une seule demande d'autorisation (caméra et micro ensemble), lancée à l'arrivée, avec `video.prejoin.permissionHint` visible ; `video.prejoin.waitingPermission` dans `role="status"` ; « Entrer » inactif (`aria-disabled`) jusqu'à la réponse.
3. Aucun champ de saisie sur l'entrée ; le nom transmis est celui de 022-b (CA3).
4. Bascules Micro et Caméra (`aria-pressed`) : l'état choisi à l'entrée est celui de l'arrivée en salle ; coupé = icône barrée et mot `…off`.
5. Caméra refusée : `video.error.cameraDenied` (`role="alert"`), action principale `video.audioOnly` ; entrée en audio seul possible ; couper la caméra en salle = plus aucune image envoyée. Tout refusé : `video.error.permissionsDenied`, action `common.retry`, lien `video.enterAnyway`.
6. Salle : deux images au plus, celle de l'autre entière (`contain`), la sienne en miroir ; trois boutons de 56 px au moins, avec leurs mots, dans l'ordre Micro, Caméra, Raccrocher, inversés en `ar`.
7. Seul en salle : `video.room.waitingForOther` ; arrivée et départ annoncés (`role="status"`) sans déplacer le focus ; aucun son.
8. Raccrocher : sortie immédiate, page `video.left.*` ; « Revenir dans la visio » rentre directement tant que la fenêtre est ouverte.
9. Aucun appel à une API d'enregistrement (garde-fou de l'ADR 003).

**022-e (réseau et erreurs)**
10. Réglages LiveKit : plusieurs qualités, réception adaptée, 540p au plus, reconnexion automatique ; connexion faible → `video.network.weak` ou `.weakOther` ; coupure → voile `video.network.reconnecting` ; échec après environ 30 s → `video.error.connectionLost` + « Réessayer » qui rentre sans repasser par l'entrée.
11. Navigateur sans visio (détection par les fonctions disponibles, pas seulement par le nom du navigateur) → page `video.error.unsupportedBrowser.*` **avant** toute demande d'autorisation ; « Copier le lien » copie l'adresse de la page et affiche `video.linkCopied` (`role="status"`).
12. Refus du serveur (022-b) affichés chacun avec sa page : trop tôt (`video.error.tooEarly.*`, jour et heure d'ouverture du Maroc, `time.oneZone` côté client, sans mention côté pro ; la page passe seule à l'entrée à l'heure d'ouverture) ; terminé ; annulé (client : « Choisir un autre créneau » vers `/{slug}`) ; salle pleine ; lien invalide → page « lien plus valable » de C4, identité du produit, sans dire lequel des cas.
13. Une séance en cours à fin + 30 min n'est pas coupée (test de 022-b) ; « Revenir » après la fermeture → refus.

**022-d (boutons)**
14. C4 et P6, rendez-vous en visio non annulé : avant la fenêtre, `appointment.videoOpensAt` ; pendant, `clientAppointment.joinVideo` / `proAppointment.joinVideo` est le seul bouton plein, « Je confirme » absent, « Annuler » à contour jusqu'à l'heure de début ; après la fenêtre, aucun bouton visio. Tests à 1 min avant l'ouverture, à l'ouverture, au début, à la fermeture.
15. La page ouverte avant l'heure affiche le bouton à l'heure d'ouverture sans rechargement, annoncé par `role="status"`.
16. P5 : étiquette `proAgenda.videoOpenNow` (mot et icône) sur un rendez-vous en visio dans sa fenêtre ; un appui ouvre P6.
17. Interrupteur `VIDEO_VISIBLE` éteint : aucune de ces phrases ni de ces boutons ; `/visio/{jeton}` répond « introuvable » (fiche 022).

**Communs**
18. À 320 px et police à 200 %, `fr` et `ar`, trois thèmes : aucun texte coupé, aucun défilement de côté ; commandes et boutons atteignables.
19. axe sans violation critique ou sérieuse : entrée (prête, caméra refusée) et pages d'erreur dans les trois thèmes, `fr` et `ar` ; salle (couleurs communes) en `fr` et `ar` ; C4 et P6 avec le bouton.
20. Pages `noindex`, `Cache-Control: private, no-store` ; le jeton n'apparaît dans aucun journal.

## 9. Textes (proposés par le designer ; **textes fixés : voir l'avis du PO du 2026-12-17, `docs/revues/2026-12-17-maquette-c5-visio-po.md`, partie 3**, et les fiches 022-c, 022-d, 022-e ; arabe à faire relire par un locuteur natif)

Écrits ici avec des espaces ordinaires ; dans les fichiers JSON, les espaces insécables du français suivent `principes.md` 3.5. Les formulations évitent de marquer le genre du professionnel et du client (en arabe surtout : formes nominales).

**022-c — entrée et salle**

| Clé | Français | Arabe |
|---|---|---|
| `video.pageTitle` *(onglet)* | Visio · {nom} | فيديو · {nom} |
| `video.prejoin.title` *(client)* | Votre visio | موعدكم بالفيديو |
| `video.prejoin.titlePro` | Visio avec {client} | فيديو مع {client} |
| `video.prejoin.back` *(pro)* | Retour au rendez-vous | العودة إلى الموعد |
| `video.prejoin.permissionHint` | Votre navigateur va demander l'accès à la caméra et au micro. Acceptez, pour que {nom} vous voie et vous entende. | سيطلب منكم المتصفح الإذن باستعمال الكاميرا والميكروفون. اقبلوا حتى تظهروا ويُسمع صوتكم. |
| `video.prejoin.waitingPermission` | En attente de votre réponse… | في انتظار ردّكم… |
| `video.prejoin.preview` *(nom de l'aperçu)* | Votre image | صورتكم |
| `video.you` | Vous | أنتم |
| `video.prejoin.enter` | Entrer dans la visio | الدخول إلى الفيديو |
| `video.prejoin.entering` | Connexion… | جارٍ الاتصال… |
| `video.prejoin.notRecorded` | Rien n'est enregistré. | لا يُسجَّل أي شيء. |
| `video.room.title` *(titre caché)* | Visio avec {nom} | فيديو مع {nom} |
| `video.room.controls` *(nom du groupe)* | Commandes de la visio | أزرار الفيديو |
| `video.room.mic.on` | Micro | الميكروفون |
| `video.room.mic.off` | Micro coupé | الميكروفون مغلق |
| `video.room.camera.on` | Caméra | الكاميرا |
| `video.room.camera.off` | Caméra coupée | الكاميرا مغلقة |
| `video.room.hangUp` | Raccrocher | مغادرة |
| `video.room.otherImage` *(nom de l'image)* | Image de {nom} | صورة {nom} |
| `video.room.waitingForOther` | En attente de {nom}. Restez sur cette page : la visio commence dès son arrivée. | في انتظار {nom}. ابقوا في هذه الصفحة، سيبدأ الفيديو تلقائيًا. |
| `video.room.otherJoined` | {nom} a rejoint la visio. | {nom} في الفيديو الآن. |
| `video.room.otherLeft` | {nom} a quitté la visio. Vous pouvez attendre son retour ici. | في انتظار عودة {nom}. ابقوا في هذه الصفحة. |
| `video.error.cameraDenied` | La caméra n'est pas autorisée. Vous pouvez entrer sans caméra : {nom} vous entendra. | الكاميرا غير مسموح بها. يمكنكم الدخول بالصوت فقط. |
| `video.audioOnly` | Entrer sans caméra | الدخول بالصوت فقط |
| `video.error.permissionsDenied` | Le micro et la caméra ne sont pas autorisés. Sans micro, {nom} ne pourra pas vous entendre. | الميكروفون والكاميرا غير مسموح بهما. بدون ميكروفون، لن يُسمع صوتكم. |
| `video.permissions.howTo` | Pour les autoriser, ouvrez les réglages du site dans votre navigateur (souvent le cadenas à côté de l'adresse), puis réessayez. | للسماح بها، افتحوا إعدادات الموقع في المتصفح (غالبًا القفل بجانب العنوان)، ثم أعيدوا المحاولة. |
| `video.enterAnyway` | Entrer quand même | الدخول رغم ذلك |
| `video.error.deviceUnavailable` | Votre caméra ou votre micro ne répond pas. Une autre appli l'utilise peut-être : fermez-la, puis réessayez. | الكاميرا أو الميكروفون لا يستجيب. ربما يستعمله تطبيق آخر: أغلقوه ثم أعيدوا المحاولة. |
| `video.left.title` | Vous avez quitté la visio | غادرتم الفيديو |
| `video.left.text` *(client)* | Vous pouvez fermer cette page. | يمكنكم إغلاق هذه الصفحة. |
| `video.left.rejoin` | Revenir dans la visio | العودة إلى الفيديو |
| `common.retry` | *(existant)* Réessayer | إعادة المحاولة |

**022-e — réseau, navigateur, refus**

| Clé | Français | Arabe |
|---|---|---|
| `video.network.weak` | Votre connexion est faible. Coupez votre caméra pour mieux entendre. | اتصالكم ضعيف. أغلقوا الكاميرا لتحسين الصوت. |
| `video.network.weakOther` | La connexion de {nom} est faible. Son image peut se figer. | اتصال {nom} ضعيف. قد تتوقف الصورة. |
| `video.network.reconnecting` | Connexion perdue. Reconnexion… | انقطع الاتصال. جارٍ إعادة الاتصال… |
| `video.error.connectionLost.title` | La connexion a été coupée | انقطع الاتصال |
| `video.error.connectionLost.text` | Vérifiez votre réseau, puis réessayez. | تحقّقوا من الشبكة ثم أعيدوا المحاولة. |
| `video.retry` | Réessayer *(= `common.retry`)* | إعادة المحاولة |
| `video.error.unsupportedBrowser.title` | Ouvrez ce lien dans Chrome ou Safari | افتحوا هذا الرابط في Chrome أو Safari |
| `video.error.unsupportedBrowser.text` | Ce navigateur ne permet pas la visio. Copiez le lien, puis collez-le dans Chrome ou Safari. | هذا المتصفح لا يدعم الفيديو. انسخوا الرابط ثم ألصقوه في Chrome أو Safari. |
| `video.error.unsupportedBrowser.menuHint` | Ou cherchez « Ouvrir dans le navigateur » dans le menu de cette appli. | أو ابحثوا عن «فتح في المتصفح» في قائمة هذا التطبيق. |
| `video.copyLink` | Copier le lien | نسخ الرابط |
| `video.linkCopied` | Lien copié. Collez-le dans Chrome ou Safari. | تم نسخ الرابط. ألصقوه في Chrome أو Safari. |
| `video.error.tooEarly.title` | La visio n'est pas encore ouverte | لم يُفتح الفيديو بعد |
| `video.error.tooEarly.text` | Elle ouvrira le {jour} à {heure}. | سيُفتح يوم {jour} على الساعة {heure}. |
| `video.error.tooEarly.hint` *(client)* | Revenez à ce moment-là avec le bouton « Rejoindre la visio » de votre rappel. | عودوا في ذلك الوقت عبر زر «الانضمام إلى الفيديو» في التذكير. |
| `video.opened` *(annonce)* | La visio est ouverte. | الفيديو مفتوح الآن. |
| `video.error.ended.title` | Ce rendez-vous est terminé | انتهى هذا الموعد |
| `video.error.ended.text` | La visio n'est plus ouverte. | لم يعد الفيديو متاحًا. |
| `video.error.cancelled.title` | Ce rendez-vous a été annulé | تم إلغاء هذا الموعد |
| `video.error.cancelled.text` | La visio n'aura pas lieu. | لن يتم الفيديو. |
| `video.error.roomFull.title` | Il y a déjà deux personnes dans cette visio | يوجد شخصان في هذا الفيديو |
| `video.error.roomFull.text` | Si vous l'avez ouverte sur un autre appareil, quittez-la d'abord. | إن فتحتموه على جهاز آخر، غادروه أولًا. |
| `video.error.serverUnavailable` | La visio ne répond pas pour le moment. Réessayez dans un instant. | الفيديو لا يستجيب حاليًا. أعيدوا المحاولة بعد قليل. |
| `video.error.invalidLink` | → page `clientAppointment.linkExpired.*` de C4 (mêmes clés, aucune nouvelle) | |
| `clientAppointment.rebook` | *(existant)* Choisir un autre créneau | اختيار موعد آخر |

**022-d — boutons**

| Clé | Français | Arabe |
|---|---|---|
| `clientAppointment.joinVideo` / `proAppointment.joinVideo` | Rejoindre la visio | الانضمام إلى الفيديو |
| `appointment.videoOpensAt` | La visio ouvrira à {heure}, sur cette page. | سيُفتح الفيديو على الساعة {heure}، في هذه الصفحة. |
| `clientAppointment.videoNoInstall` | Rien à installer. | دون تثبيت أي شيء. |
| `appointment.videoOpenNow` | La visio est ouverte. | الفيديو مفتوح الآن. |
| `proAgenda.videoOpenNow` | Visio ouverte | الفيديو مفتوح |

`{heure}` : avec `time.oneZone` côté client (« 15 h 45 (heure du Maroc, GMT) »), sans mention côté professionnel (décision 26).

Correspondance avec les clés prévues par les tickets : 022-c `video.prejoin.title` / `.permissionHint` / `.enter`, `video.room.mic.on` / `.off`, `video.room.camera.on` / `.off`, `video.room.hangUp`, `video.room.waitingForOther`, `video.error.cameraDenied`, `video.audioOnly` repris ; 022-e `video.error.connectionLost` devient `.title` / `.text`, `video.error.unsupportedBrowser` devient `.title` / `.text` / `.menuHint`, `video.error.tooEarly` / `.ended` / `.cancelled` deviennent `.title` / `.text`, `video.error.invalidLink` renvoie aux clés de C4 ; 022-d repris tels quels. Ajouts listés ci-dessus.

## 10. Questions

### Au porteur (une proposition par défaut pour chacune)
1. **La demande d'accès à la caméra et au micro part dès l'arrivée sur la page**, sans bouton « Activer la caméra » en plus ? *Par défaut : oui* (un appui de moins à chaque visio).
2. **On garde « Entrer dans la visio »** (le client se voit avant d'être vu) plutôt que d'entrer directement ? *Par défaut : oui* (déjà prévu par l'ADR 003).
3. **Pendant la fenêtre de la visio, « Je confirme » disparaît de la page du client** ; « Rejoindre la visio » devient le seul bouton plein ? *Par défaut : oui.*
4. **Le client arrivé trop tôt voit l'heure d'ouverture, et la page s'ouvre toute seule à cette heure-là** s'il la garde ouverte ? *Par défaut : oui.*
5. **« Raccrocher » sans confirmation**, avec « Revenir dans la visio » ensuite ? *Par défaut : oui.*

**Réponse du porteur (2026-12-17, décision 46) : oui aux cinq questions.**

### Au product-owner
- Fixer tous les textes de la partie 9 (fr, ar) ; en particulier : le mot arabe de la visio (« فيديو » partout, comme le bouton du rappel déjà fixé, ou « مكالمة فيديو ») ; « مغادرة » pour « Raccrocher » ; les formes neutres en genre (`otherJoined`, `otherLeft`, `waitingForOther`, `permissionHint` arabe qui ne nomme pas le professionnel).
- Le titre client « Votre visio » / « موعدكم بالفيديو ».
- « Rien n'est enregistré. » : vrai et à garder (ADR 003) ; à recouper avec la page « confidentialité ».
- « Je confirme » qui disparaît dans la fenêtre : sans effet sur le statut (le rendez-vous reste « Réservé » côté professionnel) ; à confirmer.

### À l'architecte
- Demande d'accès lancée à l'arrivée sans appui : à vérifier sur Chrome Android, Safari iPhone, l'appli Android (TWA) et le navigateur ouvert par WhatsApp (Android et iPhone) ; repli si un navigateur exige un appui : bouton « Activer la caméra et le micro » à la place d'« Entrer » jusqu'à la réponse.
- Détection du navigateur qui ne convient pas (fonctions présentes, et liste connue des navigateurs intégrés : Instagram, Facebook) ; à essayer au 022-z.
- Adresse de l'entrée du professionnel (`/pro/rendez-vous/{id}/visio` proposée) et retour à P6 en sortant.
- Mise à jour à l'heure d'ouverture sans rechargement (C4, P6, page « trop tôt ») : minuterie côté page, heure donnée par le serveur.
- Écran allumé pendant la visio sur téléphone (verrou d'écran « wake lock ») : à prévoir si la vidéo seule ne suffit pas.
- « Revenir dans la visio » et « Réessayer » : redemander un jeton d'accès sans repasser par l'entrée.
- Délai avant l'échec de la reconnexion (30 s proposé) selon les réglages LiveKit.

## 11. Ce qui n'a pas pu être vérifié
- Rendu sur un vrai téléphone (Android Chrome, iPhone Safari), dans le navigateur ouvert par WhatsApp et dans celui d'Instagram ; police système au maximum ; téléphone en largeur.
- Contrastes de la salle calculés à la main (planche 7) ; à revérifier à l'outil au premier ticket.
- Lisibilité des étiquettes de nom sur une vraie image (dessins simplifiés ici).
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-17 — création (designer) : écran C5 (entrée, salle, erreurs) et boutons « Rejoindre la visio » de C4, P6 et P5, avec cinq questions au porteur.
- 2026-12-17 — validée par le porteur (décision 46) : oui aux cinq questions.
