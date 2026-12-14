# Projet : RDV Pro (nom de travail provisoire)

Une appli web et mobile où tout professionnel de service au Maroc gère ses rendez-vous clients : réservation, rappel, et visio le jour du rendez-vous. C'est un SaaS : le professionnel s'abonne. (phrase confirmée par le porteur le 2026-12-14)

Langue de travail : **français** (docs, tickets, commits). Code et identifiants en **anglais**.
Langues de l'interface : **français et arabe dès le lancement** ; les clients peuvent écrire en darija ; l'anglais plus tard si besoin (décision du 2026-12-14).

Les règles générales du porteur (rôle de chef de projet, accords, Git, budget, méthode des agents) sont dans sa configuration personnelle (`~/.claude/CLAUDE.md`). Ce fichier ne contient que ce qui est **propre à ce projet**. Toute décision du porteur y est **datée** ; la plus récente l'emporte. Le journal complet des décisions, avec les mots du porteur, est `docs/decisions.md`.

## Promesse
Accroche imaginée par le porteur (2026-12-13) : « Que tu sois prof, coach ou ..., gère tous tes rendez-vous clients en un seul endroit ! »

Le porteur a choisi ensuite le **vouvoiement partout** (voir « Ton ») : l'accroche est à réécrire au « vous » par le PO et le designer, en gardant l'idée.

## Principes produit (décidés par le porteur le 2026-12-13)
- **Simplicité d'usage avant tout** : une appli si simple et ergonomique qu'elle donne envie de l'utiliser. Ce principe passe avant l'ajout de fonctions.
- **Pas de métier privilégié** : le métier n'est qu'une information du profil du professionnel. Aucun métier n'est exclu, y compris la médecine.
- **Deux types de comptes** : le professionnel et le client ont chacun un compte. Réserver sans compte est une option pour un premier rendez-vous.
- **Statistiques et historique** des rendez-vous par client : gardés.
- **Forme** : un SaaS (le professionnel s'abonne), en appli web et en appli mobile.

### Trois règles de conception (décision du 2026-12-14)
1. Le professionnel est prêt en deux minutes.
2. La visio s'ouvre en un geste depuis le rappel.
3. Un écran, une seule action principale.

## Périmètre de la première version (validé par le porteur le 2026-12-14 : « D'accord pour tout »)
Tiré uniquement de `docs/besoins.md`. Ces sept points, ni plus ni moins ; tout le reste attend.
1. Le professionnel crée son compte et indique ses créneaux en deux minutes.
2. Il reçoit son lien de réservation à partager.
3. Le client réserve par ce lien, sans compte la première fois, et le professionnel le voit aussitôt dans son agenda.
4. Le rappel part tout seul par WhatsApp, avec « je confirme / j'annule ».
5. La visio s'ouvre en un geste depuis le rappel, sans rien installer.
6. Le professionnel retrouve l'historique par client et le nombre de ses rendez-vous.
7. En français et en arabe, sur le web et en appli mobile.

Ce périmètre pourra bouger après les entretiens avec de vrais professionnels.

## L'équipe
Claude (session principale) est le **chef de projet** : il tient le plan, délègue aux agents, relit leur travail et fait valider le porteur du projet aux jalons.

| Agent | Rôle | Écrit dans |
|---|---|---|
| `product-owner` | Expert du domaine (voir « Domaine métier ») : priorités, critères métier, textes exacts, sources, recette (le porteur tranche) | tickets (« Recette PO »), `docs/sources.md`, `docs/revues/`, `docs/besoins.md` |
| `analyste` | Recueil des besoins, principes produit, user stories, critères d'acceptation | `docs/besoins.md` |
| `architecte` | Stack, modules, modèle de données, ADR, découpage en tickets | `docs/architecture.md`, `docs/decisions/`, `docs/tickets/` |
| `designer-ux` | Identité visuelle, parcours, maquettes, design system, ton (validé par le porteur avant code) | `docs/design/` |
| `developpeur` | Implémente un ticket à la fois, avec ses tests | code, `docs/tickets/` |
| `qa` | Passe « revue + QA » d'un ticket, plan de test, bugs | `docs/tests.md`, `docs/tickets/` |
| `relecteur` | Revue de code indépendante et ponctuelle (lecture seule) | avis reporté dans le ticket |
| `tech-lead` | Décision des PR, fusions, release/hotfix, tags (voir `docs/git-workflow.md`) | section « PR » du ticket, `CHANGELOG.md` |
| `devops` | Build, CI GitHub Actions, signature, publication, autorisations des agents | `.github/`, `.claude/settings.json`, `docs/deploiement.md` |

Les agents démarrent sans mémoire : **tout ce qui compte est écrit dans `docs/`**.

## Processus (jalons validés par le porteur)
1. **Besoins** → `docs/besoins.md` validé avant l'architecture.
2. **Architecture** → `docs/architecture.md` validé avant le code.
3. **Découpage** en tickets (`docs/modeles/ticket.md`, `ticket-parent.md`), présenté comme « ce que tu pourras faire après chaque étape ».
3 bis. **Design** → identité visuelle validée **avant le premier écran codé**, puis maquette de chaque écran avant son ticket.
4. **Boucle par ticket** : developpeur → revue + QA (`qa`, une passe) → recette PO si règle métier, valeur ou texte visible → PR → tech-lead → fusion dans `develop` (4 conditions, voir `docs/git-workflow.md`).
5. **Livraison** : version taguée, build signé, publication par le porteur (comptes, clés et mots de passe gérés par lui seul).

### État des jalons
- [x] Étude de marché faite le 2026-12-13 (`docs/etude-marche.md`)
- [x] Besoins validés le 2026-12-14 (« OK pour tout »)
- [x] Fiche du projet remplie avec le porteur le 2026-12-14 (8 questions)
- [x] Périmètre de la première version validé le 2026-12-14
- [ ] Architecture validée le <!-- date -->
- [ ] Identité visuelle validée le <!-- date -->
- [ ] Maquettes des écrans du MVP validées le <!-- date (ou au fil des tickets) -->
- [ ] Entretiens avec 15 à 20 vrais professionnels faits le <!-- date --> (avant de figer le prix et la liste des fonctionnalités ; ne bloquent pas l'architecture — décision du 2026-12-14)
- Relecture professionnelle des valeurs [P] : **sans objet** (domaine classé « courant » par le porteur le 2026-12-14 ; voir « Domaine métier et niveau de risque »)
- [ ] Première version livrée le <!-- date -->

## Contexte d'usage réel (réponse du porteur du 2026-12-14)
« Les clients vont surtout utiliser leur mobile, mais le pro, il sera sûrement sur son ordinateur, mais utilise aussi l'app mobile quand il est en dehors du bureau. Donc tout doit être soigné. »

- **Le client** : surtout sur son téléphone. D'après les besoins validés : il arrive par un lien reçu sur WhatsApp, dans son navigateur, sans rien installer ; certains clients vivent à l'étranger (autre fuseau horaire).
- **Le professionnel** : surtout sur son ordinateur, au bureau ; sur l'appli mobile quand il est en dehors du bureau.
- **Conséquence** : l'écran d'ordinateur et l'écran de téléphone sont aussi importants l'un que l'autre. Chaque écran se vérifie sur petit écran (téléphone) et sur grand écran (ordinateur).
- **Réseau** (d'après l'étude de marché) : correct en ville, plus faible ailleurs ; la visio doit rester utilisable sur un réseau mobile instable.

## Ce que le produit ne fait pas (confirmé par le porteur le 2026-12-14 : « D'accord pour les 4 »)
Le PO et le chef de projet filtrent les propositions qui contredisent ces principes.
1. **Pas de paiement dans l'appli pour l'instant.** Au Maroc on paie en espèces ; le sujet sera étudié plus tard. Ne pas le proposer et ne pas en faire un blocage. (décision du 2026-12-13)
2. **Pas de fonctions propres à un métier.** Le métier n'est qu'une information du profil. En particulier, pas de fonctions propres aux vétérinaires pour l'instant (carnet de santé de l'animal, rappels de vaccins). (décisions du 2026-12-13 et du 2026-12-14)
3. **Pas d'annuaire** où les clients cherchent un professionnel : chaque professionnel amène ses propres clients avec son lien. (décision du 2026-12-14)
4. **Rien n'est facturé au client.** Les rappels et la visio sont inclus dans l'abonnement du professionnel, avec un plafond mensuel à fixer après le pilote. (décision du 2026-12-14)

Et aussi : **rien en dehors du périmètre de la première version** sans décision du porteur. Ne pas inventer de fonctions.

## Ton (décision du porteur du 2026-12-14)
- **Vouvoiement partout** : le produit vouvoie le professionnel comme le client (écrans, rappels, aide, textes du site). En arabe, la formule polie équivalente est fixée par le PO et le designer.
- Phrases courtes, mots simples, pas de jargon.
- Détail ensuite dans `docs/design/principes.md`.

Avec le porteur (et non dans le produit) : français simple, sans jargon, tutoiement. Si un terme technique est inévitable, l'expliquer en une phrase.

## Domaine métier et niveau de risque
Prise de rendez-vous et visio pour les professionnels de service au Maroc (profs particuliers, coachs, thérapeutes, consultants, etc.), avec les usages locaux : WhatsApp, paiement en espèces, français, arabe et darija. Références : `docs/etude-marche.md` et les notes de `research_notes/`.

Niveau de risque : **courant** (choix du porteur du 2026-12-14 ; la proposition de l'équipe était « sensible »).

Relecture professionnelle : **aucune relecture juridique prévue** (choix du porteur du 2026-12-14 : « Non, aucune relecture »). Ce choix remplace la décision prise plus tôt le même jour (point 10 de la partie 8 de `docs/besoins.md` : relecture par un juriste marocain avant d'ouvrir le pilote).

Points d'attention connus (des faits, qui ne dépendent pas du classement du domaine) :
- **Données personnelles** : la loi 09-08 impose une formalité auprès de la CNDP (l'autorité marocaine de protection des données) avant de traiter des données personnelles. La visio et WhatsApp passent par des serveurs hors du Maroc : ce transfert doit être déclaré et encadré.
- **Données sensibles** : pour un psychologue, un thérapeute ou un médecin, l'historique des rendez-vous peut révéler un état de santé.
- **Télémédecine** : une consultation médicale en visio est soumise au Maroc à une autorisation du ministère de la Santé (décret 2-18-378 de 2018, modifié en 2021). Un médecin peut en revanche utiliser l'outil pour ses rendez-vous.

## Inspiration (confirmé par le porteur le 2026-12-14)
Source d'inspiration fonctionnelle seulement : ne copier ni le nom, ni le design, ni les textes.
- **Doctolib**, cité par le porteur : on réserve un créneau, et la visio a lieu le jour du rendez-vous.
- **Calendly** : un lien à partager, par lequel les clients réservent.

## Accessibilité (choix du porteur du 2026-12-14 : « Courant »)
On ne monte d'un niveau que par décision datée du porteur.
- [x] **Minimal** (compris dans le niveau choisi) : chaque bouton et icône a un nom lisible par la machine (utile aussi aux tests automatiques), les zones à toucher sont assez grandes (48 dp sur mobile), les textes sont assez contrastés pour être lus en plein jour.
- [x] **Courant (niveau choisi)** : en plus, le produit reste utilisable avec une police très agrandie et au clavier ou au lecteur d'écran sur les parcours principaux, vérifié à la main de temps en temps.
- [ ] **Complet** : conformité visée à une norme (ex. WCAG niveau AA) sur tout le produit, vérifiée à chaque ticket. Coûte nettement plus cher.

## Stack
<!-- À REMPLIR par l'architecte une fois l'architecture validée (détail dans docs/architecture.md et l'ADR 001) :
     langage, framework, versions, outils de build, bibliothèques principales. -->

## Commandes exactes
<!-- À REMPLIR par l'architecte ou le devops. Les agents copient ces commandes telles quelles. -->

**Prérequis d'environnement (OBLIGATOIRE)** : <!-- version exacte de chaque outil (ex. « JDK 21 », « Node 22.x ») et
variable d'environnement à poser avant toute commande. Sans cela, les agents construisent avec une autre version et échouent. -->

| Besoin | Commande |
|---|---|
| Suite complète (= ce que lance la CI) | <!-- ex. ./outil format-check lint test build --> |
| Corriger la mise en forme | <!-- --> |
| Tests d'un seul module / d'un seul test | <!-- --> |
| Lancer le produit en local | <!-- --> |
| Build de livraison | <!-- --> |

Ces commandes sont aussi autorisées dans `.claude/settings.json` (les agents en arrière-plan ne peuvent pas répondre à une demande d'autorisation).
Ne jamais lancer de « clean » global ni arrêter un démon de build partagé quand plusieurs agents travaillent en parallèle.

## Appareil de test
<!-- À REMPLIR : sur quoi on essaie le produit en vrai, et comment y installer une version.
     Exemple : « Téléphone du porteur, branché en USB : <commande d'installation>. »
     Ne pas écrire de numéro de série ni d'identifiant personnel ici : la commande doit marcher
     avec un seul appareil branché, ou lire l'identifiant dans une variable d'environnement locale.
     Si le projet n'a pas d'appareil (site, outil serveur) : écrire « aucun » et dire comment on essaie à la main. -->

Quand l'essayer : avant la PR pour tout changement visible ; après chaque fusion importante dans `develop`.

## Conventions de nommage
- Tickets : `docs/tickets/NNN-titre-court.md` (numéro sur 3 chiffres) ; sous-tickets `NNN-a-…` ; bugs `BUG-NNN-titre.md`.
- ADR (décisions d'architecture) : `docs/decisions/NNN-titre.md`. **À ne pas confondre** avec `docs/decisions.md`, le journal des décisions du porteur.
- Avis séparés (PO, architecte, designer) : `docs/revues/AAAA-MM-JJ-sujet-auteur.md`.
- Textes visibles : une clé par texte, fixée dans le ticket par le PO.
- Branches et commits : voir `docs/git-workflow.md`.
<!-- À REMPLIR : conventions de code propres à la stack (packages, nommage des fichiers, tests). -->

## Règles propres au projet
- Pas de secret (clé API, clé de signature, mot de passe) dans le dépôt.
- Toute action visible de l'extérieur (push, publication) demande l'accord du porteur.
- Dépôt Git **local** créé le 2026-12-14 avec l'accord du porteur. Aucun dépôt distant : le créer et pousser restent des décisions du porteur.
- Fusion d'une PR dans `develop` : les 4 conditions de `docs/git-workflow.md` (revue + QA verte écrite, CI réellement verte, changement visible validé par le porteur, accord du porteur — éventuellement pour un lot ; sans dépôt distant, la 4ᵉ ne s'applique pas).
- **Premiers professionnels à démarcher** : profs particuliers et coachs ; l'appli reste ouverte à tous. Psychologues et thérapeutes ensuite, une fois le volet données personnelles réglé. (décision du 2026-12-14)
- **Avant de figer le prix et la liste des fonctionnalités** : entretiens avec 15 à 20 vrais professionnels (questions dans `docs/besoins.md`, partie 9). (décision du 2026-12-14)
- **Projet antérieur du porteur** (`C:\DEV\projects\coach-saas-project`, décembre 2025) : un début de serveur et de modèle de données sur une idée proche. L'architecte dit ce qui est réutilisable ; pas de reprise d'office (décision du 2026-12-14). **Ne jamais ouvrir ses fichiers `notes.txt` et `.env`, qui contiennent des secrets.**

### Points pas encore tranchés
- Le nom du produit (« RDV Pro » est un nom de travail).
- Le prix de l'abonnement (après les entretiens de terrain).
- Les fonctionnalités au-delà de la première version.

## Documents
- **Décisions du porteur** (journal daté, avec ses mots) : `docs/decisions.md`
- **Décisions d'architecture** (ADR, écrites par l'architecte) : le dossier `docs/decisions/`
- Besoins : `docs/besoins.md` (validé le 2026-12-14) ; sources métier : `docs/sources.md`
- Étude de marché : `docs/etude-marche.md` ; ses quatre dossiers de recherche : `research_notes/` ; copie du rapport d'origine : `reports/`
- Architecture : `docs/architecture.md`
- Tickets : `docs/tickets/` ; avis : `docs/revues/`
- Tests : `docs/tests.md`
- Design : `docs/design/`
- Build, CI, publication : `docs/deploiement.md` ; versions : `CHANGELOG.md`
- Workflow Git : `docs/git-workflow.md`
- Modèles (ticket, ticket parent, bug, ADR, revue, besoins) : `docs/modeles/`
