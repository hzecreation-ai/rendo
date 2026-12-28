# Ticket 059-j — « Votre abonnement », bandeau de l'agenda et « Votre lien »

- **Statut** : en revue (code et tests faits ; revue + QA, recette PO, captures et CI à venir)
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-d, 059-e ; maquettes validées- **Besoins** : US-P2, US-P3, US-P5
- **Recette PO** : requise
- **Branche** : `feature/059-j-votre-abonnement`

## Objectif
Le professionnel sait où en est son abonnement, et il est prévenu à temps, sans que rien ne le bloque.

## Critères d'acceptation
- [x] CA1 : page P12 `/pro/reglages/abonnement`, ouverte depuis les Réglages. Textes et ordre selon le tableau « Assemblage » de l'avis PO, pour les cinq états.
- [x] CA2 : **ni prix, ni consignes, ni lien ou bouton de paiement**, dans la page comme dans les données envoyées au navigateur. Même page partout, sans détection de l'appli.
- [x] CA3 : `howToPay.sent` seulement si un e-mail avec les consignes est **parti** pour cette échéance ; `howToPay.before` seulement avant E − 7 ; sinon, le contact seul.
- [x] CA4 : bandeau dans l'agenda, avec son lien, de E − 7 à E, pendant la grâce et pendant toute suspension ; absent le reste du temps. Il ne cache ni ne bloque rien.
- [x] CA5 : « Votre lien » (P4) montre `proLink.bookingsClosed` quand les réservations sont fermées.
- [x] CA6 : abonnement pas ouvert et compte non suspendu : ni entrée dans les Réglages, ni bandeau, et P12 répond « introuvable ». Suspendu à la main avant l'ouverture : page et bandeau présents, sans date.
- [x] CA7 : compte suspendu : agenda, clients, annulation, visio, réglages et suppression du compte s'ouvrent et fonctionnent.
- [x] CA8 : lecture impossible : `proSubscription.error.loadFailed` sur P12 ; l'agenda s'affiche sans bandeau.
- [ ] CA9 : tests automatiques, axe, suite complète verte ; captures validées par le porteur.

- [x] CA10 (décision 59) : P12 montre la formule selon l'assemblage de `docs/revues/2026-12-28-deux-formules-po.md`, partie 3 : visio comprise pendant l'essai, formule du jour, prochain changement déjà payé, deux formules dans « Comment payer ». Toujours sans prix, lien ni bouton. Les bandeaux propres à la visio sont au 059-r.

## Fichiers concernés
- Nouveaux : `apps/web/src/app/(app)/pro/(espace)/reglages/abonnement/page.tsx`, `apps/web/src/pro-subscription/` (vue calculée, bandeau, tests)
- `apps/web/src/app/(app)/pro/(espace)/reglages/page.tsx`, `(menu)/page.tsx`, `(menu)/agenda-screen.tsx`, `lien/page.tsx`
- `packages/i18n/src/messages/{fr,ar}/` : `proSubscription.json` (nouveau), `proSettings.json`, `proAgenda.json`, `proLink.json` ; `packages/i18n/src/messages/index.ts`
- `packages/db/src/subscription-notices.ts` (lecture « consignes envoyées »)
- `e2e/tests/votre-abonnement.spec.ts`, `captures-059j.spec.ts` (nouveaux)

## Tests attendus
Chaque état et chaque bord de date ; bandeau vérifié dans les trois affichages de l'agenda ; aucune valeur des réglages de prix ou de consignes dans la réponse du serveur.

## Sécurité
La page ne lit que le professionnel de la session. Le motif d'une suspension n'est jamais envoyé.

## Conditions de vérification
- [x] Trois thèmes, français et arabe, téléphone et ordinateur
- [x] Police à 200 %, clavier
- [x] Adresse e-mail très longue

## Changement visible
Oui, une fois l'abonnement ouvert. Captures obligatoires.

## Travail en parallèle
Avec 059-i et 059-k. Pas en même temps qu'un ticket sur les Réglages, l'agenda ou « Votre lien ».

## Textes exacts
Avis PO, parties 2 et 3 (sauf `proLogin` et `proAccount`, au 059-o).

## Hors périmètre
Liste des paiements, bouton « J'ai payé » (écartés par le PO).

## Questions au porteur
Aucune (page unique sans prix ni consignes : décision 58.1).

## Décisions
- 2026-12-28, QA et PO du 059-q : pendant un essai déjà suivi d'un paiement, `plan` vaut `null` ; lire `isVideoIncluded` et `nextVideoChange` pour afficher la formule.

## Réalisation
Faite le 2026-12-28.

**Fichiers**
- `packages/domain/src/subscription/subscription-display.ts` (nouveau) : `isDueSoon`, `isSubscriptionShown`, `isBookingPageClosed`. Le chargeur des créneaux et « Votre lien » partagent la même règle. `getPlanSummary` est repris à l'identique du 059-l.
- `packages/db/src/subscription-notices.ts` : `hasSentPaymentInstructions`, vrai pour un envoi `SENT` de cette échéance seulement.
- `apps/web/src/server/pro-subscription.ts` (nouveau) : lecture pour le compte de la session ; `HIDDEN`, `FAILED` ou `SHOWN`.
- `apps/web/src/pro-subscription/` (nouveau) : phrases choisies d'après l'état, cartes de P12, bandeau. Tout est rendu par le serveur.
- `reglages/abonnement/page.tsx` (nouveau), `reglages/page.tsx`, `(menu)/page.tsx`, `(menu)/agenda-screen.tsx`, `lien/page.tsx`, `components/offline-notice.tsx` (nouveau).
- `subscription/subscription-date.ts` et `CalendarCheckIcon` : repris à l'identique du 059-o.
- Textes : `proSubscription.json`, `proSettings.subscription.label`, `proAgenda.subscriptionBanner.*`, `proLink.bookingsClosed`.
- Tests : `votre-abonnement.spec.ts`, `captures-059j.spec.ts`, `helpers/subscription.ts` ; `docs/tests.md`, partie 7.101.

**Choix**
- Lecture impossible alors que l'abonnement n'est pas ouvert : tout reste caché, la panne ne révèle pas la fonction. Ouvert : la ligne des Réglages reste, sans l'état.
- `CONTACT_EMAIL` absent : les phrases qui citent l'adresse de contact disparaissent.
- Les textes du bandeau ne partent pas dans le navigateur avec ceux de l'agenda.

**Écart avec la maquette** : sur téléphone, le titre est à la fois dans la barre et dans la page, comme sur les autres écrans secondaires des Réglages.

**Comment tester**
- `pnpm test:e2e votre-abonnement` ; CA7 demande le serveur LiveKit local.
- Captures : `CAPTURES_DIR=<dossier hors du dépôt> pnpm test:e2e captures-059j`.

**Résultat** : `pnpm check` vert, 3 996 tests. e2e : `votre-abonnement`, `votre-lien`, `reservations-fermees`, `supprimer-son-compte`, `reglages` : 347 réussis, 22 sautés. `agenda-jour`, `agenda-semaine`, `agenda-mois` : 231 réussis, 72 sautés, 1 échec, expliqué ci-dessous. **CA9 reste à cocher** : suite complète en CI, captures à valider.

**Échec instable, antérieur au ticket** : `agenda-mois.spec.ts`, « ouverture selon l'appareil, puis mémoire par appareil », sur webkit-desktop : `page.goto` interrompu par une autre navigation. Mesuré poste chargé : 1 sur 12 avec ce ticket, 5 sur 40 avec l'agenda de `develop`. Test non modifié.

**Points d'attention pour la revue**
- Le bandeau est calculé au chargement de l'agenda, pas à sa mise à jour automatique.
- Le jour de l'échéance − 7, avant le passage de la tâche ou si l'envoi a raté : « Comment payer » n'a que le contact (CA3).
- Grille du haut de l'agenda réécrite pour accueillir le bandeau ; sans bandeau, les places sont les mêmes.
- `makeSubscriptionUnreadable` ajoute une valeur d'énumération à la base jetable des tests, puis en retire la ligne.

**Pour le PO**
- La ligne des Réglages reprend `proSubscription.status.*` comme valeur.
- « Votre lien » garde sa phrase « Partagez-le avec vos clients… » et le partage sous l'avertissement (maquette, partie 7).
- Agenda vide et réservations arrêtées : l'invitation « Envoyez votre lien à vos clients » reste affichée sous le bandeau. Aucun texte n'est prévu pour ce cas.

**Non vérifié** : appareil réel, appli Android, lecteur d'écran ; arabe non relu par une personne de langue maternelle.
