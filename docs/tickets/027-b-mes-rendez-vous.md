# Ticket 027-b — Le client retrouve tous ses rendez-vous (écran C7)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : 027-a ; 021-e (C4) ; identité visuelle validée ; maquette de l'écran C7 validée
- **Besoins** : précision « il regroupe ses rendez-vous chez tous les professionnels » ; architecture partie 7.1 (C7), 9.3 ; ADR 005
- **Recette PO** : requise (ce que voit le client « avec compte », partie 13.3 de l'architecture ; textes)
- **Branche** : `feature/027-b-mes-rendez-vous`

## Besoin (porteur)
« Gère tous tes rendez-vous clients en un seul endroit ! » (accroche) — vu du client : tous ses rendez-vous, chez tous ses professionnels.

## Objectif
Le client connecté voit la liste de ses rendez-vous à venir et passés, chez tous les professionnels où son numéro est connu, et ouvre un rendez-vous (même contenu et mêmes actions que C4).

## Critères d'acceptation
- [ ] CA1 : écran C7 conforme à la maquette ; action principale : ouvrir un rendez-vous ; à venir d'abord, passés ensuite.
- [ ] CA2 : chaque ligne : professionnel (nom, métier), jour et heure du Maroc, mode, statut ; « Heures du Maroc (GMT) » dit une seule fois en haut de la liste, discrètement (même texte que `booking.chooseSlot.timeZoneNote`, ticket 014), pas sur chaque ligne (décision 25).
- [ ] CA3 : ouvrir un rendez-vous affiche le même contenu que C4, avec les mêmes actions (annuler ; rejoindre la visio si visible), sans jeton : l'accès est vérifié par la session et le numéro vérifié.
- [ ] CA4 : seulement les rendez-vous liés au numéro vérifié (test) ; état vide clair.
- [ ] CA5 : déconnexion.
- [ ] CA6 : derrière l'interrupteur `CLIENT_ACCOUNT_VISIBLE` ; tests (Playwright Chromium et WebKit `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit pour la liste (C7) ; un rendez-vous ouvert s'affiche dans le thème de son professionnel : captures avec des rendez-vous chez les trois professionnels de démonstration (A, B, C) (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : 100 rendez-vous chez 5 professionnels
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `clientAppointments.title` | à fixer par le PO (fr, ar) | ☐ |
| `clientAppointments.upcoming` / `.past` / `.empty` | à fixer par le PO | ☐ |
| `clientAppointments.logout` | à fixer par le PO | ☐ |

## Hors périmètre
- Réserver depuis C7 (pas d'annuaire : on réserve par le lien du professionnel).
- Profil du client, préférences (non prévus).
- Heure du client à l'étranger (décision 25).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : ce que voit le client « avec compte » (point 13.3 de l'architecture) : la liste de ses rendez-vous et, pour chacun, le contenu de C4 ; **rien de plus** en V1.
- 2026-12-14, PO : « Supprimer mon compte » sur cet écran recommandé au porteur (question 4) : il supprime le compte de connexion et défait le lien avec les fiches ; les fiches restent chez chaque professionnel, qui peut les supprimer. À ajouter à ce ticket si le porteur l'accepte.
- 2026-12-14, porteur : accepté (décision 20.3). Architecte : fait dans un sous-ticket à part, 027-c, pour garder celui-ci de taille S ; C7 lui laisse la place d'une action secondaire.
- 2026-12-14, PO (recette du ticket 003) : l'heure de chaque ligne (CA2) est écrite avec les textes `time.oneZone`, `time.twoZones`, `time.twoZonesOtherDay` du ticket 003 (aucun nom de fuseau d'`Intl`) ; si un professionnel n'est pas dans un fuseau du Maroc, nouveaux textes à demander au PO [P] (S-019).
- 2026-12-14, PO : décision 25 du porteur appliquée ; elle remplace la ligne précédente. Chaque ligne donne le jour et l'heure du Maroc, sans mention répétée ; « Heures du Maroc (GMT) » est dit une fois en haut de la liste ; un rendez-vous ouvert reprend C4 (`time.oneZone`) ; plus de `time.twoZones` ni `time.twoZonesOtherDay`, plus de « chez vous » (CA2 réécrit) [P] (S-026).
- 2026-12-14, architecte (ADR 007, complément, point 1) : la page de présentation est rendue à l'avance et ne sait pas si le client est connecté ; son lien « Mes rendez-vous » mène toujours à `/mes-rendez-vous`. Sans session de client, cette adresse conduit donc à la connexion du client (C6, ticket 027-a), puis revient à C7 après connexion. Test à ajouter.

- 2026-12-15, architecte (décisions 34 et 35) : l'état « compte sans numéro prouvé » de C7 (liste vide, action « Ajouter mon numéro WhatsApp ») est fait au sous-ticket **027-d**, pas ici : un tel compte n'existe qu'à partir de 027-d. Ici, C7 suppose un numéro prouvé (seul cas possible avec 027-a). Laisser la place, dans la mise en page, à une action de plus (027-d) et à une action secondaire (027-e).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
- 2026-12-14, chef de projet : décision 26 du porteur : sur les écrans du client et dans les rappels, le fuseau est précisé : « heure du Maroc, GMT » (fr) / « بتوقيت المغرب، GMT » (ar, à faire relire) ; aucune mention de l'heure sur les écrans du professionnel.
