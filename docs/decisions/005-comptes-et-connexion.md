# ADR 005 — Comptes et connexion

- **Statut** : accepté (2026-12-14, par le porteur : « Je valide tout »)
- **Besoins** : principe « deux types de comptes » (décision 8) ; périmètre points 1 (prêt en deux minutes) et 3 (réserver sans compte la première fois). ADR liées : 002, 004.
- **Ticket** : à créer au découpage (connexion du professionnel ; compte client).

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
