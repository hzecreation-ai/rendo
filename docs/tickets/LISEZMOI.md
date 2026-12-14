# Plan de la première version, étape par étape

*Proposé par l'architecte le 2026-12-14, à valider par le porteur (jalon 3).*
*Ordre revu par le PO le 2026-12-14 : les rappels WhatsApp passent avant l'historique des clients, et la visio juste après eux. Raisons dans `docs/revues/2026-12-14-ordre-des-etapes-po.md`.*

## En bref
- **10 étapes**, **41 tickets** (21 de taille M, 20 de taille S) et **3 fiches parent** (rappels, visio, compte client).
- Un **ticket** = un petit morceau de travail fait par un agent, vérifié, puis ajouté au produit. Taille **S** = une demi-journée d'agent ; **M** = une journée.
- Une **fiche parent** regroupe un gros morceau découpé en petits tickets ; la fonction reste **cachée** jusqu'au dernier ticket (« rendre visible »), pour que le produit reste toujours en état de marche.
- Rien d'autre que les sept points du périmètre et les quatre précisions. Aucun ticket pour les idées mises de côté (partie 13.4 de l'architecture).
- Tes deux indispensables arrivent tôt : **le lien à partager** à l'étape 3, **le rappel avec « Je confirme / J'annule »** à l'étape 5. Dès l'étape 5, tu peux montrer toute la boucle (lien → réservation → rappel → réponse dans l'agenda) aux professionnels que tu rencontres.

Mots utiles :
- **Recette** : une copie du produit en ligne, réservée aux essais, où tu vérifies chaque étape sur ton téléphone et ton ordinateur avant les vrais utilisateurs.
- **Faux** : un remplaçant de WhatsApp, de la visio ou de l'e-mail qui fait semblant d'envoyer. Grâce à lui, l'équipe avance **sans attendre tes comptes** ; le vrai service est branché dans un ticket à part, une fois ton compte ouvert.
- **CI** (intégration continue) : des vérifications automatiques qui tournent à chaque changement et bloquent tout ce qui casse.

Chaque écran attend **deux feux verts de ta part** : l'identité visuelle (une fois, avant le premier écran) et la maquette de l'écran (avant son ticket). Le designer y travaille en parallèle.

---

## Étape 1 — Les fondations (technique, courte)
**Ce que tu pourras faire après cette étape** : rien de visible encore. L'équipe aura une base de projet propre, vérifiée automatiquement, avec la façon de ranger les données et les règles de calcul des créneaux, des heures et des rappels. C'est court et nécessaire.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 001 | Squelette du projet et intégration continue | M | Node 24 installé ; autorisations des commandes validées |
| 002 | Modèle de données et cloisonnement entre professionnels | M | 001 ; ta réponse à la question 5 |
| 003 | Logique métier : créneaux libres et fuseaux horaires | M | 001 |
| 004 | Logique métier : statuts, rappels à planifier, fenêtre de visio, compteurs | M | 001 |

## Étape 2 — Premier essai sur ton téléphone
**Ce que tu pourras faire après cette étape** : ouvrir l'adresse de recette (une page provisoire, sans design) sur ton téléphone et ton ordinateur ; avec l'aide de l'équipe, installer sur ton téléphone Android une appli d'essai jetable (pas encore la vraie) et vérifier qu'elle reçoit une notification et montre ta caméra. Cet essai lève les deux doutes techniques **avant** de construire les notifications et l'appli. Il te faut d'abord le dépôt GitHub et le compte Render.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 005 | Environnement de recette en ligne (Render, Francfort) | S | 001, 002 ; dépôt GitHub et compte Render (toi) |
| 006 | Essai : notifications, caméra et micro dans l'appli Android | M | 001 ; 005 (ou tunnel temporaire, voir questions) |

## Étape 3 — Le professionnel prêt en deux minutes
**Ce que tu pourras faire après cette étape** : créer ton compte de professionnel (avec ton compte Google ou un code reçu par e-mail, une fois ces deux services ouverts par toi), donner ton nom et ton métier, cocher tes créneaux, puis partager ton lien sur WhatsApp, en français ou en arabe, sur ordinateur comme sur téléphone. Tu chronomètres le parcours : l'objectif est moins de deux minutes.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 007 | Français et arabe, mise en page et éléments de base | M | 001 ; identité visuelle validée |
| 008 | Connexion et inscription du professionnel par code e-mail (P1) | M | 002, 007 ; maquette P1 |
| 009 | Votre profil : nom affiché et métier (P2) | S | 008 ; maquette P2 |
| 010 | Vos créneaux : jours, heures, durée, visio ou sur place (P3) | M | 003, 009 ; maquette P3 |
| 011 | Votre lien de réservation à partager (P4) | S | 010 ; maquette P4 |
| 012 | Branchement réel de l'envoi des e-mails (Resend) | S | 005, 008 ; compte Resend (toi) |
| 013 | « Continuer avec Google » pour le professionnel | S | 005, 008 ; maquette P1 ; projet Google (toi) |

## Étape 4 — Le client réserve
**Ce que tu pourras faire après cette étape** : ouvrir ton lien sur ton téléphone comme le ferait un client, choisir un créneau, réserver avec un nom et un numéro WhatsApp, sans compte ; le rendez-vous apparaît dans ton agenda en moins de 30 secondes, sans recharger la page. Le lien collé dans WhatsApp montre un aperçu avec ton nom et ton métier. Aucun message WhatsApp ne part encore, et tu ne peux pas encore ouvrir ni annuler un rendez-vous.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 014 | Le client choisit un créneau (C1, page du lien) | M | 003, 007, 010 ; maquette C1 |
| 015 | Le client réserve sans compte (C2 et C3) | M | 002, 004, 014 ; maquettes C2, C3 |
| 016 | Agenda du professionnel (P5, accueil) | M | 002, 008 ; maquette P5 |
| 017 | Aperçu du lien dans WhatsApp ou Instagram | S | 014 ; maquette de l'aperçu |

## Étape 5 — Les rappels WhatsApp et l'annulation (fiche parent 021)
**Ce que tu pourras faire après cette étape** : réserver pour toi-même et recevoir sur ton WhatsApp le rappel avec « Je confirme » et « J'annule » ; ta réponse apparaît dans l'agenda. Ouvrir un rendez-vous et l'annuler : le client reçoit un message WhatsApp. En recette, les messages partent du numéro d'essai fourni par Meta et n'arrivent qu'aux quelques numéros que tu as déclarés (le tien, ceux de tes proches) ; pour voir le rappel « la veille », il faut réserver plus de 24 h à l'avance et attendre. Il te faut d'abord le nom du produit et tes comptes Meta.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 018 | Ouvrir un rendez-vous et l'annuler (P6) | M | 004, 016 ; maquette P6 |
| 021-a | Service WhatsApp : interface, faux, signature des webhooks | S | 001 |
| 021-b | Liens personnels du rendez-vous et purge quotidienne | S | 002, 004 |
| 021-c | Envoi des rappels dus et du message d'annulation | M | 004, 005, 015, 018, 021-a, 021-b |
| 021-d | Réception des réponses au rappel et des statuts | M | 021-a, 021-c |
| 021-e | Le client ouvre son rendez-vous depuis le rappel (C4) | S | 004, 007, 021-b ; maquette C4 |
| 021-f | Réponse du client et état des rappels dans l'agenda | S | 016, 018, 021-d ; maquettes P5, P6 |
| 021-z | Rendre visible : branchement réel de WhatsApp | S | 021-a à 021-f, 005 ; nom du produit et comptes Meta (toi) |

## Étape 6 — La visio (fiche parent 022)
**Ce que tu pourras faire après cette étape** : faire une vraie visio entre ton ordinateur et ton téléphone Android : tu appuies sur « Rejoindre la visio » dans le rappel WhatsApp, tu autorises une fois la caméra et le micro (le navigateur l'impose), et tu te retrouves face à l'ordinateur, sans rien installer. Le même essai se fait sur un iPhone emprunté. La visio s'ouvre de 15 minutes avant à 30 minutes après le rendez-vous ; on peut couper la caméra si le réseau faiblit. Rien n'est enregistré. Il te faut d'abord ton compte LiveKit.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 022-a | Service LiveKit : interface, faux, serveur local, webhooks | S | 001 |
| 022-b | Accès à la salle et comptage des minutes | M | 004, 021-b, 022-a |
| 022-c | Écran de visio : entrée, salle à deux, réseau faible (C5) | M | 007, 022-b ; maquette C5 |
| 022-d | Boutons « Rejoindre la visio » : rappel, C4, P6 | S | 018, 021-c, 021-e, 022-c ; maquettes C4, P6 |
| 022-z | Rendre visible : LiveKit réel, essais Android et iPhone | S | 022-a à 022-d, 021-z, 005 ; compte LiveKit et iPhone emprunté (toi) |

## Étape 7 — Tes clients et tes réglages
**Ce que tu pourras faire après cette étape** : voir la liste de tes clients avec le nombre de rendez-vous de chacun, ouvrir l'historique d'un client (passés et à venir) ; voir le nombre de tes rendez-vous ce mois-ci, le mois dernier et depuis le début ; depuis les Réglages, changer tes créneaux et ta langue, retrouver ton lien, te déconnecter.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 019 | Clients, historique et nombre de rendez-vous (P7, P8) | M | 016 ; maquettes P7, P8 |
| 020 | Réglages du professionnel (P9) | S | 010, 011, 016 ; maquette P9 |

## Étape 8 — Notifications et appli Android
**Ce que tu pourras faire après cette étape** : installer l'appli depuis le Play Store en test fermé (réservée à toi et aux testeurs que tu as invités) et recevoir une notification quand un client réserve, confirme ou annule, y compris appli fermée si l'essai de l'étape 2 l'a confirmé. Sur iPhone, ajouter le site à ton écran d'accueil (notifications à partir d'iOS 16.4). Il te faut ton compte Google Play ; si ce compte est à ton nom, Google demande 12 testeurs pendant 14 jours avant toute publication pour tous.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 023 | Site installable : icône, plein écran, page hors ligne | S | 007 ; identité visuelle ; nom du produit |
| 024 | Notifications au professionnel | M | 006, 015, 020, 021-d, 021-e, 023 ; maquette ; clés de notification (toi) |
| 025 | Appli Android : projet, lien vérifié, fabrication signée | M | 005, 006, 023 ; clé de signature (toi) |
| 026 | Appli sur le Play Store, en test fermé | S | 024, 025 ; compte Google Play et page de confidentialité (toi) ; suppression du compte (questions 3 et 4) |

## Étape 9 — Le compte client (fiche parent 027)
**Ce que tu pourras faire après cette étape** : comme client, après une réservation, créer un compte avec un code reçu sur WhatsApp, et retrouver en un seul endroit tous ses rendez-vous chez les professionnels où il a réservé avec ce numéro (en recette : deux professionnels de démonstration).

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 027-a | Connexion du client par code WhatsApp (C6) | M | 008, 015, 021-a ; maquette C6 |
| 027-b | Le client retrouve tous ses rendez-vous (C7) | S | 027-a, 021-e ; maquette C7 |
| 027-z | Rendre visible le compte client | S | 027-a, 027-b, 021-z ; maquette C3 |

## Étape 10 — Prêt pour le pilote
**Ce que tu pourras faire après cette étape** : ouvrir le produit à tes premiers professionnels, sur ton nom de domaine et avec tes comptes de production, une fois les sept points vérifiés de bout en bout. Ce qui peut retarder : la vérification de ton entreprise par Meta. La formalité auprès de la CNDP est une obligation de la loi avant de traiter les données de vrais clients.

| Ticket | Titre | Taille | Dépend de |
|---|---|---|---|
| 028 | Mise en production : nom de domaine, production, vrais comptes | S | 012, 013, 021-z, 022-z, 025, 027-z ; tes comptes de production |
| 029 | Vérification finale des sept points | M | 020, 021-z, 022-z, 024, 026, 027-z ; iPhone emprunté |

---

## Ce que tu devras faire toi-même, et pour quand
Les comptes, clés et mots de passe sont **gérés par toi seul** : l'équipe prépare un pas-à-pas, tu saisis. « Avant » = avant que ce ticket commence.

| Action | Avant le ticket | Remarque |
|---|---|---|
| Installer Node 24 sur l'ordinateur de travail (Node est le moteur qui fait tourner le code) | 001 | Pas-à-pas fourni. |
| Valider la liste des commandes autorisées aux agents | 001 | Préparée par le devops. |
| Répondre à la question 5 (visio et sur place pour un même professionnel) | 002 | Elle change la façon de ranger les créneaux. |
| Valider l'identité visuelle (couleurs, polices, icône) | 007 | Puis la maquette de chaque écran avant son ticket. |
| Créer le dépôt GitHub (l'endroit en ligne où le code est rangé et vérifié) | 005 | Sans lui, la CI ne tourne pas et Render ne peut pas publier la recette. Voir question 2. |
| Ouvrir le compte Render (hébergeur) avec une carte de paiement | 005 | ≈ 140 DH par mois pour la recette (prévu au budget). |
| Ouvrir le compte Resend (envoi d'e-mails, gratuit) | 012 | Sans nom de domaine, il n'envoie qu'à ton adresse : suffisant pour tes essais. |
| Créer le projet Google pour « Continuer avec Google » (gratuit) | 013 | |
| **Choisir le nom du produit** | 021-z | Décision du 2026-12-14 ; il sert aussi à l'icône et à l'appli (023, 025). |
| Décider au nom de qui ouvrir les comptes (ta structure ou ton nom) | 021-z | Pour Meta, puis Google Play. |
| Ouvrir les comptes Meta : développeur, portefeuille d'entreprise, WhatsApp Business avec le numéro d'essai fourni par Meta | 021-z | Le numéro d'essai suffit pour la recette. |
| Ouvrir le compte LiveKit (visio), région Europe (Francfort) | 022-z | Gratuit jusqu'à 5 000 minutes par mois. |
| Emprunter un iPhone | 022-z | À nouveau pour 029. |
| Générer et saisir les clés de notification (commande fournie) | 024 | |
| Créer et garder la clé de signature de l'appli Android (et sa copie de secours) | 025 | Si elle est perdue, l'appli ne peut plus être mise à jour. |
| Ouvrir le compte Google Play (25 USD, une fois) | 026 | Compte personnel : Google exige **12 testeurs pendant 14 jours** avant de publier pour tous. Commence à chercher tes 12 testeurs dès l'étape 5 (tes premiers professionnels peuvent en faire partie). |
| Acheter le nom de domaine | 028 | ≈ 120 à 400 DH par an. |
| Meta : vérification de l'entreprise, numéro WhatsApp dédié (carte SIM), nom affiché | 028 | **À lancer tôt**, dès que le nom du produit est choisi : la vérification peut prendre du temps. |
| Formalité auprès de la CNDP (loi 09-08) | ouverture du pilote à de vrais clients | Obligation légale, pas un ticket de code. |

## Ce qui peut avancer en parallèle
Ces tickets ne touchent pas les mêmes fichiers et peuvent être confiés à plusieurs agents en même temps :
- **Juste après 001** : 002, 003, 004, 021-a et 022-a.
- **Après 002** : 005 (devops) ; **après 002 et 004** : 021-b.
- **Pendant l'étape 3** : 006 (essai sur téléphone) ; 023 dès que 007 est fait.
- **Après 008** : la suite 009 → 010 → 011 d'un côté, 012 et 013 de l'autre.
- **Étape 4** : 014 et 016 ensemble ; puis 015 et 017 ensemble.
- **Étape 5** : 018 dès que 016 est fait ; 021-e en même temps que 021-c ; 021-f après 021-d.
- **019 et 020** (étape 7) : prêts dès que 016 (et 010, 011 pour 020) sont faits. Ils sont rangés plus loin parce que moins urgents, mais un agent peut les faire plus tôt pour occuper une attente (par exemple pendant que tes comptes Meta ou LiveKit s'ouvrent).
- **Étapes 5 et 6** : 022-b et 022-c pendant 021-c et 021-d.
- **Après 015 et 021-a** : 027-a, en même temps que les étapes 5 à 8.
- **Étape 10** : 028 (devops) et 029 (qa) ensemble ; l'essai en production de 028 vient en dernier.

À éviter en parallèle : deux tickets qui modifient le même écran (par ex. 008 et 013 sur P1 ; 018, 021-f et 022-d sur P6 ; 016, 021-f et 022-d sur P5 ; 020 et 024 sur P9). 019 et 020 ajoutent chacun une entrée au menu du professionnel : petite fusion à prévoir.

---

## Questions pour toi (une proposition par défaut pour chacune ; tu peux toutes les accepter d'un coup)
1. **Essai sur ton téléphone (ticket 006)** : le site doit être en ligne quelques heures. *Recommandation : utiliser la recette (ticket 005), qui servira ensuite à toutes tes vérifications. Autre possibilité : un lien provisoire vers l'ordinateur de travail, fermé juste après l'essai.* **Par défaut : la recette.**
   *Avis du PO : d'accord ; aucun enjeu pour tes utilisateurs.*
2. **Dépôt GitHub privé ou public ?** Privé : personne ne voit le code, mais les minutes de vérification automatique gratuites sont limitées chaque mois. Public : minutes gratuites, mais tout le code est visible de tous. *Recommandation : privé pour commencer.* **Par défaut : privé.**
   *Avis du PO : question technique, sans effet sur tes utilisateurs ; un dépôt public montrerait le plan du produit avant son lancement.*
3. **Une page « confidentialité »** (ce que l'appli garde comme données et où elles vont). Elle n'est pas dans les sept points, mais Google Play l'exige pour **toute** appli (lien dans la fiche et dans l'appli), Google la demande pour afficher ton nom sur l'écran « Continuer avec Google », et la CNDP demande d'informer les personnes qui laissent leurs coordonnées dans un formulaire. *Recommandation : oui, une page simple, textes écrits par le PO d'après la partie 9 de l'architecture, un petit ticket (S) à l'étape 8, avant 026, avec un lien depuis le formulaire de réservation.* **Par défaut : oui.**
4. **Supprimer un client, corriger son nom, supprimer son compte.** L'architecture validée prévoit que le professionnel puisse supprimer un client (et ses rendez-vous) et que la suppression d'un compte efface toutes ses données. Google Play exige qu'on puisse supprimer son compte depuis l'appli et depuis un lien web ; la loi 09-08 donne le droit de faire corriger et effacer ses données (article 8). Aujourd'hui, une faute de frappe dans ton nom resterait dans tous tes rappels WhatsApp. *Recommandation : oui ; à l'étape 7, deux petits tickets (S) : « Supprimer ce client » sur sa fiche, et « Votre compte » dans les Réglages (modifier le nom et le métier, supprimer le compte) ; pour le compte client, « Supprimer mon compte » ajouté au ticket 027-b.* **Par défaut : oui.**
5. **Visio et sur place pour un même professionnel** (question ajoutée par le PO). Aujourd'hui, le plan prévoit un seul mode par professionnel : un prof qui donne des cours chez lui et en visio devrait choisir. *Recommandation : le mode se choisit pour chaque plage horaire (par exemple lundi soir en visio, samedi matin sur place) ; le client voit le mode à côté de chaque heure, sans étape de plus. À trancher avant le ticket 002.* **Par défaut : oui, un mode par plage horaire.**

Si tu acceptes les questions 3 et 4, l'architecte ajoute les tickets correspondants au plan (page de confidentialité à l'étape 8 ; « Supprimer ce client » et « Votre compte » à l'étape 7) et complète 027-b. Si tu acceptes la question 5, il précise les tickets 002, 003, 010 et 014.
