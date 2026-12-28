# Ticket 059-i — La page du client quand les réservations sont fermées

- **Statut** : en revue
- **Taille** : S
- **Ticket parent** : 059
- **Dépendances** : 059-e ; maquette validée (`docs/design/maquettes/`)
- **Besoins** : US-C1, US-C2 (CA2)
- **Recette PO** : requise
- **Branche** : `feature/059-i-page-client-fermee`

## Objectif
Le client comprend qu'il ne peut pas réserver en ligne pour le moment, sans jamais apprendre pourquoi.

## Critères d'acceptation
- [x] CA1 : réservations fermées : `/{slug}` garde le nom et le thème, montre les textes `booking.closed.*`, aucun créneau, aucun bouton principal. Le lien discret « Mes rendez-vous » reste.
- [x] CA2 : même page pour les deux suspensions. Ni la page, ni le code envoyé au navigateur, ni l'aperçu du lien ne parlent d'abonnement, de paiement ou de suspension.
- [x] CA3 : envoi de C2 après la suspension : retour sur la page de CA1, avec `booking.error.closed` en haut, à la place de `booking.closed.text`. Aucun rendez-vous créé. Focus et annonce sur l'erreur ; elle disparaît au rechargement.
- [x] CA4 : C2 ouverte directement par son adresse : même page que CA1.
- [x] CA5 : « Choisir un autre créneau », depuis « Votre rendez-vous », mène à cette page.
- [x] CA6 : réouverture : la page redevient normale au chargement suivant.
- [ ] CA7 : tests automatiques, axe dans les trois thèmes, suite complète verte.
- [ ] CA8 : 6 captures (matrice habituelle) validées par le porteur.

- [x] CA9 (décision 59, US-C3) : même page quand le professionnel est sans visio et n'a aucune plage sur place. Si cela arrive pendant une réservation : retour sur cette page avec `booking.error.closed`. S'il reste des plages sur place sans créneau libre : texte existant `booking.chooseSlot.noSlot`.

## Fichiers concernés
- `apps/web/src/app/(app)/[slug]/page.tsx`, `reserver/page.tsx`, `reserver/actions.ts`
- `apps/web/src/booking/booking-flow.ts` (`BookingFormError`), `booking-form.tsx`, un composant nouveau
- `packages/i18n/src/messages/fr/booking.json`, `ar/booking.json`
- `e2e/tests/reservations-fermees.spec.ts`, `captures-059i.spec.ts` (nouveaux)

## Sécurité
CA2 est vérifié sur la réponse du serveur, pas seulement à l'écran.

## Conditions de vérification
- [x] Trois thèmes, français et arabe, téléphone et ordinateur
- [x] Police à 200 %, clavier
- [x] Nom très long
- [x] Sans JavaScript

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

## Réalisation
Faite le 2026-12-28.

**Fichiers**
- `apps/web/src/booking/booking-closed.tsx` (nouveau) : le contenu de la page fermée. Il ne reçoit que le nom, l'adresse et « retour d'une réservation » ; aucune raison.
- `[slug]/page.tsx` : page fermée si `loadFreeSlots` rend `isBookingClosed`. Les créneaux sont lus une fois par requête, pour le titre de l'onglet et la page (`cache`).
- `return-alert.tsx` : `pathAfterReload` retire l'erreur de l'adresse une fois le message montré, donc un rechargement ne la répète pas.
- `fr/booking.json`, `ar/booking.json` : `closed.*` et `error.closed`, textes de l'avis du PO.
- `e2e/playwright.config.ts` : abonnement ouvert, date et prix fictifs, sur le cinquième serveur (« …-all-on ») ; réglages vides sur les autres.
- `e2e/tests/reservations-fermees.spec.ts`, `captures-059i.spec.ts`, `helpers/subscription.ts` (nouveaux) ; `docs/tests.md`, partie 7.93.

`reserver/page.tsx`, `reserver/actions.ts`, `booking-flow.ts` et `booking-form.tsx` ne changent pas : C2 ramenait déjà à C1, et l'erreur se montre sur la page fermée, pas dans le formulaire.

**Écarts avec la maquette** : en-tête et bas de page sont ceux de C1, comme le demande la fiche de la maquette. Sur ordinateur, le professionnel est donc dans une carte et le titre a la taille de C1 ; le bas de page n'est ni centré ni sur fond blanc. À 320 px, les initiales s'effacent, comme sur C1 aujourd'hui.

**Comment tester**
- `pnpm test:e2e reservations-fermees`.
- Captures : `CAPTURES_DIR=<dossier hors du dépôt> pnpm test:e2e captures-059i`.

**Résultat** : `pnpm check` vert, 3 621 tests. e2e du ticket et de réservation (`reservations-fermees`, `choisir-un-creneau`, `reserver-sans-compte`, `parcours-reservation`, `apercu-du-lien`) : 349 réussis, 89 sautés. **CA7 reste à cocher** : la suite e2e complète n'a pas été lancée sur le poste, elle revient à la CI.

**Contre-épreuve** : C1, puis C2, sans lecture des réglages : le test « C1 et C2 lisent les réglages » devient rouge dans les deux cas.

**Points d'attention pour la revue**
- Les parcours `parcours-*` et `axe-tous-les-ecrans` tournent maintenant avec l'abonnement ouvert : leurs professionnels sont en essai. Seul `parcours-reservation` a été relancé ici.
- Sans JavaScript, recharger la page garde l'erreur : elle est dans l'adresse.
- Un nom ou un numéro mal saisi sur C2 est signalé avant la fermeture : le client corrige, puis revient à la page fermée.
- Le mot « abonnement » est cherché dans la réponse, les données de navigation, l'aperçu et les scripts de la page fermée. Un écran qui mettrait l'abonnement dans un script commun ferait échouer ce test (059-j).
- Règle « le jour où le client réserve » : seules les fonctions existantes sont appelées, rien à changer ici si elle bouge.

**Non vérifié** : appareil réel, navigateur de WhatsApp, lecteur d'écran ; arabe non relu par une personne de langue maternelle.
