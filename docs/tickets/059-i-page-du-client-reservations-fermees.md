# Ticket 059-i — La page du client quand les réservations sont fermées

- **Statut** : en cours
- **Taille** : S
- **Ticket parent** : 059
- **Dépendances** : 059-e ; maquette validée (`docs/design/maquettes/`)
- **Besoins** : US-C1, US-C2 (CA2)
- **Recette PO** : requise
- **Branche** : `feature/059-i-page-client-fermee`

## Objectif
Le client comprend qu'il ne peut pas réserver en ligne pour le moment, sans jamais apprendre pourquoi.

## Critères d'acceptation
- [ ] CA1 : réservations fermées : `/{slug}` garde le nom et le thème, montre les textes `booking.closed.*`, aucun créneau, aucun bouton principal. Le lien discret « Mes rendez-vous » reste.
- [ ] CA2 : même page pour les deux suspensions. Ni la page, ni le code envoyé au navigateur, ni l'aperçu du lien ne parlent d'abonnement, de paiement ou de suspension.
- [ ] CA3 : envoi de C2 après la suspension : retour sur la page de CA1, avec `booking.error.closed` en haut, à la place de `booking.closed.text`. Aucun rendez-vous créé. Focus et annonce sur l'erreur ; elle disparaît au rechargement.
- [ ] CA4 : C2 ouverte directement par son adresse : même page que CA1.
- [ ] CA5 : « Choisir un autre créneau », depuis « Votre rendez-vous », mène à cette page.
- [ ] CA6 : réouverture : la page redevient normale au chargement suivant.
- [ ] CA7 : tests automatiques, axe dans les trois thèmes, suite complète verte.
- [ ] CA8 : 6 captures (matrice habituelle) validées par le porteur.

- [ ] CA9 (décision 59, US-C3) : même page quand le professionnel est sans visio et n'a aucune plage sur place. Si cela arrive pendant une réservation : retour sur cette page avec `booking.error.closed`. S'il reste des plages sur place sans créneau libre : texte existant `booking.chooseSlot.noSlot`.

## Fichiers concernés
- `apps/web/src/app/(app)/[slug]/page.tsx`, `reserver/page.tsx`, `reserver/actions.ts`
- `apps/web/src/booking/booking-flow.ts` (`BookingFormError`), `booking-form.tsx`, un composant nouveau
- `packages/i18n/src/messages/fr/booking.json`, `ar/booking.json`
- `e2e/tests/reservations-fermees.spec.ts`, `captures-059i.spec.ts` (nouveaux)

## Sécurité
CA2 est vérifié sur la réponse du serveur, pas seulement à l'écran.

## Conditions de vérification
- [ ] Trois thèmes, français et arabe, téléphone et ordinateur
- [ ] Police à 200 %, clavier
- [ ] Nom très long
- [ ] Sans JavaScript

## Changement visible
Oui, seulement chez un professionnel suspendu. Captures obligatoires.

## Travail en parallèle
Avec 059-j et 059-k.

## Textes exacts
Avis PO, partie 4.

## Hors périmètre
Prévenir le professionnel (059-j).

## Questions au porteur
Aucune (CA3 tranché, décision 58.10).

## Décisions
- 2026-12-28, chef de projet : proposition du designer retenue pour CA3, validée par le porteur (décision 58). Raison : sur C2, « Réserver » échouerait à chaque appui.