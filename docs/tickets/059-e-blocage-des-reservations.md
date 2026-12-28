# Ticket 059-e — Réservations fermées : blocage sur le serveur

- **Statut** : revue + QA verte, à fusionner
- **Taille** : S
- **Ticket parent** : 059
- **Dépendances** : 059-a, 059-b, 059-c, 059-q
- **Besoins** : US-C1 (CA4), US-C2, US-P5 (CA2) ; ADR 010, partie 3
- **Recette PO** : sans objet (textes au 059-i)
- **Branche** : `feature/059-e-blocage-reservations`

## Objectif
Un professionnel suspendu, par la date ou à la main, ne peut plus recevoir de nouvelle réservation, quel que soit le chemin. Rien d'autre ne change.

## Critères d'acceptation
- [x] CA1 : `bookAppointment` relit les faits d'abonnement **sous le verrou des réservations** et lève `BookingClosedError` si `isBookingOpen` est faux. La date d'ouverture est un paramètre obligatoire : aucun appel ne peut l'oublier.
- [x] CA2 : une page C2 ouverte avant la suspension est refusée à l'envoi ; une demande directe aussi. Aucun rendez-vous ni rappel n'est créé, aucune notification ne part.
- [x] CA3 : le double envoi d'une réservation **déjà enregistrée** avant la suspension rend toujours sa confirmation.
- [x] CA4 : `getProfessionalSubscription(db, professionalId, réglages, maintenant)` rend l'état calculé ; il sert ici, au 059-i, au 059-j et au 059-o.
- [x] CA5 : `loadFreeSlots` ne rend aucun créneau si les réservations sont fermées. En attendant le 059-i, le client voit les textes existants (« aucun créneau libre », « créneau plus disponible »), jamais « pris ».
- [x] CA6 : compte suspendu, par la date **et** à la main : rappel envoyé, « Je confirme », « J'annule », annulation par le professionnel, lien personnel, visio, « Mes rendez-vous » et agenda inchangés.
- [ ] CA7 : aucun réglage posé et aucune suspension : comportement identique à aujourd'hui ; `pnpm check` et `pnpm test:e2e` verts.

**Formules (décision 59 ; ADR 010, partie 2 ter)**
- [x] CA8 : `bookAppointment` lève `VideoBookingClosedError` pour un rendez-vous en visio si `isVideoBookingOpen` est faux : même lecture et même verrou que CA1, juste après. Sur place : accepté.
- [x] CA9 : `loadFreeSlots` écarte les plages en visio dans ce cas. Page C2 déjà ouverte sur une visio : texte existant « créneau plus disponible », jamais la raison. `loadFreeSlots` dit aussi quand il n'existe **aucune plage ouverte** (sans visio et aucune sur place) : le 059-i montre alors la page fermée, et non « aucun créneau libre » (US-C3, CA2).
- [x] CA10 : visio déjà réservée, formule passée à « sans visio » : rappel, réponses, « Rejoindre », salle, agenda et double envoi de la réservation inchangés. Un test vérifie que le code de la visio et des rappels n'importe rien de l'abonnement.

## Fichiers concernés
- `packages/db/src/professional-scope.ts` (`bookAppointment`), `errors.ts`, `index.ts`, `index.test.ts`, `booking.int.test.ts`
- `apps/web/src/booking/booking-flow.ts`, `booking-services.ts`, `free-slots-loader.ts` et leurs tests ; `apps/web/src/app/(app)/[slug]/reserver/actions.ts`
- Nouveau : `apps/web/src/server/professional-subscription.ts`
- Appels existants de `bookAppointment` dans les tests : paramètre à ajouter

## Tests attendus
Intégration : suspension et réservation simultanées (l'une passe avant l'autre, jamais les deux) ; état changé par le seul passage du jour, sans aucune tâche ; CA6 pour les deux suspensions.

## Sécurité
La raison du refus n'est ni dans la réponse ni dans le journal lisible du client. Le blocage est sur le serveur, pas dans l'affichage.

## Changement visible
Non tant que rien n'est posé. Aucune capture.

## Travail en parallèle
Avec 059-d et 059-f (059-f ne touche pas `professional-scope.ts`).

## Textes exacts
Aucun nouveau.

## Hors périmètre
Textes et écran du client (059-i), bandeau du professionnel (059-j).

## Questions au porteur
Aucune.

## Décisions

## Réalisation
Faite le 2026-12-28.

**Fichiers**
- `packages/db/src/subscription-facts.ts` : `toSubscriptionFacts(faits, ouverture)`, seul assemblage des faits, et `getProfessionalSubscription(db, id, ouverture, maintenant)` (CA4). `SubscriptionOpening` accepte tel quel ce que rend `readSubscriptionConfig` ; pas ouvert donne `startsOn: null`.
- `professional-scope.ts` : `bookAppointment(réservation, ouverture, maintenant)` relit l'état sous le verrou et refuse par `BookingClosedError` ou `VideoBookingClosedError` (`errors.ts`). `BOOKING_LOCK_NAMESPACE` exporté dans le paquet, pour le 059-f.
- `apps/web/src/booking/free-slots-loader.ts` : `loadFreeSlots` rend `{ slots, isBookingClosed }` ; `checkSlotAt` suit la même décision et ne dit jamais « pris » pour une plage fermée.
- `booking-services.ts`, `booking-flow.ts` : refus rendu au client comme « créneau plus disponible » ; relecture par la clé avant, donc un double envoi garde sa confirmation.
- `[slug]/page.tsx`, `[slug]/reserver/page.tsx`, `actions.ts` : lecture des réglages seulement.
- `packages/db/src/testing.ts` : aides, dont `withoutSubscriptionTables`, qui rend les tables de l'abonnement illisibles.

**Écart avec la fiche** : `getProfessionalSubscription` est dans `@rdv/db`, pas dans `apps/web/src/server/professional-subscription.ts`. `bookAppointment` en a besoin dans sa transaction et la tâche planifiée (059-h) aussi ; dans le site, il aurait fallu un second assemblage.

**Requêtes ajoutées** (mesurées au pilote `pg`)

| Endroit | Avant | Après |
|---|---|---|
| C1, page publique | 3 | 6 : profil, registre, suspension ouverte |
| C2, créneau libre | + 2 | + 5 |
| C2, créneau pris ou indisponible | + 3 | + 5 : la seconde lecture des plages disparaît |
| `bookAppointment`, sous le verrou | 1 (suppression en cours) | 3, elle comprise |

Sur C1 et C2, elles partent en même temps que la lecture des plages et des rendez-vous. Les trois restent nécessaires avant l'ouverture : une suspension à la main ferme aussi. Relire le profil (déjà lu par le lien) coûte une requête ; gardé pour n'avoir qu'une lecture des faits.

**Comment tester**
- `pnpm --filter @rdv/db test closed` : refus, minuit, suspension et réservation simultanées (30 tours), et visio déjà réservée inchangée pour les trois fermetures (impayé, à la main, sans visio).
- `pnpm --filter @rdv/web test booking free-slots video-entry subscription-boundary` ; `pnpm --filter @rdv/jobs test send-due`.

**Résultat** : `pnpm check` vert, 3 561 tests. e2e `choisir-un-creneau` et `reserver-sans-compte` : 283 réussis, 89 sautés. **CA7 reste à cocher** : la suite e2e complète n'a pas été lancée sur le poste, elle revient à la CI.

**Points d'attention pour la revue**
- Compte en suppression : `bookAppointment` lève toujours `RecordNotFoundError`, comme avant (ticket 036), et non `BookingClosedError`.
- CA10 a deux preuves : aucun import (`subscription-boundary.test.ts`), et les mêmes gestes réussis avec les tables de l'abonnement illisibles.
- Aucun essai dans un navigateur d'un compte suspendu : les écrans sont au 059-i.

**Pour la suite**
- 059-f : prendre le verrou avec `BOOKING_LOCK_NAMESPACE` ; `toSubscriptionFacts` pour l'état avant et après.
- 059-h : `getProfessionalSubscription` avec les réglages de la tâche.
- 059-i : page fermée si `isBookingClosed` ; avec `?erreur=`, montrer `booking.error.closed`. Le parcours de C2 n'a rien à distinguer de plus.
- 059-j : `getProfessionalSubscription(db, id, readSubscriptionConfig(process.env, now), now)`. « Votre lien » doit suivre la règle d'`isBookingClosed` (visio fermée et aucune plage sur place).
- 059-r : `isVideoBookingOpen` est faux aussi pour un compte suspendu ; pour marquer les plages en visio, lire `isVideoIncluded`.

## Revue + QA (28/12/2026)

**Verdict : vert.** Le blocage est au bon endroit, sous le verrou, et rien ne change tant que l'abonnement n'est pas ouvert. Aucun défaut bloquant ni important. Reste la CI, qui lance la suite e2e complète (CA7).

### Tests
- `pnpm check` : vert, 3 617 tests réussis, 2 désactivés (BUG-053).
- e2e, Chromium et WebKit, téléphone et ordinateur : 621 réussis, 163 sautés, 0 échec. Réservation (C1, C2, C3, parcours complet), « Votre rendez-vous » (confirmer, annuler), annulation par le professionnel, « Mes rendez-vous », visio et rappels.
- Compte suspendu pendant que C2 est ouverte, essayé dans Chromium (téléphone) et WebKit (ordinateur) par un test temporaire, retiré ensuite : retour à C1 avec « aucun créneau libre », aucun rendez-vous, aucun mot sur la suspension dans la page. C2 rouverte renvoie à C1.

### Critères d'acceptation
- CA1 : ✅ état relu après la prise du verrou ; la réservation attend une suspension en cours, puis est refusée ; trente tours simultanés. Les deux paramètres sont obligatoires. `bookAppointment` est le seul chemin de réservation du site ; `createAppointment` n'est appelée que par des tests.
- CA2 : ✅ parcours, action serveur appelée directement et navigateur.
- CA3 : ✅ envoi suivant et envoi en conflit. Un cas de vitesse, plus ancien que ce ticket, reste ouvert : BUG-053.
- CA4 : ✅ l'écart d'emplacement (`@rdv/db`) est justifié : la transaction et la tâche en ont besoin.
- CA5 : ✅ une heure déjà prise n'est plus dite « prise » quand tout est fermé.
- CA6, CA10 : ✅ mêmes gestes réussis avec les tables de l'abonnement illisibles, et aucun import.
- CA7 : ⚠️ aucun réglage, réglage illisible, abonnement pas ouvert : réservation acceptée, `pnpm check` vert. À cocher quand la suite e2e complète est verte en CI.
- CA8, CA9 : ✅ refus à 0 h le premier jour sans visio, sur place accepté, plages en visio gardées en base.

### Requêtes et verrou : acceptables
- Sous le verrou, relevé au pilote `pg` : 3 lectures (profil, registre, suspension) au lieu d'une. Avec 24 lignes au registre, elles prennent environ 2 ms sur 10,5 ms de réservation, sur le poste. Le verrou est propre à chaque professionnel, donc aucun autre n'attend.
- Page publique : 3 lectures courtes, par clé ou par index, en même temps que les autres. Elles servent aussi avant l'ouverture, pour la suspension à la main. Rien à regrouper maintenant.

### Revue de code
Bloquant : aucun. Important : aucun.

Mineur :
- `booking-flow.ts`, `runBooking` : la clé n'est pas relue quand le créneau revérifié n'est plus libre. Un second envoi peut donc répondre « créneau pris » au client qui vient de réserver. Présent avant ce ticket : `BUG-053`.
- `[slug]/page.tsx` et `reserver/page.tsx` : aucun test ne prouve qu'elles lisent les réglages. Une erreur montrerait des créneaux que le serveur refuse. À couvrir au 059-i, avec la page fermée.
- Une ligne incohérente du registre arrêterait la réservation, même abonnement pas ouvert. Les contraintes de la base l'empêchent (059-b) : rien à faire.

### Règle en attente du porteur : le jour où le client réserve
Le code passe bien par `isVideoBookingOpen`, à deux endroits : `bookAppointment` et `free-slots-loader.ts`. Mais cette fonction ne reçoit que l'état du jour. Si c'est le **jour du rendez-vous** qui compte, il faudra lui donner cette date, et filtrer les créneaux un par un au lieu des plages.

Tests à changer dans ce cas :
- `booking-closed.int.test.ts` : « visio acceptée le dernier jour de l'essai… » (visio du 21 février acceptée le 4) ;
- `free-slots-loader.int.test.ts` : « sans visio : seules les plages sur place restent… » et « sans visio et aucune plage sur place… » (créneaux en visio encore montrés le 4 février) ;
- dans `domain` (059-q) : les tests d'`isVideoBookingOpen`.

Les tests de suspension et de visio déjà réservée ne changeraient pas.

### Ajouts de la QA
- `reserver/actions.int.test.ts`, 4 tests : l'action serveur appelée directement, avec les vrais réglages (absents, un illisible, ouverts et impayé, suspendu à la main). Avant, rien ne prouvait que l'action lisait les réglages.
- `booking-flow.test.ts`, 2 cas désactivés `BUG-053`, rouges quand on les active.

### Contre-épreuves
Six mutations, toutes annulées, `git diff` vide ensuite.

| Mutation | Tests rouges |
|---|---|
| état lu avant le verrou | 2 (`db`) |
| refus de la visio retiré de `bookAppointment` | 5 (`db`), 1 (`web`) |
| abonnement toujours considéré ouvert | 2 (`db`), 2 (`web`) |
| clé non relue après une fermeture | 1 (`web`) |
| l'action ne lit plus les réglages | 1 (`web`), le test ajouté par la QA |
| plages en visio non écartées | 2 (`web`) |

### Non vérifié
- Suite e2e complète : laissée à la CI.
- Site construit avec l'abonnement ouvert, dans un navigateur : prouvé seulement par l'action serveur et la base. À faire au 059-i.
- Appareil réel : sans objet, rien de visible ne change.
- Durées mesurées sur le poste, pas sur Render.
