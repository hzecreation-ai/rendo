# Ticket 059-i — La page du client quand les réservations sont fermées

- **Statut** : revue + QA verte, recette PO acceptée ; captures (CA8) à valider par le porteur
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
- `e2e/tests/reservations-fermees.spec.ts`, `captures-059i.spec.ts`, `helpers/subscription.ts` (nouveaux) ; `docs/tests.md`, partie 7.96.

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

## Revue + QA (28/12/2026)

**Verdict : vert.** Aucun défaut bloquant ni important. Restent les captures à valider par le porteur (CA8), la recette PO et la suite e2e complète en CI (CA7).

### Tests
| e2e | Résultat |
|---|---|
| `reservations-fermees` | 19 réussis, dont 1 ajouté |
| tous les `parcours-*` et `axe-tous-les-ecrans` (abonnement ouvert) | 36 réussis |
| `choisir-un-creneau`, `apercu-du-lien` (abonnement pas ouvert) | 206 réussis, 50 sautés |
| `captures-059i` | 6 captures, regardées |

`pnpm check` : celui du développeur ; le code du site n'a pas changé depuis.

**Un échec expliqué** : deux passages des captures ont échoué, avec la page d'erreur ou le titre habituel de C1. Aux secondes de ces échecs, PostgreSQL refusait des connexions (« too many clients already ») : d'autres agents testaient sur la même base. Ensuite, 13 passages sur 13 réussis. Le ticket n'est pas en cause.

### Critères d'acceptation
- CA1, CA2 : ✅ textes identiques à l'avis du PO, en français et en arabe. Réponse, données de navigation, aperçu et scripts sans aucun mot sur la raison ; même page pour les deux suspensions.
- CA3 : ✅ erreur avec `role="alert"` et le focus, aucun rendez-vous, retirée au rechargement.
- CA4, CA5, CA6, CA9 : ✅.
- CA7 : ⚠️ axe vert dans les trois thèmes ; suite complète laissée à la CI.
- CA8 : à valider par le porteur.
- US-C2 : ✅ C3, « Votre rendez-vous » et « Mes rendez-vous » inchangés chez un compte suspendu.
- Conditions : ✅ 320 px, 200 %, nom très long, clavier, sans JavaScript.

### Écart avec la maquette : acceptable
Contenu, ordre, icône et encadré d'erreur sont conformes ; l'erreur est sous le titre, comme sur la planche. Les différences viennent de l'en-tête et du bas de page de C1, que la fiche de la maquette demande de garder. À montrer au porteur avec les captures : sur ordinateur, le professionnel est dans une carte et le titre est plus petit ; le bas de page n'est pas centré.

### Revue de code
Bloquant : aucun. Important : aucun.

Mineur, rien à corriger :
- `[slug]/page.tsx`, `generateMetadata` : les deux titres d'onglet sont identiques aujourd'hui, donc attendre les créneaux pour choisir le titre ne change rien à l'écran. Aucune requête de plus : la lecture est partagée avec la page.
- Sans JavaScript, l'erreur reste au rechargement, car elle est dans l'adresse.

### Cinquième serveur avec l'abonnement ouvert : à garder
- Il est réglé comme la future production, et l'abonnement en fera partie. Les quatre autres serveurs gardent l'état d'aujourd'hui.
- Un sixième serveur ajouterait un démarrage, une base et des connexions, alors que la base locale sature déjà.
- **À faire au 059-h** : la tâche lancée par les parcours (`runScheduledPass`) ne reçoit pas ces réglages, donc elle voit l'abonnement fermé. Lui donner les mêmes, ou écrire pourquoi non.
- **À surveiller au 059-j** : un bandeau d'abonnement s'affichera dans ces parcours si un compte n'est plus en essai.

### Contre-épreuves
Quatre mutations, site reconstruit à chaque fois, toutes annulées, `git diff` vide.

| Mutation | Tests rouges |
|---|---|
| un attribut avec la raison dans la page | 2 |
| erreur laissée dans l'adresse | 3 |
| pas de focus sur l'erreur | 3 |
| aperçu du lien retiré quand c'est fermé | 2 |

### Ajouts de la QA
- `reservations-fermees.spec.ts` : rendez-vous pris avant la fermeture (US-C2).
- `docs/tests.md` : partie renumérotée 7.96, cas 059I-09, conseil sur la base saturée.

### Non vérifié
Appareil réel, navigateur de WhatsApp, lecteur d'écran ; arabe non relu par une personne de langue maternelle.

## Recette PO
2026-12-28, PO : **accepté**, sur dossier (six captures : trois thèmes, français et arabe, téléphone et ordinateur). Textes conformes à l'avis, mot pour mot ; la page dit ce qui n'est pas possible et ce qui ne change pas, sans raison ni mention d'abonnement ; l'erreur dit que la réservation n'a pas été enregistrée. Aucune correction. Restent l'essai sur téléphone et la relecture de l'arabe par une personne de langue maternelle.
