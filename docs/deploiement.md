# Build, CI et déploiement

> Tenu par l'agent `devops`. Comptes, clés et mots de passe restent gérés par le porteur uniquement.

## Builder et tester en local
**Prérequis d'environnement (OBLIGATOIRE)** : Node **24.24.0** (LTS), pnpm **10.22.0**, Docker 28 (Docker Desktop démarré pour les tests d'intégration et `pnpm dev`). Identique à `CLAUDE.md` ; confirmé au ticket 001 (2026-12-14). `package.json` impose ces deux versions (`engines`, `packageManager`) et `.npmrc` (`engine-strict=true`) refuse l'installation avec une autre version de Node ; `.nvmrc` donne la version de Node aux outils qui la lisent.

**Pour l'appli Android seulement** (relevé au ticket 006 le 2026-12-14 dans le code de Bubblewrap 1.28.1, publié sur npm le 2026-12-01) : Bubblewrap exige un **JDK 17 exactement** (il refuse le Java 23 installé et le JDK 21 d'Android Studio), les **build-tools 36.1.0** et la plateforme **Android 36** (son modèle de projet : Android Gradle Plugin 8.9.1, Gradle 8.11.1, `targetSdkVersion` 36, `minSdkVersion` 24). Rien de cela n'est à installer sur le poste : la fabrication se fait dans un conteneur Docker (`essais/006-android/Dockerfile` : JDK Eclipse Temurin 17.0.21.1, Node 24.24.0, outils Android 17093898), réutilisable au ticket 025 et en CI.

### Installer Node 24.24.0 (action du porteur, avant le ticket 001)
Le gestionnaire de paquets du système ne proposait pas encore cette version (vérifié le 2026-12-14) : on prend l'installateur officiel.
1. Télécharger `https://nodejs.org/dist/v24.24.0/node-v24.24.0-x64.msi` (site officiel de Node).
2. Facultatif, pour vérifier que le fichier est intact : l'empreinte SHA-256 du fichier téléchargé (dans le dossier Téléchargements) doit être `50F26AD6F4EDF20C2E85800D344ADDC9C8173B174C2920CB926D4514282622C6` (empreinte publiée par nodejs.org, relevée le 2026-12-14).
3. Double-cliquer le fichier et accepter les choix proposés. Il remplace l'ancienne version de Node dans son dossier d'installation.
4. Fermer et rouvrir le terminal, puis vérifier : `node --version` doit afficher `v24.24.0`, et `pnpm --version` `10.22.0` (pnpm est déjà installé et reste en place).

Commandes (vérifiées au ticket 001, 2026-12-14 ; identiques à `CLAUDE.md`), à lancer à la racine du dépôt :

```bash
# installer (fichier de verrouillage respecté à la lettre ; génère aussi le client Prisma)
pnpm install --frozen-lockfile
# navigateurs des tests de bout en bout (une fois par poste)
pnpm exec playwright install chromium webkit      # depuis le dossier e2e/
# base PostgreSQL 18 locale (port 5433 du poste ; crée aussi la base rdv_test des tests)
docker compose up -d db
# suite complète (= ce que lancera la CI) : mise en forme, lint, types, tests unitaires et d'intégration, build
pnpm check
pnpm test:e2e                                     # reconstruit le site puis lance Playwright (port 3100)
E2E_SKIP_BUILD=1 pnpm test:e2e                    # relance Playwright sur le dernier build:e2e, sans reconstruire
# corriger la mise en forme
pnpm format
# tests d'un seul module / d'un seul fichier
pnpm --filter @rdv/domain test
pnpm --filter @rdv/domain test time-zone.test.ts   # sans « -- » : pnpm le transmettrait tel quel et Vitest ignorerait le filtre
# lancer le produit en local (DATABASE_URL lue dans .env.local à la racine)
pnpm db:migrate
pnpm dev                                          # http://localhost:3000
# mesure de performance (locale, jamais en CI ; port 3190, base jetable ; docs/tests.md, 7.66)
pnpm perf
# build de livraison (web)
pnpm build
```

Détail des scripts :
- `pnpm check` = `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build`.
- `pnpm test` lance les tests du dépôt (règles d'architecture, `tests/`) puis ceux de chaque paquet. Les tests `*.int.test.ts` ont besoin de la base locale (`docker compose up -d db`) : sans elle, ils échouent (ils ne sont jamais sautés en silence). Adresse de la base de test : variable `TEST_DATABASE_URL`, par défaut la base `rdv_test` du conteneur.
- `pnpm --filter @rdv/domain test` mesure aussi la couverture (seuil : 90 % des lignes).
- `pnpm test:e2e` : Chromium et WebKit, formats téléphone (Pixel 7, iPhone 15) et ordinateur. Port changeable par la variable `E2E_PORT` si deux worktrees lancent leurs tests en même temps.
  - **Sans reconstruire** (ticket 057) : `pnpm test:e2e` lance d'abord `e2e/scripts/build-unless-skipped.mjs`, qui fait `pnpm --filter @rdv/web build:e2e` ; avec `E2E_SKIP_BUILD=1`, le build est sauté et le dernier site construit (`apps/web/.next`) est servi tel quel (refus clair s'il n'y en a pas). À n'utiliser qu'après un `build:e2e` (ou un `pnpm test:e2e`) : après un `pnpm build` ordinaire, les tests de la visio échouent (CSP, point suivant). C'est ce que fait la CI, où le site est construit une seule fois.
- `pnpm db:migrate` = `prisma migrate dev` ; `pnpm db:deploy` = `prisma migrate deploy` (mise en ligne) ; `pnpm db:generate` regénère le client Prisma.
- Le service `db` a un nom de projet fixe (`rdv-pro`) : tous les worktrees partagent le même conteneur et le même volume. Jamais de `docker compose down -v`.
- Serveur LiveKit local (visio, ticket 022-a) : service `livekit` de `docker-compose.yml`, lancé seulement à la demande par `docker compose --profile livekit up -d livekit` (image `livekit/livekit-server` figée, ports 7880 et 7881 du poste, en TCP). Clés publiques du mode développement : `devkey` / `secret`. Pour s'en servir : `LIVEKIT_MODE=real`, `LIVEKIT_URL=ws://localhost:7880`, `LIVEKIT_API_KEY=devkey`, `LIVEKIT_API_SECRET=secret`. Sans ces variables, le site utilise le faux service de visio. Les tests unitaires n'en ont pas besoin ; les tests de bout en bout de la visio (tickets 022-c et 022-e) le lanceront, en local comme dans la CI.
  - **Visio en local (constaté au ticket 022-c, le 2026-12-17, poste Windows avec Docker Desktop)** : la page joint bien LiveKit, mais la salle ne s'ouvre pas (constat d'avant le retrait du port 7882, voir le point suivant). Deux causes. 1) LiveKit annonce l'adresse 127.0.0.1 (`--node-ip`) ; Chromium sous Windows n'envoie jamais le son et l'image par cette adresse (il n'annonce que l'adresse du réseau local). 2) Plus gênant : à travers la redirection de ports de Docker Desktop, les messages du serveur vers le navigateur cessent d'arriver juste après l'offre WebRTC (le navigateur reçoit les cinq premiers, puis plus rien ; le serveur, lui, continue d'envoyer), même avec un serveur qui annonce l'adresse du poste. La redirection de ports de Docker Desktop se fige aussi par moments sous la charge (base et LiveKit muets 20 à 40 s : erreur Prisma `P1001` au lancement des tests). Pistes, à trancher par le devops : un projet LiveKit Cloud de test pour le poste, ou le serveur LiveKit lancé sans Docker. **En CI (Linux), LiveKit est lancé sur le réseau de la machine, sans redirection de ports, et annonce l'adresse de la machine** (`ci.yml`, étape « Démarrer le serveur de visio LiveKit local ») : ni l'un ni l'autre problème ne s'y pose a priori.
  - **Port 7882/udp retiré de `docker-compose.yml` (24/12/2026)** : quand il était publié, Docker Desktop a cessé plusieurs fois de répondre sur tous ses ports, base partagée comprise ; aucun blocage sans lui (ticket 029-a). **Lien probable, pas prouvé.** Essai sans ce port, sous Windows, avec le Chromium des tests : visio à deux verte, en UDP comme en TCP seul (7881). Un conteneur créé avant ce changement garde l'ancien port : le recréer par la même commande `up -d livekit`, quand personne ne s'en sert. La CI n'est pas concernée (réseau de la machine).
  - **CSP de la visio (ticket 022-c)** : `connect-src` n'autorise que l'hôte de `LIVEKIT_URL` **lue au build** (sinon tout `*.livekit.cloud`, à resserrer au ticket 022-z en posant `LIVEKIT_URL` sur Render avant le build). Les adresses du serveur LiveKit local ne sont autorisées qu'en développement (`pnpm dev`) et dans le **build des tests** `pnpm --filter @rdv/web build:e2e` (lancé par `pnpm test:e2e`). Conséquence : lancer `playwright test` directement sur un site construit par `pnpm build` fait échouer les tests de la visio (connexion à LiveKit refusée par la CSP) ; passer par `pnpm test:e2e` ou `build:e2e`.
  - **Captures de la visio en CI (ticket 022-c)** : job `captures-022c` de `ci.yml`, à part (ne bloque rien). Il tourne sur la PR de `feature/022-c-ecran-visio`, ou à la demande : Actions > CI > **Run workflow**, choisir la branche, cocher « Produire aussi les captures de la visio ». Les images sont dans l'artefact `captures-022c` du run (7 jours).
  - **Interrupteur `VIDEO_VISIBLE`** (ticket 022-c ; défaut **faux**) : tant qu'il n'est pas posé à `true`, les pages de visio (`/visio/{jeton}` et `/pro/rendez-vous/{id}/visio`) et la route `/api/visio/entree` répondent « introuvable », les boutons « Rejoindre la visio » (C4, P6) et l'étiquette « Visio ouverte » (agenda) sont absents, et la tâche des rappels envoie `rappel_sur_place` (ticket 022-d). À poser sur Render, **sur le site et sur la tâche planifiée**, seulement avec `LIVEKIT_MODE=real` (ticket 022-z). Les tests de bout en bout l'allument sur leur deuxième serveur (tests `@video-on`).

## Recette en ligne (Render)
Mis en place au ticket 005 (2026-12-14). La « recette » est une copie du site en ligne, à une adresse en `.onrender.com`, qui montre toujours la dernière version de `develop`. Elle sert à essayer chaque étape sur ton téléphone et ton ordinateur sans rien installer. Ce n'est **pas** la production (ticket 028) : seulement des données de démonstration et d'essai.

Fichier : `render.yaml` à la racine du dépôt (un « Blueprint » : la description, lue par Render, de ce qu'il doit créer). Il ne contient aucune valeur secrète : le dépôt est public.

### Ce que Render crée
| Élément | Nom chez Render | Offre | Région |
|---|---|---|---|
| Le site (Next.js) | `rendo-recette` | gratuite (`free`) | Francfort |
| La base PostgreSQL 18 | `rendo-recette-db` | gratuite (`free`) | Francfort |

À chaque déploiement, Render : installe les paquets (`pnpm install --frozen-lockfile`, versions de Node et pnpm du dépôt), applique les migrations (`pnpm db:deploy`), **recharge le jeu de démonstration** (`pnpm db:seed` : les trois professionnels fictifs `demo-salma`, `demo-karim`, `demo-yasmine` sont remis à neuf ; le reste n'est pas touché), construit le site (`pnpm build`), le démarre, puis attend que `/api/health` réponde « ok » avant de basculer sur la nouvelle version. Si une étape échoue, l'ancienne version reste en ligne.

**Quand la recette se met à jour** : à chaque fusion dans `develop`, **dès la fusion** (réglage « On Commit », décision 39 du 2026-12-15 ; avant : « After CI Checks Pass », qui refaisait attendre toute la CI sur `develop`, environ 6 min). Le code a déjà passé la CI sur sa PR, mise à jour avec `develop` juste avant la fusion (`docs/git-workflow.md`, étape 8 bis). La CI tourne toujours sur `develop` après la fusion : si elle est rouge, corriger aussitôt (bug ou correctif). Pas de nouveau déploiement quand seuls la documentation, les tests ou la CI changent (filtre de chemins : économise les minutes de build).

### Offre gratuite : ce qu'il faut savoir (relevé le 2026-12-14, https://render.com/docs/free)
Décision du 2026-12-14 : la recette reste gratuite jusqu'à l'étape 4, puis passe en payant juste avant l'étape 5 (rappels).
- **Le site s'endort** après 15 minutes sans visite. La visite suivante attend **environ une minute** (page d'attente de Render), puis tout redevient normal. Ce n'est pas une panne.
- 750 heures de fonctionnement par mois pour tout le compte (un site seul ne les dépasse pas), 512 Mo de mémoire, 500 minutes de build et 5 Go de trafic par mois (offre « Hobby », https://render.com/pricing).
- **La base gratuite est supprimée 30 jours après sa création** (14 jours de grâce pour passer en payant, puis tout est effacé), sans sauvegarde. Une seule base gratuite par compte. Pas grave pour une recette : voir « Quand la base gratuite expire ».
- **Pas de commande « avant déploiement » en gratuit** : les migrations et la démonstration passent donc dans la commande de build.
- **Pas de tâche planifiée gratuite** (1 $ par mois minimum, https://render.com/docs/cronjobs) : la tâche des rappels sera ajoutée au passage en payant (étape 5).
- **Envoi d'e-mails par SMTP bloqué** (ports 465 et 587) : l'envoi des codes de connexion (ticket 012) passera par l'API web de Resend, pas par SMTP.
- Région Francfort : la documentation ne réserve l'offre gratuite à aucune région (vérifié le 2026-12-14). Si l'écran de création refusait Francfort, s'arrêter et prévenir le chef de projet (ne pas changer de région : elle ne se modifie plus ensuite).

### Créer la recette (action du porteur, une seule fois)
**Quand** : après la fusion de la PR du ticket 005 dans `develop` (le fichier `render.yaml` doit être sur `develop`). Tu n'as rien à saisir de secret : Render tire lui-même la clé de connexion et fournit l'adresse de la base.

1. **Ouvrir Render** : https://dashboard.render.com, connecté à ton compte.
2. **Créer depuis le Blueprint** : bouton **« + New »** en haut, puis **« Blueprint »**.
3. **Relier GitHub** (la première fois seulement) : Render propose **« Connect GitHub »** (ou « Configure account »). Une page GitHub s'ouvre (« Install Render ») : choisir ton compte, puis **« Only select repositories »**, choisir **`rendo`**, puis **« Install »** (GitHub peut redemander ton mot de passe ou ta double authentification : c'est normal, c'est toi qui le saisis). Tu reviens sur Render.
4. **Choisir le dépôt** : dans la liste, `rendo`, bouton **« Connect »**.
5. **Remplir l'écran du Blueprint** :
   - *Blueprint Name* : `rendo-recette` ;
   - *Branch* : **`develop`** (important : pas `main`) ;
   - *Blueprint Path* : laisser `render.yaml`.
6. **Relire ce que Render va créer** : deux lignes, `rendo-recette` (Web Service, **Free**, Frankfurt) et `rendo-recette-db` (PostgreSQL, **Free**, Frankfurt). Si tu vois un prix autre que 0 $, ne valide pas et préviens le chef de projet. Aucune case à remplir n'est attendue.
7. Cliquer **« Deploy Blueprint »** (ou « Apply »). Render crée la base, puis construit le site : **compter 5 à 10 minutes** la première fois. Tu peux suivre l'avancement dans `rendo-recette` > *Events* ou *Logs*.
8. **C'est prêt** quand `rendo-recette` affiche **« Live »** (pastille verte) et que le dernier déploiement est marqué *Deploy live*. Si c'est rouge (« Build failed » ou « Deploy failed ») : copier les dernières lignes de *Logs* et les donner au chef de projet (elles ne contiennent pas de secret).

### Retrouver l'adresse de la recette
Dashboard Render > **`rendo-recette`** : l'adresse est écrite en haut de la page, sous le nom, de la forme `https://rendo-recette.onrender.com` (Render ajoute quelques lettres à la fin si ce nom est déjà pris ailleurs). Clic droit > copier l'adresse.

Vérifications :
- `https://<adresse>/api/health` doit afficher `{"status":"ok"}` (si la page met une minute à venir, le site dormait : c'est normal).
- `https://<adresse>/` affiche la page d'accueil provisoire.

Note l'adresse dans tes favoris. Elle ne change pas tant que le service `rendo-recette` existe. Le chef de projet l'utilise pour les essais ; elle n'est pas secrète, mais elle n'est pas écrite dans le dépôt.

## Installer sur l'appareil de test
**Téléphone Android (Chrome)** : ouvrir l'adresse de la recette dans Chrome. Pour la retrouver d'un geste : menu ⋮ > **« Ajouter à l'écran d'accueil »**. Au premier affichage de la journée, compter une minute d'attente (site endormi).

**Ordinateur** : ouvrir la même adresse dans le navigateur, l'ajouter aux favoris.

**Appli Android** : fabriquée par le workflow `release.yml` et installée directement sur le téléphone (ticket 025) : pas-à-pas dans « Appli Android » plus bas (partie « Publication »). Depuis la piste de test fermé du Play Store : ticket 026. L'appli d'**essai** du ticket 006 (« Essai 006 » ci-dessous) est à désinstaller avant.

## Essai 006 : appli Android d'essai (pas-à-pas du porteur)
Écrit au ticket 006 (2026-12-14). **Tout est jetable** : cette appli sert seulement à vérifier deux choses sur ton téléphone, avant de construire les vraies notifications et la vraie appli :
1. une **notification** envoyée par le site arrive bien dans l'appli, ouverte, en arrière-plan et fermée ;
2. la **caméra et le micro** marchent dans l'appli (c'est ce qui servira pour la visio).

Ce que l'équipe a préparé (hors du dépôt, sur ton ordinateur, dans le dossier `rdv-pro-essai-006` posé à côté du dossier du projet) :
- `rendo-essai-006.apk` : l'appli d'essai (« APK » = le fichier d'installation d'une appli Android) ;
- `cles-vapid.txt` : deux clés d'essai pour les notifications (« VAPID » = la paire de clés qui prouve aux services de Google que c'est bien notre site qui envoie). **Secrètes** : à coller chez Render, jamais ailleurs ;
- `empreinte-sha256.txt` : l'empreinte de la signature de l'appli d'essai (publique) ;
- `essai-006.keystore` et `mot-de-passe-cle-essai.txt` : la clé d'essai qui a signé l'appli. **Ce n'est pas ta future clé de publication** : elle sera jetée à la fin.

Durée : environ 30 minutes en tout. Il te faut ton ordinateur (Render) et ton téléphone Android.

### Étape A : mettre l'essai en ligne sur la recette (ordinateur, 10 minutes)
L'essai vit sur une branche à part (`feature/006-essai-android`), qui n'est pas mélangée à `develop` (ticket 006, CA7). On demande à Render de montrer cette branche le temps de l'essai, puis on revient à `develop`.
1. **Saisir les trois réglages** : https://dashboard.render.com > **`rendo-recette`** > **Environment** > **« + Add Environment Variable »**, trois fois. Ouvre les fichiers avec le Bloc-notes et copie seulement ce qui est **après** le signe `=` :

   | Nom (à copier tel quel) | Valeur |
   |---|---|
   | `VAPID_PUBLIC_KEY` | dans `cles-vapid.txt`, la ligne `VAPID_PUBLIC_KEY=…` |
   | `VAPID_PRIVATE_KEY` | dans `cles-vapid.txt`, la ligne `VAPID_PRIVATE_KEY=…` |
   | `ESSAI_ANDROID_SHA256` | tout le contenu de `empreinte-sha256.txt` (une suite de paires de lettres et chiffres séparées par « : ») |

   Puis **« Save only »** (enregistrer sans déployer ; si ce choix n'existe pas, « Save, rebuild, and deploy » convient aussi).
2. **Montrer la branche d'essai** : **`rendo-recette`** > **Settings** > partie *Build & Deploy* > **Branch** > **Edit** > choisir **`feature/006-essai-android`** > **Save**.
3. **Déployer** : en haut, **« Manual Deploy »** > **« Deploy latest commit »**. Attendre **« Live »** (5 à 10 minutes). Pendant l'essai, ne clique pas sur « Sync » du Blueprint : il remettrait `develop`.
4. **Vérifier** sur l'ordinateur (remplace `<adresse>` par l'adresse de ta recette, celle de tes favoris) :
   - `https://<adresse>/.well-known/assetlinks.json` affiche une ligne de texte qui contient `ma.rendo.essai` ;
   - `https://<adresse>/essai-006` affiche « Essai : notifications, caméra et micro » et un bouton **« S'abonner aux notifications »**. Si tu lis « Notifications non configurées », une clé VAPID est mal collée : refais l'étape 1.

### Étape B : installer l'appli d'essai sur le téléphone (5 minutes)
L'appli ne vient pas du Play Store : Android va te prévenir, c'est normal pour une appli d'essai.
1. **Copier l'appli sur le téléphone**, au choix :
   - par **Google Drive** : sur l'ordinateur, dépose `rendo-essai-006.apk` dans ton Drive ; sur le téléphone, ouvre l'appli Drive et touche le fichier ;
   - par **câble USB** : branche le téléphone, choisis « Transfert de fichiers » sur le téléphone, copie le fichier dans le dossier `Download` du téléphone, puis ouvre l'appli **Fichiers** > **Téléchargements** et touche le fichier.
2. Android dit que l'installation depuis cette source n'est pas autorisée : touche **« Paramètres »**, active **« Autoriser cette source »**, puis reviens en arrière.
3. Touche **« Installer »**. Si **Play Protect** affiche « Appli non reconnue » ou propose d'analyser l'appli : choisis **« Plus de détails »** puis **« Installer quand même »** (ou « Installer sans analyser »). Les libellés varient un peu selon les téléphones.
4. Une icône **« Rendo essai »** apparaît (un disque clair avec un E, sur fond terre cuite).

### Étape C : essai des notifications (10 minutes)
Note ce que tu vois à chaque point (« oui », « non », ou une capture d'écran) : le tableau à remplir est dans le ticket 006.
1. **Ouvre « Rendo essai »**. Au premier affichage de la journée, compte une minute d'attente (recette endormie).
   - Tu dois voir la page d'essai **en plein écran, sans barre d'adresse** en haut, et la phrase « Page ouverte dans : **l'appli d'essai Android** ».
   - Si une **barre avec l'adresse du site** apparaît en haut : le lien entre le site et l'appli n'est pas reconnu. Fais une capture d'écran et continue quand même.
2. Touche **« S'abonner aux notifications »**. Le téléphone demande s'il peut autoriser les notifications de « Rendo essai » : **Autoriser**. Tu dois lire « Autorisation des notifications : **granted** ; abonnement actif » et « Abonnement réussi ».
3. **Appli ouverte** : touche **« Recevoir maintenant »**. En quelques secondes, une notification « **Rendo : essai réussi** » arrive, avec l'heure.
4. **Appli en arrière-plan** : touche **« Dans 30 secondes »**, puis tout de suite le bouton **Accueil** du téléphone. Attends : la notification doit arriver dans les 30 secondes à 1 minute.
5. **Appli fermée** : rouvre l'appli, touche **« Dans 2 minutes »**, puis ouvre la liste des applis récentes et **balaie « Rendo essai »** pour la fermer. Attends 2 minutes : la notification doit arriver. **Touche-la** : l'appli doit s'ouvrir sur la page d'essai.
6. **Sur réseau mobile** : coupe le Wi-Fi, puis refais le point 5.
7. **Notifications refusées** : Paramètres du téléphone > Applis > **Rendo essai** > Notifications > **désactiver**. Reviens dans l'appli et touche « Recevoir maintenant » : **rien ne doit s'afficher**. Puis réactive les notifications au même endroit et touche de nouveau « Recevoir maintenant » : elle doit revenir.

### Étape D : essai de la caméra et du micro (5 minutes)
1. Dans l'appli, touche **« Afficher la caméra et le micro »**. Le téléphone demande l'accès à la caméra puis au micro (parfois au nom de Chrome) : **Autoriser** les deux.
   - Tu dois te voir (**caméra avant**), lire une ligne « Caméra : … (avant). Micro : … », et la **barre « Niveau du micro » doit bouger quand tu parles**.
2. Touche **« Arrêter la caméra et le micro »** : l'image disparaît, et le voyant de caméra du téléphone (petit point vert en haut) s'éteint.
3. **Autorisation refusée puis redonnée** : appui long sur l'icône « Rendo essai » > **« Paramètres du site »** (ou Infos sur l'appli > Autorisations) > Caméra > **Bloquer** (ou Refuser). Reviens dans l'appli et touche « Afficher la caméra et le micro » : tu dois lire « **Autorisation refusée** » et la marche à suivre. Redonne l'accès au même endroit et réessaie : l'image doit revenir.

### Étape E : remettre tout en ordre (5 minutes, après l'essai)
1. Render > **`rendo-recette`** > **Settings** > **Branch** > **Edit** > **`develop`** > **Save**, puis **« Manual Deploy »** > **« Deploy latest commit »**. Attendre « Live ».
2. Render > **`rendo-recette`** > **Environment** : **supprimer** `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` et `ESSAI_ANDROID_SHA256` (icône corbeille), puis enregistrer. Les vraies clés des notifications seront tirées à nouveau au ticket 024.
3. Téléphone : appui long sur « Rendo essai » > **Désinstaller**. Supprime aussi le fichier `rendo-essai-006.apk` de ton Drive ou du dossier Téléchargements. Tu peux remettre « Autoriser cette source » sur « non » (Paramètres > Applis > accès spécial > Installer des applis inconnues).
4. Ordinateur : le chef de projet supprime le dossier `rdv-pro-essai-006` (clé d'essai et clés VAPID) et l'image Docker de fabrication. Tu peux aussi le faire toi-même : supprimer le dossier, et vider la corbeille.

Si l'étape A.2 n'est pas possible (Render refuse de changer la branche d'un service créé par Blueprint) : arrête-toi et préviens le chef de projet. L'autre voie est de fusionner la PR d'essai dans `develop` (pages cachées et inactives sans les réglages), puis de la retirer par une seconde PR : c'est une décision à prendre avec toi.

La recette n'est pas proposée aux moteurs de recherche : chaque page porte la consigne « noindex, nofollow », et Render répond « tout interdit » à `/robots.txt` pendant que le site dort.

### Quand la base gratuite expire (tous les 30 jours)
Render prévient par e-mail avant l'expiration. Le site affiche alors des erreurs et `/api/health` répond une erreur : c'est attendu. On recrée une base neuve, et le jeu de démonstration se recharge tout seul. **Les données d'essai saisies à la main sont perdues** (seulement de la démonstration).

1. Dashboard Render > **`rendo-recette-db`** > **Settings** (ou *Info*), tout en bas : **« Delete Database »**, puis taper le nom demandé pour confirmer. (Une seule base gratuite par compte : il faut supprimer l'ancienne avant d'en créer une nouvelle.)
2. Dashboard > **Blueprints** > **`rendo-recette`** > **« Manual Sync »** (ou « Sync »). Render voit que la base manque et la recrée, gratuite, à Francfort, et la relie au site.
3. Dashboard > **`rendo-recette`** > **« Manual Deploy »** > **« Deploy latest commit »**. Le build réapplique les migrations et recharge la démonstration (5 à 10 minutes).
4. Vérifier `https://<adresse>/api/health` → `{"status":"ok"}`.

Si l'étape 2 ne recrée pas la base (libellés changés par Render) : *+ New > Postgres*, nom `rendo-recette-db`, base `rdv`, utilisateur `rdv`, région **Frankfurt**, version **18**, offre **Free**, puis refaire les étapes 2 et 3. L'adresse du site ne change pas.

Ce rendez-vous disparaît au passage en payant (base payante, sauvegardée, sans expiration).

### Blueprint de la recette à remettre sur `develop` (constat du 2026-12-24, à faire au ticket 021-z)
Le Blueprint `rendo-recette` suit encore la branche `feature/006-essai-android`. Conséquences :
- les changements de `render.yaml` fusionnés dans `develop` **n'arrivent plus** à la recette. Le code, lui, continue de se déployer depuis `develop` ;
- `DEMO_DATA=allowed` (ticket 028-a) a donc été **ajoutée à la main** sur le service, le 2026-12-24.

À remettre sur `develop` au début du ticket 021-z, avant le passage en payant, par le porteur : Render > **Blueprints** > `rendo-recette` > **Settings**, *Auto Sync* sur **No** d'abord, puis la branche. Render ne documente pas le changement de branche d'un Blueprint existant **[non vérifié]** : si le réglage n'existe pas, s'arrêter et prévenir le chef de projet, sans rien supprimer. **Avant de valider**, relire ce que la synchronisation changerait, en comparant `render.yaml` de `develop` au service (règles de Render lues le 2026-12-24, https://render.com/docs/infrastructure-as-code et https://render.com/docs/blueprint-spec) :
- une variable écrite avec une valeur dans `render.yaml` **écrase** celle posée à la main ;
- une variable posée à la main et absente de `render.yaml` est **conservée** (`VIDEO_VISIBLE`, `LIVEKIT_MODE`, `STAGING_MANAGE_LINK_VISIBLE`, etc.) ; une variable en `sync: false` est ignorée, donc à saisir à la main si elle manque ;
- l'offre, la branche, les commandes et le filtre de chemins reprennent ce que dit le fichier : si le site ou la base a été passé en payant à la main, le fichier demanderait `free`. Dans ce cas, corriger d'abord `render.yaml`.

Noter avant de commencer la liste des **noms** de variables du service (jamais les valeurs) et la comparer après.

### Variables d'environnement de la recette (noms seulement)
Onglet **Environment** du service `rendo-recette`.

| Nom | D'où vient la valeur | Quand |
|---|---|---|
| `DATABASE_URL` | fournie par Render (adresse interne de `rendo-recette-db`) | dès la création |
| `BETTER_AUTH_SECRET` | tirée au hasard par Render à la création (`generateValue`) ; personne n'a à la taper | dès la création |
| `PORT`, `COREPACK_ENABLE_DOWNLOAD_PROMPT`, `NEXT_TELEMETRY_DISABLED` | réglages publics écrits dans `render.yaml` | dès la création |
| `RESEND_API_KEY` | **saisie par le porteur** (clé à droits « envoi seulement ») ; lue seulement avec `EMAIL_MODE=real` | ticket 012 |
| `EMAIL_MODE` | réglage public, sans secret : `fake` (ou absente) = faux service d'e-mail, rien ne part ; `real` = vrai envoi par Resend, qui exige `RESEND_API_KEY` et `EMAIL_FROM` ; toute autre valeur est refusée (erreur à la création du service ; code au ticket 012-a, `createEmailSender`) | `real` en recette au ticket 012 ; absente avant |
| `EMAIL_FROM` | expéditeur des e-mails, sans secret : `Nom <adresse@domaine>` ; exigée avec `EMAIL_MODE=real`. Sans domaine vérifié chez Resend, les e-mails ne partent que vers l'adresse du titulaire du compte | ticket 012 ; absente avant |
| `DEMO_DATA` | réglage public écrit dans `render.yaml`, **recette seulement** : `allowed` (valeur exacte) = `db:seed` accepte de charger le jeu de démonstration chez Render ; sans elle, il refuse et la construction échoue. **Jamais en production** (le site refuse de démarrer) | ticket 028-a |
| `SEARCH_INDEXING` | marqueur de **production**, public : `1` (valeur exacte) = référencement permis **et** gardes de production actives (paragraphe ci-dessous). À poser sur le site **et** sur la tâche planifiée. **Jamais en recette** | ticket 028 ; absente en recette |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | **saisies par le porteur** | ticket 013 |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` | **saisies par le porteur** (numéro de test de Meta en recette). `WHATSAPP_TOKEN` et `WHATSAPP_PHONE_NUMBER_ID` : **sur le site et sur la tâche planifiée**. Pas-à-pas : « Ouvrir les comptes, dans l'ordre », chapitre 2 | ticket 021-z |
| `WHATSAPP_MODE` | réglage public, sans secret : `fake` (ou absente) = faux service WhatsApp, rien ne part ; `real` = vrai envoi par Meta, qui exige `WHATSAPP_TOKEN` et `WHATSAPP_PHONE_NUMBER_ID` ; toute autre valeur est refusée (erreur à la création du client ; code au ticket 021-a, `createWhatsAppClient`). Sur le **site**, `real` envoie aussi vraiment les **codes de connexion** WhatsApp (ticket 027-y), dès que `CLIENT_ACCOUNT_VISIBLE` ou `PRO_WHATSAPP_LOGIN_VISIBLE` vaut `true` ; les deux éteints, aucun code ne part | `real` en recette au ticket 021-z ; absente avant |
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | **saisies par le porteur** (projet LiveKit de test) | ticket 022-z |
| `LIVEKIT_MODE` | réglage public, sans secret : `fake` (ou absente) = faux service de visio, aucun appel à LiveKit ; `real` = vrai serveur LiveKit, qui exige `LIVEKIT_URL`, `LIVEKIT_API_KEY` et `LIVEKIT_API_SECRET` ; toute autre valeur est refusée (erreur à la création du service ; code au ticket 022-a, `createVideoService`) | `real` en recette au ticket 022-z ; absente avant |
| `VIDEO_VISIBLE` | interrupteur public, sans secret : `true` = la visio est visible (écran C5, entrée du professionnel, `POST /api/visio/entree`) ; absente ou `false` = ces adresses répondent « introuvable ». Lu aussi par la tâche planifiée (choix du modèle de rappel `rappel_visio`) : à poser **aussi sur la tâche** quand elle existera | `true` sur le site, posée par le porteur le 2026-12-17 (essai de la visio) |
| `REMINDERS_VISIBLE` | interrupteur public, sans secret : `true` = les écrans du professionnel annoncent les messages WhatsApp ; absente = « Pensez à prévenir votre client vous-même. ». À poser **seulement avec** `WHATSAPP_MODE=real` | ticket 021-z ; absente avant |
| `STAGING_MANAGE_LINK_VISIBLE` | interrupteur public, sans secret, **recette seulement** : `true` (valeur exacte) = la page « Votre rendez-vous est réservé » montre le lien « Ouvrir la page de votre rendez-vous » (ticket 044) ; absente ou toute autre valeur = rien. **Sans effet sur la branche `main` ou le domaine `rendo.ma`**, même posée par erreur (le site démarre normalement et le signale une fois dans son journal). À poser dans le tableau de bord, **jamais dans `render.yaml`** | posée par le porteur pour l'essai de la visio à deux ; **à retirer après** |
| `CLIENT_ACCOUNT_VISIBLE` | interrupteur public, sans secret : `true` (valeur exacte) = le compte client est ouvert (écran C6 `/connexion`, ticket 027-a) ; absente ou autre valeur = `/connexion` répond « introuvable ». À poser **seulement** au ticket 027-z (vrais envois WhatsApp) : jusque-là, les codes ne partent pas pour de vrai | ticket 027-z ; absente avant |
| `PRO_WHATSAPP_LOGIN_VISIBLE` | interrupteur public, sans secret : `true` (valeur exacte) = le numéro du professionnel est prouvé par un code WhatsApp sur P2, et la mise en route exige un numéro prouvé (ticket 040-a) ; absente ou autre valeur = P2 comme au ticket 009 (numéro déclaré). À poser **seulement** au ticket 040-z (vrais envois WhatsApp) | ticket 040-z ; absente avant |
| `WA_AUTH_DAILY_CAP` | réglage, sans secret : nombre maximal de codes de connexion WhatsApp par 24 h pour tout le site (défaut **50**, dont 10 au plus vers des numéros étrangers, part fixe). Alerte au journal à 80 % et à 100 % | facultatif ; défaut 50 |
| `FAKE_WHATSAPP_OUTBOX_DIR` | **local et tests seulement** : dossier où le faux WhatsApp écrit chaque message, code compris (un fichier par numéro), pour lire un code de connexion sans envoi réel. **Jamais en recette ni en production** | posée par les tests de bout en bout |
| `CONTACT_EMAIL` | **saisie par le porteur** (pour l'instant son adresse e-mail, plus tard `contact@rendo.ma`) : adresse de contact écrite sur la page publique `/suppression-compte` (et sur « Confidentialité », ticket 037). Jamais dans le dépôt ; absente = la phrase « Écrivez-nous à … » n'est pas affichée. Une adresse fictive (`contact@example.invalid`) en local et dans les tests | ticket 036 |
| `PRIVACY_CONTROLLER_NAME` | **saisie par le porteur** (sa structure, décision 53) : nom du responsable écrit sur la page « Confidentialité » (2 à 120 caractères). Jamais dans le dépôt ; absente = la ligne « Rendo est édité par … » n'est pas affichée. Un nom fictif (« Exemple SARL ») en local et dans les tests. **En production (`SEARCH_INDEXING=1`), la fabrication et le démarrage échouent sans ce réglage ni `CONTACT_EMAIL` valides** (l'ancienne version reste en ligne) | ticket 037 |
| `CNDP_RECEIPT` | **saisie par le porteur** quand il aura le récépissé de la CNDP : numéro écrit sur la page « Confidentialité » (lettres latines, chiffres, espace, `/`, `.`, `-` ; 40 caractères au plus). Absente = la ligne n'est pas affichée ; invalide = ligne absente et un avertissement au journal | ticket 037 |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | **saisies par le porteur** (pas-à-pas : « Notifications au professionnel » ci-dessous). Absentes = pas de notifications : la ligne « Notifications » des Réglages n'apparaît pas et son écran répond « introuvable » ; le reste du site marche. Une paire mal collée (clés qui ne vont pas ensemble) : même chose, avec un avertissement au journal | ticket 024 |
| `PUSH_MODE` | réglage public, sans secret : absente ou `real` = vrai envoi aux services de notification (exige les deux clés) ; `fake` = faux service, rien ne part (tests de bout en bout seulement, jamais en recette ni en production) ; toute autre valeur est refusée : pas de notifications, comme sans clés, et un avertissement `BAD_MODE` au journal (sans la valeur) ; le site marche (code : `createPushSetup`) | absente |
| `ANDROID_CERT_SHA256` | **saisie par le porteur** : empreinte SHA-256 du certificat de sa clé de signature de l'appli Android (fichier `empreinte-sha256.txt` de l'artefact de `release.yml`), puis, au ticket 026, les **trois** empreintes de Google, séparées par des virgules : quatre au total dans `assetlinks.json` (`docs/play-store/pas-a-pas.md`, partie 3). Publique (pas un secret), mais propre à ses clés : jamais dans le dépôt. Servie par `/.well-known/assetlinks.json` ; absente ou mal écrite = 404 et un avertissement au journal (l'appli s'ouvre alors avec une barre d'adresse). Lue à chaque appel, sans refabrication du site : « Save and deploy » suffit (le site redémarre avec la nouvelle valeur) | ticket 025 |
| `SUBSCRIPTION_STARTS_ON`, `SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES`, `SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES`, `SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES`, `SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES`, `SUBSCRIPTION_INSTRUCTIONS_FR`, `SUBSCRIPTION_INSTRUCTIONS_AR` | **saisies par le porteur**, sur le site **et** sur la tâche planifiée, avec les mêmes valeurs (« Abonnement et administration » ci-dessous). Une seule absente ou illisible = abonnement fermé | ticket 059-z ; absentes avant |
| `ADMIN_EMAIL` | **saisie par le porteur**, sur le site seulement : adresse e-mail du seul compte administrateur. Absente ou mal écrite = pas d'administration | ticket 059-z ; absente avant |
| `ADMIN_SETUP_ALLOWED` | interrupteur public, sans secret, sur le site seulement : `true` (valeur exacte) = mise en place du second facteur permise. **À retirer aussitôt après usage** | le temps de l'opération ; absente sinon |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (clés d'**essai**), `ESSAI_ANDROID_SHA256` | **saisies par le porteur** pendant l'essai 006, **supprimées** à la fin (voir « Essai 006 ») | ticket 006 |

Tant que le ticket de branchement d'un service n'est pas fait, aucune de ses variables n'existe et le site utilise le « faux » de ce service. Pour en ajouter une le moment venu : *Environment* > **« + Add Environment Variable »**, coller le nom exact du tableau, coller la valeur, **« Save, rebuild, and deploy »**. Les valeurs ne s'écrivent jamais dans le dépôt, un ticket, un message ou un journal. (Render ne demande les variables marquées `sync: false` dans `render.yaml` qu'à la création du Blueprint ; celles ajoutées plus tard se saisissent donc toujours dans cet onglet.)

### Garde de configuration de production (ticket 028-a)
Avec `SEARCH_INDEXING=1`, le site refuse de se construire ou de démarrer, et la tâche planifiée de tourner (code de sortie 1), tant qu'un réglage obligatoire manque ou reste en faux. Le journal liste d'un coup les **noms** des réglages à corriger, jamais leurs valeurs ; chez Render, l'ancienne version reste en ligne.
- **Site** : liste complète dans `apps/web/src/server/production-config.ts` (tableau de la fiche 028-a). `SITE_URL` et `BETTER_AUTH_URL` : `https://rendo.ma`, sans `www`. `BETTER_AUTH_SECRET` (32 caractères au moins) et `DATABASE_URL` ne sont exigées qu'au démarrage. `LIVEKIT_URL` commence par `wss://`. Les réglages de recette ou de test (`FORBIDDEN_SETTINGS`) sont refusés (BUG-041).
- **Tâche planifiée** : `BETTER_AUTH_SECRET`, `WHATSAPP_MODE=real`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `VIDEO_VISIBLE=true` (`apps/jobs/src/job-environment.ts`).
- **Marqueur oublié** (BUG-042) : sans `SEARCH_INDEXING=1`, le site refuse aussi de se construire et de démarrer si `SITE_URL` ou `BETTER_AUTH_URL` désigne le domaine du produit (avec ou sans `www`), ou si Render sert la branche `main` ; la tâche planifiée refuse dans ce second cas. L'erreur ne nomme que `SEARCH_INDEXING`. **Ne jamais poser ces deux adresses sur la recette.**
- **Ailleurs** (poste, CI même lancée sur `main`, recette) : aucun refus ; un avertissement au journal quand un interrupteur est allumé alors que son service est en faux.

### Abonnement et administration (ticket 059-c)
**Quoi saisir, et où** : onglet *Environment* de chaque service (`rendo` et `rendo-jobs` en production). Les valeurs ne vont jamais dans le dépôt, un ticket, une capture ni un message.

| Réglage | Forme attendue | Site | Tâche |
|---|---|---|---|
| `SUBSCRIPTION_STARTS_ON` | `AAAA-MM-JJ`, une vraie date, au calendrier marocain | oui | oui |
| `SUBSCRIPTION_MONTHLY_PRICE_WITHOUT_VIDEO_CENTIMES`, `SUBSCRIPTION_YEARLY_PRICE_WITHOUT_VIDEO_CENTIMES`, `SUBSCRIPTION_MONTHLY_PRICE_WITH_VIDEO_CENTIMES`, `SUBSCRIPTION_YEARLY_PRICE_WITH_VIDEO_CENTIMES` | prix en **centimes**, donc le prix en dirhams multiplié par 100 ; chiffres seulement, sans espace ni virgule ; 10 000 000 au plus (100 000 DH) | oui | oui |
| `SUBSCRIPTION_INSTRUCTIONS_FR`, `SUBSCRIPTION_INSTRUCTIONS_AR` | texte non vide, sur plusieurs lignes si besoin ; numéro de compte **sans espaces** (en arabe, ses groupes s’afficheraient dans l’ordre inverse) | oui | oui |
| `ADMIN_EMAIL` | adresse e-mail de ton compte | oui | non |
| `ADMIN_SETUP_ALLOWED` | `true`, le temps de l'opération | oui | non |
| `EMAIL_MODE`, `EMAIL_FROM`, `RESEND_API_KEY`, `CONTACT_EMAIL`, `SITE_URL` | comme sur le site, sauf `SITE_URL` en recette (ci-dessous) ; servent aux e-mails d'abonnement envoyés par la tâche | déjà là | oui |

- **Ordre** : prix et consignes d'abord, sur les deux services ; la date **en dernier**, après avoir relu le reste. L'abonnement s'ouvre à 0 h, heure du Maroc, le jour dit, si les sept réglages sont lisibles.
- **Prix** : quatre, un par formule (sans visio, avec visio) et par durée (1 mois, 1 an). Ils se saisissent en centimes et **se contrôlent ensuite, en DH, dans l'administration** (ticket 059-k), avant de poser la date : un prix saisi en dirhams est accepté, mais cent fois trop petit. Rien ne compare les prix entre eux.
- **Ne jamais poser une date passée** : les essais seraient comptés depuis ce jour-là, et tous les comptes anciens pourraient être suspendus d'un coup. Choisir le jour même ou un jour à venir.
- **Ne plus changer la date une fois passée** : elle déplacerait la fin des essais en cours. L'application ne peut pas l'empêcher.
- **Une fois l'abonnement ouvert, ne vider ni abîmer aucun des sept** : l'abonnement se refermerait (plus d'échéance ni de suspension pour impayé) jusqu'à la correction. Un prix ou des consignes se remplacent, sur les deux services à la suite.
- **Valeur illisible** : le site et la tâche continuent, l'abonnement reste fermé et le journal nomme le réglage, jamais sa valeur.
- **`ADMIN_SETUP_ALLOWED`** : à **supprimer** dès que le second facteur est en place, puis redéployer. Tant qu'il est posé, un avertissement revient au journal après chaque redémarrage du site.
- **Production sans envoi réel d'e-mails sur la tâche** (`EMAIL_MODE` autre que `real`) : les rappels WhatsApp partent quand même ; seule la partie « e-mails d'abonnement » échoue (ticket 059-h).
- **`SITE_URL` sur la tâche** (ticket 059-p) : obligatoire pour les e-mails d'abonnement, qui portent le lien vers les conditions. Absente ou illisible, aucun ne part et le journal la nomme ; les rappels partent. En production : `https://rendo.ma`. En recette, le **site** n'en a pas : saisir sur la **tâche** l'adresse `.onrender.com` du site de recette, comme l'écrit `render.yaml`, jamais celle du produit.
- **Consignes sur plusieurs lignes chez Render** (vérifié le 2026-12-28 dans sa documentation, pas essayé dans son écran) : les variables sur plusieurs lignes sont prises en charge (https://feedback.render.com/features/p/multiline-environment-variables, annonce de Render du 2022-10-12). Coller le texte tel quel dans le champ *Value*, **sans guillemets**. Les guillemets doubles autour du texte ne servent qu'avec *Import from .env* (https://render.com/docs/configure-environment-variables). Le bon affichage des lignes se contrôle au 059-z, sur un e-mail d'essai.
- **Service déjà créé** : Render ignore un `sync: false` ajouté à un Blueprint existant (https://render.com/docs/blueprint-spec, relu le 2026-12-28). Rien ne change en recette tant que rien n'y est saisi à la main.

### Débloquer l'accès à l'administration (ticket 059-g)
Quand l'administration répond « Trop d'essais », attendre le quart d'heure suivant suffit le plus souvent. La limite du jour se remet à zéro à 0 h GMT. Pour ne pas attendre, ou au moindre doute sur une session ouverte, dans cet ordre :

1. **Vérifier l'accès à ton compte** : ta boîte e-mail, ton compte Google et ton WhatsApp ne sont ouverts que chez toi. Change leur mot de passe en cas de doute.
2. **Ouvrir la base** avec `psql` et son adresse externe (tableau de bord Render, page de la base, *Connect*). Elle contient le mot de passe : ne la coller dans aucun fichier ni message, et ne pas la laisser dans l'historique du terminal. Donner à `psql` l'adresse **sans** le mot de passe, puis saisir celui-ci quand il le demande.
3. **Fermer toutes tes sessions**, en remplaçant l'adresse par celle de `ADMIN_EMAIL`, en minuscules :
   ```sql
   DELETE FROM "Session" WHERE "userId" = (SELECT "id" FROM "User" WHERE "email" = 'adresse@example.com');
   ```
   La réponse `DELETE 0` veut dire qu'aucune session n'était ouverte, ou que l'adresse est mal écrite.
4. **Effacer les compteurs d'essais** (ceux de l'administration seulement) :
   ```sql
   DELETE FROM "RateLimitCounter" WHERE "key" LIKE 'admin-code-account%' OR "key" LIKE 'admin-code-ip:%';
   ```
   Ne pas effacer les lignes `admin-code-used` : elles empêchent un code de servir deux fois.
5. **Te reconnecter**, puis saisir un **nouveau** code.

Aucune donnée d'un professionnel ni d'un client n'est touchée. Téléphone et codes de secours perdus : refaire la mise en place avec `ADMIN_SETUP_ALLOWED`, puis retirer ce réglage. **Téléphone perdu ou volé : faire les étapes 1 à 3 avant de poser `ADMIN_SETUP_ALLOWED`.** Requêtes essayées sur une base de test, pas sur Render.

### Ouvrir l'administration, puis l'abonnement (ticket 059-z, pas-à-pas du porteur)
Deux temps séparés : l'administration peut s'ouvrir seule, bien avant les prix. Les réglages, leur forme et leur place (site, tâche) sont dans le tableau « Abonnement et administration » ci-dessus. Tu saisis seul les valeurs ; aucune ne va dans le dépôt, un ticket, une capture ni un message.

#### Temps 1 : l'administration (recette d'abord, puis production)
**À avoir** : une application d'authentification sur ton téléphone, de quoi noter des codes **ailleurs que sur ce téléphone**, et un compte Rendo dont l'adresse est prouvée (tu t'y es déjà connecté par un code e-mail ou par Google).

1. Render > service du site > *Environment* : pose `ADMIN_EMAIL` et `ADMIN_SETUP_ALLOWED`, puis **« Save, rebuild, and deploy »** et attends **« Live »**.
2. Connecte-toi au site avec cette adresse, puis ouvre `/admin`. « Introuvable » : tu n'es pas connecté avec la bonne adresse, ou `ADMIN_EMAIL` est mal écrit.
3. Écran « Reliez votre application » : ajoute Rendo à ton application, puis saisis le code à 6 chiffres.
4. Écran « Vos codes de secours » : note-les tout de suite, **ils ne seront plus affichés**. Chacun sert une fois.
5. **Supprime `ADMIN_SETUP_ALLOWED`**, puis redéploie. Tant qu'il est là, le second facteur peut être remplacé.
6. **Contrôle** : la liste des professionnels s'ouvre, avec « L'abonnement n'est pas encore ouvert : aucun essai ne court. » et ce qui manque.
7. **Essai sur un compte de démonstration ou d'essai** : « Suspendre », ouvre son lien (plus de réservation possible), puis « Réactiver » et recharge le lien. La suspension envoie un e-mail à l'adresse du compte.

Accès perdu ou bloqué : « Débloquer l'accès à l'administration » ci-dessus.

#### Temps 2 : l'abonnement
**À avoir** :
- les quatre prix, fixés après les entretiens, et les consignes de paiement en français et en arabe ;
- ton statut fiscal et la façon de faire les factures ;
- l'arabe relu par une personne dont c'est la langue (consignes et page « Conditions de l'abonnement ») ;
- de vrais e-mails (`EMAIL_MODE=real`) sur le site et sur la tâche ;
- la règle de Google Play sur l'abonnement réglé hors de l'appli, relue à la source ce jour-là, date notée au ticket ;
- en production, ta décision d'ouvrir, dite clairement au chef de projet.

**A. Essai en recette.** Avant l'ouverture, l'administration ne permet que « Suspendre » et « Réactiver » : les formules s'essaient donc sur un abonnement ouvert, en recette, avec des valeurs d'essai et la date du jour. En recette gratuite, sans tâche planifiée, les e-mails de 9 h ne partent pas. Sur un compte d'essai :
1. Note un paiement « Sans visio » : ses plages en visio se ferment aux nouvelles réservations au jour annoncé, et une visio déjà réservée a bien lieu.
2. « Activer la visio » : les réservations en visio rouvrent.
3. Retire ensuite la date de la recette.

**B. Saisir en production, au moins quelques jours avant.**
1. Vérifie qu'aucun professionnel ne porte déjà l'adresse « conditions » : `SELECT count(*) FROM "Professional" WHERE "slug" = 'conditions';` doit répondre 0 (accès à la base de production : partie 4.6).
2. Demande la mise à jour de la date écrite sur « Conditions de l'abonnement » (français et arabe) : elle est dans le code et part avec une version.
3. Saisis les quatre prix (en **centimes**) et les deux consignes sur le **site** et sur la **tâche**, avec les mêmes valeurs. Numéro de compte sans espace dans les consignes en arabe. Redéploie le site.
4. Dans l'administration, « Prix lus dans les réglages » : relis les quatre prix **en DH**. Cent fois trop petit = saisi en dirhams ; corrige sur les deux services. L'administration ne lit que le site : relis à l'œil les valeurs de la tâche.
5. **Compte les comptes inscrits** (nombre de lignes de la liste). Ils auront tous la même échéance. Au-delà de 50, passe Resend en payant **et** demande au chef de projet de relever le plafond du jour (`MAX_SUBSCRIPTION_NOTICES_PER_DAY`, dans le code) : sinon des relances partent en retard, et au-delà de 100 certaines ne partent jamais.
6. Pose `SUBSCRIPTION_STARTS_ON` **en dernier**, sur les deux services : une date **à venir**, jamais passée. Puis **« Save, rebuild, and deploy »** sur le site.
7. **Contrôle avant le jour dit** :
   - l'administration écrit « Ouverture prévue le … », avec la bonne date ;
   - « Confidentialité » cite l'abonnement, « Conditions de l'abonnement » s'ouvre (`/conditions` et `/ar/conditions`) ;
   - `/suppression-compte` et `/ar/suppression-compte` parlent des paiements gardés : c'est l'adresse donnée à Google Play ;
   - Play Console : fiche « Sécurité des données » mise à jour.

**C. Le jour de l'ouverture** (elle se fait seule, à 0 h).
1. **Avant toute autre chose**, ouvre l'administration : « Abonnement ouvert depuis le … », **aucune alerte de comptes suspendus**, aucun compte « En grâce », et une échéance à 30 jours pour chaque compte qui existait. Sinon, fais tout de suite le retour en arrière ci-dessous.
2. À partir de 9 h, lis l'e-mail « abonnement ouvert » sur deux comptes d'essai créés avant ce jour, un en français, un en arabe : bons prix, lignes des consignes bien séparées. Compare le numéro de compte de l'e-mail **arabe** à l'original, sur téléphone et sur ordinateur.
3. Note un paiement sur un compte d'essai, lis l'e-mail reçu, puis « Annuler cette ligne ».
4. Dans l'appli Android, relis « Votre abonnement » : ni prix, ni consignes, ni lien de paiement.

#### Revenir en arrière
**Supprime `SUBSCRIPTION_STARTS_ON`** sur le site **et** sur la tâche, puis redéploie le site. Ne vide rien d'autre.
- L'abonnement se referme : plus d'essai, d'échéance ni d'e-mail lié aux dates. Les comptes suspendus **pour impayé** reprennent des réservations.
- Un compte suspendu **à la main** le reste : « Réactiver » s'il le faut.
- Rien n'est perdu : paiements, prolongations et activations de visio restent notés. Les e-mails déjà partis ne se rattrapent pas.
- « Conditions de l'abonnement » redevient introuvable, et « Confidentialité » ne cite plus l'abonnement.
- **Pour rouvrir** : l'ancienne date remet les échéances comme si rien ne s'était passé ; si elles sont passées entre-temps, des comptes sont suspendus aussitôt. Une nouvelle date à venir recompte 30 jours d'essai à partir d'elle pour les comptes plus anciens. Parles-en au chef de projet avant de choisir.

#### Changer un prix plus tard (décision 60, point 7)
1. **Au moins 30 jours avant**, écris toi-même à chaque professionnel : l'appli n'envoie pas ce message. Son adresse est sur sa fiche, dans l'administration. Ne montre pas les adresses des uns aux autres.
2. **Pas avant le jour annoncé**, remplace le prix (en centimes) sur le site et sur la tâche, à la suite. Ne le vide jamais, même un instant : l'abonnement se refermerait. Ne touche pas à la date d'ouverture.
3. Redéploie le site, puis relis le prix en DH dans l'administration.

Les paiements déjà notés et les périodes déjà payées ne changent pas. Les e-mails portent le nouveau prix dès sa saisie. Changer les **conditions** demande le même préavis, puis une nouvelle version du site avec sa date de mise à jour.

### Suppression de compte : page publique et engagements du porteur (ticket 036)
- **Adresse à donner à Google Play** (fiche du Play Store, ticket 026, rubrique « Suppression des données ») : `https://<adresse du site>/suppression-compte` (en arabe : `/ar/suppression-compte`). Elle s'ouvre sans compte et explique comment supprimer son compte.
- **Avant de la publier** : poser `CONTACT_EMAIL` (tableau ci-dessus). Sans elle, la page n'affiche pas la phrase de contact.
- **Engagement du porteur** : une demande reçue à cette adresse de quelqu'un qui n'a plus accès à son compte est traitée **sous 10 jours**, et **seulement** si elle vient de l'adresse e-mail du compte (sinon, ne rien supprimer et répondre de passer par cette adresse).
- **Durée annoncée des copies de secours** : 7 jours (avis de l'architecte du 2026-12-18 dans le ticket 036). Si l'on ajoute une copie hors de Render ou si Render change sa durée, revoir la clé `common.hostBackupDuration` et la constante `HOST_BACKUP_RETENTION_DAYS`.
- **Effacement** : fait par la tâche planifiée (passage toutes les 5 minutes), au plus tard une heure après la demande. Tant que la tâche planifiée n'est pas en ligne, les comptes demandés restent fermés (connexion refusée, lien introuvable) mais ne sont pas effacés.

### Page « Confidentialité » (ticket 037)
- **Adresse à donner à Google Play** (fiche du Play Store, ticket 026, rubrique « Règles de confidentialité ») et **à l'écran d'autorisation de Google** (connexion Google, ticket 028, champ « Privacy policy ») : `https://<adresse du site>/confidentialite` (en arabe : `/ar/confidentialite`). Page publique, sans compte, proposée aux moteurs de recherche en production.
- **Avant la production** : poser `PRIVACY_CONTROLLER_NAME` et `CONTACT_EMAIL` (tableau ci-dessus) ; sans eux, la mise en ligne avec `SEARCH_INDEXING=1` échoue avec un message qui nomme le réglage manquant. `CNDP_RECEIPT` s'ajoute quand la formalité auprès de la CNDP est faite.
- **Durées annoncées** : codes de connexion valables 5 minutes, empreinte effacée dans les 24 heures (purge quotidienne de la tâche planifiée, qui efface aussi les codes expirés) ; journaux techniques effacés au bout de 7 jours (espace Hobby de Render ; **14 jours si l'espace passe en Pro : changer alors la clé `privacy.section.retention.5`** ; un espace Pro journalise aussi l'adresse de chaque requête : lire d'abord la décision du 2026-12-24 dans la fiche 028).
- **Date de mise à jour** : clé `privacy.updatedOn`, changée par le PO à chaque changement du texte (jamais la date de fabrication).

### Connexion avec Google (ticket 013, pas-à-pas du porteur)
Sans les deux variables `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET`, le site marche comme avant : pas de bouton « Continuer avec Google » sur P1, et l'adresse de retour de Google répond « introuvable ». Le même client Google sert pour P1 et, plus tard, pour l'écran C6 du client (ticket 027-g) : rien de plus à créer alors.

Vérifié le 2026-12-23 dans l'aide de Google Cloud (« Manage OAuth Clients », https://support.google.com/cloud/answer/15549257 ; « Manage App Audience », https://support.google.com/cloud/answer/15549945) et dans les règles de marque de Google (https://developers.google.com/identity/branding-guidelines). Les libellés de la console changent souvent : suivre le sens si un nom diffère.

1. **Projet** (ordinateur, 2 minutes) : https://console.cloud.google.com/ avec ton compte Google (celui de ta structure si elle existe), menu du haut « sélecteur de projet » > **New project**, nom `rendo-recette` (un second projet `rendo` servira à la production, au ticket 028).
2. **Écran d'autorisation** : menu **Google Auth Platform** (« APIs & Services » > « OAuth consent screen » sur les anciennes consoles) > **Get started** :
   - **Branding** : nom de l'appli `Rendo`, adresse e-mail d'assistance (la tienne), adresse de contact du développeur (la tienne). Pas de logo pour l'instant (un logo demande une vérification par Google) ;
   - **Audience** : type **External**, statut **Testing** (« en test »). En test, seules les adresses ajoutées dans **Test users** (100 au plus) peuvent se connecter : ajoute la tienne et celles des personnes qui essaient la recette. Google dispense les applis qui ne demandent que le nom et l'adresse (`openid`, `email`, `profile`, notre cas) de la plupart des limites du mode test ;
   - **Data access** : rien à ajouter. Rendo ne demande que `openid`, `email` et `profile` (les trois « non sensibles », demandés d'office) : jamais le numéro ni d'autre donnée.
3. **Client** : **Clients** > **Create client** > type **Web application**, nom `Rendo recette` :
   - **Authorized JavaScript origins** : rien (le site ne parle pas à Google depuis le navigateur) ;
   - **Authorized redirect URIs** : `https://<adresse de la recette>/api/auth/callback/google` (exactement, en HTTPS, sans `/` à la fin ; l'adresse de la recette est dans « Retrouver l'adresse de la recette » ci-dessus). Pour essayer sur ton ordinateur avec `pnpm dev`, ajoute aussi `http://localhost:3000/api/auth/callback/google` ;
   - **Create**. Google affiche l'**identifiant du client** (Client ID) et le **secret du client** (Client secret). **Le secret n'est montré en entier qu'une fois** : copie-le tout de suite dans Render (étape 4), jamais ailleurs (ni dépôt, ni ticket, ni message). Perdu : bouton **Add secret** sur la page du client, puis supprime l'ancien.
4. **Render** : service `rendo-recette` > **Environment** > ajoute `GOOGLE_CLIENT_ID` (l'identifiant) et `GOOGLE_CLIENT_SECRET` (le secret), puis **Save, rebuild, and deploy**.
5. **Essai** (CA7 du ticket 013) : sur l'ordinateur puis sur le téléphone, ouvre `https://<adresse de la recette>/pro/connexion`, touche « Continuer avec Google », choisis ton compte. Première fois : P2 « Votre profil » avec ton nom déjà rempli ; fois suivantes : ton espace. Un changement d'adresse de retour chez Google peut mettre de 5 minutes à quelques heures à prendre effet (`redirect_uri_mismatch` en attendant).

Ce que Rendo garde d'un compte Google : le nom (prérempli sur P2) et l'adresse e-mail. Ni la photo du profil ni les jetons de Google ne sont gardés. Une adresse que Google ne dit pas confirmée est refusée.

**Publication pour tout le monde** (sortir du mode test) : ticket 028, avec le nom de domaine, la page d'accueil et la page « Confidentialité ». Pas-à-pas : « Ouvrir les comptes, dans l'ordre », 4.5 et 4.8.

### Notifications au professionnel (ticket 024)
Une notification arrive sur le téléphone ou l'ordinateur du professionnel quand un client réserve, confirme ou annule. Le site a besoin pour cela d'une **paire de clés** (« clés VAPID » : elles prouvent aux services de notification de Google, Apple, Mozilla et Microsoft que c'est bien notre site qui envoie). Rien à créer chez eux : ni compte ni contrat.

Durée : environ 10 minutes, sur l'ordinateur, puis 5 minutes sur le téléphone. Tu tires toi-même les clés (décision du porteur du 2026-12-19) : une seule commande à coller, rien ne s'affiche.

1. **Tirer les clés** (une seule fois par site ; recette et production ont chacune les leurs).
   1. Crée un dossier **hors du projet** : `Documents\rendo-cles`.
   2. Dans l'Explorateur, ouvre le **dossier du projet** Rendo, clic droit dans le dossier > **« Ouvrir dans le terminal »** (PowerShell).
   3. Copie cette commande (une seule ligne), colle-la par un clic droit, puis Entrée :
      ```powershell
      pnpm --filter @rdv/integrations vapid:keys "$env:USERPROFILE\Documents\rendo-cles"
      ```
   4. Une seule ligne doit s'afficher : « Clés écrites dans … cles-notifications.txt ». Aucune clé n'apparaît à l'écran. Si un texte rouge apparaît, arrête-toi et préviens le chef de projet (sans copier de clé).
   5. Le fichier `cles-notifications.txt` est dans `Documents\rendo-cles` : il contient deux lignes.
2. **Les coller chez Render**, et **nulle part ailleurs** : https://dashboard.render.com > **`rendo-recette`** > **Environment** > **« + Add Environment Variable »**, deux fois. Ouvre `cles-notifications.txt` avec le Bloc-notes et copie seulement ce qui est **après** le signe `=` (sans espace avant ni après) :
   | Nom (à copier tel quel) | Valeur |
   |---|---|
   | `VAPID_PUBLIC_KEY` | la ligne `VAPID_PUBLIC_KEY=…` : ce qui suit le `=` |
   | `VAPID_PRIVATE_KEY` | la ligne `VAPID_PRIVATE_KEY=…` : ce qui suit le `=` |

   Puis **« Save, rebuild, and deploy »** et attendre **« Live »** (5 à 10 minutes).
3. **Supprimer `cles-notifications.txt`** puis vider la corbeille. Ces clés sont **secrètes** : ne les colle jamais dans la conversation avec l'équipe, un e-mail, un message WhatsApp, une capture d'écran ou un document. Si tu as un doute, dis seulement « c'est collé » ou « je n'y arrive pas ».
4. **Vérifier**, sur ton téléphone Android (Chrome, puis l'appli Rendo) : se connecter comme professionnel, ouvrir *Réglages* : la ligne « Notifications » est là. L'ouvrir, toucher « Activer les notifications », accepter : une notification d'essai arrive. Puis faire une réservation de test par ton lien (depuis un autre appareil) : « Nouveau rendez-vous » arrive avec le nom du client et la date. Recommencer une fois **téléphone verrouillé**.
   - **La ligne « Notifications » n'apparaît pas** : une clé est mal collée (un morceau manquant, un espace, ou les deux clés inversées). Recommence l'étape 2 en remplaçant les deux valeurs ; si le fichier est déjà supprimé, refais l'étape 1 pour en tirer de nouvelles.
   - **Aucune notification n'arrive** : vérifie que le mode « Ne pas déranger » est coupé, puis préviens l'équipe.

**Changer de clés** (clé privée montrée par erreur, par exemple collée dans un message) : préviens le chef de projet, puis refaire les étapes 1 à 3 en remplaçant les deux valeurs chez Render. Tous les appareils déjà abonnés cessent de recevoir (le service répond « abonnement inconnu », le site les retire) : chaque professionnel doit rouvrir *Réglages > Notifications* et réactiver.

**Ce que le site garde** (conforme à la page « Confidentialité ») : pour chaque appareil activé, l'adresse fournie par le service de notification et ses deux clés de chiffrement ; 10 appareils au plus par compte ; retirés à la désactivation, à la déconnexion depuis cet appareil, quand le service répond que l'abonnement n'existe plus, et avec le compte. Le texte de chaque notification part chiffré ; le service ne peut pas le lire.

### Modèles WhatsApp (ticket 021-y)
Meta doit accepter chaque modèle avant qu'un message parte. Le dépôt en décrit quatre, en `fr` et `ar`, soit huit versions : `rappel_sur_place`, `rappel_visio`, `annulation_par_le_professionnel`, `code_connexion`. Source unique : `packages/i18n/src/whatsapp-templates.ts`, construit sur les clés `whatsapp.*`. À déposer en recette, puis de nouveau sur le compte de production.

| Commande | Effet | Variables du terminal |
|---|---|---|
| `pnpm --filter @rdv/jobs wa:templates:print` | affiche le JSON des huit versions ; aucun réseau | aucune |
| `pnpm --filter @rdv/jobs wa:hello` | demande un numéro, puis lui envoie `hello_world`, le modèle d'essai de Meta : vérifie le jeton et le numéro d'envoi | `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` |
| `pnpm --filter @rdv/jobs wa:templates:submit` | montre ce qui manque chez Meta, attend « oui », puis dépose | `WHATSAPP_TOKEN`, `WHATSAPP_WABA_ID` |
| `pnpm --filter @rdv/jobs wa:templates:status` | nom, langue, état et motif de refus de chaque version | `WHATSAPP_TOKEN`, `WHATSAPP_WABA_ID` |

Ces commandes se lancent à la main, jamais en CI, et n'ouvrent pas la base.

**Avant `submit`** : le domaine `rendo.ma` est acheté (son adresse est écrite dans les modèles, la changer oblige à les redéposer) et l'arabe est relu par un locuteur natif (ticket 021-z).

**Poser les variables** (PowerShell, à la racine du dépôt). Le jeton se colle à la demande : il ne s'affiche pas et ne reste pas dans l'historique. Ne jamais l'écrire dans la commande elle-même ni dans un fichier.
```powershell
$env:WHATSAPP_TOKEN = (New-Object PSCredential "x", (Read-Host "Jeton" -AsSecureString)).GetNetworkCredential().Password
$env:WHATSAPP_WABA_ID = Read-Host "Identifiant du compte WhatsApp Business"
$env:WHATSAPP_PHONE_NUMBER_ID = Read-Host "Identifiant du numéro d'envoi"
```
Elles disparaissent à la fermeture du terminal. Les commandes ne lisent pas `.env.local`.

**En cas de problème**
- **Échec au milieu d'un dépôt** : relancer `submit`, qui ne redépose pas ce qui est déjà chez Meta.
- **« Son texte ou ses boutons diffèrent de ceux du dépôt »** : `submit` le signale sans rien changer. Corriger le modèle chez Meta, à l'identique de `print`.
- **Modèle refusé** : `submit` ne le redépose pas non plus. Lire le motif avec `status`, puis le corriger ou le supprimer chez Meta. Un texte corrigé l'est aussi dans les clés `whatsapp.*`. Le nom d'un modèle **accepté** puis supprimé est bloqué 30 jours.
- **`wa:hello` : destinataire hors de la liste autorisée** : avec le numéro de test, ajouter d'abord le téléphone aux destinataires chez Meta.

### Passer la recette en payant (juste avant l'étape 5)
Fait au ticket 021-z, première PR (« Préparer la recette » dans sa fiche) ; le devops modifie `render.yaml`, le porteur valide la dépense :
- **tâche planifiée et `BETTER_AUTH_SECRET`** : BUG-022 corrigé (`docs/tickets/BUG-022-tache-planifiee-sans-cle-empreinte.md`) ; le bloc `rendo-recette-jobs` doit garder `BETTER_AUTH_SECRET` (reprise du site par `fromService`) : absente ou vide, la tâche refuse de démarrer, nomme la variable dans son journal et sort en erreur (code 1), sans rien envoyer ni effacer ;
- site : `plan: 0.5c-512mb` (7 $/mois, ne s'endort plus) ; base : `plan: 0.1c-256mb` (6 $/mois, sauvegardée, sans expiration) ;
- migrations et jeu de démonstration déplacés dans `preDeployCommand`, lancés **sans pnpm** (celui de Render y est refusé ; commande exacte dans la fiche 021-z, avec `NODE_ENV` vidée pour le seul jeu de démonstration, qui refuse sinon de se charger ; **à ne jamais reprendre en production**) ;
- ajout de la tâche planifiée des rappels (`apps/jobs`, toutes les 5 minutes, ≈ 0,00016 $ la minute de calcul, 1 $/mois minimum) : bloc en commentaire `rendo-recette-jobs` de `render.yaml`, écrit au ticket 021-c, à activer (retirer les « # ») ; il lance `node scripts/run-job.mjs scheduled` avec `DATABASE_URL`, `BETTER_AUTH_SECRET` (celle du site), `WHATSAPP_MODE=fake` (messages écrits dans le journal de la tâche, numéro masqué : « [WhatsApp factice] modèle … ») et les deux clés de Meta à saisir au ticket 021-z ;
- **purge quotidienne** des liens personnels expirés (ticket 021-b) et des compteurs de limitation de débit (ticket 008) : pas de tâche planifiée à part (décision de l'architecte du 2026-12-16) ; la tâche unique (ticket 021-c, bloc `rendo-recette-jobs`) lance aussi `daily-purge` à chaque passage de l'heure de 03:00 GMT, sans dépense de plus. En local : `pnpm --filter @rdv/jobs job:scheduled` (un passage), `job:reminders` (envoi seul), `job:purge` (purge seule) ;
- **la migration `lastAttemptAt`** (ticket 021-c) est appliquée par `db:deploy` comme les autres ;
- **la base existante change d'offre, on ne la recrée pas** (tranché le 2026-12-24) : `plan: 0.1c-256mb` sur `rendo-recette-db`, appliqué par le *Manual sync*. Render permet ce passage avant l'expiration (30 jours après la création) et pendant les 14 jours de grâce (https://render.com/docs/free, lu le 2026-12-24). La page ne dit pas noir sur blanc que les données sont gardées, ni que le passage marche par le Blueprint **[non vérifié]** : s'il est refusé, le faire depuis l'écran de la base (*Upgrade*), puis resynchroniser. **Base déjà supprimée** : en recréer une payante, avec `diskSizeGB` écrit dans le fichier ; les données d'essai sont perdues.

**Coût** (prix du 2026-12-24) : 7 $ + 6 $ + 1 $ = **14 $ par mois**, plus le disque de la base à 0,30 $ le Go : la base existante garde le sien (1 Go en gratuit) ; **recréée sans `diskSizeGB`, elle en prendrait 15 (4,50 $)**, et un disque ne se réduit jamais. La production s'y ajoute (15,50 $).

**Ordre**
1. Couper *Auto Sync*, puis remettre le Blueprint de la recette sur `develop` (constat plus haut), sinon le bloc de la tâche n'arrive jamais chez Render.
2. PR du devops sur `render.yaml` : offres, `preDeployCommand`, bloc de la tâche (`plan: 0.5c-512mb`, comme en production).
3. Après la fusion, **Manual sync** : relire les changements et les prix, puis valider. **C'est l'accord de dépense.** Si *Auto Sync* était resté actif, la fusion seule l'aurait valu. Le remettre sur *Yes* ensuite.
4. `WHATSAPP_TOKEN` et `WHATSAPP_PHONE_NUMBER_ID` ne sont **pas demandés** pour une tâche ajoutée à un Blueprint existant : saisis-les dans son onglet *Environment*, puis déploie-la (rien à saisir tant que `WHATSAPP_MODE` vaut `fake`).
5. **Vérifier** : page **Runs** de `rendo-recette-jobs`, un passage réussi toutes les 5 minutes (**Trigger Run** pour en lancer un). La base est coupée quelques minutes pendant le changement d'offre.
6. **Fuseau de la base (BUG-044)** : même contrôle `SHOW TimeZone` qu'en production (chapitre 4.6). Cette base a servi avant la correction : si la réponse n'est pas UTC, ses heures sont décalées.

**Retour en arrière**
- **Tâche** : la retirer de `render.yaml` ne la supprime pas. Retirer le bloc, synchroniser, **puis supprimer le service** dans son écran *Settings*. Les rappels et les effacements de comptes s'arrêtent.
- **Site et base** : retour à l'offre gratuite non décrit dans la documentation lue **[non vérifié]**. Au pire, recréer une base gratuite, **en perdant les données**.

Sources lues le 2026-12-24 : https://render.com/docs/compute-plans, https://render.com/docs/cronjobs, https://render.com/docs/blueprint-spec, https://render.com/docs/postgresql-creating-connecting.

## Production (Render) : plan prêt, rien n'est créé
Fichier : `render.production.yaml` (ticket 028-b). Il décrit le site `rendo`, la tâche planifiée `rendo-jobs` et la base `rendo-db`, à Francfort, déployés depuis `main` seulement. **Il ne crée rien et ne coûte rien** tant que le porteur n'a pas créé le Blueprint qui le désigne (ticket 028).

| Élément | Offre | Prix par mois (2026-12-24) |
|---|---|---|
| Site `rendo` | `0.5c-512mb` | 7 $ |
| Base `rendo-db` | `0.1c-256mb` + 5 Go de disque | 6 $ + 1,50 $ |
| Tâche planifiée `rendo-jobs` | `0.5c-512mb` | 1 $ (minimum) |
| **Total** | | **15,50 $** |

Sources, dépassements possibles et raisons : en tête du fichier. L'espace Render reste en offre **Hobby** (en Pro, l'URL de chaque requête est journalisée, donc les jetons des liens personnels).

**À savoir pour le jour de la création (action du porteur, ticket 028)**
- `render.production.yaml` doit d'abord être sur `main`, donc après une première version livrée. Dans l'écran du Blueprint : *Branch* = `main`, *Blueprint Path* = `render.production.yaml`. Vérifier les trois lignes et les prix : **« Deploy Blueprint » vaut accord de dépense**.
- Render demande les réglages `sync: false` **une seule fois**, à ce moment-là. Un réglage oublié, ou ajouté plus tard au fichier, se saisit dans l'onglet *Environment* du service.
- `WHATSAPP_TOKEN` et `WHATSAPP_PHONE_NUMBER_ID` se saisissent **deux fois** (site et tâche), avec les mêmes valeurs ; pareil quand le jeton change.
- S'il manque un réglage obligatoire, le site ne se construit pas et le journal donne les noms à corriger (garde du ticket 028-a).
- Le nom de domaine n'est pas dans le fichier : il se relie au ticket 028.
- Pas-à-pas complet, avec les valeurs à préparer avant : « Ouvrir les comptes, dans l'ordre », chapitre 4.

**À chaque version** : la fusion dans `main` déploie. Les migrations passent après la construction du site et avant la bascule (`preDeployCommand`) ; si elles échouent, l'ancienne version du site reste en ligne. **La tâche planifiée se déploie à part, sans attendre les migrations** : elle peut tourner un moment avec le nouveau code sur l'ancien schéma, ou y rester si la migration échoue. Une migration doit donc rester compatible avec l'ancien et le nouveau code. Si le déploiement du site échoue, regarder aussi les passages de `rendo-jobs`.

**Sauvegardes** : la base payante est sauvegardée en continu ; en espace Hobby, on peut revenir à n'importe quel moment des **3 derniers jours** (https://render.com/docs/postgresql-backups, lu le 2026-12-24). Pas d'agrandissement automatique du disque : une base pleine est **suspendue** par Render, donc surveiller l'espace utilisé.

Test qui protège le fichier : `pnpm exec vitest run tests/render-production-blueprint.test.ts`. Un réglage ajouté à une garde du 028-a doit l'être aussi au plan, et inversement.

## Ouvrir les comptes, dans l'ordre (ticket 028-c)
Tout ce que tu fais toi-même, de la recette à la production. Documentation des fournisseurs lue le **2026-12-24** ; les adresses sont en fin de chapitre. **[non vérifié]** = pas trouvé ou pas lisible dans une source officielle. Si tu ouvres les comptes plusieurs semaines plus tard, fais relire le chapitre concerné : les consoles changent.

Partout : une clé va de la console du fournisseur à Render (*Environment*) ou à ton terminal, jamais dans le dépôt, un ticket ou un message.

### Vue d'ensemble

| Ordre | Compte ou action | Débloque | Coût | Délai annoncé |
|---|---|---|---|---|
| 1 | Resend, recette | 012 | 0 $ : 100 e-mails par jour, 3 000 par mois [R1] | aucun |
| 2 | **Domaine `rendo.ma`** : point de non-retour, à acheter **avant** le dépôt des modèles (4.1) | 021-z, 028 | 34,99 $ la première année, puis 39,99 $ par an (relevé chez Hostinger le 2026-12-14, décision 27) | **[non vérifié]** |
| 3 | Recette en payant : **dépense** (« Passer la recette en payant », plus haut) | 021-z, 022-z | 14 $ par mois, plus le disque de la base (0,30 $ le Go) | aucun |
| 4 | Meta, recette | 021-z, 027-z, 040-z | numéro de test : gratuité des messages **[non vérifié]** | modèles : jusqu'à 24 h [M9] |
| 5 | LiveKit, recette (projet déjà ouvert) | 022-z | 0 $ : 5 000 minutes-participant et 50 Go par mois [L3] | aucun |
| 6 | Google Play (console) | 026 | 25 $ une fois | voir `docs/play-store/pas-a-pas.md` |
| 7 | Valeurs de production : Resend, Meta, LiveKit, Google | 028 | Meta : ≈ 0,023 $ par message utilitaire ou d'authentification au Maroc (chiffre d'un intermédiaire, ADR 004 ; grille de Meta non lue) | domaine Resend : souvent 15 min, jusqu'à 72 h [R4] ; entreprise Meta : jusqu'à 14 jours ouvrés [M12] ; marque Google : quelques minutes, 2 à 3 jours ouvrés si revue manuelle [G3] |
| 8 | Blueprint de production : **dépense** | 028 | 15,50 $ par mois, en plus de la recette | aucun |

La **vérification d'entreprise Meta** est le délai le plus long : lance-la dès que le portefeuille existe (chapitre 2), sans attendre la production.

### 1. Resend, recette (ticket 012, 10 minutes)
1. https://resend.com > crée le compte **avec l'adresse qui recevra les essais** : sans domaine vérifié, Resend n'envoie qu'à l'adresse du titulaire [R3].
2. **API Keys > Create API Key** : nom `rendo-recette`, permission **Sending access**. La clé ne s'affiche qu'une fois [R2].
3. Render > `rendo-recette` > **Environment** :

   | Nom | Valeur |
   |---|---|
   | `RESEND_API_KEY` | la clé |
   | `EMAIL_FROM` | `Rendo <onboarding@resend.dev>` |
   | `EMAIL_MODE` | `real` |

   Puis **Save, rebuild, and deploy**.
4. **Vérifier** : `https://<adresse>/pro/connexion`, avec l'adresse du compte Resend : le code arrive dans ta boîte.

**Effet à connaître** : avec `EMAIL_MODE=real`, les codes ne s'écrivent plus dans le journal et aucune autre adresse ne reçoit le sien. Pour essayer avec d'autres adresses avant d'avoir le domaine : `EMAIL_MODE=fake`.

**Si rien n'arrive** : *Logs* de Render, ligne `[e-mail] envoi impossible à …`.

| Motif | Cause |
|---|---|
| `SANDBOX_RECIPIENT` | destinataire différent du titulaire, sans domaine vérifié |
| `QUOTA` | quota du jour ou du mois atteint |
| `REJECTED` | envoi refusé : vérifier la clé et `EMAIL_FROM` |
| `UNAVAILABLE` | Resend ne répond pas : réessayer |

Sources : [R1] https://resend.com/pricing et https://resend.com/docs/knowledge-base/account-quotas-and-limits ; [R2] https://resend.com/docs/create-an-api-key ; [R3] https://resend.com/docs/knowledge-base/403-error-resend-dev-domain ; [R4] https://resend.com/docs/add-a-domain.

### 2. Meta, recette (tickets 021-z, 027-z, 040-z)
**Avant de commencer**
- `rendo.ma` est acheté. Les modèles contiennent `https://rendo.ma` en toutes lettres : changer d'adresse oblige à tout redéposer.
- La recette est en payant : sans tâche planifiée, aucun rappel ne part.
- L'arabe des modèles est relu par un locuteur natif (021-z).
- **Le BUG-031 est en ligne sur la recette** avant de passer `WHATSAPP_MODE` à `real`.

#### 2.0 Relier `rendo.ma` à la recette, le temps des essais
Les liens des messages ouvrent `https://rendo.ma`. Le domaine mène donc à la recette, du 021-z jusqu'à la bascule vers la production (4.7). Non essayé.
1. **Retire d'abord `STAGING_MANAGE_LINK_VISIBLE`** de `rendo-recette` : cet interrupteur n'a pas sa place derrière le vrai domaine.
2. `rendo-recette` > **Settings > Custom Domains** : ajoute `rendo.ma`, puis les DNS du 4.7, points 2 et 3, avec l'adresse `.onrender.com` de la **recette**.
3. **Ne pose ni `SITE_URL` ni `BETTER_AUTH_URL`** sur la recette.
4. **Vérifier** : `https://rendo.ma/api/health` répond `{"status":"ok"}`.

Pour tout le reste (connexion, agenda, réservation, webhooks), garde l'adresse `.onrender.com` : une connexion ne vaut que pour une adresse. La recette reste cachée aux moteurs de recherche, mais toute personne qui tape `rendo.ma` la voit : ne donne pas l'adresse avant la production.

#### 2.1 Appli, portefeuille, numéro de test [M1]
1. https://developers.facebook.com/apps > **Create App**. Nom sans « WhatsApp » ni « FB », par exemple `Rendo recette` ; ton e-mail.
2. Cas d'usage **Connect with customers through WhatsApp**, puis choisis ou crée ton portefeuille d'entreprise > **Create app**.
3. **Start using the API** > page **API Setup**. Meta crée un numéro de test. Relève :
   - *Phone number ID* du numéro de test : c'est `WHATSAPP_PHONE_NUMBER_ID` ;
   - l'identifiant du compte : c'est `WHATSAPP_WABA_ID`. Il peut s'appeler *Messaging account ID* : l'ancien WABA ID désigne maintenant le *Messaging account* [M2].
4. Même page, champ **To** : ajoute ton téléphone et confirme par le code reçu. Limite de 5 destinataires : lue seulement dans une page destinée aux partenaires, **[non vérifié]** pour ce numéro.

Le jeton affiché sur cette page est temporaire : ne le mets pas dans Render.

#### 2.2 Utilisateur système et jeton [M3]
1. https://business.facebook.com/settings > **System users > Add** : nom `rendo-recette`, rôle **Employee**.
2. **Assign assets**, un par un (rien n'est hérité) :
   - l'appli : *Manage app* ;
   - le compte WhatsApp : *Manage WhatsApp Business accounts* ;
   - le *Messaging account*, s'il apparaît à part.
3. **Generate token** > l'appli > durée > permissions `whatsapp_business_messaging` et `whatsapp_business_management`. La documentation cite aussi `business_management`, notée facultative ailleurs [M4] : ne l'ajoute que si une commande échoue sans elle.

**Durée du jeton** : Meta conseille 60 jours pour des essais. Un jeton sans expiration existe [M5], mais certains comptes n'y ont pas droit ; le libellé exact de l'option est **[non vérifié]**. Avec 60 jours, note l'échéance : à expiration, plus aucun rappel ni code ne part.

#### 2.3 Essai et dépôt des modèles
Pose les trois variables dans ton terminal (« Modèles WhatsApp », plus haut), puis, **dans cet ordre** :
```powershell
pnpm --filter @rdv/jobs wa:hello
pnpm --filter @rdv/jobs wa:templates:print
pnpm --filter @rdv/jobs wa:templates:submit
pnpm --filter @rdv/jobs wa:templates:status
```
`wa:hello` doit faire arriver un message sur ton téléphone. Relis la sortie de `print` avant `submit`. Relance `status` jusqu'à ce que les huit versions soient acceptées : jusqu'à 24 h [M9].

#### 2.4 Réglages Render
1. **`WHATSAPP_APP_SECRET`** : tableau de bord de l'appli > **App settings > Basic** > *App secret* [M6].
2. **`WHATSAPP_VERIFY_TOKEN`** : une valeur que tu inventes. Celle-ci va droit dans le presse-papiers :
   ```powershell
   $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); -join ($b | ForEach-Object { $_.ToString("x2") }) | Set-Clipboard
   ```
3. Saisis les réglages. **`WHATSAPP_TOKEN` et `WHATSAPP_PHONE_NUMBER_ID` se saisissent deux fois, sur le site et sur la tâche planifiée, avec les mêmes valeurs** :

   | Réglage | Site `rendo-recette` | Tâche `rendo-recette-jobs` |
   |---|---|---|
   | `WHATSAPP_TOKEN` | oui | **oui** |
   | `WHATSAPP_PHONE_NUMBER_ID` | oui | **oui** |
   | `WHATSAPP_APP_SECRET` | oui | non |
   | `WHATSAPP_VERIFY_TOKEN` | oui | non |

   Laisse `WHATSAPP_MODE` à `fake` pour l'instant. Déploie le site.

#### 2.5 Webhook [M7]
1. Appli > **Use cases > Customize > Configuration** :
   - **Callback URL** : `https://<adresse de la recette>/api/webhooks/whatsapp` ;
   - **Verify token** : la valeur de `WHATSAPP_VERIFY_TOKEN` ;
   - **Verify and save**. Un refus : valeur différente, ou site pas encore redéployé (il répond 403).
2. Abonne-toi au champ **`messages`**, et à lui seul, puis clique sur **Test**. Une réponse 401 vient d'un `WHATSAPP_APP_SECRET` faux.
3. Abonne l'appli au compte [M8]. Dans le terminal du 2.3 :
   ```powershell
   $u = "https://graph.facebook.com/v27.0/$env:WHATSAPP_WABA_ID/subscribed_apps"
   $h = @{ Authorization = "Bearer $env:WHATSAPP_TOKEN" }
   Invoke-RestMethod -Method Post -Uri $u -Headers $h
   Invoke-RestMethod -Uri $u -Headers $h | ConvertTo-Json -Depth 5
   ```
   La seconde réponse doit nommer ton appli.
4. **Mode Live** : en mode Dev, Meta prévient que certains webhooks ne partent pas [M7]. Si le bouton « Je confirme » ne remonte pas alors que le test du point 2 passe, l'appli doit passer en Live [M10]. À préparer dans **App settings > Basic** [M6] : icône (512 à 1 024 px, 5 Mo au plus), catégorie, confidentialité (`/confidentialite`) et suppression des données (`/suppression-compte`). Une **Terms of Service URL** y est dite obligatoire, alors que la page du cas d'usage WhatsApp ne la cite pas [M4] : l'écran de publication tranchera. **Rendo n'a pas cette page** (voir « Points à trancher »).

#### 2.6 Passer en réel
1. **Tâche** : `WHATSAPP_MODE` est écrit dans `render.yaml` ; une valeur changée à la main serait écrasée à la synchronisation. Le passage à `real` se fait donc par PR (la seconde du 021-z) ; `VIDEO_VISIBLE` passe à `true` de la même façon au 022-z.
2. **Site** : `WHATSAPP_MODE=real` et `REMINDERS_VISIBLE=true`, ensemble. `CLIENT_ACCOUNT_VISIBLE` (027-z) et `PRO_WHATSAPP_LOGIN_VISIBLE` (040-z) viennent après : ils envoient de vrais codes.
3. **La tâche ne prend une variable changée qu'à son prochain déploiement réussi** [N4] : déploie-la après chaque saisie.
4. **Vérifier** : réservation avec un numéro déclaré, rappel reçu, « Je confirme » visible dans l'agenda. Les passages sont dans la page **Runs** de la tâche.

Les liens des messages ouvrent `https://rendo.ma`, relié à la recette au 2.0.

Sources, préfixe `https://developers.facebook.com/documentation/business-messaging/whatsapp/` : [M1] `get-started` ; [M2] `whatsapp-business-accounts` ; [M3] `access-tokens` ; [M7] `webhooks/create-webhook-endpoint` et `webhooks/overview` ; [M8] `solution-providers/manage-webhooks` ; [M9] `templates/template-review` (par recherche) ; [M11] `business-phone-numbers/phone-numbers`, `business-phone-numbers/registration`, `messaging-limits`, `display-names`, `pricing`. Autres : [M4] https://developers.facebook.com/documentation/development/create-an-app/whatsapp-use-case ; [M5] https://developers.facebook.com/docs/business-management-apis/system-users/install-apps-and-generate-tokens ; [M6] https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/basic-settings ; [M10] https://developers.facebook.com/documentation/development/build-and-test/app-modes ; [M12] https://www.facebook.com/business/help/2058515294227817 (page illisible sans navigateur, délai lu par recherche seulement).

### 3. LiveKit, recette (ticket 022-z, 5 minutes)
Le projet et les trois clés sont déjà posés. Reste le webhook, qui compte les minutes [L1].
1. https://cloud.livekit.io > le projet > **Settings > Webhooks > Create new webhook** :
   - URL : `https://<adresse de la recette>/api/webhooks/livekit` ;
   - **Signing API key** : **la même clé que `LIVEKIT_API_KEY`**. Avec une autre, le site refuse chaque appel.
2. **Vérifier** : **Actions > Send a test event**, puis les *Logs* de Render.

**Enregistrement** : rien à régler. LiveKit n'enregistre que si un *Egress* est lancé ; le code n'en lance aucun et ses jetons l'interdisent (`roomRecord: false`, `recorder: false`).

**Quota gratuit** : un plafond dur. Au-delà, les nouvelles visios échouent. Il est **partagé entre tous tes projets gratuits**, donc entre recette et production [L3].

Sources : [L1] https://docs.livekit.io/intro/basics/rooms-participants-tracks/webhooks-events/ ; [L2] https://docs.livekit.io/deploy/admin/regions/data-residency et https://docs.livekit.io/deploy/admin/regions/region-pinning ; [L3] https://docs.livekit.io/deploy/admin/quotas-and-limits.

### 4. Production (ticket 028)
**Pourquoi les clés passent avant le Blueprint** : Render ne demande les réglages `sync: false` qu'une fois, à la création, et le site refuse de se construire s'il en manque un. Prépare donc toutes les valeurs, puis crée le Blueprint, puis branche ce qui exige un site en ligne.

#### 4.1 Domaine
Achète `rendo.ma` chez un prestataire agréé par l'ANRT, qui gère le `.ma` (liste depuis https://www.anrt.ma/missions/domaine-ma), avec le renouvellement automatique et la main sur les enregistrements DNS. Pièces demandées et délai : **[non vérifié]**, à demander au prestataire. Le domaine se relie d'abord à la recette (2.0), puis au site de production (4.7).

#### 4.2 Resend : domaine vérifié [R4]
1. **Domains > Add Domain** : `rendo.ma`, région **Ireland (`eu-west-1`)**. La région ne concerne que l'envoi : les données du compte restent aux États-Unis [R5]. En changer oblige à recréer le domaine.
2. Recopie les lignes de l'onglet **Records** chez ton prestataire DNS, telles quelles, puis attends **Verified** (**Restart verification** au besoin). Ajoute ensuite l'enregistrement DMARC proposé.
3. Nouvelle clé `rendo-production` : **Sending access**, limitée au domaine `rendo.ma`.
4. `EMAIL_FROM` : `Rendo <nom@rendo.ma>`. La garde refuse toute adresse hors de `rendo.ma` ou de ses sous-domaines ; l'adresse doit être sur le domaine **exact** vérifié chez Resend.

100 e-mails par jour en gratuit ; 20 $ par mois pour 50 000 [R1]. Resend n'est pas la boîte qui recevra `contact@rendo.ma` : prévois-la chez ton prestataire.

[R5] https://resend.com/docs/dashboard/domains/regions

#### 4.3 Meta : entreprise, numéro, modèles [M11]
1. **Vérification de l'entreprise** : **Security Center > Start verification**, par un administrateur du portefeuille [M12]. Sans elle : 250 destinataires par 24 h et 2 numéros au plus. Avec elle : 2 000 destinataires, sous réserve de l'analyse de qualité de Meta.
2. **Seconde appli** `Rendo`, dans le même portefeuille : une appli n'a qu'une *Callback URL* par défaut et qu'un *App secret*. Refais 2.1 et 2.2 avec un utilisateur système `rendo-production`, et relève l'*App secret* de cette appli (2.4, point 1).
3. **Numéro dédié** : à toi, capable de recevoir un SMS ou un appel, et **absent de WhatsApp**. S'il y est déjà, supprime d'abord ce compte WhatsApp. Ajoute-le depuis **API Setup** ou WhatsApp Manager. Relève **son** *Phone number ID* et l'identifiant du compte WhatsApp qui le contient, **pas ceux du numéro de test** : ce sont `WHATSAPP_PHONE_NUMBER_ID` et `WHATSAPP_WABA_ID` de production. Si ce compte n'est pas encore attribué à `rendo-production`, fais-le (2.2, point 2).
4. **Enregistre le numéro**, seulement par l'API. Pose d'abord les variables de production (« Modèles WhatsApp »). Le PIN à 6 chiffres, que tu choisis, va dans ton gestionnaire de mots de passe :
   ```powershell
   $pin = Read-Host "PIN a 6 chiffres"
   $corps = @{ messaging_product = "whatsapp"; pin = $pin } | ConvertTo-Json
   Invoke-RestMethod -Method Post -Uri "https://graph.facebook.com/v27.0/$env:WHATSAPP_PHONE_NUMBER_ID/register" -Headers @{ Authorization = "Bearer $env:WHATSAPP_TOKEN" } -ContentType "application/json" -Body $corps
   ```
   Le numéro passe à **Connected**. 10 essais au plus par 72 h.
5. **Nom affiché** « Rendo » : WhatsApp Manager > **Account tools > Phone numbers** > le numéro > **Profile > Display name**. Aucun délai annoncé. Après une modification acceptée, refais le point 4 sous 14 jours.
6. **Moyen de paiement** : https://business.facebook.com/latest/billing_hub/. Les messages sont facturés à la livraison.
7. **Modèles** : refais le 2.3 avec les variables de production. `hello_world` peut être réservé aux numéros de test de Meta **[non vérifié]** : un refus de `wa:hello` ici ne prouve pas que le jeton est faux ; continue avec `print`, `submit` et `status`. Les accords de la recette ne se reportent pas sur un autre compte.

#### 4.4 LiveKit : projet de production [L2]
1. **Nouveau projet** `rendo`, région de données **European Union (Frankfurt)**. **Non modifiable ensuite**.
2. Crée une clé d'API et relève `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`. `LIVEKIT_URL` commence par `wss://`, sans espace autour : la garde refuse toute autre forme.

Cette région couvre les données du projet, pas le trajet de l'image et du son, qui peut passer hors d'Europe sans y être stocké. Le bloquer demande l'offre Scale (500 $ par mois, prix du 2026-12-14).

#### 4.5 Google : client de production
1. Refais les étapes 1 à 3 de « Connexion avec Google » dans un second projet `rendo`, avec l'URI `https://rendo.ma/api/auth/callback/google`.
2. **Branding** [G2] : domaine autorisé `rendo.ma`, page d'accueil `https://rendo.ma`, confidentialité `https://rendo.ma/confidentialite`. Cette aide exige aussi un lien vers des conditions d'utilisation pour une appli publiée ; la page de vérification de la marque le dit facultatif [G3] (voir « Points à trancher »).

La publication attend le site en ligne (4.8).

#### 4.6 Blueprint de production : dépense
**Avant** : `render.production.yaml` est sur `main`, donc après une première version livrée ; le disque de 5 Go est confirmé au 028 ; les clés de notification de production sont tirées (« Notifications au professionnel », étape 1).

Render > **New > Blueprint** > le dépôt > *Branch* `main`, *Blueprint Path* `render.production.yaml` [N1]. Aie sous la main :

| Réglages demandés | Vient de |
|---|---|
| `RESEND_API_KEY`, `EMAIL_FROM` | 4.2 |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` (**site et tâche `rendo-jobs`**) | 4.3 |
| `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` (nouvelle valeur, commande du 2.4) | 4.3 |
| `LIVEKIT_URL` (en `wss://`), `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | 4.4 |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (les deux ou aucune) | 4.5 |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (les deux ou aucune) | clés de production, pas celles de la recette |
| `PRIVACY_CONTROLLER_NAME`, `CONTACT_EMAIL` | tes informations publiques |
| `CNDP_RECEIPT` | quand tu l'as |
| `ANDROID_CERT_SHA256` | 4.9 |
| `EMAIL_FROM`, `RESEND_API_KEY`, `CONTACT_EMAIL` sur la tâche `rendo-jobs` | mêmes valeurs que sur le site |
| `SUBSCRIPTION_…` (site et tâche), `ADMIN_EMAIL`, `ADMIN_SETUP_ALLOWED` | **à laisser vides ce jour-là** : ticket 059-z |

**`CNDP_RECEIPT`, `ANDROID_CERT_SHA256`, les `SUBSCRIPTION_…` et les `ADMIN_…` peuvent manquer ce jour-là** : laisse-les vides, le site l'accepte. Que l'écran de Render l'accepte aussi n'est pas documenté **[non vérifié]**. S'il refuse, saisis un tiret (`-`) dans ces champs seulement : le site l'écarte (ligne du récépissé masquée, appli Android pas encore reconnue, abonnement et administration fermés, avertissement au journal). Après la création, supprime ces réglages dans *Environment*, ou remplace-les par la vraie valeur ; **un tiret oublié dans les consignes de paiement compterait comme un texte**. Jamais de tiret dans les autres champs.

`BETTER_AUTH_SECRET` n'est pas demandée : Render la tire au hasard. Si tu la remplaces un jour à la main, 32 caractères au moins, sinon le site refuse de démarrer.

Contrôle les trois lignes et les prix, puis **Deploy Blueprint** : **la dépense commence ici**, même si la construction du site échoue ensuite. Dans ce cas, le journal nomme les réglages à corriger dans *Environment*.

**Vérifier** : `https://<adresse Render du site>/api/health` répond `{"status":"ok"}`, et un passage de `rendo-jobs` est réussi dans **Runs**.

**Fuseau de la base (BUG-044), avant d'ouvrir le site** : `SHOW TimeZone;` doit répondre `UTC` ou `Etc/UTC`. À lancer avec `psql` et l'adresse de la base, **pas depuis le code du site**, qui impose UTC à ses propres connexions et répondrait toujours `UTC`. La base `rendo-db` est fermée à Internet : passer par le **Shell** du service `rendo` (`psql "$DATABASE_URL" -c "SHOW TimeZone"`) ; la présence de `psql` à cet endroit est **[non vérifiée]**.
- Autre réponse sur une base neuve : le site reste juste, mais corriger le réglage (`ALTER DATABASE … SET TimeZone TO 'UTC'`) avant qu'un autre outil n'y écrive.
- Autre réponse sur une base qui a servi **avant** la correction du BUG-044 : les heures déjà rangées sont décalées. S'arrêter et prévenir le chef de projet.

#### 4.7 DNS du site [N2]
**Si le domaine est encore relié à la recette (2.0)** : une fois la vérification du 4.6 réussie, retire `rendo.ma` et `www.rendo.ma` des *Custom Domains* de `rendo-recette`, **avant** le point 1. Un domaine encore attaché à un service est refusé sur un autre ; ne supprime jamais un service sans en avoir retiré le domaine (forum de Render : https://community.render.com/t/domains-blocked-by-deleted-service/2751). Prévois une coupure, le temps du nouveau certificat. Les liens déjà envoyés par la recette ne marchent plus ensuite. Sur ton téléphone et ton ordinateur, efface les données du site `rendo.ma` gardées par le navigateur.

1. Service `rendo` > **Settings > Custom Domains > Add Custom Domain** : `rendo.ma`. Render ajoute `www.rendo.ma` et le redirige.
2. Chez le prestataire DNS :
   - racine : `ALIAS` ou `ANAME` vers l'adresse `.onrender.com` du service, sinon `A` vers `216.24.57.1` ;
   - `www` : `CNAME` vers la même adresse ;
   - supprime les `AAAA`. Garde les lignes de Resend.
3. **Verify** ; le certificat HTTPS est automatique.
4. **Vérifier** : `https://rendo.ma/api/health`, et `https://www.rendo.ma` qui renvoie vers la racine.

#### 4.8 Ce qui attend le site en ligne
- **Meta** : 2.5 sur l'appli `Rendo`, avec `https://rendo.ma/api/webhooks/whatsapp` et l'abonnement au compte de production. Appli en mode Live.
- **LiveKit** : chapitre 3 sur le projet `rendo`, avec `https://rendo.ma/api/webhooks/livekit`.
- **Google** : prouve que `rendo.ma` est à toi dans Search Console, puis **Verify Branding**, puis **Publish branding** sous 7 jours [G2, G3]. Dans **Audience**, **Publish app** : le statut devient *In production* [G1].
- **Essai complet** : code e-mail, code WhatsApp, Google, réservation, rappel, réponse par bouton, visio à deux.

#### 4.9 Appli Android
1. GitHub > variable `ANDROID_SITE_HOST` : `rendo.ma`, puis refabrique l'appli avec une version plus haute.
2. Service `rendo` : `ANDROID_CERT_SHA256` = ton empreinte **plus les trois de Google**, obtenues au test interne (`docs/play-store/pas-a-pas.md`, partie 3). `https://rendo.ma/.well-known/assetlinks.json` doit en montrer quatre.

#### 4.10 Alerte de panne [N3]
Render > **Integrations > Notifications** : destination **Email**, **Only failure notifications**. Tu es prévenu d'un déploiement raté, d'un passage de tâche en échec ou d'un site dont `/api/health` ne répond plus. Contrôle que `rendo` et `rendo-jobs` suivent ce réglage (**Settings > Notifications** du service). **Une base presque pleine n'est pas dans cette liste** : regarde son disque de temps en temps.

Sources Google : [G1] https://support.google.com/cloud/answer/15549945 ; [G2] https://support.google.com/cloud/answer/15549049 ; [G3] https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification. Render : [N1] https://render.com/docs/infrastructure-as-code ; [N2] https://render.com/docs/custom-domains et https://render.com/docs/configure-other-dns ; [N3] https://render.com/docs/notifications ; [N4] https://render.com/docs/cronjobs.

### 5. Droits et révocation de chaque clé
Une clé montrée par erreur se remplace : créer la nouvelle, la poser, déployer, vérifier, puis supprimer l'ancienne. Recette et production ont chacune les leurs.

| Clé | Droits minimaux | Révoquer |
|---|---|---|
| `RESEND_API_KEY` | *Sending access*, limitée au domaine en production | API Keys > **More options > Remove API key**, effet immédiat |
| `WHATSAPP_TOKEN` | utilisateur système *Employee*, `whatsapp_business_messaging` et `whatsapp_business_management` | **Revoke tokens** sur l'utilisateur système : coupe **tous** ses jetons. Reposer le nouveau **sur le site et sur la tâche** |
| `WHATSAPP_APP_SECRET` | sans réglage de droits | App settings > Basic : le réinitialiser, puis le reposer aussitôt (les webhooks sont refusés entre-temps) |
| `WHATSAPP_VERIFY_TOKEN` | sert seulement à déclarer le webhook | nouvelle valeur dans Render, puis dans *Configuration* |
| `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | une paire par projet | la supprimer dans les réglages du projet (chemin exact **[non vérifié]**), et changer aussi la *Signing API key* du webhook |
| `GOOGLE_CLIENT_SECRET` | `openid`, `email`, `profile` seulement | **Add secret** sur le client, puis désactiver et supprimer l'ancien |
| `VAPID_PRIVATE_KEY` | une paire par site | « Changer de clés », dans « Notifications au professionnel » |

## Essayer la visio en recette
Écrit le 2026-12-17, d'après le code de `develop` (commit 83a67d8) et la configuration de la recette gratuite. Mis à jour par le ticket 044 (lien du client depuis la page « réservé »). Le porteur a posé le même jour sur `rendo-recette` : `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` (projet LiveKit Cloud gratuit), `LIVEKIT_MODE=real` et `VIDEO_VISIBLE=true`.

### À lire avant : ce qui marche et ce qui ne marche pas en recette gratuite
| Sujet | En recette gratuite aujourd'hui |
|---|---|
| Créer ton compte professionnel | **Oui**, mais le code n'arrive **pas** dans ta boîte e-mail : l'envoi réel d'e-mails n'est pas branché (faux service d'e-mail). Le code s'écrit dans le **journal du site chez Render** (« Logs »). Pas de connexion Google en recette tant que `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` ne sont pas posées (pas-à-pas : « Connexion avec Google » plus haut). |
| Créneaux en visio, lien de réservation, réservation depuis ton téléphone | **Oui.** |
| Côté professionnel (ordinateur) : entrer dans la visio | **Oui**, depuis la fiche du rendez-vous, de 15 minutes avant le début à 30 minutes après la fin. |
| **Côté client (téléphone) : entrer dans la visio** | **Oui, avec `STAGING_MANAGE_LINK_VISIBLE=true`** (ticket 044). Dans l'appli publiée, le client entre par son **rappel WhatsApp**, et en recette gratuite **aucun rappel ne part** (voir ci-dessous). Avec cet interrupteur, la page « Votre rendez-vous est réservé » montre un lien **« Ouvrir la page de votre rendez-vous »** : c'est la page d'où part « Rejoindre la visio ». Le lien n'est jamais écrit dans un journal (il est secret : seule son empreinte est gardée en base). Pose de la variable : *Environment* du service `rendo-recette` > **« Add Environment Variable »** > `STAGING_MANAGE_LINK_VISIBLE` = `true` > **« Save, rebuild, and deploy »**. |
| Rappels WhatsApp | **Non.** Il faut la tâche planifiée `rendo-recette-jobs` (payante, 1 $ par mois minimum, encore en commentaire dans `render.yaml`) **et** le branchement réel de Meta (ticket 021-z : comptes Meta, modèles de messages acceptés, `WHATSAPP_MODE=real`). Même avec la tâche en faux mode (`WHATSAPP_MODE=fake`), le journal ne montre pas le lien du client. |
| `VIDEO_VISIBLE` sur la tâche planifiée | Sans objet tant que la tâche n'existe pas. Quand elle sera activée, il faudra y poser **aussi** `VIDEO_VISIBLE=true`, sinon les rappels partiront sans le bouton « Rejoindre la visio ». |
| Minutes de visio comptées (webhook LiveKit) | Facultatif pour cet essai. Pour les compter : dans la console LiveKit, déclarer l'adresse `https://<adresse>/api/webhooks/livekit` (ticket 022-z ; « Ouvrir les comptes, dans l'ordre », chapitre 3). Sans cela, la visio marche quand même. |
| Mise en veille | Le site s'endort après 15 minutes sans visite : la première page met **environ une minute**. Ouvre-le **5 minutes avant** l'heure d'ouverture de la visio. |

**En résumé** : sans rien de plus, tu peux essayer la visio **côté professionnel** (étapes 1 à 5 ci-dessous). Pour l'essai complet à deux (ordinateur + téléphone), pose d'abord `STAGING_MANAGE_LINK_VISIBLE=true` (ligne au-dessus), puis suis l'étape 3 et « Pour l'essai à deux » en bas.

### Étape 1 : créer ton compte professionnel (ordinateur, 5 minutes)
Il te faut deux onglets : la recette, et le tableau de bord de Render.
1. Onglet 1 : ouvre `https://<adresse>/pro/connexion` (l'adresse de tes favoris). Si une page d'attente de Render s'affiche, attends une minute.
2. Tape ton adresse e-mail, puis **« Recevoir un code par e-mail »**. L'écran dit « Nous avons envoyé un code à 6 chiffres à … » : **rien n'arrivera dans ta boîte**, c'est normal en recette.
3. (Avec `EMAIL_MODE=real`, le code arrive par e-mail, à l'adresse du compte Resend seulement : passe au point 4.) Onglet 2 : https://dashboard.render.com > **`rendo-recette`** > **Logs** (menu de gauche). Dans la case de recherche du journal, tape `e-mail factice`. La ligne la plus récente ressemble à : `[e-mail factice] à t***@… : Votre code de connexion : 123456`. Les 6 chiffres à la fin sont ton code. Il est **valable 5 minutes** ; si tu en redemandes un, prends **le dernier**.
4. Onglet 1 : tape le code, **« Continuer »**.
5. **« Votre profil »** : ton nom (celui que verront les clients), ton métier, ton numéro de mobile marocain (aucun code n'est demandé pour ce numéro en recette). **« Continuer »**.
6. **« Vos créneaux »** : passe à l'étape 2 sans quitter la page.

### Étape 2 : régler des créneaux en visio (ordinateur, 2 minutes)
**Attention à l'heure** : un client ne peut réserver qu'**au moins 4 heures à l'avance**. Choisis une plage qui commence au moins 4 h 30 après maintenant (par exemple, si tu fais l'essai le matin, une plage en fin d'après-midi aujourd'hui ; sinon demain).
1. Choisis la durée d'un rendez-vous (30 min suffit).
2. Coche une proposition, ou dans **« Votre semaine »** ajoute une plage le jour voulu (**« Ajouter une plage »**, heure de début, heure de fin).
3. Sur cette plage, choisis **« Visio »** (ou, plus simple, **« Tout en visio »** en haut).
4. **« Enregistrer »**. Tu arrives sur ton agenda.

### Étape 3 : réserver depuis ton téléphone (téléphone, 3 minutes)
1. Ordinateur : dans l'agenda, ouvre **« Votre lien de réservation »** puis **« Copier le lien »**. Envoie-le-toi sur WhatsApp (à toi-même, ou « Message à moi-même »).
2. Téléphone : touche le lien dans WhatsApp ; s'il s'ouvre dans WhatsApp, choisis **« Ouvrir dans Chrome »** (menu ⋮).
3. Choisis une heure marquée **« Visio »**, tape un nom (par exemple « Essai visio ») et ton numéro WhatsApp, puis **« Réserver »**.
4. Tu dois lire **« Votre rendez-vous est réservé »** et « Le lien de la visio sera dans votre rappel WhatsApp. » En recette, **ce rappel n'arrivera pas** (voir plus haut).
5. Avec `STAGING_MANAGE_LINK_VISIBLE=true` seulement : sous le bloc des rappels, touche **« Ouvrir la page de votre rendez-vous »**. La page **« Votre rendez-vous »** s'ouvre. **Garde cet onglet ouvert, ou ajoute-le aux favoris de Chrome** (☆ dans le menu ⋮) : la page « réservé » ne redonne ce lien que pendant une heure, et seulement sur ce navigateur ; or la visio n'ouvre que 15 minutes avant l'heure, au moins 4 heures plus tard. Chaque appui sur le lien en crée un nouveau, tous valables.
6. Ordinateur : le rendez-vous apparaît dans l'agenda (au besoin, recharge la page). Note son heure.

### Étape 4 : entrer dans la visio côté professionnel (ordinateur, à l'heure du rendez-vous)
La visio s'ouvre **15 minutes avant le début** et se ferme **30 minutes après la fin** (rendez-vous de 16 h 00 à 16 h 30 : ouverte de 15 h 45 à 17 h 00, heure du Maroc).
1. Vers 15 h 40 (pour l'exemple) : ouvre la recette et attends qu'elle se réveille. Connecte-toi si besoin (code dans les « Logs », comme à l'étape 1).
2. Dans l'agenda, le rendez-vous porte **« Visio ouverte »** dès l'heure d'ouverture. Ouvre-le : bouton **« Rejoindre la visio »**. Avant l'heure, la fiche dit « La visio ouvrira à …, sur cette page. »
3. Écran **« Visio avec Essai visio »** : Chrome demande l'accès à la **caméra** et au **micro** : **Autoriser**. Tu dois voir ton image et la phrase « La visio n'est jamais enregistrée. »
4. **« Entrer dans la visio »**. Tu dois voir ton image et le message **« En attente de Essai visio. Restez sur cette page : la visio commence dès son arrivée. »**
5. Essaie les boutons **Micro**, **Caméra** (« Caméra coupée », puis rallumée) et **Raccrocher**.

Ce que cet essai prouve : tes clés LiveKit sont bonnes, la salle s'ouvre, la caméra et le micro marchent. Si tu lis « Le service de visio ne répond pas pour le moment », une des trois valeurs LiveKit est mal collée : vérifie-les dans *Environment* (sans les recopier ailleurs), puis **« Save, rebuild, and deploy »**.

### Étape 5 (facultative) : un deuxième appareil côté professionnel
Connecte-toi aussi comme professionnel sur ton téléphone (Chrome), ouvre le même rendez-vous, **« Rejoindre la visio »**, **« Entrer dans la visio »**. C'est voulu : la visio ne s'ouvre que **sur un seul appareil à la fois** pour une même personne. L'ordinateur doit afficher **« La visio s'est ouverte sur un autre appareil »**. Ce n'est pas un essai à deux, mais cela vérifie la visio sur ton téléphone et sur le réseau mobile.

### Pour l'essai à deux (côté client sur le téléphone)
Le lien du client vient de l'interrupteur de recette `STAGING_MANAGE_LINK_VISIBLE` (choix **A** du porteur, décision 49, fait au ticket 044) : la page « Votre rendez-vous est réservé » montre « Ouvrir la page de votre rendez-vous » (étape 3, point 5). Le chemin de l'appli publiée (**B**, tickets 021-z puis 022-z : tâche planifiée payante, WhatsApp branché pour de vrai, `VIDEO_VISIBLE=true` sur la tâche) reste à faire plus tard ; il apporte le vrai rappel « une heure avant » avec « Rejoindre la visio ».

L'essai à deux se fait ainsi : à l'heure d'ouverture, ordinateur comme à l'étape 4 ; téléphone : onglet ou favori de la page « Votre rendez-vous » (gardé à l'étape 3) > **« Rejoindre la visio »** > **Autoriser** caméra et micro > **« Entrer dans la visio »**. Chacun doit voir et entendre l'autre ; l'ordinateur affiche « Essai visio a rejoint la visio. » ; couper puis rallumer la caméra d'un côté se voit de l'autre ; **« Raccrocher »** d'un côté affiche de l'autre « … n'est plus dans la visio. Vous pouvez attendre son retour ici. »

### Après l'essai
Tes données d'essai restent en recette (elles disparaîtront avec la base gratuite).
- **Retire `STAGING_MANAGE_LINK_VISIBLE`** : *Environment* > supprimer la ligne `STAGING_MANAGE_LINK_VISIBLE` (icône corbeille) > **« Save, rebuild, and deploy »**. Le lien disparaît de la page « Votre rendez-vous est réservé ». (Il n'aurait de toute façon aucun effet en production.)
- Si tu veux recacher la visio : *Environment* > `VIDEO_VISIBLE` > `false` > **« Save, rebuild, and deploy »**. Les clés LiveKit peuvent rester.

## Autorisations des agents (`.claude/settings.json`)
Les agents qui tournent en arrière-plan **ne peuvent pas répondre à une demande d'autorisation** : une commande non autorisée est simplement refusée (commit impossible, build impossible). Le fichier `.claude/settings.json` du dépôt autorise donc dès le premier jour les commandes courantes (git en lecture et commit, worktrees, `gh pr checks/view`, commande de build), demande confirmation pour ce qui sort du poste (`git push`, `gh pr create/merge`, `gh repo`) et interdit le reste (push forcé, `git stash`, lecture des fichiers de secrets). À tenir à jour quand les commandes changent.

**Mis en place par le porteur le 2026-12-14**, avant le ticket 001. Par rapport au fichier du kit, il :
- remplace la ligne d'exemple `<commande de build du projet>` par les commandes du projet (`pnpm install`, `check`, `format`, `lint`, `typecheck`, `test`, `test:e2e`, `build`, `dev`, `db:*`, `--filter`, Playwright, `docker compose up -d db`, `ps`, `logs`) et par le tableau des tickets ;
- demande confirmation pour ajouter, retirer ou mettre à jour une bibliothèque (`pnpm add`, `remove`, `update`) ;
- interdit d'effacer la base locale partagée entre agents (`docker compose down -v`, `docker volume rm`).

Ce fichier règle ce que les agents peuvent faire sans demander : il est modifié par le porteur, pas par un agent. Si les commandes réelles du ticket 001 diffèrent, le chef de projet propose au porteur les ajouts nécessaires.


## Intégration continue (GitHub Actions)
Fichiers : `.github/workflows/ci.yml` et `.github/actions/preparer/action.yml` (préparation commune : pnpm, Node, cache des paquets, `pnpm install --frozen-lockfile`). Mis en place au ticket 031 (2026-12-14).

La CI lance **exactement** les commandes de `CLAUDE.md` (« Suite complète » = `pnpm check` puis `pnpm test:e2e`), réparties en jobs parallèles pour finir plus vite. Versions d'outils lues dans le dépôt, comme en local : Node dans `.nvmrc` (24.24.0), pnpm dans `packageManager` de `package.json` (10.22.0), PostgreSQL 18.7 (même image que `docker-compose.yml`). Machine : `ubuntu-24.04` (figée, pour que les bibliothèques des navigateurs ne changent pas sans prévenir).

### Jobs
Tous partent en même temps, après `changes` (sauf `e2e`, qui attend le build des tests et toutes les parties). Les parties n'attendent pas `e2e build du site` pour démarrer : elles préparent leur machine pendant qu'il tourne, puis téléchargent le site construit dès qu'il existe.

| Job (= nom de la vérification) | Ce qu'il fait | Commandes |
|---|---|---|
| `changes` | Décide si le code doit être vérifié (filtre de chemins) | appel à l'API GitHub, aucun outil installé |
| `check` | Mise en forme, lint, types ; écrit le cache des paquets | `pnpm format:check`, `pnpm lint`, `pnpm typecheck` |
| `integration` | Tests unitaires et d'intégration sur un PostgreSQL 18.7 neuf ; migrations conformes au schéma | `pnpm test` ; `pnpm db:deploy` puis `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code` |
| `build` | Build de livraison du site | `pnpm build` |
| `e2e build du site` | Build des tests de bout en bout, une seule fois par run ; artefact `site-e2e` (`apps/web/.next` sans son cache) pour les parties | `pnpm --filter @rdv/web build:e2e` |
| `e2e partie 1/12` à `e2e partie 12/12` | Playwright, Chromium et WebKit, téléphone et ordinateur : les tests sont distribués tour à tour entre les douze parties, lancées en même temps sur douze machines (ensemble : exactement la liste de `pnpm test:e2e`) ; chaque partie vérifie que Playwright retient exactement sa liste | `pnpm exec playwright install chromium webkit` et `install-deps` (depuis `e2e/`, avec délais et nouvelles tentatives : voir « Étapes réseau »), téléchargement de `site-e2e`, `node scripts/split-tests.mjs --part N/12 --out <liste>` (depuis `e2e/`), `E2E_SKIP_BUILD=1 pnpm test:e2e --test-list=<liste>` |
| `e2e` | Vert seulement si `e2e build du site` et toutes les parties sont verts (rouge si l'un est rouge, annulé ou sauté à tort) | aucune (lit le résultat des jobs) |

- **Base de test en CI** : un service PostgreSQL 18.7 propre au job `integration`, créé vide à chaque run et détruit à la fin, publié sur le port 5433 comme en local (`TEST_DATABASE_URL=postgresql://rdv:rdv@localhost:5433/rdv_test`). Son utilisateur peut créer des bases (bases jetables du ticket 002). Ces identifiants ne protègent rien : ce ne sont pas des secrets.
- **Dérive schéma / migrations** (`docs/tests.md`, partie 5) : une modification de `schema.prisma` sans la migration qui va avec fait échouer `integration` (code 2 de Prisma ; vérifié par contre-épreuve le 2026-12-14).
- **Site des tests construit une fois** (ticket 057, 2026-12-23 ; remplace le « doublon assumé » du ticket 031) : avec douze parties, refaire le build dans chacune coûtait douze builds par run. Le job `e2e build du site` construit `build:e2e` une fois ; les cinq serveurs de chaque partie servent ce même build (leurs différences sont des variables lues au démarrage, dans `playwright.config.ts` ; la seule variable lue au build, `CSP_ALLOWS_LOCAL_VIDEO_SERVER`, est posée par `build:e2e`). `build` reste à part : il vérifie le build de production, sans le LiveKit local dans la CSP. « Le site ne se construit pas » se lit toujours à part : `build` ou `e2e build du site` rouge.
- **Découpage tour à tour** (ticket 057) : `--shard` de Playwright coupe la liste en tranches contiguës, dans l'ordre des projets (Chromium, puis WebKit, puis les projets des autres serveurs) : parties de 8 à 19 min sur la PR #110. `e2e/scripts/split-tests.mjs` relit la liste complète (`playwright test --list`) dans chaque partie et en prend un test sur douze ; la partie N reçoit les tests N, N+12, N+24… Chaque partie reçoit ainsi le même mélange de fichiers, de navigateurs et de serveurs. Un test ajouté entre toujours dans une partie : rien à tenir à jour. Le job `e2e build du site` vérifie aussi, à chaque run et en parallèle des parties, que les parties réunies redonnent exactement la liste complète (`split-tests.mjs --check "$E2E_PARTIES"`, ≈ 30 s). Le nombre de parties est écrit deux fois dans `ci.yml` : `E2E_PARTIES` (en haut) et la matrice `partie` ; chaque partie s'arrête si les deux ne sont pas d'accord. Vérifier le découpage complet en local : `node scripts/split-tests.mjs --check 12` depuis `e2e/` (0 perdu, 0 en double).
- **Base des tests de bout en bout** (depuis le ticket 008) : chaque partie a son propre service PostgreSQL 18.7, comme `integration`.
- **Découper davantage** quand les tests grossissent : ajouter des numéros à `matrix.partie` dans `ci.yml` (`[1, …, 14]`) et mettre `E2E_PARTIES` au même nombre ; le découpage suit seul (`strategy.job-total`), les noms deviennent `e2e partie N/14`, la vérification `e2e` ne change pas. Mettre à jour la liste ci-dessous (« Vérifications à attendre »). Repère : une partie au-delà de 8 min sans incident réseau.
- Aucun secret n'est lu (les services externes passent par leurs faux). Jeton GitHub en lecture seule (`contents: read`) ; `changes` lit aussi la liste des fichiers d'une PR (`pull-requests: read`), les parties `e2e` lisent les artefacts du run (`actions: read`, pour le site construit). Une PR venue d'une copie du dépôt (fork) reçoit un jeton en lecture seule et aucun secret ; ne jamais remplacer `pull_request` par `pull_request_target`.

### Déclenchement
- **Pull request** : à chaque push sur la branche de la PR ; un nouveau push annule le run en cours de la même PR. Un push sur une branche de travail **sans PR** ne lance rien (pas de doublon).
- **Push sur `develop` et `main`** (en pratique, la fusion d'une PR) : ces runs ne sont pas annulés et **écrivent les caches** relus par les PR.
- **À la demande** : Actions > CI > *Run workflow* (construit toujours tout).
- **Filtre de chemins** : si seuls `docs/`, `research_notes/`, `.claude/` ou des `*.md` à la racine changent, `check`, `integration`, `build` et `e2e` sont **sautés** (comptés comme réussis : la PR reste fusionnable). Tout autre fichier (code, `package.json`, `pnpm-lock.yaml`, `.github/`, `.nvmrc`, `README.md` d'un sous-dossier…) lance tout. En cas de doute (erreur d'API, nouvelle branche, plus de 300 fichiers), tout est construit.
- Pourquoi pas `paths-ignore` : un workflow non déclenché laisse ses vérifications « en attente », ce qui bloque la fusion si une protection de branche les exige.

### Caches
Restaurés par tous les runs ; **écrits seulement sur push `main`/`develop`** (une PR relit les caches de sa branche cible). Stockés à part des artefacts (10 Go par dépôt, gratuits ; un cache non relu depuis 7 jours est effacé par GitHub).

| Cache | Contenu | Clé | Écrit par | Lu par |
|---|---|---|---|---|
| Paquets pnpm | magasin de pnpm (`pnpm store path`) | OS + version de Node + empreinte de `pnpm-lock.yaml` (repli sur le cache le plus proche) | job `check`, push `main`/`develop`, si la clé a changé (après `pnpm store prune`) | tous les jobs |
| Navigateurs Playwright | `~/.cache/ms-playwright` (Chromium, WebKit) | OS + version de `@playwright/test` (`e2e/package.json`) | job `e2e partie 1/12`, push `main`/`develop`, si la version a changé | toutes les parties `e2e` (PR comprises) |

Les bibliothèques système des navigateurs (`install-deps`) sont réinstallées à chaque run : elles ne se mettent pas en cache simplement (voir « Étapes réseau », plus bas).

### Artefacts
- `rapport-e2e-partie-N` (rapport Playwright et traces de la partie N), publié **seulement si cette partie échoue**, gardé **3 jours**.
- `site-e2e` (ticket 057) : le site des tests construit par `e2e build du site`, transmis aux parties, à chaque run qui construit (ce n'est pas un rapport : sans lui, les parties ne peuvent pas tourner). Gardé **3 jours**, le temps de relancer une partie (*Re-run failed jobs*) sans reconstruire. **Règle de relance** : jusqu'à 3 jours après le run, *Re-run failed jobs* suffit (la partie reprend le site du premier essai) ; au-delà, l'artefact a expiré et *Re-run failed jobs* ne relance pas `e2e build du site` (il est vert) : la partie s'arrête aussitôt avec « Artefact du site expiré (gardé 3 jours) : relancer tous les jobs (Re-run all jobs) ». Faire alors **Re-run all jobs** (ou pousser un nouveau commit). Taille : voir « Durée de la CI (ticket 057) ». Dépôt public : son stockage ne coûte rien.

Les autres jobs n'en publient pas : leur journal suffit à lire un échec.

### Étapes réseau : délais et nouvelles tentatives (ticket 042, 2026-12-16)
**Constat.** Le 2026-12-16, deux fois (PR #32 et PR #36), la partie `e2e partie 2/4` est restée bloquée à l'étape `install-deps` jusqu'au délai du job (20 min), puis a été annulée ; une relance à la main a suffi. Les deux journaux montrent que l'étape n'était pas figée : le miroir Ubuntu d'Azure envoyait les ≈ 220 Mo de paquets apt à ≈ 50 à 120 Ko/s au lieu de ≈ 8 Mo/s d'habitude (la liste des paquets, elle, arrivait vite).

**Règle.** Dans `ci.yml`, toute étape qui télécharge depuis un serveur extérieur sans délai propre a :
- un **délai par essai** (commande `timeout`) et **trois essais au plus** (quatre essais d'1 min pour le téléchargement des bibliothèques système depuis le ticket 057), avec un message `::warning::` à chaque essai raté et un message `::error::` clair à la fin (« relancer la partie ») ;
- un **délai d'étape** (`timeout-minutes`) en dessous de celui du job : un serveur lent fait échouer l'étape vite, au lieu de tenir la partie jusqu'à l'annulation ;
- aucune action tierce : une boucle de quelques lignes de shell suffit.

| Étape (job `e2e partie N/12`) | Délai par essai | Délai de l'étape | Durée habituelle |
|---|---|---|---|
| Installer les navigateurs (`pnpm exec playwright install chromium webkit`) | 3 min | 10 min | quelques secondes (cache) ; ≈ 1 min sans cache |
| Télécharger les bibliothèques système des navigateurs | 1 min, quatre essais (ticket 057 ; 2 min et trois essais avant) | 8 min | 10 à 20 s |
| Installer les bibliothèques système des navigateurs (`pnpm exec playwright install-deps chromium webkit`, inchangée) | — | 4 min | ≈ 1 min |

**Les bibliothèques système en deux temps.** D'abord le **téléchargement seul** : la même commande Playwright, lancée en administrateur avec l'option apt « téléchargement seul » (`APT::Get::Download-Only`, passée par la variable `APT_CONFIG`). L'arrêter en cours de route ne casse rien, puisque rien n'est encore installé, et les paquets déjà reçus restent sur la machine : l'essai suivant reprend où le précédent s'est arrêté. Au **3e essai**, le miroir Azure est retiré de `/etc/apt/apt-mirrors.txt` (machine jetable) et apt passe aux miroirs officiels d'Ubuntu. Ensuite l'**installation**, avec la commande de `CLAUDE.md` telle quelle : les paquets sont déjà là, elle ne fait que relire la liste des paquets et installer.

**Délai du job `e2e partie N/12`** : 15 min depuis le ticket 057 (25 min avant, pour des parties de 10 à 19 min). Une partie dure ≈ 7 min d'habitude (« Durée de la CI (ticket 057) ») ; la marge couvre un miroir apt lent (jusqu'à 5 min vues le 2026-12-23) et les nouvelles tentatives. L'étape « Attendre le site construit » a son propre délai de 10 min. Si une partie dépasse 8 min sans incident réseau, découper davantage (« Découper davantage », plus haut).

**Non protégées, et pourquoi.** `actions/checkout`, `actions/cache` et l'installation des paquets pnpm ont déjà leurs propres nouvelles tentatives ; le téléchargement de l'image PostgreSQL est fait par GitHub avant la première étape. À revoir seulement si l'une d'elles bloque un run.

**Cache des paquets apt : écarté pour l'instant.** Il supprimerait le téléchargement, mais les caches ne s'écrivent que sur `main`/`develop` : la PR qui l'ajouterait ne pourrait pas en vérifier l'effet, et rien ne garantit que la machine de GitHub garde les paquets téléchargés. À reprendre si l'incident revient malgré les nouvelles tentatives.

**Lire un échec.** Une partie rouge avec « non téléchargées après 3 essais » ou « non installés après 3 essais » est un incident réseau, pas un défaut du ticket : relancer la partie (*Re-run failed jobs*), puis relire toute la liste des vérifications.

### Vérifications à attendre avant une fusion
Noms exacts (workflow `CI`), tels qu'affichés par `gh pr checks N` et dans la protection de branche :
- `changes`
- `check`
- `integration`
- `build`
- `e2e build du site`
- `e2e partie 1/12` à `e2e partie 12/12` (douze vérifications)
- `e2e`

Depuis le 2026-12-23 (ticket 057) : **dix-huit vérifications** (neuf avant), plus `captures-022c`, toujours sautée sur une PR. Les cinq noms du ticket 031 restent tous ; s'y ajoutent le build des tests et les douze parties.

Attendre avec `gh pr checks N --watch`, puis relire la liste complète : **les dix-huit** doivent être présentes et `pass`, ou `skipping` pour toutes sauf `changes` quand la PR ne touche que la documentation (`changes` est alors `pass`). **Jamais de fusion sur « aucune vérification signalée »**, ni s'il en manque une.

Si une vérification est rouge : ouvrir le run (lien dans `gh pr checks`), lire l'étape en échec ; si `e2e` est rouge, regarder quelle partie l'est et télécharger son artefact `rapport-e2e-partie-N`. Rejouer en local la même commande avant d'accuser le ticket (tableau des jobs). Pour une partie : depuis `e2e/`, `node scripts/split-tests.mjs --part N/12 --out <chemin absolu>/partie.txt`, puis `pnpm test:e2e --test-list=<chemin absolu>/partie.txt` (le plus souvent, relancer seulement le fichier en échec suffit : `pnpm --filter @rdv/e2e exec playwright test <fichier> --project=<projet>` après un `build:e2e`).

### Durée de la CI (ticket 057, mesure du 2026-12-23)
**Avant** (4 parties `--shard`) : parties de 10 à 19 min, attente d'une PR de 19 min (develop, run 51398413831) à 25 min 36 (PR #110, partie 4/4 annulée par son délai de 25 min alors que ses tests étaient verts). Cause : `--shard` coupe en tranches contiguës (Chromium d'abord, WebKit ensuite, ≈ 2 fois plus lent par test) ; le build refait dans chaque partie ne coûtait que ≈ 25 s.

**Après** (12 parties tour à tour, site construit une fois ; PR #113, six runs) : une partie dure ≈ 7 min (préparation ≈ 1 min 30 à 2 min 30, attente du site 0 à 4 s, tests 3 min 45 à 6 min) ; **attente d'une PR ≈ 9 min** (7 min 52 à 9 min 44). Le site des tests (`site-e2e`, 127 Mo) est prêt avant la fin de la préparation des parties : construire une fois n'allonge pas l'attente.

**Ce qui fait encore varier** : le téléchargement des bibliothèques système (10 à 20 s d'habitude, jusqu'à 2 min 30 quand le miroir apt d'Azure est lent). Pistes, non appliquées : cache des paquets apt ; 3 tests à la fois par machine (≈ 30 % de mieux) une fois BUG-024 corrigé, avec l'accord du porteur. Détail et mesures par run : `docs/tickets/057-ci-e2e-plus-rapide.md`.

### Durée de la CI (mesure du 2026-12-15, branche `chore/ci-plus-rapide`)
**Constat.** Le run de `develop` est passé de 4 min (12 h 57) à 6 min (16 h 27), 9 min (18 h 40) puis 12 min (19 h 29) ; la PR #23 (011-b) a attendu 12 min 43. Mesure par job et par étape (`gh run view <id> --json jobs`) :

| Run | `check` | `integration` | `build` | `e2e` (total) | dont tests Playwright | dont `install-deps` |
|---|---|---|---|---|---|---|
| develop 12 h 57 | 37 s | 56 s | 33 s | 3 min 39 | 2 min 13 | 44 s |
| develop 16 h 27 | 47 s | 1 min 03 | 45 s | 6 min 09 | 4 min 31 | 40 s |
| develop 18 h 40 | 50 s | 56 s | 40 s | 9 min 07 | 7 min 29 | 44 s |
| develop 19 h 29 | 49 s | 50 s | 40 s | 12 min 03 | 10 min 34 | 44 s |
| PR #23 20 h 26 | 51 s | 56 s | 44 s | 12 min 31 | 10 min 42 | 50 s |

**Où partait le temps.** Tout dans un seul job, `e2e`, et dans une seule étape : les tests Playwright. Les autres jobs restent sous la minute et tournaient déjà en parallèle ; les caches (paquets, navigateurs) étaient bien relus (installation 15 à 26 s, navigateurs 3 à 8 s) ; le build du site ne prend que 10 à 16 s.
- **1216 tests** au dernier run (861 réussis, 355 sautés exprès : captures à la demande, cas propres à un navigateur), soit les tests de chaque écran × **4 navigateurs** (Chromium et WebKit, téléphone et ordinateur).
- **Durée cumulée des tests : 1236 s** (≈ 20 min 36), dont WebKit 730 s et Chromium 507 s. Les plus lourds : `votre-lien.spec.ts` (369 s), `vos-creneaux.spec.ts` (348 s), `votre-profil.spec.ts` (127 s) : chaque écran est vérifié dans les 3 thèmes, en français et en arabe, avec l'analyse d'accessibilité (axe), sur les 4 navigateurs.
- La machine de la CI fait tourner **2 tests à la fois** (réglage par défaut de Playwright sur la CI) : 1236 s / 2 ≈ 10 min 30. Chaque écran ajouté (tickets 009, 010, 011) a ajouté 2 à 3 minutes.
- Le job `e2e` avait un délai maximal de **20 min** : au rythme d'un écran par ticket, il aurait été atteint en trois ou quatre tickets.

**Ce qui a changé.** Les tests de bout en bout sont découpés en **4 parties lancées en même temps** sur 4 machines (`pnpm test:e2e --shard=N/4`, option standard de Playwright). Ensemble, elles lancent exactement les mêmes tests, sur les mêmes 4 navigateurs : rien n'est retiré ni sauté. Vérifié en local le 2026-12-15 avec `--list` : 4 × 287 tests = 1148, la liste complète de `develop` à ce moment-là. Une vérification `e2e` résume les quatre parties, pour garder les cinq noms d'avant.

**Gain attendu.** Chaque partie : environ 2 min de préparation (machine, base, installation, bibliothèques des navigateurs, build) + sa part des tests. Le découpage suit l'ordre des navigateurs : les parties WebKit sont les plus longues (≈ 6 min 15 de tests cumulés, ≈ 3 min 10 à 2 tests à la fois). Attendu : **≈ 5 à 5 min 30 d'attente** au lieu de 12 à 13 min, et chaque nouveau ticket n'ajoute plus qu'environ un quart de ce qu'il ajoutait. À mesurer sur le premier run de la PR (`gh run view <id> --json jobs`, colonne la plus longue des `e2e partie N/4`), puis à reporter ici.

**Écarté, et pourquoi.**
- Annuler un run de `develop` remplacé par un push plus récent : dangereux. Si le push suivant ne touche que la documentation, son run saute les tests (filtre de `changes`) et le code du push annulé ne serait jamais vérifié ; Render le déploierait quand même.
- Construire le site une fois et le passer aux parties : le build ne prend que 10 à 16 s, moins que l'envoi et le téléchargement d'un artefact (et les artefacts comptent dans les quotas). *Repris au ticket 057 (2026-12-23), sans attente pour les parties : voir plus haut.*
- Mettre en cache les bibliothèques système des navigateurs (≈ 45 s par partie) ou utiliser l'image Docker de Playwright : gain incertain (l'image pèse plusieurs Go), et la base PostgreSQL changerait d'adresse. À réessayer si cette étape devient la plus longue.

**Propositions à part, pour le porteur (non appliquées : elles changent ce qui est vérifié ou la façon de le vérifier).**
1. Faire tourner 3 ou 4 tests à la fois par machine au lieu de 2 (la machine a 4 cœurs, mais le site et la base tournent dessus aussi) : ≈ 30 % de mieux, avec un risque de tests instables, sans relance automatique aujourd'hui.
2. Ne passer l'analyse d'accessibilité dans les 3 thèmes × 2 langues que sur un navigateur par moteur (par exemple téléphone pour WebKit et ordinateur pour Chromium) au lieu des 4 : environ un tiers des tests en moins. À décider avec l'architecte et le `qa` ; c'est une réduction de couverture.

### Protection des branches `develop` et `main` (réglage du porteur)
Une « protection de branche » est une règle de GitHub qui **refuse techniquement** la fusion d'une PR tant que les vérifications ne sont pas vertes. Sans elle, une CI rouge reste visible mais n'empêche pas de cliquer sur « Merge » : seule la règle d'équipe (les 4 conditions de `docs/git-workflow.md`) protège alors `develop`.

**Disponibilité** (documentation « GitHub's plans », relevée le 2026-12-14) : le dépôt est **public** depuis le 2026-12-14 (décision 32) : la protection de branche est donc **disponible avec GitHub Free**, sans abonnement (décision 30 : rester gratuit). Si le dépôt redevenait privé, elle demanderait **GitHub Pro** (compte personnel, 4 $/mois) ou **GitHub Team** (organisation).

Réglages proposés (Settings > Branches > *Add classic branch protection rule*, ou Settings > Rules > *Rulesets* ; une règle pour `develop`, la même pour `main`) :
- **Exiger une PR avant de fusionner** : oui ; **nombre d'approbations : 0** (le porteur est le seul compte : GitHub n'accepte pas qu'on approuve sa propre PR ; la revue est tracée dans le ticket).
- **Exiger que les vérifications passent** : oui, avec `changes`, `check`, `integration`, `build`, `e2e` (workflow `CI`, source « GitHub Actions »). Elles n'apparaissent dans la liste qu'après un premier run. Inutile d'y ajouter les `e2e partie N/12` ni `e2e build du site` : `e2e` n'est vert que s'ils le sont tous, et la règle n'a pas à changer si l'on découpe en plus de parties.
- **Exiger une branche à jour avant la fusion** : **non** (chaque mise à jour relancerait toute la CI : minutes en plus ; la règle d'équipe impose déjà `git merge develop` avant la PR).
- **Interdire les push forcés** et **interdire la suppression de la branche** : oui.
- **Ne pas permettre de contourner ces règles** (« Do not allow bypassing », y compris les administrateurs) : oui.
- **Historique linéaire** : non (le projet fusionne avec des commits de fusion, jamais en squash ni rebase).

### Réglages du dépôt à faire par le porteur
1. **Branche par défaut → `develop`** : Settings > General > *Default branch* > icône des deux flèches > `develop` > *Update*. Effets : les PR visent `develop` par défaut ; les caches de CI écrits sur `develop` sont relus par toutes les PR.
2. **Rétention des artefacts et journaux : 7 jours** : Settings > Actions > General > *Artifact and log retention* (au lieu de 90 jours).
3. **Actions autorisées** : Settings > Actions > General > *Actions permissions* : « Allow … and select non-…, actions and reusable workflows », cocher « Allow actions created by GitHub », et ajouter `pnpm/action-setup@*` dans la liste ; cocher aussi « Require actions to be pinned to a full-length commit SHA » si l'option est proposée.
4. **Droits du jeton** : Settings > Actions > General > *Workflow permissions* : « Read repository contents and packages permissions » (lecture seule), et laisser décochée l'autorisation de créer ou approuver des PR.
5. **PR venues d'une copie (fork)** : sur un dépôt public, n'importe qui peut proposer une PR depuis sa copie, et la CI la vérifie (jeton en lecture seule, aucun secret). Settings > Actions > General > *Approval for running fork pull request workflows from contributors* : choisir « **Require approval for all external contributors** » (le porteur valide d'un clic avant que la CI d'un inconnu ne tourne).
6. **Budget** : Settings (du compte) > Billing and licensing > *Budgets and alerts* : garder un budget Actions à **0 $** (filet de sécurité : rien n'est jamais facturé, même si le dépôt redevient privé) et une alerte à 75 %.
7. **Protection de `develop` et `main`** (disponible depuis que le dépôt est public) : voir ci-dessus.

### Versions des actions
Vérifiées dans le dépôt officiel de chaque action le **2026-12-14** (ticket 031) et **figées par SHA de commit** (version en commentaire) dans `ci.yml` et `.github/actions/preparer/action.yml` :

| Action | Version | SHA |
|---|---|---|
| `actions/checkout` | v7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` |
| `actions/setup-node` | v7.2.0 | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` |
| `pnpm/action-setup` | v6.1.1 | `73e46992e05b19abd31f2f3c20e0e7370d762115` |
| `actions/cache/restore`, `actions/cache/save` | v6.1.0 | `55cc8345863c7cc4c66a329aec7e433d2d1c52a9` |
| `actions/upload-artifact` | v7.0.2 | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` |

Pour mettre à jour : `git ls-remote --tags https://github.com/<propriétaire>/<action>.git` (prendre la ligne `^{}` si elle existe : c'est le commit visé par une étiquette annotée), remplacer le SHA et le commentaire, puis vérifier la syntaxe :

```bash
# depuis la racine du dépôt (Docker Desktop démarré) ; image officielle d'actionlint, version figée
MSYS_NO_PATHCONV=1 docker run --rm -v "$(pwd -W 2>/dev/null || pwd):/repo" -w /repo rhysd/actionlint:1.7.12
```

`release.yml` : ses actions seront figées par SHA au ticket 025 (build Android), avec les mêmes versions.

## Quotas GitHub
Le dépôt est **public** depuis le 2026-12-14 (décision 32, qui remplace le « privé pour l'instant » de la décision 24). Sur un dépôt public, les **minutes de CI sur les machines standards sont gratuites et sans plafond**, et le stockage des artefacts n'est pas décompté : le run vert de la PR #1 affiche **0 minute facturée** (« Billable time », relevé le 2026-12-14). Restent les limites techniques : 10 Go de caches par dépôt, et des délais maximaux par job (`timeout-minutes`).

Conséquences d'un dépôt public pour la CI : les journaux des runs sont **visibles de tous** (n'y afficher aucune donnée personnelle ni secret ; aujourd'hui la CI n'en lit aucun) ; une PR venue d'une copie (fork) peut lancer la CI (réglage 5 ci-dessus).

Les règles de sobriété ci-dessous restent utiles (attente plus courte, CI prête si le dépôt redevenait privé). Le reste de cette partie ne vaut **que pour un dépôt privé** : quota mensuel de calcul et de stockage d'artefacts ; une fois épuisé, la CI s'arrête (ou devient payante si le porteur a fixé un budget) et plus aucune PR ne peut être vérifiée.

**Quota d'un dépôt privé** (documentation GitHub, « GitHub Actions billing » et « Actions runner pricing », relevée le 2026-12-14) : le quota s'exprime en dollars de calcul inclus par mois. Machine Linux 2 cœurs : 0,006 $ la minute ; **chaque job est arrondi à la minute supérieure**.

| Offre du compte propriétaire | Calcul inclus / mois | ≈ minutes Linux | Stockage d'artefacts |
|---|---|---|---|
| GitHub Free | 12 $ | ≈ 2 000 | 500 Mo |
| GitHub Pro (compte personnel) | 18 $ | ≈ 3 000 | 1 Go |
| GitHub Team (organisation) | 18 $ | ≈ 3 000 | 2 Go |

**Estimation d'un run** (machine de la CI à 2 cœurs, environ 2 à 3 fois plus lente que le poste ; mesuré en local le 2026-12-14 : `pnpm check` environ 30 s, `pnpm test:e2e` environ 10 s, installation 20 s) :

| Job | Durée estimée (caches chauds) | Minutes facturées |
|---|---|---|
| `changes` | 10 à 20 s | 1 |
| `check` | 1 min 30 à 2 min | 2 |
| `integration` | 2 à 2 min 30 (démarrage de PostgreSQL compris) | 3 |
| `build` | 1 min 30 à 2 min | 2 |
| `e2e` | 3 min 30 à 4 min 30 (bibliothèques des navigateurs, build, tests) | 5 |
| **Run complet** | **4 à 5 min d'attente** (jobs en parallèle) | **≈ 13** |
| Run « documentation seule » | 15 s | 1 |

Premier run, ou après un changement de `pnpm-lock.yaml` ou de version de Playwright : 2 à 3 minutes de plus (caches à refaire).

**Durées réelles** (run vert de la PR #1, 2026-12-14, caches **froids** : aucun cache n'existait encore sur `develop`) : `changes` 9 s, `check` 39 s, `integration` 53 s, `build` 27 s, `e2e` 2 min 31 s (dont 1 min 34 s pour les bibliothèques système des navigateurs, `install-deps`, non gardées en cache) ; **run complet : 2 min 49 s d'attente**. Sur un dépôt privé, cela ferait ≈ **7 minutes facturées** (1 + 1 + 1 + 1 + 3, chaque job arrondi à la minute), soit environ la moitié de l'estimation ci-dessus, qui reste une borne haute.

**Ce que permettrait le quota gratuit d'un dépôt privé** (GitHub Free, ≈ 2 000 min) : environ **150 runs complets par mois**. Une PR fusionnée coûte au moins 2 runs (celui de la PR, puis celui du push sur `develop`), plus un par nouvel envoi sur la PR (un run annulé est facturé pour le temps déjà passé) : compter **environ 3 runs, soit ≈ 40 minutes, par PR**, donc **≈ 50 PR par mois** (≈ 75 avec GitHub Pro). Au-delà, regrouper des tickets déjà verts (`integration/vagueN`, accord du porteur) ou éviter les envois inutiles sur une PR ouverte.

Règles de sobriété appliquées par `ci.yml` :
- **Filtre de chemins** : une PR de documentation seule coûte 1 minute.
- **Annulation** du run d'une PR dépassé par un nouvel envoi.
- **Caches** des paquets et des navigateurs (écrits seulement sur `main`/`develop`).
- **Artefacts seulement en cas d'échec** (`rapport-e2e-partie-N`), **rétention 3 jours** au lieu de 90 par défaut ; seule exception, le site des tests `site-e2e` (ticket 057), indispensable aux parties, gardé 3 jours.
- Sur un dépôt privé, le découpage des tests de bout en bout en 12 parties coûterait environ 30 minutes facturées de plus par run (préparation refaite sur chaque machine) ; sur le dépôt public actuel, rien.
- **Délais maximaux** par job (5 à 20 minutes) : un job bloqué ne vide pas le quota.

À surveiller (dépôt privé seulement) : Settings > Billing and plans (ou « Billing and licensing » > Usage) : minutes consommées dans le mois. Si le stockage d'artefacts approche du quota : supprimer les anciens artefacts (onglet Actions, run concerné, « Artifacts », icône corbeille).

## Versions
- **Site** : pas de numéro affiché ; la recette suit `develop`. Notes de version : `CHANGELOG.md`.
- **Appli Android** (ticket 025) : version `MAJEUR.MINEUR.CORRECTIF`, donnée au lancement de `release.yml` (case « Version de l'appli ») ; vide = celle de `apps/android/twa-manifest.json` (`appVersion`, `0.1.0` au ticket 025). Le **numéro interne** qu'Android et le Play Store comparent est calculé : MAJEUR × 10 000 + MINEUR × 100 + CORRECTIF (`0.1.0` → 100 ; `1.0.0` → 10 000). Mineur et correctif restent sous 100. Le Play Store refuse un numéro déjà envoyé : chaque nouvel envoi au Play Store (ticket 026) prend une version plus haute. Pour une installation directe sur le téléphone, la même version peut être réinstallée par-dessus.

## Publication
### Build de livraison
`.github/workflows/release.yml` : lancé **à la main** (Actions > Release > Run workflow), il fabrique l'**appli Android signée** dans le même atelier que sur le poste (`apps/android/Dockerfile`, `apps/android/fabriquer.sh`) et la publie en artefact `appli-android` gardé **3 jours** : `rendo-<version>.apk` (installation directe sur un téléphone), `rendo-<version>.aab` (fichier attendu par le Play Store, ticket 026) et `empreinte-sha256.txt` (empreinte publique du certificat). Aucun envoi automatique vers une boutique : le porteur télécharge et publie lui-même. Le site, lui, n'a pas de build de livraison à part : Render le construit (`pnpm build`).

Versions de l'atelier (relevées dans le code de Bubblewrap 1.28.1 au ticket 006, revérifiées au ticket 025 le 2026-12-19) : **JDK 17 exactement** (Eclipse Temurin 17.0.21.1, image figée par son empreinte ; Bubblewrap refuse le Java 23 et le JDK 21 installés sur le poste), **build-tools 36.1.0**, **plateforme Android 36** (Android Gradle Plugin 8.9.1, Gradle 8.11.1, `targetSdkVersion` 36, `minSdkVersion` 24 : Android 7 et plus), Node 24.24.0, outils Android en ligne de commande 17093898. Tout est dans le conteneur : rien à installer sur le poste à part Docker Desktop. Fabrication d'essai par un agent : `apps/android/LISEZMOI.md`.

### Signature : secrets attendus
Dans GitHub, dépôt `rendo` > **Settings** > **Secrets and variables** > **Actions** (noms seulement ; les valeurs ne s'écrivent jamais ailleurs) :

| Onglet | Nom | Contenu |
|---|---|---|
| *Secrets* | `ANDROID_KEYSTORE_BASE64` | le fichier de ta clé de signature `rendo.keystore`, transformé en texte (base64) |
| *Secrets* | `ANDROID_KEYSTORE_PASSWORD` | le mot de passe de ta clé |
| *Variables* (pas un secret) | `ANDROID_SITE_HOST` | l'adresse du site que l'appli ouvre, **sans** `https://` : pour l'instant celle de la recette (`rendo-recette.onrender.com`), `rendo.ma` à la mise en production (ticket 028) |

L'alias de la clé est toujours `rendo` (il est écrit dans `apps/android/twa-manifest.json`). Côté Render : `ANDROID_CERT_SHA256` (tableau des variables de la recette, plus haut) : ton empreinte, puis les trois de Google au ticket 026.

### Procédure pas à pas : appli Android (ticket 025)
**Quand** : après la fusion du ticket 025 dans `develop` (la recette doit savoir répondre `/.well-known/assetlinks.json`). Il te faut ton ordinateur (une demi-heure la première fois) puis ton téléphone Android (10 minutes).

**Mots utiles** : la **clé de signature** est un fichier secret qui prouve que l'appli vient de toi ; Android refuse toute mise à jour de l'appli qui n'est pas signée par la même clé. Son **empreinte** est un résumé public de cette clé (une suite de paires de lettres et chiffres séparées par « : ») : on la donne au site pour qu'il reconnaisse l'appli.

#### Étape 1 : créer ta clé de signature (ordinateur, une seule fois, 5 minutes)
Personne d'autre que toi ne crée ni ne voit cette clé : ni l'équipe, ni le dépôt.
1. Crée un dossier **hors du projet**, par exemple `Documents\Rendo-cle`. Ouvre-le dans l'Explorateur, clic droit dans le dossier > **« Ouvrir dans le terminal »** (PowerShell).
2. Trouve l'outil de Java qui crée la clé (`keytool`) : le Java déjà installé sur ton ordinateur suffit, mais le terminal ne connaît pas ce mot tout seul. Copie cette commande (une seule ligne ; bouton de copie en haut à droite du cadre), colle-la dans le terminal par un clic droit, puis Entrée :
   ```powershell
   $keytool = (Get-ChildItem "C:\Program Files\Java\*\bin\keytool.exe" | Select-Object -First 1).FullName; $keytool
   ```
   Une ligne qui finit par `keytool.exe` doit s'afficher (par exemple `C:\Program Files\Java\jdk-23\bin\keytool.exe`). Si rien ne s'affiche, ou si un texte rouge apparaît, arrête-toi là et préviens le chef de projet. Garde ce terminal ouvert pour le point suivant.
3. Copie et colle de la même façon cette commande (une seule ligne, elle commence par `&`), puis Entrée :
   ```powershell
   & $keytool -genkeypair -v -keystore rendo.keystore -storetype PKCS12 -alias rendo -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=Rendo, C=MA"
   ```
4. Il te demande un **mot de passe** deux fois (rien ne s'affiche quand tu tapes : c'est normal). Choisis un mot de passe long (au moins 16 caractères), par exemple généré par ton gestionnaire de mots de passe ; tu peux le coller par un clic droit, même si rien ne s'affiche. Il n'apparaît ni dans la commande ni à l'écran.
5. Le fichier `rendo.keystore` apparaît dans le dossier. La clé est valable environ 27 ans (10 000 jours ; le Play Store en demande au moins 25).

#### Étape 2 : garder ta clé en lieu sûr (5 minutes)
- **Deux copies** du fichier `rendo.keystore` en plus de celle de l'ordinateur : par exemple une clé USB rangée chez toi, et un coffre en ligne protégé (ton gestionnaire de mots de passe accepte souvent les fichiers joints).
- Le **mot de passe** dans ton gestionnaire de mots de passe, à côté du fichier.
- **Jamais** dans le dossier du projet, un e-mail, WhatsApp, un ticket ou un message à l'équipe.
- Si tu perds la clé ou son mot de passe avant la mise sur le Play Store : on en crée une nouvelle, et il faut désinstaller puis réinstaller l'appli sur les téléphones. Après la mise sur le Play Store (ticket 026), Google garde sa propre clé de publication ; la tienne ne sert plus qu'à lui envoyer les versions, et Google sait la remplacer sur demande.

#### Étape 3 : saisir les secrets dans GitHub (ordinateur, 5 minutes)
1. Dans le même terminal (dossier de la clé), tape cette commande : elle copie le fichier de la clé, transformé en texte, dans le presse-papiers, **sans l'afficher** :
   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\rendo.keystore")) | Set-Clipboard
   ```
2. Sur https://github.com, dépôt `rendo` > **Settings** > **Secrets and variables** > **Actions** > onglet **Secrets** > **« New repository secret »** :
   - *Name* : `ANDROID_KEYSTORE_BASE64` ; *Secret* : coller (Ctrl+V) ; **« Add secret »** ;
   - de nouveau **« New repository secret »** : *Name* : `ANDROID_KEYSTORE_PASSWORD` ; *Secret* : ton mot de passe (copié depuis ton gestionnaire de mots de passe) ; **« Add secret »**.
3. Vide le presse-papiers : dans le terminal, `Set-Clipboard -Value " "`. Si l'historique du presse-papiers est activé (Win+V), ouvre-le et choisis « Effacer tout ».
4. Même page, onglet **Variables** > **« New repository variable »** : *Name* : `ANDROID_SITE_HOST` ; *Value* : l'adresse de la recette sans `https://` (par exemple `rendo-recette.onrender.com`) ; **« Add variable »**.

GitHub ne réaffiche jamais un secret : pour le changer, on le remplace (« Update »).

#### Étape 4 : fabriquer l'appli (ordinateur, 10 minutes dont 7 d'attente)
1. GitHub > dépôt `rendo` > onglet **Actions** > à gauche **« Release »** > bouton **« Run workflow »**.
2. *Use workflow from* : **`develop`** ; *Version de l'appli* : laisser vide la première fois (version 0.1.0) ; bouton vert **« Run workflow »**.
3. Attends la coche verte (environ 5 à 7 minutes). Croix rouge : ouvre le run, copie les dernières lignes de l'étape en rouge et donne-les au chef de projet (elles ne contiennent ni la clé ni le mot de passe). Les causes les plus probables y sont écrites en français (secret absent, mauvais mot de passe, adresse absente).
4. En bas de la page du run, partie **Artifacts** : télécharge **`appli-android`** (un fichier `.zip`, gardé 3 jours) et décompresse-le. Il contient `rendo-0.1.0.apk`, `rendo-0.1.0.aab` et `empreinte-sha256.txt`.

#### Étape 5 : donner l'empreinte à la recette (ordinateur, 3 minutes)
1. Ouvre `empreinte-sha256.txt` (bloc-notes) et copie toute la ligne. (Autre moyen, dans un terminal ouvert dans le dossier de la clé : la commande de l'étape 1, point 2, puis `& $keytool -list -v -keystore rendo.keystore -alias rendo`, ligne `SHA256:`.)
2. Render > **`rendo-recette`** > **Environment** > **« + Add Environment Variable »** : *Key* : `ANDROID_CERT_SHA256` ; *Value* : coller la ligne ; **« Save and deploy »** (une minute environ).
3. Vérifie dans ton navigateur : `https://<adresse de la recette>/.well-known/assetlinks.json` affiche une ligne de texte qui contient `ma.rendo.app` et ton empreinte. Si la page dit « Not found » : la valeur est mal copiée (il faut 32 paires séparées par « : »), ou le déploiement n'est pas fini.

À ce stade, une seule empreinte : la tienne. Au test interne du Play Store, garde-la et ajoute les trois de Google (`docs/play-store/pas-a-pas.md`, partie 3).

#### Étape 6 : installer l'appli sur ton téléphone (téléphone, 10 minutes)
1. **Désinstalle l'appli d'essai** « Rendo essai » du ticket 006 si elle est encore là (appui long sur son icône > « Désinstaller »).
2. Envoie-toi le fichier `rendo-0.1.0.apk` (le `.apk`, pas le `.aab`) : par exemple dépose-le dans ton Google Drive depuis l'ordinateur, ou branche le téléphone en USB et copie-le dans « Téléchargements ».
3. Sur le téléphone, ouvre le fichier (application **Fichiers** > Téléchargements, ou Drive). Android demande d'**autoriser l'installation d'applis depuis cette source** : touche **« Paramètres »**, active l'autorisation, reviens. Touche **« Installer »**. Si Play Protect affiche « Appli non reconnue » : **« Plus d'infos »** > **« Installer quand même »** (normal : l'appli ne vient pas encore du Play Store). Tu peux ensuite retirer l'autorisation donnée à Fichiers ou à Drive.
4. Ouvre **Rendo** depuis l'écran d'accueil.

**Ce que tu dois voir** (dis au chef de projet, point par point, ce que tu as vu ou pas : il le note dans la fiche du ticket 025) :
- l'icône **Rendo** (symbole prune sur fond crème), le nom « Rendo » dessous ;
- à l'ouverture, l'écran crème avec le symbole et « Rendo » dessous (sur certains téléphones, un instant le symbole seul avant, c'est Android qui le dessine). Pendant cet écran, l'heure et la batterie en haut sont presque invisibles (blanc sur crème) une à deux secondes : c'est connu ; dis seulement si cela te gêne ;
- un appui long sur l'icône montre un raccourci « paramètres du site » (ou équivalent) : il vient de Chrome et doit rester (sans lui, l'appli ne démarre pas) ;
- puis la page de connexion ou ton agenda, **sans barre d'adresse en haut** : c'est la preuve que le lien entre le site et l'appli est vérifié ;
- connexion, agenda, réglages, notifications (ticket 024), en français puis en arabe ;
- un lien WhatsApp ou Google ouvre bien WhatsApp ou la page de Google, et le bouton « retour » du téléphone revient en arrière dans l'appli de façon logique ;
- en mode avion : la page « hors ligne » de Rendo (ticket 023), pas un écran de Chrome.

**Si une barre d'adresse s'affiche en haut** : l'empreinte n'est pas (ou pas encore) reconnue. Vérifie l'étape 5 (adresse `assetlinks.json` ; appli installée depuis le Play Store : quatre empreintes attendues), puis désinstalle et réinstalle l'appli (Android garde le premier résultat de la vérification un moment). L'appli reste utilisable avec la barre en attendant.

**Nouvelle version plus tard** : relance l'étape 4 (avec une version plus haute si tu veux la distinguer), puis l'étape 6 sans désinstaller : la nouvelle version s'installe par-dessus et garde ta connexion. Elle doit être signée par **la même clé** : c'est pour cela qu'il faut la garder.

### Retirer le service worker en urgence (point de la revue du ticket 023)
Le **service worker** est un petit programme que le site installe dans le navigateur et dans l'appli : il ne garde aucune donnée (aucun cache) et sert seulement la page « hors ligne » (et, au ticket 024, les notifications). S'il posait un jour un problème grave (pages qui ne s'ouvrent plus, par exemple) :
- **Pour un seul téléphone, tout de suite** : dans Chrome, menu ⋮ > Paramètres > Paramètres des sites > Tous les sites > l'adresse du site > **« Effacer et réinitialiser »**. Dans l'appli Rendo : Paramètres du téléphone > Applications > Rendo > Stockage > **« Gérer l'espace »** (ouvre les réglages de Chrome pour le site) > **« Effacer et réinitialiser »**. La personne devra se reconnecter.
- **Pour tout le monde (correctif, le développeur)** : un ticket `hotfix/…` remplace le contenu de `/sw.js` (`apps/web/src/app/sw.js/route.ts`) par un script qui se retire lui-même (à l'installation : `self.skipWaiting()` ; à l'activation : `self.registration.unregister()`, puis rechargement des pages ouvertes par `clients.matchAll()` et `client.navigate(client.url)`) **et** retire l'inscription faite par les pages (`installable/service-worker-registration.tsx`), sinon elles le réinscriraient. `/sw.js` n'est jamais gardé en cache (`no-cache`, `updateViaCache: "none"`) : chaque téléphone qui ouvre le site prend le script de retrait à sa visite suivante. Ne **pas** se contenter d'effacer `/sw.js` (réponse 404) : le navigateur garde alors l'ancien service worker. Une fois la cause corrigée, une version suivante remet le vrai service worker.

### Actions réservées au porteur (dans l'ordre)
1. Créer les comptes (dépôt, boutique, services).
2. Régler le dépôt GitHub (branche par défaut, rétention, actions autorisées, budget, protection des branches) : liste dans « Réglages du dépôt à faire par le porteur » ci-dessus.
3. Autoriser chaque envoi (`git push`), ouverture et fusion de PR.
4. **Comptes des services** (Resend, domaine, Meta, LiveKit, Google) et production : « Ouvrir les comptes, dans l'ordre » ci-dessus.
5. **Recette Render** : la créer depuis le Blueprint (une fois, après la fusion du ticket 005), recréer la base gratuite tous les 30 jours, saisir les clés des services au fil des tickets de branchement, valider le passage en payant avant l'étape 5. Pas-à-pas : « Recette en ligne (Render) » ci-dessus.
6. **Essai 006** : saisir les trois réglages d'essai chez Render, montrer la branche d'essai, installer l'appli d'essai sur le téléphone, faire les essais, puis tout remettre en ordre. Pas-à-pas : « Essai 006 » ci-dessus.
7. **Appli Android** (ticket 025) : créer et garder la clé de signature ; saisir `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD` (secrets) et `ANDROID_SITE_HOST` (variable) dans GitHub, puis `ANDROID_CERT_SHA256` chez Render (ton empreinte, puis les trois de Google au ticket 026) ; lancer `release.yml` ; installer l'appli sur le téléphone et l'essayer. Pas-à-pas : « Procédure pas à pas : appli Android » ci-dessus.
8. Publier sur le Play Store (ticket 026) : textes, questionnaires et pas-à-pas dans [`docs/play-store/`](play-store/pas-a-pas.md).

## Points à trancher
- **Conditions d'utilisation** (décision du porteur) : le site n'a pas cette page. Les documentations de Meta et de Google se contredisent sur son caractère obligatoire (sources dans la fiche 028-c, « Décisions ») ; Google Play ne la demande pas dans la page lue. Proposition : une page courte, par un ticket (texte du PO), avant le 021-z si possible, au plus tard avant la production.
- **Boîte `contact@rendo.ma`** : à ouvrir avant de poser cette adresse dans `CONTACT_EMAIL`.
