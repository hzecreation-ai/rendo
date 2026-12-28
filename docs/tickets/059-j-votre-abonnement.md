# Ticket 059-j — « Votre abonnement », bandeau de l'agenda et « Votre lien »

- **Statut** : à faire
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-d, 059-e ; maquettes validées- **Besoins** : US-P2, US-P3, US-P5
- **Recette PO** : requise
- **Branche** : `feature/059-j-votre-abonnement`

## Objectif
Le professionnel sait où en est son abonnement, et il est prévenu à temps, sans que rien ne le bloque.

## Critères d'acceptation
- [ ] CA1 : page P12 `/pro/reglages/abonnement`, ouverte depuis les Réglages. Textes et ordre selon le tableau « Assemblage » de l'avis PO, pour les cinq états.
- [ ] CA2 : **ni prix, ni consignes, ni lien ou bouton de paiement**, dans la page comme dans les données envoyées au navigateur. Même page partout, sans détection de l'appli.
- [ ] CA3 : `howToPay.sent` seulement si un e-mail avec les consignes est **parti** pour cette échéance ; `howToPay.before` seulement avant E − 7 ; sinon, le contact seul.
- [ ] CA4 : bandeau dans l'agenda, avec son lien, de E − 7 à E, pendant la grâce et pendant toute suspension ; absent le reste du temps. Il ne cache ni ne bloque rien.
- [ ] CA5 : « Votre lien » (P4) montre `proLink.bookingsClosed` quand les réservations sont fermées.
- [ ] CA6 : abonnement pas ouvert et compte non suspendu : ni entrée dans les Réglages, ni bandeau, et P12 répond « introuvable ». Suspendu à la main avant l'ouverture : page et bandeau présents, sans date.
- [ ] CA7 : compte suspendu : agenda, clients, annulation, visio, réglages et suppression du compte s'ouvrent et fonctionnent.
- [ ] CA8 : lecture impossible : `proSubscription.error.loadFailed` sur P12 ; l'agenda s'affiche sans bandeau.
- [ ] CA9 : tests automatiques, axe, suite complète verte ; captures validées par le porteur.

- [ ] CA10 (décision 59) : P12 montre la formule selon l'assemblage de `docs/revues/2026-12-28-deux-formules-po.md`, partie 3 : visio comprise pendant l'essai, formule du jour, prochain changement déjà payé, deux formules dans « Comment payer ». Toujours sans prix, lien ni bouton. Les bandeaux propres à la visio sont au 059-r.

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
- [ ] Trois thèmes, français et arabe, téléphone et ordinateur
- [ ] Police à 200 %, clavier
- [ ] Adresse e-mail très longue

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
