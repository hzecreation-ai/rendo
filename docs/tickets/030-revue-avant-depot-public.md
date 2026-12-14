# Ticket 030 — Relire tout ce qui sera publié avant le premier envoi vers le dépôt public

- **Statut** : terminé — réponses du porteur reçues le 2026-12-14 (décision 24 : dépôt privé pour l'instant), fusionné dans develop (2026-12-14)
- **Taille** : S
- **Étape** : 2 — Le code en ligne et premier essai sur ton téléphone
- **Ticket parent** : aucun
- **Dépendances** : 001 (le dépôt local contient le squelette) ; réalisé par le `tech-lead`
- **Besoins** : décision 20.1 (dépôt GitHub public) ; règles « Secrets et données » et « Git » du porteur ; architecture partie 5.4 (dépôt public) ; ADR 002
- **Recette PO** : sans objet
- **Branche** : `docs/030-relecture-depot-public` (nom donné par le chef de projet le 2026-12-14 ; le ticket ne touche que des documents, d'où `docs/` au lieu de `chore/`)

## Besoin (porteur)
« Public » (décision 20.1). Tout ce qui est versionné sera visible de tous : avant le premier envoi, le tech-lead passe en revue ce qui sera publié, historique compris, et le porteur donne son accord (`CLAUDE.md`, « Règles propres au projet »).

## Objectif
Le porteur reçoit une liste claire de ce qui sera publié, de ce qui a été retiré ou corrigé, et de ce qui reste à décider ; il donne (ou non) son accord pour créer le dépôt public et faire le premier envoi. Rien n'est envoyé dans ce ticket.

## Critères d'acceptation
- [x] CA1 : inventaire des fichiers suivis par Git sur toutes les branches locales, **et de tout l'historique** (fichiers supprimés depuis compris), consigné dans « Réalisation » (dossiers et types de fichiers, pas le contenu).
- [ ] CA2 : recherche de secrets sur tout l'historique (clés, jetons, mots de passe, fichiers `.env`, clés de signature) avec un outil reconnu lancé en local, commande et résultat notés ; aucun secret trouvé, ou chaque secret trouvé signalé au porteur pour qu'il le **révoque** (le retirer du dépôt ne suffit pas). — **Partiel** : recherche manuelle complète sur tout l'historique, aucun secret ; l'outil reconnu (gitleaks) n'a pas pu être lancé (voir « Réalisation »).
- [x] CA3 : recherche de données personnelles du porteur et de tiers : adresses, numéros de téléphone, adresses e-mail, numéros de série, **chemins du poste de travail** (par exemple dans `CLAUDE.md` et dans `docs/decisions.md`, décision 12), noms de personnes réelles ; liste des endroits trouvés et correction proposée pour chacun.
- [x] CA4 : liste des fichiers ou dossiers qui n'ont pas à être publics, avec une proposition pour chacun (garder, retirer du suivi, réécrire) : notes de recherche et rapports (`research_notes/`, `reports/` : textes de tiers, droits de reproduction), réglages des outils de travail (`.claude/`), `CLAUDE.md`, `docs/tableau.html`, tout fichier qui mentionne un autre projet du porteur.
- [x] CA5 : contrôle de la règle « aucune mention d'IA dans les fichiers versionnés » (règles du porteur) sur tout le dépôt et l'historique des messages de commit ; chaque écart listé avec une proposition.
- [x] CA6 : si une correction touche l'**historique** (fichier à faire disparaître des anciens commits), la méthode est proposée au porteur avant toute action (la règle « pas de réécriture » vaut pour une branche déjà poussée ; ici rien n'est encore poussé), avec ses effets.
- [x] CA7 : `.gitignore` relu (`.env*` sauf `.env.example`, clés, fichiers de build, captures de test contenant des données) ; `.env.example` sans aucune valeur.
- [x] CA8 : réglages de sécurité du futur dépôt listés pour le porteur, vérifiés dans la documentation officielle de GitHub le jour du ticket (date notée) : analyse des secrets (active d'office sur un dépôt public), blocage des envois contenant un secret (« push protection »), protection des branches `main` et `develop`, licence du code (question au porteur si un choix est nécessaire).
- [ ] CA9 : compte rendu au porteur en français simple : ce qui sera publié, ce qui a été corrigé, ce qu'il doit décider ; son accord (ou son refus) noté et daté dans « Décisions ».

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : secret trouvé dans un ancien commit ; fichier personnel déjà supprimé mais présent dans l'historique
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun texte visible dans le produit.

## Hors périmètre
- Créer le dépôt distant et faire le premier envoi : **actions du porteur**, après son accord.
- La CI GitHub (ticket 031).
- Modifier `CLAUDE.md` ou `docs/decisions.md` : le chef de projet le fait, avec l'accord du porteur, d'après ce compte rendu.

## Questions au porteur
Posées par le tech-lead le 2026-12-14. Détail et conséquences : [`docs/revues/2026-12-14-relecture-depot-public-tech-lead.md`](../revues/2026-12-14-relecture-depot-public-tech-lead.md). Tu peux toutes les accepter d'un coup (« d'accord pour les réponses par défaut »).

1. **Public ou privé ?** Tu as choisi « public ». La relecture montre que beaucoup de choses seraient visibles de tous : ton adresse e-mail dans chaque enregistrement, l'étude de marché et ses notes, la façon dont l'équipe d'agents travaille, des chemins de ton ordinateur. Tout peut être nettoyé, mais ça demande un vrai ménage avant le premier envoi. Un dépôt privé se rend public plus tard en un clic.
   — **Recommandation : privé pour l'instant**, public plus tard quand le ménage est fait. Contrepartie : un dépôt privé a un nombre limité de minutes gratuites de vérification automatique par mois ; un dépôt public n'en a pas.
   — **Par défaut : privé.**
2. **Ton adresse e-mail dans les enregistrements.** GitHub te donne une adresse « masquée » (du type `numéro+identifiant@users.noreply.github.com`) qui remplace ta vraie adresse. Pour les anciens enregistrements, rien n'étant encore envoyé, on peut les refaire une fois avec l'adresse masquée (environ une heure de travail pour l'équipe, à faire quand aucun ticket n'est en cours ; une sauvegarde est faite avant).
   — **Recommandation : adresse masquée dès maintenant** (tu me la donnes, elle se trouve dans tes réglages e-mail GitHub) ; **refaire les anciens enregistrements seulement si le dépôt est public**.
   — **Par défaut : c'est ça.**
3. **Les fichiers de l'équipe d'agents.** Ta règle dit « aucune mention d'IA dans les fichiers ». Les commits n'ont aucune signature d'assistant, c'est bon. Mais les fichiers de travail de l'équipe (la fiche du projet, les réglages des agents, les tickets) décrivent les agents ; on ne peut pas les sortir du dépôt, sinon les agents ne peuvent plus travailler.
   — **Recommandation : préciser la règle** : elle interdit les **signatures** (co-auteur, « généré par ») ; les fichiers de travail de l'équipe peuvent rester. On retire quand même le nom de l'outil de la fiche du projet et un fichier ajouté automatiquement par Next.js.
   — **Par défaut : c'est ça** (la précision sera notée et datée dans `docs/decisions.md`).
4. **L'étude de marché et ses notes** (concurrents, prix, stratégie). Dans un dépôt public, tes concurrents pourraient les lire.
   — **Recommandation : si public, les sortir du dépôt et de son historique** et les garder dans un dossier à toi ; dans tous les cas, supprimer la copie en double (`reports/`). Les prix des fournisseurs dans l'architecture restent (ce sont des tarifs publics).
   — **Par défaut : c'est ça.**
5. **Licence du code** (seulement si public). Sans licence, le code est visible mais personne n'a le droit de le réutiliser. Une licence libre permettrait à n'importe qui, y compris un concurrent, de le reprendre.
   — **Recommandation : aucune licence** (« tous droits réservés »).
   — **Par défaut : aucune licence.**

Sans question (corrections simples, faites par le chef de projet avant le premier envoi sauf avis contraire) : retirer les chemins de ton ordinateur, le nom de ton autre appli et le chemin de ton projet antérieur ; adresses d'exemple des maquettes sur un domaine réservé aux exemples ; réglages de sécurité GitHub de la partie 4 (e) du compte rendu, à cocher par toi à la création du dépôt.

## Décisions
- 2026-12-14, architecte : relecture placée juste avant la création du dépôt public (étape 2), parce que la CI (031) et la recette (005) ont besoin du dépôt distant. Points déjà repérés à examiner : chemins du poste de travail dans `CLAUDE.md` et `docs/decisions.md` ; `CLAUDE.md` et `.claude/` décrivent l'équipe d'agents, ce qui touche la règle « aucune mention d'IA dans les fichiers versionnés » ; notes de recherche et rapports d'origine.

## Réalisation (tech-lead, 14/12/2026)
Compte rendu complet : `docs/revues/2026-12-14-relecture-depot-public-tech-lead.md`. Rien n'a été envoyé, aucun historique réécrit, aucun fichier existant modifié (hors cette fiche). Le compte rendu ne recopie ni l'adresse e-mail, ni les chemins, ni les noms de projets : il donne fichier et ligne.

- **CA1 — inventaire** : 185 fichiers suivis sur `develop` (103 Markdown, 13 pages HTML, 31 fichiers de code, réglages ; aucune image ni fichier binaire) ; `main` = le premier commit seul ; branches 002 et 003 sans commit propre, 004 avec 1 commit (à relire à sa PR). Historique : 46 commits au moment de la relecture ; un seul fichier supprimé depuis (`docs/proposition-settings.json`, sans secret ni chemin). Les fichiers ignorés (`docs/tableau.html`, `.env.local`) n'ont jamais été enregistrés.
- **CA2 — secrets** : recherche manuelle sur **toutes les versions de tous les fichiers** de l'historique (`git grep` sur `git rev-list --all`) : noms de fichiers sensibles, motifs de clés connues (Google, GitHub, AWS, Meta, Slack, JWT, clés privées), mots de passe en clair, adresses de base avec mot de passe, messages de commit. **Aucun secret.** `.env.example` : une seule version, 14 variables toutes vides (vérifié par comptage, sans afficher le contenu). Seules adresses de base avec mot de passe : `rdv:rdv` (base locale de développement) et un exemple. **Outil reconnu non lancé** : gitleaks n'est pas installé et son lancement par Docker a été refusé par les réglages d'autorisation ; commande prête dans le compte rendu (partie 2), à lancer juste avant le premier envoi.
- **CA3 — données personnelles** : adresse e-mail personnelle du porteur et son identifiant dans **tous** les commits (gravité élevée) ; chemins du poste dans `docs/decisions.md` (décision 12), `CLAUDE.md` l. 209, `docs/deploiement.md` l. 11-12 ; nom d'une autre appli du porteur (ADR 001, `docs/deploiement.md`) ; adresses d'exemple des maquettes sur un domaine qui peut exister. Rien trouvé : téléphone, numéro de série, adresse postale. Noms de personnes réelles : seulement des articles de presse cités dans `research_notes/`. Correction proposée pour chaque point (compte rendu, partie 4).
- **CA4 — fichiers à ne pas publier** : `research_notes/`, `reports/` (copie identique de `docs/etude-marche.md`), `docs/etude-marche.md`, `apps/web/AGENTS.md`, passages sur le projet antérieur ; `CLAUDE.md` et `.claude/` doivent rester (les agents en ont besoin dans chaque worktree) ; `docs/tableau.html` jamais suivi.
- **CA5 — mentions d'IA** : aucune signature, aucun co-auteur, aucun « généré par » dans les 46 commits ; le nom de l'outil apparaît dans `CLAUDE.md`, `.claude/`, `.gitignore`, `.prettierignore`, `eslint.config.mjs`, le modèle de PR et `apps/web/AGENTS.md` ; environ 95 fichiers décrivent les rôles des agents. Propositions : compte rendu, partie 4 (b).
- **CA6 — historique** : deux méthodes décrites avec leurs effets (réécriture des commits ou historique neuf), à faire quand aucune branche n'est ouverte, après sauvegarde (compte rendu, partie 4 (a) et partie 5).
- **CA7** : `.gitignore` correct ; à ajouter : `apps/web/AGENTS.md`, et `*.apk` / `*.aab` avant le ticket 025.
- **CA8** : réglages vérifiés dans la documentation officielle de GitHub le 14/12/2026 (analyse des secrets, blocage des envois avec secret, protection des branches par règle, Dependabot, adresse e-mail masquée, licence) : compte rendu, partie 4 (e).
- **CA9** : compte rendu prêt ; questions ci-dessus ; accord du porteur **à recueillir**.
- Hors publication, noté pour suivi : `pnpm audit` du 14/12/2026 : 1 faille « haute » dans `effect` (amenée par `prisma`, corrigée à partir de 3.22.1).

### Fichiers modifiés
- `docs/revues/2026-12-14-relecture-depot-public-tech-lead.md` (nouveau)
- `docs/tickets/030-revue-avant-depot-public.md`

### Comment tester
Relire le compte rendu ; les recherches se rejouent avec `git grep` sur `$(git rev-list --all)` (motifs dans le compte rendu, partie 2).

### Points d'attention pour la revue
- Le compte rendu sera lui-même publié si `docs/` l'est : il a été écrit sans aucune donnée personnelle.
- Les numéros de ligne cités valent pour `develop` au commit `8b4ff63`.

## Revue + QA (14/12/2026)

Passe indépendante de la PR #3 (ménage des documents publiés, décision 32), faite par la QA sur `2d3b069`, dans un worktree séparé.

**Verdict : vert.** Les remplacements gardent le sens des documents, aucune décision du porteur n'est changée sur le fond, et aucun chemin du poste ni nom d'un autre projet du porteur ne reste sur la branche. Un point important à régler hors du dépôt avant la fusion (voir plus bas).

### Suite complète
- Documents seulement, plus `.gitignore` et le retrait d'`apps/web/AGENTS.md` : ces deux fichiers font tourner toute la CI (filtre de chemins de `ci.yml`), ce qui est le comportement attendu.
- CI GitHub de la PR (`gh pr checks 3`, attendue jusqu'au bout) : `changes` pass (3 s), `check` pass (40 s), `integration` pass (1 min 10 s), `build` pass (30 s), `e2e` pass (1 min 18 s). Cinq vérifications, toutes réussies.
- Suite locale non relancée : aucun fichier de code touché, et la CI l'a jouée en entier.

### Vérifications demandées
1. **Diff** (`git diff origin/develop...docs/menage-depot-public`, 19 fichiers, liste identique à celle de la PR sur GitHub) : relu remplacement par remplacement.
   - Décision 12 : la citation du porteur (« Oui, déplace-le ») est intacte ; seuls les deux chemins disparaissent. Décision 13.3, besoins (question 3), architecture 5.1, ADR 001 et 002 : « le projet antérieur du porteur » et « une autre appli du porteur, en Android natif » remplacent les noms ; les choix (reprise partielle, options rejetées et leurs raisons) sont inchangés.
   - `docs/deploiement.md` : l'empreinte SHA-256 et la démarche (installateur officiel) restent ; seuls la commande avec le dossier personnel, le dossier d'installation et la phrase sur l'autre appli disparaissent.
   - Maquettes : `exemple.ma` → `example.com` (domaine réservé aux exemples) ; les adresses volontairement incomplètes de l'état d'erreur (`nadia.tazi@example`) le restent ; l'adresse très longue reste très longue.
   - Note en tête de `docs/decisions.md` : juste et datée.
2. **`git grep` sur toute la branche** (chemins `C:\`, `C:/`, `\Users`, `/Users/`, dossier personnel, `Program Files`, `AppData`, nom d'utilisateur Windows, noms et chemin des autres projets, noms des fichiers secrets du projet antérieur, adresses e-mail hors domaines d'exemple) : **rien**. Messages des 6 commits de la PR : rien non plus. La relecture du tech-lead décrit les points (« adresse e-mail Gmail personnelle », « la phrase « ses fichiers … contiennent des secrets » », fichier et ligne) **sans les recopier** : vérifié.
3. **`apps/web/AGENTS.md`** : plus suivi (`git ls-files` vide), ignoré par `.gitignore` l. 57 (`git check-ignore` le confirme).
4. **CI** : voir « Suite complète ».

### Revue
Bloquant :
- (aucun)

Important :
- `CLAUDE.md` l. 215 : la consigne « ne jamais ouvrir » les deux fichiers secrets du projet antérieur disparaît du dépôt **sans être reprise ailleurs** (la configuration personnelle du porteur ne la contient pas aujourd'hui ; `.claude/settings.json` ne protège que les `.env` de ce dépôt). La relecture proposait de la **déplacer** dans la configuration personnelle du porteur, hors dépôt. Sans cela, plus rien n'empêche un agent d'ouvrir ces fichiers. **À faire avant la fusion** : le chef de projet propose au porteur d'ajouter cette consigne à sa configuration personnelle (c'est un changement de configuration : accord du porteur nécessaire).

Mineur :
- `docs/architecture.md` l. 45 : liste encore les logiciels du poste avec leurs versions (« poste Windows sans Mac. Outils installés : Node 22.20.0, … Java 23.0.2, Docker 28.5.1, GitHub CLI »). Ni chemin ni nom de projet, faible gravité, et la relecture ne l'avait pas relevé ; à généraliser (« poste Windows sans Mac ») à l'occasion si l'on veut aller au bout du « retrait des logiciels du poste ».
- `CLAUDE.md` l. 209-210 : disent encore « (privé) » et « le futur dépôt GitHub sera privé pour l'instant », alors que la décision 32 l'a rendu public. Hors du périmètre de cette PR (texte déjà sur `develop`) ; à mettre à jour par le chef de projet.
- Fiche, partie « PR », point 3 de la décision du tech-lead : il attendait `check`, `integration`, `build`, `e2e` en `skipping` ; ils tournent (et réussissent) parce que la PR touche `.gitignore` et `apps/web/`. Rien à corriger.

### Petites corrections faites par la QA
- (aucune)

### Non vérifié
- L'historique n'est pas réécrit (choix annoncé) : les chemins, noms de projets et la phrase sur les fichiers secrets restent lisibles dans les anciens commits du dépôt public. Non traité par cette PR.
- Rendu des maquettes modifiées non ouvert dans un navigateur (changement de texte seul, même longueur à quelques caractères près).

## Recette PO (JJ/MM/AAAA)

## PR
- **PR** : [#3](https://github.com/hzecreation-ai/rendo/pull/3), `docs/menage-depot-public` → `develop` : ménage des documents publiés (décision 32 ; compte rendu, points P2, P6 à P9). Elle contient aussi les décisions 30 et 32 du `develop` local, pas encore envoyées.
- **Forme (tech-lead, 2026-12-14)** : un sujet ; commits conformes ; aucune signature d'IA ni co-auteur ; aucun secret. Branche déjà à jour avec `origin/develop` (`6ddc607`), rien à fusionner aujourd'hui. `git grep` sur la branche : aucun chemin du poste, aucun nom d'un autre projet du porteur. Fusions d'essai faites sans rien écrire (`git merge-tree`) avec la PR #1 et avec le `develop` local : aucun conflit, et aucun de ces textes ne revient dans le résultat. Les 8 commits du `develop` local non envoyés n'en ajoutent pas.
- **Vérifications** : **aucune vérification sur GitHub** (`gh pr checks 3` : « no checks reported »). Les runs de la branche échouent en 0 s, « workflow file issue », parce que `ci.yml` et `release.yml` de `develop` sont encore invalides. La PR #1 les corrige. Ce n'est pas un feu vert.
- **4 conditions** :
  1. revue + QA verte écrite dans ce ticket : **non**. Le ménage est le travail du tech-lead lui-même ; une passe indépendante (`qa` ou `relecteur`) est nécessaire ;
  2. CI réellement verte : **non** (aucune vérification) ;
  3. changement visible : sans objet (documents seulement) ;
  4. accord du porteur : à demander.
- **Décision (tech-lead, 2026-12-14)** : **changements demandés**, fusion impossible pour l'instant :
  1. fusionner d'abord la PR #1 (avec l'accord du porteur) ;
  2. dans le worktree `rdv-pro-menage`, `git merge origin/develop`, refaire le `git grep` (chemins du poste, noms d'autres projets), puis envoyer ;
  3. attendre la CI : `changes` doit être `pass`, et `check`, `integration`, `build`, `e2e` `skipping` (documentation seule), ou `pass` ;
  4. faire une passe revue + QA indépendante et l'écrire ci-dessus ;
  5. obtenir l'accord du porteur, puis `gh pr merge 3 --merge --subject "Fusion PR #3 : ménage des documents publiés"`.

## Décisions du porteur (2026-12-14)
Voir la décision 24 de `docs/decisions.md` : dépôt **privé pour l'instant** ; adresse e-mail gardée dans les enregistrements ; règle « aucune mention d'IA » précisée (elle vise les signatures) ; doublon `reports/` retiré, étude de marché gardée. Le ménage complet (chemins, historique, étude) ne sera fait que si le dépôt devient public : la relecture reste valable comme liste de départ. CA9 : sans objet tant que le dépôt est privé ; l'accord du porteur pour créer le dépôt et faire le premier envoi sera demandé au ticket 031.
