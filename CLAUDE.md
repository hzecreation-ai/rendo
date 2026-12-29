# Projet : Rendo

Nom du produit : **Rendo**, choisi par le porteur le 2026-12-14 (décision 28 ; « RDV Pro » était le nom de travail, encore présent dans les documents anciens). Domaine visé : `rendo.ma`.

Une appli web et mobile où tout professionnel de service au Maroc gère ses rendez-vous clients : réservation, rappel, et visio le jour du rendez-vous. C'est un SaaS : le professionnel s'abonne. (phrase confirmée par le porteur le 2026-12-14)

Langue de travail : **français** (docs, tickets, commits). Code et identifiants en **anglais**.
Langues de l'interface : **français et arabe dès le lancement** ; les clients peuvent écrire en darija ; l'anglais plus tard si besoin (décision du 2026-12-14).

Les règles générales du porteur (rôle de chef de projet, accords, Git, budget, méthode des agents) sont dans sa configuration personnelle, hors du dépôt. Ce fichier ne contient que ce qui est **propre à ce projet**. Toute décision du porteur y est **datée** ; la plus récente l'emporte. Le journal complet des décisions, avec les mots du porteur, est `docs/decisions.md`.

## Promesse
Accroche imaginée par le porteur (2026-12-13) : « Que tu sois prof, coach ou ..., gère tous tes rendez-vous clients en un seul endroit ! »

Le porteur a choisi ensuite le **vouvoiement partout** (voir « Ton »). Accroche au « vous », validée le 2026-12-14 : « Que vous soyez prof, coach ou autre, gérez tous vos rendez-vous clients en un seul endroit. »

## Principes produit (décidés par le porteur le 2026-12-13)
- **Simplicité d'usage avant tout** : une appli si simple et ergonomique qu'elle donne envie de l'utiliser. Ce principe passe avant l'ajout de fonctions.
- **Pas de métier privilégié** : le métier n'est qu'une information du profil du professionnel. Aucun métier n'est exclu, y compris la médecine.
- **Deux types de comptes** : le professionnel et le client ont chacun un compte. Réserver sans compte est une option pour un premier rendez-vous.
- **Statistiques et historique** des rendez-vous par client : gardés.
- **Forme** : un SaaS (le professionnel s'abonne), en appli web et en appli mobile.
- **Multi site** (précisé par le porteur le 2026-12-14 ; c'est le sens de son « multi domaine ») : chaque professionnel a sa page à son image. Il choisit un **thème** dans un menu ; ce thème habille tout son espace (tous ses menus) et les pages vues par ses clients. Pas de choix libre des couleurs ni des polices pour l'instant. Le produit lui-même a sa propre identité, sur une page de présentation très soignée.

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

Précisions validées avec l'architecture le 2026-12-14 (elles complètent les sept points) :
- **Deux rappels** par rendez-vous : la veille et une heure avant.
- **Notification** sur le téléphone du professionnel quand un client réserve, confirme ou annule.
- **Quand le professionnel annule**, le client reçoit automatiquement un message WhatsApp.
- **Compte client** : facultatif, par un code reçu sur WhatsApp ; il regroupe ses rendez-vous chez tous les professionnels.

Précisions du porteur du 2026-12-14 sur l'identité (décision 19 de `docs/decisions.md`) :
- **Thèmes** : trois thèmes au choix du professionnel, par un menu « thème » : A « Argile » (**thème par défaut** d'un nouveau compte), B « Nuit et safran », C « Encre ». Le professionnel peut en changer quand il veut.
- **Page de présentation du produit** : une page « très bien designée » qui représente l'outil, avec sa propre identité (aucun des trois thèmes). C'est de là qu'un professionnel crée son compte, avant de basculer dans l'appli avec le thème A. **Cette page ne parle pas des thèmes**, pas plus que la page de connexion et d'inscription : elles présentent l'outil lui-même (décision 21). Les thèmes n'apparaissent que dans l'espace du professionnel, au menu « Thème ».
- **Adresse de la page du professionnel** : sous l'adresse du produit (`notre-site/nom-du-professionnel`).

**D'abord le Maroc seulement** (décision 25 du 2026-12-14) : toutes les heures s'affichent à l'heure du Maroc ; les écrans du client et les rappels précisent « heure du Maroc, GMT », les écrans du professionnel ne portent aucune mention (décision 26) ; pas de conversion vers l'heure d'un client à l'étranger, qui s'adapte pour l'instant.

Précisions du porteur du 2026-12-14 sur le découpage (décision 20) :
- **Page « confidentialité »** : une page simple qui dit quelles données l'appli garde et où elles vont.
- **Corriger et supprimer** : le professionnel corrige son nom et son métier, supprime un client, supprime son compte ; le client supprime le sien.
- **Visio et sur place par plage horaire** : un professionnel peut recevoir en visio sur certaines plages et sur place sur d'autres ; le client voit le mode à côté de chaque heure.

**Administration et abonnement** (décisions 57 à 59 du 2026-12-28, ajoutés au périmètre) : deux formules, sans visio et avec visio ; le porteur suit les professionnels abonnés et note leurs paiements dans une administration réservée à lui ; essai de 30 jours, 7 jours de grâce, puis arrêt des nouvelles réservations ; prix et consignes par e-mail seulement. Détail : `docs/besoins.md`, partie 10 ; ADR 010 ; tickets 059.

Ce périmètre pourra bouger après les entretiens avec de vrais professionnels. Les idées écartées pour l'instant sont listées dans `docs/architecture.md`, partie 13.4.

## Décisions d'architecture (validées par le porteur le 2026-12-14 : « Je valide tout »)
Détail et raisons dans `docs/architecture.md` et les ADR 001 à 006 de `docs/decisions/`.
- **Un seul site web**, aussi soigné sur téléphone que sur ordinateur, qui sert aussi d'**appli Android** sur le Play Store. Une seule base de code.
- **iPhone** : pas d'App Store dans la première version. Le client sur iPhone est servi dans son navigateur ; le professionnel sur iPhone ajoute le site à son écran d'accueil. À rouvrir si le pilote montre beaucoup de professionnels sur iPhone.
- **Données hébergées en Europe** (Francfort).
- **Rappels** : WhatsApp en direct avec Meta, depuis un seul numéro au nom du produit. Le porteur ouvre lui-même les comptes, au nom de sa structure légale si elle existe, sinon à son nom.
- **Visio** : intégrée, dans le navigateur, à deux, **jamais enregistrée**.
- **Connexion** sans mot de passe ni SMS (décisions 33 à 35 du 2026-12-15, qui complètent la validation du 2026-12-14) : le professionnel a obligatoirement une adresse e-mail et un mobile marocain (saisi sur P2 sans code, prouvé par un code WhatsApp à l'étape 9), le client crée son compte par son numéro WhatsApp ou son e-mail et peut ajouter l'autre ; chacun entre par un code e-mail ou un code WhatsApp (ou Google) sur tout identifiant **prouvé** de son compte ; une adresse et un numéro n'appartiennent qu'à un seul compte, et rien ne se rattache par un numéro non prouvé. **Google aussi pour le client** (décision 56 du 2026-12-23), en plus du code e-mail et du code WhatsApp.
- **Heures** : calculées sur le serveur. Le Maroc est revenu définitivement à l'heure GMT le 2026-09-20 : plus de changement d'heure pendant le ramadan.
- **Budget du pilote** accepté : environ 400 à 1 100 DH par mois, payés en dollars par carte.
- **Essais sur iPhone** : un iPhone emprunté au besoin (visio côté client).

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
- [x] Architecture validée le 2026-12-14 (« Je valide tout » ; `docs/architecture.md`, ADR 001 à 006)
- [x] Découpage en étapes validé le 2026-12-14 (« Je valide tout » ; 10 étapes, 53 tickets, `docs/tickets/LISEZMOI.md`)
- [x] Identité visuelle validée le 2026-12-14 : trois thèmes (`docs/design/themes.md`, « Argile » par défaut) et identité du produit, piste « Carnet » (`docs/design/identite-du-produit.md`)
- [x] Maquettes des écrans validées au fil des étapes : étape 3 validée le 2026-12-14, étape 4 le 2026-12-15, étape 5 le 2026-12-16, étape 6 le 2026-12-17, étape 7 le 2026-12-18, étapes 8 et 9 le 2026-12-19, étape 11 (administration et abonnement) le 2026-12-28 (`docs/design/maquettes/`) ; depuis cette date, contrôlées par l'équipe (décision 62)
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
4. **Rien n'est facturé au client.** Les rappels sont inclus dans l'abonnement du professionnel ; la visio l'est dans la formule « Avec visio » seulement. Plafond mensuel à fixer après le pilote. (décisions du 2026-12-14 et du 2026-12-28, n° 59 et 60)

Et aussi : **rien en dehors du périmètre de la première version** sans décision du porteur. Ne pas inventer de fonctions.

## Ton (décision du porteur du 2026-12-14)
- **Vouvoiement partout** : le produit vouvoie le professionnel comme le client (écrans, rappels, aide, textes du site). En arabe, la formule polie équivalente est fixée par le PO et le designer.
- Phrases courtes, mots simples, pas de jargon.
- Détail ensuite dans `docs/design/principes.md`.

Avec le porteur (et non dans le produit) : en français, tutoiement, vocabulaire technique direct sans vulgariser : il est développeur fullstack (précisé par lui le 2026-12-19).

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

## Stack (architecture validée le 2026-12-14 ; détail et versions exactes : `docs/architecture.md`, partie 3, et ADR 001 et 002)
TypeScript partout. Application web **Next.js 16** (App Router, rendu côté serveur) avec **React 19**, **Tailwind CSS 4** et **next-intl** (français, arabe de droite à gauche). Serveur dans la même application (gestionnaires de routes et actions serveur) ; tâche planifiée séparée pour les rappels. **PostgreSQL 18** avec **Prisma 7**. Connexion **Better Auth**. Visio **LiveKit Cloud**. Rappels **WhatsApp Cloud API** (Meta). Appli Android = **Trusted Web Activity** générée par Bubblewrap (le site publié comme appli sur le Play Store). Hébergement **Render** (Francfort). Tests : Vitest, Playwright, axe. Dépôt pnpm à espaces de travail (`apps/`, `packages/`).

Les versions sont figées au ticket 001 (fichier de verrouillage) ; toute montée de version passe par un ticket.

## Commandes exactes
Confirmées par le ticket 001 le 2026-12-14. Les agents les copient telles quelles.

**Prérequis d'environnement (OBLIGATOIRE)** : Node **24.24.0** (LTS) ; pnpm **10.22.0** ; **Docker Desktop démarré** (base PostgreSQL 18.7 locale sur le port **5433**, partagée par tous les worktrees ; sans elle, les tests d'intégration `*.int.test.ts` échouent, ils ne sont pas sautés) ; fichier `.env.local` à la racine, copié de `.env.example`, avec `DATABASE_URL=postgresql://…@localhost:5433/rdv` (les clés réelles sont saisies par le porteur ; les tests n'en ont pas besoin). Une fois par poste : `pnpm exec playwright install chromium webkit`, depuis `e2e/`. Pour l'appli Android seulement (vérifié au ticket 025 le 2026-12-19, Bubblewrap 1.28.1) : **JDK 17 exactement** (Bubblewrap refuse le Java 23 du poste), **build-tools 36.1.0**, **plateforme Android 36** ; rien à installer sur le poste : tout est dans l'atelier Docker `apps/android/Dockerfile` (JDK Temurin 17.0.21.1), utilisé aussi par `release.yml` (`apps/android/LISEZMOI.md`).

Versions figées au ticket 001 (détail dans le ticket) : Next 16.5.1, React 19.3.1, Tailwind 4.3.5, Prisma 7.10.1 (jamais la 8.0 rc, même si Prisma la suggère), **TypeScript 6.0.3** et **ESLint 9.39.5** (les outils de lint n'acceptent pas encore TypeScript 7 ni ESLint 10 ; à rouvrir quand ce sera le cas).

| Besoin | Commande |
|---|---|
| Installer | `pnpm install --frozen-lockfile` |
| Suite complète (= ce que lance la CI) | `pnpm check` (format, lint, types, tests unitaires et d'intégration, build) puis `pnpm test:e2e` (reconstruit le site, Playwright sur le port 3100, modifiable par `E2E_PORT`) |
| Corriger la mise en forme | `pnpm format` |
| Tests d'un seul module / d'un seul test | `pnpm --filter @rdv/domain test` ; `pnpm --filter @rdv/domain test slots.test.ts` (**sans `--`** : avec `--`, le filtre est ignoré) |
| Lancer le produit en local | `docker compose up -d db` puis `pnpm db:migrate` puis `pnpm dev` |
| Build de livraison | web : `pnpm build` ; Android : workflow `release.yml` lancé à la main (essai sur le poste : `apps/android/LISEZMOI.md`) |
| Autres | `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check`, `pnpm db:generate`, `pnpm db:deploy` |
| Jeu de démonstration | `pnpm db:seed` (trois professionnels fictifs, un par thème ; refusé en production) |

Ces commandes sont autorisées dans `.claude/settings.json` (mis en place par le porteur le 2026-12-14 ; les agents en arrière-plan ne peuvent pas répondre à une demande d'autorisation).
Ne jamais lancer de « clean » global ni arrêter un démon de build partagé quand plusieurs agents travaillent en parallèle. Pas de `docker compose down -v` ni de suppression de volume : la base locale est partagée entre agents.

## Appareil de test
- **Ordinateur du porteur** (navigateur) pour le côté professionnel ; **téléphone Android du porteur** (Chrome, WhatsApp) pour le côté client et l'appli du professionnel.
- Tant que l'environnement de recette n'existe pas : essai en local (`pnpm dev`). Ensuite : adresse de recette ouverte sur le téléphone, puis appli installée depuis la piste de test fermé du Play Store. Le pas-à-pas est écrit par le devops dans `docs/deploiement.md`.
- **Un iPhone** est nécessaire pour vérifier la visio côté client dans Safari : emprunté au besoin (décision du 2026-12-14).
- Aucun numéro de série ni identifiant personnel dans les fichiers.

Quand l'essayer : avant la PR pour tout changement visible ; après chaque fusion importante dans `develop`.

## Conventions de nommage
- Tickets : `docs/tickets/NNN-titre-court.md` (numéro sur 3 chiffres) ; sous-tickets `NNN-a-…` ; bugs `BUG-NNN-titre.md`.
- ADR (décisions d'architecture) : `docs/decisions/NNN-titre.md`. **À ne pas confondre** avec `docs/decisions.md`, le journal des décisions du porteur.
- Avis séparés (PO, architecte, designer) : `docs/revues/AAAA-MM-JJ-sujet-auteur.md`.
- Textes visibles : une clé par texte, fixée dans le ticket par le PO.
- Branches et commits : voir `docs/git-workflow.md`.
- Code : modules et dépendances autorisées entre eux dans `docs/architecture.md`, partie 4 (`apps/web`, `apps/jobs`, `apps/android`, `packages/domain`, `packages/db`, `packages/integrations`, `packages/i18n`). La logique métier vit dans `packages/domain`, sans base ni réseau (aucun module Node ni import d'un autre paquet ; une règle de lint l'impose).
- Conventions du code (ticket 001, 2026-12-14) :
  - **Paquets** `@rdv/<module>` ; chaque paquet n'expose que `src/index.ts` (pas d'import d'un fichier interne d'un autre paquet).
  - **Fichiers** en `kebab-case.ts` / `.tsx` ; fichiers spéciaux de Next.js tels que Next les nomme (`page.tsx`, `route.ts`).
  - **Tests** à côté du fichier testé : `*.test.ts` (sans base ni réseau), `*.int.test.ts` (avec PostgreSQL, base `rdv_test`), `e2e/tests/*.spec.ts` (Playwright) ; intitulés en français.
  - **Identifiants** en anglais : `camelCase` (variables, fonctions, verbe d'abord), `PascalCase` (types, composants), `SCREAMING_SNAKE_CASE` (constantes de module, valeurs d'énumération) ; booléens en `is…`/`has…`/`can…` ; instants suffixés `At` ; durées avec leur unité (`…Min`, `…Ms`) ; fuseaux IANA en `timeZone`.
  - **Commentaires** en français ; textes visibles uniquement par clés de traduction.
  - **Mise en forme** imposée par Prettier (2 espaces, guillemets doubles, point-virgule, 110 colonnes).

## Règles propres au projet
- Pas de secret (clé API, clé de signature, mot de passe) dans le dépôt.
- Toute action visible de l'extérieur (push, publication) demande l'accord du porteur.
- Dépôt Git local créé le 2026-12-14 avec l'accord du porteur. **Dépôt distant** : `https://github.com/hzecreation-ai/rendo`, créé par le porteur le 2026-12-14 ; premier envoi de `main` et `develop` fait le même jour avec son accord.
- Le dépôt est **public** depuis le 2026-12-14 (décision 32, qui remplace le « privé » de la décision 24). Tout ce qui est versionné est visible de tous : jamais de secret, de chemin du poste ni de donnée personnelle dans les fichiers (ménage fait le 2026-12-14, PR #3 ; l'historique n'est pas réécrit). Le porteur garde son adresse e-mail dans les enregistrements.
- Envois et fusions (précisé par le porteur le 2026-12-14, modifié le 2026-12-17, décision 48) : les branches de travail s'envoient librement ; **les fusions de PR dans `develop` se font sans redemander quand tout est en ordre** (revue + QA verte, recette PO si requise, CI réellement verte, branche à jour, captures contrôlées par l'équipe pour un changement visible, sans validation du porteur depuis le 2026-12-28, décision 62), sauf point important à lui faire valider ; **tout envoi sur `main`, les tags et les publications se font après son accord dans la conversation**.
- **Règle « aucune mention d'IA »** (précisée par le porteur le 2026-12-14, décision 24) : elle vise les **signatures** dans les commits, les PR et le code (« co-auteur », « généré par », signature d'assistant). Les fichiers de travail de l'équipe d'agents (`CLAUDE.md`, `.claude/`, documents de `docs/`) restent versionnés : sans eux, les agents ne peuvent pas travailler dans leurs worktrees.
- Fusion d'une PR dans `develop` : les 4 conditions de `docs/git-workflow.md` (revue + QA verte écrite, CI réellement verte, changement visible contrôlé par l'équipe (décision 62), accord du porteur, donné d'avance depuis le 2026-12-17 sauf point important : décision 48).
- **Premiers professionnels à démarcher** : profs particuliers et coachs ; l'appli reste ouverte à tous. Psychologues et thérapeutes ensuite, une fois le volet données personnelles réglé. (décision du 2026-12-14)
- **Avant de figer le prix et la liste des fonctionnalités** : entretiens avec 15 à 20 vrais professionnels (questions dans `docs/besoins.md`, partie 9). (décision du 2026-12-14)
- **Projet antérieur du porteur** (décembre 2025) : un début de serveur et de modèle de données sur une idée proche, examiné par l'architecte (`docs/architecture.md`, partie 5.1). Pas de reprise d'office (décision du 2026-12-14).

### Points pas encore tranchés
- La structure légale au nom de laquelle ouvrir les comptes (Meta, Google Play) : celle du porteur si elle existe, sinon son nom. (décision du 2026-12-14)
- Le prix de l'abonnement et le plafond mensuel de visio et de rappels (après les entretiens de terrain et le pilote).
- Les fonctionnalités au-delà de la première version.

## Documents
- Entrée pour tout agent, quel que soit l'outil : `AGENTS.md` (renvoie ici) ; présentation du dépôt : `README.md`
- **Reprendre le projet** (état daté, ce qui reste, pièges, façon de travailler) : `docs/reprise.md`
- **Décisions du porteur** (journal daté, avec ses mots) : `docs/decisions.md`
- **Décisions d'architecture** (ADR, écrites par l'architecte) : le dossier `docs/decisions/`
- Besoins : `docs/besoins.md` (validé le 2026-12-14) ; sources métier : `docs/sources.md`
- Étude de marché : `docs/etude-marche.md` ; ses quatre dossiers de recherche : `research_notes/` (la copie en double `reports/` a été retirée le 2026-12-14)
- Architecture : `docs/architecture.md`
- Tickets : `docs/tickets/` ; avis : `docs/revues/`
- Tests : `docs/tests.md`
- Design : `docs/design/`
- Build, CI, publication : `docs/deploiement.md` ; versions : `CHANGELOG.md`
- Tableau des tickets : skill `/tableau` (`.claude/skills/tableau/`), qui lit `docs/tickets/` et écrit `docs/tableau.html` (ignoré par Git). À refaire à chaque point d'étape et après un changement de statut.
- Workflow Git : `docs/git-workflow.md`
- Modèles (ticket, ticket parent, bug, ADR, revue, besoins) : `docs/modeles/`
