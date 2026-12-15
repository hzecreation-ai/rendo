# Ticket 016 — Agenda du professionnel (écran P5, accueil)

- **Statut** : à faire
- **Taille** : M
- **Étape** : 4 — Le client réserve
- **Ticket parent** : aucun
- **Dépendances** : 002, 008, 032-b (l'espace du professionnel prend son thème) ; identité visuelle validée ; maquette de l'écran P5 validée (et de la navigation du professionnel)
- **Besoins** : périmètre point 3 (« le professionnel le voit aussitôt dans son agenda ») ; règle de conception 3 ; contexte d'usage (ordinateur au bureau, téléphone dehors) ; architecture parties 6.2, 7.2 (P5), 9.3
- **Recette PO** : requise (textes, présentation des statuts)
- **Branche** : `feature/016-agenda`

## Besoin (porteur)
« Gère tous tes rendez-vous clients en un seul endroit » (accroche, décision 5) ; « le pro, il sera sûrement sur son ordinateur, mais utilise aussi l'app mobile quand il est en dehors du bureau. Donc tout doit être soigné. » (décision 15.2).

## Objectif
Le professionnel connecté arrive sur son agenda : ses rendez-vous à venir, avec le nom du client, l'heure (dans son fuseau), le mode et le statut. Un nouveau rendez-vous apparaît sans recharger la page. La navigation du professionnel (Agenda, Clients, Réglages) est en place.

## Critères d'acceptation
- [ ] CA1 : écran P5 conforme à la maquette, aussi soigné sur ordinateur que sur téléphone ; action principale : ouvrir un rendez-vous (écran provisoire si 018 n'est pas fusionné).
- [ ] CA2 : rendez-vous du professionnel connecté seulement (couche d'accès du ticket 002) ; test « A ne voit rien de B ».
- [ ] CA3 : statuts lisibles sans dépendre de la couleur seule : réservé, confirmé, annulé (par le client ou le professionnel) ; passés distingués des à venir.
- [ ] CA4 : mise à jour automatique toutes les 30 secondes et au retour sur l'onglet ; pas de rechargement complet ; nouveau rendez-vous annoncé au lecteur d'écran sans voler le focus.
- [ ] CA5 : navigation du professionnel : Agenda, Clients (ticket 019), Réglages (ticket 020) ; les entrées dont l'écran n'existe pas encore sont absentes.
- [ ] CA6 : état vide (aucun rendez-vous) : message et rappel du lien à partager (vers P4).
- [ ] CA7 : tests automatiques (liste, cloisonnement, mise à jour après une réservation faite par un autre navigateur, Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite (agenda et navigation), axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : mise à jour qui échoue sans casser l'écran
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : 30 rendez-vous le même jour, nom de client très long
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `proAgenda.title` | à fixer par le PO (fr, ar) | ☐ |
| `proAgenda.empty` | à fixer par le PO | ☐ |
| `proAgenda.status.booked` / `.confirmed` / `.cancelledByClient` / `.cancelledByPro` | à fixer par le PO | ☐ |
| `proAgenda.newAppointmentAnnounce` | à fixer par le PO | ☐ |
| `proNav.agenda` / `proNav.clients` / `proNav.settings` | à fixer par le PO | ☐ |

## Hors périmètre
- Ajouter un rendez-vous à la main, congés (partie 13.4) ; synchronisation Google Agenda (partie 13.4).
- Notification sur le téléphone (ticket 024) ; statut des rappels (ticket 021-f).

## Questions au porteur
Aucune.

## Décisions

- 2026-12-15, PO (décision 38 du porteur, ticket 011-b) : **l'accès au lien ne doit pas disparaître** quand cet écran remplace l'agenda provisoire. L'inscription se termine sur l'agenda, et le lien n'est plus une étape : l'agenda est donc l'endroit où le professionnel le retrouve.
  - L'agenda garde un bouton « Votre lien de réservation » vers `/pro/lien` (texte du 011-b, `proSpace.agenda.openLink`, à reprendre ou à renommer dans `proAgenda`, même texte fr et ar), **visible sans défiler**, sur téléphone comme sur ordinateur.
  - **État vide** (CA6) : ce bouton est l'action principale (bouton plein), avec le texte du 011-b (`linkHint`) ou celui de l'état vide.
  - **Avec des rendez-vous** : l'action principale reste « ouvrir un rendez-vous » (CA1, règle 3) ; le bouton du lien reste présent, en bouton secondaire (contour), en haut de l'agenda.
  - **Navigation** (CA5) : une entrée « Votre lien » (déjà prévue par la maquette P4, « menu actif sur Votre lien ») est à trancher par le designer dans la maquette P5 ; elle s'ajoute au bouton, elle ne le remplace pas. Le lien « Rendo » vers l'agenda ajouté par le 011-b peut être remplacé par l'entrée « Agenda » de la navigation.
  - Tests : le bouton du lien est visible et ouvre P4, état vide et avec rendez-vous, fr et ar.
- 2026-12-15, architecte (ticket 010) : l'état « prêt » de la mise en route ne tient pas compte des créneaux ; un professionnel qui abandonne sur P3 arrive sur un agenda sans aucune plage. À trancher par le PO ici : agenda vide qui propose « Indiquez vos créneaux » (pas d'étape de plus dans `getProOnboardingStep`).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
