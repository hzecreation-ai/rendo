# ADR 005 — Comptes et connexion

- **Statut** : accepté (2026-12-14, par le porteur : « Je valide tout »)
- **Besoins** : principe « deux types de comptes » (décision 8) ; périmètre points 1 (prêt en deux minutes) et 3 (réserver sans compte la première fois). ADR liées : 002, 004.
- **Ticket** : 008 et 013 (connexion du professionnel), fiche parent 027 (compte client), 040 (code WhatsApp du professionnel, complément du 2026-12-15).

## Contexte
Le professionnel doit être prêt en deux minutes, surtout sur ordinateur. Le client réserve d'abord sans compte, puis peut avoir un compte qui regroupe ses rendez-vous chez plusieurs professionnels. Le client donne déjà son numéro WhatsApp pour les rappels. Le SMS coûte cher au Maroc (0,16 à 0,25 USD par message via les plateformes internationales, notes de recherche du 2026-12-13). Le moins de données possible ; pas de mot de passe à oublier.

Documentation vérifiée le 2026-12-14 :
- Better Auth 1.7.30 (bibliothèque de connexion en TypeScript, hébergée chez nous, tables dans notre base) — https://registry.npmjs.org/better-auth/latest
- Plugin « numéro de téléphone » : l'envoi du code est une fonction à nous (donc par WhatsApp possible) ; code à 6 chiffres valable 300 s, 3 essais ; création du compte à la vérification (`signUpOnVerification`) — https://www.better-auth.com/docs/plugins/phone-number
- Plugin « code par e-mail » : inscription automatique à la première connexion, code valable 300 s, 3 essais — https://www.better-auth.com/docs/plugins/email-otp
- Resend : 3 000 e-mails gratuits par mois (100 par jour) — https://resend.com/pricing
- WhatsApp, modèle « authentification » au Maroc : 0,023 USD (voir ADR 004).

## Options
**Professionnel**
1. E-mail + mot de passe : classique, mais mot de passe oublié = parcours en plus. Rejetée.
2. **« Continuer avec Google »** : un clic, gratuit ; beaucoup ont un compte Google (tous les Android). **Retenue.**
3. **Code à 6 chiffres reçu par e-mail** : pour ceux qui n'utilisent pas Google ; gratuit à cette échelle. **Retenue** en complément.
4. Code par WhatsApp : possible, mais demande le téléphone à côté de l'ordinateur et coûte ≈ 0,23 DH. Gardée en réserve.
5. Code par SMS : ≈ 2 DH par code. Rejetée.

**Client**
6. **Réservation sans compte** : nom + numéro WhatsApp. **Retenue** (décision du porteur).
7. **Compte client = numéro WhatsApp vérifié par un code reçu sur WhatsApp** : pas de mot de passe ni d'e-mail ; le compte relie toutes les fiches `Client` portant ce numéro, chez tous les professionnels. **Retenue** (≈ 0,23 DH par connexion, rare : session longue).
8. Compte client par e-mail : oblige à donner une donnée de plus. Rejetée.

**Bibliothèque**
9. Écrire notre propre connexion : risqué. Rejetée.
10. Auth.js : moins adapté aux codes par téléphone. Rejetée.
11. Service hébergé (Clerk, Auth0, Supabase Auth) : coût par utilisateur, données chez un tiers de plus. Rejetée.
12. **Better Auth** : plugins Google, code e-mail, numéro de téléphone, adaptateur Prisma, tables dans notre base. **Retenue.**

## Décision
- **Better Auth 1.7.x** avec adaptateur Prisma ; sessions par cookie `httpOnly`, `Secure`, `SameSite=Lax`, durée longue (valeur par défaut proposée : 60 jours glissants, à confirmer au ticket).
- **Professionnel** : Google (portée nom + e-mail seulement) ou code par e-mail (Resend). La création du compte mène directement à l'écran « Votre profil ».
- **Client** : réservation sans compte ; compte optionnel par code WhatsApp (modèle `code_connexion`) ; à la vérification, toutes les fiches `Client` portant ce numéro sont reliées au compte.
- Le lien personnel du rappel (`/rdv/{jeton}`, `/visio/{jeton}`) donne accès à **ce seul rendez-vous** sans se connecter (règle « un geste »).
- Limitation de débit : envoi de codes limité par numéro, par adresse e-mail et par adresse IP (valeurs fixées au ticket).

## Choix du porteur
Question 7 de `docs/architecture.md`, partie 13.

**Réponse du porteur (2026-12-14)** : « Je valide tout ». Question 7 : Google ou code par e-mail pour le professionnel, code WhatsApp pour le client ; ni mot de passe ni SMS.

## Conséquences
- \+ Aucun mot de passe ; inscription du professionnel en un clic.
- \+ Le client n'a qu'une donnée à donner : son numéro, déjà nécessaire aux rappels.
- − Deux prestataires de plus (Google, Resend) qui voient l'e-mail du professionnel.
- − Un client qui change de numéro perd l'accès à son compte (acceptable en V1).
- − Réservation sans compte = numéro non vérifié à la réservation ; un faux numéro reçoit le rappel (le bouton « J'annule » limite la gêne ; limitation de débit contre les abus).
- Garde-fou : tests « un client connecté ne voit que les rendez-vous de son numéro » ; test d'expiration et de nombre d'essais des codes.

## Complément du 2026-12-15 — le professionnel peut aussi entrer par un code WhatsApp (décision 33)

**Contexte.** Pendant la revue du ticket 008, le porteur a demandé : « faut aussi penser au numéro de téléphone aussi, pas que le mail non ? », puis accepté « à l'étape 9 » la proposition de réutiliser la connexion par code WhatsApp du client (décision 33). L'option 4 ci-dessus, « gardée en réserve », est donc **retenue en complément** de Google et du code par e-mail, qui restent. Le ticket 008 ne change pas. Ticket : 040.

Documentation relue le 2026-12-15 :
- Better Auth, plugin « numéro de téléphone » : création du compte à la vérification avec une adresse provisoire obligatoire (`getTempEmail`) et un nom provisoire facultatif (`getTempName`, par défaut le numéro) ; ajout ou changement du numéro d'un utilisateur connecté par `sendOtp` puis `verify` avec `updatePhoneNumber: true` (session exigée) ; 300 s et 3 essais par défaut. La documentation **ne dit pas** que le numéro est unique dans la table des utilisateurs [NON VÉRIFIÉ : à garantir par une contrainte de la base au ticket 040] — https://www.better-auth.com/docs/plugins/phone-number
- Better Auth, liaison des comptes : activée par défaut ; une connexion Google dont l'adresse est confirmée par Google se relie à l'utilisateur qui a la même adresse ; **aucune** liaison automatique par numéro de téléphone — https://www.better-auth.com/docs/concepts/users-accounts

**Décision.**
- Même mécanisme que pour le client (ticket 027-a) : plugin « numéro de téléphone », code envoyé par `WhatsAppClient` avec le modèle d'authentification `code_connexion` (aucun nouveau modèle), compté en `UsageEvent` `WA_AUTH`. Jamais de SMS.
- **Un numéro vérifié = un seul `User`.** Il ouvre le compte qui porte ce numéro ; numéro inconnu → compte neuf (adresse provisoire en `.invalid`, jamais affichée ni écrite, nom vide) → P2.
- **Pas de fusion automatique.** Un professionnel qui a déjà un compte Google ou e-mail relie lui-même son numéro depuis les Réglages (code WhatsApp, session exigée). Un numéro déjà porté par un autre compte est refusé. Raison : seule une action faite en étant connecté prouve que l'adresse et le numéro sont à la même personne ; c'est aussi la règle la plus simple à coder et à tester.
- Professionnel : **mobiles marocains seulement** (`+2126…`, `+2127…`), en lien avec la décision 25 et le coût (le code d'authentification international coûte 0,0811 USD contre 0,023 USD, ADR 004).
- Limitation de débit commune au client et au professionnel pour un même numéro, plus un plafond global quotidien de codes (valeurs au ticket 040).
- P1 garde **une action principale** (« Continuer avec Google ») ; un seul formulaire de code visible à la fois (e-mail par défaut, WhatsApp sur demande).

**Choix du porteur.** Décision 33 (2026-12-15) pour le principe. Reste à confirmer : « un seul compte, relié depuis les Réglages » (question du ticket 040, proposition par défaut).

**Conséquences.**
- \+ Le professionnel qui vit sur WhatsApp n'a besoin ni d'e-mail ni de Google.
- \+ Aucun code nouveau pour l'envoi : réutilisation de 027-a.
- − ≈ 0,23 DH par code (≈ 7 DH par mois pour 30 professionnels pendant le pilote, avec des sessions de 60 jours).
- − Un professionnel qui choisit WhatsApp sans avoir relié son numéro crée un second compte vide (averti sur P1 ; il peut le supprimer, ticket 036).
- − Un compte créé par WhatsApp ne peut pas ajouter d'adresse e-mail en V1 ; perdre son numéro = perdre l'accès (même limite que pour le client).
- − Un même `User` peut porter un espace professionnel et un compte client : la suppression du compte client (027-c) ne supprime pas un `User` qui a un espace professionnel ; la suppression du compte professionnel (036) efface aussi ce compte client.
- Les codes comptent dans la limite Meta de destinataires par 24 h, partagée avec les rappels (ADR 004).
