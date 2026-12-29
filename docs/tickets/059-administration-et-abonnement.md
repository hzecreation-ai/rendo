# Ticket 059 — Administration et abonnement (fiche parent)

- **Statut** : en cours ; code terminé le 28/12/2026, reste la mise en service (059-z), avec les prix et les comptes du porteur
- **Besoins** : décision 57 du porteur (2026-12-28) ; `docs/besoins.md`, partie 10 (validée le 2026-12-28, décision 58)
- **ADR** : 010 (acceptée) ; textes : `docs/revues/2026-12-28-admin-abonnement-po.md`, puis `docs/revues/2026-12-28-deux-formules-po.md`, qui l'emporte (décision 59)

## Besoin (porteur)
« mnt vu que ca sera un saas ! on doit penser à la facturation ! une page admin ou truc comme ça qui permet de gerer les clients ! » Ici, « clients » = les professionnels abonnés (décision 57). « on va essayer d'avancer le maximum avant le 30/12 ! »

## Ce que tu pourras faire à la fin
Ouvrir ton administration avec un code de ton téléphone, voir chaque professionnel et son échéance, noter un paiement reçu par virement ou en espèces, corriger une erreur, offrir des jours, suspendre et réactiver, choisir la formule payée (sans ou avec visio) et activer la visio en cours de période. Le professionnel voit « Votre abonnement » et reçoit les e-mails. Sans paiement, ses nouvelles réservations s'arrêtent après 7 jours ; ses rendez-vous déjà pris et leurs rappels continuent.

## Découpage
| Sous-ticket | Contenu | Ce qui change pour l'utilisateur | Taille | Dépend de | Statut |
|---|---|---|---|---|---|
| 059-a | Règle de l'abonnement dans `domain` : échéance, état, réservations ouvertes ou non | rien | M | aucune | terminé, PR #149 |
| 059-b | Tables, lecture des faits d'abonnement, effacement d'un compte | rien | M | aucune | terminé, PR #151 |
| 059-c | Réglages d'ouverture et d'administration, lus au même endroit par le site et la tâche | rien | S | aucune | terminé, PR #150 |
| 059-q | Formules sans et avec visio : la règle dans `domain` | rien | S | 059-a, b, c | terminé, PR #153 |
| 059-d | E-mails d'abonnement : contenus, envoi une seule fois, suivi | rien | M | 059-b | terminé, PR #152 |
| 059-e | Réservations fermées, et réservations en visio fermées : blocage sur le serveur | rien (caché) | S | 059-a, b, c, q | terminé, PR #154 |
| 059-f | `forAdmin` : lire et noter, sans aucune donnée de client | rien | M | 059-a, b, q | terminé, PR #155 |
| 059-g | Second facteur et garde de l'administration, sans écran | rien (caché) | M | 059-b, c | terminé, PR #157 |
| 059-h | E-mails liés aux dates, par la tâche planifiée | rien (caché) | M | 059-a, c, d, q | terminé, PR #158 |
| 059-i | Page du client quand les réservations sont fermées | écran (caché) | S | 059-e ; maquette | terminé, PR #160 |
| 059-j | « Votre abonnement », bandeau de l'agenda, « Votre lien » | écrans (cachés) | M | 059-d, e ; maquette | terminé, PR #170 |
| 059-r | « Vos créneaux » sans visio, bandeaux de la visio | écrans (cachés) | M | 059-e, j, q ; maquette | terminé, PR #174 |
| 059-k | Administration : code de vérification et liste | écrans (cachés) | M | 059-f, g ; maquette | terminé, PR #162 et #168 |
| 059-l | Administration : fiche, historique, journal | écrans (cachés) | M | 059-k ; maquette | terminé, PR #164 |
| 059-m | Administration : noter un paiement, annuler une ligne | écrans (cachés) | M | 059-d, l ; maquette | terminé, PR #169 |
| 059-n | Administration : prolonger, suspendre, réactiver, activer la visio | écrans (cachés) | M | 059-m ; maquette | terminé, PR #173 |
| 059-o | Inscription, suppression du compte, « Confidentialité » | textes (cachés) | S | 059-e ; maquette | terminé, PR #165 |
| 059-p | Page « Conditions de l'abonnement » | page publique | S | textes du PO ; maquette | terminé, PR #172 |
| 059-z | **Rendre visible** : réglages, essais réels, contrôle | tout apparaît | S | tous ; **prix, comptes** | à faire |

## Comment la fonction reste cachée
- **`ADMIN_EMAIL` absent** : toute adresse `/admin…` répond « introuvable ».
- **Un réglage `SUBSCRIPTION_…` absent** : état `NOT_OPEN` pour tous. Pas de page, de bandeau, d'e-mail, de suspension par la date, ni de mention à l'inscription. Visio ouverte à tous : aucune formule ne s'applique.
- **Suspension à la main** : seule chose possible avant l'ouverture, et seulement depuis l'administration.
- Chaque sous-ticket teste les deux positions. Les tests existants, sans ces réglages, restent verts sans modification de leurs attentes, sauf les listes figées (tables, exports).

## Ordre et parallèle (trois développeurs au plus)
| Lot | En parallèle | Condition |
|---|---|---|
| 1 | 059-a, 059-b, 059-c | b et c avec leur complément « formules », avant leur fusion |
| 2 | 059-q dès que a, b et c sont fusionnés ; 059-d et 059-g à côté | sans écran |
| 3 | 059-e, 059-f et 059-h, dès que q est fusionné (et d pour h) | sans écran |
| 4 | 059-i, 059-j, 059-k | maquettes validées |
| 5 | 059-l puis 059-m puis 059-n, l'un après l'autre (même écran) ; à côté, 059-r (après j) et 059-o | maquettes validées |
| 6 | 059-p, puis 059-z | porteur |

Les lots 1 à 3 n'ont **aucun changement visible** : fusion sans captures, une fois la revue + QA et la CI vertes.

**Fichiers touchés par deux tickets parallèles** :

| Fichier | Tickets | Règle |
|---|---|---|
| `packages/domain/src/index.ts` | a, c, q, h | lignes d'export ; libre |
| `packages/db/src/index.ts` et `index.test.ts` | b, d, e, f | lignes d'export et liste figée ; petite fusion |
| `packages/db/prisma/schema.prisma` et migrations | **b seul** | aucun autre ticket ne crée de migration |
| réglages, `render*.yaml`, `.env.example`, `docs/deploiement.md` | **c seul**, puis z | les autres lisent les fonctions de c |
| `packages/i18n/src/messages/*/booking.json` | i seul | — |
| `proAgenda.json`, `proLink.json`, `proSettings.json`, bandeau de l'agenda | j, puis r | jamais en même temps |
| `proLogin.json`, `proAccount.json`, `privacy.json` | o seul | — |
| `docs/tests.md` | tous | une partie par ticket |

## Décisions communes à tous les sous-tickets
- 2026-12-28, chef de projet : les règles du PO l'emportent sur la première version de l'ADR.
- 2026-12-28, architecte :
  1. L'état se **calcule**, il ne s'enregistre jamais (ADR 010, partie 2). Aucun écran ne refait le calcul.
  2. **Aucun prix, même fictif ou à 0**, dans un écran, un e-mail, une capture ou un test visible : « [prix] » et « [consignes de paiement] ». Les tests automatiques sans capture peuvent utiliser un montant quelconque.
  3. Jamais de coordonnées bancaires, même fausses, dans le dépôt.
  4. Page « Votre abonnement » unique, sans prix ni consignes (validé, décision 58.1).
  5. Paiements d'un compte supprimé gardés sans identité (validé, décision 58.5).
- 2026-12-28, architecte (décision 59, deux formules) :
  1. La formule du jour se **calcule** (ADR 010, partie 2 ter). Un seul point de décision, `isVideoBookingOpen` ; un seul point de blocage, `bookAppointment`.
  2. Rappels, salle de visio et rendez-vous déjà pris ne lisent jamais la formule.
  3. Les tables entrent dans le 059-b et les quatre prix dans le 059-c, avant leur fusion. Le 059-a se fusionne tel quel.
  4. Aucun changement pour le 059-g.
- 2026-12-28, QA du 059-c puis architecte : alerte si la date d'ouverture suspend déjà des comptes, et prix affichés en DH (059-k) ; prix contrôlés avant l'ouverture (059-z) ; borne de 100 000 DH dans `domain`, créée au 059-c, appliquée aux paiements au 059-q.

## Points à relire par un professionnel (domaine sensible)
Sans objet (domaine « courant »). Arabe à relire par une personne de langue maternelle avant l'ouverture. Factures et statut fiscal : hors de l'appli, au porteur et à son comptable.
