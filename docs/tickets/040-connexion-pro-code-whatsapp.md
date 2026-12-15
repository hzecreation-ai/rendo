# Ticket 040 — Le professionnel se connecte aussi par un code reçu sur WhatsApp (P1 et Réglages)

- **Statut** : à faire
- **Taille** : M
- **Étape** : 9 — Le compte client (et la connexion du professionnel par WhatsApp)
- **Ticket parent** : aucun (réutilise ce que construit la fiche parent 027, sans en faire partie)
- **Dépendances** :
  - **027-a** (connexion par code WhatsApp : plugin « numéro de téléphone » de Better Auth, envoi du code par `WhatsAppClient`, champ du numéro, étape du code) et **027-z** (modèle `code_connexion` accepté par Meta, envoi réel) ;
  - **008** (P1, Better Auth, outil de limitation de débit), **013** (bouton Google sur P1), **020** (écran Réglages P9, où s'ajoute l'entrée « Connexion par WhatsApp ») ;
  - **comptes Meta du porteur** déjà ouverts pour 021-z et 027-z (aucun compte nouveau) ;
  - **maquettes** : P1 complétée par le designer (choix « e-mail » / « WhatsApp ») et sous-écran « Connexion par WhatsApp » des Réglages, validées par le porteur **avant** ce ticket ; textes fixés par le PO.
- **Besoins** : décision 33 du porteur (2026-12-15), qui complète la décision 17.7 ; périmètre point 1 (prêt en deux minutes) ; règle de conception 3 (un écran, une action principale) ; architecture parties 5.2, 7.2 (P1, P9), 8.1, 8.4, 9 ; ADR 004, 005 (complément du 2026-12-15), 007
- **Recette PO** : requise (textes visibles, règle de rattachement au compte)
- **Branche** : `feature/040-connexion-pro-whatsapp`

## Besoin (porteur)
« faut aussi penser au numéro de téléphone aussi, pas que le mail non ? » puis, à la proposition de réutiliser la connexion par code WhatsApp du client : « Oui, à l'étape 9 » (décision 33, 2026-12-15). Le professionnel garde Google et le code par e-mail. Ni mot de passe ni SMS (décision 17.7).

## Objectif
Sur P1, un professionnel peut choisir de recevoir son code sur WhatsApp au lieu de l'e-mail ; un professionnel qui a déjà un compte (Google ou e-mail) relie son numéro WhatsApp depuis les Réglages, et entre ensuite indifféremment par l'un ou l'autre chemin dans **le même compte**. Tout le mécanisme du code (envoi, vérification, comptage) est celui du ticket 027-a, réutilisé tel quel.

## Règle de rattachement (architecte, 2026-12-15 ; à confirmer par le porteur, voir « Questions »)
Un compte = une personne. On ne fusionne jamais deux comptes « au jugé » ; le lien se fait seulement par une action du professionnel déjà connecté.
1. **Numéro déjà relié à un compte** (vérifié) → le code WhatsApp ouvre **ce** compte (agenda s'il a un espace professionnel ; P2 s'il n'en a pas encore).
2. **Numéro inconnu** → un compte neuf est créé, sans adresse e-mail, et le professionnel arrive sur P2 (thème A, comme 008).
3. **Professionnel qui a déjà un compte Google ou e-mail** → il entre comme d'habitude, puis **Réglages → Connexion par WhatsApp** : il saisit son numéro, reçoit un code, le saisit ; le numéro est relié à son compte. Ensuite, le code WhatsApp sur P1 ouvre ce même compte (règle 1).
4. **Numéro déjà relié à un autre compte** au moment de l'ajout (règle 3) → refus avec un message clair ; pas de fusion en V1. Cas rare : un professionnel qui s'est d'abord créé un compte client avec ce numéro peut supprimer ce compte client (027-c), puis relier le numéro.
5. Google et e-mail d'une même adresse ouvrent déjà le même compte (liaison automatique de Better Auth quand Google confirme l'adresse) : rien à faire ici.

Conséquence connue : un professionnel qui a un compte par e-mail **sans** avoir relié son numéro, et qui choisit WhatsApp sur P1, crée un second compte vide (règle 2). D'où l'aide du CA4 et l'étape du CA5.

## Critères d'acceptation
- [ ] CA1 — **P1, une action principale** : l'action principale reste « Continuer avec Google » ; en dessous, **un seul** formulaire de code est affiché à la fois : e-mail par défaut (comme 008), avec un lien « Recevoir plutôt un code sur WhatsApp » qui le remplace par le champ du numéro et le bouton « Recevoir un code sur WhatsApp » (et un lien de retour vers l'e-mail). Jamais deux boutons de code côte à côte. Sans Google, le bouton du formulaire affiché devient le bouton principal plein (comme la planche 2d). La bascule se fait sans recharger ni perdre ce qui a été saisi ; fonctionne au clavier, focus placé dans le nouveau champ, annoncé au lecteur d'écran.
- [ ] CA2 — **Numéro marocain, format E.164** : saisie acceptée sous les formes `06…`, `07…`, `6…`, `+212 6…`, `00212 6…`, avec espaces, points ou tirets ; normalisée et stockée en E.164 (`+2126XXXXXXXX` ou `+2127XXXXXXXX`) avec `libphonenumber-js` (pays par défaut `MA`). Seuls les **mobiles marocains** sont acceptés pour le professionnel (décision 25 « d'abord le Maroc » ; le code d'authentification vers l'étranger coûte ≈ 3,5 fois plus cher, ADR 004) ; tout autre numéro → message d'erreur clair. Champ `type="tel"`, `inputmode="tel"`, `autocomplete="tel"`, `dir="ltr"`, préfixe `+212` affiché. Tests unitaires de la normalisation (formes valides, fixe `05…`, numéro étranger, trop court, lettres).
- [ ] CA3 — **Code** : mêmes règles et même code que 027-a (6 chiffres, 5 minutes, 3 essais, un seul champ, collage accepté) ; envoi par `WhatsAppClient` avec le modèle `code_connexion` déjà accepté par Meta (aucun nouveau modèle) ; chaque envoi compte un `UsageEvent` `WA_AUTH` (`professionalId` renseigné si le compte a déjà un espace professionnel, vide sinon).
- [ ] CA4 — **Rattachement, côté P1** : règles 1 et 2 ci-dessus, testées (numéro relié à un compte professionnel → agenda ; numéro relié à un compte sans espace professionnel → P2 ; numéro inconnu → compte neuf → P2). À l'étape du numéro, une aide courte dit : « Vous avez déjà un compte par e-mail ? Entrez par e-mail, puis reliez votre numéro dans les Réglages. » (texte final fixé par le PO). Un compte créé par WhatsApp n'a **aucune** adresse e-mail visible : l'adresse provisoire qu'exige Better Auth (`getTempEmail`) se termine par `.invalid`, n'est jamais affichée et `EmailSender` refuse d'y écrire (test). Le nom n'est **pas** pré-rempli avec le numéro sur P2 (`getTempName` renvoie une chaîne vide).
- [ ] CA5 — **Rattachement, côté Réglages** : nouvelle entrée « Connexion par WhatsApp » dans P9, qui ouvre un sous-écran (une action : « Recevoir un code sur WhatsApp », puis « Continuer ») ; à la réussite, le numéro est relié au compte connecté (`phoneNumber`, `phoneNumberVerified`, par la mise à jour du numéro de Better Auth, qui exige une session) et le sous-écran affiche le numéro relié (masqué au milieu). Le même sous-écran permet de **changer** de numéro (nouveau code). Règle 4 : numéro déjà relié à un autre compte → refus, rien n'est modifié, test. Unicité du numéro dans `User` garantie par une contrainte de la base (la documentation de Better Auth ne la promet pas : vérifiée et, au besoin, ajoutée par migration).
- [ ] CA6 — **Limitation de débit** (anti-abus et anti-facture ; outil du ticket 008) : compteurs **communs** à C6 (client) et à P1/Réglages (professionnel) pour un même numéro. Valeurs proposées, à confirmer et noter dans « Décisions » : 3 codes par numéro par 15 minutes et 10 par 24 h ; 10 codes par adresse IP par heure ; plafond global de 300 codes `WA_AUTH` par 24 h (au-delà : refus avec message « réessayez plus tard » et ligne d'alerte dans les journaux). Rappel : les codes comptent dans la limite Meta de 250 destinataires différents par 24 h, partagée avec les rappels (ADR 004).
- [ ] CA7 — **Pas de SMS** : aucun envoi par SMS, aucun repli par SMS. Si le numéro n'a pas WhatsApp ou si le code n'arrive pas, l'écran du code propose « Recevoir plutôt un code par e-mail » (sur P1) ; un envoi refusé par Meta donne le message d'erreur d'envoi, jamais de code technique.
- [ ] CA8 — **Erreurs** claires au vouvoiement, en `fr` et `ar` : numéro vide, numéro invalide, numéro non marocain, code faux, expiré, trop d'essais, trop de demandes, envoi impossible, numéro déjà relié à un autre compte.
- [ ] CA9 — **Identité et thèmes** : P1 garde l'identité du produit (`data-theme="brand"`) ; le sous-écran des Réglages est dans le thème du professionnel (trois thèmes) ; aucune mention des thèmes sur P1 (décision 21).
- [ ] CA10 — **Données et confidentialité** : le numéro du professionnel n'est jamais écrit en entier dans les journaux (`+2126••••12`) ; la page « confidentialité » (ticket 037) ajoute le numéro WhatsApp **facultatif** du professionnel aux données gardées, envoyé à Meta pour le code (texte fixé par le PO).
- [ ] CA11 — **Session** : même session que 008 (60 jours glissants) ; un professionnel déjà connecté qui ouvre P1 va dans son espace, quel que soit le chemin utilisé.
- [ ] CA12 — Tests automatiques : unitaires (normalisation du numéro, règle de rattachement), intégration (création, rattachement par les Réglages, refus d'un numéro pris, unicité, compteurs `WA_AUTH`, limitation de débit commune), Playwright Chromium et WebKit en `fr` et `ar`, téléphone et ordinateur (P1 e-mail ↔ WhatsApp, Réglages), axe ; faux `WhatsAppClient` en test, aucun appel réseau ; suite complète verte.
- [ ] CA13 — Essai réel en recette avec le numéro d'essai Meta, sur le téléphone du porteur (numéro déclaré chez Meta) : connexion par WhatsApp depuis l'ordinateur puis depuis l'appli Android ; rattachement depuis les Réglages d'un compte e-mail existant. Captures (6, matrice réduite pour le sous-écran des Réglages ; P1 en `fr` et `ar`, téléphone et ordinateur) validées par le porteur. Parcours « prêt en deux minutes » par WhatsApp chronométré une fois.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Identité du produit pour P1 ; trois thèmes pour le sous-écran des Réglages
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : demande de code envoyée deux fois → un seul code
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes : numéro avec espaces et tirets, numéro collé avec `+212` et `0`, numéro étranger
- [x] Conditions d'usage réelles du `CLAUDE.md` : professionnel sur ordinateur, code reçu sur son téléphone ; professionnel dans l'appli Android, qui passe à WhatsApp et revient
- [x] Français et arabe (droite à gauche ; le numéro et le code restent de gauche à droite)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)

## Textes exacts
Fixés par le PO avant le développement (fr, ar, vouvoiement) ; l'arabe relu par un locuteur natif.

| Clé | Texte | Relu PO |
|---|---|---|
| `proLogin.useWhatsApp` | à fixer par le PO (lien « Recevoir plutôt un code sur WhatsApp ») | ☐ |
| `proLogin.useEmail` | à fixer par le PO (lien de retour vers l'e-mail) | ☐ |
| `proLogin.phoneLabel` | à fixer par le PO | ☐ |
| `proLogin.sendWhatsAppCode` | à fixer par le PO | ☐ |
| `proLogin.code.sentToPhone` | à fixer par le PO (avec `{phone}`) | ☐ |
| `proLogin.code.hintWhatsApp` | à fixer par le PO | ☐ |
| `proLogin.existingEmailHint` | à fixer par le PO (CA4) | ☐ |
| `proLogin.changePhone` | à fixer par le PO | ☐ |
| `proLogin.error.emptyPhone` / `.invalidPhone` / `.notMoroccanMobile` | à fixer par le PO | ☐ |
| `proSettings.whatsAppLogin.entry` / `.title` / `.intro` / `.linked` / `.change` | à fixer par le PO | ☐ |
| `proSettings.whatsAppLogin.error.numberTaken` | à fixer par le PO (règle 4) | ☐ |
| Ajout à la page « confidentialité » (CA10) | à fixer par le PO | ☐ |

Les clés communes avec 008 et 027-a (code faux, expiré, trop d'essais, trop de demandes, envoi impossible, « Continuer », « Recevoir un nouveau code ») sont reprises, pas dupliquées. Le message WhatsApp lui-même est le modèle `code_connexion` (texte imposé par Meta pour la catégorie authentification).

## Hors périmètre
- SMS, sous toutes ses formes (décision 17.7).
- Fusion automatique de deux comptes existants (règle 4).
- Ajouter une adresse e-mail ou Google à un compte créé par WhatsApp (en V1, ce professionnel entre par WhatsApp ; s'il change de numéro, il le change depuis les Réglages tant qu'il a accès à son compte ; perte du numéro = même limite que pour le client, ADR 005).
- Retirer le numéro sans en mettre un autre.
- Numéros étrangers pour le professionnel.
- Tout changement au ticket 008 (décision 33).

## Questions au porteur
*Question 1 tranchée par la décision 34 du 2026-12-15 (voir « Décisions »). Questions encore ouvertes : celles de l'avis `docs/revues/2026-12-15-decision-34-identifiants-po.md` (moment de la preuve du numéro, mobiles marocains seulement).*

1. *(tranchée)* **Un seul compte quand un professionnel a déjà un compte par e-mail et veut entrer par WhatsApp ?** *Recommandation : oui, un seul compte, mais relié par le professionnel lui-même : il entre par e-mail (ou Google), puis relie son numéro dans les Réglages avec un code reçu sur WhatsApp. On ne fusionne jamais deux comptes automatiquement (on ne peut pas savoir sans preuve qu'une adresse et un numéro sont à la même personne). Si quelqu'un choisit WhatsApp sans avoir relié son numéro, un compte neuf est créé ; une phrase sur l'écran l'en avertit.* **Par défaut : un seul compte, relié depuis les Réglages.**

## Décisions
- 2026-12-15, porteur (décision 33) : le professionnel peut aussi se connecter par un code reçu sur WhatsApp, à l'étape 9, en réutilisant la connexion du client ; Google et l'e-mail restent ; 008 ne change pas.
- 2026-12-15, architecte : ticket placé **après 027-z**, donc directement visible (le modèle `code_connexion` est déjà accepté et l'envoi réel branché) : pas d'interrupteur à part. Ordre à confirmer par le PO.
- 2026-12-15, architecte : règle de rattachement ci-dessus (règles 1 à 5) ; mobiles marocains seulement ; compteurs de débit communs avec C6. Effets sur d'autres tickets notés dans 027-c (un compte qui a un espace professionnel ne se supprime pas depuis C7) et 036 (la suppression du compte professionnel efface aussi le compte client porté par le même numéro).
- 2026-12-15, architecte : coût ≈ 0,23 DH par code (0,023 USD, ADR 004) ; avec des sessions de 60 jours, ≈ 1 code par professionnel et par mois au plus, soit ≈ 7 DH par mois pour 30 professionnels pendant le pilote (architecture, partie 8.4).
- 2026-12-15, porteur (décision 34) : « pendant la création de compte, les 2 info sont obligatoires ! email et tel au moins pour le professionnel […] une fois ces 2 info renseignées […] le user peut se connecter […] via son mail ou tel, aucune différence. email et tel uniques ». La question 1 ci-dessus est **tranchée** dans ce sens ; elle remplace la proposition « numéro relié plus tard depuis les Réglages ».
- 2026-12-15, PO (décision 34 ; avis `docs/revues/2026-12-15-decision-34-identifiants-po.md`), effets métier sur ce ticket — le modèle de données et le découpage restent à l'architecte :
  1. **Principe** : un identifiant n'ouvre un compte que s'il est **prouvé** (code e-mail, code WhatsApp ou Google). Un numéro seulement déclaré sur P2 (ticket 009, étapes 3 à 8) n'ouvre rien.
  2. **Règle 2 remplacée** : un professionnel qui entre par WhatsApp avec un numéro inconnu arrive sur P2, où son **e-mail est obligatoire** et prouvé par un code e-mail ; plus de compte sans e-mail. Le hors périmètre « Ajouter une adresse e-mail […] à un compte créé par WhatsApp » est caduc.
  3. **Règle 3 remplacée** : plus de « relier son numéro » après coup ; le numéro donné sur P2 est **prouvé par un code WhatsApp au moment où il est saisi** (deuxième temps de P2, comme le code de P1), à partir de ce ticket et avant l'ouverture au public (question 1 de l'avis, proposition par défaut). Un compte créé plus tôt avec un numéro seulement déclaré le prouve une fois, à la connexion suivante, avant d'atteindre l'agenda. Le sous-écran des Réglages sert à **changer de numéro** (code sur le nouveau numéro).
  4. **Règle 4 précisée** : numéro ou adresse déjà portés par un autre compte → refus, sans dire à qui (textes sur le modèle de `proProfile.error.phoneTaken`, ticket 009) ; un numéro seulement déclaré ailleurs ne bloque pas celui qui le prouve : la preuve l'emporte, la déclaration non prouvée est retirée de l'autre compte (cas d'essai seulement, S-027).
  5. **CA4** : l'aide `proLogin.existingEmailHint` devient inutile (tout compte a son numéro) ; un numéro prouvé ouvre son compte, un numéro inconnu mène à P2.
  6. **CA10** : le numéro du professionnel est **obligatoire**, plus « facultatif » (ticket 037).
  7. **Chronométrage (CA13)** sur les deux chemins (Google + code WhatsApp ; code e-mail + code WhatsApp) : objectif 2 minutes ; s'il est dépassé, le chef de projet en parle au porteur plutôt que de retirer la preuve.
  8. La normalisation du numéro (CA2) est faite au ticket 009 et réutilisée ici.
  9. Taille : ce ticket dépasse probablement M ; découpage proposé par l'architecte (par exemple : preuve du numéro et de l'e-mail sur P2 ; connexion par WhatsApp sur P1 ; changer de numéro dans les Réglages).
- Si le développeur constate que le ticket dépasse une journée, le volet « Réglages » (CA5) devient un ticket à part ; à signaler au chef de projet avant de commencer, pas en cours de route.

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
