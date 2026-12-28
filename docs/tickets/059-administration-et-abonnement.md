# Ticket 059 — Administration et abonnement (fiche parent)

- **Statut** : à faire
- **Besoins** : décision 57 du porteur (2026-12-28) ; `docs/besoins.md`, partie 10 (validée le 2026-12-28, décision 58)
- **ADR** : 010 (acceptée) ; textes : `docs/revues/2026-12-28-admin-abonnement-po.md`

## Besoin (porteur)
« mnt vu que ca sera un saas ! on doit penser à la facturation ! une page admin ou truc comme ça qui permet de gerer les clients ! » Ici, « clients » = les professionnels abonnés (décision 57). « on va essayer d'avancer le maximum avant le 30/12 ! »

## Ce que tu pourras faire à la fin
Ouvrir ton administration avec un code de ton téléphone, voir chaque professionnel et son échéance, noter un paiement reçu par virement ou en espèces, corriger une erreur, offrir des jours, suspendre et réactiver. Le professionnel voit « Votre abonnement » et reçoit les e-mails. Sans paiement, ses nouvelles réservations s'arrêtent après 7 jours ; ses rendez-vous déjà pris et leurs rappels continuent.

## Découpage
| Sous-ticket | Contenu | Ce qui change pour l'utilisateur | Taille | Dépend de | Statut |
|---|---|---|---|---|---|
| 059-a | Règle de l'abonnement dans `domain` : échéance, état, réservations ouvertes ou non | rien | M | aucune | à faire |
| 059-b | Tables, lecture des faits d'abonnement, effacement d'un compte | rien | M | aucune | à faire |
| 059-c | Réglages d'ouverture et d'administration, lus au même endroit par le site et la tâche | rien | S | aucune | à faire |
| 059-d | E-mails d'abonnement : contenus, envoi une seule fois, suivi | rien | M | 059-b | à faire |
| 059-e | Réservations fermées : blocage sur le serveur | rien (caché) | S | 059-a, b, c | à faire |
| 059-f | `forAdmin` : lire et noter, sans aucune donnée de client | rien | M | 059-a, b | à faire |
| 059-g | Second facteur et garde de l'administration, sans écran | rien (caché) | M | 059-b, c | à faire |
| 059-h | E-mails liés aux dates, par la tâche planifiée | rien (caché) | M | 059-a, c, d | à faire |
| 059-i | Page du client quand les réservations sont fermées | écran (caché) | S | 059-e ; maquette | à faire |
| 059-j | « Votre abonnement », bandeau de l'agenda, « Votre lien » | écrans (cachés) | M | 059-d, e ; maquette | à faire |
| 059-k | Administration : code de vérification et liste | écrans (cachés) | M | 059-f, g ; maquette | à faire |
| 059-l | Administration : fiche, historique, journal | écrans (cachés) | M | 059-k ; maquette | à faire |
| 059-m | Administration : noter un paiement, annuler une ligne | écrans (cachés) | M | 059-d, l ; maquette | à faire |
| 059-n | Administration : prolonger, suspendre, réactiver | écrans (cachés) | S | 059-m ; maquette | à faire |
| 059-o | Inscription, suppression du compte, « Confidentialité » | textes (cachés) | S | 059-e ; maquette | à faire |
| 059-p | Page « Conditions de l'abonnement » | page publique | S | **accord du porteur** (question 4) | à faire |
| 059-z | **Rendre visible** : réglages, essais réels, contrôle | tout apparaît | S | tous ; **prix, comptes** | à faire |

## Comment la fonction reste cachée
- **`ADMIN_EMAIL` absent** : toute adresse `/admin…` répond « introuvable ».
- **Un réglage `SUBSCRIPTION_…` absent** : état `NOT_OPEN` pour tous. Pas de page, de bandeau, d'e-mail, de suspension par la date, ni de mention à l'inscription.
- **Suspension à la main** : seule chose possible avant l'ouverture, et seulement depuis l'administration.
- Chaque sous-ticket teste les deux positions. Les tests existants, sans ces réglages, restent verts sans modification de leurs attentes, sauf les listes figées (tables, exports).

## Ordre et parallèle (trois développeurs au plus)
| Lot | En parallèle | Condition |
|---|---|---|
| 1 | 059-a, 059-b, 059-c | aucune ; besoin et ADR validés |
| 2 | 059-d dès que b est fusionné ; 059-e et 059-f dès que a, b (et c pour e) le sont | sans écran |
| 3 | 059-g et 059-h, dès qu'un développeur se libère | sans écran |
| 4 | 059-i, 059-j, 059-k | maquettes validées |
| 5 | 059-l puis 059-m puis 059-n, l'un après l'autre (même écran) ; 059-o à côté | maquettes validées |
| 6 | 059-p, puis 059-z | porteur |

Les lots 1 à 3 n'ont **aucun changement visible** : fusion sans captures, une fois la revue + QA et la CI vertes.

**Fichiers touchés par deux tickets parallèles** :

| Fichier | Tickets | Règle |
|---|---|---|
| `packages/domain/src/index.ts` | a, c, h | lignes d'export ; libre |
| `packages/db/src/index.ts` et `index.test.ts` | b, d, e, f | lignes d'export et liste figée ; petite fusion |
| `packages/db/prisma/schema.prisma` et migrations | **b seul** | aucun autre ticket ne crée de migration |
| réglages, `render*.yaml`, `.env.example`, `docs/deploiement.md` | **c seul**, puis z | les autres lisent les fonctions de c |
| `packages/i18n/src/messages/*/booking.json` | i seul | — |
| `proAgenda.json`, `proLink.json`, `proSettings.json` | j seul | — |
| `proLogin.json`, `proAccount.json`, `privacy.json` | o seul | — |
| `docs/tests.md` | tous | une partie par ticket |

## Décisions communes à tous les sous-tickets
- 2026-12-28, chef de projet : les règles du PO l'emportent sur la première version de l'ADR.
- 2026-12-28, architecte :
  1. L'état se **calcule**, il ne s'enregistre jamais (ADR 010, partie 2). Aucun écran ne refait le calcul.
  2. **Aucun prix, même fictif ou à 0**, dans un écran, un e-mail, une capture ou un test visible : « [prix] » et « [consignes de paiement] ». Les tests automatiques sans capture peuvent utiliser un montant quelconque.
  3. Jamais de coordonnées bancaires, même fausses, dans le dépôt.
  4. Page « Votre abonnement » unique, sans prix ni consignes : **hypothèse** en attendant la réponse du porteur (question 1). Elle ne touche que le 059-j.
  5. Paiements d'un compte supprimé gardés sans identité : **hypothèse** (question 5). Elle touche 059-b et 059-o.
- Le 059-a et le 059-b peuvent partir avant les réponses aux questions 1, 2 et 4.

## Points à relire par un professionnel (domaine sensible)
Sans objet (domaine « courant »). Arabe à relire par une personne de langue maternelle avant l'ouverture. Factures et statut fiscal : hors de l'appli, au porteur et à son comptable.
