# Ticket 059-z — Rendre visible l'administration et l'abonnement

- **Statut** : à faire — **bloqué : attend le prix et les comptes du porteur**
- **Taille** : S
- **Ticket parent** : 059
- **Dépendances** : 059-a à 059-r ; 012 (vrais e-mails) ; 028 (production, avec la tâche planifiée)
- **Besoins** : 10.4, 10.9, US-A9
- **Recette PO** : requise, sur appareil
- **Branche** : `feature/059-z-rendre-visible-abonnement`

## Objectif
L'administration s'ouvre d'abord, l'abonnement ensuite, chacun par des réglages que le porteur saisit.

## Avant de commencer (porteur)
1. Quatre prix (sans visio et avec visio, au mois et à l'année), fixés après les entretiens.
2. Consignes de paiement en français et en arabe.
3. Statut fiscal connu, façon de faire les factures décidée (question 2 du PO).
4. Arabe relu par une personne de langue maternelle.
5. Application d'authentification installée sur le téléphone.

## Critères d'acceptation
**Temps 1 : l'administration, sans ouvrir l'abonnement** (possible en recette dès que 059-k à 059-n sont fusionnés)
- [ ] CA1 : le porteur pose `ADMIN_EMAIL` et `ADMIN_SETUP_ALLOWED`, met en place son second facteur, range ses codes de secours, puis retire `ADMIN_SETUP_ALLOWED`.
- [ ] CA2 : il voit la liste, « Pas encore ouvert » et ce qui manque.
- [ ] CA3 : il suspend puis réactive un compte de démonstration, et le voit sur le lien du professionnel.

**Temps 2 : l'abonnement, en production**
- [ ] CA4 : les sept réglages `SUBSCRIPTION_…` saisis sur le site **et** sur la tâche, avec la même valeur. Date d'ouverture future. Nouvelle construction du site après la saisie, pour que « Confidentialité » soit à jour avant l'ouverture.
- [ ] CA4 bis : **avant** la date d'ouverture, le porteur relit les quatre prix **en DH** dans l'administration. Un prix cent fois trop petit a été saisi en dirhams au lieu de centimes : le corriger sur le site et sur la tâche.
- [ ] CA4 ter : formules essayées sur un compte d'essai : paiement « sans visio », plages en visio fermées au jour annoncé, visio déjà réservée tenue, puis visio activée depuis l'administration.
- [ ] CA4 quater (QA du 059-h) : **avant** la date d'ouverture, compter les comptes inscrits : ils auront tous la même échéance. Au-delà de 50, passer Resend en payant et relever le plafond quotidien (`MAX_SUBSCRIPTION_NOTICES_PER_DAY`), sinon des relances partent en retard ; au-delà de 100, certaines ne partent jamais.
- [ ] CA5 : **le jour de l'ouverture, avant toute autre chose** : aucune alerte de comptes suspendus en tête de l'administration (059-k, CA11), aucun compte en grâce ; chaque compte existant a 30 jours.
- [ ] CA6 : e-mail « abonnement ouvert » reçu à 9 h sur un compte d'essai, en français et en arabe, avec les bons prix.
- [ ] CA6 bis (QA du 059-d) : dans les consignes en **arabe**, le numéro de compte est saisi sans espace ; des groupes de chiffres séparés s'affichent dans l'ordre inverse. Le porteur compare le numéro reçu dans l'e-mail arabe à l'original, sur téléphone et sur ordinateur.
- [ ] CA7 : paiement noté sur un compte d'essai, e-mail reçu, puis ligne annulée.
- [ ] CA8 : « Votre abonnement » relu dans l'appli Android : ni prix, ni consignes, ni lien de paiement. Règle de Google relue ce jour-là, date notée.
- [ ] CA9 : pages « Confidentialité » et « Conditions » à jour. Fiche « Sécurité des données » mise à jour par le porteur. Vérifier en production que `/suppression-compte` et `/ar/suppression-compte` affichent la ligne sur les paiements gardés : c'est l'adresse donnée à Google Play.
- [x] CA10 (écrit le 28/12/2026, partie « Ouvrir l'administration, puis l'abonnement ») : `docs/deploiement.md` décrit l'ouverture et le retour en arrière : retirer la date referme tout et rouvre les réservations, sans perdre les lignes notées.
- [ ] « Conditions de l'abonnement » : remplacer la date de mise à jour (fr et ar) par le jour de publication.
- [ ] Relire à la source la règle de Google Play sur l'abonnement réglé hors de l'appli.
- [ ] Vérifier en recette puis en production qu'aucun professionnel ne porte déjà l'adresse « conditions » (les nouveaux ne peuvent plus la prendre).
- [ ] Faire relire l'arabe de la page.

## Fichiers concernés
- `docs/deploiement.md`, `docs/tests.md`, `docs/tickets/`
- `render.production.yaml` seulement si un réglage manque ; aucun code attendu

## Sécurité
Le porteur saisit seul les valeurs. Ni prix, ni consignes, ni adresse, ni capture d'une vraie fiche dans le dépôt.

## Changement visible
Oui. Essai par le porteur, sur ordinateur et sur téléphone.

## Travail en parallèle
Sans objet : dernier ticket.

## Textes exacts
Aucun nouveau.

## Hors périmètre
Paiement en ligne, factures.

## Questions au porteur
Accord explicite pour ouvrir l'abonnement en production.

## Décisions
- 2026-12-28, architecte : deux temps, pour que le porteur se serve de son administration sans attendre le prix.
- 2026-12-28, PO : point de la QA du 059-o **réglé par le 059-p (CA6)**. `/suppression-compte` cite les paiements gardés sans le nom, en fr et en ar, dès que les sept réglages sont complets, comme « Confidentialité ». Les textes de suppression dans les Réglages et sur la page « Compte en cours de suppression » restent tels quels : ce qui est gardé n'est plus relié au professionnel.
