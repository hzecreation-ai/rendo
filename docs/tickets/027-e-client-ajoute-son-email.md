# Ticket 027-e — Le client ajoute son adresse e-mail depuis C7

- **Statut** : à faire
- **Taille** : S
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : 027-d (C6 par e-mail, C7 complété) ; 008 (plugin « code par e-mail ») ; maquette C7 (ajout de l'adresse, action secondaire) validée par le porteur ; textes fixés par le PO
- **Besoins** : décision 34.2 et 34.3 ; avis du PO, règles R10, R13, R15 ; architecture parties 5.2, 7.1 (C7) ; ADR 005 (complément 2)
- **Recette PO** : requise (textes visibles)
- **Branche** : `feature/027-e-client-ajoute-email`

## Besoin (porteur)
« ils peuvent choisir d'utiliser email ou numéro de tel, mais une fois ces 2 info renseignées dans le compte […] le user peut se connecter […] via son mail ou tel, aucune différence » (décision 34).

## Objectif
Un client entré par WhatsApp ajoute, s'il le veut, son adresse e-mail depuis C7, prouvée par un code e-mail ; ensuite il entre par l'un ou l'autre. Ce ticket écrit la fonction partagée `attachProvenEmail`, reprise par 040-b.

## Critères d'acceptation
- [ ] CA1 — **C7** : action **secondaire** « Ajouter mon adresse e-mail », seulement si le compte n'a pas d'adresse prouvée (adresse provisoire en `.invalid`) ; l'action principale reste « Ouvrir un rendez-vous ».
- [ ] CA2 — **Fonction partagée `attachProvenEmail`** (module de connexion de `apps/web`) : plugin « code par e-mail » avec `changeEmail.enabled: true` et `verifyCurrentEmail: false` ; avant `requestEmailChange`, contrôle « déjà prise » (Better Auth répondrait « succès » **sans envoyer de code**) → `EMAIL_TAKEN`, aucun code envoyé ; puis `changeEmail` (session exigée) ; refus de Better Auth après le code (« Email already in use ») → `EMAIL_TAKEN`, rien n'est modifié ; limitation de débit (compteurs du ticket 008 par adresse et par adresse IP) ; erreurs traduites en codes neutres comme `attachProvenPhone`.
- [ ] CA3 — **Effets** : `User.email` = adresse en minuscules, `emailVerified` = vrai ; l'adresse provisoire disparaît ; ensuite, un code par e-mail sur C6 ouvre ce même compte (test). Aucune fiche `Client` n'est reliée par l'adresse (test).
- [ ] CA4 — **Erreurs** claires au vouvoiement, `fr` et `ar` : adresse invalide, adresse prise, code faux, expiré, trop d'essais, trop de demandes, envoi impossible.
- [ ] CA5 — Derrière l'interrupteur `CLIENT_ACCOUNT_VISIBLE` ; tests (fonction, intégration, Playwright Chromium et WebKit `fr` et `ar`, axe) ; faux `EmailSender` ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit (C7)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes : adresse très longue, adresse avec majuscules et espaces
- [x] Conditions d'usage réelles du `CLAUDE.md` : client sur téléphone, qui passe à sa messagerie pour lire le code
- [x] Français et arabe (droite à gauche ; adresse et code de gauche à droite)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `clientAccount.addEmail` / `clientAccount.emailLabel` / `clientAccount.code.sentToEmail` | à fixer par le PO | ☐ |
| `clientAccount.emailAdded` | à fixer par le PO | ☐ |
| `clientAccount.error.emailTaken` (« Cette adresse est déjà utilisée par un autre compte. Connectez-vous avec elle, ou indiquez-en une autre. », avis du PO R15) | à fixer par le PO | ☐ |

## Hors périmètre
- Changer ou retirer une adresse déjà prouvée (hors V1).
- E-mails de rappel ou de confirmation au client (hors périmètre, architecture 13.4) : l'adresse sert seulement à se connecter.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, architecte : sous-ticket créé après la décision 34, séparé de 027-d pour rester de taille S. Facultatif pour le client, mais nécessaire à la décision 34 (« aucune différence » une fois les deux identifiants dans le compte) et à 040-b, qui reprend `attachProvenEmail`.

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
