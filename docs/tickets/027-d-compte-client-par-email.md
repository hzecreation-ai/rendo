# Ticket 027-d — Le client crée son compte par e-mail (C6) et ajoute son numéro depuis C7

- **Statut** : en cours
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

Fixés par le PO le 2026-12-19 (avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`). Règles d'écriture : celles de la fiche 027-a. **Arabe à faire relire par une personne de langue maternelle avant la fusion.**

Repris du jeu commun `authCode.*` (fiche 027-a), sans copie : `useEmail`, `useWhatsApp`, `switchedToEmail`, `switchedToWhatsApp`, `emailLabel`, `sendEmail`, `sentToEmail`, `hintEmail`, `changeEmail`, `phoneLabel`, `sendWhatsApp`, `confirmPhoneTitle`, `sentToPhone`, `hintWhatsApp`, `checking`, `notReceivedCheckPhone`, et les erreurs `emptyEmail`, `invalidEmail`, `noWhatsAppNoAlt`, `codesPaused`, `phoneTaken` et celles du code. Numéro invalide : `booking.error.invalidPhone`.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `clientLogin.emailHint` *(C6, sous le champ de l'adresse)* | Vos rendez-vous s'afficheront quand vous aurez ajouté votre numéro WhatsApp. | ستظهر مواعيدكم بعد أن تضيفوا رقمكم على واتساب. | ☑ |
| `clientAppointments.noPhone.title` | Ajoutez votre numéro WhatsApp | أضيفوا رقمكم على واتساب | ☑ |
| `clientAppointments.noPhone.text` | Vos rendez-vous sont liés au numéro donné en réservant. Ajoutez-le pour les voir ici. | مواعيدكم مرتبطة بالرقم الذي قدمتموه عند الحجز. أضيفوه لتظهر هنا. | ☑ |
| `clientAppointments.addPhone` *(seul bouton plein)* | Ajouter mon numéro WhatsApp | إضافة رقمي على واتساب | ☑ |
| `clientAccount.addPhone.pageTitle` *(onglet)* | Ajouter votre numéro · Rendo | إضافة رقمكم · روندو | ☑ |
| `clientAccount.addPhone.title` | Ajouter votre numéro WhatsApp | إضافة رقمكم على واتساب | ☑ |
| `clientAccount.addPhone.intro` | Indiquez le numéro donné en réservant. Nous y enverrons un code sur WhatsApp. | أدخلوا الرقم الذي قدمتموه عند الحجز. سنرسل إليه رمزًا على واتساب. | ☑ |
| `clientAccount.addPhone.hint` | Numéro étranger : remplacez +212 par l'indicatif de votre pays. | رقم أجنبي: عوّضوا ‎+212 برمز بلدكم. | ☑ |
| `clientAccount.phoneAdded` | Votre numéro est vérifié. Voici vos rendez-vous. | تم التحقق من رقمكم. هذه مواعيدكم. | ☑ |
| `clientAccount.phoneAddedEmpty` | Votre numéro est vérifié. Aucun rendez-vous n'est encore lié à ce numéro. | تم التحقق من رقمكم. لا يوجد بعدُ أي موعد مرتبط بهذا الرقم. | ☑ |
| `clientAccount.backLabel` *(flèche des sous-écrans, lu)* | Retour à mes rendez-vous | العودة إلى مواعيدي | ☑ |

Les clés `clientLogin.useEmail`, `.emailLabel`, `.sendEmailCode`, `.code.sentToEmail`, `clientAccount.phoneLabel`, `.code.sentToPhone` et `clientAccount.error.phoneTaken` prévues au découpage sont remplacées par leurs équivalents `authCode.*`. `clientAppointments.noPhone` devient `noPhone.title` + `noPhone.text` (une clé ne peut pas être à la fois un texte et un groupe).

## Hors périmètre
- Ajouter son adresse quand on est entré par WhatsApp : 027-e.
- Changer de numéro ou d'adresse (hors V1 pour le client, ADR 005).
- Rattacher des fiches par l'adresse e-mail ou par un numéro non prouvé (jamais).
- Fusion de deux comptes.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, architecte : sous-ticket créé après la décision 34 (proposition « 027-d » du PO). Il porte la connexion du client par e-mail **et** l'ajout du numéro depuis C7, parce qu'un compte par e-mail sans ce second geste ne verrait jamais ses rendez-vous. L'ajout de l'adresse (cas inverse, facultatif) est à part : 027-e. L'état « compte sans numéro » de C7, d'abord rangé par le PO dans 027-b, est fait ici (un tel compte n'existe pas avant ce ticket).
- 2026-12-19, PO (maquettes C6 et C7 ; avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`) : textes exacts fixés ci-dessus, avec le jeu commun `authCode.*` de la fiche 027-a. Sur le sous-écran « Ajouter votre numéro », pas d'autre moyen à proposer : erreurs `noWhatsAppNoAlt` et `codesPaused` (sans délai promis, S-072).

- 2026-12-19, architecte (maquettes de l'étape 9 ; avis `docs/revues/2026-12-19-maquettes-etape-9-architecte.md`) : `/connexion?moyen=email` ouvre C6 avec le formulaire e-mail (seule valeur lue ; sert sans JavaScript et au lien « Le code n'arrive pas ? ») ; sous-écran d'ajout du numéro à `/mes-rendez-vous/ajouter-numero` (groupe `(produit)`), avec l'écran du code commun de 027-a ; limites de débit et plafond général : ceux de 027-a, sans rien ajouter.

- 2026-12-19, PO (report de la décision de l'architecte du 2026-12-19, fiche 027-a, partie « Décisions », point 3 « sur la revue + QA », et de la recette PO du 027-a) : **le 027-d branche le lien vers l'e-mail dans les deux encadrés de C6** livrés au 027-a sans lien : « pas de WhatsApp » (`authCode.error.noWhatsApp`) et « envoi suspendu » (`authCode.error.codesPausedUseEmail`). Il ajoute aussi, au second temps de C6, le lien `authCode.notReceivedUseEmail` (« Le code n'arrive pas ? Recevez-le par e-mail »). Les trois mènent au formulaire e-mail de C6 (`/connexion?moyen=email`, ou bascule sur place avec focus dans le champ de l'adresse, comme le CA1). Les textes ne changent pas. Selon l'architecte : « Ne pas créer de variante provisoire sans e-mail : ce serait du code à retirer » ; la recette du 027-z vérifie que ces trois liens mènent bien à l'e-mail. À ajouter aux tests Playwright de ce ticket (fr et ar) : depuis chaque encadré, le lien ouvre le formulaire e-mail.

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
