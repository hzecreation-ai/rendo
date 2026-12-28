# Ticket 059-p — Page « Conditions de l'abonnement »

- **Statut** : à faire — **bloqué : attend l'accord du porteur** (question 4 de l'avis PO)
- **Taille** : S
- **Ticket parent** : 059
- **Dépendances** : accord du porteur ; textes écrits par le PO ; maquette validée. Aucune dépendance de code.
- **Besoins** : 10.9 (point 4)
- **Recette PO** : requise
- **Branche** : `feature/059-p-conditions-abonnement`

## Besoin
Cette page n'est **pas** dans la décision 57 : c'est une proposition du PO. Sans texte écrit, rien ne règle un désaccord sur un remboursement ou un arrêt en cours d'année.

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
À écrire par le PO après l'accord.

## Hors périmètre
Relecture juridique (choix du porteur du 2026-12-14 : aucune).

## Questions au porteur
**Faut-il cette page avant d'ouvrir l'abonnement ?** *Proposition du PO : oui, courte.* Si non, ce ticket est abandonné et le 059-z ne l'attend plus.

## Décisions
