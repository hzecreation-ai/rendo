# Ticket 028 — Mise en production : nom de domaine, environnement de production, vrais comptes

- **Statut** : à faire
- **Taille** : S
- **Étape** : 10 — Prêt pour le pilote
- **Ticket parent** : aucun
- **Dépendances** : 012, 013, 021-z, 022-z, 025, 027-z, 040-z (ajouté le 2026-12-15 ; 040 est devenu une fiche parent le même jour : `PRO_WHATSAPP_LOGIN_VISIBLE` et `CLIENT_ACCOUNT_VISIBLE` **vrais** en production dès l'ouverture) ; actions du porteur : nom de domaine acheté ; production ouverte chez Render ; vérification de l'entreprise chez Meta, numéro WhatsApp dédié et nom affiché accepté ; projet LiveKit de production (région UE) ; domaine vérifié chez Resend ; écran d'autorisation Google publié (il demande une page d'accueil et une page de confidentialité sur le domaine : tickets 033 et 037) ; 036 (suppression de compte) ; toutes les clés de production saisies par le porteur
- **Besoins** : périmètre points 1 à 7 ; architecture parties 5.3, 5.4, 8, 12.2 ; ADR 002, 003, 004, 005
- **Recette PO** : requise (essai complet en production avant ouverture au pilote)
- **Branche** : `ci/028-mise-en-production`

## Besoin (porteur)
« Livraison : version taguée, build signé, publication par le porteur » (processus, `CLAUDE.md`).

## Objectif
Un environnement de production identique à la recette existe sur le vrai nom de domaine, branché sur les comptes de production ; il n'est mis à jour qu'à partir de `main` après une version taguée et l'accord du porteur. Réalisé par le `devops`.

## Critères d'acceptation
- [ ] CA1 : services de production Render (web, tâche planifiée, base PostgreSQL 18, Francfort) décrits dans `render.yaml`, déployés depuis `main` seulement ; sauvegarde continue active.
- [ ] CA2 : nom de domaine relié en HTTPS ; adresse du site mise à jour partout où elle sert (liens partagés, aperçu, `assetlinks.json`, adresses de retour Google, webhooks Meta et LiveKit).
- [ ] CA3 : modèles WhatsApp soumis et acceptés sur le compte de production (`fr`, `ar`) ; webhook de production déclaré ; limite d'envoi notée.
- [ ] CA4 : pas-à-pas complet pour le porteur dans `docs/deploiement.md` (chaque compte, chaque clé, dans l'ordre), vérifié dans les documentations officielles le jour du ticket (dates notées) ; aucune clé dans le dépôt.
- [ ] CA4 bis : en production seulement, `sitemap.xml` et `robots.txt` de la page de présentation (ticket 033) servis sur le vrai domaine ; adresses de la page de confidentialité et de `/suppression-compte` reportées dans la console Google Play et l'écran d'autorisation Google.
- [ ] CA5 : surveillance : `/api/health` surveillée par l'hébergeur ; alerte en cas de panne envoyée au porteur (moyen fourni par Render, à vérifier).
- [ ] CA6 : essai complet en production par le porteur et le PO (parcours des sept points en `fr` et `ar`) avant d'ouvrir à de vrais professionnels ; données d'essai supprimées ensuite.
- [ ] CA7 : la commande de build de production ne charge **jamais** le jeu de démonstration (`db:seed` absent) ; garde-fou explicite : le chargement refuse quand `RENDER=true` sans l'accord `DEMO_DATA=allowed`, déclaré pour la recette seulement (revue + QA du ticket 005, 2026-12-14).

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur

## Textes exacts
Aucun nouveau.

## Hors périmètre
- Encaissement de l'abonnement, plafond mensuel (après le pilote).
- Formalité auprès de la CNDP : action du porteur (voir LISEZMOI), pas un ticket de code.

## Questions au porteur
Aucune nouvelle (voir LISEZMOI).

## Décisions
- 2026-12-15, chef de projet (revue + QA du ticket 033) : poser `SITE_URL=https://rendo.ma` et `SEARCH_INDEXING=1` **au build et à l’exécution** (la page de présentation les lit à la construction, `robots.txt` et `sitemap.xml` à chaque requête) ; les ajouter à `render.yaml` et `docs/deploiement.md` (devops). Vérifier aussi que `RENDER_EXTERNAL_URL` existe pendant le build de la recette (sinon adresse canonique en `localhost`). Le ticket 013 (Google) doit être livré avant que la page soit publique (« Avec Google » y est promis).
- 2026-12-15, chef de projet (revue + QA du ticket 008) : vérifier en recette la lecture de l’adresse IP derrière le relais de Render (dernière valeur de `X-Forwarded-For`) : si elle est fausse, tous les professionnels partagent un seul compteur de limitation. Avec le nom de domaine définitif, poser `BETTER_AUTH_URL`.

- 2026-12-15, chef de projet (revue + QA du ticket 011) : l’écran P4 construit le lien de réservation avec `SITE_URL`, sinon `RENDER_EXTERNAL_URL`, sinon `localhost:3000`. Ici : poser `SITE_URL` en production et faire échouer le démarrage (ou au moins écrire une erreur au journal) si la production retombe sur `localhost` ; test.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
