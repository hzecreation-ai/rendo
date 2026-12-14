# Avis PO — découpage de la première version : ordre des étapes, tickets, valeurs par défaut

> product-owner, 2026-12-14. Objet : ordre final des 10 étapes et des 41 tickets proposés par l'architecte (`docs/tickets/LISEZMOI.md`), avant de les présenter au porteur (jalon 3).
> **[F]** fondé sur une source publiée ; **[P]** choix du projet. Le porteur tranche.
> Domaine classé « courant » par le porteur (2026-12-14) : aucune relecture juridique prévue ; les faits juridiques ci-dessous sont donnés comme des faits, pas comme des jalons.

## 1. L'ordre des étapes — à modifier (deux déplacements)

**Diagnostic.** L'ordre de l'architecte est solide sur le plan technique et lève tôt les deux doutes techniques (étape 2). Les étapes 1 à 4 livrent tôt le premier indispensable du porteur : **le lien de réservation à partager** (étape 3) et la réservation qui apparaît dans l'agenda (étape 4). En revanche, le second indispensable, **le rappel avec « Je confirme / J'annule »**, n'arrive qu'à l'étape 6, derrière une étape 5 (historique des clients, réglages) qui a peu de risque et moins de valeur immédiate. Or les rappels sont à la fois :
- ce que le porteur a déclaré indispensable (décision 13.9) et le premier argument face à WhatsApp et Calendly gratuit (moins d'oublis : `docs/besoins.md`, partie 2) ;
- le **plus gros risque extérieur** du projet : nom du produit à choisir, comptes Meta à ouvrir, modèles de messages à faire accepter par Meta, vérification de l'entreprise qui peut prendre du temps ;
- ce qui permettra au porteur de **montrer la boucle complète** (lien → réservation → rappel → réponse dans l'agenda) pendant ses entretiens avec 15 à 20 professionnels.

**Ordre final proposé** (les numéros des tickets ne changent pas) :

| Étape | Titre | Tickets | Changement |
|---|---|---|---|
| 1 | Les fondations | 001, 002, 003, 004 | aucun |
| 2 | Premier essai sur ton téléphone | 005, 006 | aucun |
| 3 | Le professionnel prêt en deux minutes | 007 à 013 | aucun |
| 4 | Le client réserve | 014, 015, 016, 017 | aucun |
| 5 | **Les rappels WhatsApp et l'annulation** | **018**, 021-a à 021-z | avancée (ancienne étape 6) ; 018 y rejoint les rappels |
| 6 | La visio | 022-a à 022-z | avancée d'un cran (ancienne étape 7) |
| 7 | **Tes clients et tes réglages** | **019, 020** | reculée (ancienne étape 5, sans 018) |
| 8 | Notifications et appli Android | 023, 024, 025, 026 | aucun |
| 9 | Le compte client | 027-a, 027-b, 027-z | aucun |
| 10 | Prêt pour le pilote | 028, 029 | aucun |

**Justification de chaque déplacement :**
- **Rappels avant l'historique (étape 5)** : c'est un indispensable du porteur et le plus gros risque extérieur ; le lever tôt laisse du temps si Meta refuse un modèle ou tarde.
- **018 (ouvrir et annuler un rendez-vous) avec les rappels** : son effet principal, le message WhatsApp envoyé au client quand le professionnel annule, n'existe qu'avec les rappels ; montré seul à l'étape 4 ou 5, l'écran annoncerait un message qui ne part pas. Le ticket 021-c en dépend déjà.
- **Visio juste après les rappels (étape 6)** : c'est le point qui compte le plus pour les profs particuliers et les coachs (premiers professionnels démarchés) et le second risque (iPhone, réseau mobile) ; elle dépend de toute façon des rappels réels (022-z dépend de 021-z).
- **Clients et réglages reculés (étape 7)** : peu de risque, aucune dépendance extérieure ; ils restent avant les notifications, car 024 dépend de 020. Ils peuvent être **développés plus tôt** pour occuper un agent pendant que les comptes Meta ou LiveKit s'ouvrent (dépendances : 016, et 010, 011 pour 020).
- **Compte client en dernier (étape 9)** : on garde l'ordre de l'architecte ; c'est la fonction la plus incertaine (« il faudra vérifier sur le terrain que les clients acceptent d'en créer un », `docs/besoins.md`, partie 7).

**Contrôle des dépendances** : 021-c (004, 005, 015, 018, 021-a, 021-b) ; 021-f (016, 018, 021-d) ; 022-b (021-b) ; 022-d (018, 021-c, 021-e, 022-c) ; 022-z (021-z) ; 020 (010, 011, 016) ; 024 (020, 021-d, 021-e, 023) ; 029 (020) : toutes respectées par le nouvel ordre.

## 2. Tickets trop gros ou mal bornés — à préciser avant leur développement

Je ne crée aucun ticket ; l'architecte décide du découpage.

| Ticket | Problème | Proposition |
|---|---|---|
| 001 (M) | Deux chantiers dans un ticket : le squelette et les commandes locales, **et** la CI GitHub (12 critères). La CI dépend en plus d'un dépôt distant, qui est une décision du porteur. | Découper : « squelette et commandes locales » puis « CI GitHub Actions » (dès que le dépôt existe). |
| 002 (M) | Le schéma est posé en une fois : la question 5 (visio et sur place pour un même professionnel) change le schéma (`WeeklyAvailability`). | Faire trancher la question 5 **avant** 002. |
| 008 (M) | Mélange l'écran P1 et un outil générique (limitation de débit réutilisable par tout le produit). | Acceptable ; sinon déplacer l'outil de limitation dans 002. |
| 010 (M) | Mal borné : « mode par défaut » (`VIDEO` ou `IN_PERSON`) ne dit pas si un professionnel peut proposer les deux ; « propositions prêtes à cocher » et « premier jour de la semaine » non fixés. | Question 5 au porteur ; propositions et premier jour fixés ci-dessous (partie 6). |
| 011, CA5 | **Critère invérifiable** : « le PO chronomètre le parcours à la main ». Le PO ne manipule pas d'appareil. | Le chronométrage est fait **par le porteur ou un proche** qui découvre l'appli, sur la recette, temps noté dans le ticket ; le test de bout en bout reste le garde-fou automatique. |
| 021-z, CA4 | Contradiction avec le délai minimal de réservation (4 h, partie 6) : on ne pourra pas réserver « pour dans un peu plus d'une heure ». | Essai avec un rendez-vous pris 4 h à l'avance (on attend le rappel d'une heure avant), ou un délai minimal réduit **seulement en recette** par une variable d'environnement : choix de l'architecte. |
| 022-c (M) | Un chantier : écran d'entrée, salle à deux, réseau faible et reconnexion, détection des navigateurs incompatibles, cinq refus du serveur. | Découper : « entrée et salle » puis « réseau faible, navigateur incompatible, erreurs ». |
| 022-z (S) | Taille optimiste : essais réels sur Android, iPhone emprunté, 4G, mesure des données ; dépend de la disponibilité d'un iPhone. | Garder S pour le code, mais prévoir dans le plan le temps des essais avec le porteur. |
| 026 (S) | Mal borné : Google Play exige une page de confidentialité **et** la suppression du compte dans l'appli (partie 4 ci-dessous, [F]) ; seule la première est citée en dépendance. | Ajouter en dépendance le ticket « supprimer mon compte » si la question 4 est acceptée. |
| 027-z | Il manque un chemin vers « Mes rendez-vous » pour un client qui revient (seule l'étape C3 propose le compte). | Le designer prévoit un accès discret (par exemple depuis C4) ; sans fonction nouvelle. |
| 028 (S) | Petit en code, mais long en calendrier : vérification de l'entreprise chez Meta, numéro dédié, nom de domaine, écran Google publié. | Rien à découper ; le porteur lance les démarches Meta dès que le nom du produit est choisi. |

## 3. « Ce que tu pourras faire après cette étape » — corrigé

Les phrases de l'architecte étaient justes dans l'idée ; plusieurs promettaient un peu trop ou oubliaient ce que le porteur doit faire avant. Phrases corrigées (reprises dans `docs/tickets/LISEZMOI.md`) :
- **Étape 1** : juste. Rien à essayer ; je l'ai seulement raccourcie.
- **Étape 2** : précisé que la page en ligne est provisoire, que l'appli d'essai est jetable et installée avec l'aide de l'équipe, et qu'il faut d'abord le dépôt GitHub et le compte Render.
- **Étape 3** : « avec Google ou un code e-mail » suppose que tu aies ouvert le compte Resend et le projet Google ; « moins de deux minutes » devient un **objectif chronométré**, pas une promesse.
- **Étape 4** : « tout seul » précisé (en moins de 30 secondes, sans recharger) ; dit franchement qu'aucun message WhatsApp ne part encore et que le rendez-vous ne s'ouvre pas encore.
- **Étape 5** (rappels) : dit qu'en recette les messages ne vont qu'aux numéros déclarés auprès de Meta, que le rappel « la veille » demande de réserver plus de 24 h à l'avance et d'attendre, et qu'il faut d'abord le nom du produit et les comptes Meta.
- **Étape 6** (visio) : « un geste » est tenu, mais le navigateur demande une fois l'accès à la caméra et au micro (règle des navigateurs) ; la visio n'est ouverte que de 15 minutes avant à 30 minutes après ; l'essai iPhone demande un iPhone emprunté.
- **Étape 7** : décrit les nombres réellement affichés (partie 6).
- **Étape 8** : test fermé réservé à toi et à tes testeurs ; notification appli fermée seulement si l'essai de l'étape 2 l'a confirmé ; sur iPhone, notifications seulement si le site est ajouté à l'écran d'accueil (iOS 16.4 ou plus).
- **Étape 9** : « chez tous les professionnels » devient « chez tous les professionnels où il a réservé avec ce numéro ».
- **Étape 10** : ajoute ce qui peut retarder (vérification Meta) et rappelle la formalité CNDP comme une obligation légale, sans en faire un jalon.

## 4. Les quatre questions de l'architecte

**Question 1 — Essai du ticket 006 : d'accord avec la recette.** Elle servira ensuite à toutes les vérifications du porteur ; un « tunnel » vers l'ordinateur de travail ne fait gagner que l'ouverture de Render, qui est nécessaire de toute façon à l'étape 2. Aucun enjeu pour l'utilisateur final.

**Question 2 — Dépôt privé ou public : question technique, sans effet sur le produit vu par les utilisateurs.** D'accord avec « privé ». Je note seulement qu'un dépôt public exposerait les textes, les règles et le plan du produit avant son lancement.

**Question 3 — Page « confidentialité » : oui, et ce n'est plus vraiment un choix si l'appli va sur le Play Store.**
- **[F]** Google Play exige pour **toute** appli un lien vers une politique de confidentialité dans la console Play **et** dans l'appli elle-même, même si l'appli ne collecte aucune donnée ; la page doit être publique, en ligne (pas un PDF), et indiquer notamment qui édite l'appli, un moyen de contact, et la façon dont les données sont gardées et supprimées (Google Play, règle « User Data »).
- **[F]** Pour afficher le nom et le logo du produit sur l'écran « Continuer avec Google », Google demande une vérification de la marque, avec un lien vers la politique de confidentialité, hébergée sur le même domaine que le site (aide Google Cloud, « brand verification »).
- **[F]** La CNDP demande aux sites qui collectent des données par un formulaire d'informer les personnes : identité du responsable, finalités, destinataires, droits d'accès, de rectification et d'opposition, et numéro de récépissé de la CNDP (CNDP, « Conformité des sites web »). Le formulaire C2 (nom et numéro WhatsApp) est concerné ; la page de confidentialité est l'endroit naturel où mettre ces informations, avec un lien depuis C2.
- **[P]** Recommandation : une page simple, en français et en arabe, au vouvoiement, écrite par le PO d'après la partie 9 de l'architecture ; un petit ticket (S) placé **à l'étape 8, avant 026**, avec un lien depuis C2, P1 et les Réglages.

**Question 4 — Supprimer un client, supprimer son compte : oui, et j'ajoute « corriger son nom et son métier ».**
- **[F]** Google Play : une appli qui permet de créer un compte doit permettre de demander sa suppression **depuis l'appli** et **depuis un lien web**, et supprimer alors les données liées ; désactiver ou « geler » le compte ne compte pas comme une suppression (Google Play, « app account deletion requirements »). Le professionnel crée son compte dans l'appli Android : ce point conditionne donc le ticket 026.
- **[F]** Loi 09-08 : la personne a un droit d'accès (article 7), un droit de rectification, de mise à jour et d'effacement, gratuit, à traiter dans un délai franc de dix jours (article 8), et un droit d'opposition (article 9) ; refuser ces droits est puni d'une amende de 20 000 à 200 000 DH (d'après les textes publiés par la CNDP).
- **[P]** Aujourd'hui, le ticket 020 exclut « modifier le nom ou le métier ». Une faute de frappe dans le nom affiché resterait donc **dans tous les rappels WhatsApp** du professionnel, sans moyen de la corriger : c'est un risque d'usage réel et un droit de rectification non tenu.
- **[P]** Recommandation : à l'étape 7, deux petits tickets (S) : « Supprimer ce client » sur sa fiche (P8, avec confirmation ; c'est aussi ce que le professionnel fera quand un client lui demande d'effacer ses données) ; « Votre compte » dans les Réglages : modifier le nom affiché et le métier, supprimer le compte (avec confirmation, et un lien web de demande de suppression pour le Play Store). Pour le compte client (étape 9), un « Supprimer mon compte » sur « Mes rendez-vous » qui défait le lien avec les fiches, ajouté au ticket 027-b. Les fiches restent chez chaque professionnel, qui peut les supprimer.

## 5. Les deux points ouverts laissés à l'équipe

**a) Le lien vers « Votre rendez-vous » (C4) dans le rappel : un lien dans le texte du message, pas un second bouton.**
- **[F]** Meta : quand un modèle de message a **plus de trois boutons**, WhatsApp n'en montre que deux et remplace les autres par « Voir toutes les options » ; un modèle avec plus de trois boutons, ou mêlant réponses rapides et un autre type de bouton, ne s'affiche pas sur WhatsApp ordinateur (Meta, « Template components »).
- Le rappel visio a déjà trois boutons (« Je confirme », « J'annule », « Rejoindre la visio »). Un quatrième bouton cacherait l'un d'eux derrière « Voir toutes les options » : la visio ne s'ouvrirait plus **en un geste** (règle de conception 2).
- **Décision** : le lien `MANAGE` vers C4 est placé **dans le texte**, en fin de message, sur une ligne à part (« Détails ou annulation : {lien} »), dans les deux modèles de rappel (`rappel_sur_place`, `rappel_visio`) ; pas de lien dans `annulation_par_le_professionnel` (le rendez-vous n'existe plus). Même règle pour les deux rappels, pour rester simple. Les boutons restent : 2 (sur place) ou 3 (visio), tous visibles. Libellés exacts fixés au ticket 021-c.

**b) Les messages libres reçus sur WhatsApp : garder seulement la trace de l'événement, sans le texte ; pas de réponse automatique en V1.**
- **[P]** Personne ne lit ces messages en V1 (il n'y a pas de messagerie) : garder leur texte ne sert à rien et ajoute un risque, car un client peut y écrire des informations personnelles, voire de santé. C'est aussi le principe de la loi 09-08 : des données « adéquates, pertinentes et non excessives » au regard du but (article 3 ; texte de la loi à relire dans sa version officielle, non relue ici mot à mot).
- **[P]** Pas de réponse automatique : depuis le 2026-10-01, Meta fait payer les messages de service, au même tarif que les messages utilitaires (Meta, « Upcoming pricing updates… ») ; un envoi automatique à chaque message reçu serait une dépense sans plafond.
- **Ce qui protège le client** : le texte des rappels dira clairement que ce numéro n'envoie que des rappels et ne lit pas les messages, et l'invitera à contacter directement son professionnel. Texte exact au ticket 021-c.
- Risque restant, à suivre pendant le pilote : un client qui écrit « je serai en retard » au numéro des rappels ne sera pas lu. Le compteur des messages libres reçus (la trace) dira si c'est fréquent.

## 6. Les valeurs par défaut demandées par les tickets

| Valeur | Proposition | Raison | Marque |
|---|---|---|---|
| Durée d'un rendez-vous par défaut | **60 minutes** | Durée habituelle d'un cours particulier et d'une séance de coaching, les deux premiers publics. Un défaut juste évite une modification de plus et aide à tenir « prêt en deux minutes ». | [P] |
| Durées proposées au choix (P3) | **15, 30, 45, 60, 90, 120 minutes** | Couvre l'appel court (15–30), la séance (45–60), le cours long (90–120), sans liste interminable. | [P] |
| Délai minimal avant de pouvoir réserver | **4 heures** | Laisse au professionnel le temps de voir la réservation (il est souvent sur son ordinateur, et les notifications n'arrivent qu'à l'étape 8) ; garde le rappel « une heure avant » toujours possible. C'est aussi l'exemple donné par Calendly dans son aide. | [P] |
| Horizon de réservation | **30 jours à partir d'aujourd'hui** (glissant) | En V1, le professionnel **ne peut pas bloquer ses congés** (partie 13.4) : un horizon court limite les réservations pendant une absence. 30 jours suffit pour des séances hebdomadaires. À revoir après le pilote. | [P] |
| Rappels | **24 h avant** et **60 min avant** ; un rappel dont l'heure est passée n'est pas envoyé | Décision du porteur (17.6). Conséquence assumée : un rendez-vous pris moins de 24 h à l'avance n'a que le rappel « une heure avant ». | [P] (décision porteur) |
| Fenêtre d'accès à la visio | **de 15 minutes avant le début à 30 minutes après la fin** | Laisse le temps de régler caméra et micro, et de dépasser un peu ; le lien ne reste pas ouvert indéfiniment. Valeurs de l'architecture, validées. | [P] |
| Métier dans le profil (P2) | **Facultatif**, texte libre | « Prêt en deux minutes » et « pas de métier privilégié » : aucune raison de bloquer quelqu'un qui ne veut pas l'écrire. S'il est vide, l'aperçu et C1 n'affichent que le nom. | [P] |
| Propositions prêtes à cocher (P3) | « En semaine, en journée » : lundi à vendredi, 9 h – 12 h et 14 h – 18 h ; « En semaine, le soir » : lundi à vendredi, 18 h – 21 h ; « Le samedi matin » : 9 h – 13 h. Cumulables, modifiables jour par jour. | Le soir couvre les cours après l'école et les clients qui travaillent ; le samedi matin est courant pour les cours et le coaching. Libellés exacts au ticket 010. | [P] |
| Premier jour de la semaine (P3) | **Lundi** | Usage courant au Maroc dans le travail et l'école ; à confirmer par le designer. | [P] |
| Nombres affichés (P7, P8) | Total des rendez-vous **ce mois-ci**, **le mois dernier**, **depuis le début** ; par statut : **à venir**, **passés**, **annulés** (par le client ou par vous) | Répond à « le nombre de ses rendez-vous » sans tableau de bord (hors périmètre) ; « annulés par le client » est l'information utile contre les oublis. | [P] |

Toutes ces lignes sont reprises dans `docs/sources.md` (S-001 à S-016).

## 7. Autres remarques métier (pour mémoire, sans nouvelle fonction)
- **Pas de message après la réservation** : le client ne reçoit rien sur WhatsApp avant le rappel de la veille ; la page C3 est sa seule confirmation. Les textes de C3 devront le dire clairement (date, heure, « vous recevrez un rappel sur WhatsApp la veille »). À observer pendant le pilote et dans les entretiens.
- **Rappel avant que la visio soit visible** : tant que l'interrupteur `VIDEO_VISIBLE` est faux, un rendez-vous en visio reçoit `rappel_sur_place`. Le texte de ce modèle ne doit donc jamais dire « sur place » : il parle du « rendez-vous » sans préciser le lieu.
- **Formulaire C2** : le texte d'information (et la question d'une case à cocher, que le guide de la CNDP évoque) sera tranché au ticket 015, avec un lien vers la page de confidentialité.
- **Professionnel qui est aussi client** (fiche parent 027) : d'accord avec l'architecte, deux usages séparés, sans mélange des écrans.

## Questions au porteur (cinq, celles de l'architecte comprises)
1. « Pour l'essai de l'appli Android, on met le site en ligne sur la recette ? » — **Recommandation : oui, la recette** (elle sert ensuite à tous tes essais). Sinon : un lien provisoire vers l'ordinateur de travail, fermé juste après.
2. « Le code est rangé sur GitHub en privé ? » — **Recommandation : privé.** Aucun effet sur tes utilisateurs.
3. « On ajoute une page « confidentialité » ? » — **Recommandation : oui** ; Google Play l'exige pour toute appli, et la loi demande d'informer les clients qui laissent leur numéro. Un petit ticket à l'étape 8.
4. « Le professionnel peut supprimer un client, corriger son nom et son métier, et supprimer son compte ; le client peut supprimer son compte ? » — **Recommandation : oui** ; Google Play exige la suppression du compte dans l'appli, et la loi 09-08 donne le droit de faire corriger et effacer ses données. Deux petits tickets à l'étape 7, et un ajout au compte client.
5. « Un professionnel qui reçoit à la fois en visio et sur place peut-il le dire dès la V1 ? » — **Recommandation : oui** : il choisit le mode **pour chaque plage horaire** (par exemple lundi soir en visio, samedi matin sur place) ; le client voit le mode à côté de chaque heure, sans étape de plus. Si c'est non : un seul mode pour tous ses rendez-vous, et un prof qui fait les deux devra choisir. **À trancher avant le ticket 002**, car cela change la façon de ranger les créneaux.

**Par défaut : oui aux cinq.**

## Relecture humaine à prévoir
Aucune (domaine « courant », relecture juridique annulée par le porteur le 2026-12-14). Rappel factuel : la formalité auprès de la CNDP reste une obligation de la loi 09-08 avant de traiter les données de vrais clients.

Sources :
- Google Play, règle « User Data » (politique de confidentialité, suppression de compte) : https://support.google.com/googleplay/android-developer/answer/10144311?hl=en (lu le 2026-12-14)
- Google Play, « Understanding Google Play's app account deletion requirements » : https://support.google.com/googleplay/android-developer/answer/13327111?hl=en (lu le 2026-12-14)
- Google, « Submit for brand verification » : https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification ; « Verification requirements » : https://support.google.com/cloud/answer/13464321?hl=en (résultats de recherche du 2026-12-14, pages non relues en entier)
- CNDP, loi 09-08 (texte publié par la CNDP) : https://www.cndp.ma/wp-content/uploads/2023/11/Loi-09-08-Fr.pdf — articles 7, 8, 9 et sanctions lus par extraits le 2026-12-14 ; article 3 non relu mot à mot
- CNDP, « Conformité des sites web » : https://www.cndp.ma/conformite-des-sites-web/ (lu le 2026-12-14)
- Meta, « Template components » (affichage au-delà de trois boutons) : https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/components (extrait lu le 2026-12-14)
- Meta, « Upcoming pricing updates for … service and utility messages » : https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages (lu le 2026-12-14 ; une autre page de Meta évoque une part gratuite mensuelle : à revérifier au ticket 021-d si une réponse automatique est un jour envisagée)
- Calendly, « How to fine-tune your availability settings » (exemple d'un préavis de 4 heures) : https://help.calendly.com/hc/en-us/articles/1500004754122
