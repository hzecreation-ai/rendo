# Ticket 054 — Suppression du compte : aucun rappel ne part pendant l'heure d'effacement

- **Statut** : en cours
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
