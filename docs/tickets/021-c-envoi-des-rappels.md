# Ticket 021-c — Tâche planifiée : envoi des rappels dus et du message d'annulation

- **Statut** : à faire
- **Taille** : M
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : 021
- **Dépendances** : 004, 005, 015, 018, 021-a, 021-b
- **Besoins** : périmètre point 4 ; précisions « deux rappels » et « quand le professionnel annule » ; architecture parties 5.2, 6.1, 8.1 (hors réseau, 3 tentatives), 10 ; ADR 002, 004, 006
- **Recette PO** : requise (variables des modèles : nom du professionnel, date, heure du Maroc dite en clair)
- **Branche** : `feature/021-c-envoi-des-rappels`

## Besoin (porteur)
« Le rappel part tout seul par WhatsApp » (décision 16.4) ; « Le professionnel n'a rien à faire : le rappel part tout seul » (`docs/besoins.md`, parcours 2).

## Objectif
Toutes les 5 minutes, la tâche planifiée envoie les messages dus (`Reminder` `PLANNED` dont l'heure est passée) : rappels de la veille et d'une heure avant, et messages d'annulation par le professionnel. Chaque envoi est tracé et compté. En recette, les envois vont au faux.

## Critères d'acceptation
- [ ] CA1 : script `apps/jobs` lancé toutes les 5 minutes par **une seule** tâche planifiée qui fait aussi les purges quotidiennes (décision de l'architecte du 2026-12-16 ci-dessous ; bloc écrit dans `render.yaml`, activé par le ticket « Passer la recette en payant ») ; sélection `FOR UPDATE SKIP LOCKED` : deux exécutions simultanées n'envoient jamais deux fois le même message (test d'intégration).
- [ ] CA2 : variables du message calculées sur le serveur : nom du professionnel, date et heure **à l'heure du Maroc** avec la mention « heure du Maroc » (texte `time.oneZone` du ticket 003), quel que soit le fuseau enregistré du client (décision 25) ; langue du rendez-vous.
- [ ] CA3 : modèle choisi par la règle du ticket 004 (`rappel_sur_place` tant que la visio n'est pas visible) ; pour `rappel_visio`, lien personnel `JOIN_VIDEO` créé (ticket 021-b) et passé en variable du bouton ; pour chaque rappel, lien personnel `MANAGE` (écran C4) créé et placé selon la décision du ticket 021-e (corps du message ou bouton lien).
- [ ] CA4 : avant l'envoi, le rendez-vous est revérifié : annulé ou passé → `SKIPPED` (sauf le message d'annulation). Cette vérification est refaite avant **chaque** envoi, y compris un nouvel essai après un échec : un rappel en échec puis rendez-vous annulé n'est jamais envoyé (test) (recette PO du ticket 004, 2026-12-14 ; `getRemindersToSkip` ne saute que les rappels `PLANNED`).
- [ ] CA5 : succès → `SENT`, `sentAt`, `waMessageId` ; un `UsageEvent` `WA_UTILITY` (refId = id du `Reminder`) ; échec → nouvel essai au passage suivant, 3 tentatives au plus sur 30 minutes, puis `FAILED` avec `errorCode` ; numéro sans WhatsApp → `FAILED` sans nouvel essai.
- [ ] CA6 : un message dû depuis plus longtemps que sa raison d'être (rappel « une heure avant » après le début du rendez-vous) → `SKIPPED`.
- [ ] CA7 : journaux sans numéro complet ni jeton.
- [ ] CA8 : tests (faux client WhatsApp, horloge simulée : veille, une heure avant, annulation, échec puis réussite, trois échecs, double exécution) ; suite complète verte ; en recette, les messages du faux apparaissent dans le journal du serveur.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : Meta injoignable
- [x] États vide, chargement, erreur : aucun message dû ; erreurs de Meta
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : 500 messages dus au même passage ; nom en arabe
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche) : variables en `fr` et `ar`

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| Modèle `rappel_sur_place` (fr, ar) : corps et boutons « Je confirme », « J'annule » | à fixer par le PO, vouvoiement, catégorie utilitaire sans contenu promotionnel | ☐ |
| Modèle `rappel_visio` (fr, ar) : corps et boutons « Je confirme », « J'annule », « Rejoindre la visio » | à fixer par le PO | ☐ |
| Modèle `annulation_par_le_professionnel` (fr, ar) : corps, sans bouton | à fixer par le PO | ☐ |
| Format de l'heure dans le message | texte `time.oneZone` du ticket 003 (« 17 h 00 (heure du Maroc, GMT) »), dit une fois dans le message, précédé de la date au Maroc (« mardi 19 janvier ») ; texte exact du message à fixer avec les modèles | ☐ |

## Hors périmètre
- Réception des réponses (021-d) ; branchement réel (021-z).
- SMS de secours, rappels depuis le numéro du professionnel (partie 13.4).
- Heure du client à l'étranger (décision 25) : le rappel donne l'heure du Maroc à tous les clients.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-16, architecte (question du chef de projet sur la purge du ticket 021-b, CA4) : **une seule tâche planifiée pour tout `apps/jobs`** (option b), ce que prévoyait déjà l'architecture (partie 4 : « tâche planifiée : envoi des rappels dus, purge des jetons expirés »).
  - **Ce que fait ce ticket** : un point d'entrée unique de `run-job.mjs` (nom au choix du développeur, par ex. `scheduled`) qui, à chaque passage, envoie les messages dus, puis, **si l'heure GMT est 3 h** (passages de 03:00 à 03:55), lance `daily-purge` (liens personnels expirés, ticket 021-b) et la purge des compteurs de limitation de débit (`deleteExpiredRateLimitCounters`, décision du 2026-12-15). Les purges sont sans effet quand il n'y a plus rien à effacer : les douze passages de cette heure-là ne coûtent rien de plus et une heure de passage retardée ne fait pas sauter la purge du jour. Aucun état à garder, aucune tâche de plus. Un échec de purge est journalisé (sans jeton ni numéro) et n'empêche jamais l'envoi des rappels : les rappels passent en premier. Test : purge lancée à 03:00 et 03:55 GMT, pas à 02:55 ni à 04:00 (horloge simulée).
  - **`render.yaml`** : le bloc en commentaire `rendo-recette-purge` (ticket 021-b) est remplacé ici par un seul bloc `rendo-recette-jobs`, toujours **en commentaire**, `schedule: "*/5 * * * *"`, commande du point d'entrée unique, variables `DATABASE_URL` et celles de WhatsApp du ticket 021-a. Il est activé (retirer les « # ») par le ticket « Passer la recette en payant » (`docs/deploiement.md`), pas par ce ticket.
  - **Raisons** : une tâche planifiée Render coûte au moins 1 $/mois chacune et est reconstruite à chaque fusion dans `develop` (temps de build en plus) ; deux tâches pour la même base et le même code n'apportent rien ; la purge n'est pas urgente (un lien expiré est déjà refusé à la lecture, CA3 du 021-b).
  - **Vérifié le 2026-12-16** dans https://render.com/docs/cronjobs : 1 $/mois minimum par tâche planifiée, facturée à la seconde ; horaires en **UTC** (= heure du Maroc, GMT) ; jamais deux passages de la même tâche en même temps (un passage dû attend la fin du précédent : `FOR UPDATE SKIP LOCKED` reste utile pour un lancement à la main pendant un passage) ; arrêt d'office après 12 h.
  - **Sur la recette gratuite, la tâche des rappels ne tourne pas** : l'offre gratuite n'a pas de tâche planifiée, et un site gratuit qui s'endort après 15 minutes ne peut pas la remplacer. Alternative écartée : un déclenchement planifié par GitHub Actions appelant une adresse du site (retards fréquents, passages sautés, adresse à protéger, recette différente de la production). Ce ticket se développe et se teste **en local** (`pnpm --filter @rdv/jobs …`, horloge simulée) ; la partie « en recette » du CA8 se vérifie après le passage en payant.
  - **Conséquence pour le porteur** : le passage de la recette en payant (prévu « juste avant l'étape 5 » dans `docs/deploiement.md`, décision du 2026-12-14) doit être fait **avant la vérification en recette de ce ticket, et au plus tard avant le ticket 021-z** (l'essai réel du 021-z demande la tâche toutes les 5 minutes, un site qui ne s'endort pas pour recevoir les réponses de Meta du 021-d, et une base qui ne disparaît pas au bout de 30 jours). Coût de la recette payante : site 7 $ + base 6 $ + une tâche planifiée ≈ 1 $ = **≈ 14 $/mois (≈ 140 DH)**, le même montant que la production du pilote (architecture, partie 8.4), donc dans le budget validé. Production du pilote : la même tâche unique, ≈ 1 $/mois.
- 2026-12-15, chef de projet (revue + QA du ticket 008) : brancher dans la tâche planifiée la purge des compteurs de limitation de débit (`deleteExpiredRateLimitCounters`, `packages/db`), écrite au ticket 008 et appelée par rien pour l’instant.
- 2026-12-14, PO : le lien personnel `MANAGE` (écran C4) est placé **dans le texte** des deux modèles de rappel, en fin de message, sur une ligne à part ; **pas de bouton lien de plus**. Raison [F] : au-delà de trois boutons, WhatsApp n'en montre que deux et cache les autres derrière « Voir toutes les options » ; le bouton « Rejoindre la visio » ne serait plus à un geste (S-007). Pas de lien dans `annulation_par_le_professionnel`.
- 2026-12-14, PO : les deux modèles de rappel disent que ce numéro n'envoie que des rappels et ne lit pas les messages, et invitent à contacter directement le professionnel (S-008). Texte exact fixé juste avant le développement.
- 2026-12-14, PO : le texte de `rappel_sur_place` ne mentionne jamais le lieu (« sur place ») : il sert aussi aux rendez-vous en visio tant que la visio est cachée (ticket 004, CA6).
- 2026-12-14, PO (recette des tickets 003 et 004) : les modèles de rappel donnent **la date et l'heure** du rendez-vous, jamais « demain », « ce soir » ni « dans une heure » [P] (S-018). Raisons : le rappel de la veille part 24 h avant l'instant (ADR 006) et peut tomber le même jour à la montre d'un client dont le pays change d'heure ; la tâche passe toutes les 5 minutes et un nouvel essai peut partir jusqu'à 30 minutes plus tard. Heure écrite avec les textes `time.*` du ticket 003 (le Maroc toujours en clair) ; aucun nom de fuseau d'`Intl`.
- 2026-12-14, PO : décision 25 du porteur appliquée. Les rappels et le message d'annulation donnent la date et l'heure **du Maroc**, avec `time.oneZone` (« 17 h 00 (heure du Maroc, GMT) ») ; plus de `time.twoZones` ni `time.twoZonesOtherDay`, plus de « chez vous » ni de date dans le calendrier du client (CA2 et « Textes exacts » réécrits) [P] (S-026). La règle « date et heure, jamais demain ni dans une heure » reste (S-018) : la tâche peut envoyer jusqu'à 30 minutes en retard, et un client hors du Maroc lit le message à une autre heure que la sienne.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
- 2026-12-14, chef de projet : décision 26 du porteur : sur les écrans du client et dans les rappels, le fuseau est précisé : « heure du Maroc, GMT » (fr) / « بتوقيت المغرب، GMT » (ar, à faire relire) ; aucune mention de l'heure sur les écrans du professionnel.
