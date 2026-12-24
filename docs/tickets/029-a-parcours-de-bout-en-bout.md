# Ticket 029-a — Parcours de bout en bout des sept points, tous interrupteurs allumés

- **Statut** : en revue
- **Taille** : M
- **Étape** : 10 — Prêt pour le pilote
- **Ticket parent** : 029
- **Dépendances** : 027-x, 040-y
- **Besoins** : périmètre points 1 à 7 et précisions ; architecture partie 11
- **Recette PO** : sans objet (la recette générale est au 029)
- **Branche** : `feature/029-a-parcours-de-bout-en-bout`

## Besoin (porteur)
« Une appli tellement simple à utiliser et ergonomique que ça donne envie de l'utiliser ! » (décision 7).

## Objectif
Chaque point du périmètre a son parcours automatique complet, sur un site réglé **comme la future production** (tous les interrupteurs allumés), avec des services faux. Réalisé par l'agent `qa` ; chaque défaut devient une fiche `BUG-NNN`.

## Périmètre
1. Un serveur de test où **tous** les interrupteurs sont allumés ensemble. Aujourd'hui aucun des quatre serveurs ne l'est.
2. Un parcours par point (1 à 7) et par précision : deux rappels, notification du professionnel, annulation par le professionnel, compte client, thèmes, confidentialité, visio et sur place par plage.
3. Corriger et supprimer, de bout en bout : nom corrigé visible dans le rappel suivant, client supprimé, compte de professionnel supprimé, compte client supprimé.
4. Tableau « point du périmètre → specs » dans `docs/tests.md`.

## Fichiers concernés
- `e2e/playwright.config.ts` : cinquième serveur (port +4) et sa marque, par exemple `@all-on`
- `e2e/tests/parcours-*.spec.ts` (nouveaux) ; aides existantes `e2e/tests/helpers/` et `e2e/tests/support/`
- `e2e/scripts/split-tests.mjs` et `.github/workflows/ci.yml` si la répartition en 12 parties l'exige
- `docs/tests.md`
- Specs à réutiliser, pas à recopier : réservation sans compte, état des rappels, votre rendez-vous, visio, agendas, vos clients, supprimer, compte client, menu thème, confidentialité, présentation

## Critères d'acceptation
- [x] CA1 : `REMINDERS_VISIBLE`, `VIDEO_VISIBLE`, `CLIENT_ACCOUNT_VISIBLE`, `PRO_WHATSAPP_LOGIN_VISIBLE` et les affichages de l'agenda allumés sur le même serveur ; services faux (LiveKit local) ; la garde de production n'est pas activée.
- [x] CA2 : chaque point et chaque précision a au moins un parcours complet, du premier écran au résultat vu par l'autre personne. Ce qu'une spec existante prouve déjà est cité, pas réécrit.
- [x] CA3 : Chromium et WebKit, téléphone et ordinateur, `fr` et `ar`. La combinaison complète n'est pas exigée pour chaque parcours : répartition écrite et justifiée, chaque valeur couverte.
- [x] CA4 : corriger et supprimer couverts, tâche planifiée lancée par le test (rappels et effacement).
- [ ] CA5 : le temps de la CI est mesuré avant et après ; au-delà de 10 % de plus, réduire ou en parler au chef de projet.
- [x] CA6 : un défaut trouvé = une fiche `BUG-NNN` et son test reproducteur désactivé, selon `docs/tests.md`, partie 1.2.
- [ ] CA7 : `pnpm check` et `pnpm test:e2e` verts ; trois lancements de suite sans échec.

## Tests attendus
Ce ticket est lui-même fait de tests. Règles de `docs/tests.md`, partie 1.2 : indépendance de l'heure et de minuit, attente du focus avant la saisie, aucun réseau extérieur, contre-épreuve pour chaque parcours.

## Sécurité
Valeurs de test évidentes, aucune vraie clé. Données fictives, adresses en `.invalid`.

## Changement visible
Non. Aucune capture.

## Travail en parallèle
- Seul ticket à modifier `e2e/playwright.config.ts`.
- `docs/tests.md` : aussi 029-b, 029-c et 029-d ; une partie par ticket, petite fusion.

## Conditions de vérification
- [x] Hors ligne / réseau lent : au moins la réservation et la visio
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [ ] Police agrandie, clavier et lecteur d'écran : 029-b et 029

## Textes exacts
Aucun nouveau texte.

## Hors périmètre
- **Le verdict final** : il se donne au 029, après les essais réels.
- Corriger les défauts ; accessibilité (029-b), performance (029-c), sécurité (029-d).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte : reprend le CA1 et la partie automatique du CA2 ter du 029. Un cinquième serveur est préféré au changement des quatre autres, dont les marques servent aux tests existants.

## Réalisation (agent qa, 24/12/2026)
Douze parcours, chacun en français et en arabe : 24 tests. Détail, répartition, tableau « point du périmètre → specs » et contre-épreuves : `docs/tests.md`, partie 7.75. Aucun code du produit modifié. **Aucun défaut du produit trouvé** : pas de fiche `BUG` (CA6 sans objet).

### Fichiers modifiés
- `e2e/playwright.config.ts` : cinquième serveur (port +4), sa base `…_all_on`, quatre projets « …-all-on », marque `@all-on:<projet>`
- `e2e/tests/parcours-reservation.spec.ts`, `parcours-rappels-et-visio.spec.ts`, `parcours-historique-et-compte.spec.ts`, `parcours-corriger-supprimer.spec.ts` (nouveaux)
- `e2e/tests/helpers/all-on.ts`, `scheduled-pass.mjs` (nouveaux) ; `client-login.ts` : envoi signé au webhook mis en commun
- `docs/tests.md` (7.75), `docs/deploiement.md` (cinq serveurs)

### Comment tester
`pnpm test:e2e parcours-`, avec le LiveKit local pour la visio.

### Résultats
Après la fusion de `develop` (027-x, 028-b/c, BUG-033, 058 PR 1) :
- Parcours : **24 sur 24, trois lancements de suite**, sans nouvel essai.
- Specs qui utilisent `client-login.ts` (`connexion-whatsapp-pro`, `suivi-envoi-et-code-email`, `numero-sans-whatsapp`) : 204 sur 204.
- `pnpm check` : vert, 3 113 tests.
- Contre-épreuves (faites avant la fusion) : un défaut par parcours, les 24 tests échouent sur la vérification visée ; code du produit restauré.
- Suite e2e complète : **non lancée en local**, à lire en CI.

### Temps de la CI (CA5)
- **Avant** : parties de 5 min 57 à 7 min 26 (run de la PR #128).
- **Répartition** : `split-tests.mjs --check 12` : 5 568 tests, 464 par partie, aucun perdu ni en double ; deux parcours par partie. `ci.yml` n'a pas à changer.
- **Après, estimation** : 270 à 310 s de test en tout, soit environ 12 s par partie à deux navigateurs en parallèle, plus le démarrage du cinquième serveur : environ 5 %, sous les 10 %. **À mesurer sur la PR** : la CI ne tourne pas sans envoi.

### Points d'attention pour la revue
- **CA5 et CA7 restent ouverts** jusqu'à la CI : temps réel et suite e2e complète (non lancée en local).
- La tâche planifiée tourne par `scheduled-pass.mjs`, qui appelle le vrai `runScheduledPass` mais pas `run-job.mjs` : lui n'a pas de dossier où lire les messages, donc pas de lien à suivre.
- « Le temps passe » en reculant les dates d'un seul rendez-vous en base ; l'horloge n'est pas simulée.
- La mise en route par les écrans n'est faite que par T029a-01 ; les autres parcours partent d'un professionnel connecté dont le profil et les plages sont écrits en base.
- Visio à deux sur Chromium seulement (BUG-016).
- **Poste de développement** : quand le conteneur `livekit` de `docker-compose.yml` tournait, Docker Desktop a cessé à plusieurs reprises de répondre sur tous ses ports, base partagée comprise ; retour environ une minute après son arrêt. Avec les seuls ports TCP publiés (sans `7882/udp`), aucun blocage sur tous les lancements suivants. Lien probable, cause non démontrée. Proposition : un ticket devops pour retirer ce port de `docker-compose.yml`. La CI n'est pas concernée (réseau de l'hôte).
- Les essais locaux ont tourné sur un PostgreSQL 18.0 temporaire hors Docker, pour ne pas dépendre de ce blocage ; la CI utilise la 18.7.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
