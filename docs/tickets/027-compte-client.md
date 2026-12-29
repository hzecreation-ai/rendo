# Ticket 027 — Compte client facultatif, par code WhatsApp (fiche parent)

- **Statut** : à faire
- **Besoins** : principe « deux types de comptes » ; précision « compte client facultatif, par un code reçu sur WhatsApp ; il regroupe ses rendez-vous chez tous les professionnels » ; architecture parties 5.2 (`User`, `Client.userId`), 7.1 (C3, C6, C7), 9.3 ; question 7
- **ADR** : 005 (comptes et connexion), 004 (modèle `code_connexion`)

## Besoin (porteur)
« Parce que sinon le client a déjà un compte aussi comme le pro » (décision 8) ; « code reçu sur WhatsApp pour le client. Ni mot de passe ni SMS » (décision 17.7).

## Ce que tu pourras faire à la fin
Après avoir réservé, un client peut, s'il le veut, créer son compte en recevant un code sur WhatsApp (ou, depuis la décision 34, par e-mail). Il retrouve alors en un seul endroit tous ses rendez-vous, chez tous les professionnels qui utilisent l'appli, dès que son numéro WhatsApp est vérifié. Il peut ajouter l'autre moyen de connexion, puis entrer par l'un ou l'autre.

## Découpage
| Sous-ticket | Contenu | Ce qui change pour l'utilisateur | Taille | Statut |
|---|---|---|---|---|
| 027-a | Connexion du client par code WhatsApp (écran C6) et rattachement de ses fiches | rien (caché : aucun lien vers `/connexion`) | M | terminé, PR #94 |
| 027-b | Écran C7 « Mes rendez-vous » | rien (caché) | S | terminé, PR #97 |
| 027-c | Le client supprime son compte depuis C7 (ajouté le 2026-12-14, décision 20.3) | rien (caché) | S | terminé, PR #98 |
| 027-d | Compte par e-mail sur C6 ; C7 sans numéro → « Ajouter mon numéro WhatsApp » ; fonction partagée `attachProvenPhone` (ajouté le 2026-12-15, décision 34) | rien (caché) | M | terminé, PR #101 |
| 027-e | Ajouter son adresse e-mail depuis C7 ; fonction partagée `attachProvenEmail` (ajouté le 2026-12-15, décision 34) | rien (caché) | S | terminé, PR #99 |
| 027-f | Numéro sans WhatsApp signalé après l'envoi du code (ajouté le 2026-12-19, architecte) | rien (caché) | S | terminé, PR #100 |
| 027-g | Le client peut aussi « Continuer avec Google » sur C6 (ajouté le 2026-12-23, décision 56) ; dépend du 013, ne bloque pas 027-z | rien (caché ; bloc Google absent sans clés Google) | S | terminé, PR #114 (essai réel CA12 : attend les clés Google) |
| 027-x | Code de la proposition sur C3, numéro prérempli sur C6, liens « Mes rendez-vous », pages « Confidentialité » et `/suppression-compte` (ajouté le 2026-12-24, architecte ; tiré du 027-z, sans compte) | rien (caché) | M | terminé, PR #132 |
| 027-y | Codes de connexion envoyés par le client choisi par `WHATSAPP_MODE` (ajouté le 2026-12-24, architecte ; sans compte) | rien (caché) | S | terminé, PR #122 |
| 027-z | **Rendre visible** : modèle `code_connexion` chez Meta, relecture arabe, interrupteur allumé en recette, essai réel (code sorti vers 027-x et 027-y le 2026-12-24) | le compte client apparaît | S | à faire |

## Comment la fonction reste cachée
- Interrupteur `CLIENT_ACCOUNT_VISIBLE` = faux : `/connexion` et `/mes-rendez-vous` répondent « introuvable » ; C3 ne propose pas de créer un compte. Tests des deux positions.

## Décisions communes à tous les sous-tickets
- 2026-12-14, architecte : le compte client est un `User` avec un numéro vérifié ; à la vérification, toutes les fiches `Client` portant ce numéro, chez tous les professionnels, sont reliées au compte. Un client connecté ne voit que les rendez-vous liés à son numéro vérifié.
- 2026-12-14, architecte : un professionnel qui a aussi des rendez-vous comme client garde deux usages séparés (pas de mélange des écrans) ; cas rare, à confirmer par le PO.
- 2026-12-14, PO : **confirmé** — deux usages séparés, sans mélange des écrans.
- 2026-12-15, architecte (décision 33) : le ticket 040 (hors de cette fiche) réutilise la connexion par code WhatsApp de 027-a pour le professionnel. Un même numéro vérifié = un seul `User` ; les écrans restent séparés (C6/C7 d'un côté, `/pro/…` de l'autre). Garde-fous notés dans 027-c et 036. 027-a doit donc écrire l'envoi et la vérification du code de façon réutilisable (rien de propre à C6 dans la fonction d'envoi), et ses compteurs de débit par numéro doivent pouvoir être partagés.
- 2026-12-15, PO (décision 34 du porteur ; avis `docs/revues/2026-12-15-decision-34-identifiants-po.md`) :
  1. Le client crée son compte **au choix par son numéro WhatsApp ou par son e-mail**, prouvé par un code ; le numéro est proposé d'abord (prérempli depuis C3 ; sur C6, formulaire WhatsApp affiché, lien « Recevoir plutôt un code par e-mail »), un seul formulaire de code visible à la fois.
  2. Il **ajoute l'autre ensuite** depuis C7, prouvé par un code ; dès qu'il a les deux, il entre par l'un ou l'autre, dans le même compte. Sous-ticket à créer par l'architecte (proposition : 027-d), avant 027-z.
  3. Ses rendez-vous sont reliés à son compte **seulement par un numéro prouvé** (règle de 027-a inchangée). Un compte entré par e-mail sans numéro voit C7 vide, avec une seule action « Ajouter mon numéro WhatsApp » (question 3 au porteur, proposition par défaut). On ne relie jamais un rendez-vous par un numéro non prouvé.
  4. Unicité : une adresse et un numéro = un seul compte (S-027) ; ajout d'un identifiant déjà pris → refus, sans dire à qui il appartient ; pas de fusion.
  5. Les rappels partent toujours vers le numéro donné à la réservation, quel que soit l'identifiant du compte.
  6. Maquettes C6 et C7 à compléter par le designer (choix WhatsApp / e-mail, ajout de l'autre identifiant, C7 vide sans numéro).
- 2026-12-15, architecte (décisions 34 et 35 ; ADR 005, complément 2) : deux sous-tickets ajoutés, **027-d** (M : C6 par e-mail et ajout du numéro depuis C7, avec l'état « compte sans numéro » ; fonction `attachProvenPhone`) et **027-e** (S : ajout de l'adresse depuis C7 ; fonction `attachProvenEmail`). Les deux fonctions sont reprises par la fiche 040. Ordre : 027-a → 027-b → 027-c → 027-d → 027-e → 027-z (027-b à 027-e touchent tous C7 : jamais en parallèle). 027-z dépend de 027-d et 027-e. Le titre « par code WhatsApp » de cette fiche reste pour l'historique : le client choisit WhatsApp ou e-mail.
- 2026-12-14, architecte : C6 et C7 portent l'identité du produit (communs à plusieurs professionnels) ; un rendez-vous ouvert depuis C7 s'affiche dans le thème de son professionnel (ADR 007). Suppression du compte client : sous-ticket 027-c.
- 2026-12-19, architecte (maquettes de l'étape 9 ; avis `docs/revues/2026-12-19-maquettes-etape-9-architecte.md`) :
  1. **Adresses confirmées** : `/connexion` (`?moyen=email`, `?retour=` limité à `/mes-rendez-vous…`), `/mes-rendez-vous`, `/mes-rendez-vous/{id}` (thème du professionnel, accès par la session, sinon 404), `/mes-rendez-vous/ajouter-numero`, `/mes-rendez-vous/ajouter-adresse`.
  2. **Nouveau sous-ticket 027-f** (S) : numéro sans WhatsApp signalé par Meta après l'envoi. Ordre : 027-a → (027-b et 027-f en parallèle) → 027-c → 027-d → 027-e → 027-z ; 027-z dépend aussi de 027-f.
  3. **Lecture des rendez-vous d'un compte** : une seule porte d'entrée `forClientAccount` dans `@rdv/db`, qui filtre par `Client.userId` **et** par le numéro prouvé du compte ; rattachement au moment de la preuve, à la création d'une fiche et à chaque nouvelle session (avis, partie 8).
  4. **Écran du code commun** (composant et textes `authCode.*`), écrit par 027-a et repris par 027-d, 027-e, 027-f et la fiche 040.
  5. **Page « Confidentialité » et `/suppression-compte`** mises à jour dans 027-z (avis, partie 9).

- 2026-12-23, PO (décision 56 du porteur : « on garde ce qui existe pour le client actuellement et on rajoute google aussi ») : **sous-ticket 027-g** ajouté. Le client garde le code WhatsApp (action principale de C6) et le code par e-mail, et peut aussi « Continuer avec Google » (secondaire). Mêmes règles que l'e-mail : une adresse = un compte ; aucun rattachement par l'adresse ; C7 vide avec « Ajouter mon numéro WhatsApp » tant que le numéro n'est pas prouvé ; adresse non confirmée par Google refusée. 027-g dépend du 013 (projet Google du porteur) et de la maquette C6 complétée ; il ne bloque pas 027-z (bloc Google affiché seulement avec les clés Google). Ordre : après 027-d, en parallèle de rien qui touche C6.

## Points à relire par un professionnel (domaine sensible)
Sans objet (domaine « courant »). Rappel : la liste des rendez-vous d'un client chez un thérapeute peut révéler un état de santé ; le client ne voit que les siens.
