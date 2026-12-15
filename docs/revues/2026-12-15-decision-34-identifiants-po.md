# Avis PO — décision 34 : e-mail et téléphone, deux identifiants uniques et équivalents

> product-owner, 15/12/2026. Objet : ce que la décision 34 du porteur change côté métier (règles, tickets, questions).
> **[F]** fondé sur une source publiée ; **[P]** choix du projet. Le porteur tranche.
> Pièces lues : `docs/decisions.md` (décisions 17.7, 25, 33, 34), `CLAUDE.md`, `docs/besoins.md`, `docs/tickets/LISEZMOI.md`, tickets 008, 009, 011, 013, 015, 027 (et 027-a, 027-b, 027-c, 027-z), 034, 036, 037, 040, ADR 005, maquettes P1 et P2.

## 0. En une phrase
La décision ajoute **un champ** à la mise en route du professionnel (son numéro WhatsApp, sur P2) et **un chemin** au client (l'e-mail). Le ticket 008 ne bouge pas. La vraie difficulté n'est pas l'écran : c'est qu'un identifiant **non vérifié** ne doit jamais ouvrir un compte, sinon une faute de frappe donne à un inconnu l'accès à l'agenda et à la liste des clients d'un professionnel.

## 1. Règles métier

### 1.1 Le principe qui commande tout le reste
- **R0 — Un identifiant n'ouvre un compte que s'il a été prouvé** par un code (e-mail ou WhatsApp) ou par Google (qui prouve l'adresse e-mail). Un numéro ou une adresse simplement tapés sont gardés, mais ne servent pas à se connecter tant qu'ils ne sont pas prouvés. [P]
  - Pourquoi : si un professionnel se trompe d'un chiffre en tapant son numéro, la personne qui possède vraiment ce numéro recevrait les codes ; si ce numéro ouvrait le compte, elle verrait les clients du professionnel (pour un thérapeute, des données qui peuvent révéler un état de santé, `CLAUDE.md`). Probabilité faible, conséquence grave.
- La phrase du porteur « une fois ces 2 infos renseignées, […] aucune différence » est donc lue ainsi : **renseignées = prouvées**. Dès que les deux sont prouvées, on entre par l'un ou l'autre, dans le même compte, sans aucune différence.

### 1.2 Professionnel
- **R1 — Deux identifiants obligatoires** : e-mail **et** numéro WhatsApp. Le professionnel n'atteint ni ses créneaux, ni son lien, ni son agenda tant que les deux ne sont pas donnés : s'il quitte l'appli en cours de route, il revient sur l'étape qui manque. [F : décision 34]
- **R2 — Où l'e-mail est demandé** : sur P1, comme aujourd'hui (Google ou code par e-mail : l'adresse est prouvée dès l'entrée). **Le ticket 008 ne change pas.**
- **R3 — Où le numéro est demandé** : sur **P2 « Votre profil »**, troisième champ, sous le nom et le métier. Pas sur P1 (P1 est la même page pour l'inscription et le retour : un professionnel qui revient n'a rien à y retaper) ; pas d'écran à part (il ferait passer la mise en route de 3 à 4 étapes et ajouterait un geste « Continuer »). [P]
- **R4 — Le numéro n'est pas montré aux clients.** Il sert à se connecter, rien d'autre : ni sur la page du professionnel, ni dans l'aperçu de P2, ni dans les rappels (qui partent du numéro du produit). L'écran le dit sous le champ. La phrase d'introduction de P2 est corrigée pour ne plus laisser croire que « ces informations » (donc le numéro) seront vues. [P]
- **R5 — Format** : **mobiles marocains seulement** (décision 25 « d'abord le Maroc » ; un code WhatsApp vers l'étranger coûte environ 3,5 fois plus cher, ADR 004). Saisies acceptées : `06…`, `07…`, `6…`, `7…`, `+212 6…`, `00212 6…`, avec espaces, points ou tirets ; enregistré au format international (`+2126XXXXXXXX`, `+2127XXXXXXXX`). Les fixes (`05…`) et les numéros étrangers sont refusés avec un message clair. La liste des préfixes mobiles n'est pas écrite à la main : on s'appuie sur la classification « mobile » de la bibliothèque de numéros déjà prévue (`libphonenumber-js`), parce que l'ANRT a fait évoluer son plan de numérotation (ouverture du `07` aux mobiles en 2016, mises à jour annoncées en 2024 et 2025). [F pour 06/07 ; P pour le refus des autres] — voir S-027 et S-028. **Question 2.**
- **R6 — Vérification du numéro** (**question 1**, proposition par défaut) :
  - **Étapes 3 à 8** (WhatsApp ne sait pas encore envoyer de code) : le numéro est saisi sur P2, **sans code**. Il est « déclaré », pas « prouvé » : il ne sert pas encore à se connecter (R0). Aucun vrai professionnel n'est concerné : l'ouverture au public (ticket 028) attend le ticket 040.
  - **Étape 9 (ticket 040)**, avant l'ouverture au public : le numéro est **prouvé par un code WhatsApp au moment où il est saisi sur P2** (même écran, deuxième temps, comme le code e-mail de P1). Un compte créé plus tôt avec un numéro seulement déclaré le prouve une fois, à la connexion suivante, avant d'atteindre l'agenda.
  - Par symétrie, un professionnel qui entre par WhatsApp sur P1 (ticket 040) donne son e-mail sur P2 et le prouve par un code e-mail.
- **R7 — « Prêt en deux minutes »** : un champ de plus sur P2 coûte environ 10 à 15 secondes (le téléphone propose souvent le numéro tout seul, `autocomplete="tel"`). Avec Google, P2 n'est plus un simple « Continuer » : il faut taper le numéro ; estimation 45 à 75 secondes au total, objectif tenu. Avec le code e-mail : 80 à 125 secondes, **à la limite** (c'était déjà le chemin fragile, maquette P1, partie 8). À l'étape 9, le code WhatsApp ajoute environ 20 à 30 secondes : le chronométrage du ticket 040 (CA13) doit être refait sur les deux chemins ; s'il dépasse deux minutes, on en reparle avec le porteur plutôt que d'abandonner la preuve. [P, estimations, pas des mesures]

### 1.3 Client
- **R8 — Réserver sans compte ne change pas** (ticket 015) : le client donne son nom et son **numéro WhatsApp** à chaque réservation ; les rappels partent toujours vers **le numéro donné à la réservation**, qu'il ait un compte ou non, quel que soit l'identifiant de son compte. Ce numéro de réservation **n'est pas un identifiant** : la règle d'unicité ne s'y applique pas (un parent peut réserver pour deux enfants avec son numéro, un même numéro peut être client de dix professionnels). Numéros étrangers toujours acceptés pour réserver. [P]
- **R9 — Créer son compte : au choix, numéro WhatsApp ou e-mail**, prouvé par un code. Le numéro est proposé d'abord (sur C3, il est déjà rempli avec celui de la réservation ; sur la page de connexion C6, WhatsApp est le formulaire affiché, l'e-mail par un lien « Recevoir plutôt un code par e-mail », comme ce que prévoit 040 pour P1). Un seul formulaire de code visible à la fois. [F : décision 34 ; P pour l'ordre]
- **R10 — Ajouter l'autre ensuite** : depuis « Mes rendez-vous » (C7), le client ajoute son e-mail ou son numéro, prouvé par un code. Ensuite, il entre par l'un ou l'autre. [F : décision 34]
- **R11 — Ce que voit un client entré par e-mail seulement** (**question 3**, proposition par défaut) : ses rendez-vous sont rattachés à son **numéro prouvé** (règle actuelle de 027-a). Tant qu'il n'a pas ajouté et prouvé son numéro, C7 est vide et lui propose une seule action : « Ajouter mon numéro WhatsApp ». On ne rattache **jamais** de rendez-vous à un compte par un numéro non prouvé (R0 : il verrait les rendez-vous de quelqu'un d'autre). [P]
- **R12 — Numéro du client** : mobiles et fixes ayant WhatsApp, marocains ou étrangers, comme pour la réservation (015, CA1). Le surcoût des codes vers l'étranger reste faible au volume du pilote (un code tous les 60 jours au plus par personne). [P]

### 1.4 Unicité et doublons
- **R13 — Une adresse e-mail, un numéro : un seul compte**, quel que soit le type de compte (le même compte peut servir d'espace professionnel et de compte client, fiche 027, décision du 2026-12-15). Adresse comparée sans tenir compte des majuscules ni des espaces autour ; numéro comparé au format international. [F : décision 34 ; P pour la comparaison]
- **R14 — Un numéro déclaré mais pas encore prouvé** (étapes 3 à 8) compte aussi pour l'unicité **entre professionnels** (il attrape les fautes de frappe tôt). Il ne bloque jamais la personne qui **prouve** ce numéro par un code : la preuve l'emporte, la déclaration non prouvée est retirée de l'autre compte, qui devra redonner son numéro à la connexion suivante. Cas qui ne se présente qu'en essai (pas de compte public avant 028). [P] Le détail technique revient à l'architecte.
- **R15 — Ce que voit l'utilisateur quand un identifiant est déjà pris** (on ne dit jamais à qui il appartient, ni quel type de compte) :
  - Professionnel, P1, e-mail déjà connu : **aucun conflit**, c'est une connexion (le chemin est le même). Rien ne change.
  - Professionnel, P2, numéro déjà pris : « Ce numéro est déjà utilisé par un autre compte. Vérifiez-le, ou indiquez-en un autre. » Le professionnel reste sur P2, sa saisie est gardée.
  - Professionnel entré par WhatsApp (040), P2, e-mail déjà pris : « Cette adresse est déjà utilisée par un autre compte. Connectez-vous avec elle, ou indiquez-en une autre. »
  - Client, C7, ajout d'un numéro ou d'une adresse déjà pris : même phrase que ci-dessus, selon le cas.
  - Pas de fusion de comptes en V1 (déjà écrit au 040) : en cas de doublon réel (rare), l'aide passe par le contact de la page « confidentialité ».
- **R16 — Après suppression d'un compte** (036 pour le professionnel, 027-c pour le client), l'adresse et le numéro sont libérés : une nouvelle inscription avec eux crée un compte neuf, sans donnée ancienne. [P]
- **R17 — Changer d'identifiant** : le professionnel change son numéro depuis les Réglages, avec un code sur le nouveau numéro (040, déjà prévu). Changer d'adresse e-mail reste **hors V1** (034, inchangé). Perdre l'un des deux n'est plus bloquant : on entre par l'autre. [P]

### 1.5 Données personnelles
- Le numéro du professionnel devient une donnée **obligatoire** : la page « confidentialité » (037) le cite (gardé pour la connexion, transmis à Meta quand un code part sur WhatsApp, jamais montré aux clients). L'adresse e-mail d'un client qui choisit l'e-mail est citée aussi (transmise au service d'envoi des e-mails). Loi 09-08, article 3 : données adéquates et non excessives [F, R6, article non relu mot à mot] ; ici, le numéro a une finalité claire (se connecter), c'est la condition pour le demander. Journaux : numéro toujours masqué (`+2126••••12`).

## 2. Tickets touchés

| Ticket | Ce qui change | Mis à jour par le PO le 2026-12-15 |
|---|---|---|
| **008** (P1, code e-mail, fait, en PR) | **Rien.** L'e-mail reste demandé et prouvé sur P1. Le numéro va dans 009. Pas de reprise. | ligne « Décisions » |
| **009** (P2) | Troisième champ obligatoire « Votre numéro WhatsApp », non montré aux clients ; format R5 ; unicité R13-R14 ; un profil sans numéro renvoie sur P2 ; textes exacts ci-dessous. La normalisation du numéro, prévue au 040 (CA2), arrive ici. **Taille probablement S → M** (à confirmer par l'architecte). **Maquette P2 à reprendre par le designer et à revalider par le porteur avant le ticket.** | critères et textes |
| **011** (P4, chronométrage) | Le chronométrage « deux minutes » inclut le numéro sur P2 (R7). | ligne « Décisions » |
| **013** (Google) | Rien sur P1. Sur P2, le nom reste prérempli, mais le numéro est à taper : P2 n'est plus un simple « Continuer ». | ligne « Décisions » |
| **015** (réservation) | Rien à l'écran. Rappel de R8 : le numéro de réservation n'est pas un identifiant, pas d'unicité. | ligne « Décisions » |
| **027** et **027-a** (compte client) | Le client choisit WhatsApp ou e-mail (R9) ; « connexion par e-mail » sortie du hors périmètre de 027-a ; rattachement des rendez-vous seulement par le numéro prouvé (R11). Ajouter l'autre identifiant depuis C7 (R10) : **un sous-ticket de plus** à créer par l'architecte (proposition : 027-d). Maquettes C6 et C7 à compléter par le designer. | « Décisions » |
| **027-b** (C7) | État « compte sans numéro » : C7 vide avec « Ajouter mon numéro WhatsApp » (R11). | via 027 |
| **027-c** (suppression client) | Libère l'adresse et le numéro (R16). | « Décisions » |
| **036** (suppression pro) | CA5 vaut aussi pour le numéro (R16). | « Décisions » |
| **037** (confidentialité) | Numéro du professionnel obligatoire ; e-mail du client facultatif (1.5). | « Décisions » |
| **040** (WhatsApp du pro) | Change le plus : sa question au porteur est tranchée par la décision 34 ; règle 2 (compte neuf sans e-mail) remplacée : l'e-mail est demandé et prouvé sur P2 ; règle 3 (« relier » son numéro dans les Réglages) remplacée par « prouver le numéro déjà donné » à la création, et par « changer de numéro » dans les Réglages ; aide du CA4 inutile ; « numéro facultatif » du CA10 devient « obligatoire » ; « ajouter une adresse e-mail » sort du hors périmètre. **Probablement trop gros pour M** : l'architecte propose le découpage. | « Décisions » |
| **034** (Votre compte) | Rien en V1 (changer d'e-mail reste hors V1). Le numéro pourra être affiché dans « Votre compte » : au designer de voir s'il vaut mieux un renvoi vers « Connexion par WhatsApp » (040). | non modifié |

Le modèle de données (identifiant déclaré ou prouvé, unicité, retrait d'une déclaration non prouvée) et le découpage de 040 et 027 reviennent à l'**architecte**. Le jeu de démonstration (`pnpm db:seed`) doit donner un numéro fictif à chaque professionnel.

## 3. Textes exacts proposés pour P2 (ticket 009)
Vouvoiement, pas de point d'exclamation. **Arabe à faire relire par un locuteur natif.**

| Clé | Français | Arabe |
|---|---|---|
| `proProfile.intro` (remplace la version de la maquette) | Vos clients verront votre nom et votre métier sur votre page et dans leurs rappels. | سيرى زبائنكم اسمكم ومهنتكم في صفحتكم وفي تذكيراتهم. |
| `proProfile.phoneLabel` | Votre numéro WhatsApp | رقمكم على واتساب |
| `proProfile.phoneHint` | Il sert à vous connecter. Vos clients ne le voient pas. | يُستعمل لتسجيل دخولكم. لا يراه زبائنكم. |
| `proProfile.error.phoneRequired` | Indiquez votre numéro WhatsApp. | أدخلوا رقمكم على واتساب. |
| `proProfile.error.invalidPhone` | Ce numéro semble incomplet. Vérifiez-le. | يبدو أن هذا الرقم غير مكتمل. تحققوا منه. |
| `proProfile.error.notMoroccanMobile` | Indiquez un numéro de mobile marocain, qui commence par 06 ou 07. | أدخلوا رقم هاتف محمول مغربي يبدأ بـ 06 أو 07. |
| `proProfile.error.phoneTaken` | Ce numéro est déjà utilisé par un autre compte. Vérifiez-le, ou indiquez-en un autre. | هذا الرقم مستعمل في حساب آخر. تحققوا منه أو أدخلوا رقمًا آخر. |

Textes du 040 et de 027 (code sur P2, e-mail déjà pris, ajout depuis C7) : fixés par le PO avant ces tickets, sur le même modèle.

## 4. Questions pour le porteur (3)

1. **Le numéro du professionnel : quand le vérifie-t-on ?**
   Tant que WhatsApp n'envoie pas de code (jusqu'à l'étape 9), on ne peut pas le vérifier. *Recommandation : le demander dès maintenant sur l'écran « Votre profil », sans code ; puis, à l'étape 9 et avant l'ouverture au public, le vérifier par un code WhatsApp au moment où il est saisi. Tant qu'il n'est pas vérifié, il ne sert pas à se connecter : sinon, un chiffre de travers donnerait à un inconnu l'accès à vos clients.*
   **Par défaut : demandé maintenant, vérifié par code WhatsApp à l'étape 9.**

2. **Professionnel : seulement un mobile marocain ?**
   Le numéro devient obligatoire : un professionnel sans mobile marocain (par exemple un coach français installé à Rabat avec son numéro français) ne pourra pas créer de compte. *Recommandation : oui, mobiles marocains seulement, comme le reste de la première version (« d'abord le Maroc », décision 25) ; à rouvrir si le pilote le demande. Les clients, eux, gardent les numéros étrangers.*
   **Par défaut : mobiles marocains seulement pour le professionnel.**

3. **Client qui crée son compte par e-mail : où sont ses rendez-vous ?**
   Les rendez-vous sont reliés au numéro WhatsApp donné à la réservation. *Recommandation : un client entré par e-mail voit « Mes rendez-vous » vide, avec une seule action : « Ajouter mon numéro WhatsApp » (un code le vérifie, puis tous ses rendez-vous apparaissent). On ne relie jamais un rendez-vous par un numéro non vérifié : il verrait ceux de quelqu'un d'autre.*
   **Par défaut : rendez-vous visibles après l'ajout du numéro vérifié.**

## 5. Points de vigilance (pas des questions)
- **Valeur de l'e-mail pour le client** : ses rappels arrivent sur WhatsApp et ses rendez-vous dépendent de son numéro ; l'e-mail lui sert surtout de second moyen d'entrer. Coût : un chemin de plus à l'étape 9 (écrans C6 et C7). À observer au pilote : combien de clients le choisissent.
- **Entretiens de terrain** (`docs/besoins.md`, partie 9) : ajouter une question « Donner votre numéro WhatsApp à l'inscription vous gêne-t-il ? ».
- **Rien de cette décision ne contredit** « ce que le produit ne fait pas » : pas de SMS, pas de mot de passe, rien de facturé au client.

## Sources
- Décisions 17.7, 25, 33 et 34 du porteur (`docs/decisions.md`).
- ADR 005 (comptes et connexion, complément du 2026-12-15) ; ADR 004 (coût des codes WhatsApp).
- Registre `docs/sources.md` : S-027, S-028 (ajoutées ce jour), S-016 (loi 09-08).
- ANRT, ouverture du préfixe 07 aux mobiles (2016), rapporté par TelQuel : https://telquel.ma/2016/07/11/telecom-bientot-prefixes-07-telephonie-mobile-au-maroc_1505698 ; communications de l'ANRT à l'UIT sur le plan de numérotation +212 (mises à jour 2024-2025) : https://www.itu.int/dms_pub/itu-t/oth/02/02/T02020000900032PDFF.pdf — consultés par recherche le 2026-12-15, détail des mises à jour non lu.
