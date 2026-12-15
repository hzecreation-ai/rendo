# Ticket 027-a — Connexion du client par code WhatsApp (écran C6)

- **Statut** : à faire
- **Taille** : M
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : 008 (Better Auth en place), 015, 021-a ; identité visuelle validée ; maquette de l'écran C6 validée
- **Besoins** : précision « compte client facultatif, par un code reçu sur WhatsApp » ; architecture parties 5.2, 7.1 (C6), 9.3 ; ADR 004, 005
- **Recette PO** : requise (textes, modèle `code_connexion`)
- **Branche** : `feature/027-a-connexion-client`

## Besoin (porteur)
« Le client a un compte, comme le professionnel » (décision 8) ; « code reçu sur WhatsApp pour le client » (décision 17.7).

## Objectif
Sur `/connexion`, le client saisit son numéro WhatsApp, reçoit un code à 6 chiffres par WhatsApp (modèle d'authentification `code_connexion`, envoyé au faux tant que 027-z n'est pas fait), le saisit, et son compte est créé ou ouvert ; ses fiches `Client` chez tous les professionnels sont reliées à son compte.

## Critères d'acceptation
- [ ] CA1 : plugin « numéro de téléphone » de Better Auth : code à 6 chiffres valable 5 minutes, 3 essais, compte créé à la vérification ; l'envoi du code passe par `WhatsAppClient` (021-a), compté en `UsageEvent` `WA_AUTH`.
- [ ] CA2 : écran C6 conforme à la maquette : étape 1 « Recevoir le code sur WhatsApp », étape 2 « Valider » ; numéro validé comme au ticket 015 ; indicatif `+212` proposé.
- [ ] CA3 : à la vérification, toutes les fiches `Client` portant ce numéro sont reliées au compte (`Client.userId`) ; une fiche créée plus tard avec ce numéro est reliée aussi.
- [ ] CA4 : un client connecté ne voit que les rendez-vous liés à son numéro vérifié (test) ; il n'accède à aucune page du professionnel.
- [ ] CA5 : limitation de débit sur l'envoi de codes, par numéro et par adresse IP (coût : ≈ 0,23 DH par code) ; valeurs notées dans « Décisions ».
- [ ] CA6 : erreurs claires au vouvoiement : numéro invalide, code faux, expiré, trop d'essais, numéro sans WhatsApp.
- [ ] CA7 : session longue (60 jours glissants, ADR 005) ; déconnexion possible depuis C7 (027-b).
- [ ] CA8 : derrière l'interrupteur `CLIENT_ACCOUNT_VISIBLE` ; tests (code, rattachement, cloisonnement, Playwright Chromium et WebKit `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit (C6 est commun à plusieurs professionnels) : vérifiée une fois, avec le test « pas de thème de professionnel » (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : numéro étranger ; client connu chez 10 professionnels
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : client sur téléphone, passe de WhatsApp au navigateur pour recopier le code
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `clientLogin.title` | à fixer par le PO (fr, ar) | ☐ |
| `clientLogin.phoneLabel` / `clientLogin.sendCode` | à fixer par le PO | ☐ |
| `clientLogin.codeLabel` / `clientLogin.validate` | à fixer par le PO | ☐ |
| `clientLogin.error.*` | à fixer par le PO | ☐ |
| Modèle WhatsApp `code_connexion` (fr, ar), catégorie authentification | à fixer par le PO selon les règles de Meta pour ce type de modèle | ☐ |

## Hors périmètre
- Connexion du client par e-mail ou mot de passe (rejetées, ADR 005).
- Changement de numéro (accepté comme limite en V1, ADR 005).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, PO (décision 34 du porteur) : la ligne « Connexion du client par e-mail […] rejetée » du hors périmètre est **caduque** : le client peut créer son compte par e-mail (code e-mail, comme le ticket 008). L'architecte décide si l'e-mail entre dans ce ticket ou dans un sous-ticket à part ; côté métier, la règle du CA3 ne change pas : les fiches `Client` ne se relient au compte que par un **numéro prouvé** par un code WhatsApp, jamais par un numéro tapé sans code ni par une adresse e-mail. Unicité du numéro et de l'adresse entre tous les comptes (S-027). Voir la fiche parent 027.
- 2026-12-15, architecte (décisions 34 et 35 ; ADR 005, complément 2) : l'e-mail du client n'entre **pas** dans ce ticket : il est au sous-ticket **027-d** (C6 par e-mail, ajout du numéro depuis C7), et l'ajout de l'adresse au **027-e**. Ce ticket ajoute en revanche, parce qu'il crée les premiers comptes par numéro :
  1. `getTempEmail` → `u-<uuid>@rendo.invalid` (aucun numéro dans l'adresse), `getTempName` → chaîne vide ; `EmailSender` refuse toute adresse en `.invalid` (test).
  2. Crochets Better Auth `databaseHooks.user.create.after` / `update.after` quand `phoneNumber` est posé ou change : relier les fiches `Client` de ce numéro (CA3), détacher celles de l'ancien numéro, et **effacer** `Professional.declaredPhoneE164` des professionnels qui ont seulement déclaré ce numéro (« la preuve l'emporte », R14). Tests d'intégration, dont : un code reçu sur un numéro **déclaré** par un professionnel crée ou ouvre le compte du titulaire du numéro, **jamais** celui du professionnel.
  3. Le numéro du client (C6) suit la règle du ticket 015 (marocain ou étranger) ; la règle « mobile marocain » (`parseProMobile`) n'est que pour le professionnel.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
