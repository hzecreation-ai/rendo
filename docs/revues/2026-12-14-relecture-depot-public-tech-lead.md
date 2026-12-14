# Avis tech-lead — ticket 030, relecture avant le dépôt public

> tech-lead, 14/12/2026. Objet : relire tout ce qui serait publié dans le futur dépôt GitHub **public** (décision 20.1), historique compris, et préparer la décision du porteur ([ticket 030](../tickets/030-revue-avant-depot-public.md)).
> **Rien n'a été envoyé, rien n'a été réécrit, aucun fichier existant n'a été modifié.** Le porteur tranche.
>
> Ce compte rendu sera lui-même publié si `docs/` l'est : il ne recopie donc **volontairement** ni l'adresse e-mail, ni les chemins du poste, ni les noms de projets du porteur. Il dit seulement **où** ils se trouvent (fichier et ligne, au 14/12/2026, commit `8b4ff63` de `develop`).

## En bref
- **Aucun secret** trouvé, ni aujourd'hui ni dans l'historique (recherche manuelle complète ; l'outil spécialisé reste à lancer, voir partie 2).
- **Un problème sérieux** : l'adresse e-mail personnelle du porteur est inscrite dans **tous les enregistrements** (commits) du dépôt (46 au moment de la relecture, et chaque nouveau commit en ajoute un). Sur GitHub, n'importe qui pourrait la lire.
- **Un conflit de règles** : le dossier de travail décrit ouvertement l'équipe d'agents et l'outil utilisé (`CLAUDE.md`, `.claude/`, environ 95 fichiers de `docs/` qui parlent des agents), alors que la règle du porteur dit « aucune mention d'IA dans les fichiers versionnés ». On ne peut pas simplement retirer `CLAUDE.md` et `.claude/` : les agents en ont besoin dans chaque copie de travail.
- **Des documents commerciaux** : l'étude de marché (deux fois : `docs/etude-marche.md` et sa copie identique dans `reports/`), les quatre dossiers de `research_notes/`, des prix et coûts.
- **Des détails du poste** : chemins de dossiers, nom d'une autre appli du porteur, nom et chemin de son projet antérieur.
- **Notre recommandation** : vu l'ampleur, garder le dépôt **privé** pour l'instant (on peut le rendre public plus tard en un clic, une fois le ménage fait). Si le porteur maintient « public », appliquer le plan de la partie 5 **avant** le premier envoi.

## 1. Ce qui serait publié (CA1)
Tout ce qui est suivi par Git, sur toutes les branches envoyées, **et tout l'historique** : chaque ancienne version de chaque fichier reste lisible sur GitHub, même si le fichier a été supprimé depuis.

**Branches locales** : `main` (1 commit, le tout premier), `develop` (42 commits), et trois branches de tickets en cours (`feature/002…`, `feature/003…` sans commit propre ; `feature/004…` avec 1 commit, 16 fichiers de code et de fiche, à relire à sa propre PR). Aucune étiquette de version.

**Fichiers de `develop`** (185) :

| Dossier | Fichiers | Nature |
|---|---|---|
| `docs/tickets/` | 59 | fiches de tickets (Markdown) |
| `docs/design/` | 26 | identité, thèmes, maquettes (Markdown et pages HTML) |
| `docs/decisions/` | 9 | fiches de décision d'architecture |
| `docs/` (racine) et `docs/modeles/`, `docs/revues/` | 16 | besoins, architecture, journal des décisions, étude de marché, déploiement, tests, sources, modèles, avis |
| `research_notes/` | 4 | notes de recherche de l'étude de marché |
| `reports/` | 1 | copie identique de `docs/etude-marche.md` |
| `apps/`, `packages/`, `e2e/`, `tests/` | 45 | code et tests (TypeScript) |
| `.github/` | 3 | CI, livraison, modèle de PR |
| `.claude/` | 3 | réglages des agents et outil « tableau » |
| racine | 19 | `CLAUDE.md`, `CHANGELOG.md`, réglages des outils, `.env.example`, fichier de verrouillage des bibliothèques |

Par type : 103 Markdown, 13 pages HTML, 31 fichiers de code, 19 JSON, quelques réglages. **Aucune image, aucun fichier binaire.**

**Historique** : 46 commits sur toutes les branches au moment de la relecture (les développeurs de 002 à 004 en ajoutent). Un seul fichier a existé puis disparu : `docs/proposition-settings.json` (brouillon des autorisations des agents, supprimé au commit `45f3a44`) ; il ne contient ni secret ni chemin. Les fichiers ignorés (`docs/tableau.html`, `.env.local`, réglages personnels de l'outil) n'ont **jamais** été enregistrés.

## 2. Secrets (CA2)
| Recherche | Résultat |
|---|---|
| Fichiers sensibles dans tout l'historique (`.env*`, clés, keystores, `secrets/`, réglages locaux) | seul `.env.example` |
| `.env.example`, dans **tous les commits** où il existe | une seule version depuis sa création : 14 variables, **toutes vides** (vérifié par comptage, sans afficher le contenu) |
| Motifs de clés connues dans tout l'historique (Google, GitHub, AWS, Meta, Slack, jetons JWT, clés privées, longues suites hexadécimales) | rien |
| Mots de passe et clés écrits en clair (`password=`, `token:`, `api_key`…) | rien |
| Adresses de base avec mot de passe | seulement `rdv:rdv` (base **locale** de développement, liée à l'ordinateur seul, commentée comme telle) et un exemple `UTILISATEUR:MOT_DE_PASSE` : sans risque |
| Messages de commit | rien |

**Outil reconnu (gitleaks) : pas lancé.** Il n'est pas installé sur le poste, et son lancement par Docker a été refusé par les réglages d'autorisation pendant ce ticket. Commande prête, à lancer par le porteur (ou à autoriser) **juste avant le premier envoi**, sur le dossier principal du dépôt :

```
docker run --rm -v "<dossier du dépôt>:/repo:ro" ghcr.io/gitleaks/gitleaks:latest git /repo --log-opts="--all" --redact
```

Résultat attendu : « no leaks found ». GitHub refait de toute façon cette vérification sur un dépôt public (partie 6).

## 3. Points à traiter, par gravité

| # | Où | Quoi | Gravité |
|---|---|---|---|
| P1 | **tous les commits** (auteur et « committer ») | adresse e-mail Gmail personnelle du porteur, plus son identifiant | **élevée** (publique, récupérable par des robots, et impossible à retirer après l'envoi sans tout réécrire) |
| P2 | `CLAUDE.md` (l. 8, 69, 175, 227 ; et le nom même du fichier), `.github/pull_request_template.md` l. 8, `.claude/` (3 fichiers), `.gitignore` l. 13, `.prettierignore` l. 17, `eslint.config.mjs` l. 51, `apps/web/AGENTS.md` | nom de l'outil, « session principale », fichier d'instructions pour « assistants de code » | **élevée** face à la règle du porteur |
| P3 | environ 95 fichiers (`docs/`, modèles de fiches, `docker-compose.yml`, `.github/`) ; messages de commit (« autorisations des agents », « skill ») | rôles de l'équipe d'agents (`qa`, `tech-lead`, `product-owner`…), « chef de projet », « worktrees partagés entre agents » | moyenne (ce ne sont pas des signatures, mais un lecteur comprend comment le projet est fait) |
| P4 | `research_notes/` (4 fichiers, depuis le 1er commit), `reports/` (1 fichier), `docs/etude-marche.md` | étude de marché complète : concurrents, prix, volonté de payer, stratégie, liens vers des articles de presse | moyenne (intérêt pour un concurrent ; textes de tiers résumés, avec quelques citations courtes) |
| P5 | `docs/architecture.md` (34 montants), ADR 002 à 005, `CLAUDE.md` l. 65, `docs/decisions.md` décision 17.10 | coûts des services et budget du pilote | faible (ce sont des tarifs publics des fournisseurs) |
| P6 | `docs/decisions.md` l. 31 (décision 12), `CLAUDE.md` l. 209, `docs/deploiement.md` l. 11-12 | chemins de dossiers du poste du porteur ; dossier de téléchargement ; dossier d'installation de Node | moyenne (règle « pas de chemins personnels ») |
| P7 | `CLAUDE.md` l. 209, `docs/architecture.md` partie 5.1, `docs/besoins.md` l. 82, `docs/decisions.md` l. 38, ADR 002 l. 4, 10, 43 | nom, contenu et chemin du projet antérieur du porteur ; la phrase « ses fichiers … contiennent des secrets » | moyenne (dit publiquement qu'un dossier du poste contient des secrets) |
| P8 | ADR 001 l. 8, 26, 27 ; `docs/deploiement.md` l. 12 | nom d'une autre appli du porteur et de sa technologie ; « le poste est sous Windows, sans Mac » | faible |
| P9 | `docs/design/maquettes/elements-de-base.html`, `p1-connexion.html` | adresses e-mail d'exemple sur un domaine `exemple.ma`, qui peut appartenir à quelqu'un | faible |
| P10 | `pnpm audit` (14/12/2026) | 1 faille « haute » dans `effect` (déni de service par expression régulière), amenée par `prisma` ; corrigée à partir de `effect` 3.22.1 | faible (outil de base de données, pas exposé aux visiteurs) ; sans lien avec la publication |

Rien trouvé : numéros de téléphone, numéros de série, adresse postale, nom complet du porteur dans les fichiers (son identifiant n'apparaît que dans les commits). Les seuls noms de personnes réelles sont ceux d'articles de presse cités en source dans `research_notes/`.

## 4. Propositions, point par point

### (a) Adresse e-mail des commits (P1)
- **Pour la suite** : utiliser l'adresse « noreply » que GitHub fournit à chaque compte (forme `ID+identifiant@users.noreply.github.com`, visible dans les réglages e-mail du compte GitHub ; doc officielle consultée le 14/12/2026). Le porteur la donne au chef de projet, qui la règle **dans ce dépôt seulement** (`git config user.email …`, sans `--global`). Coût : nul. Effet : seuls les nouveaux commits l'utilisent ; les anciens gardent l'adresse Gmail.
- Cocher aussi sur GitHub « Keep my email addresses private » (réglages e-mail du compte).
- **Pour l'existant** : comme **rien n'est encore envoyé**, on peut réécrire l'historique local une seule fois, avant le premier envoi (la règle « pas de réécriture » vise les branches déjà envoyées). Deux façons :
  1. **Réécrire** tous les commits (commande `git filter-branch`, déjà présente avec Git ; `git filter-repo`, plus sûre, demande d'installer Python) : on garde tout l'historique, avec la nouvelle adresse. On peut en profiter pour retirer des anciens commits les fichiers écartés en (c).
  2. **Repartir d'un historique neuf** : un seul commit de départ contenant l'état propre ; l'ancien historique reste dans une copie locale, jamais envoyée. Plus simple et plus sûr, mais l'historique public commence ce jour-là.
- **Ce que ça coûte (les deux façons)** :
  - tous les identifiants de commits changent : les fiches qui en citent (ticket 001, `f39fd90`) pointent vers des commits qui n'existent plus dans le dépôt public (sans gravité) ;
  - les branches en cours (002, 003, 004 aujourd'hui) partent de l'ancien historique : il faut les reprendre sur le nouveau. **Le bon moment est donc quand aucune branche n'est ouverte** (après les fusions de 002 à 004, avant toute nouvelle branche) ;
  - avant : une sauvegarde complète (`git bundle` de toutes les branches, gardée hors du dépôt) ; après : vérification que l'ancienne adresse n'apparaît plus nulle part (`git log --all`), et relance de la suite complète ;
  - environ une heure de travail du tech-lead, sans action technique du porteur.
- Un fichier `.mailmap` ne suffit **pas** : il change l'affichage, pas l'adresse enregistrée dans les commits.
- **Proposition** : adresse « noreply » dès maintenant ; si le dépôt est public, **réécriture** (façon 1) au premier moment sans branche ouverte, juste avant le premier envoi. Si le dépôt est privé : pas de réécriture (l'adresse n'est vue que par le porteur).

### (b) L'équipe d'agents face à la règle « aucune mention d'IA » (P2, P3)
La règle telle qu'elle est précisée dans `docs/git-workflow.md` vise les **signatures** : co-auteur, « généré par », signature d'assistant. Ce contrôle est **bon** : aucun commit n'a de co-auteur ni de signature, aucun message de commit ne nomme l'outil. Mais le texte de la règle va plus loin (« aucune mention … dans les fichiers versionnés »), et plusieurs fichiers nomment l'outil ou le décrivent.

Contrainte technique : `CLAUDE.md` et `.claude/settings.json` **doivent rester dans le dépôt**. Chaque agent travaille dans sa propre copie du dépôt (« worktree ») ; une copie ne contient que les fichiers suivis par Git. Sans eux, les agents n'auraient plus les règles du projet ni les autorisations, et les agents en arrière-plan seraient bloqués (commit et build refusés).

Trois choix :
1. **Assumer et préciser la règle** (proposé si public) : le porteur précise par écrit que la règle interdit les **signatures** (co-auteur, « généré par ») dans les commits, PR et fichiers, et que les fichiers de travail de l'équipe peuvent rester visibles. On fait quand même un petit ménage : retirer de `CLAUDE.md` le nom de l'outil (l. 69 : écrire seulement « le chef de projet ») et le chemin de la configuration personnelle du porteur (l. 8) ; retirer `apps/web/AGENTS.md` du suivi et l'ajouter au `.gitignore` (Next.js le réécrit à chaque lancement, il n'est utile à personne d'autre). Coût : faible. Conséquence : un lecteur du dépôt verra que le projet est mené avec une équipe d'agents et un outil d'assistance.
2. **Tout effacer** : renommer les rôles, réécrire environ 95 fichiers et les modèles de fiches, et réécrire l'historique. Coût : élevé, et à refaire à chaque nouveau ticket (les modèles et les rapports en recréent). Le fichier `CLAUDE.md` garde de toute façon son nom. **Déconseillé.**
3. **Dépôt privé** : le problème disparaît (seul le porteur voit le dépôt). Coût : quota mensuel limité de minutes de CI sur un dépôt privé (voir `docs/deploiement.md`, « Quotas GitHub ») ; un dépôt public, lui, a des minutes gratuites (doc GitHub consultée le 14/12/2026).

### (c) Documents commerciaux (P4, P5)
- `research_notes/` et `reports/` : notes de travail de l'étude, et une **copie identique** de `docs/etude-marche.md`. Elles n'ont rien à faire dans un dépôt public. **Proposition si public** : les sortir du dépôt et de tout l'historique (pendant la réécriture de (a)), et les garder dans un dossier du porteur hors du dépôt ; supprimer `reports/` dans tous les cas (doublon).
- `docs/etude-marche.md` : la synthèse donne aux concurrents les prix observés, la stratégie (premiers métiers démarchés) et le doute principal (« volonté de payer »). **Proposition si public** : la sortir aussi, comme les notes, et garder dans `docs/besoins.md` ce dont les agents ont besoin (c'est déjà le cas). Il faudra corriger les liens qui pointent vers ces fichiers (`CLAUDE.md` l. 94, 112, 131, 221 ; `docs/besoins.md` l. 4 ; `.prettierignore` l. 14-15).
- Coûts et budget dans l'architecture et les ADR : ce sont des **tarifs publics** des fournisseurs ; **proposition** : les garder (les retirer rendrait les choix d'architecture incompréhensibles). Seul le budget du pilote (`CLAUDE.md` l. 65, décision 17.10, `docs/architecture.md` l. 454) dit quelque chose du porteur : sans gravité, à garder sauf avis contraire.

### (d) Chemins du poste et autres projets (P6, P7, P8, P9)
Corrections simples, à faire par le chef de projet (avec l'accord du porteur, puisqu'elles touchent `CLAUDE.md` et `docs/decisions.md`) **avant le premier envoi**, et à faire disparaître de l'historique pendant la réécriture de (a) :
- `docs/decisions.md`, décision 12 : remplacer les deux chemins par « le dossier a été déplacé à côté des autres projets de l'équipe » (les mots du porteur restent).
- `CLAUDE.md` l. 209 : retirer le chemin du projet antérieur et la phrase sur ses fichiers secrets, ou déplacer cette consigne dans la configuration personnelle du porteur (hors dépôt), où elle protège tout aussi bien. Le projet antérieur a déjà été examiné (architecture 5.1) : son nom peut rester, ou devenir « le projet antérieur du porteur ».
- `docs/deploiement.md` l. 11-12 : écrire « le dossier Téléchargements » et « le dossier d'installation de Node » ; retirer la phrase sur l'autre appli du porteur.
- ADR 001 : remplacer le nom de l'autre appli par « une autre appli du porteur, en Android natif ».
- Maquettes : adresses d'exemple sur `example.com`, domaine réservé aux exemples (`nadia@example.com`).
- À ajouter aux consignes de revue : « aucun chemin du poste » est déjà vérifié par le tech-lead à chaque PR (ticket 001) ; on y ajoute « aucun nom d'un autre projet du porteur ».

### (e) Réglages de sécurité à la création du dépôt (CA8)
Vérifiés dans la documentation officielle de GitHub le **14/12/2026** :
- **Analyse des secrets** : automatique et gratuite sur un dépôt public. Rien à faire, sauf vérifier qu'elle est active (réglages de sécurité du dépôt).
- **Blocage des envois contenant un secret** (« push protection ») : actif d'office pour le compte du porteur vers les dépôts publics ; l'activer **aussi au niveau du dépôt** (réglages de sécurité du dépôt), pour que chaque tentative de contournement laisse une alerte.
- **Protection des branches `main` et `develop`** (gratuite sur un dépôt public) : par une règle de branche (« ruleset ») : fusion seulement par pull request ; vérifications de la CI obligatoires (`Filtrer les chemins`, `build`, une fois le ticket 031 fait) ; **push forcé interdit** et **suppression interdite** (bloqués d'office sur une branche protégée).
- **Alertes Dependabot** (bibliothèques avec faille) : à activer ; elles ne sont visibles que par le porteur. Elles signaleront `effect` (P10).
- **Adresse e-mail privée** du compte : voir (a).
- **Licence** : sans fichier de licence, le code est visible mais **tous droits réservés** (personne n'a le droit de le réutiliser). Pour un produit commercial, c'est le choix conseillé. Une licence libre (MIT, par exemple) permettrait à n'importe qui de reprendre le code, y compris un concurrent.

## 5. Plan si le porteur maintient « public »
Dans cet ordre, rien n'étant envoyé avant la dernière étape :
1. Le porteur répond aux questions du ticket 030.
2. Le chef de projet fait les corrections de (b) choix 1, (c) et (d) sur une branche, PR locale, décision du tech-lead.
3. Quand aucune branche n'est ouverte : sauvegarde, puis réécriture de l'historique (adresse « noreply », fichiers retirés), puis vérifications : plus aucune trace de l'adresse, des chemins, des fichiers retirés (`git log --all`, recherche dans toutes les versions), suite complète verte.
4. Analyse gitleaks sur l'historique réécrit : « no leaks found ».
5. Le porteur crée le dépôt (public, sans licence, sans fichier ajouté par GitHub), règle (e), puis autorise le premier envoi de `main` et `develop`.

Si le porteur choisit « privé » : étapes 1 et 5 seulement, plus l'adresse « noreply » pour la suite et la suppression de `reports/` (doublon) et d'`apps/web/AGENTS.md`. Le passage en public plus tard demandera alors les étapes 2 à 4.

## 6. `.gitignore` et `.env.example` (CA7)
- `.gitignore` : bon. Il ignore `.env*` sauf `.env.example`, les clés (`*.keystore`, `*.jks`, `*.p12`, `*.pem`, `*.key`, `secrets/`), les réglages personnels de l'outil, les builds et caches, les rapports de test et `docs/captures/`. À ajouter : `apps/web/AGENTS.md` (voir (b)) et, avant le ticket 025, les fichiers d'appli Android produits (`*.apk`, `*.aab`).
- `.env.example` : 14 variables, aucune valeur ; une seule version dans tout l'historique.
