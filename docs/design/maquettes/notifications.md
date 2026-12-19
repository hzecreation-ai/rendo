# Maquette — Notifications au professionnel : Réglages, écran « Notifications », contenu des notifications (ticket 024)

*Version 2 du 2026-12-19, rédigée par le designer. Statut : **validée par le porteur le 2026-12-19 (décision 52)** : nom du client et date dans la notification, jamais le numéro ; activation seulement depuis les Réglages. Textes exacts : **fixés par le product-owner dans le ticket 024** (« Textes exacts » ; recette PO requise) ; ils remplacent la partie 9 de la version 1. Changement du PO appliqué dans cette version : **toujours la date entière**, jamais « aujourd'hui » ni « demain ». L'arabe est à faire relire par un locuteur natif.*
*Planche : `notifications.html`. Sources : ticket 024 (CA2 à CA7) ; ticket 006 (conclusions : notifications reçues dans l'appli ouverte, en arrière-plan et fermée) ; `architecture.md` 5.2 (`PushSubscription`), 7.2 (notifications, P9), 9 ; décision 17.8 du porteur ; décision 26 (aucune mention d'heure côté professionnel) ; `p9-reglages.md` (places réservées, sous-écrans) ; `p5-agenda.md` (mots « Nouveau rendez-vous », « Annulé par le client ») ; `themes.md` partie 5 (notifications à l'identité du produit) ; `logo.md` (petite icône de notification).*

---

## 1. Problème
Le professionnel est **hors du bureau** (en séance, en déplacement). Il veut savoir **tout de suite** qu'un client a réservé, confirmé ou annulé, sans ouvrir l'appli, d'un coup d'œil sur son téléphone, parfois verrouillé, parfois posé sur une table devant un client. Il faut :
- l'activer simplement, une fois par appareil, sans être surpris par une question du téléphone à l'ouverture de l'appli ;
- une notification courte, lisible en une seconde, qui ne montre rien de gênant à quelqu'un qui regarde par-dessus son épaule ;
- savoir quoi faire si le téléphone a bloqué les notifications.

## 2. Proposition

### 2.1 Dans les Réglages (P9)
- Une ligne **« Notifications »** dans le groupe « Préférences », à la place réservée à l'étape 7, sous « Langue ». Elle affiche l'état **sur cet appareil** : « Activées », « Désactivées », « Bloquées » (« … sur cet appareil »), ou « Pas disponibles ici ». Un appui ouvre l'écran « Notifications ».
- L'état est calculé **par le téléphone ou le navigateur** au moment de l'affichage (le serveur ne sait pas quel appareil est en main). Sans JavaScript, la ligne affiche seulement « Notifications ».

### 2.2 L'écran « Notifications » (`/pro/reglages/notifications`)
Comme les autres sous-écrans des Réglages : flèche « Retour aux réglages » sur téléphone, lien « Réglages » sur ordinateur, pas de menu du bas.
- **Pas encore activées** (2a, 2e) : une phrase (« Recevez une notification sur cet appareil quand un client réserve, confirme ou annule. »), **un exemple** de notification dessiné tel qu'il s'affichera, une phrase « Ce réglage vaut pour cet appareil… », et **un seul bouton : « Activer les notifications »**.
- **Après le geste** (2b) : le bouton devient « En attente de votre réponse… » pendant que le téléphone ou le navigateur pose **sa** question (« Autoriser ? »). La question n'est **jamais** posée à l'ouverture d'un écran (CA2).
- **Activées** (2c, 2d) : juste après, message vert « Les notifications sont activées sur cet appareil. » et une **notification d'essai** affichée tout de suite (« Notifications activées » — « Rendo vous préviendra ici… ») : le professionnel voit que ça marche. Sous le message, en texte discret : « Une notification d'essai vient de s'afficher. » puis « Rien ne s'est affiché ? Vérifiez que le mode « Ne pas déranger » est coupé. » (ajout du PO). Aux visites suivantes, l'état est dans une carte, avec l'exemple. Action : **« Désactiver sur cet appareil »**, bouton à contour, sans confirmation (on réactive d'un geste).
- **Bloquées** (3a) : encadré gris « Les notifications sont bloquées pour Rendo sur cet appareil. », puis **« Pour les débloquer »** en trois étapes **adaptées à l'appareil** (appli Android, Chrome sur téléphone, ordinateur, iPhone). Pas de bouton : l'écran se met à jour tout seul quand le professionnel revient.
- **iPhone dans Safari** (3b) : les notifications ne marchent que depuis l'icône de l'écran d'accueil (iOS 16.4 ou plus). L'écran explique comment l'ajouter, en trois étapes.
- **Navigateur sans notifications** (3c) : navigateur intégré d'Instagram ou de Facebook, ou trop ancien : une phrase et la liste des navigateurs qui marchent.
- **Échec d'enregistrement** (3d) : encadré framboise, le bouton revient ; sans réseau, `common.offline`.

### 2.3 Les notifications (contenu, validé)
- **Toutes bâties pareil** : **titre = ce qui s'est passé** ; **ligne = qui et quand** : `{client} · {when}`. Exemples (la planche est datée du lundi 21 décembre) :
  - Réservation : « Nouveau rendez-vous » — « Karim Benali · mardi 22 décembre à 14 h 30 ».
  - Confirmation (bouton du rappel ou page C4) : « Rendez-vous confirmé » — « Salma El Idrissi · lundi 21 décembre à 17 h 00 ».
  - Annulation par le client (rappel ou C4) : « Rendez-vous annulé par le client » — « Youssef Amrani · mardi 22 décembre à 10 h 00 ».
  - En arabe : « موعد جديد » — « كريم بنعلي · الثلاثاء 22 دجنبر على الساعة 14:30 ».
- **{client}** = le nom tapé pour **ce** rendez-vous (`bookedName`, comme l'agenda), entier (60 caractères au plus ; le téléphone coupe s'il veut, et montre tout quand on déplie).
- **{when}** = **toujours la date entière** : jour de la semaine, jour, mois, heure (« mardi 22 décembre à 14 h 30 »), **jamais « aujourd'hui » ni « demain »**, même pour un rendez-vous le jour même (décision du PO, S-062). Raison : une notification peut arriver en retard (téléphone hors réseau, attente jusqu'à 24 h) et rester des heures sur l'écran ; « demain » lu le lendemain désignerait le mauvais jour. Même règle que les rappels WhatsApp. Heure du Maroc **sans mention** (décision 26) ; langue du professionnel ; jour et mois en toutes lettres, sans majuscule en français, mois marocains en arabe (« دجنبر ») ; chiffres 0 à 9 ; « 14 h 30 » en français, « 14:30 » en arabe.
- **Jamais** : le numéro du client, le métier, « visio » / « sur place », ni aucun autre détail. Le reste est dans le rendez-vous, à un appui.
- **Appui** → le rendez-vous (P6). Session expirée → connexion (P1), puis P6 (P1 reçoit une adresse de retour, limitée aux adresses `/pro/…` : architecte). Rendez-vous supprimé entre-temps (client effacé) → P6 dans son état « introuvable » déjà maquetté (planche 3f de P6, « Retour à l'agenda »).
- **Identité du produit** : grande icône crème et prune ; petite icône = le symbole seul, blanc sur transparent (24 dp, `logo.md`), qu'Android colore lui-même. Nom affiché : « Rendo » dans l'appli ; « Chrome · rendo.ma » (ou l'équivalent) dans un navigateur.
- **Plusieurs événements** : une notification par rendez-vous ; le téléphone les regroupe. Pour un même rendez-vous, la plus récente **remplace** la précédente (même étiquette = identifiant du rendez-vous) et sonne de nouveau.
- **Jamais pour une action du professionnel lui-même** (CA4).
- **Déconnexion** : avant de déconnecter, la page désactive les notifications de **cet** appareil (sinon un ordinateur partagé continuerait à recevoir les noms des clients ; architecte). Le professionnel les réactive à sa prochaine connexion, depuis les Réglages.

### 2.4 L'écran verrouillé (tranché : variante A, PO et porteur, 2026-12-19)
Un site ne peut pas choisir ce qui se voit sur l'écran verrouillé : c'est le **réglage du téléphone** (« masquer le contenu sensible » sur Android et iPhone) qui décide. Le contenu doit donc être acceptable **tel quel** sur un écran verrouillé.
- **Retenue (A)** : nom du client + date. Le nom n'est pas une « donnée sensible » au sens de la loi 09-08 (santé, religion…) ; le numéro, le métier et le mode ne figurent jamais ; « Rendo » ne révèle pas le métier du professionnel. Un professionnel qui veut plus de discrétion règle son téléphone (4c).
- **Variante B, non retenue** (4f) : sans le nom (« Mardi 22 décembre à 14 h 30. Touchez pour voir le client. »). Plus discrète, mais il faut ouvrir l'appli pour savoir qui : contraire au « coup d'œil » du besoin. **À revoir avant de démarcher psychologues et thérapeutes** (PO, S-061) : ce jour-là, proposer cette variante ou un réglage.

## 3. Justification
- **Activer dans un écran à soi, pas d'un interrupteur sur la ligne** : il faut la place d'expliquer **avant** la question du téléphone (sinon beaucoup répondent « non » par réflexe, et revenir en arrière demande d'aller dans les paramètres du téléphone). L'exemple montre à quoi l'on dit oui.
- **« Sur cet appareil » partout** : les notifications s'activent par appareil (CA3 : plusieurs appareils possibles). Le dire évite de croire que c'est fait partout.
- **Notification d'essai** : sans elle, le professionnel ne sait pas si ça marche avant le premier vrai client.
- **Désactiver sans confirmation, à contour** : rien n'est perdu, on réactive d'un geste ; ce n'est pas une destruction (pas de framboise).
- **Bloquées : encadré gris et étapes, pas de bouton** : le site ne peut pas débloquer lui-même ; un bouton qui ne ferait rien tromperait.
- **Titre = événement, ligne = qui et quand** : on lit le titre seul d'un coup d'œil ; les mots sont ceux de l'agenda (« Nouveau rendez-vous », « Annulé par le client »).
- **Toujours la date entière** (« mardi 22 décembre à 14 h 30 ») : une notification peut arriver tard ou rester longtemps sur l'écran ; une date entière reste juste, « demain » non. Le jour de la semaine en tête garde la lecture rapide d'un coup d'œil.

## 4. Action principale (une seule)
- Écran « Notifications » : **Activer les notifications** (pas encore activées, échec) ; **Désactiver sur cet appareil** (activées, bouton à contour, seule action) ; aucune (bloquées, impossible).
- Ligne de P9 : ouvrir l'écran. Notification : ouvrir le rendez-vous.

## 5. États

| État | Ce qu'on voit | Planche |
|---|---|---|
| Ligne P9, désactivées / activées | « Désactivées sur cet appareil » / « Activées sur cet appareil » | 1a, 1b |
| Pas encore activées | Phrase, exemple, « Activer les notifications » | 2a, 2e |
| Question du téléphone en cours | « En attente de votre réponse… » (désactivé) | 2b |
| Activées juste après | Message vert, notification d'essai, « Désactiver sur cet appareil » | 2c |
| Activées (visite suivante) | Carte d'état, exemple, « Désactiver… » | 2d |
| Désactivées par le professionnel | Retour à « pas encore activées », message vert `disabledDone` | — |
| Bloquées (refus ou réglage du téléphone) | Encadré gris, étapes selon l'appareil | 3a |
| iPhone hors écran d'accueil | Étapes « Sur l'écran d'accueil » ; iOS trop ancien : phrase en plus | 3b |
| Navigateur sans notifications | Encadré gris, navigateurs conseillés | 3c |
| Échec d'enregistrement / hors ligne | Encadré framboise / `common.offline` ; bouton de retour | 3d |
| Chargement de l'état | Moins d'une seconde : l'écran s'affiche sans le bouton, puis le bouton apparaît (pas de squelette) | — |
| Abonnement expiré côté serveur (404 ou 410) | L'appareil repasse à « Désactivées » au prochain affichage | — |
| Police à 200 %, 320 px | Textes sur plusieurs lignes, bouton du bas qui défile avec le contenu | 3e |
| Notifications : réservation, confirmation, annulation | Titre + `{client} · {when}`, date entière même le jour même | 4a, 4b |
| Notification d'essai qui ne s'affiche pas (« Ne pas déranger ») | Phrase discrète `testMissing` sous `testSent` | 2c |
| Écran verrouillé avec contenu masqué | « Rendo », « Contenu masqué » | 4c |
| Ordinateur | Notification du système | 4d |
| 20 événements en une minute | Regroupées par le téléphone, une par rendez-vous | 4e |
| Nom très long, nom latin en arabe | Envoyé entier, isolé en arabe | 4b |
| Téléphone hors réseau puis de retour | Les notifications arrivent au retour du réseau (le service de notification les garde un temps, voir 10) | — |

## 6. Clavier et lecteur d'écran
- P9 : la ligne se lit « Notifications, Désactivées sur cet appareil ».
- Écran : titre (`h1`) → phrase → exemple (une image avec le texte de remplacement `proSettings.notifications.exampleAlt` : « Exemple de notification : Nouveau rendez-vous, Karim Benali, mardi 22 décembre à 14 h 30 ») → bouton.
- Messages (vert, gris, framboise) dans `role="status"` ou `role="alert"` (framboise) ; le focus reste sur le bouton ou revient au titre si le bouton disparaît.
- Étapes dans une liste numérotée (`ol`), titre `h2` « Pour les débloquer ».
- Le bouton « En attente… » porte `aria-disabled="true"` et garde le focus.
- La notification elle-même est lue par TalkBack et VoiceOver comme toute notification du téléphone (titre puis texte).

## 7. Thèmes, mode sombre, police, petit écran
- **Argile** (1a, 2a, 2b, 2e, 3a, 3d, 3e), **Nuit et safran** (1b, 2d, 3b), **Encre** (2c, 3c) : mêmes places. Aucune information portée par la couleur seule (icônes cloche barrée, coche, « ! »).
- **Contrastes** : couleurs des thèmes et couleurs communes déjà vérifiées (`themes.md`, parties 3 et 4). Encadré gris : texte du thème sur `#ECECEF` au moins 13:1, trait `#4F4F5A` 6,9:1 ; bouton désactivé : `--color-disabled-text` sur `--color-disabled-bg` de 4,0 à 4,3:1 selon le thème (pas de seuil obligatoire pour un bouton désactivé). Icône de notification : prune sur crème 9,5:1.
- **Mode sombre** : `color-scheme: light` ; les notifications suivent le mode du téléphone (dessinées par lui).
- **Police à 200 %** : icônes de début masquées dans les lignes de P9 (règle de P9) ; le bouton du bas défile avec le contenu ; l'exemple de notification reste lisible (taille du système).
- **320 px** : aucun défilement horizontal.

## 8. Critères d'acceptation (pour le développeur)
1. P9 : ligne « Notifications » dans « Préférences », sous « Langue » ; valeur selon l'état de l'appareil (`granted` + abonnement présent → « Activées » ; `default` ou pas d'abonnement → « Désactivées » ; `denied` → « Bloquées » ; pas de `PushManager` ou iPhone hors écran d'accueil → « Pas disponibles ici »).
2. Aucune demande d'autorisation au chargement d'une page : `Notification.requestPermission()` n'est appelé que dans le gestionnaire du clic sur « Activer les notifications » (test qui vérifie qu'aucune demande n'est faite en ouvrant l'agenda et P9).
3. Activation réussie : un `PushSubscription` est enregistré pour l'utilisateur ; message vert dans `role="status"` ; notification d'essai affichée par le service worker sans passer par le serveur.
4. « Désactiver sur cet appareil » supprime l'abonnement de cet appareil (navigateur et serveur), sans confirmation ; les autres appareils gardent le leur.
5. Refus ou blocage : encadré gris et étapes du bon appareil (appli Android, Chrome sur Android, ordinateur, iPhone) ; quand l'autorisation change (retour sur l'écran), l'état se met à jour sans recharger.
6. iPhone dans Safari (hors écran d'accueil) : étapes « Sur l'écran d'accueil » ; aucune demande d'autorisation possible.
7. Échec réseau ou serveur à l'enregistrement : `proSettings.notifications.error` (ou `common.offline`), bouton de nouveau actif ; aucun abonnement à moitié enregistré.
8. Contenu des notifications (tests unitaires) : titre selon l'événement ; texte `{client} · {when}` avec **toujours** le jour de la semaine, le jour, le mois et l'heure (« mardi 22 décembre à 14 h 30 » ; « الثلاثاء 22 دجنبر على الساعة 14:30 »), **jamais « aujourd'hui » ni « demain »**, y compris pour un rendez-vous le jour même ou le lendemain (tests avec ces deux cas) ; heure du Maroc, sans mention ; langue du professionnel ; **aucun numéro de téléphone, métier ni mode** dans le titre, le texte ou les données envoyées ; étiquette = identifiant du rendez-vous.
9. Appui sur la notification → P6 du rendez-vous (dans l'appli si elle est installée) ; session expirée → P1 puis P6 (retour accepté seulement vers `/pro/…`).
10. Aucune notification pour une action du professionnel (annulation par lui, suppression de compte, suppression d'un client).
10 bis. Se déconnecter désactive les notifications de l'appareil en cours (navigateur et serveur) avant la déconnexion.
10 ter. Après l'activation, `testSent` puis `testMissing` s'affichent sous le message vert.
11. Trois thèmes, `fr` et `ar`, 320 px et 200 % : aucun texte coupé, aucun défilement horizontal ; axe sans violation critique ou sérieuse sur P9 et l'écran « Notifications ».

## 9. Textes
Les textes exacts sont **ceux du ticket 024** (« Textes exacts », fixés par le PO le 2026-12-19) ; ils remplacent la partie 9 de la version 1 de cette fiche. Changements par rapport à la version 1, reportés sur la planche :
- `push.when` : une seule formule, **toujours la date entière** (« {weekday} {day} {month} à {time} » / « {weekday} {day} {month} على الساعة {time} ») ; les clés `push.when.today` et `push.when.tomorrow` n'existent pas. Un seul `push.body` pour les trois événements.
- `push.confirmed.title` en arabe : « تم تأكيد موعد ».
- `proSettings.notifications.exampleAlt` (nouveau) : texte de remplacement de l'exemple, avec la date.
- `proSettings.notifications.testSent` : « Une notification d'essai vient de s'afficher. » (sans « en haut de votre écran », faux sur ordinateur) ; `proSettings.notifications.testMissing` (nouveau) : « Rien ne s'est affiché ? Vérifiez que le mode « Ne pas déranger » est coupé. »
- Étapes « débloquer » (Chrome, ordinateur) : « l'icône juste à côté de l'adresse », jamais « à gauche » (faux en arabe) ni « cadenas ».
- Retouches de l'arabe (`intro`, `exampleNote`).

## 10. Questions et points pour l'équipe
- **Porteur** : questions 2 et 3 tranchées le 2026-12-19 (décision 52) : nom du client et date, jamais le numéro ni le métier ; activation seulement depuis les Réglages (à revoir après l'essai si des professionnels ne les trouvent pas).
- **PO** : variante sans le nom (4f) à rouvrir **avant de démarcher psychologues et thérapeutes** (S-061).
- **Architecte** (avis du 2026-12-19, ADR 009) : `TTL` 24 heures, `urgency` haute, une notification non livrée remplacée par la plus récente du même rendez-vous ; contenu limité à titre, texte, adresse de P6 et étiquette ; désactivation de l'appareil à la déconnexion ; retour vers P6 après P1 limité à `/pro/…`. Dans l'appli Android, un refus se règle dans les paramètres de l'appli (étapes `denied.app`) : à vérifier au ticket 025.
- **P9** : la ligne « Confidentialité » (037) s'ajoute dans le même groupe ; 024 et 037 touchent tous deux P9 : pas en même temps (LISEZMOI des tickets).

## 11. Ce qui n'a pas pu être vérifié
- Rendu des notifications sur le vrai téléphone Android du porteur (appli et Chrome), sur un iPhone, sur Windows ; libellés exacts des paramètres d'Android et d'iOS.
- Comportement de la notification d'essai et du remplacement par étiquette sur chaque système.
- Polices des thèmes (police du système dans la maquette).
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-19 — création (designer). Statut : à valider par le porteur.
- 2026-12-19 — **validée par le porteur (décision 52)** : variante A (nom et date), activation depuis les Réglages. Version 2 (designer) : date entière dans tous les exemples, en français et en arabe (décision du PO, S-062) ; `testSent` raccourci et `testMissing` ajouté ; « juste à côté de l'adresse » ; désactivation à la déconnexion et retour après P1 (architecte) ; textes renvoyés au ticket 024.
