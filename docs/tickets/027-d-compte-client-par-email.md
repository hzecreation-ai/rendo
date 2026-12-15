# Ticket 027-d — Le client crée son compte par e-mail (C6) et ajoute son numéro depuis C7

- **Statut** : à faire
- **Taille** : M
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : 027-a (connexion par code WhatsApp, rattachement des fiches, crochets), 027-b (C7) ; 008 (plugin « code par e-mail », limitation de débit) ; maquettes C6 (choix WhatsApp / e-mail) et C7 (compte sans numéro) complétées par le designer et validées par le porteur ; textes fixés par le PO
- **Besoins** : décision 34.2 ; décision 35.3 ; avis du PO, règles R0, R9, R10, R11, R13, R15 ; architecture parties 5.2, 7.1 (C6, C7), 9.3 ; ADR 005 (complément 2)
- **Recette PO** : requise (textes visibles, règle « rendez-vous visibles après le numéro prouvé »)
- **Branche** : `feature/027-d-compte-client-email`

## Besoin (porteur)
« pour les clients, ils peuvent choisir d'utiliser email ou numéro de tel » (décision 34). « Un client qui a créé son compte par e-mail voit « Mes rendez-vous » vide, avec une seule action « Ajouter mon numéro WhatsApp » ; ses rendez-vous apparaissent une fois ce numéro vérifié. Aucun rendez-vous n'est jamais rattaché par un numéro non vérifié. » (décision 35.3)

## Objectif
Sur C6, le client peut recevoir son code par e-mail au lieu de WhatsApp. Un compte qui n'a pas de numéro prouvé voit C7 vide avec une seule action, « Ajouter mon numéro WhatsApp » : un code WhatsApp prouve le numéro, et ses rendez-vous apparaissent. Ce ticket écrit aussi la fonction partagée `attachProvenPhone`, reprise par 040-a et 040-c.

## Critères d'acceptation
- [ ] CA1 — **C6, un seul formulaire à la fois** : WhatsApp affiché d'abord (comme 027-a) ; lien « Recevoir plutôt un code par e-mail » qui le remplace par le champ de l'adresse et son bouton, et lien de retour. Bascule sans recharger ni perdre la saisie ; focus dans le nouveau champ, annoncée au lecteur d'écran.
- [ ] CA2 — **Code par e-mail** : même plugin et mêmes règles que le ticket 008 (6 chiffres, 5 minutes, 3 essais ; compte créé à la première connexion ; adresse en minuscules) ; après connexion, retour à C7 (pas à l'espace professionnel). Une adresse qui appartient déjà à un `User` ouvre **ce** compte (même compte, écrans séparés : décision de la fiche 027 du 2026-12-14).
- [ ] CA3 — **Aucun rattachement par l'adresse** : une connexion par e-mail ne relie aucune fiche `Client` (test d'intégration : une fiche dont le numéro n'est pas prouvé par ce compte reste invisible).
- [ ] CA4 — **C7 sans numéro prouvé** : liste vide, une seule action « Ajouter mon numéro WhatsApp » (maquette) ; « Supprimer mon compte » et la déconnexion restent en secondaire.
- [ ] CA5 — **Ajouter son numéro** : saisie avec la règle du client (ticket 015 : marocain ou étranger), puis `attachProvenPhone` : numéro **prouvé** par un autre compte → `clientAccount.error.phoneTaken`, **aucun code envoyé** ; sinon code sur WhatsApp (règles de 027-a), vérification par Better Auth (`verify` avec `updatePhoneNumber: true`, session exigée). À la réussite : `User.phoneNumber` posé et vérifié, fiches `Client` de ce numéro reliées (crochet de 027-a), C7 affiche les rendez-vous. Refus de Better Auth après le code (`PHONE_NUMBER_EXIST`) → même message, rien n'est modifié.
- [ ] CA6 — **Fonction partagée `attachProvenPhone`** (module de connexion de `apps/web`, sans rien de propre à C7) : contrôle « déjà pris » (prouvé par un autre `User` seulement : un numéro déclaré par un professionnel ne bloque pas), limitation de débit commune par numéro et par adresse IP, envoi, vérification, traduction des erreurs en codes neutres (`PHONE_TAKEN`, `CODE_INVALID`, `CODE_EXPIRED`, `TOO_MANY_ATTEMPTS`, `RATE_LIMITED`, `SEND_FAILED`), comptage `WA_AUTH`. Tests unitaires et d'intégration propres à la fonction.
- [ ] CA7 — **Erreurs** claires au vouvoiement, `fr` et `ar` : adresse invalide, code faux, expiré, trop d'essais, trop de demandes, envoi impossible, numéro pris.
- [ ] CA8 — Derrière l'interrupteur `CLIENT_ACCOUNT_VISIBLE` ; tests (connexion par e-mail, cloisonnement, ajout du numéro, refus sans code, Playwright Chromium et WebKit `fr` et `ar`, axe) ; faux `WhatsAppClient` et faux `EmailSender` ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit (C6 et C7 sont communs à plusieurs professionnels)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : demande de code envoyée deux fois → un seul code
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes : adresse très longue, adresse avec majuscules, numéro étranger
- [x] Conditions d'usage réelles du `CLAUDE.md` : client sur téléphone, passe de sa messagerie ou de WhatsApp au navigateur pour recopier le code
- [x] Français et arabe (droite à gauche ; adresse, numéro et code de gauche à droite)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)

## Textes exacts
Fixés par le PO avant le développement (fr, ar, vouvoiement) ; arabe relu par un locuteur natif.

| Clé | Texte | Relu PO |
|---|---|---|
| `clientLogin.useEmail` / `clientLogin.useWhatsApp` | à fixer par le PO | ☐ |
| `clientLogin.emailLabel` / `clientLogin.sendEmailCode` / `clientLogin.code.sentToEmail` | à fixer par le PO | ☐ |
| `clientAppointments.noPhone` / `clientAppointments.addPhone` | à fixer par le PO | ☐ |
| `clientAccount.phoneLabel` / `clientAccount.code.sentToPhone` | à fixer par le PO | ☐ |
| `clientAccount.error.phoneTaken` (« Ce numéro est déjà utilisé par un autre compte. Vérifiez-le, ou indiquez-en un autre. », avis du PO R15) | à fixer par le PO | ☐ |

Les clés communes avec 008 et 027-a sont reprises, pas dupliquées.

## Hors périmètre
- Ajouter son adresse quand on est entré par WhatsApp : 027-e.
- Changer de numéro ou d'adresse (hors V1 pour le client, ADR 005).
- Rattacher des fiches par l'adresse e-mail ou par un numéro non prouvé (jamais).
- Fusion de deux comptes.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, architecte : sous-ticket créé après la décision 34 (proposition « 027-d » du PO). Il porte la connexion du client par e-mail **et** l'ajout du numéro depuis C7, parce qu'un compte par e-mail sans ce second geste ne verrait jamais ses rendez-vous. L'ajout de l'adresse (cas inverse, facultatif) est à part : 027-e. L'état « compte sans numéro » de C7, d'abord rangé par le PO dans 027-b, est fait ici (un tel compte n'existe pas avant ce ticket).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester
1. Suite complète : `pnpm check` puis `pnpm test:e2e` → vert.
2. Test ciblé :
3. Sur l'appareil de test :

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
