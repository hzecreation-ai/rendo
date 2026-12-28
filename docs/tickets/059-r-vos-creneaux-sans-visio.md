# Ticket 059-r — « Vos créneaux » sans visio

- **Statut** : à faire
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-e, 059-j, 059-q ; maquette validée (P3 sans visio, bandeaux)
- **Besoins** : décision 59, règles 4 et 5 ; US-P3 (CA1, CA3), US-P6 ; ADR 010, partie 2 ter
- **Recette PO** : requise
- **Branche** : `feature/059-r-creneaux-sans-visio`

## Objectif
Le professionnel en formule sans visio ne propose que des rendez-vous sur place, comprend ce que deviennent ses plages en visio, et il est prévenu avant.

## Critères d'acceptation
- [ ] CA1 : visio non comprise : P3 n'a plus de choix de mode ni « Tout en visio ». « Tout sur place » reste tant qu'il y a une plage en visio fermée. Une plage ajoutée ou une proposition cochée est sur place.
- [ ] CA2 : une plage en visio déjà enregistrée reste affichée, marquée « Visio · fermée », avec « Passer sur place » et « Retirer ». Elle n'est jamais changée ni perdue par un enregistrement qui ne la touche pas, et compte pour les chevauchements.
- [ ] CA3 : le serveur refuse une plage en visio nouvelle ou modifiée. Une plage identique à une plage en visio enregistrée (jour, début, fin) est acceptée. La formule est relue à l'enregistrement : page ouverte avant le changement, erreur claire, saisie gardée.
- [ ] CA4 : changement à venir déjà connu : P3 l'annonce avec sa date ; le choix « Visio » reste possible jusque-là.
- [ ] CA5 : sans visio et sans aucune plage sur place : P3, l'agenda (bandeau) et « Votre lien » (`proLink.bookingsClosed`) disent que les clients ne peuvent pas réserver.
  - 2026-12-28, PO : « Votre lien » : `proLink.bookingsClosed` s'il n'y a que des plages en visio ; sans aucune plage, `proLink.noSlots` (règle du 059-j). Agenda : pas de bandeau `noInPerson` quand la carte `proAgenda.noSlots` est affichée ; si elle ne l'est pas (l'agenda contient des rendez-vous), le bandeau reste.
- [ ] CA5 bis : bandeau de l'agenda `videoEnds` les 7 derniers jours de visio, si une fin est connue et s'il existe une plage en visio. Un seul bandeau à la fois : suspension, grâce ou échéance d'abord.
- [ ] CA6 : la visio revient (paiement ou activation) : les plages gardées rouvrent sans rien refaire.
- [ ] CA7 : essai, abonnement pas ouvert, formule avec visio : P3 identique à aujourd'hui.
- [ ] CA8 : visio déjà réservée, formule passée à « sans » : visible dans l'agenda, « Rejoindre la visio » marche pour les deux, le rappel part.
- [ ] CA9 : tests automatiques, axe dans les trois thèmes, suite complète verte ; captures validées par le porteur.

## Fichiers concernés
- `apps/web/src/app/(app)/pro/(espace)/creneaux/` (`slots-form.tsx`, `slots-screen.ts`), `reglages/creneaux/page.tsx`, `reglages/page.tsx` (aide de la ligne « Vos créneaux »), `lien/page.tsx`, `(menu)/agenda-screen.tsx`
- `apps/web/src/pro-subscription/` : bandeau du 059-j, deux cas de plus
- `apps/web/src/pro-slots/slots-flow.ts`, `slots-services.ts` et leurs tests
- `packages/domain/src/slots/weekly-schedule.ts` : mode des propositions reçu en paramètre, contrôle de CA3
- `packages/i18n/src/messages/{fr,ar}/` : `proSlots.json`, `proSettings.json`, `proAgenda.json`
- `e2e/tests/creneaux-sans-visio.spec.ts`, `captures-059r.spec.ts` (nouveaux)

## Tests attendus
Plages mixtes, toutes en visio, aucune ; changement de formule pendant que la page est ouverte ; envoi direct d'une plage en visio au serveur.

## Sécurité
Le refus est sur le serveur. Aucun prix dans la page ni dans les données envoyées.

## Conditions de vérification
- [ ] Trois thèmes, français et arabe, téléphone et ordinateur
- [ ] Police à 200 %, clavier

## Changement visible
Oui, seulement en formule sans visio ou quand elle approche. Captures obligatoires.

## Travail en parallèle
Avec 059-k à 059-n. **Après 059-j** : mêmes fichiers (bandeau, « Votre lien », Réglages).

## Textes exacts
`docs/revues/2026-12-28-deux-formules-po.md`, partie 4. L'erreur de CA3 (page ouverte avant le changement) : `proSlots.error.videoClosed`, même partie.

## Hors périmètre
Bouton pour changer de formule ou payer : la formule se dit au porteur (décision 59).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-28, architecte : les plages en visio sont gardées telles quelles. Les passer « sur place » d'office mettrait en ligne des rendez-vous que le professionnel n'a pas choisis.
