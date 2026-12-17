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
