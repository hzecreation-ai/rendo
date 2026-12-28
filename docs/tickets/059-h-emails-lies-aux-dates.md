# Ticket 059-h — E-mails liés aux dates, par la tâche planifiée

- **Statut** : en revue
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-a, 059-c, 059-d, 059-q
- **Besoins** : US-P4 ; besoin 10.8 (adresse changée, tâche en panne) ; ADR 010, partie 6
- **Recette PO** : requise (jours d'envoi), sur les résultats des tests
- **Branche** : `feature/059-h-emails-dates`

## Objectif
Une fois l'abonnement ouvert, chaque professionnel reçoit l'e-mail de sa situation du jour, une seule fois. Avant l'ouverture, la tâche ne fait rien de plus qu'aujourd'hui.

## Critères d'acceptation
- [x] CA1 : `getDueSubscriptionNotice` (`domain`) rend au plus un genre, selon le tableau de l'ADR 010, partie 6. Exemple du besoin (échéance le 4 février 2027) : 28 janvier, 3, 5 et 12 février.
- [x] CA2 : rien pour : abonnement pas ouvert, suspension à la main, compte en suppression, e-mail déjà parti pour cette échéance.
- [x] CA3 : « Abonnement ouvert » part aux comptes créés avant l'ouverture, une fois, et jamais à un compte créé après.
- [x] CA4 : envoi à partir de 9 h, heure du Maroc, après les rappels WhatsApp et l'effacement des comptes. Les passages suivants du jour n'envoient rien de plus au même professionnel.
- [x] CA5 : l'état est relu juste avant chaque envoi : un paiement noté entre-temps annule l'e-mail.
- [x] CA6 : tâche arrêtée plusieurs jours : à la reprise, un seul e-mail, celui du jour.
- [x] CA7 : trois essais au plus. Un échec n'arrête ni les autres e-mails, ni les rappels, ni la purge ; le passage se termine en erreur visible, comme pour les autres parties.
- [x] CA8 : plafond quotidien d'e-mails d'abonnement (50 par défaut), pour laisser passer les codes de connexion ; le reste part le lendemain.
- [x] CA9 : production sans envoi réel d'e-mails : cette partie échoue et le dit, sans rien marquer « envoyé ».
- [x] CA10 : `pnpm check` vert.
- [x] CA11 (QA du 059-d) : les trois essais ne s'épuisent pas en quelques minutes. Un échec se reprend aujourd'hui dès le passage suivant, 5 minutes après. Espacer les essais, et ne pas réserver quand le quota du jour est atteint ou que l'adresse n'est pas prouvée. Testé avec une panne d'une heure du service d'e-mail.
- [x] CA12 (QA du 059-d) : `reserveSubscriptionNotice` reçoit l'heure lue juste avant **chaque** envoi, pas celle du début du passage : au-delà de 10 minutes, un envoi en cours passerait pour interrompu.

## Fichiers concernés
- Nouveau : `packages/domain/src/subscription/subscription-notice.ts` et son test ; `packages/domain/src/index.ts`
- Nouveau : `apps/jobs/src/send-subscription-notices.ts` et ses tests
- `apps/jobs/src/scheduled-pass.ts`, `scheduled-pass.test.ts`, `index.ts`
- `packages/db/src/subscription-notices.ts` (liste des comptes à examiner)

## Tests attendus
Un professionnel suivi jour par jour de l'inscription à la suspension ; deux passages en même temps ; panne de 10 jours ; prolongation après une relance (nouvelle échéance, nouvelle relance) ; réactivation après une suspension à la main.

## Sécurité
Adresse masquée au journal. Jamais les consignes ni le prix dans un journal.

## Changement visible
Non. Essai à la main sur le poste, avec le faux envoi. **La tâche ne tourne pas en recette gratuite** : le vrai passage se vérifie au 059-z.

## Travail en parallèle
Avec 059-g. Aucun fichier commun.

## Textes exacts
Ceux du 059-d.

## Hors périmètre
« Paiement reçu » (059-m) et « suspendu à la main » (059-n).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-28, architecte : plafond de 50, soit la moitié des 100 e-mails quotidiens gratuits de Resend.
- 2026-12-28, architecte (décision 59) : jours d'envoi inchangés ; la tâche transmet les quatre prix aux e-mails. Une ligne « visio activée » ne déclenche aucun e-mail et, comme elle ne change pas l'échéance, n'en répète aucun.
- 2026-12-28, QA du 059-d : le délai entre deux essais est à fixer ici. Deux bornes : « 1 jour avant » ne part que sur deux jours, et la reprise d'un envoi interrompu s'arrête à 11 heures. Si l'e-mail du jour a changé entre-temps, la ligne interrompue n'est pas reprise.
- 2026-12-28, développeur (CA11) : deux heures au moins entre deux essais ; après deux échecs, le troisième attend le lendemain 9 h. Un envoi interrompu se reprend entre 2 et 11 heures après. Pas de migration : la date et le nombre d'essais suffisent.
- 2026-12-28, développeur : « Abonnement ouvert » ne part que pendant l'essai. Le tableau de l'ADR ne le dit pas, mais l'e-mail promet 30 jours gratuits : faux pour un compte déjà payé. À confirmer par le PO.
- 2026-12-28, développeur : prix des e-mails écrits « 1 234 DH », avec les centimes seulement s'il y en a (« 456,50 DH ») ; « درهم » en arabe. À confirmer par le PO.

## Réalisation
Faite le 2026-12-28.

**Fichiers**
- `packages/domain/src/subscription/subscription-notice.ts` : `getDueSubscriptionNotice` (e-mail du jour, déjà parti, essais), heure d'envoi, plafond. Les bornes des reprises (3 essais, 11 heures) y sont passées depuis `@rdv/db`, qui les réexporte.
- `packages/db/src/subscription-notices.ts` : quatre lectures pour la tâche (comptes à examiner, e-mails notés, destinataire, nombre du jour). `subscription-facts.ts` : la lecture d'un compte et celle de tous partagent les mêmes colonnes ; comportement inchangé.
- `apps/jobs/src/send-subscription-notices.ts` (la partie elle-même), `subscription-email-config.ts` (service d'e-mail et contact), `scheduled-pass.ts` (appel en dernier), `index.ts` (commentaire).
- **Hors de la liste prévue** : `packages/i18n/src/money.ts` (`formatDirhams`, réutilisable au 059-m) ; `erase-deleted-accounts.int.test.ts` (une ligne, la nouvelle partie du passage).

**Déroulement d'un passage**
1. Avant 9 h ou abonnement pas ouvert : rien, sans lire la base.
2. Réglages d'e-mail contrôlés ; un défaut arrête cette partie seule, en nommant le réglage.
3. Une lecture de tous les comptes, puis les e-mails dus dans l'ordre : 1 jour avant, suspendu, grâce, 7 jours avant, ouvert.
4. Avant chaque envoi : heure, durée, quota et plafond revérifiés, état relu, puis réservation à l'heure lue à cet instant.

**Arrêts d'un passage** (le reste attend un passage suivant)

| Cause | Reprise |
|---|---|
| service d'e-mail en panne : dès le premier échec | passage suivant, avec un autre compte |
| trois échecs d'affilée, quelle que soit la cause | passage suivant |
| deux minutes écoulées (plus l'envoi en cours, environ 33 s) | passage suivant |
| quota de Resend épuisé | lendemain 9 h |
| plafond de 50 atteint | lendemain 9 h |

- Le plafond compte les e-mails envoyés ou en cours, ceux du site compris, jamais les échecs.
- Le quota épuisé est retenu dans la table `RateLimitCounter`, effacé par la purge. L'e-mail qui le découvre use un essai ; aucun autre ce jour-là.
- Adresse non prouvée : rien de réservé, seulement comptée au bilan. Ce n'est pas un échec du passage.
- Échéance changée dans la journée : pas de second e-mail lié aux dates le même jour.

**Coût d'un passage**, mesuré avec 1 000 professionnels et environ 11 000 lignes de registre, sur un poste chargé : 3 requêtes et 0,7 à 1,5 s quand rien n'est dû ; environ 10 requêtes de plus par e-mail ; 34 e-mails en 1,9 s avec le faux service.

**Comment tester** : `pnpm --filter @rdv/jobs test send-subscription scheduled-pass` ; `pnpm --filter @rdv/domain test` ; `pnpm --filter @rdv/db test subscription`.

**Résultat** : `pnpm check` vert, 3 684 tests (dépôt 182, domain 752, i18n 269, integrations 256, db 467, web 1 608, jobs 150). Une première exécution avait échoué : base locale injoignable un moment, sans rapport avec le code. `pnpm test:e2e` non lancé : aucun écran ne change.

**Essai à la main** : vraie commande `scheduled`, base jetable, faux service. Premier passage : un e-mail ; deuxième : aucun ; réglages de production sans envoi réel : code de sortie 1, `EMAIL_MODE` nommé, rappels passés avant.

**Points d'attention pour la revue**
- `nextVideoChange` n'est pas lu : aucun de ces cinq e-mails n'annonce la fin de la visio.
- Le journal garde l'adresse **masquée** (faux service et échecs), comme le veut la fiche ; le bilan ne donne que des nombres.
- Annuler un paiement noté par erreur n'envoie rien sur le moment, mais le passage suivant peut envoyer l'e-mail de la situation retrouvée (« suspendu », par exemple).

**Limites**
- Aucun vrai e-mail envoyé ; vrai passage à vérifier au 059-z.
- « 1 jour avant » essayé pour la première fois le jour de l'échéance n'a que deux essais : le lendemain, c'est l'e-mail de grâce.
- Deux passages en même temps peuvent dépasser le plafond d'un e-mail. Render n'en lance jamais deux à la fois.
- Un e-mail raté deux fois puis réessayé plus de 24 heures après le premier essai peut faire un doublon si le premier était parti sans réponse : limite acceptée au 059-d.
