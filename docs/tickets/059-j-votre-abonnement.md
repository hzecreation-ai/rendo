# Ticket 059-j — « Votre abonnement », bandeau de l'agenda et « Votre lien »

- **Statut** : en revue (QA verte et recette PO acceptée le 28/12/2026, corrections faites et vérifiées ; restent les captures corrigées à montrer et la CI)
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

## Revue + QA (28/12/2026)

**Verdict : vert.** Aucun défaut bloquant ni important. Restent la correction demandée par le PO (agenda vide quand les réservations sont fermées), à revérifier une fois faite, les captures à valider par le porteur et la suite e2e complète en CI (CA9).

### Tests
| Commande | Résultat |
|---|---|
| `pnpm check` (avant les ajouts de la QA) | vert, 3 996 tests |
| `subscription-cards.test.tsx` (ajouté), lint et types | 3 réussis, verts |
| e2e `votre-abonnement`, avec LiveKit local | 30 réussis, dont 4 ajoutés |
| e2e `votre-lien`, `reservations-fermees`, `agenda-*`, `reglages*` | 551 réussis, 92 sautés, 0 échec |

**Test instable confirmé, antérieur au ticket** : `agenda-mois.spec.ts:680`, webkit-desktop, `page.goto` interrompu par une autre navigation. Même poste, chargé : 1 échec sur 30 avec ce ticket, 5 sur 40 avec le code de `develop` d'où part la branche. Non modifié ; à traiter dans un ticket à part.

### Critères d'acceptation
- CA1, CA10 : ✅ les cinq états et toutes les formules, dans l'ordre du PO. Les 37 textes du ticket, comparés aux avis par un script, sont identiques en français et en arabe, aux espaces insécables près.
- CA2 : ✅ ni prix, ni consignes, ni motif dans le HTML, les données de navigation et les scripts ; aucun lien ni bouton dans les cartes ; pas de détection de l'appli.
- CA3 : ✅ envoi `SENT`, de cette échéance et de ce compte seulement. Les quatre sortes d'e-mail retenues portent bien les consignes.
- CA4 : ✅ bords vérifiés à la minute (− 7, échéance, + 7) ; bandeau en Jour, Semaine et Mois. Sans bandeau, les places de la grille sont les mêmes qu'avant.
- CA5 : ✅ « Votre lien » et le calcul des créneaux appellent la même fonction, `isBookingPageClosed`.
- CA6 : ✅ sans les réglages : ni ligne, ni bandeau, ni message, et 404.
- CA7, CA8 : ✅.
- CA9 : ⚠️ axe vert ; suite complète en CI et captures à valider.
- Sécurité : ✅ lecture par le compte de la session seulement.
- Conditions : ✅ trois thèmes, deux langues, 320 px, 200 %, clavier, lien du bandeau de 48 px, adresses longues.

### Cas jugés par le PO sans capture
« Avec visio » seul, « sans visio puis avec visio », grâce après un abonnement payé (avec et sans visio), consignes parties en grâce et suspendu : affichés correctement, sur téléphone et ordinateur, en français et en arabe. Test ajouté ; `CAPTURES_DIR` en fait aussi les captures (`50-` à `54-`).

### Défauts mineurs, non bloquants
1. `reglages/page.tsx` : une ligne du commentaire d'en-tête dépasse largement 110 colonnes.
2. « Votre lien », formule sans visio et **aucune** plage : deux avertissements à la fois, « Vos clients ne peuvent pas réserver avec ce lien… » et « Vous n'avez pas encore indiqué vos créneaux… ». Les deux sont vrais. Lu dans le code, pas vu à l'écran ; à trancher par le PO.
3. Agenda sur téléphone, sans rendez-vous : l'espace sous le bandeau est double, car la ligne du lien est vide. Elle l'était déjà avant le ticket.
4. Une date peut être coupée en fin de ligne (« 22 / janvier 2027 »).

### Contre-épreuves
Seize mutations, toutes rouges, toutes annulées.

| Où | Mutations |
|---|---|
| Domaine | échéance − 7 exclue ; lien fermé sans regarder la visio ; page montrée avant l'ouverture |
| Base | envoi raté, autre échéance, autre compte acceptés |
| Vue | « Pour ajouter la visio » en grâce ; formule lue dans `plan` ; « Comment payer » pour un compte suspendu à la main ; envoi annoncé sans envoi |
| Lecture, cartes | panne révélée avant l'ouverture ; adresse absente affichée |
| Navigateur, site reconstruit | ligne des Réglages toujours là ; « Votre lien » jamais fermé ; lien `mailto:` dans les cartes ; pas de bandeau en Mois |

### Ajouts de la QA
- `subscription-cards.test.tsx` : adresse de contact absente ou très longue (059J-13).
- `votre-abonnement.spec.ts` : les cas jugés sans capture (059J-14).

### Non vérifié
Appareil réel, appli Android, lecteur d'écran ; bandeau d'un agenda resté ouvert à minuit ; arabe non relu par une personne de langue maternelle.

## Recette PO (28/12/2026) : acceptée
Sur dossier : captures en français et en arabe, téléphone et ordinateur, textes lus dans le code. Textes identiques aux avis du PO ; maquette respectée.
- Correction demandée : agenda vide et page de réservation fermée : plus d'invitation à envoyer le lien, bouton en secondaire.
- Confirmé : « Votre lien » garde sa phrase et le partage sous l'avertissement (décision 58.9) ; la ligne des Réglages montre `proSubscription.status.*` ; dès l'échéance − 7, sans e-mail parti, « Comment payer » ne montre que le contact (S-046) ; titre répété sur téléphone.
- QA, défaut mineur 2 : « Votre lien » ne montre qu'un avertissement, le premier qui s'applique :
  1. réservations fermées par l'état (impayé ou suspendu à la main), avec ou sans plage : `proLink.bookingsClosed` seul ;
  2. réservations ouvertes, aucune plage, quelle que soit la formule : `proLink.noSlots` et son lien `proLink.addSlots`, seuls ;
  3. réservations ouvertes, formule sans visio, uniquement des plages en visio : `proLink.bookingsClosed` seul ;
  4. sinon, aucun.

## Validation du porteur
2026-12-28 : captures validées (« Votre abonnement », bandeau de l'agenda, « Votre lien », page en arabe). Reste à montrer : agenda vide, réservations arrêtées.

## Corrections faites (28/12/2026)
- Agenda vide et réservations fermées (`isBookingPageClosed`) : la phrase « Aucun rendez-vous pour le moment. » reste, l'invitation disparaît, le bouton devient secondaire. Rien ne change avant l'échéance, en grâce, ni pour la carte sans créneaux.
- « Votre lien » : la règle ci-dessus, dans `lien/page.tsx`. `isBookingPageClosed` n'a pas changé.
- Agenda vide sur téléphone : un seul espace sous le bandeau. Sans bandeau, la grille est la même.
- `reglages/page.tsx` : commentaire remis à la largeur.
- Date coupée en fin de ligne : laissée telle quelle, hors ticket.
- Tests : 059J-15 à 059J-17.
- Résultat, site reconstruit : `votre-abonnement`, `votre-lien`, `reservations-fermees`, `agenda-*` : 408 réussis, 83 sautés, 0 échec. `pnpm check` vert, 4 055 tests, au second passage : au premier, un test sans lien (`client-account.int.test.ts`) avait tiré au hasard un numéro déjà pris ; seul, il passe trois fois sur trois.

## Vérification des corrections (QA, 28/12/2026)
**Verdict : vert.** Aucun défaut trouvé.
- Agenda vide, réservations fermées : ✅ plus d'invitation, bouton secondaire, dans les trois affichages. Essai, échéance proche, grâce et carte sans créneaux inchangés.
- « Votre lien » : ✅ un seul avertissement, dans l'ordre fixé par le PO. `isBookingPageClosed` et le calcul des créneaux n'ont pas changé.
- Espace sous le bandeau : ✅ simple. Sans bandeau, les places de la grille sont les mêmes (lu dans le code ; ses trois largeurs).
- Lecture des plages en plus à l'ouverture de l'agenda : ✅ seulement si l'abonnement est affiché (lu dans le code, sans mesure).
- Captures refaites : regardées par échantillon, huit sur vingt-quatre ; aucun défaut visuel.
- Tests, site reconstruit : e2e `votre-abonnement` et `votre-lien` : 157 réussis, 11 sautés, 0 échec ; tests unitaires et d'intégration touchés : 243 réussis. `pnpm check` non relancé.
- Contre-épreuves : six, toutes rouges, toutes annulées : invitation toujours là ; invitation retirée en grâce ; bouton resté plein ; « aucune plage » avant l'arrêt ; plages en visio seulement non signalées ; ligne vide remise sous le bandeau.

### CI de la PR #170 (28/12/2026)
Un test rouge (« ni prix, ni consignes… », CA2) : son motif de prix, sans borne ni casse, reconnaissait un identifiant aléatoire de Next.js (« 34dHk3AM… »). Défaut du test, pas du produit. Motif borné ici et dans `abonnement-pages-existantes.spec.ts` ; « 149 DH », « 1 490,00 MAD » et « 99 € » sont toujours refusés, et la recherche d'un montant porte maintenant sur les quatre pages.
