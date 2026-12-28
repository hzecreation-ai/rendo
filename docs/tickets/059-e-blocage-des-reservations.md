# Ticket 059-e — Réservations fermées : blocage sur le serveur

- **Statut** : en cours
- **Taille** : S
- **Ticket parent** : 059
- **Dépendances** : 059-a, 059-b, 059-c, 059-q
- **Besoins** : US-C1 (CA4), US-C2, US-P5 (CA2) ; ADR 010, partie 3
- **Recette PO** : sans objet (textes au 059-i)
- **Branche** : `feature/059-e-blocage-reservations`

## Objectif
Un professionnel suspendu, par la date ou à la main, ne peut plus recevoir de nouvelle réservation, quel que soit le chemin. Rien d'autre ne change.

## Critères d'acceptation
- [ ] CA1 : `bookAppointment` relit les faits d'abonnement **sous le verrou des réservations** et lève `BookingClosedError` si `isBookingOpen` est faux. La date d'ouverture est un paramètre obligatoire : aucun appel ne peut l'oublier.
- [ ] CA2 : une page C2 ouverte avant la suspension est refusée à l'envoi ; une demande directe aussi. Aucun rendez-vous ni rappel n'est créé, aucune notification ne part.
- [ ] CA3 : le double envoi d'une réservation **déjà enregistrée** avant la suspension rend toujours sa confirmation.
- [ ] CA4 : `getProfessionalSubscription(db, professionalId, réglages, maintenant)` rend l'état calculé ; il sert ici, au 059-i, au 059-j et au 059-o.
- [ ] CA5 : `loadFreeSlots` ne rend aucun créneau si les réservations sont fermées. En attendant le 059-i, le client voit les textes existants (« aucun créneau libre », « créneau plus disponible »), jamais « pris ».
- [ ] CA6 : compte suspendu, par la date **et** à la main : rappel envoyé, « Je confirme », « J'annule », annulation par le professionnel, lien personnel, visio, « Mes rendez-vous » et agenda inchangés.
- [ ] CA7 : aucun réglage posé et aucune suspension : comportement identique à aujourd'hui ; `pnpm check` et `pnpm test:e2e` verts.

**Formules (décision 59 ; ADR 010, partie 2 ter)**
- [ ] CA8 : `bookAppointment` lève `VideoBookingClosedError` pour un rendez-vous en visio si `isVideoBookingOpen` est faux : même lecture et même verrou que CA1, juste après. Sur place : accepté.
- [ ] CA9 : `loadFreeSlots` écarte les plages en visio dans ce cas. Page C2 déjà ouverte sur une visio : texte existant « créneau plus disponible », jamais la raison. `loadFreeSlots` dit aussi quand il n'existe **aucune plage ouverte** (sans visio et aucune sur place) : le 059-i montre alors la page fermée, et non « aucun créneau libre » (US-C3, CA2).
- [ ] CA10 : visio déjà réservée, formule passée à « sans visio » : rappel, réponses, « Rejoindre », salle, agenda et double envoi de la réservation inchangés. Un test vérifie que le code de la visio et des rappels n'importe rien de l'abonnement.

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
