# Ticket 059-p — Page « Conditions de l'abonnement »

- **Statut** : codé, en attente de la revue + QA, de la recette PO et des captures validées
- **Taille** : S
- **Ticket parent** : 059
- **Dépendances** : textes écrits par le PO ; maquette validée ; 059-o (`areSubscriptionSettingsComplete`), 059-j (« Votre abonnement »).
- **Besoins** : 10.9 (point 4)
- **Recette PO** : requise
- **Branche** : `feature/059-p-conditions`

## Besoin
Accord du porteur le 2026-12-28 (décision 58). Sans texte écrit, rien ne règle un désaccord sur un remboursement ou un arrêt en cours d'année.

## Objectif
Une page courte et publique, en français et en arabe, dit les règles de l'abonnement.

## Critères d'acceptation
- [x] CA1 : `/conditions` et `/ar/conditions`, sur le modèle de « Confidentialité ». « conditions » est ajouté aux liens réservés ; vérifier d'abord qu'aucun professionnel ne le porte. *(Jeu de démonstration vérifié ; recette et production à vérifier avant la mise en ligne, voir « Réalisation ».)*
- [x] CA2 : textes exacts du PO, avec la date de mise à jour. Aucun prix en dur.
- [x] CA3 : tant que les réglages de l'abonnement ne sont pas complets : « introuvable », et aucun lien vers la page. Réglages complets et date à venir : page déjà en ligne (même règle que « Confidentialité », 059-o).
- [x] CA4 : liens vers la page aux endroits fixés par le PO. Si « Votre abonnement » en fait partie, la règle de Google Play est relue avant : la page ne doit pas mener à un paiement. *(Liens posés, aucun ne mène à un paiement ; la règle n'a **pas** été relue à la source : à faire au 059-z.)*
- [ ] CA5 : suite complète verte ; captures validées par le porteur.
- [x] CA6 : `/suppression-compte` et `/ar/suppression-compte` : `accountDeletion.after.payments` entre `after.erase` et `after.backups`, dès que les sept réglages sont complets ; sinon, page identique à aujourd'hui.

## Fichiers concernés
- Nouveaux : `apps/web/src/app/(landing)/conditions/page.tsx`, `apps/web/src/app/ar/conditions/page.tsx`, `apps/web/src/terms/`
- `packages/domain/src/professional/slug.ts`, `apps/web/src/reserved-slugs.test.ts`, `apps/web/src/app/sitemap.xml/route.ts`
- `packages/i18n/src/messages/{fr,ar}/` : un fichier nouveau
- `apps/web/src/account-deletion/account-deletion-page.tsx`, `packages/i18n/src/messages/{fr,ar}/accountDeletion.json` (CA6)

## Tests attendus
Les deux langues, les deux positions de l'interrupteur, le lien réservé.

## Sécurité
Le nom du vendeur et son contact viennent des réglages existants, jamais du dépôt.

## Changement visible
Oui, une fois l'abonnement ouvert. Captures obligatoires.

## Travail en parallèle
Avec tout, sauf un ticket qui modifie les mêmes liens.

## Textes exacts
`docs/revues/2026-12-28-conditions-abonnement-po.md` (règles validées : décision 60). Maquette : `docs/design/maquettes/conditions-abonnement.md`, validée (décision 61).

## Hors périmètre
Relecture juridique (choix du porteur du 2026-12-14 : aucune).

## Questions au porteur
Aucune (page acceptée : décision 58.4).

## Décisions
- 2026-12-28, architecte (décision 59) : les textes du PO couvrent les deux formules (choix au paiement, changement au paiement suivant, visios déjà réservées maintenues). Le code ne change pas.
- 2026-12-28, PO : liens vers la page au pied de la page de présentation, en bas de « Votre abonnement », et dans les e-mails « abonnement ouvert », relances, grâce et suspension pour impayé. Ajouter ces e-mails aux fichiers et aux tests du ticket.
- 2026-12-28, porteur (décision 61) : maquette validée, phrase sur le paiement suivant gardée ; lien en bas de « Votre abonnement » (exception au critère 1 de `p12-votre-abonnement.md`) ; contact en texte simple.
- 2026-12-28, PO : le complément pour la visio n'est pas un « paiement suivant » (décision 60.2) ; phrase `terms.section.updates.videoAddOn` ajoutée après `terms` (avis du PO, partie 2).
- 2026-12-28, PO, CA6 (question de la QA du 059-o) : la page publique de suppression dit elle aussi que les paiements sont gardés sans le nom. `accountDeletion.after.payments` :
  - fr : « Si vous avez payé un abonnement, nous gardons seulement la date, le montant, la durée, la formule et le moyen de chaque paiement, sans votre nom. »
  - ar : « إذا سبق لكم أداء اشتراك، نحتفظ فقط بتاريخ كل أداء ومبلغه ومدته وصيغته وطريقته، دون اسمكم. »

## Réalisation (2026-12-28)
- **Page** : `apps/web/src/terms/`, routes `(landing)/conditions` et `ar/conditions`, rendues à chaque requête. En-tête, titre, encadré, parties et listes sont partagés avec « Confidentialité » (`components/reading-page.tsx`, sortis de `privacy-page.tsx` sans rien changer à l'écran).
- **Une seule règle de publication** : `areTermsPublished()` (sept réglages complets, même date à venir) pour la page, les liens, le plan du site et la ligne du CA6.
- **Adresse** : `SUBSCRIPTION_TERMS_PATHS` dans `domain`, commune au site et à la tâche planifiée.
- **Pied de la page de présentation** : cette page est rendue à l'avance (ADR 007), les réglages sont lus au démarrage du serveur. Deux variantes sont préparées ; le relais (`proxy.ts`) sert à la même adresse celle avec le lien quand l'abonnement est réglé. `/conditions/presentation`, adresse interne, renvoie à la page de présentation. Conséquence : le relais passe désormais aussi devant `/` et `/ar`, sans base ni session. **À relire par la QA ou l'architecte.**
- **E-mails** : ligne `email.subscriptionTerms.line` avant la dernière ligne des e-mails « abonnement ouvert », relances, grâce, suspension pour impayé. La tâche a donc besoin de **`SITE_URL`** : absente ou illisible, la partie « e-mails d'abonnement » échoue en la nommant, les rappels partent.
- **Vendeur** : nom ou contact absent, sa ligne est omise ; les deux absents, la partie entière disparaît (proposition de la maquette validée).

### Avant la mise en ligne
- **Date de mise à jour** (`terms.updatedOn`, fr et ar) : « 28 décembre 2026 », celle de la maquette ; à remplacer par le jour réel de publication.
- **Lien réservé** : vérifier en recette et en production qu'aucun professionnel ne porte « conditions » (aucune base distante consultée ici).
- **Google Play** : règle sur les paiements à relire à la source au 059-z.
- **Description de la page** pour les moteurs de recherche : aucun texte fourni, donc aucune, comme « Confidentialité ».
