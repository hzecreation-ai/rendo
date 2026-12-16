# Ticket 018 — Ouvrir un rendez-vous et l'annuler (écran P6)

- **Statut** : à faire
- **Taille** : M
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : aucun
- **Dépendances** : 004, 016-a (lignes de l'affichage Jour ; les blocs de la semaine et les cases du mois du 016-b et du 016-c ouvrent le même écran) ; identité visuelle validée ; maquette de l'écran P6 validée
- **Besoins** : précision « quand le professionnel annule, le client reçoit automatiquement un message WhatsApp » ; règle de conception 3 ; architecture parties 5.2 (`Reminder` de type `CANCELLED_BY_PROFESSIONAL`), 6.1 (annulation par le professionnel), 7.2 (P6) ; ADR 004
- **Recette PO** : requise (confirmation d'annulation, textes)
- **Branche** : `feature/018-rendez-vous-annulation`

## Besoin (porteur)
« Quand le professionnel annule : le client reçoit automatiquement un message WhatsApp » (décision 17.12).

## Objectif
Depuis l'agenda, le professionnel ouvre un rendez-vous (client, numéro, jour, heure, mode, statut) et peut l'annuler après confirmation. L'annulation libère le créneau, arrête les rappels et **prépare** le message WhatsApp au client ; l'envoi lui-même est fait par la tâche planifiée (ticket 021-c).

## Critères d'acceptation
- [ ] CA1 : écran P6 conforme à la maquette ; action principale « Annuler » (le bouton « Rejoindre la visio » viendra au ticket 022-d) ; lien vers la fiche du client (écran provisoire si 019 n'est pas fusionné).
- [ ] CA2 : annulation après une confirmation explicite (pas d'annulation en un seul clic accidentel) ; rendez-vous **commencé** (heure de début atteinte), passé ou déjà annulé : pas de bouton « Annuler » ; le numéro du client reste visible pour le prévenir directement (recette PO du ticket 004, S-023). Test : bouton présent 1 minute avant le début, absent à l'heure de début.
- [ ] CA3 : effet de l'annulation dans une seule transaction : statut `CANCELLED`, `cancelledBy` = professionnel, `cancelledAt` ; rappels restants `SKIPPED` ; un `Reminder` `CANCELLED_BY_PROFESSIONAL` créé `PLANNED` si le rendez-vous n'a pas commencé (règle 5.2) ; créneau de nouveau libre sur C1.
- [ ] CA4 : seul le professionnel du rendez-vous peut l'ouvrir et l'annuler (test « A ne peut rien faire chez B »).
- [ ] CA5 : le numéro du client s'affiche en entier pour son professionnel, de gauche à droite aussi en arabe.
- [ ] CA6 : tests automatiques (transaction d'annulation, créneau libéré, message préparé, cloisonnement, Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007) ; bouton « Annuler » bien distinct, en particulier dans le thème A
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : annulation envoyée deux fois → un seul effet
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : rendez-vous qui commence dans 1 minute
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : professionnel sur téléphone, hors du bureau
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `proAppointment.title` | à fixer par le PO (fr, ar) | ☐ |
| `proAppointment.cancel` | à fixer par le PO | ☐ |
| `proAppointment.cancelConfirm.question` / `.yes` / `.no` | à fixer par le PO | ☐ |
| `proAppointment.cancelDone` (mentionne le message envoyé au client) | à fixer par le PO | ☐ |
| `proAppointment.openClient` | à fixer par le PO | ☐ |

## Hors périmètre
- Déplacer un rendez-vous, marquer une absence (partie 13.4).
- Envoi du message WhatsApp (ticket 021-c) ; statut du message visible (ticket 021-f).
- Messagerie interne (écartée, partie 5.1).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : ticket placé à l'étape 5, avec les rappels : son effet principal (le message WhatsApp au client quand le professionnel annule) n'existe qu'avec eux, et 021-c en dépend.
- 2026-12-14, PO (recette du ticket 004) : plus de bouton « Annuler » dès l'heure de début (CA2) [P] (S-023). Raisons : le message d'annulation n'est plus envoyé après le début (règle 5.2), un client qui attend ne serait donc pas prévenu ; sans « absent » en V1, le bouton servirait à noter un client absent et fausserait le nombre d'annulations par le professionnel. Le domaine (004) permet encore l'annulation pendant la séance ; c'est l'écran qui ne la propose pas.
- 2026-12-16, designer (maquette `docs/design/maquettes/p6-rendez-vous.md`, **à valider par le porteur**, ne change pas les CA tant qu'elle ne l'est pas) : précisions proposées pour le CA1 et le CA2 : « Annuler le rendez-vous » reste à contour framboise (jamais plein, `themes.md` 4) ; la confirmation s'ouvre **sur le même écran** (aussi sans JavaScript, `?annuler`) et **montre le message WhatsApp exact** que le client recevra (texte du modèle `annulation_par_le_professionnel`, langue du rendez-vous) : ce texte doit donc être fixé par le PO avant le développement (`messages-whatsapp.md`) ; si un message précédent est en échec, la confirmation le dit ; sur téléphone, P6 est un écran secondaire (flèche retour, sans menu du bas) ; retour à l'agenda sur l'affichage et la période d'origine. Clés de texte proposées : partie 9 de la fiche (dont `proAppointment.cancelDone`, `.started`, `.error.*`, `.notFound.*`).
- 2026-12-14, PO : décision 25 du porteur (le Maroc seulement) : P6 montre le jour et l'heure du Maroc, comme tous les écrans ; le fuseau enregistré du client n'est pas affiché. Sur les écrans du professionnel, la mention « heure du Maroc » n'est pas ajoutée : il est au Maroc et lit sa propre heure (règle « un écran, une seule action principale », moins de texte) [P] (S-026). Le message d'annulation au client donne l'heure du Maroc (ticket 021-c).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
