# Ticket 059-h — E-mails liés aux dates, par la tâche planifiée

- **Statut** : en cours
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-a, 059-c, 059-d, 059-q
- **Besoins** : US-P4 ; besoin 10.8 (adresse changée, tâche en panne) ; ADR 010, partie 6
- **Recette PO** : requise (jours d'envoi), sur les résultats des tests
- **Branche** : `feature/059-h-emails-dates`

## Objectif
Une fois l'abonnement ouvert, chaque professionnel reçoit l'e-mail de sa situation du jour, une seule fois. Avant l'ouverture, la tâche ne fait rien de plus qu'aujourd'hui.

## Critères d'acceptation
- [ ] CA1 : `getDueSubscriptionNotice` (`domain`) rend au plus un genre, selon le tableau de l'ADR 010, partie 6. Exemple du besoin (échéance le 4 février 2027) : 28 janvier, 3, 5 et 12 février.
- [ ] CA2 : rien pour : abonnement pas ouvert, suspension à la main, compte en suppression, e-mail déjà parti pour cette échéance.
- [ ] CA3 : « Abonnement ouvert » part aux comptes créés avant l'ouverture, une fois, et jamais à un compte créé après.
- [ ] CA4 : envoi à partir de 9 h, heure du Maroc, après les rappels WhatsApp et l'effacement des comptes. Les passages suivants du jour n'envoient rien de plus au même professionnel.
- [ ] CA5 : l'état est relu juste avant chaque envoi : un paiement noté entre-temps annule l'e-mail.
- [ ] CA6 : tâche arrêtée plusieurs jours : à la reprise, un seul e-mail, celui du jour.
- [ ] CA7 : trois essais au plus. Un échec n'arrête ni les autres e-mails, ni les rappels, ni la purge ; le passage se termine en erreur visible, comme pour les autres parties.
- [ ] CA8 : plafond quotidien d'e-mails d'abonnement (50 par défaut), pour laisser passer les codes de connexion ; le reste part le lendemain.
- [ ] CA9 : production sans envoi réel d'e-mails : cette partie échoue et le dit, sans rien marquer « envoyé ».
- [ ] CA10 : `pnpm check` vert.
- [ ] CA11 (QA du 059-d) : les trois essais ne s'épuisent pas en quelques minutes. Un échec se reprend aujourd'hui dès le passage suivant, 5 minutes après. Espacer les essais, et ne pas réserver quand le quota du jour est atteint ou que l'adresse n'est pas prouvée. Testé avec une panne d'une heure du service d'e-mail.
- [ ] CA12 (QA du 059-d) : `reserveSubscriptionNotice` reçoit l'heure lue juste avant **chaque** envoi, pas celle du début du passage : au-delà de 10 minutes, un envoi en cours passerait pour interrompu.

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
