# Ticket 059-p — Page « Conditions de l'abonnement »

- **Statut** : à faire
- **Taille** : S
- **Ticket parent** : 059
- **Dépendances** : textes écrits par le PO ; maquette validée. Aucune dépendance de code.
- **Besoins** : 10.9 (point 4)
- **Recette PO** : requise
- **Branche** : `feature/059-p-conditions-abonnement`

## Besoin
Accord du porteur le 2026-12-28 (décision 58). Sans texte écrit, rien ne règle un désaccord sur un remboursement ou un arrêt en cours d'année.

## Objectif
Une page courte et publique, en français et en arabe, dit les règles de l'abonnement.

## Critères d'acceptation
- [ ] CA1 : `/conditions` et `/ar/conditions`, sur le modèle de « Confidentialité ». « conditions » est ajouté aux liens réservés ; vérifier d'abord qu'aucun professionnel ne le porte.
- [ ] CA2 : textes exacts du PO, avec la date de mise à jour. Aucun prix en dur.
- [ ] CA3 : tant que les réglages de l'abonnement ne sont pas complets : « introuvable », et aucun lien vers la page. Réglages complets et date à venir : page déjà en ligne (même règle que « Confidentialité », 059-o).
- [ ] CA4 : liens vers la page aux endroits fixés par le PO. Si « Votre abonnement » en fait partie, la règle de Google Play est relue avant : la page ne doit pas mener à un paiement.
- [ ] CA5 : suite complète verte ; captures validées par le porteur.

## Fichiers concernés
- Nouveaux : `apps/web/src/app/(landing)/conditions/page.tsx`, `apps/web/src/app/ar/conditions/page.tsx`, `apps/web/src/terms/`
- `packages/domain/src/professional/slug.ts`, `apps/web/src/reserved-slugs.test.ts`, `apps/web/src/app/sitemap.xml/route.ts`
- `packages/i18n/src/messages/{fr,ar}/` : un fichier nouveau

## Tests attendus
Les deux langues, les deux positions de l'interrupteur, le lien réservé.

## Sécurité
Le nom du vendeur et son contact viennent des réglages existants, jamais du dépôt.

## Changement visible
Oui, une fois l'abonnement ouvert. Captures obligatoires.

## Travail en parallèle
Avec tout, sauf un ticket qui modifie les mêmes liens.

## Textes exacts
`docs/revues/2026-12-28-conditions-abonnement-po.md` (règles validées : décision 60). Maquette à faire avant le code.

## Hors périmètre
Relecture juridique (choix du porteur du 2026-12-14 : aucune).

## Questions au porteur
Aucune (page acceptée : décision 58.4).

## Décisions
- 2026-12-28, architecte (décision 59) : les textes du PO couvrent les deux formules (choix au paiement, changement au paiement suivant, visios déjà réservées maintenues). Le code ne change pas.
- 2026-12-28, PO : liens vers la page au pied de la page de présentation, en bas de « Votre abonnement », et dans les e-mails « abonnement ouvert », relances, grâce et suspension pour impayé. Ajouter ces e-mails aux fichiers et aux tests du ticket.
