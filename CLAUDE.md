# Projet : RDV Pro (nom de travail provisoire)

SaaS de gestion des rendez-vous clients avec visio, pour tout professionnel de service au Maroc. Le professionnel s'abonne ; ses clients réservent un créneau, reçoivent un rappel, et la visio a lieu le jour du rendez-vous. Une appli web et une appli mobile.

Langue de travail : **français** (docs, tickets, commits). Code et identifiants en **anglais**.
Langues de l'interface : **français et arabe dès le lancement** ; les clients peuvent écrire en darija ; l'anglais plus tard si besoin (décision du 2026-12-14).

Les règles générales du porteur (rôle de chef de projet, accords, Git, budget, méthode des agents) sont dans sa configuration personnelle (`~/.claude/CLAUDE.md`). Ce fichier ne contient que ce qui est **propre à ce projet**. Toute décision du porteur y est **datée** ; la plus récente l'emporte. Le journal complet des décisions, avec les mots du porteur, est `docs/decisions.md`.

## Promesse
Accroche imaginée par le porteur : « Que tu sois prof, coach ou ..., gère tous tes rendez-vous clients en un seul endroit ! »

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
- [ ] Architecture validée le <!-- date -->
- [ ] Identité visuelle validée le <!-- date -->
- [ ] Maquettes des écrans du MVP validées le <!-- date (ou au fil des tickets) -->
- [ ] Entretiens avec 15 à 20 vrais professionnels faits le <!-- date --> (avant de figer le prix et la liste des fonctionnalités ; ne bloquent pas l'architecture — décision du 2026-12-14)
- [ ] Relecture par un juriste marocain faite le <!-- date --> (avant d'ouvrir le pilote à de vrais clients — décision du 2026-12-14)
- [ ] Première version livrée le <!-- date -->

## Contexte d'usage réel
<!-- À REMPLIR (question 2) : dans quelles conditions l'utilisateur se sert du produit ?
     Où, quand, dans quel état (en mouvement, pressé, fatigué, en plein soleil, avec des gants, d'une main…),
     sur quel appareil, avec ou sans réseau. Le designer et la QA en tirent les conditions de vérification. -->

## Ce que le produit ne fait pas
<!-- À COMPLÉTER (question 3) : les principes qui disent non. Le PO et le chef de projet filtrent les propositions qui les contredisent. -->
- **Pas de paiement dans l'appli pour l'instant.** Au Maroc on paie en espèces ; le sujet sera étudié plus tard. Ne pas le proposer et ne pas en faire un blocage. (décision du 2026-12-13)
- **Pas de fonctions propres à un métier.** Le métier n'est qu'une information du profil. En particulier, pas de fonctions propres aux vétérinaires pour l'instant (carnet de santé de l'animal, rappels de vaccins). (décisions du 2026-12-13 et du 2026-12-14)
- **Rappels et visio jamais facturés au client** : ils sont inclus dans l'abonnement du professionnel, avec un plafond mensuel à fixer après le pilote. (décision du 2026-12-14)
- **Pas de liste de fonctionnalités arrêtée.** Elle sera définie plus tard avec le porteur. Ne pas en inventer. (décision du 2026-12-13)

## Ton
<!-- À REMPLIR (question 4) : tutoiement ou vouvoiement, registre, longueur des textes du produit.
     Détail ensuite dans docs/design/principes.md. -->

Avec le porteur : français simple, sans jargon. Si un terme technique est inévitable, l'expliquer en une phrase.

## Domaine métier et niveau de risque
<!-- À CONFIRMER (question 5) : le domaine dont le product-owner est expert, et ses références. -->
Prise de rendez-vous et visio pour les professionnels de service au Maroc (profs particuliers, coachs, thérapeutes, consultants, etc.), avec les usages locaux : WhatsApp, paiement en espèces, français, arabe et darija. Références : `docs/etude-marche.md` et les notes de `research_notes/`.

Niveau de risque : <!-- À CONFIRMER (question 5) : « courant » ou « sensible » (touche à la santé, à l'argent, au droit ou à la sécurité). -->

Points d'attention déjà connus :
- **Données personnelles** : loi 09-08, sous le contrôle de la CNDP (l'autorité marocaine de protection des données). La visio et WhatsApp passent par des serveurs hors du Maroc : ce transfert doit être déclaré et encadré.
- **Données sensibles** : pour un psychologue, un thérapeute ou un médecin, l'historique des rendez-vous peut révéler un état de santé.
- **Télémédecine** : une consultation médicale en visio est soumise au Maroc à une autorisation du ministère de la Santé (décret 2-18-378 de 2018, modifié en 2021). À faire vérifier par un professionnel avant tout usage médical en visio. Un médecin peut en revanche utiliser l'outil pour ses rendez-vous.

Si le domaine est **sensible** :
- toute valeur ou règle marquée **[P]** (choix du projet) dans `docs/sources.md` est relue par un professionnel avant la **publication publique** ;
- métier du relecteur : **juriste marocain** (CNDP, données à l'étranger, données de santé), avant d'ouvrir le pilote à de vrais clients (décision du 2026-12-14) ; <!-- À CONFIRMER (question 6) -->
- cette relecture **bloque la publication, pas le développement**.

## Inspiration
<!-- À CONFIRMER (question 7). Règle : source d'inspiration fonctionnelle seulement ; ne copier ni leur nom, ni leur design, ni leurs textes. -->
- **Doctolib**, cité par le porteur : on réserve un créneau, et la visio a lieu le jour du rendez-vous. (2026-12-13)

## Accessibilité (choix du porteur)
<!-- À REMPLIR (question 8) : cocher un niveau. On ne monte d'un niveau que par décision datée du porteur. -->
- [ ] **Minimal (conseillé)** : chaque bouton et icône a un nom lisible par la machine (utile aussi aux tests automatiques), les zones à toucher sont assez grandes (48 dp sur mobile), les textes sont assez contrastés pour être lus en plein jour.
- [ ] **Courant** : en plus, le produit reste utilisable avec une police très agrandie et au clavier ou au lecteur d'écran sur les parcours principaux, vérifié à la main de temps en temps.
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
- Fusion d'une PR dans `develop` : les 4 conditions de `docs/git-workflow.md` (revue + QA verte écrite, CI réellement verte, changement visible validé par le porteur, accord du porteur — éventuellement pour un lot ; sans dépôt distant, la 4ᵉ ne s'applique pas).
- **Indispensables dès la première version** : le lien de réservation à partager, et le rappel avec « je confirme / j'annule », par WhatsApp en priorité. (décision du 2026-12-14)
- **Premiers professionnels à démarcher** : profs particuliers et coachs ; l'appli reste ouverte à tous. Psychologues et thérapeutes ensuite, une fois le volet données personnelles réglé. (décision du 2026-12-14)
- **Avant de figer le prix et la liste des fonctionnalités** : entretiens avec 15 à 20 vrais professionnels (questions dans `docs/besoins.md`, partie 9). (décision du 2026-12-14)
- **Avant d'ouvrir à de vrais clients** : relecture par un juriste marocain et démarches CNDP. (décision du 2026-12-14)
- **Projet antérieur du porteur** (`C:\DEV\projects\coach-saas-project`, décembre 2025) : un début de serveur et de modèle de données sur une idée proche. L'architecte dit ce qui est réutilisable ; pas de reprise d'office (décision du 2026-12-14). **Ne jamais ouvrir ses fichiers `notes.txt` et `.env`, qui contiennent des secrets.**

### Points pas encore tranchés
- La liste des fonctionnalités de la première version.
- Le nom du produit (« RDV Pro » est un nom de travail).
- Le prix de l'abonnement (après les entretiens de terrain).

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
