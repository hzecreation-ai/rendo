# Plan de la première version, étape par étape

*Proposé par l'architecte le 2026-12-14, **validé par le porteur le 2026-12-14** (« Je valide tout », jalon 3).*
*Ordre revu par le PO le 2026-12-14 : les rappels WhatsApp passent avant l'historique des clients, et la visio juste après eux. Raisons dans `docs/revues/2026-12-14-ordre-des-etapes-po.md`.*
*Mis à jour par le PO le 2026-12-15 après ta décision 38 (le lien sort de l'inscription) : ticket 011-b ajouté à l'étape 3.*
*Mis à jour par le PO le 2026-12-15 après tes décisions 40 et 42 (agenda en trois affichages, jour, semaine, mois) : le 016 devient une fiche parent de trois tickets (016-a, 016-b, 016-c).*
*Mis à jour par le PO le 2026-12-16 après ton accord du même jour : ticket 041 (espaces insécables du français, taille S) ajouté à l'étape 4.*
*Mis à jour par le PO le 2026-12-17 après ton accord du même jour : ticket 043 (textes arabes des exemples de la page de présentation, taille S) ajouté à l'étape 3.*
*Mis à jour par le devops le 2026-12-16 après ton accord du même jour : ticket 042 (vérifications automatiques : délais et nouvelles tentatives des téléchargements, taille S) ajouté à l'étape 2.*
*Mis à jour par l'architecte le 2026-12-15 après tes décisions 34 et 35 (identifiants) : 009, fiche 040 (040-a à 040-z), 027-d, 027-e.*
*Mis à jour par le PO le 2026-12-23 après ta décision 56 (Google aussi pour le client) : ticket 027-g (taille S) ajouté à l'étape 9.*
*Mis à jour par le PO le 2026-12-23 : ticket 056 (taille S, suites notées à la fin de l'étape 9 : « numéro sans WhatsApp » signalé après coup sur P2, P9 et C7 ; code e-mail de P2 sur le formulaire commun) ajouté à l'étape 9.*
*Mis à jour par l'architecte le 2026-12-24 après ta consigne « tout le code faisable sans comptes avant le 31/12 » : 15 sous-tickets ajoutés (étapes 3, 5, 8, 9 et 10), voir « Ce qui se fait sans tes comptes ». Tri : `docs/revues/2026-12-24-tri-code-sans-comptes-architecte.md`.*
*Mis à jour par l'architecte le 2026-12-28 après ta décision 57 (administration et abonnement) : étape 11 ajoutée, fiche parent 059 et 17 sous-tickets, validés par toi le même jour (décision 58). Puis, après ta décision 59 (deux formules, sans et avec visio) : 059-q et 059-r ajoutés, 059-n passé de S à M.*
*Mis à jour par l'architecte le 2026-12-29 après ta décision 63 (l'adresse publique suit le nom corrigé pendant la mise en route) : ticket 060 (taille S) ajouté à l'étape 3.*
*Mis à jour par l'architecte le 2026-12-14 après tes décisions 19 (les thèmes, la page de présentation) et 20 (tes cinq réponses), et après l'avis du PO. Détail technique des thèmes : `docs/decisions/007-themes-et-page-de-presentation.md`.*

## En bref
- **10 étapes** (11 depuis le 2026-12-28), **67 tickets** (31 de taille M, 36 de taille S ; le 043, de taille S, ajouté le 2026-12-17 ; le 041 et le 042, de taille S, ajoutés le 2026-12-16 ; le 032-b et le 009 sont passés de S à M le 2026-12-15 ; le 011-b, de taille S, ajouté le 2026-12-15 après ta décision 38 ; le 016, de taille M, remplacé le 2026-12-15 par trois tickets M, 016-a, 016-b et 016-c, après tes décisions 40 et 42) et **6 fiches parent** (thèmes, agenda, rappels, visio, compte client, connexion du professionnel par WhatsApp).
- *Le 2026-12-24* : **15 sous-tickets de plus** (4 M, 11 S), tirés de tickets existants : aucun travail nouveau pour le périmètre, seulement le code séparé de ce qui attend tes comptes. Le compte ci-dessus est celui d'avant cet ajout ; avec eux, **82 tickets** (35 M, 47 S). Le même jour, le **058** (S) s'y ajoute : **83 tickets** (35 M, 48 S).
- *Le 2026-12-28* : **étape 11**, 19 sous-tickets (12 M, 7 S) et une fiche parent de plus. Avec eux, **102 tickets** (47 M, 55 S).
- *Le 2026-12-29* : le 060 et le 061, de taille S. Avec eux, **104 tickets** (47 M, 57 S).
- *Mis à jour le 2026-12-15 après tes décisions 34 et 35* (e-mail et numéro obligatoires pour le professionnel, au choix pour le client, uniques) : le 009 grossit (le numéro WhatsApp sur « Votre profil ») ; le 040 devient une fiche parent de quatre petits tickets (040-a à 040-z) ; deux tickets client de plus (027-d, 027-e). Soit **5 tickets de plus**. Ce matin : 41 tickets ; **12 de plus**, venus de tes décisions et de l'avis du PO ; puis le 038, petit rangement technique ajouté par le tech-lead, et le 039, petit ticket technique ajouté par l'architecte après le 007 (rien de visible pour toi) ; puis le **040** le 2026-12-15 (ta décision 33 : le professionnel peut aussi entrer avec un code reçu sur WhatsApp, à l'étape 9).
- Un **ticket** = un petit morceau de travail fait par un agent, vérifié, puis ajouté au produit. Taille **S** = une demi-journée d'agent ; **M** = une journée.
- Une **fiche parent** regroupe un gros morceau découpé en petits tickets ; la fonction reste **cachée** jusqu'au dernier ticket (« rendre visible »), pour que le produit reste toujours en état de marche.
- Rien d'autre que les sept points du périmètre et leurs précisions (dont les thèmes, la page de présentation, la confidentialité, corriger et supprimer). Aucun ticket pour les idées mises de côté (partie 13.4 de l'architecture).
- Tes deux indispensables arrivent tôt : **le lien à partager** à l'étape 3, **le rappel avec « Je confirme / J'annule »** à l'étape 5. Dès l'étape 5, tu peux montrer toute la boucle (lien → réservation → rappel → réponse dans l'agenda) aux professionnels que tu rencontres.
- **Les thèmes** : chaque écran du professionnel et de ses clients est construit **dès le départ** dans les trois thèmes (« Argile », « Nuit et safran », « Encre ») et vérifié sur des captures. Le menu « Thème » arrive à l'étape 7, avec les Réglages. Avant, tout le monde est en « Argile », le thème par défaut. La page de présentation et la page de connexion ne parlent pas des thèmes (ta demande du 2026-12-14).

Mots utiles :
- **Recette** : une copie du produit en ligne, réservée aux essais, où tu vérifies chaque étape sur ton téléphone et ton ordinateur avant les vrais utilisateurs.
- **Faux** : un remplaçant de WhatsApp, de la visio ou de l'e-mail qui fait semblant d'envoyer. Grâce à lui, l'équipe avance **sans attendre tes comptes** ; le vrai service est branché dans un ticket à part, une fois ton compte ouvert.
- **CI** (intégration continue) : des vérifications automatiques qui tournent à chaque changement et bloquent tout ce qui casse.
- **Dépôt public** : l'endroit sur GitHub où le code est rangé, visible de tout le monde (ton choix du 2026-12-14).
- **Thème** : un habillage (couleurs, police, arrondis) que le professionnel choisit pour son espace et pour les pages de ses clients.
- **Identité du produit** : l'habillage du produit lui-même (page de présentation, connexion, icône de l'appli), différent des trois thèmes.

Chaque écran attend **deux feux verts de ta part** : les trois thèmes et l'identité du produit (une fois, avant le premier écran) et la maquette de l'écran (avant son ticket). Le designer y travaille en parallèle. Pour chaque écran, tu reçois **6 captures** (les trois thèmes, en français et en arabe, sur téléphone et sur ordinateur, mélangés pour tout couvrir sans te noyer).

---

## Étape 1 — Les fondations (technique, courte)
**Ce que tu pourras faire après cette étape** : rien de visible encore. L'équipe aura, sur l'ordinateur de travail, une base de projet propre et testée, avec la façon de ranger les données (dont le thème de chaque professionnel et le mode visio ou sur place de chaque plage horaire) et les règles de calcul des créneaux, des heures et des rappels. C'est court et nécessaire.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 001 | Squelette du projet et commandes locales | M | Node 24 installé ; autorisations des commandes validées |
| 002 | Modèle de données et cloisonnement entre professionnels | M | 001 |
| 003 | Logique métier : créneaux libres et fuseaux horaires | M | 001 |
| 004 | Logique métier : statuts, rappels à planifier, fenêtre de visio, compteurs | M | 001 |
| 038 | Rangement des types en double dans `packages/domain` (ajouté par le tech-lead le 2026-12-14) | S | 002, 003, 004 |

## Étape 2 — Le code en ligne et premier essai sur ton téléphone
**Ce que tu pourras faire après cette étape** : lire le compte rendu de ce qui sera publié sur GitHub et donner ton accord ; créer le dépôt public et autoriser le premier envoi ; voir sur GitHub les vérifications automatiques passer au vert ; ouvrir l'adresse de recette (une page provisoire, sans design) sur ton téléphone et ton ordinateur ; avec l'aide de l'équipe, installer sur ton téléphone Android une appli d'essai jetable (pas encore la vraie) et vérifier qu'elle reçoit une notification et montre ta caméra. Cet essai lève les deux doutes techniques **avant** de construire les notifications et l'appli. Il te faut le compte GitHub et le compte Render.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 030 | Relire tout ce qui sera publié avant le premier envoi vers le dépôt public | S | 001 |
| 031 | Vérifications automatiques sur GitHub (CI) | S | 001, 030 ; dépôt public créé et premier envoi autorisé (toi) |
| 042 | Vérifications automatiques : un téléchargement lent ne bloque plus les tests de bout en bout (délais et nouvelles tentatives ; technique, rien de visible ; ajouté par le devops le 2026-12-16, ton accord du même jour) | S | 031 |
| 057 | Vérifications automatiques : tests de bout en bout plus rapides (12 parties équilibrées, site construit une fois ; technique, rien de visible ; ajouté le 2026-12-23 après ta remarque sur la lenteur de la CI) | S | 031, 042 |
| 005 | Environnement de recette en ligne (Render, Francfort) | S | 001, 002, 030 ; dépôt public (toi) ; compte Render (toi) |
| 006 | Essai : notifications, caméra et micro dans l'appli Android | M | 001, 005 |

## Étape 3 — Ta page de présentation et le professionnel prêt en deux minutes
**Ce que tu pourras faire après cette étape** : ouvrir la page de présentation du produit (en français à l'adresse principale, en arabe à `/ar`), sur téléphone et ordinateur ; appuyer sur « Créer mon compte », entrer avec ton compte Google ou un code reçu par e-mail (une fois ces deux services ouverts par toi), donner ton nom, ton métier et ton numéro WhatsApp (obligatoire, jamais montré à tes clients ; il ne sera vérifié par un code qu'à l'étape 9), cocher tes créneaux en choisissant visio ou sur place pour chacun : l'inscription tient en deux étapes et finit sur ton agenda. Là, un bouton « Votre lien de réservation » ouvre ton lien, que tu partages sur WhatsApp quand tu veux (ta décision 38). Ton espace s'affiche dans le thème « Argile ». Toi ou un proche chronométrez le parcours : l'objectif est moins de deux minutes. Il te faut d'abord avoir validé les trois thèmes et l'identité du produit, et **choisi le nom du produit** (il est sur la page de présentation).

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 007 | Français et arabe, mise en page et éléments de base (thème « Argile ») | M | 001 ; thème A validé |
| 039 | Socle des pages : mise en page de l'application à part, clés de traduction vérifiées (technique, rien de visible ; ajouté par l'architecte le 2026-12-14 après la revue du 007) | S | 007 |
| 032-a | Les trois thèmes et l'identité du produit : réglages, polices, contrastes | M | 007, 039 ; trois thèmes et identité du produit validés (toi) |
| 008 | Connexion et inscription du professionnel par code e-mail (P1) | M | 002, 007, 039 ; maquette P1 |
| 032-b | Le thème suit le professionnel : son espace et les pages de ses clients (et page « introuvable », lien de langue allégé ; M depuis le 2026-12-15) | M | 002, 008, 032-a |
| 009 | Votre profil : nom affiché, métier et numéro WhatsApp (P2 ; M depuis le 2026-12-15, décision 34) | M | 008, 032-b ; maquette P2 reprise avec le numéro |
| 010 | Vos créneaux : jours, heures, durée, visio ou sur place par plage (P3) | M | 003, 009 ; maquette P3 |
| 011 | Votre lien de réservation à partager (P4) | S | 010 ; maquette P4 |
| 011-b | Le lien sort de l'inscription : deux étapes, arrivée sur l'agenda avec un bouton vers ton lien (ajouté le 2026-12-15, décision 38) | S | 011 |
| 012-a | Client Resend réel, choisi par `EMAIL_MODE` (ajouté le 2026-12-24, sans compte) | S | aucune |
| 012-b | E-mails lisibles en arabe, texte propre à l'ajout d'adresse (ajouté le 2026-12-24, sans compte) | S | 012-a |
| 012 | Branchement réel de l'envoi des e-mails (Resend) : réglages et essai réel | S | 005, 008, 012-a, 012-b ; compte Resend (toi) |
| 013 | « Continuer avec Google » pour le professionnel | S | 005, 008 ; maquette P1 ; projet Google (toi) |
| 033 | Page de présentation du produit | M | 008, 032-a, 039 ; maquette ; nom du produit (toi) |
| 043 | Page de présentation en arabe : les boutons des exemples de rappel reprennent ceux du vrai rappel (« أؤكد الموعد », « أُلغي الموعد » ; ajouté par le PO le 2026-12-17, ton accord du même jour) | S | 033 ; pas en même temps que 022-d (même fichier de textes) |
| 060 | Pendant la mise en route, ton adresse publique suit ton nom corrigé ; ensuite, elle ne change plus (ajouté par l'architecte le 2026-12-29, décision 63) | S | 009, 010, 011, 020, 034 |

## Étape 4 — Le client réserve
**Ce que tu pourras faire après cette étape** : ouvrir ton lien sur ton téléphone comme le ferait un client, voir à côté de chaque heure si c'est en visio ou sur place, choisir un créneau, réserver avec un nom et un numéro WhatsApp, sans compte ; le rendez-vous apparaît dans ton agenda en moins de 30 secondes, sans recharger la page. Ton agenda s'affiche par jour, par semaine ou par mois, au choix en haut de l'écran : à l'ouverture, ta journée sur ton téléphone et ta semaine sur ton ordinateur, puis le dernier affichage choisi sur chaque appareil ; les flèches te font aussi revoir les jours passés. Le lien collé dans WhatsApp montre un aperçu avec ton nom, ton métier et les couleurs de ton thème. Tu peux aussi ouvrir les pages de trois professionnels de démonstration, une par thème, pour voir ce que tes clients verraient dans chacun. Aucun message WhatsApp ne part encore, et tu ne peux pas encore ouvrir ni annuler un rendez-vous.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 014 | Le client choisit un créneau (C1, page du lien) | M | 003, 007, 010, 032-b ; maquette C1 |
| 015 | Le client réserve sans compte (C2 et C3) | M | 002, 004, 014 ; maquettes C2, C3 |
| 016-a | Agenda : affichage Jour, menu, bouton du lien, mise à jour (sélecteur et mémoire construits, cachés) (fiche parent 016, découpée le 2026-12-15) | M | 002, 008, 011-b, 032-b ; 015 pour le nom tapé ; maquette P5 v2 |
| 016-b | Agenda : affichage Semaine (grille sur ordinateur, liste sur téléphone ; caché) | M | 016-a, 010 ; maquette P5 v2 |
| 016-c | Agenda : affichage Mois, puis **rendre visible** le choix Jour / Semaine / Mois | M | 016-a ; fusion après 016-b ; maquette P5 v2 |
| 017 | Aperçu du lien dans WhatsApp ou Instagram | M (S jusqu'au 2026-12-15 : image fabriquée par professionnel) | 014, 032-b ; maquette de l'aperçu |
| 041 | Français : espaces insécables avant « : ; ! ? » et dans les guillemets, une ligne ne commence plus par un signe (ajouté par le PO le 2026-12-16, ton accord du même jour) | S | aucune ; pas en même temps qu'un ticket qui modifie les textes français |

## Étape 5 — Les rappels WhatsApp et l'annulation (fiche parent 021)
**Ce que tu pourras faire après cette étape** : réserver pour toi-même et recevoir sur ton WhatsApp le rappel avec « Je confirme » et « J'annule » ; ta réponse apparaît dans l'agenda. Ouvrir un rendez-vous et l'annuler : le client reçoit un message WhatsApp. En recette, les messages partent du numéro d'essai fourni par Meta et n'arrivent qu'aux quelques numéros que tu as déclarés (le tien, ceux de tes proches). On ne peut pas réserver moins de 4 heures à l'avance : pour l'essai, tu réserves le matin plusieurs rendez-vous d'un coup, et les rappels « une heure avant » arrivent l'après-midi ; pour voir le rappel « la veille », il faut réserver plus de 24 h à l'avance et attendre. Il te faut d'abord le nom du produit et tes comptes Meta.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 018 | Ouvrir un rendez-vous et l'annuler (P6) | M | 004, 016-a ; maquette P6 |
| 021-a | Service WhatsApp : interface, faux, signature des webhooks | S | 001 |
| 021-b | Liens personnels du rendez-vous et purge quotidienne | S | 002, 004 |
| 021-c | Envoi des rappels dus et du message d'annulation | M | 004, 005, 015, 018, 021-a, 021-b |
| 021-d | Réception des réponses au rappel et des statuts | M | 021-a, 021-c |
| 021-e | Le client ouvre son rendez-vous depuis le rappel (C4) | S | 004, 007, 021-b ; maquette C4 |
| 021-f | Réponse du client et état des rappels dans l'agenda | S | 016-c, 018, 021-d ; maquettes P5, P6 |
| 021-y | Modèles WhatsApp décrits dans le dépôt, commandes de dépôt et d'état (ajouté le 2026-12-24, sans compte) | M | aucune |
| 021-z | Rendre visible : branchement réel de WhatsApp | S | 021-a à 021-f, 021-y, 005 ; nom du produit et comptes Meta (toi) |

## Étape 6 — La visio (fiche parent 022)
**Ce que tu pourras faire après cette étape** : faire une vraie visio entre ton ordinateur et ton téléphone Android : tu appuies sur « Rejoindre la visio » dans le rappel WhatsApp, tu autorises une fois la caméra et le micro (le navigateur l'impose), et tu te retrouves face à l'ordinateur, sans rien installer. Le même essai se fait sur un iPhone emprunté. La visio s'ouvre de 15 minutes avant à 30 minutes après le rendez-vous ; on peut couper la caméra si le réseau faiblit, et un bouton « Réessayer » apparaît si la connexion tombe. Rien n'est enregistré. Il te faut d'abord ton compte LiveKit.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 022-a | Service LiveKit : interface, faux, serveur local, webhooks | S | 001 |
| 022-b | Accès à la salle et comptage des minutes | M | 004, 021-b, 022-a |
| 022-c | Écran de visio : entrée et salle à deux (C5) | M | 007, 022-b ; maquette C5 |
| 022-e | Écran de visio : réseau faible, navigateur incompatible, refus (C5) | S | 022-c ; maquette C5 (erreurs) |
| 022-d | Boutons « Rejoindre la visio » : rappel, C4, P6 | S | 018, 021-c, 021-e, 022-c ; maquettes C4, P6 |
| 022-z | Rendre visible : LiveKit réel, essais Android et iPhone | S | 022-a à 022-e, 021-z, 005 ; compte LiveKit et iPhone emprunté (toi) |
| 044 | Essai de la visio à deux en recette : après la réservation, un lien vers « Votre rendez-vous » (interrupteur propre à la recette, jamais en production ; ajouté le 2026-12-17, ta décision 49) | S | 015, 021-e, 022-d ; textes fixés par le PO |

## Étape 7 — Tes clients, tes réglages et ton thème
**Ce que tu pourras faire après cette étape** : voir la liste de tes clients avec le nombre de rendez-vous de chacun, ouvrir l'historique d'un client (passés et à venir) ; voir le nombre de tes rendez-vous ce mois-ci, le mois dernier et depuis le début ; depuis les Réglages, changer tes créneaux et ta langue, retrouver ton lien, te déconnecter ; **choisir ton thème** (« Argile », « Nuit et safran » ou « Encre ») et voir aussitôt ton espace et ta page de réservation changer, sur ton téléphone comme sur ton ordinateur ; corriger ton nom et ton métier (ton lien ne change pas) ; supprimer un client ; supprimer ton compte (tes clients qui avaient un rendez-vous à venir sont prévenus par WhatsApp, puis tout est effacé dans l'heure).

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 019 | Clients, historique et nombre de rendez-vous (P7, P8) | M | 016-a, 015 ; maquettes P7, P8 |
| 020 | Réglages du professionnel (P9) | S | 010, 011, 016-a ; maquette P9 |
| 032-z | Rendre visible les thèmes : menu « Thème » (P10) | S | 032-a, 032-b, 020, 014 ; maquette P10 |
| 034 | Votre compte : corriger le nom et le métier (P11) | S | 009, 020 ; maquette P11 |
| 035 | Supprimer un client (P8) | S | 019 ; maquette |
| 036 | Supprimer son compte de professionnel (appli et lien web) | M | 018, 021-c, 034 ; maquettes |

## Étape 8 — Notifications, appli Android et confidentialité
**Ce que tu pourras faire après cette étape** : installer l'appli depuis le Play Store en test fermé (réservée à toi et aux testeurs que tu as invités) et recevoir une notification quand un client réserve, confirme ou annule, y compris appli fermée si l'essai de l'étape 2 l'a confirmé. L'icône et le nom de l'appli sont ceux du produit ; dedans, ton espace garde ton thème. Sur iPhone, ajouter le site à ton écran d'accueil (notifications à partir d'iOS 16.4). Lire la page « confidentialité » en français et en arabe, ouverte depuis le formulaire de réservation, la connexion, tes Réglages et la page de présentation. Il te faut ton compte Google Play ; si ce compte est à ton nom, Google demande 12 testeurs pendant 14 jours avant toute publication pour tous.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 023 | Site installable : icône, plein écran, page hors ligne | S | 007, 032-a ; identité du produit ; nom du produit |
| 024 | Notifications au professionnel | M | 006, 015, 020, 021-d, 021-e, 023 ; maquette ; clés de notification (toi) |
| 025 | Appli Android : projet, lien vérifié, fabrication signée | M | 005, 006, 023 ; clé de signature (toi) |
| 037 | Page « confidentialité » | S | 032-b, 036 ; nom du responsable et contact (toi) |
| 026-a | Dossier de la fiche Play Store : textes, questionnaires, pas-à-pas (ajouté le 2026-12-24, sans compte) | S | aucune |
| 026-b | Captures et visuels de la fiche Play Store (ajouté le 2026-12-24, sans compte) | S | 027-x, 040-y |
| 026 | Appli sur le Play Store, en test fermé (après la production ; le test interne peut se faire avant, sur la recette : architecte, 2026-12-24) | S | 024, 025, 026-a, 026-b, 028, 036, 037 ; compte Google Play (toi) |

## Étape 9 — Le compte client (fiche parent 027) et la connexion du professionnel par WhatsApp
**Ce que tu pourras faire après cette étape** : comme client, après une réservation, créer un compte avec un code reçu sur WhatsApp **ou par e-mail**, et retrouver en un seul endroit tous ses rendez-vous chez les professionnels où il a réservé avec son numéro (en recette : les professionnels de démonstration) ; chaque rendez-vous s'ouvre dans le thème de son professionnel. Un client entré par e-mail voit d'abord une liste vide et un seul bouton, « Ajouter mon numéro WhatsApp » : ses rendez-vous apparaissent dès que ce numéro est vérifié par un code. Il peut aussi ajouter l'autre moyen de connexion, puis entrer par l'un ou l'autre. Le client peut supprimer son compte ; ses rendez-vous restent chez chaque professionnel. **Comme professionnel** (tes décisions 33 à 35 du 2026-12-15) : en créant ton compte, recevoir sur WhatsApp un code qui confirme ton numéro ; puis, sur la page de connexion, entrer avec Google, un code par e-mail ou un code reçu sur WhatsApp, toujours dans le même compte ; changer de numéro dans les Réglages. Jamais de SMS. Chaque code coûte environ 0,23 DH (quelques dirhams par mois pendant le pilote).

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 027-a | Connexion du client par code WhatsApp (C6) | M | 008, 015, 021-a ; maquette C6 |
| 027-b | Le client retrouve tous ses rendez-vous (C7) | S | 027-a, 021-e ; maquette C7 |
| 027-c | Le client supprime son compte (C7) | S | 027-a, 027-b ; maquette |
| 027-d | Compte client par e-mail (C6) ; ajouter son numéro depuis C7 (ajouté le 2026-12-15, décision 34) | M | 027-a, 027-b, 027-c ; maquettes C6 et C7 complétées |
| 027-e | Le client ajoute son adresse e-mail depuis C7 (ajouté le 2026-12-15, décision 34) | S | 027-d ; maquette C7 |
| 027-f | Numéro sans WhatsApp signalé après l'envoi du code (ajouté le 2026-12-19, architecte) | S | 027-a ; maquette C6 |
| 027-g | Le client peut aussi « Continuer avec Google » sur C6 (ajouté le 2026-12-23, décision 56) | S | 013, 027-d ; maquette C6 complétée (bloc Google) |
| 027-x | Proposer le compte client après la réservation : le code, caché (ajouté le 2026-12-24, sans compte) | M | aucune |
| 027-y | Codes de connexion WhatsApp envoyés selon `WHATSAPP_MODE` (ajouté le 2026-12-24, sans compte) | S | aucune |
| 027-z | Rendre visible le compte client : modèle Meta, allumage, essai réel | S | 027-a à 027-f, 027-x, 027-y, 012-b, 021-y, 021-z ; maquette C3 (027-g n'est pas requis) |
| 040-a | Le numéro du professionnel est prouvé par un code WhatsApp (P2) (fiche parent 040, ajoutée le 2026-12-15) | M | 009, 027-a, 027-d ; maquette P2 « code » |
| 040-b | Le professionnel entre par un code WhatsApp (P1) ; adresse prouvée sur P2 | M | 040-a, 013, 027-e ; maquettes P1 complétée et P2 « adresse » |
| 040-c | Le professionnel change de numéro (Réglages) | S | 040-a, 020 ; maquette « Connexion par WhatsApp » |
| 040-y | Connexion WhatsApp du professionnel : retouches et tests, interrupteur allumé (ajouté le 2026-12-24, sans compte) | S | aucune |
| 040-z | Rendre visible la connexion du professionnel par WhatsApp | S | 040-a, 040-b, 040-c, 040-y, 027-z, 037 |
| 056 | « Numéro sans WhatsApp » signalé après coup sur P2, P9 et C7 ; code e-mail de P2 sur le formulaire commun, même espacement des chiffres partout (ajouté le 2026-12-23, PO) | S | 027-f, 040-a, 040-b, 040-c, 055 ; pas en même temps que 027-g ni 027-z |

## Étape 10 — Prêt pour le pilote
**Ce que tu pourras faire après cette étape** : ouvrir le produit à tes premiers professionnels, sur ton nom de domaine et avec tes comptes de production, une fois les sept points vérifiés de bout en bout, dans les trois thèmes. La page de présentation devient trouvable sur les moteurs de recherche. Ce qui peut retarder : la vérification de ton entreprise par Meta. La formalité auprès de la CNDP est une obligation de la loi avant de traiter les données de vrais clients.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 028-a | Garde de configuration de production et garde du jeu de démonstration (ajouté le 2026-12-24, sans compte) | M | aucune |
| 028-b | Plan Render de production dans un fichier à part, sans effet ni dépense à la fusion (ajouté le 2026-12-24, sans compte) | S | 028-a |
| 028-c | Pas-à-pas des comptes, dans l'ordre (ajouté le 2026-12-24, sans compte) | S | 012-a, 021-y, 028-b |
| 029-a | Parcours de bout en bout des sept points, tous interrupteurs allumés (ajouté le 2026-12-24, sans compte) | M | 027-x, 040-y |
| 029-b | Contrôle d'accessibilité automatique de tous les écrans, trois thèmes (ajouté le 2026-12-24, sans compte) | S | 027-x, 040-y |
| 029-c | Mesure de performance reproductible (ajouté le 2026-12-24, sans compte) | S | aucune |
| 029-d | Relecture de sécurité (ajouté le 2026-12-24, sans compte) | S | 027-x, 028-a |
| 058 | Ne plus garder le fuseau horaire du client, qui ne sert à rien (deux PR ; ajouté par l'architecte le 2026-12-24) | S | 027-x |
| 028 | Mise en production : nom de domaine, production, vrais comptes | S | 028-a, 028-b, 028-c, 012, 013, 021-z, 022-z, 025, 027-z, 033, 036, 037, 040-z ; tes comptes de production |
| 061 | Reprise du projet par un autre agent : `AGENTS.md`, `README.md`, `docs/reprise.md` (documentation seule ; ajouté le 2026-12-29, décision 64) | S | aucune |
| 029 | Vérification finale des sept points : essais réels et verdict | M | 029-a à 029-d, 020, 021-z, 022-z, 024, 026, 027-z, 032-z, 033 à 037, 040-z ; iPhone emprunté |

## Étape 11 — Ton administration et l'abonnement (fiche parent 059, ajoutée le 2026-12-28)
**Ce que tu pourras faire après cette étape** : ouvrir ton administration avec un code de ton téléphone ; voir chaque professionnel, son état et son échéance, sans jamais voir ses clients ni ses rendez-vous ; noter un paiement reçu par virement ou en espèces, en voyant la nouvelle échéance avant d'enregistrer ; corriger une erreur ; offrir des jours ; suspendre et réactiver ; cocher la formule payée, « Sans visio » ou « Avec visio », et activer la visio en cours de période. Sans visio, le professionnel ne propose que des rendez-vous sur place, et ses visios déjà réservées ont lieu. Il a 30 jours gratuits, visio comprise, trouve « Votre abonnement » dans ses Réglages et reçoit les e-mails. Sans paiement, ses nouvelles réservations s'arrêtent 7 jours après l'échéance ; ses rendez-vous déjà pris et leurs rappels continuent.

Tu pourras te servir de l'administration **avant** d'avoir fixé le prix. L'abonnement ne s'ouvre qu'une fois les prix et les consignes de paiement saisis par toi. Cette étape ne bloque pas l'étape 10.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 059-a | Règle de l'abonnement : échéance, état, réservations ouvertes | M | besoin et ADR 010 validés (toi) |
| 059-b | Tables de l'abonnement, du journal et du second facteur | M | besoin et ADR 010 validés (toi) |
| 059-c | Réglages d'ouverture de l'abonnement et de l'administration | S | besoin et ADR 010 validés (toi) |
| 059-q | Formules « Sans visio » et « Avec visio » : la règle | S | 059-a, 059-b, 059-c |
| 059-d | E-mails d'abonnement : contenus, envoi une seule fois, suivi | M | 059-b |
| 059-e | Réservations fermées, ou fermées en visio seulement : blocage sur le serveur | S | 059-a, 059-b, 059-c, 059-q |
| 059-f | Données de l'administration, sans aucune donnée de client | M | 059-a, 059-b, 059-q |
| 059-g | Second facteur et garde de l'administration, sans écran | M | 059-b, 059-c |
| 059-h | E-mails liés aux dates, par la tâche planifiée | M | 059-a, 059-c, 059-d, 059-q |
| 059-i | La page du client quand les réservations sont fermées | S | 059-e ; maquette |
| 059-j | « Votre abonnement », bandeau de l'agenda et « Votre lien » | M | 059-d, 059-e ; maquette |
| 059-r | « Vos créneaux » sans visio, et ses bandeaux | M | 059-e, 059-j, 059-q ; maquette |
| 059-k | Administration : code de vérification et liste | M | 059-f, 059-g ; maquette |
| 059-l | Administration : fiche, historique et journal | M | 059-k ; maquette |
| 059-m | Administration : noter un paiement, annuler une ligne | M | 059-d, 059-l ; maquette |
| 059-n | Administration : prolonger, suspendre, réactiver, activer la visio | M | 059-m ; maquette |
| 059-o | Inscription, suppression du compte et « Confidentialité » | S | 059-e ; maquette |
| 059-p | Page « Conditions de l'abonnement » | S | textes du PO ; maquette |
| 059-z | Rendre visible : réglages, essais réels, contrôle | S | 059-a à 059-r, 012, 028 ; **quatre prix, consignes de paiement et comptes** (toi) |

**En parallèle, trois développeurs au plus** : 059-a, 059-b et 059-c ensemble ; puis 059-q, 059-d et 059-g ; puis 059-e, 059-f et 059-h. Ces neuf tickets n'ont **aucun écran** et ne changent rien tant que les réglages sont absents : ils se fusionnent sans captures. Ensuite, maquettes validées : 059-i, 059-j et 059-k ensemble ; puis 059-l, 059-m et 059-n l'un après l'autre (même écran), avec 059-r (après 059-j) et 059-o à côté. Détail des fichiers partagés : fiche 059.

---

## Ce qui se fait sans tes comptes (ajouté le 2026-12-24)
**Ce que tu pourras faire après ce lot** : ouvrir tes comptes d'une traite avec un pas-à-pas dans l'ordre, saisir les clés, et passer directement aux essais réels. Rien de nouveau n'apparaît en recette : tout reste derrière les interrupteurs, éteints.

| Vague | En parallèle | Condition |
|---|---|---|
| 1 | 012-a, 021-y, 027-y, 027-x, 040-y, 028-a, 026-a, 029-c | aucune |
| 2 | 012-b (après 012-a) ; 028-b (après 028-a) ; 026-b (après 027-x et 040-y) ; 028-c (après 012-a, 021-y, 028-b) ; 058 (après 027-x) | la vague 1 fusionnée, ticket par ticket |
| 3 | 029-a, 029-b, 029-d | 027-x, 040-y et 028-a fusionnés |

**Fichiers touchés par deux tickets parallèles, et ordre de fusion conseillé** :

| Fichier | Tickets | Ordre |
|---|---|---|
| `apps/web/src/auth/server.ts` | 012-a, 027-x (012-b peut-être) | 012-a, puis 027-x ; fonctions différentes |
| `packages/integrations/src/index.ts` | 012-a, 021-y | libre ; lignes d'export |
| `.env.example` | 012-a, 028-a | libre |
| `docs/deploiement.md` | 012-a, 021-y, 028-a, 026-a (un lien), 028-c | parties séparées ; **028-c en dernier** |
| `tests/render-blueprint.test.ts` | 028-a, 028-b | 028-a d'abord (dépendance) |
| `apps/web/src/auth-code/whatsapp-code-form.tsx` | 040-y ; 027-x ne doit pas y toucher | — |
| `docs/tests.md` | 029-a, 029-b, 029-c, 029-d | une partie par ticket |
| `e2e/playwright.config.ts` | 029-a seul | 029-b et 026-b n'y touchent pas |

**028-a se fusionne en deux PR**, à cause de la recette Render : la variable `DEMO_DATA` d'abord, la garde ensuite. Aucune dépense, aucun changement d'offre (détail dans la fiche).

---

## Ce que tu devras faire toi-même, et pour quand
Les comptes, clés et mots de passe sont **gérés par toi seul** : l'équipe prépare un pas-à-pas, tu saisis. « Avant » = avant que ce ticket commence.

| Action | Avant le ticket | Remarque |
|---|---|---|
| Installer Node 24 sur l'ordinateur de travail (Node est le moteur qui fait tourner le code) | 001 | Pas-à-pas fourni. |
| Valider la liste des commandes autorisées aux agents | 001 | Préparée par le devops. |
| Valider le thème « Argile » | 007 | Le designer te le présente. |
| Valider les trois thèmes et l'identité du produit (couleurs, police) | 032-a | Puis la maquette de chaque écran avant son ticket. |
| Lire le compte rendu de la relecture et donner ton accord pour publier | 031, 005 | Ticket 030 : tout sera visible de tous, historique compris. |
| Créer le dépôt GitHub **public** et autoriser le premier envoi | 031, 005 | Sans lui, ni CI ni recette. Le tech-lead te dit quels réglages de sécurité activer. |
| Ouvrir le compte Render (hébergeur) avec une carte de paiement | 005 | ≈ 140 DH par mois pour la recette (prévu au budget). |
| Ouvrir le compte Resend (envoi d'e-mails, gratuit) | 012 | Sans nom de domaine, il n'envoie qu'à ton adresse : suffisant pour tes essais. |
| Créer le projet Google pour « Continuer avec Google » (gratuit) | 013 | Sert aussi au client (027-g, décision 56) : rien de plus à créer. |
| **Choisir le nom du produit** | **033** (étape 3) | Avancé : il est sur la page de présentation. Il sert aussi pour Meta (021-z), l'icône et l'appli (023, 025). Le choisir tôt permet aussi de lancer tôt les démarches Meta. |
| Décider au nom de qui ouvrir les comptes (ta structure ou ton nom) | 021-z | Pour Meta, puis Google Play. |
| Ouvrir les comptes Meta : développeur, portefeuille d'entreprise, WhatsApp Business avec le numéro d'essai fourni par Meta | 021-z | Le numéro d'essai suffit pour la recette. |
| Ouvrir le compte LiveKit (visio), région Europe (Francfort) | 022-z | Gratuit jusqu'à 5 000 minutes par mois. |
| Emprunter un iPhone | 022-z | À nouveau pour 029. |
| Générer et saisir les clés de notification (commande fournie) | 024 | |
| Créer et garder la clé de signature de l'appli Android (et sa copie de secours) | 025 | Si elle est perdue, l'appli ne peut plus être mise à jour. |
| Choisir le nom affiché comme responsable et l'adresse de contact de la page « confidentialité » | 037 | Voir la question plus bas : ils seront publics. |
| Ouvrir le compte Google Play (25 USD, une fois) | 026 | Compte personnel : Google exige **12 testeurs pendant 14 jours** avant de publier pour tous. Commence à chercher tes 12 testeurs dès l'étape 5 (tes premiers professionnels peuvent en faire partie). |
| Acheter le nom de domaine | 028 | ≈ 120 à 400 DH par an. |
| Meta : vérification de l'entreprise, numéro WhatsApp dédié (carte SIM), nom affiché | 028 | **À lancer tôt**, dès que le nom du produit est choisi : la vérification peut prendre du temps. |
| Fixer les quatre prix (sans et avec visio, au mois et à l'année), écrire les consignes de paiement (français et arabe), décider avec ton comptable qui fait les factures | 059-z | Saisis par toi chez l'hébergeur ; jamais dans le dépôt. |
| Installer une application d'authentification sur ton téléphone et garder les codes de secours | 059-z | Second facteur de ton administration. |
| Formalité auprès de la CNDP (loi 09-08) | ouverture du pilote à de vrais clients | Obligation légale, pas un ticket de code. Son numéro de récépissé ira sur la page « confidentialité ». |

## Ce qui peut avancer en parallèle
Ces tickets ne touchent pas les mêmes fichiers et peuvent être confiés à plusieurs agents en même temps :
- **Juste après 001** : 002, 003, 004, 021-a, 022-a, et 030 (relecture par le tech-lead).
- **Après 002** : 005 (devops, une fois le dépôt créé) ; **après 002 et 004** : 021-b.
- **Pendant l'étape 3** : 006 (essai sur téléphone) ; 039 seul juste après 007 (il déplace la mise en page commune) ; puis 008 et 032-a ensemble ; 023 dès que 032-a est fait.
- **Après 008 et 032-b** : la suite 009 → 010 → 011 → 011-b d'un côté (011-b touche P2, P3, P4 et l'agenda provisoire : pas en même temps que 016-a ni 020), 012, 013 et 033 de l'autre.
- **Étape 4** : 014 et 016-a ensemble ; puis 015 et 017 ensemble, et 016-b et 016-c ensemble (016-c fusionné après 016-b : c'est lui qui rend visibles les trois affichages).
- **Étape 5** : 018 dès que 016-a est fait ; 021-e en même temps que 021-c ; 021-f après 021-d.
- **Étapes 5 et 6** : 022-b et 022-c pendant 021-c et 021-d ; 022-e dès que 022-c est fait.
- **Étape 7** (019, 020, 032-z, 034, 035) : prête dès que 016-a (et 010, 011, 014, 015 selon les tickets) est fait. Rangée plus loin parce que moins urgente, mais un agent peut la faire plus tôt pour occuper une attente (par exemple pendant que tes comptes Meta ou LiveKit s'ouvrent). Seul 036 attend les rappels (021-c).
- **Après 015 et 021-a** : 027-a, en même temps que les étapes 5 à 8.
- **Étape 9, compte client** : 027-a → 027-b → 027-c → 027-d → 027-e → 027-z, l'un après l'autre (tous touchent C6 ou C7). *Ajouté le 2026-12-19* : 027-f après 027-a, en parallèle de 027-b (il ne touche que l'écran du code et le webhook), avant 027-z. *Ajouté le 2026-12-23* : 027-g dès que 013 est fait et la maquette C6 complétée validée ; avant ou après 027-z (le bloc Google n'apparaît qu'avec les clés Google).
- **Fiche 040** (mis à jour le 2026-12-15) : 040-a dès que 027-d est fait (sans attendre 027-z : WhatsApp reste « faux » jusqu'à 040-z), en même temps que 027-e ; puis 040-b (après 027-e) et 040-c **ensemble** (P1 et Réglages sont des écrans différents) ; 040-z après 027-z. 040-a et 040-b touchent P2 : pas en même temps que 034 ; 040-b touche P1 : pas en même temps que 013 ou 033 ; 040-c touche P9 : pas en même temps que 020, 024, 032-z, 034 ou 037.
- **Étape 10** : 028 (devops), puis le test fermé de 026, puis 029 (qa), qui dépend des deux (ordre revu le 2026-12-24).

À éviter en parallèle : deux tickets qui modifient le même écran (par ex. 008, 013, 033 et 040-b autour de P1 ; 009, 040-a et 040-b sur P2 ; 018, 021-f et 022-d sur P6 ; 016-a, 016-b, 016-c, 021-f et 022-d sur P5 (sauf 016-b avec 016-c, prévus ensemble : composants différents, petite fusion à prévoir) ; 020, 024, 032-z, 034, 037 et 040-c sur P9 ; 034 et 036 sur P11 ; 019 et 035 sur P8 ; 027-b, 027-c, 027-d et 027-e sur C7 ; 027-a, 027-d, 027-g et 027-z sur C6 ; 013 et 027-g ensemble (bouton Google commun) ; 022-c et 022-e sur C5). 019 et 020 ajoutent chacun une entrée au menu du professionnel : petite fusion à prévoir.

---

## Tes réponses du 2026-12-14
1. **Les thèmes** (décision 19) : trois thèmes au choix dans un menu ; « Argile » par défaut pour tout nouveau compte ; le thème habille tout ton espace et les pages de tes clients ; pas de choix libre des couleurs ni des polices ; une page de présentation très soignée, avec l'identité du produit, d'où l'on crée son compte ; ta page reste à l'adresse du produit. → Fiche parent 032 (trois tickets) et ticket 033. Les thèmes ne coûtent rien de plus par mois ; ils ajoutent du travail et des vérifications (6 captures par écran).
2. **La page de présentation et la connexion ne parlent pas des thèmes** (« faut pas parler de theme sur la page ! ») : la page présente l'outil (lien, réservation, rappel WhatsApp, visio), sans prix, sans témoignage, sans chiffre inventé ; les thèmes n'apparaissent que dans ton espace, au menu « Thème » ; « Argile » est donné d'office à l'inscription, sans le dire. → Ticket 033, ticket 008, ADR 007.
3. **Dépôt GitHub public** : avant le premier envoi, le tech-lead relit tout ce qui sera publié, historique compris, et tu donnes ton accord. → Ticket 030 ; la CI devient le ticket 031.
4. **Page « confidentialité »** : oui. → Ticket 037 (étape 8).
5. **Corriger et supprimer** : oui. → Tickets 034 (corriger ton nom et ton métier), 035 (supprimer un client), 036 (supprimer ton compte, depuis l'appli et par un lien web, comme l'exige Google Play), 027-c (le client supprime le sien).
6. **Visio et sur place par plage horaire** : oui. → Tickets 002, 003, 010, 014, 015 précisés.
7. **Essai de l'appli Android (ticket 006)** : sur la recette. → Ticket 006 précisé.

## Questions qui restent pour toi (une proposition par défaut chacune)
1. **Qui apparaît comme responsable sur la page « confidentialité », et avec quelle adresse de contact ?** Google Play et la CNDP demandent un nom et un moyen de contact, **visibles de tous** (la page est publique, et la fiche du Play Store aussi). *Recommandation : le nom de ta structure légale si elle existe (sinon ton nom), et une adresse e-mail réservée au produit, pas ton adresse personnelle (une adresse gratuite d'abord, puis une adresse sur le nom de domaine à l'étape 10).* **Par défaut : ta structure, et une adresse dédiée au produit.** À décider avant le ticket 037.
2. *(Tranchée le 2026-12-15 par tes décisions 34 et 35 : e-mail et numéro dans le même compte, dès sa création ; plus besoin de « relier ». Gardée pour l'historique.)* **Un professionnel qui a déjà un compte par e-mail et veut entrer par WhatsApp : un seul compte ?** (ajoutée le 2026-12-15, ticket 040) *Recommandation : oui, un seul compte, relié par le professionnel lui-même : il entre par e-mail ou Google, puis relie son numéro dans les Réglages avec un code reçu sur WhatsApp. On ne fusionne jamais deux comptes tout seuls, car rien ne prouve qu'une adresse et un numéro sont à la même personne. S'il choisit WhatsApp sans avoir relié son numéro, un nouveau compte vide est créé ; une phrase sur la page de connexion l'en avertit.* **Par défaut : un seul compte, relié depuis les Réglages.** À décider avant le ticket 040.

Les autres points ouverts sont confiés à l'équipe, avec une proposition déjà écrite dans les tickets : rendez-vous à venir d'un client que tu supprimes (035 : supprimés sans message, à confirmer par le PO) ; règle de suppression de ton compte (036 : clients prévenus puis effacement dans l'heure, à confirmer par le PO) ; pages des professionnels trouvables ou non sur les moteurs de recherche (033 : non en V1, à trancher par le PO).
