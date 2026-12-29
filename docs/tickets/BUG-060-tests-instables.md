# BUG-060 — Deux tests échouent de temps en temps, dont un par la faute du produit (Safari ramenait sur l'agenda)

- **Statut** : terminé, fusionné le 29/12/2026 (PR #177)
- **Gravité** : mineure (produit : gêne rare sur Safari ; test : CI rouge sans raison)
- **Trouvé le** : 28/12/2026, pendant les tickets 059 (QA du 059-j pour l'agenda)
- **Tickets liés** : 016-c, 059-j, BUG-045, BUG-050
- **Branche** : `fix/BUG-060-tests-instables`

## 1. Agenda : `agenda-mois.spec.ts`, « ouverture selon l'appareil, puis mémoire par appareil »

**Obtenu** : sur WebKit, `page.goto` vers `/pro` « is interrupted by another navigation » vers `/pro?view=month&date=…`.

**Cause : le produit.** Le choix d'un affichage (Jour, Semaine, Mois) était retenu par une action serveur qui pose un cookie. L'adresse change pendant l'action ; Next.js relit alors toute la page **une seconde fois**, après la réponse de l'action. Si on quitte l'agenda pendant cette lecture, Safari la coupe, Next.js croit à une panne et recharge l'ancienne adresse : l'agenda revient à la place de la page demandée. Le test attendait la réponse de l'action, pas cette seconde lecture.

**Reproduit** : seconde lecture ralentie de 1,5 s, même message d'erreur 20 fois sur 20 sur WebKit (ordinateur et téléphone), 0 sur 20 sur Chromium. Sans la ralentir : 0 échec sur 120 ce jour-là (1 sur 30 et 5 sur 40 relevés au 059-j).

**Correction** : l'affichage est retenu par une requête simple, `POST /api/pro/agenda/affichage?view=…`, avec le même cookie. La page n'est plus relue. L'action serveur est supprimée ; sans JavaScript, rien ne change. Une ligne ajoutée à l'ADR 008.

**Test** : l'attente de la réponse est retirée, le test rouvre l'agenda dès que le cookie est posé. Nouveau test « retenu sans relire la page entière » : rouge avant (12 sur 12, quatre navigateurs), vert après.

## 2. `client-account.int.test.ts` : numéro déjà pris

**Cause : le test.** Numéros tirés au hasard parmi 9 millions, alors que tous les fichiers de `packages/db` partagent une base.

**Reproduit** en réduisant le tirage à 100 numéros : 10 lancements en échec sur 10, presque toujours `User_phoneNumber_key`. Au tirage d'origine, un doublon est rare.

**Correction** : `uniquePhone()` (`packages/db/src/testing.ts`), sans hasard : numéro du fichier donné par Vitest, puis compteur. Préfixe 068, qu'aucun numéro fixe ne porte. Même défaut corrigé dans 18 autres fichiers d'intégration, y compris une adresse IP tirée parmi 250.

**e2e** : la réservation du BUG-050 sert maintenant à tous les numéros marocains et canadiens et aux adresses IP. Les adresses e-mail étaient déjà uniques (UUID).

## 3. `indicateur-de-chargement.spec.ts`, « barre entre 100 et 200 ms » (ajouté le 29/12/2026, branche `fix/BUG-059-heures-coupees`)

**Obtenu** : en CI sur `develop`, webkit-phone, « Expected: >= 90, Received: 89 ».

**Cause : le test.** Il notait l'instant du clic en phase de remontée, sur la fenêtre, donc après le produit, qui lance son délai de 100 ms pendant ce même clic. Sur une machine lente, le début était noté trop tard et le délai mesuré trop court.

**Reproduit** : traitement du clic ralenti de 40 ms, 20 échecs sur 20 (environ 58 ms mesurés), sur les quatre navigateurs. Avec la correction, même ralentissement : 20 réussis sur 20.

**Correction** : l'instant est noté en phase de capture, avant le produit. Bornes de 90 et 200 ms inchangées. Aucune autre spec ne mesure un délai de cette façon.

**Vérifié** : 20 répétitions sur chacun des quatre navigateurs, 80 réussis sur 80 ; spec entière, 60 réussis sur 60.

## Tests
- Agenda, les deux tests, 20 répétitions sur chacun des quatre navigateurs : 160 réussis sur 160.
- `client-account.int.test.ts`, 20 lancements : 20 réussis.
- e2e `agenda-*`, `reserver-sans-compte`, `proposition-compte-client`, `site-installable`, `votre-profil`, `notifications`, `preuve-du-numero` : 792 réussis, 148 sautés, 0 échec.
- e2e `parcours-reservation`, `parcours-historique-et-compte`, `parcours-rappels-et-visio`, `administration-suspension` : 65 réussis, 3 sautés, 2 échecs. Les deux échecs sont l'entrée en visio (« point 5 »), qui demande un LiveKit local, absent de ce poste : à vérifier en CI.
- `pnpm check` : vert, 4 296 tests. Un premier passage avait relevé une vérification qui supposait un numéro en « 67 » ; elle compare maintenant le numéro exact.

## Limites
- Vitest en mode surveillance (`--watch`) relance sur la même base avec les mêmes numéros : relancer la commande. Aucun script du projet ne l'emploie.
- Les numéros déjà présents dans une base e2e locale avant ce correctif ne sont pas réservés. Une base neuve, comme en CI, n'est pas concernée.
- `captures-041` garde un tirage : c'est un numéro invalide, jamais enregistré.

## Comment tester
- `pnpm --filter @rdv/db test client-account.int.test.ts`
- `pnpm test:e2e agenda-mois -g "mémoire par appareil|sans relire" --repeat-each=20 --workers=2`
- Sur Safari : choisir « Mois », puis ouvrir aussitôt une autre page.

## Revue + QA (29/12/2026) : VERT
**Cause confirmée.** Ancien code remis le temps de l'essai, seconde lecture ralentie de 1,5 s : l'agenda revient à la place de « Clients » 10 fois sur 10 sur WebKit, 0 sur 10 sur Chromium ; l'action est bien suivie d'une relecture de page. Avec le correctif : 20 réussis sur 20, aucune relecture.

**Produit.** Mêmes options de cookie avec et sans JavaScript ; rien de retenu si l'interrupteur est éteint ou la valeur inconnue. Un appel depuis un autre site ne peut changer, au pire, que cette préférence, comme avec le lien d'avant.

**Corrigé pendant la revue (tests seulement)**
- Le nouveau test « mêmes options que sans JavaScript » était lui-même instable : il comparait deux échéances de cookie à la milliseconde (1 échec relevé). Horloge arrêtée dans ce test.
- `profil/actions.int.test.ts` tirait encore ses numéros au hasard : il emploie `uniquePhone()`.
- Test ajouté : quitter l'agenda aussitôt après le choix, puis y revenir par le menu.
- Cinq commentaires restés sans leur fonction, retirés.

**Numéros uniques.** 24 fichiers lancés ensemble : 24 numéros de fichier différents, aucun doublon. En e2e, la réservation par fichier vaut entre processus.

**Contre-épreuves**, toutes rouges, code remis : action serveur remise ; interrupteur ignoré ; valeur inconnue acceptée ; options du cookie retirées.

**Rejoué**
- e2e `agenda-*` et `retour-*` : 368 réussis, 72 sautés.
- e2e `reserver-sans-compte`, `proposition-compte-client`, `site-installable`, `votre-profil`, `notifications`, `agenda-mois` : 545 réussis, 107 sautés.
- Les tests d'origine de l'agenda et le nouveau, 8 répétitions sur quatre navigateurs : 96 réussis.
- `client-account.int.test.ts` : 15 lancements réussis sur 15. Tests d'intégration touchés : verts après la correction ci-dessus.
- e2e `administration-suspension`, `votre-abonnement` : 83 réussis, 3 sautés, 2 échecs, au même endroit dans les deux langues (« compte suspendu », CA7) : la salle de visio ne s'ouvre pas. LiveKit est absent de ce poste ; **à confirmer en CI**, comme les deux échecs du développeur, non rejoués.
- `pnpm check` : laissé à la CI.

**Guide d'ouverture (059-z, CA10).** Relu contre le code : textes d'écran, retrait et remise de la date, lecture des prix, plafond d'e-mails, pages publiques. Rien à corriger ; ni valeur réelle, ni détail exploitable. Les écrans de Render n'ont pas été essayés.
