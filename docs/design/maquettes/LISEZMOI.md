# Maquettes

## Page « Conditions de l'abonnement » — validée (décision 61)

*Préparé par le designer le 2026-12-28 (décisions 58 à 60, ticket 059-p). Statut : **à valider par le porteur**. Textes fixés par le product-owner (`docs/revues/2026-12-28-conditions-abonnement-po.md`). Aucun prix.*

| # | Fichier | Ce que c'est | Ticket |
|---|---|---|---|
| 1 | `conditions-abonnement.html` | La page publique, en français et en arabe, et ses trois liens : page de présentation, « Votre abonnement », e-mails | 059-p |

### Quatre questions (tu peux accepter toutes les propositions d'un coup)
1. **« Les nouvelles conditions s'appliquent à partir de votre paiement suivant. »** : on garde cette phrase (partie 1 de la planche) ?
   **Par défaut : oui.** Celui qui vient de payer un an garde les anciennes conditions presque un an.
2. **Une seule colonne, sans sommaire** ?
   **Par défaut : oui.** La page est courte.
3. **Un lien en bas de « Votre abonnement », dans l'appli Android aussi** ?
   **Par défaut : oui.** La page ne mène à aucun paiement ; règle de Google à relire avant la publication.
4. **L'adresse de contact est du texte, pas un lien** ?
   **Par défaut : oui**, comme sur « Votre abonnement ».

---

## Deux formules, sans visio et avec visio — validées

*Préparé par le designer le 2026-12-28 (décision 59). Statut : **validé par le porteur le 2026-12-28** (décision 60). Textes fixés par le product-owner (`docs/revues/2026-12-28-deux-formules-po.md`). Aucun prix : « [prix] ».*

### En bref
- **« Vos créneaux » sans visio (P3)** : les plages en visio restent dans la semaine, marquées « Visio · fermée ». « Passer sur place » les rouvre une par une, « Tout sur place » d'un coup. Un bandeau dans l'agenda prévient avant la fermeture, et quand plus personne ne peut réserver.
- **Ton administration** : la formule sous l'échéance ; demandée en premier dans « Noter un paiement », sans rien de coché d'avance ; nouvel écran « Activer la visio ».
- **« Votre abonnement »** : une phrase de formule sous la date, une phrase de plus dans « Comment payer ».
- **Côté client** : aucun écran nouveau.

| # | Fichier | À regarder |
|---|---|---|
| 1 | `p3-sans-visio.html` *(nouveau)* | Tout |
| 2 | `a1-a4-administration.html` | Vues « Nouveau » et « Modifié », partie « Activer la visio » |
| 3 | `p12-votre-abonnement.html` | Partie 1 bis |

### Trois questions (tu peux accepter toutes les propositions d'un coup)
1. **Les plages en visio fermées restent à leur place dans la semaine**, heures non modifiables tant qu'elles sont fermées ?
   **Par défaut : oui.** On les passe sur place, puis on change leurs heures.
2. **« Noter un paiement » n'a plus rien de coché d'avance** (formule, durée, moyen) ?
   **Par défaut : oui.** Deux gestes de plus, mais aucune formule notée par erreur.
3. **Si « Sans visio » ferme la visio aussitôt, un simple avertissement au-dessus du bouton suffit**, sans seconde confirmation ?
   **Par défaut : oui.** L'erreur se corrige en annulant la ligne.

---

## Administration et abonnement — trois maquettes validées

*Préparé par le designer le 2026-12-28 (décision 57). Statut : **validé par le porteur le 2026-12-28** (décision 58). Textes fixés par le product-owner (`docs/revues/2026-12-28-admin-abonnement-po.md`). Aucun prix : « [prix] ».*

### En bref
- **Ton administration (A1 à A4)** : code de vérification, liste des professionnels (ceux à relancer en haut), fiche, journal. « Noter un paiement » est l'action principale ; l'écran montre l'échéance **avant → après** avant d'enregistrer. Aucun client ni rendez-vous n'y apparaît.
- **« Votre abonnement » (P12)** : l'état, la date, la suite, comment payer. Ni prix, ni coordonnées bancaires, ni bouton. Une ligne dans les Réglages, un bandeau dans l'agenda à l'approche de la date puis tant que ce n'est pas réglé.
- **La page du client pendant un arrêt (C1)** : « Pas de nouveau rendez-vous en ligne », sans jamais dire pourquoi.

| # | Fichier | Ce que c'est | Ticket |
|---|---|---|---|
| 1 | `a1-a4-administration.html` | Code et second facteur, liste, fiche, paiement, annulation d'une ligne, prolonger, suspendre, réactiver, journal | 059-k à 059-n |
| 2 | `p12-votre-abonnement.html` | La page dans ses cinq états ; Réglages, agenda, « Votre lien », connexion, suppression du compte | 059-j, 059-o |
| 3 | `c1-reservations-fermees.html` | La page du client chez un professionnel suspendu, et l'erreur à l'envoi | 059-i |

### Cinq questions (une proposition par défaut pour chacune ; tu peux toutes les accepter d'un coup)

1. **« Votre abonnement » est la même page partout, sans prix ni coordonnées bancaires ?** Elle s'ouvre aussi dans l'appli Android, où Google interdit de mener vers un autre paiement. Prix et consignes partent par e-mail.
   **Par défaut : oui.**
2. **Chaque action de l'administration a son propre écran**, avec l'aperçu avant → après, plutôt qu'une fenêtre par-dessus la fiche ?
   **Par défaut : oui.**
3. **Le bandeau de l'agenda ne se ferme pas** (de 7 jours avant l'échéance au paiement, puis pendant tout arrêt) ?
   **Par défaut : oui.** Fermé par mégarde, il ne préviendrait plus.
4. **Pendant un arrêt, « Votre lien » garde ses boutons de partage**, sous un avertissement ? Le lien ne change pas et remarchera.
   **Par défaut : oui.**
5. **Si l'arrêt tombe pendant qu'un client réserve, il revient sur la page « Pas de nouveau rendez-vous en ligne » avec l'erreur ?** Sur le formulaire, « Réserver » échouerait à chaque appui.
   **Par défaut : oui, retour sur la page** (le besoin et le ticket 059-i sont écrits ainsi, sous réserve de ton accord).

### Ce que l'équipe vérifiera sans toi
- La relecture de l'arabe. Les quinze textes de l'administration qui manquaient sont fixés (avis du product-owner, partie 7.1).
- L'architecte : « Continuer » au lieu de « Valider » sur A1.
- Le rendu dans un navigateur et sur ton téléphone : ces maquettes n'y ont pas été ouvertes.

---

## Étape 9 « Compte client et connexion par WhatsApp » — six maquettes validées

*Statut : **validées par le porteur le 2026-12-19 (décision 54, « oui pour tout »)**, avec les six réponses par défaut. Versions 2 du même jour, d'après les avis du PO et de l'architecte : numéro du professionnel **en entier** sur P9 et P11 ; sur C3, une ligne « réservé avec un autre numéro » sans bouton ; texte retouché de la suppression du compte client (« …leurs rappels WhatsApp partiront comme prévu ») ; planche 7a de C7 retirée (chargement selon le ticket 046) ; P2 : plus de `phoneTakenMeanwhile`, et l'état « codes suspendus » laisse continuer (numéro déclaré, prouvé plus tard) ; clés renommées et jeu commun `authCode.*`. Les textes exacts sont dans les fiches 027-a à 027-e, 027-z, 040-a à 040-c. Le texte ci-dessous est celui présenté avant la validation.*

*Préparé par le designer le 2026-12-19. Statut d'origine : **à valider par le porteur**. Les textes sont des propositions du designer, **à fixer par le product-owner** ; l'arabe doit être relu par une personne de langue maternelle arabe avant le code. Aucune police n'est téléchargée dans ces maquettes : couleurs et arrondis fidèles, police de ton ordinateur.*

### En bref
- **Le compte du client (C6)** : aux couleurs de Rendo (pas d'un professionnel, car il regroupe les rendez-vous de plusieurs). Titre « Retrouvez tous vos rendez-vous ». Le client tape son numéro WhatsApp (« +212 » déjà écrit, modifiable pour un numéro étranger), reçoit un code sur WhatsApp, le tape : il est dedans. Première fois ou retour, c'est le même chemin. Un lien permet de recevoir plutôt le code par e-mail ; l'écran prévient alors que les rendez-vous ne s'afficheront qu'avec le numéro. Jamais de SMS.
- **Mes rendez-vous (C7)** : « À venir » puis « Passés », chez tous ses professionnels : nom, jour, heure, visio ou sur place, statut. « Heures du Maroc (GMT) » écrit une fois en haut. Un appui ouvre le rendez-vous **dans le thème de son professionnel**, avec les mêmes boutons qu'aujourd'hui (confirmer, annuler, rejoindre la visio).
- **Entré par e-mail** : à la place de la liste, une carte explique que les rendez-vous sont liés au numéro donné en réservant, avec **un seul bouton, « Ajouter mon numéro WhatsApp »**. Ajouter son e-mail est une ligne discrète en bas.
- **Supprimer son compte** client : un encadré dit que le compte est effacé, mais que **les rendez-vous restent chez chaque professionnel, pas annulés, avec leurs rappels**.
- **Après une réservation (C3)** : un encadré discret « Retrouvez tous vos rendez-vous — Facultatif… » avec un bouton à contour « Créer mon compte ». « Terminé » reste le bouton principal.
- **Ta connexion (P1)** : sous Google, un lien « Recevoir plutôt un code sur WhatsApp » ; tu tapes ton mobile, tu reçois un code.
- **Ton profil (P2)** : après « Continuer », un code part sur WhatsApp pour vérifier ton numéro ; tu le tapes sur le même écran, toujours « Étape 1 sur 2 ». Si tu es entré par WhatsApp, l'écran te demande ton adresse e-mail, vérifiée aussi par un code.
- **Tes Réglages (P9)** : nouvelle ligne « Connexion par WhatsApp » (numéro masqué ; en entier depuis la version 2) pour changer de numéro ; l'ancien marche jusqu'à ce que le nouveau soit vérifié.
- Rien de nouveau au périmètre : pas de mot de passe, pas de SMS, pas de recherche de professionnels, pas de « réserver » depuis le compte.

| # | Fichier | Ce que c'est | Ticket |
|---|---|---|---|
| 1 | `c6-compte-client.html` | Connexion ou création du compte client : numéro, code, bascule vers l'e-mail, tous les messages d'erreur, ordinateur, arabe, 200 %, 320 px ; version 3 (2026-12-23, à valider) : bloc « Continuer avec Google », parties 6 et 7 | 027-a, 027-d, 027-g |
| 2 | `c7-mes-rendez-vous.html` | La liste, le compte sans numéro, l'ajout du numéro et de l'e-mail, la suppression du compte, un rendez-vous ouvert dans le thème de son professionnel, chargement, erreur, hors ligne | 027-b, 027-c, 027-d, 027-e, 027-z |
| 3 | `c3-proposition-compte.html` | La proposition de compte après la réservation ; client déjà connecté ; liens « Mes rendez-vous » en bas de C1 et de C4 | 027-a, 027-z |
| 4 | `p1-connexion-whatsapp.html` | P1 avec le code WhatsApp : numéro, code, sans Google, erreurs | 040-b |
| 5 | `p2-preuve-du-numero.html` | P2 : le code qui vérifie le numéro ; numéro vérifié en lecture seule ; l'adresse e-mail pour qui est entré par WhatsApp | 040-a, 040-b |
| 6 | `p9-connexion-whatsapp.html` | Ligne des Réglages et sous-écran pour changer de numéro ; lien « Changer » sur « Votre compte » | 040-c |

Chaque maquette a sa fiche (`.md` du même nom) : textes en français et en arabe avec leur clé, états, police à 200 %, petit écran, clavier et lecteur d'écran, et ce que le développeur devra vérifier.

### Six questions (une proposition par défaut pour chacune ; tu peux toutes les accepter d'un coup)

1. **« Mes rendez-vous » est aux couleurs de Rendo, et chaque rendez-vous s'ouvre dans le thème de son professionnel ?**
   C'est ce que prévoient l'architecture et la fiche des thèmes : la liste mélange plusieurs professionnels, aucun thème n'est « le bon ».
   **Par défaut : oui.**

2. **« Créer mon compte » (après une réservation) ouvre la connexion avec le numéro déjà écrit, mais n'envoie pas le code tout seul ?**
   Le client appuie lui-même sur « Recevoir le code ». Un code ne part (et ne coûte) que s'il le veut.
   **Par défaut : oui.**

3. **Quand le client choisit l'e-mail, l'écran le prévient tout de suite** que ses rendez-vous s'afficheront seulement avec son numéro WhatsApp ?
   Sinon il découvre une page vide et croit à une panne.
   **Par défaut : oui.**

4. **« Prêt en deux minutes » : on garde la vérification du numéro par un code sur ton profil ?**
   Elle ajoute 20 à 40 secondes. Estimation : par Google environ 1 min 10 à 1 min 45 ; par e-mail 1 min 40 à 2 min 35 ; en entrant par WhatsApp (avec l'adresse à vérifier) 1 min 50 à 2 min 40. On chronométrera sur ton téléphone à la fin de l'étape.
   **Par défaut : oui, on la garde, et on en reparle si le chronomètre dépasse nettement.**

5. **Un lien discret « Espace professionnel » en bas de la connexion du client ?**
   Pour un professionnel arrivé là par erreur. Il mène à ta page de connexion.
   **Par défaut : oui.**

6. **La confirmation de suppression du compte client dit que les rappels continuent d'arriver ?**
   C'est vrai (les rappels vont au numéro donné en réservant) et ça évite qu'un client croie avoir annulé. Le product-owner le vérifiera.
   **Par défaut : oui.**

Tu peux tout valider d'un coup, ou me dire en vrac ce qui te plaît et ce qui te déplaît.

### Ce que l'équipe vérifiera sans toi
- Le product-owner : tous les textes (une soixantaine de nouvelles clés, listées dans chaque fiche, partie 9), un jeu commun pour les messages du code (P1, P2, P9, C6, C7), le texte imposé par Meta pour le message du code (modèle `code_connexion`), le cas « réservé avec un autre numéro que celui du compte » sur C3, la relecture de l'arabe.
- L'architecte : adresses des sous-écrans (`/mes-rendez-vous/{id}`, `/mes-rendez-vous/ajouter-numero`, `/mes-rendez-vous/ajouter-adresse`, `/pro/reglages/whatsapp`), comment savoir qu'un numéro n'a pas WhatsApp, passage du numéro de C3 vers C6 sans le mettre dans l'adresse, rendez-vous passés par lots de 20, nom et métier enregistrés avant le code sur P2.
- Le rendu sur ton téléphone Android et dans le navigateur de WhatsApp : ces maquettes n'ont pas pu y être ouvertes.

---

## Étape 8 « Notifications, appli Android et confidentialité » — trois maquettes validées

*Préparé par le designer le 2026-12-19. Statut : **validées par le porteur le 2026-12-19 (décision 52)** : « oui pour tout sauf pour l'écran de démarrage, je veux que le nom Rendo apparaisse aussi sous le logo ». Retouches faites le même jour (versions 2) : **nom « Rendo » sous le symbole sur l'écran de démarrage** (planche 2b de `site-installable.html`, avec la limite d'Android expliquée) ; **date entière** dans chaque notification, jamais « aujourd'hui » ni « demain » (décision du PO) ; corrections du PO et de l'architecte (deux adresses pour la confidentialité, texte final du PO). Les textes exacts sont dans les tickets 023, 024, 025 et 037 ; l'arabe doit être relu par une personne de langue maternelle arabe avant la fusion. Le texte ci-dessous est celui présenté avant la validation.*

### En bref
- **Sans réseau** : quand une page de Rendo ne peut pas s'ouvrir, une page simple s'affiche à la place de l'erreur du navigateur : « Pas de connexion internet », ce qu'il faut vérifier, et « Réessayer ». Dès que le réseau revient, la page demandée s'ouvre toute seule. Elle est **aux couleurs de Rendo**, en **français et en arabe à la fois** : le téléphone la garde une fois pour toutes, sans savoir à quel professionnel ni dans quelle langue on était (et sans rien garder de personnel).
- **L'appli installée** : l'icône crème et prune avec **« Rendo »** dessous, un écran de démarrage crème avec le symbole, la barre du haut du téléphone crème puis à la couleur de ton thème. L'heure et la batterie restent visibles ; seule la barre d'adresse disparaît.
- **Notifications** : une ligne « Notifications » dans tes Réglages ouvre un écran qui explique, montre un **exemple**, et propose **un seul bouton, « Activer les notifications »**. Une notification d'essai part tout de suite pour que tu voies que ça marche. Si le téléphone les a bloquées, l'écran donne les trois étapes pour les débloquer, selon ton appareil. Sur iPhone, il explique d'abord comment mettre Rendo sur l'écran d'accueil.
- **Ce que dit une notification** : en titre, ce qui s'est passé (« Nouveau rendez-vous », « Rendez-vous confirmé », « Rendez-vous annulé par le client ») ; dessous, qui et quand (« Karim Benali · demain à 14 h 30 »). **Jamais** le numéro du client, ni ton métier, ni « visio » ou « sur place ». Un appui ouvre le rendez-vous.
- **La page « Confidentialité »** : aux couleurs de Rendo, en français et en arabe. En haut, **quatre phrases « En bref »** (le minimum gardé, rien n'est vendu, la visio jamais enregistrée, tout peut être corrigé ou effacé), puis sept parties : qui est responsable, les données, pourquoi, où elles vont, combien de temps, vos droits, les cookies. Ton **adresse de contact et le nom du responsable viennent de réglages que tu saisis** dans Render : ils ne sont jamais écrits dans le code public.
- On la trouve sous le formulaire de réservation, sur la connexion, la page de présentation, la page de suppression du compte, et dans tes Réglages (dernière ligne, aussi dans l'appli).
- Rien de nouveau au périmètre : pas d'invitation à installer l'appli, pas de notification au client, pas de bandeau de cookies (il n'y a que des cookies nécessaires).

| # | Fichier | Ce que c'est | Ticket |
|---|---|---|---|
| 1 | `site-installable.html` | Page « hors ligne » (téléphone, ordinateur, nouvel essai raté, 200 %), icône et nom sur l'écran d'accueil (Android, iPhone), écran de démarrage, couleur de la barre du haut, fenêtre sur ordinateur, valeurs du manifeste | 023, 025 |
| 2 | `notifications.html` | Ligne des Réglages ; écran « Notifications » (à activer, question du téléphone, activées, bloquées, iPhone, navigateur incompatible, échec, 200 %) ; les notifications sur l'écran verrouillé, en arabe, sur ordinateur, regroupées, et la variante sans nom | 024 |
| 3 | `confidentialite.html` | La page entière sur ordinateur ; téléphone en français (depuis les Réglages) et en arabe ; les services en cartes ; 200 % ; où se trouvent les liens | 037 |

Chaque maquette a sa fiche (`.md` du même nom) : textes en français et en arabe avec leur clé, états, police à 200 %, petit écran, clavier et lecteur d'écran, et ce que le développeur devra vérifier.

### Quatre questions (une proposition par défaut pour chacune ; tu peux toutes les accepter d'un coup)

1. **La page « hors ligne » est aux couleurs de Rendo (pas de ton thème), en français et en arabe à la fois ?**
   Le téléphone garde une seule page pour tout le site ; pour l'habiller de ton thème, il faudrait garder dans le téléphone des informations sur toi, ce que l'architecture exclut. C'est la même mise en page que la page « introuvable » que tu as validée.
   **Par défaut : oui.**

2. **La notification montre le nom du client et le moment (« Karim Benali · demain à 14 h 30 ») ?**
   Jamais son numéro ni ton métier. Sur l'écran verrouillé, c'est le réglage de ton téléphone (« masquer le contenu sensible ») qui décide de cacher ou non le nom. L'autre choix, plus discret mais moins utile : « Nouveau rendez-vous — demain à 14 h 30 », sans le nom (planche 4f). Le product-owner vérifiera aussi ce point.
   **Par défaut : oui, avec le nom.**

3. **Les notifications s'activent seulement depuis tes Réglages** (rien ne s'affiche sur l'agenda pour te les proposer) ?
   C'est ce que prévoit le ticket. Si, à l'essai, des professionnels ne les trouvent pas, on pourra ajouter un petit encadré sur l'agenda.
   **Par défaut : oui.**

4. **Quel nom apparaît comme responsable sur la page « Confidentialité » ?** (question déjà posée au découpage ; l'adresse est choisie depuis le 2026-12-18)
   Ce nom est public (page et fiche du Play Store). Tu le saisis toi-même comme réglage dans Render, comme l'adresse.
   **Par défaut : le nom de ta structure légale si elle existe, sinon ton nom.**

Tu peux tout valider d'un coup, ou me dire en vrac ce qui te plaît et ce qui te déplaît.

### Ce que l'équipe vérifiera sans toi
- Le product-owner : tous les textes, et le texte final de la page « Confidentialité » (pays de Meta, rôle du professionnel pour les données de ses clients, « nous répondons dans les 10 jours », mention de la CNDP) ; la relecture de l'arabe.
- L'architecte : noms des réglages (`CONTACT_EMAIL`, nom du responsable, numéro de la CNDP), durées des codes et des journaux, services qui transmettent les notifications, pages qui proposent l'installation (pas celles de tes clients), barre du téléphone gardée.
- Le devops (appli Android) : couleurs de l'écran de démarrage, comportement de la barre du haut et de la question « Autoriser » dans l'appli.
- Le rendu sur ton téléphone Android, dans l'appli, sur un iPhone et sur Windows : ces maquettes n'ont pas pu y être ouvertes.
- Après ta validation : l'icône et l'image de présentation de la fiche du Play Store (ticket 026).

---

## Étape 7 « Tes clients, tes réglages et ton thème » — six maquettes validées

*Préparé par le designer le 2026-12-18. Statut : **validé par le porteur le 2026-12-18** (« oui » ; décision 50, avec les cinq réponses par défaut). Les textes sont des propositions du designer, **à fixer par le product-owner** ; l'arabe doit être relu par une personne de langue maternelle arabe avant le code. Dans ces maquettes, aucune police n'est téléchargée : les couleurs et les arrondis des thèmes sont fidèles, la police est celle de ton ordinateur.*

### En bref
- **Vos clients (P7)** : en haut, tes rendez-vous **ce mois-ci, le mois dernier et depuis le début** (les annulés comptés à part) ; dessous, un champ pour chercher un client, puis la liste : le nom, le nombre de rendez-vous et la date du prochain (ou du dernier). Ceux qui ont un rendez-vous à venir passent en premier. Au-delà de 50 clients, « Voir plus de clients ».
- **La fiche d'un client (P8)** : son numéro, trois nombres (à venir, passés, annulés), ses rendez-vous à venir puis son historique ; chacun s'ouvre comme dans l'agenda. Si un rendez-vous a été pris sous un autre nom (« Adam » sur la fiche de sa mère), la ligne le dit.
- **Supprimer un client** : tout en bas de sa fiche, à contour framboise avec une corbeille. Un encadré dit ce qui sera effacé, avec les vrais nombres, et que le client **ne recevra aucun message**.
- **Réglages (P9)** : Votre compte, Vos créneaux, Votre lien, Thème, la langue (un appui sur « العربية » suffit), et Se déconnecter. Chaque ligne montre sa valeur (ton nom, ton lien, ton thème). Des places sont gardées pour les notifications, la connexion par WhatsApp et la confidentialité (étapes 8 et 9).
- **Thème (P10)** : le menu que tu as validé le 2026-12-14, dessiné en détail : trois cartes avec une miniature de ta page, un grand aperçu sur ordinateur, « Appliquer ce thème », et tout ton espace change aussitôt.
- **Votre compte (P11)** : ton nom et ton métier à corriger (« Votre lien ne change pas » est écrit), ton adresse et ton numéro de connexion (en lecture seule), et en bas « Supprimer mon compte » : un encadré dit combien de rendez-vous seront annulés, que tes clients recevront le message WhatsApp d'annulation, puis que tout sera effacé dans l'heure.
- **La page publique « Supprimer votre compte »** demandée par Google Play, aux couleurs de Rendo, et la page qui s'affiche juste après la suppression.
- Rien de nouveau au périmètre : ni graphique, ni notes sur les clients, ni « prendre un rendez-vous pour un client », ni export, ni abonnement.

| # | Fichier | Ce que c'est | Ticket |
|---|---|---|---|
| 1 | `p7-clients.html` | Vos clients : nombres, recherche, liste ; vide, sans résultat, erreur, 1 000 clients | 019 |
| 2 | `p8-fiche-client.html` | Fiche d'un client et sa suppression en deux temps | 019, 035 |
| 3 | `p9-reglages.html` | Réglages, passage en arabe, retour après enregistrement | 020 (et les lignes de 032-z, 034) |
| 4 | `p10-theme.html` | Choisir et appliquer un thème, avant et après, téléphone et ordinateur | 032-z |
| 5 | `p11-votre-compte.html` | Corriger son nom et son métier ; supprimer son compte | 034, 036 |
| 6 | `suppression-compte.html` | Page publique pour Google Play, page « en cours de suppression », message à la connexion | 036 |

Chaque maquette a sa fiche (`.md` du même nom) : textes en français et en arabe avec leur clé, états, police à 200 %, petit écran, clavier et lecteur d'écran, et ce que le développeur devra vérifier.

### Cinq questions (une proposition par défaut pour chacune ; tu peux toutes les accepter d'un coup)

1. **Un champ « Chercher un client » sur « Vos clients » (nom ou numéro) ?**
   Sans lui, retrouver un client parmi 300 sur un téléphone est long. Il ne garde rien de nouveau.
   **Par défaut : oui.**

2. **Quand tu supprimes un client, ses rendez-vous à venir sont supprimés sans message WhatsApp, et l'encadré te le dit (« Pensez à prévenir ce client vous-même ») ?**
   Le plus souvent, c'est le client qui a demandé l'effacement. L'autre choix : annuler d'abord ses rendez-vous avec le message d'annulation habituel.
   **Par défaut : oui, sans message** (proposition de l'architecte, à confirmer aussi par le product-owner).

3. **« Se déconnecter » seulement dans les Réglages, et ton nom en bas du menu ouvre « Votre compte » ?**
   Le ticket remplace le lien provisoire du bas du menu ; ton nom y reste, et devient un raccourci vers « Votre compte ».
   **Par défaut : oui.**

4. **Quand tu supprimes ton compte : tes rendez-vous à venir sont annulés, tes clients reçoivent le message WhatsApp d'annulation, puis tout est effacé dans l'heure ?**
   L'autre choix (plus simple à construire, plus lourd pour toi) : refuser la suppression tant qu'il reste des rendez-vous à venir.
   **Par défaut : oui, annuler, prévenir, puis effacer dans l'heure.**

5. **Les nombres de « Vos rendez-vous » comptent les rendez-vous à venir et passés, et les annulés sont montrés à part (« 18 rendez-vous, 2 annulés en plus ») ?**
   « 18 » veut alors dire « 18 séances tenues ou prévues ».
   **Par défaut : oui.**

Tu peux tout valider d'un coup, ou me dire en vrac ce qui te plaît et ce qui te déplaît.

### Ce que l'équipe vérifiera sans toi
- Les textes (product-owner), dont les pluriels arabes, le libellé « Appliquer ce thème » (le ticket disait « Enregistrer ») et les phrases qui ne doivent pas dire si le client ou le professionnel est un homme ou une femme ; la relecture de l'arabe.
- Des points techniques (architecte) : recherche sans accents et par chiffres du numéro, retour de l'écran d'un rendez-vous vers la fiche du client, enregistrement de la langue, polices du menu « Thème », durée des copies de secours pour la page publique.
- Le rendu sur un vrai téléphone, dans l'appli Android, avec la police au maximum : ces maquettes n'ont pas pu y être ouvertes.
- La page publique attend ta réponse déjà demandée sur **le nom et l'adresse de contact** de la page « Confidentialité ».

---

## Étape 6 « La visio » — une maquette, validée

*Préparé par le designer le 2026-12-17. Statut : **validé par le porteur le 2026-12-17** (décision 46, « oui pour tout »). Les textes sont des propositions du designer, **à fixer par le product-owner** ; l'arabe doit être relu par une personne de langue maternelle arabe avant le code.*

### En bref
- **Le chemin du client** : il touche « Rejoindre la visio » dans son rappel WhatsApp ; la page s'ouvre dans son navigateur et lui demande tout de suite la caméra et le micro (le navigateur l'impose) ; il se voit, puis appuie sur **« Entrer dans la visio »**. Trois appuis en tout, rien à installer, aucun champ à remplir.
- **L'entrée** est aux couleurs du professionnel ; **la salle est sombre et la même pour tous** : l'image de l'autre en entier, la sienne en petit, et **trois gros boutons avec leur mot** : « Micro », « Caméra », « Raccrocher ». Rien d'autre (ni discussion écrite, ni partage d'écran, ni enregistrement). « Rien n'est enregistré » est écrit sous le bouton d'entrée.
- **Quand ça ne va pas**, un message dit quoi faire : réseau faible (« Coupez votre caméra pour mieux entendre »), reconnexion automatique, puis « Réessayer » ; caméra refusée (« Entrer sans caméra ») ; lien ouvert dans Instagram (« Ouvrez ce lien dans Chrome ou Safari » et « Copier le lien ») ; trop tôt (l'heure d'ouverture) ; rendez-vous annulé ou terminé ; lien plus valable (la même page que pour C4).
- **Le bouton « Rejoindre la visio »** remplace les zones jaunes de l'étape 5 : sur la page du client (C4) et sur ton rendez-vous (P6), il devient le bouton plein de 15 minutes avant le début à 30 minutes après la fin ; avant, une phrase dit à quelle heure la visio ouvrira. Dans ton agenda, l'étiquette **« Visio ouverte »** te signale le rendez-vous.
- Côté client, les heures portent « (heure du Maroc, GMT) » ; côté professionnel, aucune mention.
- Rien de nouveau au périmètre.

| # | Fichier | Ce que c'est | Ticket |
|---|---|---|---|
| 1 | `c5-visio.html` | Entrée (téléphone, ordinateur, fr et ar, trois thèmes), salle (téléphone droit et en largeur, ordinateur), réseau faible et erreurs, police à 200 % et 320 px, boutons « Rejoindre la visio » sur C4, P6 et l'agenda, couleurs de la salle | 022-c, 022-e, 022-d |

Fiche pour l'équipe : `c5-visio.md` (textes avec leurs clés, états, critères d'acceptation, questions au PO et à l'architecte).

### Cinq questions (une proposition par défaut pour chacune ; tu peux toutes les accepter d'un coup)

1. **La demande d'accès à la caméra et au micro part dès l'arrivée sur la page**, sans bouton « Activer la caméra » en plus ?
   Un appui de moins à chaque visio ; l'explication est à l'écran pendant que le navigateur pose sa question.
   **Par défaut : oui.**

2. **On garde le bouton « Entrer dans la visio »** : le client se voit (et peut couper sa caméra) avant d'être vu, plutôt que d'entrer directement ?
   **Par défaut : oui** (c'est ce que prévoyait déjà l'architecture validée).

3. **Pendant la fenêtre de la visio, « Je confirme » disparaît de la page du client**, et « Rejoindre la visio » devient le seul bouton plein ?
   Un écran, une action principale ; venir à la visio vaut présence. Ton agenda continue d'afficher « Réservé » s'il n'avait pas confirmé.
   **Par défaut : oui.**

4. **Le client arrivé trop tôt voit l'heure d'ouverture, et la page s'ouvre toute seule à cette heure-là** s'il la garde ouverte ?
   S'il touche le bouton dans le rappel de la veille, la page lui dit de revenir le lendemain avec ce même bouton.
   **Par défaut : oui.**

5. **« Raccrocher » sans confirmation**, avec « Revenir dans la visio » juste après en cas d'erreur ?
   **Par défaut : oui.**

Tu peux tout valider d'un coup, ou me dire en vrac ce qui te plaît et ce qui te déplaît.

### Ce que l'équipe vérifiera sans toi
- Les textes (product-owner), dont les mots arabes de la visio et de « Raccrocher », et les phrases qui ne doivent pas dire si le professionnel est un homme ou une femme ; la relecture de l'arabe par une personne de langue maternelle arabe.
- Des points techniques (architecte) : la demande d'accès dès l'arrivée sur chaque navigateur, la détection des navigateurs d'Instagram ou de Facebook, l'écran qui reste allumé pendant la visio, le bouton qui apparaît tout seul à l'heure d'ouverture.
- Le rendu sur un vrai Android et un iPhone emprunté (ticket 022-z) : ces maquettes n'ont pas pu y être ouvertes.

---

## Étape 5 « Les rappels WhatsApp et l'annulation » — deux maquettes et les textes des messages, validées

*Préparé par le designer le 2026-12-16 (accord du porteur du 2026-12-16 : « Oui, lance »), version 2 du même jour avec l'avis du product-owner (`docs/revues/2026-12-16-maquettes-etape-5-po.md`). Statut : **validé par le porteur le 2026-12-16** (décision 45, « OUI A TOU »). Les textes sont fixés par le product-owner ; l'arabe doit encore être relu par une personne de langue maternelle arabe avant le code.*

### En bref
- **P6, le rendez-vous vu par toi** : le nom du client, le jour, l'heure, visio ou sur place, son numéro, et une carte « Messages WhatsApp » qui dit **s'il a répondu** (« Pas encore de réponse », « A confirmé le… », « A annulé le… ») et où en est chaque rappel (« Prévu », « Envoyé », « Reçu », « Lu », « Échec », « Pas envoyé »).
- **Annuler se fait en deux temps** : « Annuler le rendez-vous » (à contour, jamais plein), puis un encadré qui **montre le message exact que ton client recevra** sur WhatsApp, et « Oui, annuler le rendez-vous ». Après l'annulation : « Le message WhatsApp sera envoyé à {client} dans quelques minutes. » Plus de bouton « Annuler » une fois le rendez-vous commencé.
- **Tant que WhatsApp n'est pas branché pour de vrai**, aucun message ne part : l'écran ne montre alors ni le message ni de phrase d'envoi, et te dit « Pensez à prévenir {client} vous-même. » (planches 2g à 2i de P6). Ainsi l'écran ne promet jamais un message qui ne partira pas.
- **Un rappel en échec** (numéro sans WhatsApp) se voit dans ton agenda par l'étiquette « Message en échec ».
- **C4, la page du client** ouverte depuis le lien du rappel : la même carte que la confirmation de réservation, l'heure « (heure du Maroc, GMT) », et selon le cas « Je confirme », « Annuler le rendez-vous » ou « Choisir un autre créneau ». Elle s'ouvre **dans la langue du rendez-vous** (celle du message que le client vient de lire), avec le lien « العربية » / « Français » en haut pour changer.
- **Les trois messages WhatsApp** (rappel, rappel visio pour l'étape 6, annulation), en français et en arabe, avec les boutons « Je confirme » et « J'annule » (« أؤكد الموعد » et « أُلغي الموعد ») : `messages-whatsapp.md` et la section 5 de la planche C4.
- La place du bouton « Rejoindre la visio » (étape 6) est seulement **marquée en jaune** sur les planches.
- Rien de nouveau au périmètre : ni paiement, ni report de rendez-vous, ni bouton « renvoyer le rappel ».

| # | Fichier | Ce que c'est | Ticket |
|---|---|---|---|
| 1 | `p6-rendez-vous.html` | Le rendez-vous côté professionnel (ordinateur et téléphone), l'annulation avec l'aperçu du message, l'état des messages, l'annulation tant que WhatsApp n'est pas branché ; et l'étiquette « Message en échec » dans l'agenda | 018, 021-f |
| 2 | `c4-votre-rendez-vous.html` | La page du client ouverte depuis le rappel : à venir, confirmé, annulé, commencé, passé, lien plus valable ; en bas, les messages WhatsApp | 021-e |
| 3 | `messages-whatsapp.md` | Textes exacts des messages (fixés par le product-owner), règles de Meta | 021-c, 021-z, 022-d |

### Cinq questions (une proposition par défaut pour chacune ; tu peux toutes les accepter d'un coup)

Le product-owner a vérifié les quatre premières : elles restent dans le périmètre de la première version et ne contredisent rien de « ce que le produit ne fait pas ». **Il recommande oui aux quatre.**

1. **Sur la page du client (C4), un bouton « Je confirme » en plus de « Annuler » ?**
   Le ticket prévoyait seulement l'annulation. Avec « Je confirme » (même effet que le bouton du rappel), un client qui ouvre la page pour vérifier l'heure confirme sur place ; sans lui, le seul bouton de la page serait l'annulation.
   **Par défaut : oui** (recommandé par le product-owner).

2. **Après une annulation, la page du client propose « Choisir un autre créneau » (ta page de réservation) ?**
   Ce n'est pas un « report » : le client refait simplement une réservation chez toi. Aucun autre professionnel n'est montré.
   **Par défaut : oui** (recommandé par le product-owner).

3. **Avant d'annuler, on te montre le message exact que ton client recevra ?**
   Tu sais ce qui part et tu n'as pas à lui écrire toi-même (sauf si ses rappels n'arrivent pas : l'écran te le dit). **Seulement quand le message partira vraiment** : tant que WhatsApp n'est pas branché, l'écran te demande de prévenir ton client toi-même (planches 2g à 2i de P6).
   **Par défaut : oui, avec cette condition** (recommandé par le product-owner).

4. **Sur ton rendez-vous, la carte « Messages WhatsApp » montre la réponse du client et l'état de chaque rappel ?**
   « Pas encore de réponse » est l'information la plus utile ; un rappel en échec (numéro sans WhatsApp) se voit aussi dans l'agenda, avec l'étiquette « Message en échec », pour que tu préviennes ton client.
   **Par défaut : oui** (recommandé par le product-owner).

5. **Peux-tu acheter le domaine `rendo.ma` avant qu'on dépose les messages WhatsApp chez Meta (ticket 021-z) ?**
   L'adresse est écrite en toutes lettres dans les messages (`https://rendo.ma/rdv/…`). Une fois les messages acceptés par Meta, changer d'adresse oblige à redéposer les six versions et à attendre un nouvel accord. Pour l'essai réel du 021-z, le lien doit déjà ouvrir la page. Le domaine était libre le 2026-12-14 (34,99 USD la première année) ; quelqu'un d'autre peut le prendre d'ici là.
   **Par défaut : on écrit `rendo.ma` dans les messages et on attend que tu l'aies acheté pour les déposer chez Meta. Recommandation : l'acheter maintenant.**

Tu peux tout valider d'un coup, ou me dire en vrac ce qui te plaît et ce qui te déplaît.

### Ce que l'équipe vérifiera sans toi
- La relecture de l'arabe par une personne de langue maternelle arabe, en particulier le bouton « أُلغي الموعد » (« j'annule le rendez-vous ») et la phrase de la page « lien plus valable ».
- Les règles de Meta, à revérifier au branchement réel (ticket 021-z) : espaces du français gardées ou non, rendu des messages sur un vrai téléphone.
- Quatre points techniques (architecte) : la raison d'un rappel « Pas envoyé », le retour de P6 vers l'agenda sur le bon affichage, l'interrupteur qui cache l'aperçu du message tant que WhatsApp n'est pas branché, et la langue de C4 (langue du rendez-vous avant celle du navigateur).

---

## Étape 4 « Le client réserve » — cinq maquettes à valider

*Préparé par le designer le 2026-12-15. Statut : **à valider par toi**. Les textes sont aussi relus par le product-owner ; l'arabe doit être relu par une personne de langue maternelle arabe avant le code.*

### En bref
- Voici le chemin d'un **client** qui reçoit le lien d'un professionnel : il choisit une heure (C1), donne son nom et son numéro WhatsApp (C2), et voit que c'est réservé (C3). Puis l'**agenda** du professionnel, où le rendez-vous apparaît tout seul (P5). Et la petite **carte qui s'affiche** quand le lien est collé dans WhatsApp ou Instagram.
- Le client fait **trois gestes** au minimum : une heure, « Réserver » (après avoir tapé son nom ; le « +212 » est déjà écrit), « Terminé ».
- Les pages du client sont **aux couleurs du thème du professionnel** (Argile, avec à chaque fois des vues en Nuit et safran et en Encre).
- Côté client, chaque heure est suivie de « (heure du Maroc, GMT) » ou de « Heures du Maroc (GMT) » une seule fois ; côté professionnel, **aucune mention** (ta décision 26).
- Rien de nouveau ajouté au périmètre : ni paiement, ni annuaire, ni fonction propre à un métier.

| # | Fichier | Ce que c'est | Ticket |
|---|---|---|---|
| 1 | `apercu-du-lien.html` | La carte qui s'affiche dans WhatsApp ou Instagram quand le professionnel colle son lien | 017 |
| 2 | `c1-choisir-un-creneau.html` | La page du lien : le professionnel, une bande de jours, les heures du jour avec « Visio » ou « Sur place » sous chaque heure | 014 |
| 3 | `c2-vos-coordonnees.html` | Le créneau rappelé, deux champs (nom, numéro WhatsApp), « Réserver » | 015 |
| 4 | `c3-rendez-vous-reserve.html` | « Votre rendez-vous est réservé » : jour, heure, visio ou sur place, l'annonce des rappels WhatsApp, « Terminé » | 015 |
| 5 | `p5-agenda.html` (version 2) | L'accueil du professionnel : ses rendez-vous en **trois affichages, Jour, Semaine et Mois** (ta décision 40), avec leur statut ; le bouton « Votre lien de réservation » reste en haut | 016 |

**Version 2 de l'agenda (P5), à valider** — après ta décision 40 :
- En haut de l'agenda : « Jour », « Semaine », « Mois », puis « Aujourd'hui » et deux flèches pour avancer ou reculer.
- À la première ouverture : le jour sur téléphone, la semaine sur ordinateur ; ensuite, chaque appareil rouvre l'agenda sur le dernier affichage choisi.
- **Semaine** : une grille (un jour par colonne) sur ordinateur ; **sur téléphone, les sept jours l'un sous l'autre** (une grille de 7 colonnes serait illisible à cette taille). C'est ma proposition.
- **Mois** : chaque jour porte le nombre de ses rendez-vous ; un appui ouvre ce jour.
- Si un client réserve un jour qui n'est pas à l'écran, un encadré le signale avec « Voir ce jour ».

Chaque maquette a sa fiche (`.md` du même nom) : textes en français et en arabe avec leur clé, règles, états (chargement, vide, aucun créneau, créneau pris entre-temps, hors ligne, erreur, noms très longs), grande police, petit écran, et ce que le développeur devra vérifier.

### Ce que tu valides
1. **La page du lien (C1)** : le jour le plus proche déjà choisi, les heures rangées en « Matin, Après-midi, Soir », le mode écrit sous chaque heure, et **la bande de jours qu'on fait glisser** (sept jours côte à côte ne tiennent pas sur un téléphone avec des cases assez grandes pour le doigt).
2. **« Vos coordonnées » (C2)** : deux champs seulement ; « +212 » déjà écrit mais modifiable pour un numéro étranger ; la courte phrase sur ce que deviennent le nom et le numéro.
3. **La confirmation (C3)** : ce qu'elle redit et l'annonce des rappels (« la veille, puis une heure avant » ; seulement « une heure avant » si le rendez-vous est dans moins de 24 heures).
4. **L'agenda (P5)** : une liste jour par jour ; les mots « Réservé », « Confirmé », « Annulé par le client », « Annulé par vous », « Passé », « Nouveau ».
5. **L'aperçu du lien** : titre « Nadia Tazi · Prendre rendez-vous », et l'image.

Tu peux tout valider d'un coup, ou me dire en vrac ce qui te plaît et ce qui te déplaît.

### Six questions (une proposition par défaut pour chacune ; tu peux toutes les accepter d'un coup)

1. **Sur la page du lien, un appui sur une heure ouvre directement « Vos coordonnées », sans bouton « Continuer » ?**
   Un geste de moins pour chaque client ; s'il s'est trompé d'heure, « Changer » le ramène en un geste.
   **Par défaut : oui, pas de « Continuer ».**

2. **Sur « Vos coordonnées », une courte phrase d'information suffit, sans case à cocher ?**
   La phrase dit à qui vont le nom et le numéro (le professionnel, WhatsApp) et que le client peut les faire corriger ou effacer ; le détail est sur la page « Confidentialité ». Une case ralentirait chaque réservation. Le product-owner vérifie que cela suffit pour la CNDP.
   **Par défaut : pas de case.**

3. **Pour un rendez-vous sur place, la confirmation dit « À l'adresse convenue avec Nadia Tazi » ?**
   Le profil du professionnel n'a pas d'adresse dans la première version. Ajouter un champ « adresse » serait une fonction nouvelle, hors du périmètre validé.
   **Par défaut : oui, pas d'adresse pour l'instant ; on regarde aux entretiens si les professionnels la demandent.**

4. **« Terminé » ramène le client sur la page du professionnel ?**
   Il faut une fin claire ; c'est la page d'où il vient.
   **Par défaut : oui.**

5. **L'agenda est une liste jour par jour, la même sur ordinateur et sur téléphone, plutôt qu'une grille de semaine ?**
   Une grille serait surtout faite de cases vides et peu lisible sur téléphone ; la liste se lit d'un coup d'œil. Une vue en semaine pourra venir plus tard si les professionnels la demandent.
   **Par défaut : la liste.**
   *Réponse du porteur le 2026-12-15 (décision 40) : trois affichages, jour, semaine et mois. Voir la version 2 de P5 ci-dessus.*

6. **L'image de l'aperçu du lien porte les initiales du professionnel (version A) ?**
   Version A : ses initiales au centre, aux couleurs de son thème : chaque aperçu est à lui. Version B : une image fixe par thème, sans initiales, plus simple à faire mais la même pour tous.
   **Par défaut : version A.**

Et un choix que j'ai fait sans te le demander : sur l'agenda, **« Votre lien »** est aussi dans le menu (Agenda, Clients, Votre lien, Réglages), en plus du bouton en haut de l'agenda.

### Ce que l'équipe vérifiera sans toi
- Les textes (product-owner), dont la phrase d'information de C2 ; la relecture de l'arabe, avec les jours abrégés de la bande (« اثنين، ثلاثاء… »).
- Les points techniques signalés dans les fiches (longueur du nom du client, « nouveau » depuis la dernière visite, poids de l'image d'aperçu).
- Le rendu sur un vrai téléphone, dans le navigateur intégré de WhatsApp et d'Instagram, avec la police au maximum : ces maquettes n'ont pas pu y être ouvertes.

---

## Validées par le porteur le 2026-12-15 : deux maquettes

*Préparé par le designer le 2026-12-15. Statut : **validées par le porteur le 2026-12-15** (« Oui, je valide », décision 36 de `docs/decisions.md`). Textes de P2 fixés par le product-owner ; textes de la page « introuvable » proposés par le designer, fixés ensuite par le product-owner ; l'arabe reste à faire relire par une personne de langue maternelle arabe.*

| # | Fichier | Ce qui change ou ce que c'est | Ticket |
|---|---|---|---|
| 1 | `p2-votre-profil.html` (version 2) | « Votre profil » demande maintenant **votre numéro WhatsApp** (ta décision 34), sous le nom et le métier, séparé par un trait. « +212 » est déjà écrit ; une petite phrase dit « Il sert à vous connecter. Vos clients ne le voient pas. » L'aperçu sur ordinateur ne montre jamais le numéro. Messages si le numéro est incomplet, fixe ou étranger, ou déjà utilisé. Toujours « Étape 1 sur 3 » et un seul bouton « Continuer ». | 009 |
| 2 | `page-introuvable.html` (nouvelle) | La page qui s'affiche quand une adresse ne mène à rien (faute de frappe, vieux lien, professionnel qui a supprimé son compte). Aux couleurs du produit, en **français puis arabe** sur la même page quand le site ne connaît pas la langue du visiteur. Un dessin (le « jour entouré » du logo, mais vide), un titre, une phrase, un bouton « Aller à l'accueil ». Aucun « 404 » à l'écran. | 032-b, 014 |

**Ce que tu valides** :
1. Sur « Votre profil » : la place du numéro (en dernier, sous un trait), le « +212 » déjà écrit, la phrase « Vos clients ne le voient pas ».
2. Sur la page « introuvable » : la mise en page en deux langues (côte à côte sur ordinateur, l'une sous l'autre sur téléphone), le dessin, et la phrase « Si un professionnel vous a envoyé ce lien, demandez-lui le bon. »

**Ce que ça coûte en temps** : le numéro ajoute un champ à la mise en route. Avec Google : 8 gestes au lieu de 7, environ 45 à 75 secondes en tout. Avec le code par e-mail : 11 gestes au lieu de 10, 80 à 125 secondes, à la limite des deux minutes si l'e-mail tarde (estimations, pas des mesures).

Tu peux tout valider d'un coup, ou me dire en vrac ce qui te plaît et ce qui te déplaît.

---

## Maquettes de l'étape 3 — validées

*Statut : **validées par le porteur le 2026-12-14** (« Je valide tout », décision 23 de `docs/decisions.md`), avec les trois réponses par défaut.*

*Préparé par le designer le 2026-12-14. Statut d'origine : à valider par toi (validé depuis, voir ci-dessus). Les textes sont aussi relus par le product-owner ; les textes arabes doivent être relus par une personne dont l'arabe est la langue maternelle avant le code.*

### En bref
- Voici les **six maquettes** des écrans de l'étape 3 : ta page de présentation, et le chemin d'un professionnel de « Créer votre compte » jusqu'à son lien partagé sur WhatsApp.
- Chaque maquette est **une page à ouvrir d'un double-clic** (fichier `.html`). Un bandeau jaune en haut rappelle que ce sont des maquettes : les noms et les créneaux sont des exemples.
- Chaque maquette a sa **fiche** (fichier `.md` du même nom) pour l'équipe : textes, règles, ce que le développeur devra vérifier.
- Tu peux **cliquer** sur les cases, les durées et les choix « Visio | Sur place » : ils réagissent. Le reste ne fait rien (ce sont des images de l'écran).
- Le chemin complet tient en **7 gestes avec Google** (aucun champ à taper) et **10 gestes avec un code par e-mail** (3 champs). Estimation : moins d'une minute avec Google, une minute et demie avec l'e-mail. Le vrai chronométrage se fera sur la recette.

## L'ordre conseillé pour les regarder

| # | Fichier | Ce que c'est | Ticket |
|---|---|---|---|
| 1 | `page-de-presentation.html` | La page du produit, en entier, en français et en arabe | 033 |
| 2 | `p1-connexion.html` | Créer son compte ou se connecter : Google, ou un code reçu par e-mail | 008, 013 |
| 3 | `p2-votre-profil.html` | Étape 1 sur 3 : son nom et, s'il veut, son métier (version 1 validée ; la version 2, avec le numéro WhatsApp, est à valider : voir plus haut) | 009 |
| 4 | `p3-vos-creneaux.html` | Étape 2 sur 3 : la durée, les propositions à cocher, la semaine, visio ou sur place pour chaque plage | 010 |
| 5 | `p4-votre-lien.html` | Étape 3 sur 3 : « Votre lien est prêt », « Partager sur WhatsApp » | 011 |
| 6 | `elements-de-base.html` | Les briques communes (boutons, champs, messages, menu) dans les trois thèmes et l'identité du produit | 007, 032-a |

Les écrans 1 et 2 sont dans l'identité du produit (« Carnet », crème et prune), **sans aucune mention des thèmes**. Les écrans 3 à 5 sont dans le thème « Argile », que reçoit tout nouveau compte, avec à chaque fois une vue en « Nuit et safran » et une en « Encre » pour montrer que rien ne bouge d'un thème à l'autre.

Dans chaque maquette : téléphone et ordinateur, français et arabe, puis les cas particuliers (chargement, erreur, hors ligne, texte très long, grande police).

## Ce que tu valides
1. **La page de présentation** : l'ordre des blocs et ce qu'elle dit (rien d'inventé : pas de prix, pas de témoignage, pas de chiffre).
2. **Le parcours P1 → P4** : une seule page pour « créer son compte » et « se connecter » ; puis trois étapes numérotées, sans menu, jusqu'au lien.
3. **L'écran des créneaux** : la durée en un geste (60 minutes déjà choisies), les trois propositions à cocher, et « Visio | Sur place » sur chaque plage.
4. **L'écran du lien** : « Partager sur WhatsApp » en bouton principal, « Copier le lien » en second, et le message envoyé avec le lien : « Bonjour, vous pouvez prendre rendez-vous avec moi ici : {lien} ».
5. **Les briques communes** : leur allure dans les trois thèmes.

Tu peux tout valider d'un coup, ou me dire en vrac ce qui te plaît et ce qui te déplaît.

## Trois questions (une proposition par défaut pour chacune ; tu peux toutes les accepter d'un coup)

1. **Pendant la mise en route (profil, créneaux, lien), on cache le menu et on affiche seulement « Étape 1 sur 3 », « 2 sur 3 », « 3 sur 3 » ?**
   Le professionnel n'a qu'un chemin, vers l'avant ; le menu (Agenda, Clients, Votre lien, Réglages) apparaît une fois son lien prêt.
   **Par défaut : oui.**

2. **Sur l'écran des créneaux, rien n'est coché à l'arrivée : c'est le professionnel qui coche « En semaine, en journée » (ou une autre proposition) ?**
   L'autre choix serait de cocher d'avance « En semaine, en journée » : un geste de moins, mais le risque qu'un professionnel publie sans les lire des horaires qui ne sont pas les siens.
   **Par défaut : rien de coché.**

3. **La page de présentation garde ses trois blocs sous le haut de page (« Comment ça marche », « Pour vos clients aussi, c'est simple », « Tout au même endroit ») ?**
   L'autre choix : une page plus courte, réduite au haut de page et aux trois points.
   **Par défaut : on garde les trois blocs.**

## Ce qui reste à toi par ailleurs
- **Le nom du produit** : choisi le 2026-12-14, c'est **Rendo** (décision 28). Les maquettes l'affichent désormais, avec l'adresse `rendo.ma`. Le symbole à côté du nom reste provisoire jusqu'au choix du logo (voir `docs/design/logo.md`).

## Ce que l'équipe vérifiera sans toi
- Les textes (product-owner) et la relecture de l'arabe par une personne de langue maternelle arabe.
- Quelques petites règles techniques signalées dans les fiches (deux réglages de style en plus pour l'identité du produit, une règle pour le menu quand la police est très grande).
- Le rendu sur un vrai téléphone, avec la police au maximum : ces maquettes n'ont pas pu y être ouvertes.

## Historique
- 2026-12-14 — création (designer) : six maquettes de l'étape 3 et leurs fiches.
- 2026-12-14 — nom du produit (designer) : « RDV Pro » remplacé par « Rendo » et l'adresse d'exemple `rdv-pro.exemple` par `rendo.ma` dans les six maquettes et leurs fiches (décision 28) ; rien d'autre ne change.
- 2026-12-15 — deux maquettes à valider (designer) : P2 version 2 avec le numéro WhatsApp (décisions 34 et 35, ticket 009) et nouvelle page « introuvable » bilingue (ticket 032-b, CA9) ; parcours « deux minutes » recompté dans `p1-connexion.md` (partie 8).
- 2026-12-15 — étape 4 à valider (designer) : `c1-choisir-un-creneau`, `c2-vos-coordonnees`, `c3-rendez-vous-reserve`, `p5-agenda`, `apercu-du-lien` (tickets 014 à 017), avec leurs fiches et six questions au porteur.
- 2026-12-16 — étape 5 à valider (designer) : `p6-rendez-vous`, `c4-votre-rendez-vous` (tickets 018, 021-e, 021-f) et `messages-whatsapp.md` (021-c), avec quatre questions au porteur.
- 2026-12-16 — étape 5, version 2 (designer) : avis du product-owner reporté (« Message en échec », bouton arabe « أُلغي الموعد », message après annulation qui annonce l'envoi, état « WhatsApp pas encore branché » sur P6, langue de C4, phrase arabe de la page « lien plus valable ») ; recommandation du PO ajoutée aux quatre questions, et cinquième question sur le domaine `rendo.ma`.
- 2026-12-17 — étape 6 à valider (designer) : `c5-visio` (entrée, salle, erreurs ; tickets 022-c, 022-e) et boutons « Rejoindre la visio » sur C4, P6 et P5 (ticket 022-d), avec cinq questions au porteur ; textes à fixer par le PO.
- 2026-12-18 — étape 7 à valider (designer) : `p7-clients`, `p8-fiche-client`, `p9-reglages`, `p10-theme`, `p11-votre-compte`, `suppression-compte` (tickets 019, 020, 032-z, 034, 035, 036), avec leurs fiches et cinq questions au porteur ; textes à fixer par le PO.
- 2026-12-18 — étape 7 **validée** par le porteur (« oui », décision 50), avec les cinq réponses par défaut.
- 2026-12-18 — indicateur de chargement à valider (designer, ticket 046) : `indicateur-de-chargement.md` ; planches 3c de `p7-clients` et 4a de `p8-fiche-client` refaites (écran d'avant + fine barre en haut, plus de squelette) ; lignes « Chargement » de P3, P4, P6, P7, P8, P9 mises à jour. Une question au porteur (direction A ou B ; par défaut A).
- 2026-12-19 — étape 8 à valider (designer) : `site-installable`, `notifications`, `confidentialite` (tickets 023, 024, 025, 037), avec leurs fiches et quatre questions au porteur ; textes à fixer par le PO.
- 2026-12-19 — étape 8 **validée par le porteur (décision 52)**, avec le nom « Rendo » sous le logo sur l'écran de démarrage. Versions 2 (designer) : écran de démarrage avec le nom (ce qu'Android permet, mesures de l'image) ; date entière dans les notifications (PO) ; corrections du PO et de l'architecte ; textes renvoyés aux tickets.
- 2026-12-19 — étape 9 à valider (designer) : `c6-compte-client`, `c7-mes-rendez-vous`, `c3-proposition-compte`, `p1-connexion-whatsapp`, `p2-preuve-du-numero`, `p9-connexion-whatsapp` (tickets 027-a à 027-e, 027-z, 040-a à 040-c), avec leurs fiches et six questions au porteur ; textes à fixer par le PO.
- 2026-12-19 — étape 9 **validée par le porteur (décision 54)**. Versions 2 (designer), d'après les avis du PO et de l'architecte (`docs/revues/2026-12-19-maquettes-etape-9-po.md`, `…-architecte.md`) : numéro du professionnel en entier sur P9 et P11 (`p9-connexion-whatsapp`) ; planche 1d de C3, une ligne `booking.done.otherNumber` sans bouton ; texte retouché de `deleteConfirm.kept` (C7, 4a) ; planche 7a de C7 retirée, chargement C7 → C4 par `ProgressLink` (ticket 046) ; P2 : 2b sans `phoneTakenMeanwhile`, 2c « codes suspendus, vous pouvez continuer » (040-a CA7 bis) ; clés renommées (`clientAccount.addEmail.action`, `.addEmail.hint`, `.deleted.text`, `clientAppointments.noPhone.text`, `clientAppointment.myAppointments`, `booking.done.myAppointments`, `booking.footer.myAppointments`) et jeu commun `authCode.*` dans les six fiches, `c4-votre-rendez-vous.md`, `page-de-presentation.md` et `principes.md` 7 ter ; boutons « Recevoir un code… » et erreurs sans délai promis sur les planches C6 et C7.
- 2026-12-23 — C6 version 3 à valider (designer) : bloc « ou » + « Continuer avec Google » + aide pour le client (décision 56, ticket 027-g), planche `c6-compte-client.html` parties 6 et 7, fiche partie 12. WhatsApp garde le seul bouton plein ; bloc gardé avec le formulaire e-mail (aide Google masquée alors) ; pas de bloc au second temps.
- 2026-12-28 — administration et abonnement à valider (designer) : `a1-a4-administration`, `p12-votre-abonnement`, `c1-reservations-fermees` (décision 57, tickets 059-i à 059-o), avec leurs fiches et cinq questions au porteur ; quinze textes de l'administration à fixer par le PO.
- 2026-12-28 — deux formules à valider (designer) : `p3-sans-visio` (nouveau), `a1-a4-administration` et `p12-votre-abonnement` complétées, fiche `c1-reservations-fermees` précisée (décision 59), avec trois questions au porteur.
- 2026-12-28 — page « Conditions de l'abonnement » à valider (designer) : `conditions-abonnement` (ticket 059-p), avec quatre questions au porteur.
- 2026-12-15 — P5 version 2 (designer) : agenda en trois affichages Jour, Semaine, Mois (décision 40), sur téléphone et ordinateur, fr et ar ; semaine en liste sur téléphone ; états vides par affichage ; nouvelles clés de texte dans `p5-agenda.md`.
- 2026-12-28 — page « Conditions de l'abonnement » **validée par le porteur (décision 61)** ; une phrase du PO ajoutée ensuite sur le complément pour la visio.
