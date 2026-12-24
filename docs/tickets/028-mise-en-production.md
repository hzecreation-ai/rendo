# Ticket 028 — Mise en production : nom de domaine, environnement de production, vrais comptes

- **Statut** : à faire
- **Taille** : S
- **Étape** : 10 — Prêt pour le pilote
- **Ticket parent** : aucun
- **Dépendances** : 028-a, 028-b, 028-c, 012, 013, 021-z, 022-z, 025, 027-z, 040-z (ajouté le 2026-12-15 ; 040 est devenu une fiche parent le même jour : `PRO_WHATSAPP_LOGIN_VISIBLE` et `CLIENT_ACCOUNT_VISIBLE` **vrais** en production dès l'ouverture) ; actions du porteur : nom de domaine acheté ; production ouverte chez Render ; vérification de l'entreprise chez Meta, numéro WhatsApp dédié et nom affiché accepté ; projet LiveKit de production (région UE) ; domaine vérifié chez Resend ; écran d'autorisation Google publié (il demande une page d'accueil et une page de confidentialité sur le domaine : tickets 033 et 037) ; 036 (suppression de compte) ; toutes les clés de production saisies par le porteur
- **Besoins** : périmètre points 1 à 7 ; architecture parties 5.3, 5.4, 8, 12.2 ; ADR 002, 003, 004, 005
- **Recette PO** : requise (essai complet en production avant ouverture au pilote)
- **Branche** : `ci/028-mise-en-production`

## Besoin (porteur)
« Livraison : version taguée, build signé, publication par le porteur » (processus, `CLAUDE.md`).

## Objectif
Un environnement de production identique à la recette existe sur le vrai nom de domaine, branché sur les comptes de production ; il n'est mis à jour qu'à partir de `main` après une version taguée et l'accord du porteur. Réalisé par le `devops`.

## Critères d'acceptation
*Depuis le 2026-12-24, la préparation est dans les sous-tickets 028-a (gardes), 028-b (plan Render) et 028-c (pas-à-pas). Il ne reste ici que ce qui attend les comptes, le domaine et la dépense.*
- [ ] CA1 : Blueprint de production **créé par le porteur** à partir de `render.production.yaml` (dépense) ; site, tâche planifiée et base en ligne, déployés depuis `main` seulement ; sauvegarde continue active, vérifiée. *Écriture du fichier **déplacée au 028-b**.*
- [ ] CA2 : nom de domaine relié en HTTPS ; adresse du site mise à jour partout où elle sert (liens partagés, aperçu, `assetlinks.json`, adresses de retour Google, webhooks Meta et LiveKit).
- [ ] CA3 : modèles WhatsApp soumis et acceptés sur le compte de production (`fr`, `ar`) ; webhook de production déclaré ; limite d'envoi notée.
- [ ] CA4 : pas-à-pas suivi par le porteur, toutes les clés de production saisies ; écarts corrigés dans `docs/deploiement.md`. *Rédaction **déplacée au 028-c**.*
- [ ] CA4 bis : en production seulement, `sitemap.xml` et `robots.txt` de la page de présentation (ticket 033) servis sur le vrai domaine ; adresses de la page de confidentialité et de `/suppression-compte` reportées dans la console Google Play et l'écran d'autorisation Google.
- [ ] CA5 : surveillance : `/api/health` surveillée par l'hébergeur ; alerte en cas de panne envoyée au porteur (moyen fourni par Render, à vérifier).
- [ ] CA5 bis : l'espace Render de production est en offre **Hobby**, vérifié dans le tableau de bord ; après l'ouverture d'un lien personnel et une recherche sur P7, les journaux du site ne montrent ni jeton, ni texte cherché, ni adresse IP ; aucun envoi des journaux vers un service tiers (voir « Décisions », 2026-12-24).
- [ ] CA6 : essai complet en production par le porteur et le PO (parcours des sept points en `fr` et `ar`) avant d'ouvrir à de vrais professionnels ; données d'essai supprimées ensuite.
- CA7 (jeu de démonstration jamais chargé en production ; revue + QA du ticket 005, 2026-12-14) : **déplacé au 028-a** (refus de `db:seed` sans `DEMO_DATA=allowed`) **et au 028-b** (`db:seed` absent du plan).
- [ ] CA8 : vérifié en production : aucun professionnel de démonstration en base ; la garde du 028-a passe avec les vrais réglages.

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
- 2026-12-24, architecte (question de la QA du 026-a, journaux de Render) : **rester en espace Hobby ; aucun code à changer, pas de nouveau ticket.**
  - Render ne journalise chaque requête publique qu'à partir de l'espace Pro : méthode, statut, URL demandée, hôte et chemin ; une adresse IP (`clientIP`) figure dans un exemple. Sa documentation ne dit rien de la partie `?…` de l'URL, ni d'un masquage, ni d'un moyen de couper ces journaux ([documentation](https://render.com/docs/logging), lue le 2026-12-24 ; une [demande d'option pour les couper](https://feedback.render.com/features/p/option-to-disable-automatic-http-logs) y est sans réponse). Il faut donc supposer que tout serait gardé, 14 jours.
  - Seraient alors écrits en clair : les jetons de `/rdv/…` et `/visio/…` (la base n'en garde que l'empreinte), le nom ou le numéro cherché sur P7 (`?q=`), et l'adresse IP.
  - **Avant tout passage en Pro** : ouvrir un ticket qui sort la recherche P7 de l'URL, demander à Render si ces journaux peuvent être coupés ou masqués, traiter les jetons des liens (ils sont forcément dans l'adresse ouverte depuis WhatsApp), et revoir la page « Confidentialité » (durée de 7 jours, adresse IP).
  - L'offre de l'espace est distincte de celle des services : le site et la base payants restent possibles en Hobby.
- 2026-12-24, architecte (tri `docs/revues/2026-12-24-tri-code-sans-comptes-architecte.md`) : préparation sortie vers 028-a, 028-b et 028-c. La production est décrite dans `render.production.yaml`, pas dans `render.yaml`. Le contrôle de `SITE_URL` demandé le 2026-12-15 (ticket 011) est fait au 028-a ; la lecture de `X-Forwarded-For` derrière Render reste à vérifier ici.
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
