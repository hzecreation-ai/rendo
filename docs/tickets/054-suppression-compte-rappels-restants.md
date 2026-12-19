# Ticket 054 — Suppression du compte : aucun rappel ne part pendant l'heure d'effacement

- **Statut** : en revue
- **Taille** : XS
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 036
- **Besoins** : S-059 (suppression en deux temps), S-046 (on n'annonce et n'envoie que ce qui a un sens)
- **Recette PO** : non requise (aucun texte visible)
- **Branche** : `fix/054-suppression-compte-rappels`

Créé par le PO le 2026-12-18 (réserve de la recette du ticket 036). Si une autre branche a pris le numéro 054 entre-temps, renuméroter à la fusion.

## Besoin
Mineur relevé par la revue + QA du 036 : au « Oui, supprimer mon compte », un rendez-vous **déjà commencé** n'est pas annulé (règle S-059) et garde ses rappels prévus. Si un rappel « une heure avant » était en retard, il pourrait encore partir pendant l'heure d'effacement : le client recevrait un rappel d'un professionnel dont la page est déjà « introuvable » et dont le lien est « expiré ». Cas rare, mais message incohérent pour le client.

## Objectif
Dès la demande de suppression, plus aucun rappel ne part pour ce professionnel.

## Critères d'acceptation
- [ ] CA1 : dans la même transaction que la demande (036, CA2), **tous** les rappels encore prévus du professionnel passent à `SKIPPED`, y compris ceux des rendez-vous déjà commencés (qui, eux, ne sont toujours pas annulés et ne reçoivent pas de message d'annulation).
- [ ] CA2 : filet : la tâche des rappels n'envoie rien pour un professionnel dont `deletionRequestedAt` est posé.
- [ ] CA3 : les messages d'annulation planifiés par la demande partent toujours normalement.
- [ ] CA4 : tests d'intégration (rendez-vous commencé avec rappel en retard : rien ne part ; rendez-vous à venir : message d'annulation planifié) ; suite complète verte.

## Hors périmètre
- Tout changement de texte ou d'écran.

## Questions au porteur
Aucune.

## Réalisation (développeur, 19/12/2026)

- **CA1** : dans la transaction de `requestAccountDeletion` (première demande seulement), après l'annulation des rendez-vous à venir, tous les rappels `DAY_BEFORE` et `HOUR_BEFORE` encore `PLANNED` du professionnel passent à `SKIPPED` (marque « envoi en cours » retirée). Les rendez-vous déjà commencés ne sont toujours ni annulés ni prévenus ; les messages `CANCELLED_BY_PROFESSIONAL` créés juste avant ne sont pas touchés.
- **CA2** (filet) : `decideReminderDispatch` reçoit `isAccountDeletionRequested` et saute (`ACCOUNT_DELETION_REQUESTED`) tout rappel d'un professionnel dont `deletionRequestedAt` est posé ; le message d'annulation part encore. La valeur est relue sous verrou par `sendClaimedReminderForJob` (`DueReminderForJob.appointment.isAccountDeletionRequested`).
- **CA3** : prouvé de bout en bout (demande puis passage de la tâche : seul `annulation_par_le_professionnel` part).

### Fichiers modifiés
- `packages/domain/src/reminders/reminder-dispatch.ts` (+ test) ;
- `packages/db/src/professional-scope.ts`, `packages/db/src/reminder-dispatch.ts`, `packages/db/src/account-deletion.int.test.ts` ;
- `apps/jobs/src/send-due-reminders.ts` (+ `.int.test.ts`).

### Comment tester
- `pnpm check` : vert le 19/12 (racine 71, i18n 173, domain 537, integrations 130, db 285, web 732, jobs 48 ; 0 échec).
- Tests ciblés : `pnpm --filter @rdv/db test account-deletion.int.test.ts` (16) ; `pnpm --filter @rdv/jobs test send-due-reminders.int.test.ts` (26).
- **Contre-épreuve** : sans la mise à `SKIPPED` dans la transaction, le test db « ticket 054 : plus aucun rappel prévu… » échoue ; sans le filet (`isAccountDeletionRequested: false` passé à la décision), le test jobs « filet (CA2) » échoue (le rappel en retard serait parti). Code restauré ensuite.
- E2E : aucun lancé, rien de visible ne change et aucun scénario e2e ne fait tourner la tâche des rappels.

### Points d'attention pour la revue
- Un rappel d'un rendez-vous **déjà commencé** ne pouvait de toute façon plus partir (échéance = début du rendez-vous, règle « trop tard » du 021-c) : pour ce cas, la mise à `SKIPPED` rend surtout l'état de la base cohérent. Le vrai risque couvert est un rappel resté prévu par une autre voie (course avec la demande, rendez-vous que l'annulation n'aurait pas pris) : le filet le bloque.
- Un rappel en cours d'envoi au moment de la demande : la mise à jour attend le verrou de l'envoi ; s'il est parti, il reste `SENT` (rien n'est réécrit).
- Non vérifié sur l'appareil de test (aucun changement visible).
