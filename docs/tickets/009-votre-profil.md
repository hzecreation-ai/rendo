# Ticket 009 — Votre profil : nom affiché et métier (écran P2)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 008, 032-b (l'écran s'affiche dans le thème du professionnel) ; identité visuelle validée ; maquette de l'écran P2 validée
- **Besoins** : périmètre points 1 et 2 ; principe « pas de métier privilégié » ; architecture parties 5.2 (`Professional`), 7.2 (P2)
- **Recette PO** : requise (textes, règle du lien)
- **Branche** : `feature/009-votre-profil`

## Besoin (porteur)
« Il faut pas se concentrer sur un métier. Le métier sera qu'une propriété du pro pour l'instant. » (décision 4).

## Objectif
Après sa première connexion, le professionnel indique son nom affiché, son métier (texte libre) et son numéro WhatsApp (obligatoire, pour se connecter, jamais montré aux clients ; décision 34 du 2026-12-15), puis continue vers « Vos créneaux ». Son lien de réservation (`slug`) est créé à ce moment, unique.

## Critères d'acceptation
- [ ] CA1 : écran P2 conforme à la maquette : **trois champs** (nom, métier, numéro WhatsApp ; décision 34), une action principale « Continuer ».
- [ ] CA2 : nom affiché obligatoire ; métier en texte libre, facultatif ou obligatoire selon le PO ; aucun choix de métier dans une liste, aucune règle qui dépend du métier.
- [ ] CA3 : saisie en alphabet arabe et latin acceptée ; longueurs maximales fixées et testées.
- [ ] CA4 : `slug` créé automatiquement, unique, en lettres latines minuscules, chiffres et tirets ; un nom sans lettre latine (écrit en arabe) reçoit un `slug` court généré ; collision → suffixe ; mots réservés refusés, au moins : `pro`, `ar`, `fr`, `en`, `connexion`, `rdv`, `visio`, `api`, `mes-rendez-vous`, `confidentialite`, `suppression-compte`, `langue`, `exemples`, et tout nom de dossier technique du site (liste complète tenue à un seul endroit, architecture partie 7.0). Règle testée.
- [ ] CA5 : fuseau du professionnel = `Africa/Casablanca` par défaut ; langue = langue de l'interface au moment de l'inscription ; thème = `CLAY` (A « Argile ») par défaut, sans question posée (décision 19.2).
- [ ] CA6 : un professionnel qui a déjà un profil **complet (nom et numéro)** et revient sur P2 est redirigé vers l'agenda ; un professionnel sans numéro (compte créé avant ce ticket, ou mise en route interrompue) qui ouvre n'importe quelle page de son espace est renvoyé sur P2, nom déjà rempli s'il existe (décision 34).
- [ ] CA6 bis (décision 34, PO 2026-12-15) — **numéro WhatsApp obligatoire** : troisième champ de P2, sous le nom et le métier, avec l'aide `proProfile.phoneHint` ; mobiles marocains seulement (S-028) : formes `06…`, `07…`, `6…`, `7…`, `+212 6…`, `00212 6…`, avec espaces, points ou tirets acceptées, enregistrées au format international ; fixe (`05…`), numéro étranger, trop court ou avec des lettres → message d'erreur sous le champ, saisie gardée ; préfixe `+212` affiché, numéro toujours de gauche à droite (aussi en arabe). La normalisation (prévue au ticket 040, CA2) est faite ici et réutilisée par 040. Tests unitaires des formes valides et refusées.
- [ ] CA6 ter (décision 34, PO 2026-12-15) — **unicité** : un numéro déjà porté par un autre compte (prouvé ou seulement déclaré) est refusé avec `proProfile.error.phoneTaken`, sans dire à qui il appartient ; test. Le numéro saisi ici est **déclaré, pas prouvé** : il n'ouvre aucun compte tant qu'un code WhatsApp ne l'a pas prouvé (ticket 040). Il n'apparaît **nulle part** côté client (page du lien, aperçu de P2, rappels) ; test.
- [ ] CA7 : tests automatiques (règle du `slug`, parcours Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom très long, nom avec emoji, nom en arabe
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `proProfile.title` | à fixer par le PO (fr, ar) | ☐ |
| `proProfile.nameLabel` | à fixer par le PO | ☐ |
| `proProfile.professionLabel` | à fixer par le PO | ☐ |
| `proProfile.professionHint` (exemples de métiers, sans en privilégier un) | à fixer par le PO | ☐ |
| `proProfile.continue` | à fixer par le PO | ☐ |
| `proProfile.intro` (remplace la version de la maquette du 2026-12-14) | fr : « Vos clients verront votre nom et votre métier sur votre page et dans leurs rappels. » ; ar : « سيرى زبائنكم اسمكم ومهنتكم في صفحتكم وفي تذكيراتهم. » (arabe à faire relire) | ☑ (2026-12-15) |
| `proProfile.phoneLabel` | fr : « Votre numéro WhatsApp » ; ar : « رقمكم على واتساب » | ☑ (2026-12-15) |
| `proProfile.phoneHint` | fr : « Il sert à vous connecter. Vos clients ne le voient pas. » ; ar : « يُستعمل لتسجيل دخولكم. لا يراه زبائنكم. » | ☑ (2026-12-15) |
| `proProfile.error.phoneRequired` | fr : « Indiquez votre numéro WhatsApp. » ; ar : « أدخلوا رقمكم على واتساب. » | ☑ (2026-12-15) |
| `proProfile.error.invalidPhone` | fr : « Ce numéro semble incomplet. Vérifiez-le. » ; ar : « يبدو أن هذا الرقم غير مكتمل. تحققوا منه. » | ☑ (2026-12-15) |
| `proProfile.error.notMoroccanMobile` | fr : « Indiquez un numéro de mobile marocain, qui commence par 06 ou 07. » ; ar : « أدخلوا رقم هاتف محمول مغربي يبدأ بـ 06 أو 07. » | ☑ (2026-12-15) |
| `proProfile.error.phoneTaken` | fr : « Ce numéro est déjà utilisé par un autre compte. Vérifiez-le, ou indiquez-en un autre. » ; ar : « هذا الرقم مستعمل في حساب آخر. تحققوا منه أو أدخلوا رقمًا آخر. » | ☑ (2026-12-15) |

## Hors périmètre
- Photo, logo, adresse du lieu (partie 13.4 et 5.1 de l'architecture) ; l'apparence passe par les thèmes (fiche parent 032), pas par ce profil.
- Choix ou modification du lien par le professionnel : non prévu dans le périmètre.
- Corriger plus tard son nom et son métier : ticket 034.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : métier **facultatif**, texte libre [P] ; s'il est vide, C1 et l'aperçu du lien n'affichent que le nom (S-009).
- 2026-12-15, PO (décision 34 du porteur ; avis `docs/revues/2026-12-15-decision-34-identifiants-po.md`) : le **numéro WhatsApp** du professionnel est demandé **ici, sur P2**, obligatoire, et non sur P1 (même page pour l'inscription et le retour) ni sur un écran à part (la mise en route resterait à 3 étapes) [P] ; il sert seulement à se connecter, jamais montré aux clients [P] ; mobiles marocains seulement (S-028, question 2 au porteur) ; unicité (S-027). Il est **déclaré sans code** dans ce ticket : WhatsApp n'envoie pas encore de code ; il sera prouvé par un code WhatsApp au ticket 040, avant l'ouverture au public (question 1 au porteur, proposition par défaut). D'où CA6, CA6 bis, CA6 ter et les textes ci-dessus. Le ticket 008 ne change pas.
- 2026-12-15, PO : conséquences pour l'équipe — la **maquette P2 est à reprendre** par le designer (troisième champ, séparé visuellement de ce que voient les clients ; l'aperçu « Ce que verront vos clients » ne montre pas le numéro ; partie 8 de la maquette P1 : chronométrage à refaire) et à **revalider par le porteur avant ce ticket** ; taille probablement **S → M** et modèle de données (numéro déclaré ou prouvé) à confirmer par l'architecte ; le jeu de démonstration donne un numéro fictif à chaque professionnel.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
