# BUG-060 — Deux tests échouent de temps en temps, dont un par la faute du produit (Safari ramenait sur l'agenda)

- **Statut** : revue + QA à faire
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
