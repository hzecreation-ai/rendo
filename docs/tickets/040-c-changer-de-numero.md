# Ticket 040-c — Le professionnel change de numéro WhatsApp (Réglages)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 9 — Le compte client et la connexion du professionnel par WhatsApp
- **Ticket parent** : 040
- **Dépendances** : 040-a ; 020 (écran Réglages P9) ; 027-d (`attachProvenPhone`) ; maquette du sous-écran « Connexion par WhatsApp » validée par le porteur ; textes fixés par le PO
- **Besoins** : décision 34 ; avis du PO, règle R17 ; architecture parties 5.2, 7.2 (P9) ; ADR 005 (complément 2)
- **Recette PO** : requise (textes visibles)
- **Branche** : `feature/040-c-changer-de-numero`

## Besoin (porteur)
« email et tel uniques » (décision 34). Le PO : « le professionnel change son numéro depuis les Réglages, avec un code sur le nouveau numéro » (R17).

## Objectif
Interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé : une entrée « Connexion par WhatsApp » des Réglages montre le numéro prouvé et permet d'en changer, avec un code reçu sur le nouveau numéro.

## Critères d'acceptation
- [ ] CA1 — **Interrupteur** : faux → l'entrée est absente de P9 et la route refuse (test) ; vrai → CA2 à CA4.
- [ ] CA2 — **Sous-écran** (thème du professionnel) : numéro actuel masqué au milieu (`+212 6•• •• •• 12`), une action « Changer de numéro » ; saisie (`parseProMobile`), puis code sur le **nouveau** numéro, puis « Continuer », par `attachProvenPhone` (session exigée).
- [ ] CA3 — **Effets** : `User.phoneNumber` remplacé ; l'ancien numéro n'ouvre plus le compte, le nouveau l'ouvre (test) ; si ce `User` a aussi des fiches client, celles de l'ancien numéro sont détachées et celles du nouveau reliées (crochet de 027-a, test) ; une déclaration identique d'un autre professionnel est effacée (« la preuve l'emporte »).
- [ ] CA4 — **Refus** : nouveau numéro prouvé par un autre compte → `…phoneTaken`, aucun code envoyé, rien n'est modifié ; même numéro que l'actuel → message clair, aucun code. Erreurs du code, limitation de débit et comptage `WA_AUTH` : comme 040-a.
- [ ] CA4 bis — **Carte « Pour vous connecter » de P11** (recette PO du 034, 18/12/2026) : si le numéro n'est pas encore prouvé, la carte le montre avec la mention « pas encore vérifié » et l’action pour le vérifier ; une fois prouvé, la mention disparaît (textes à fixer par le PO avec ce ticket).
- [ ] CA5 — Tests automatiques : intégration (changement, ancien numéro refusé à la connexion, fiches client détachées et reliées, refus), Playwright Chromium et WebKit en `fr` et `ar`, axe ; suite complète verte ; captures (6, trois thèmes) validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` : nouveau téléphone, ancien numéro perdu (il entre par e-mail, puis change de numéro)
- [x] Français et arabe (droite à gauche ; numéro de gauche à droite)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `proSettings.whatsAppLogin.entry` / `.title` / `.intro` / `.current` / `.change` | à fixer par le PO | ☐ |
| `proSettings.whatsAppLogin.error.samePhone` | à fixer par le PO | ☐ |
| `proSettings.whatsAppLogin.error.phoneTaken` (peut reprendre `proProfile.error.phoneTaken`) | à fixer par le PO | ☐ |

## Hors périmètre
- Retirer son numéro sans en mettre un autre (le numéro est obligatoire).
- Changer d'adresse e-mail (hors V1, ticket 034).
- Changement de numéro du client (limite acceptée en V1, ADR 005).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, architecte : sous-ticket créé au découpage de la fiche 040. Reprend l'ancien CA5 du ticket 040, sans « relier » (décision 34 : le numéro est donné et prouvé à la création du compte).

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
