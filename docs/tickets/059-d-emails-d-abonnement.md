# Ticket 059-d — E-mails d'abonnement : contenus, envoi une seule fois, suivi

- **Statut** : à faire
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-b
- **Besoins** : US-P4 (CA1, CA4 à CA7) ; ADR 010, partie 6
- **Recette PO** : requise (textes), sur les e-mails produits par les tests
- **Branche** : `feature/059-d-emails-abonnement`

## Objectif
Le site et la tâche disposent des sept e-mails, en français et en arabe, et d'un envoi qui ne part jamais deux fois. Personne ne l'appelle encore.

## Critères d'acceptation
- [ ] CA1 : une fonction par e-mail de l'avis PO, partie 5, construit l'objet et le corps dans la langue du professionnel. `{product}` isolé en arabe comme dans `login-code-email.ts`.
- [ ] CA2 : prix, consignes et contact sont reçus en paramètre, jamais lus ici. Dates en toutes lettres avec l'année.
- [ ] CA3 : « paiement reçu » dit qu'il ne remplace pas une facture ; avec `.stillClosed` si le compte est suspendu à la main.
- [ ] CA4 : `EmailMessage` accepte une clé d'idempotence facultative, transmise à Resend. Sans clé, les codes de connexion partent comme avant.
- [ ] CA5 : `reserveSubscriptionNotice` réserve (professionnel, genre, `eventKey`) ; deux appels simultanés : un seul obtient l'envoi. `markSubscriptionNotice` note envoyé ou échoué, avec le nombre d'essais.
- [ ] CA6 : `sendSubscriptionEmail` enchaîne réserver, envoyer, marquer. Un échec est marqué et rendu à l'appelant, jamais levé. Adresse non prouvée ou en `.invalid` : échec marqué, aucun appel.
- [ ] CA7 : aucun e-mail ne cite un client ni un rendez-vous ; adresse masquée dans les journaux.
- [ ] CA8 : `pnpm check` vert (dont clés égales en français et en arabe, espaces insécables).

**Complément « formules » (décision 59)**
- [ ] CA9 : les e-mails qui citent les prix reçoivent les **quatre** prix en paramètre, rangés par formule et par durée (059-c, CA10).
- [ ] CA10 : « paiement reçu » reçoit en paramètre l'une des quatre phrases de formule (`planVideo`, `planVideoLater`, `planBasicLater`, `planBasicNow`) et sa date. Le choix de la phrase se fait au 059-m.
- [ ] CA11 : toujours sept e-mails : aucun pour l'activation de la visio.

## Fichiers concernés
- `packages/i18n/src/messages/fr/email.json`, `ar/email.json` ; nouveau `packages/i18n/src/subscription-emails.ts` et son test (modèle : `push-messages.ts`) ; `packages/i18n/src/index.ts`
- `packages/integrations/src/email/email-sender.ts`, `resend-email-sender.ts`, leurs tests ; nouveau `packages/integrations/src/email/send-subscription-email.ts`, qui **reçoit** les fonctions « réserver » et « marquer » en paramètres : `integrations` et `db` ne peuvent pas s'importer (`tests/module-boundaries.test.ts`)
- Nouveau : `packages/db/src/subscription-notices.ts` et son test d'intégration ; `packages/db/src/index.ts`, `index.test.ts`

## Tests attendus
Contenu exact des e-mails dans les deux langues, avec des repères « [prix] » et « [consignes de paiement] » ; deux réservations simultanées ; reprise après un échec ; même clé envoyée deux fois.

## Sécurité
Aucune consigne de paiement réelle, même fausse, dans les tests ou les fichiers.

## Changement visible
Non à l'écran. Le PO relit les textes produits.

## Travail en parallèle
Avec 059-e et 059-f (exports de `@rdv/db` : petite fusion). Pas en même temps qu'un ticket qui modifie `email.json`.

## Textes exacts
Avis PO, partie 5, repris tels quels, sauf ce que remplace `docs/revues/2026-12-28-deux-formules-po.md`, partie 2.

## Hors périmètre
Choisir le jour d'envoi (059-h) ; appeler l'envoi depuis l'administration (059-m, 059-n).

## Questions au porteur
Aucune.

## Décisions
