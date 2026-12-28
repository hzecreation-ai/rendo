# Besoins - RDV Pro (nom de travail provisoire)

*Version 1 du 13 décembre 2026, validée par le porteur le 14 décembre 2026 (« OK pour tout »).*
*Sources : `CLAUDE.md`, `docs/decisions.md` (décisions du 2026-12-13), `docs/etude-marche.md`.*

## 1. Promesse et vision

> « Que tu sois prof, coach ou ..., gère tous tes rendez-vous clients en un seul endroit ! »

RDV Pro est un outil pour **tout professionnel de service au Maroc** qui reçoit des clients sur rendez-vous. Le client réserve un créneau, reçoit un rappel, et si la séance a lieu à distance, la visio s'ouvre le jour du rendez-vous. Le modèle cité par le porteur est Doctolib, mais pour tous les métiers.

C'est un abonnement payé par le professionnel, utilisable en appli web (dans le navigateur) et en appli mobile. L'ambition : une appli si simple et agréable qu'elle donne envie de s'en servir.

## 2. Les utilisateurs

### Le professionnel
Prof particulier, coach, psychologue, consultant, esthéticienne, médecin ou autre : son métier n'est qu'une information de son profil.

- **Aujourd'hui** : il gère ses rendez-vous sur WhatsApp, au téléphone, dans un carnet ou avec Calendly gratuit. S'il travaille à distance, il passe par un appel vidéo WhatsApp ou Google Meet. Il est souvent indépendant, parfois informel, habitué au paiement en espèces. Les outils étrangers se paient en dollars par carte internationale, ce qui le freine.
- **Ce qu'il attend** (d'après l'étude, à confirmer sur le terrain) : moins de rendez-vous oubliés ou manqués, un seul endroit pour tous ses rendez-vous, une visio plus simple à lancer, et un prix modeste en dirhams (l'étude estime un prix acceptable entre 50 et 150 DH par mois).

### Le client
La personne qui prend rendez-vous : élève ou parent, client d'un coach, patient, y compris des Marocains vivant à l'étranger.

- **Aujourd'hui** : il écrit sur WhatsApp, le canal qu'il lit vraiment, et oublie parfois ses rendez-vous. Le non-respect des rendez-vous est un motif d'insatisfaction cité par une majorité de Marocains interrogés.
- **Ce qu'il attend** (d'après l'étude) : réserver vite, sans démarche compliquée ; être prévenu avant le rendez-vous ; rejoindre la visio sans rien installer.

## 3. Principes produit (décidés par le porteur le 2026-12-13)

- **Simplicité d'usage avant tout.** Une appli tellement simple et ergonomique qu'elle donne envie de l'utiliser. Ce principe passe avant l'ajout de fonctions.
- **Pas de métier privilégié.** Le métier est une simple information du profil du professionnel. Aucun métier n'est exclu, y compris la médecine.
- **Deux types de comptes.** Le professionnel et le client ont chacun un compte. Réserver sans compte reste possible pour un premier rendez-vous.
- **Statistiques et historique** des rendez-vous par client : gardés.
- **Forme** : un abonnement (SaaS) payé par le professionnel, en appli web et en appli mobile.

## 4. Ce que le produit ne fait pas pour l'instant

- **Pas de paiement dans l'appli.** Au Maroc on paie en espèces ; le sujet sera étudié plus tard.
- **Pas de liste de fonctionnalités arrêtée.** Elle sera définie plus tard avec le porteur.

## 5. Parcours essentiels

*Décrits du point de vue de la personne, sans détail d'écran. Uniquement ce que le porteur a déjà décidé.*

1. **Réserver un créneau.** Le client voit les créneaux libres de son professionnel, en choisit un et le réserve. Pour un premier rendez-vous, il peut le faire sans créer de compte ; ensuite, il a son propre compte. Le professionnel voit aussitôt le rendez-vous dans son agenda.
2. **Être rappelé.** Avant le rendez-vous, le client reçoit un rappel pour ne pas l'oublier. Le professionnel n'a rien à faire : le rappel part tout seul. *(Le canal, WhatsApp, SMS ou notification, reste à décider : voir questions 4 et 9.)*
3. **Faire la visio le jour du rendez-vous.** À l'heure prévue, le professionnel et le client rejoignent la visio depuis l'appli ou depuis le rappel, sans rien installer de plus. Pour les métiers en présentiel, ce parcours ne sert pas : le rendez-vous a lieu sur place.
4. **Retrouver l'historique et les statistiques.** Le professionnel retrouve, pour chaque client, la liste de ses rendez-vous passés et à venir. Il voit aussi des statistiques sur son activité (par exemple le nombre de rendez-vous). Le détail des statistiques sera défini avec les fonctionnalités.

## 6. Ce qui distingue le produit (d'après l'étude)

- **Un outil du professionnel, pas un annuaire.** Il partage son lien sur WhatsApp ou Instagram et y amène ses propres clients. Les tentatives « tous métiers » qui ont fermé (SWL.ma, plateformes de psychologues) devaient attirer à la fois les experts et les clients.
- **La visio intégrée, en un geste**, dans le navigateur, sans installation pour le client. Hors santé, aucune offre marocaine ne la propose.
- **Des rappels sur WhatsApp**, le canal que les Marocains lisent, avec la possibilité de confirmer ou d'annuler.
- **Un prix affiché en dirhams**, payable sans carte internationale.
- **Une appli en français et en arabe**, rare chez les concurrents.
- **Un traitement sérieux des données personnelles**, argument de confiance pour les thérapeutes et coachs.
- **La simplicité**, principe déjà décidé. Chaque atout est imitable ; leur réunion dans un outil simple, tous métiers et marocain n'existe pas encore.

## 7. Points d'attention (d'après l'étude)

- **Volonté de payer.** C'est le vrai doute : des indépendants qui se débrouillent gratuitement avec WhatsApp et Calendly paieront-ils un abonnement ? Aucune enquête ne le dit.
- **Coût par professionnel.** Visio et rappels WhatsApp coûtent ensemble environ 55 à 90 DH par mois pour un professionnel actif ; face à un prix acceptable de 50 à 150 DH, la marge est mince si la visio est illimitée.
- **Rappels WhatsApp payants.** Depuis octobre 2026, chaque rappel WhatsApp coûte environ 0,21 DH, même si le client vient d'écrire.
- **Comptes clients.** Les outils les plus simples ne demandent jamais de compte au client ; il faudra vérifier sur le terrain que les clients acceptent d'en créer un après le premier rendez-vous.
- **Appli mobile côté client.** Un client qui réserve depuis un lien dans son navigateur n'aura pas l'appli : ses rappels devront passer par WhatsApp ou SMS, qui sont payants.
- **Paiement.** Le cash convient au Maroc, pas aux clients vivant à l'étranger. Et l'abonnement du professionnel devra être encaissé sans Stripe, absent du Maroc.
- **Médecine.** Un médecin peut utiliser l'outil pour son agenda, mais une consultation médicale en visio exige une autorisation de télémédecine (décret 2-18-378) ; DabaDoc occupe déjà ce terrain.
- **Données sensibles.** Pour un psychologue, un thérapeute ou un médecin, l'historique des rendez-vous peut révéler un état de santé : il faudra probablement une autorisation préalable de la CNDP (l'autorité marocaine de protection des données), pas une simple déclaration.
- **Données à l'étranger.** Les services de visio et WhatsApp ont leurs serveurs hors du Maroc : ce transfert doit être déclaré et encadré (loi 09-08).
- **Tous métiers.** Pour la coiffure, la kiné ou le sport en salle, la visio n'apporte rien : l'argument sera l'agenda et les rappels.
- **Concurrence.** DabaDoc ou Nabady pourraient s'ouvrir à d'autres métiers ; WhatsApp et Calendly gratuit restent des substituts « suffisants » pour beaucoup.

## 8. Questions tranchées par le porteur le 14 décembre 2026

*Le porteur a accepté les dix propositions d'un coup (« OK pour tout »). Chaque proposition ci-dessous est donc une décision.*

1. **Vétérinaires** (rendez-vous, rappels de vaccins, carnet de santé de l'animal) : font-ils partie de ce produit ?
   *Proposition : non pour l'instant. Un vétérinaire peut utiliser RDV Pro pour ses rendez-vous comme tout professionnel ; le carnet de santé et les rappels de vaccins restent une idée à part, à revoir plus tard.*
2. **Trois règles de simplicité** : le professionnel est prêt en deux minutes ; la visio s'ouvre en un geste depuis le rappel ; un écran, une seule action principale.
   *Proposition : les adopter comme règles de conception, au même rang que le principe de simplicité.*
3. **Projet antérieur du porteur** : le reprendre ou repartir de zéro ?
   *Proposition : l'architecte l'examine au moment de l'architecture et dit ce qui est réutilisable ; pas de reprise d'office.*
4. **Coût des rappels et de la visio** : qui le supporte ?
   *Proposition : inclus dans l'abonnement du professionnel, jamais facturé au client, avec un plafond mensuel de visio et de rappels dont le chiffre sera fixé après le pilote.*
5. **Langues de l'appli.**
   *Proposition : français et arabe dès le lancement ; les clients peuvent écrire en darija ; l'anglais plus tard si les clients de l'étranger le demandent.*
6. **Premiers professionnels à démarcher**, sans changer le principe « tous métiers » (l'appli reste ouverte à tous).
   *Proposition : commencer par les profs particuliers (soutien scolaire, langues) et les coachs, pour qui la visio compte le plus et dont les données sont moins sensibles. Psychologues et thérapeutes ensuite, une fois le volet données personnelles réglé.*
7. **Entretiens de terrain** avec 15 à 20 vrais professionnels (questions en partie 9).
   *Proposition : les faire avant de figer le prix et la liste des fonctionnalités, sans bloquer la validation de ce document ni l'architecture.*
8. **Lien de réservation à partager** : le professionnel reçoit un lien à coller dans WhatsApp ou Instagram, par lequel ses clients réservent. L'étude en fait le cœur de la différence avec un annuaire.
   *Proposition : le considérer comme indispensable dès la première version.*
9. **Rappel avec « je confirme / j'annule »** : le client répond directement au rappel, et le professionnel voit la réponse.
   *Proposition : indispensable dès la première version, par WhatsApp en priorité.*
10. **Relecture juridique** (CNDP, données à l'étranger, données de santé).
    *Proposition : faire relire par un juriste marocain avant d'ouvrir le pilote à de vrais clients, et lancer les démarches CNDP à ce moment-là.*

## 9. Questions à poser sur le terrain

À poser à de vrais professionnels marocains (profs, coachs, psychologues, consultants, et quelques métiers sans visio) :

1. Comment gèrent-ils leurs rendez-vous aujourd'hui : WhatsApp, téléphone, carnet, Calendly, rien ?
2. Combien de rendez-vous par mois, combien en visio, avec quel outil de visio ?
3. Combien de rendez-vous manqués ou oubliés par mois, et combien cela leur coûte-t-il ?
4. Combien accepteraient-ils de payer par mois, et à partir de quel prix renonceraient-ils ?
5. Comment préféreraient-ils payer l'abonnement : carte, virement instantané, agence, recharge, par mois ou par trimestre ?
6. Leurs clients accepteraient-ils de créer un compte après le premier rendez-vous ?
7. Quelle part de leurs clients vit hors du Maroc, et comment ces clients paient-ils ?
8. Dans quelle langue écrivent-ils à leurs clients, et dans quelle langue veulent-ils l'appli ?
9. Un rappel WhatsApp envoyé au nom de l'outil leur conviendrait-il, ou veulent-ils qu'il parte de leur propre numéro ?
10. Qu'est-ce qui les ferait abandonner WhatsApp et Calendly gratuit pour un nouvel outil ?
11. Quelles inquiétudes ont-ils sur la confidentialité de leurs clients, surtout les thérapeutes ?
12. Quelqu'un d'autre (secrétaire, assistant) gère-t-il leurs rendez-vous à leur place ? Que devrait-il pouvoir voir et faire ? *(ajoutée le 2026-12-17, décision 47)*

## 10. Administration et abonnement

*Rédigée le 2026-12-28 (PO). **Statut : à valider par le porteur.** Cadre : décision 57 (`docs/decisions.md`). Textes exacts : `docs/revues/2026-12-28-admin-abonnement-po.md`. Sources : `docs/sources.md`, S-083 à S-091. Les règles sont des choix du projet [P], sauf mention [F].*

### 10.1 But et périmètre

Le porteur suit les professionnels abonnés, note leurs paiements reçus par virement ou en espèces, et l'appli en tire toute seule l'échéance, les relances et l'arrêt des nouvelles réservations.

- **Dans cette étape** : l'administration, la page « Votre abonnement », les e-mails d'abonnement, l'effet d'une suspension sur la réservation.
- **Suite, pas maintenant** : le paiement en ligne par carte.
- **Inchangé** : rien n'est facturé au client, et aucun paiement ne passe dans l'appli entre le client et le professionnel.
- **Vocabulaire** : « professionnel » = l'abonné ; « client » = la personne qui prend rendez-vous. Dans l'interface, on écrit « Votre abonnement », comme « Votre compte » et « Votre lien » (la décision 57 dit « Mon abonnement »).

### 10.2 États de l'abonnement

L'**échéance** est le dernier jour couvert, **compris**. L'état se déduit des dates ; seule la suspension à la main est une décision du porteur.

| État | Quand | Le professionnel | Un client peut réserver |
|---|---|---|---|
| **Pas encore ouvert** | l'abonnement n'est pas ouvert (10.4) | ne voit rien sur l'abonnement | oui |
| **Essai** | aucun paiement valable, jusqu'à l'échéance de l'essai | tout est ouvert | oui |
| **Actif** | au moins un paiement valable, jusqu'à l'échéance | tout est ouvert | oui |
| **Grâce** | du 1er au 7e jour après l'échéance (essai ou abonnement) | tout est ouvert, avec un avertissement | oui |
| **Suspendu (impayé)** | à partir du 8e jour après l'échéance, à 0 h | garde tout, sauf les nouvelles réservations | non |
| **Suspendu (à la main)** | décision du porteur | comme ci-dessus | non |
| **En suppression** | le professionnel a supprimé son compte (effacé dans l'heure) | plus d'accès | non |

| Passage | Déclencheur |
|---|---|
| Pas encore ouvert → Essai | ouverture de l'abonnement par le porteur |
| (nouveau compte) → Essai | profil enregistré, une fois l'abonnement ouvert |
| Essai, Actif → Grâce | le lendemain de l'échéance, à 0 h |
| Grâce → Suspendu (impayé) | le 8e jour après l'échéance, à 0 h |
| Essai, Grâce, Suspendu (impayé) → Actif | paiement noté, si la nouvelle échéance n'est pas dépassée |
| Grâce, Suspendu (impayé) → Essai ou Actif | prolongation (Actif s'il existe un paiement valable, sinon Essai) |
| Actif → Essai, Grâce ou Suspendu (impayé) | annulation d'un paiement noté par erreur : l'état est recalculé |
| Tout état sauf « En suppression » → Suspendu (à la main) | « Suspendre » |
| Suspendu (à la main) → état donné par les dates | « Réactiver » |
| Tout état → En suppression | le professionnel supprime son compte |

Une suspension à la main l'emporte sur les dates : un paiement noté pendant ce temps avance l'échéance, mais ne rouvre pas les réservations.

### 10.3 Règles de dates

Toutes les dates sont des **jours du calendrier marocain** (`Africa/Casablanca`, GMT toute l'année). Un jour commence à 0 h et finit à minuit.

1. **Essai** : échéance = jour de départ + 30 jours. Le jour de départ est offert.
2. **Paiement** : deux durées seulement, **1 mois** ou **1 an** (12 mois).
   - Reçu **au plus tard le 7e jour de grâce** (essai, actif, grâce) : nouvelle échéance = **ancienne échéance** + durée. Payer en avance ne fait perdre aucun jour ; payer pendant la grâce n'en fait gagner aucun.
   - Reçu **après** : nouvelle échéance = **jour où le paiement est noté** + durée. Le professionnel ne paie pas les jours où ses réservations étaient fermées.
   - C'est la **date de réception** qui départage les deux cas : un virement reçu pendant la grâce et noté trop tard compte comme reçu à temps.
3. **Mois de longueurs différentes** : l'échéance tombe toujours le même jour du mois, le **jour de référence** ; si ce jour n'existe pas, c'est le dernier jour du mois, et le jour de référence ne change pas.
4. **Jour de référence** : fixé par la première échéance. Une prolongation le remplace par le jour de la nouvelle échéance. Un paiement reçu après la grâce le remplace par le **jour où il est noté** : noté le 31 janvier, l'échéance va au 28 février, la suivante au 31 mars.
5. **Prolongation** : de 1 à 365 jours, ajoutés à l'échéance, ou à aujourd'hui si le compte est suspendu pour impayé.
6. **Grâce** : 7 jours, de l'échéance + 1 à l'échéance + 7 compris, après un essai comme après un abonnement.

| Cas | Situation | Action | Nouvelle échéance |
|---|---|---|---|
| Essai | compte créé le 5 janvier 2027 | aucune | 4 février 2027 |
| Impayé | échéance le 4 février 2027 | aucune | inchangée ; grâce du 5 au 11 février, suspendu le 12 à 0 h |
| Pendant l'essai | échéance le 4 février 2027 | 1 mois reçu le 20 janvier | 4 mars 2027 |
| En avance | échéance le 4 mars 2027 | 1 mois reçu le 1er mars | 4 avril 2027 |
| En retard, pendant la grâce | échéance le 4 février 2027 | 1 mois reçu le 9 février | 4 mars 2027 |
| Reçu à temps, noté tard | échéance le 4 février 2027 | reçu le 10 février, noté le 14 | 4 mars 2027 ; réservations rouvertes le 14 février |
| Après suspension | échéance le 4 février 2027 | reçu et noté le 20 février | 20 mars 2027 |
| À l'année | échéance le 4 février 2027 | 1 an reçu le 1er février | 4 février 2028 |
| Mois courts | compte créé le 1er janvier 2027, échéance le 31 janvier (jour de référence 31) | 1 mois, trois fois de suite | 28 février, puis 31 mars, puis 30 avril 2027 |
| Année bissextile | échéance le 29 février 2028 (jour de référence 31) | 1 an | 28 février 2029 |
| Prolongation | échéance le 4 février 2027, encore en essai | + 10 jours | 14 février 2027 (jour de référence 14) |
| Prolongation après suspension | échéance le 4 février 2027, on est le 20 | + 10 jours | 2 mars 2027 |
| Minuit | profil enregistré le 5 janvier à 23 h 59, ou le 6 à 0 h | aucune | 4 février, ou 5 février 2027 |

### 10.4 Ouverture de l'abonnement et prix pas encore fixé

- Tant que le porteur n'a pas **ouvert l'abonnement**, rien ne change : pas de compte à rebours, pas de suspension, pas d'e-mail, pas de page « Votre abonnement », pas de mention d'essai à l'inscription.
- L'ouverture exige : prix au mois, prix à l'année, consignes de paiement en français et en arabe. S'il en manque un, l'abonnement ne s'ouvre pas et ce qui manque est nommé.
- **Aucun prix, aucun exemple de prix, aucun « 0 DH »** n'apparaît dans un écran, un e-mail, un test visible ou une maquette. Les maquettes écrivent « [prix] ».
- **Comptes déjà existants** : leur essai de 30 jours part du **jour de l'ouverture**, pas de leur création. Personne n'est suspendu par surprise.
- Un changement de prix vaut pour les paiements suivants ; les paiements déjà notés gardent leur montant.
- Les consignes de paiement (dont les coordonnées bancaires) sont **saisies par le porteur** ; jamais dans le dépôt, les tickets, les captures ni les journaux.

### 10.5 Le porteur, dans l'administration

L'administration est **en français seulement** : le porteur en est le seul utilisateur. L'accès est réservé à son compte, avec double vérification (voir `docs/architecture.md`).

**US-A1 — Voir la liste.** En tant que porteur, je vois tous les professionnels et leur état, pour savoir qui relancer.
- CA1. Chaque ligne donne : nom affiché, état (un mot, jamais la couleur seule), échéance.
- CA2. Ordre : en grâce, puis essai et actif par échéance la plus proche, puis suspendus, puis en suppression.
- CA3. Aucun nom, numéro ni rendez-vous de client n'apparaît, ni à l'écran ni dans les données envoyées au navigateur.
- CA4. Liste vide : « Aucun professionnel pour le moment. »
- CA5. Un compte sans profil enregistré n'apparaît pas.

**US-A2 — Chercher.** Je retrouve un professionnel par son nom, son e-mail ou son numéro.
- CA1. Un seul champ ; sans tenir compte des majuscules ni des accents ; une partie du mot suffit.
- CA2. Le numéro se trouve écrit « 06… » comme « +212 6… », avec ou sans espaces.
- CA3. La recherche ne porte jamais sur les clients : le nom d'un client ne donne aucun résultat.

**US-A3 — Ouvrir une fiche.** Je vois la situation d'un professionnel sur un seul écran.
- CA1. Coordonnées : nom affiché, métier, e-mail, numéro, langue, date de création.
- CA2. Abonnement : état, échéance, et la date de suspension prévue pendant la grâce.
- CA3. Compteurs seulement, ce mois-ci et depuis le début : messages WhatsApp et minutes de visio (par participant). Ils suffisent à voir si le compte sert et ce qu'il coûte, sans lire les clients ni les rendez-vous.
- CA4. Historique, le plus récent en premier : paiements (durée, montant, moyen, date de réception, note), annulations, prolongations, suspensions, réactivations, avec date, motif et échéance avant et après. Chaque ligne dit ce qui a été fait (« Paiement · 1 mois »), pas le nom du bouton.
- CA5. Une action principale : « Noter un paiement ». Prolonger et suspendre (ou réactiver) sont secondaires.

**US-A4 — Noter un paiement.**
- CA1. Je saisis : durée (1 mois ou 1 an), montant en DH, moyen (virement ou espèces), date de réception (aujourd'hui par défaut), note facultative.
- CA2. Le montant est rempli d'avance avec le prix de la durée choisie et reste modifiable. Il est obligatoire et supérieur à 0.
- CA3. Une date future, ou antérieure à la création du compte, est refusée.
- CA4. **Avant** d'enregistrer, l'écran montre l'échéance actuelle, la nouvelle, et l'état qui en résulte.
- CA5. Un double appui ne crée qu'un paiement.
- CA6. Si le compte était suspendu pour impayé et que la nouvelle échéance n'est pas dépassée, les réservations rouvrent aussitôt.
- CA7. Si le compte est suspendu à la main, l'écran prévient que le paiement ne le rouvre pas.
- CA8. Le professionnel reçoit l'e-mail « paiement reçu » (US-P4).
- CA9. Une aide sous la note rappelle de ne pas y écrire de coordonnées bancaires.

**US-A5 — Corriger une erreur de saisie.** On annule la ligne fausse, puis on note la bonne ; on ne modifie jamais une ligne.
- CA1. Seule la **dernière** ligne non annulée (paiement ou prolongation) peut être annulée, avec un motif obligatoire.
- CA2. L'échéance et le jour de référence reviennent à leur valeur d'avant ; l'état est recalculé. L'écran montre le résultat avant de confirmer, y compris « Ce compte sera suspendu aussitôt ».
- CA3. La ligne annulée reste visible, barrée, avec le mot « Annulé », la date et le motif.
- CA4. Aucun e-mail ne part tout seul à l'annulation.
- CA5. Exemple : échéance le 4 février 2027 ; « 1 an » noté par erreur (4 février 2028) ; annulation (4 février 2027) ; « 1 mois » noté (4 mars 2027).

**US-A6 — Prolonger.** J'offre des jours (geste commercial, compte de test).
- CA1. Nombre de jours entier de 1 à 365, motif obligatoire, nouvelle échéance montrée avant de confirmer.
- CA2. Une prolongation n'est pas un paiement : aucun montant.
- CA3. Pas d'e-mail ; la nouvelle date se voit sur « Votre abonnement ».
- CA4. Indisponible pendant une suspension à la main : réactiver d'abord.

**US-A7 — Suspendre à la main.**
- CA1. Confirmation avec motif obligatoire, qui redit l'effet : plus de nouvelles réservations, rendez-vous et rappels maintenus.
- CA2. Effet immédiat. Le motif reste interne : il n'est montré ni au professionnel ni au client.
- CA3. L'échéance ne change pas.

**US-A8 — Réactiver.**
- CA1. Proposé seulement pour une suspension à la main.
- CA2. L'état redevient celui des dates. Si l'échéance est dépassée depuis plus de 7 jours, l'écran prévient avant : « Ce compte restera suspendu pour impayé. Notez un paiement ou prolongez-le. »
- CA3. Les jours de suspension ne sont pas rendus automatiquement ; « Prolonger » sert à cela.

**US-A9 — Régler et ouvrir l'abonnement.** Date d'ouverture, prix et consignes sont des réglages saisis chez l'hébergeur (ADR 010), pas un écran : ils changent rarement.
- CA1. L'administration montre, en lecture seule, si l'abonnement est ouvert, depuis quand, et ce qui manque pour l'ouvrir. Les consignes de paiement ne sont pas affichées en entier.
- CA2. L'administration fonctionne avant l'ouverture : l'état affiché est « Pas encore ouvert ». Seules actions possibles alors : suspendre à la main et réactiver. Un professionnel suspendu ainsi voit « Votre abonnement » et le bandeau, sans date.
- CA3. Une fois passée, la date d'ouverture ne se change plus : elle déplacerait la fin des essais en cours.

**US-A10 — Journal.** Toute action de US-A4 à US-A8 est inscrite : date et heure, action, professionnel, valeurs avant et après, motif. Le journal ne se modifie pas et ne contient aucune donnée de client.

### 10.6 Le professionnel

**US-P1 — Savoir avant de s'inscrire.**
- CA1. Abonnement ouvert : la page de connexion et d'inscription dit « 30 jours gratuits, sans carte bancaire. Ensuite, Rendo est sur abonnement. », sans lien ni prix.
- CA2. L'inscription ne compte ni étape ni champ en plus.

**US-P2 — Consulter « Votre abonnement ».** La page est dans les Réglages.
- CA1. Elle montre : l'état en un mot, l'échéance en toutes lettres (jour, mois, année), ce qui se passe ensuite, comment payer.
- CA2. « Comment payer » dit que l'abonnement se règle par virement ou en espèces, en dehors de l'appli, et que les consignes arrivent par e-mail.
- CA3. **Ni prix, ni coordonnées bancaires, ni lien ou bouton de paiement** sur cette page : elle s'ouvre aussi dans l'appli Android (S-083, S-084). La page est la même partout.
- CA4. Elle s'ouvre dans tous les états, y compris suspendu.
- CA5. C'est un écran de consultation : aucun bouton principal.

**US-P3 — Être prévenu dans l'agenda.** Un bandeau, avec un lien « Voir votre abonnement ».
- CA1. Affiché : de l'échéance − 7 jours à l'échéance, pendant la grâce, et tant que le compte est suspendu. Jamais en dehors.
- CA2. Il ne cache rien et ne bloque aucune action.

**US-P4 — Recevoir les e-mails.** Envoyés dans la langue du professionnel, à l'adresse de son compte.

| E-mail | Quand | Exemple pour une échéance le 4 février 2027 |
|---|---|---|
| Abonnement ouvert (comptes existants) | le jour de l'ouverture | — |
| Relance 1 | échéance − 7 jours | 28 janvier |
| Relance 2 | échéance − 1 jour | 3 février |
| Grâce | échéance + 1 jour | 5 février |
| Suspendu pour impayé | échéance + 8 jours | 12 février |
| Suspendu à la main | à la suspension | — |
| Paiement reçu | paiement noté | — |

- CA1. Les e-mails liés aux dates partent une fois par jour, à 9 h. Chacun part **une seule fois** par échéance.
- CA2. Juste avant l'envoi, l'état est relu : un paiement noté entre-temps annule la relance.
- CA3. Après une panne, seul l'e-mail qui correspond à la situation du jour part ; jamais deux relances d'un coup.
- CA4. Prix et consignes viennent des réglages au moment de l'envoi.
- CA5. L'e-mail « paiement reçu » donne le montant, le moyen, la date et la nouvelle échéance. Il dit qu'il **ne remplace pas une facture**.
- CA6. Aucun e-mail ne parle d'un client ni d'un rendez-vous.
- CA7. Un e-mail en échec est visible dans la fiche de l'administration et ne change ni l'échéance ni l'état.

**US-P5 — Travailler pendant une suspension.**
- CA1. Restent ouverts : agenda, fiches des clients, annulation d'un rendez-vous, visio, réglages, suppression du compte.
- CA2. Les rendez-vous déjà pris sont maintenus ; leurs rappels, réponses, messages d'annulation et visios fonctionnent.
- CA3. La page « Votre lien » prévient que les clients ne peuvent pas réserver pour le moment.
- CA4. Après réouverture, le lien, les créneaux et le thème sont ceux d'avant.

### 10.7 Le client

**US-C1 — Ouvrir la page d'un professionnel suspendu.**
- CA1. La page garde le nom et le thème du professionnel. Elle dit qu'il ne prend pas de nouveau rendez-vous en ligne pour le moment, et que les rendez-vous déjà pris ne changent pas.
- CA2. Elle ne parle **jamais** d'abonnement, d'impayé ni de suspension. Aucun créneau n'est affiché.
- CA3. Le texte est le même pour les deux suspensions.
- CA4. Un client en train de réserver au moment de la suspension revient sur cette page à l'appui sur « Réserver » ; l'erreur, en haut, dit que sa réservation n'a pas été enregistrée. Aucun rendez-vous n'est créé. Le serveur refuse aussi une demande directe. *(Retour sur la page fermée plutôt que sur le formulaire : retenu par le chef de projet le 2026-12-28, sous réserve de l'accord du porteur.)*

**US-C2 — Garder ses rendez-vous déjà pris.**
- CA1. Rappels, « Je confirme », « J'annule », page « Votre rendez-vous », « Mes rendez-vous » et visio marchent comme avant.
- CA2. « Choisir un autre créneau » mène à la page de US-C1.

### 10.8 Cas limites

| Cas | Règle |
|---|---|
| Compte en suppression | aucune action possible dans l'administration, aucun e-mail d'abonnement ; la fiche disparaît une fois le compte effacé |
| Paiements d'un compte supprimé | gardés sans lien avec la personne : date, montant, moyen, durée ; ni nom, ni e-mail, ni numéro, ni note (question 5) |
| Suppression avec du temps payé restant | la confirmation dit que l'abonnement prend fin ; un remboursement éventuel se fait en dehors de l'appli |
| Nouvelle inscription après suppression | nouvel essai de 30 jours ; accepté (rien n'est gardé pour le détecter) |
| Comptes existants à l'ouverture | essai de 30 jours à partir de l'ouverture (10.4) |
| Comptes de démonstration | refusés en production ; ailleurs, traités comme les autres |
| Compte de test pour la validation Google Play | « Prolonger » jusqu'à 365 jours ; pas d'état « exempté » |
| Remboursement | en dehors de l'appli ; dans l'administration, annuler le paiement avec le motif |
| Montant différent du prix | accepté et noté tel quel ; la durée choisie fait foi |
| Paiement de 3 mois en une fois | noter trois fois 1 mois |
| Adresse e-mail changée | les e-mails suivants partent à la nouvelle adresse |
| Tâche planifiée en panne | l'état se calcule à la lecture : une réouverture ou une suspension ne dépend jamais de la tâche |

### 10.9 Avant d'ouvrir l'abonnement (hors code)

1. Prix fixés après les entretiens.
2. Statut fiscal du vendeur connu ; façon d'établir les factures décidée (S-086, S-087).
3. Page « Confidentialité » mise à jour (paiements, e-mails, administration), textes dans l'avis PO.
4. Conditions de l'abonnement écrites (question 4).
5. Arabe relu par une personne de langue maternelle.

### 10.10 Écarté pour l'instant

Paiement en ligne ; plusieurs offres, codes de réduction, durée de 3 mois ; factures produites par l'appli ; liste des paiements sur la page du professionnel ; bouton « J'ai payé » ou envoi d'un justificatif ; relances par WhatsApp ; statistiques de revenus, filtres et export dans l'administration ; accès pour un deuxième administrateur ; connexion à la place d'un professionnel ; suppression automatique des comptes longtemps suspendus ; prix sur la page de présentation (à revoir quand il sera fixé).
