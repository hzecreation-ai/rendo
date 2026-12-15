# Ticket 015 — Le client réserve sans compte (écrans C2 « Vos coordonnées » et C3 « Rendez-vous réservé »)

- **Statut** : à faire
- **Taille** : M
- **Étape** : 4 — Le client réserve
- **Ticket parent** : aucun
- **Dépendances** : 002, 004, 014 (C2 et C3 héritent du thème du professionnel, ticket 032-b) ; identité visuelle validée ; maquettes des écrans C2 et C3 validées
- **Besoins** : périmètre point 3 ; principe « deux types de comptes » (réserver sans compte la première fois) ; architecture parties 5.2, 6.1 (réservation, fiche client), 7.1 (C2, C3), 9.1, 9.3, 10 ; ADR 005, 006
- **Recette PO** : requise (mention d'information sur les rappels, textes, règle « créneau pris »)
- **Branche** : `feature/015-reserver-sans-compte`

## Besoin (porteur)
« Le 1er point oui ça peut être une option pour un premier client ! » (décision 8) ; « Le client réserve par ce lien, sans compte la première fois, et le professionnel le voit aussitôt dans son agenda » (décision 16.3).

## Objectif
Après avoir choisi un créneau, le client donne son nom et son numéro WhatsApp, réserve, et voit une page de confirmation. Le rendez-vous est enregistré, sa fiche client est retrouvée ou créée chez ce professionnel, et ses rappels sont planifiés (envoyés plus tard, ticket 021).

## Critères d'acceptation
- [ ] CA1 : écran C2 conforme à la maquette : nom (alphabet arabe ou latin), numéro WhatsApp (indicatif `+212` proposé, numéros étrangers acceptés, validé par libphonenumber-js, enregistré au format international), mention d'information sur les rappels WhatsApp ; une action principale « Réserver ».
- [ ] CA2 : le créneau est revérifié sur le serveur ; insertion protégée par la contrainte anti-chevauchement ; deux clients sur le même créneau → le second voit « ce créneau vient d'être pris » et revient au choix (test d'intégration en parallèle).
- [ ] CA3 : double envoi impossible (clé d'idempotence par réservation) ; formulaire utilisable sur réseau lent, sans JavaScript lourd.
- [ ] CA4 : fiche `Client` retrouvée par (professionnel, numéro), sinon créée ; un client qui revient sans compte retrouve son historique chez ce professionnel.
- [ ] CA5 : fuseau du navigateur du client enregistré sur le rendez-vous s'il est connu (gardé pour plus tard, jamais affiché en V1, décision 25) ; langue du rendez-vous = langue de l'interface du client (sert aux rappels) ; mode du rendez-vous recopié de la plage du créneau choisi (décision 20.4), revérifié sur le serveur.
- [ ] CA6 : rappels `DAY_BEFORE` et `HOUR_BEFORE` créés en `PLANNED` ou `SKIPPED` (ticket 004) ; rien n'est envoyé dans ce ticket.
- [ ] CA7 : écran C3 conforme à la maquette : récapitulatif (professionnel, jour et heure à l'heure du Maroc avec le texte `time.oneZone` du ticket 003, mode), annonce des rappels sur WhatsApp ; action principale « Terminé ». La proposition de créer un compte n'apparaît pas encore (ticket 027-z).
- [ ] CA8 : limitation de débit sur la réservation (par adresse IP et par numéro) ; valeurs notées dans « Décisions ».
- [ ] CA9 : journaux sans numéro complet (masqué `+2126••••12`).
- [ ] CA10 : tests automatiques (réservation, créneau pris, idempotence, fiche client, Playwright Chromium et WebKit `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur ; essai sur le téléphone du porteur en recette.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite pour C2 et pour C3, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom très long, numéro avec espaces ou `00212`, numéro français ou canadien
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : client sur téléphone, clavier numérique pour le numéro
- [x] Français et arabe (droite à gauche) : numéro de téléphone toujours affiché de gauche à droite
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `booking.details.title` | à fixer par le PO (fr, ar) | ☐ |
| `booking.details.nameLabel` | à fixer par le PO | ☐ |
| `booking.details.phoneLabel` | à fixer par le PO | ☐ |
| `booking.details.remindersNotice` (mention d'information) | à fixer par le PO | ☐ |
| `booking.details.submit` | à fixer par le PO | ☐ |
| `booking.error.slotTaken` | à fixer par le PO | ☐ |
| `booking.error.invalidPhone` | à fixer par le PO | ☐ |
| `booking.done.title` / `booking.done.summary` / `booking.done.remindersInfo` / `booking.done.finish` | à fixer par le PO | ☐ |

## Hors périmètre
- Compte client et connexion (ticket 027).
- E-mail de confirmation au client (partie 13.4).
- Motif du rendez-vous, notes (jamais gardés, partie 9.1).
- Paiement.
- Heure du client à l'étranger (décision 25). Les numéros étrangers restent acceptés (CA1) : un client hors du Maroc peut réserver, il lit l'heure du Maroc.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : la mention d'information de C2 suit le guide de la CNDP pour les formulaires (responsable, finalité, destinataires dont Meta pour WhatsApp, droits d'accès, de rectification et d'opposition, numéro de récépissé CNDP une fois obtenu) [F] (S-014) ; texte court à l'écran et lien vers la page de confidentialité si le porteur accepte la question 3. La question d'une case à cocher, évoquée par ce guide, est tranchée dans ce ticket avant le développement.
- 2026-12-14, PO : aucun message WhatsApp ne part après la réservation ; C3 est la seule confirmation du client. Ses textes devront donc redire clairement le jour, l'heure et l'arrivée d'un rappel sur WhatsApp la veille.
- 2026-12-14, porteur : page « confidentialité » acceptée (décision 20.2) ; elle arrive au ticket 037, qui ajoute le lien depuis C2. Mode par plage horaire accepté (décision 20.4) : CA5 précisé par l'architecte.
- 2026-12-14, PO (recette du ticket 003) : l'heure du récapitulatif C3 (CA7) est écrite avec les textes `time.oneZone`, `time.twoZones`, `time.twoZonesOtherDay` du ticket 003 (le Maroc toujours en clair, date du Maroc en entier si le jour diffère, aucun nom de fuseau d'`Intl`) ; la date est celle du calendrier du client [P] (S-019).
- 2026-12-14, PO : décision 25 du porteur appliquée ; elle remplace la ligne précédente. L'heure de C3 (CA7) est l'heure du Maroc, écrite avec `time.oneZone` (« 17 h 00 (heure du Maroc, GMT) ») ; la date est celle du Maroc ; plus de `time.twoZones` ni `time.twoZonesOtherDay`, plus de « chez vous » [P] (S-026). Le fuseau du navigateur reste enregistré (CA5) sans être affiché.
- 2026-12-14, chef de projet (leçon du BUG-001) : `findOrCreateClient` relit la fiche après une erreur d'unicité (`P2002`), mais cette relecture **ne marche pas dans une transaction PostgreSQL** (la transaction est interrompue après l'échec, code `25P02`). Si ce ticket crée la fiche client et le rendez-vous dans une même transaction, passer par une insertion qui ignore le doublon (`INSERT … ON CONFLICT DO NOTHING` ou `createMany({ skipDuplicates: true })`) puis une lecture, et ajouter un test simultané dans la transaction. Détail : `docs/tickets/BUG-001-fiche-client-simultanee.md`.

- 2026-12-15, PO (décision 34 du porteur : e-mail et numéro, identifiants uniques des **comptes**) : rien ne change dans ce ticket. Le numéro donné sur C2 **n'est pas un identifiant de compte** : aucune règle d'unicité ne s'y applique (un parent réserve pour deux enfants avec son numéro ; un même numéro est client de plusieurs professionnels) et il ne refuse jamais une réservation parce qu'un compte le porte déjà. Les rappels partent toujours vers le numéro donné à la réservation, avec ou sans compte (S-027).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
- 2026-12-14, chef de projet : décision 26 du porteur : sur les écrans du client et dans les rappels, le fuseau est précisé : « heure du Maroc, GMT » (fr) / « بتوقيت المغرب، GMT » (ar, à faire relire) ; aucune mention de l'heure sur les écrans du professionnel.
