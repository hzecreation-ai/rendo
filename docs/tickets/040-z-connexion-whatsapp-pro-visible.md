# Ticket 040-z — Rendre visible la preuve du numéro et la connexion du professionnel par WhatsApp

- **Statut** : à faire
- **Taille** : S
- **Étape** : 9 — Le compte client et la connexion du professionnel par WhatsApp
- **Ticket parent** : 040
- **Dépendances** : 040-y, 040-a, 040-b, 040-c ; 027-z (modèle `code_connexion` accepté par Meta, envoi réel) ; 037 (page « confidentialité ») ; comptes Meta du porteur déjà ouverts (aucun compte nouveau)
- **Besoins** : décisions 33, 34 et 35 ; périmètre point 1 (prêt en deux minutes) ; avis du PO, règle R7 ; ADR 004, 005
- **Recette PO** : requise (essai réel, chronométrage, textes)
- **Branche** : `feature/040-z-connexion-whatsapp-pro-visible`

## Besoin (porteur)
« Oui, à l'étape 9 » (décision 33) ; numéro vérifié par un code WhatsApp « avant l'ouverture au public » (décision 35.1).

## Objectif
`PRO_WHATSAPP_LOGIN_VISIBLE=vrai` en recette ; le porteur prouve son numéro, se connecte par WhatsApp et change de numéro avec de vrais messages ; le parcours « prêt en deux minutes » est rechronométré.

## Critères d'acceptation
- [ ] CA1 : `PRO_WHATSAPP_LOGIN_VISIBLE=vrai` en recette ; variable notée dans `.env.example` (sans valeur secrète) et dans `docs/deploiement.md` comme **vraie en production** dès le ticket 028.
- [ ] CA2 : essai réel en recette avec le numéro d'essai Meta, sur le téléphone du porteur (numéro déclaré chez Meta), noté dans « Réalisation » : inscription par e-mail → P2 → code WhatsApp reçu → numéro prouvé ; déconnexion puis connexion par WhatsApp depuis l'ordinateur, puis depuis l'appli Android ; même compte par e-mail ; compte de recette qui n'avait qu'un numéro déclaré → renvoyé sur P2, preuve.
- [ ] CA3 : chronométrage du parcours « prêt en deux minutes » sur les deux chemins (Google + code WhatsApp ; code e-mail + code WhatsApp), noté dans « Réalisation ». Au-delà de deux minutes : le chef de projet en parle au porteur, sans retirer la preuve (avis du PO, R7).
- [ ] CA4 : la page « confidentialité » (037) dit que le numéro du professionnel est **obligatoire**, sert à se connecter, est transmis à Meta quand un code part, et n'est jamais montré aux clients (texte du PO, déjà prévu au 037) ; vérifié ici.
- [ ] CA5 : suite complète verte ; essai validé par le porteur. *Tests avec l'interrupteur allumé et captures : **déplacés au 040-y** le 2026-12-24.*

*Les CA6 à CA8 ci-dessous sont **déplacés au 040-y** le 2026-12-24 (leur texte est gardé pour l'historique). Il reste ici un contrôle sur le téléphone du porteur.*
- CA6 (réserve de la recette PO du 040-c, 19/12/2026) : dans le sous-écran « Connexion par WhatsApp », le nouveau numéro est regroupé par paires à la sortie du champ, comme sur P2 (`groupMoroccanMobileInput`). Sur le téléphone, la ligne « Connexion par WhatsApp » de P9 et la carte « Pour vous connecter » de P11 se lisent en entier en faisant défiler, sans rester sous la barre du bas.
- CA7 (réserve de la recette PO du 040-b, 19/12/2026) : sur P2, pour un professionnel entré par WhatsApp, l'aide de l'adresse e-mail (`proProfile.emailHint`) porte la même icône « œil barré » décorative (`aria-hidden`) que l'aide du numéro (planche 4a de `p2-preuve-du-numero.html`, `p2-votre-profil.md`).
- CA8 (réserve de la recette PO du 040-b, 19/12/2026, documentation seulement) : la maquette `docs/design/maquettes/p1-connexion-whatsapp.md`, partie 6, est alignée sur le choix retenu : « +212 » caché au lecteur d'écran (`aria-hidden`), comme sur P2 et P9 ; l'étiquette et l'aide `proLogin.phoneHint` suffisent. Aucun changement de code.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Identité du produit (P1) et trois thèmes (P2, Réglages) : captures déjà validées aux sous-tickets ; ici, contrôle sur l'appareil
- [ ] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [ ] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` : vrai WhatsApp, vrai téléphone, ordinateur et appli Android
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [ ] Clavier et lecteur d'écran sur le parcours (fait aux sous-tickets)

## Textes exacts
Aucun nouveau texte (tous fixés aux sous-tickets et au 037).

## Hors périmètre
- Tout changement de fonction : seulement l'allumage, l'essai réel, et le chronométrage (retouches des CA6 à CA8 : 040-y).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte (tri `docs/revues/2026-12-24-tri-code-sans-comptes-architecte.md`) : retouches et tests sortis vers 040-y. Restent ici l'allumage en recette, les essais réels (dont le plafond abaissé et le client devenu professionnel), le chronométrage et la vérification de la page « Confidentialité ».
- 2026-12-15, architecte : sous-ticket créé au découpage de la fiche 040. Reprend l'ancien CA13 du ticket 040 (essai réel, chronométrage, captures) et la vérification du CA10 (page « confidentialité »). Les tickets 028 et 029 dépendent de celui-ci.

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
