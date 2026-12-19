# Ticket 027-e — Le client ajoute son adresse e-mail depuis C7

- **Statut** : en cours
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
Fixés par le PO le 2026-12-19 (avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`). Règles d'écriture : celles de la fiche 027-a. **Arabe à faire relire par une personne de langue maternelle avant la fusion.**

Repris du jeu commun `authCode.*` (fiche 027-a), sans copie : `emailLabel`, `sendEmail`, `confirmEmailTitle`, `sentToEmail`, `hintEmail`, `label`, `submit`, `checking`, `resend`, `resent`, `changeEmail`, et les erreurs `emptyEmail`, `invalidEmail`, `emailTaken` et celles du code.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `clientAccount.addEmail.action` *(ligne de « Votre compte »)* | Ajouter mon adresse e-mail | إضافة بريدي الإلكتروني | ☑ |
| `clientAccount.addEmail.hint` *(sous la ligne)* | Pour vous connecter aussi par e-mail. | للدخول أيضًا عبر البريد الإلكتروني. | ☑ |
| `clientAccount.addEmail.pageTitle` *(onglet)* | Ajouter votre adresse e-mail · Rendo | إضافة بريدكم الإلكتروني · روندو | ☑ |
| `clientAccount.addEmail.title` | Ajouter votre adresse e-mail | إضافة بريدكم الإلكتروني | ☑ |
| `clientAccount.addEmail.intro` | Vous pourrez ensuite vous connecter par e-mail ou par WhatsApp. Elle ne sert qu'à cela. | ستتمكنون بعد ذلك من الدخول عبر البريد الإلكتروني أو واتساب. لا يُستعمل إلا لذلك. | ☑ |
| `clientAccount.emailAdded` | Votre adresse e-mail est ajoutée. Vous pouvez maintenant vous connecter avec elle. | تمت إضافة بريدكم الإلكتروني. يمكنكم الآن الدخول به. | ☑ |

« Elle ne sert qu'à cela » est vrai en V1 (aucun e-mail au client : architecture 13.4) ; à revoir si un jour Rendo écrit au client par e-mail. Les clés `clientAccount.addEmail`, `.emailLabel`, `.code.sentToEmail` et `clientAccount.error.emailTaken` prévues au découpage sont remplacées par `clientAccount.addEmail.action` et les équivalents `authCode.*`.

## Hors périmètre
- Changer ou retirer une adresse déjà prouvée (hors V1).
- E-mails de rappel ou de confirmation au client (hors périmètre, architecture 13.4) : l'adresse sert seulement à se connecter.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, architecte : sous-ticket créé après la décision 34, séparé de 027-d pour rester de taille S. Facultatif pour le client, mais nécessaire à la décision 34 (« aucune différence » une fois les deux identifiants dans le compte) et à 040-b, qui reprend `attachProvenEmail`.
- 2026-12-19, PO (maquette C7 ; avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`) : textes exacts fixés ci-dessus, avec le jeu commun `authCode.*` de la fiche 027-a.

- 2026-12-19, architecte (maquettes de l'étape 9) : sous-écran à `/mes-rendez-vous/ajouter-adresse` (groupe `(produit)`), même composant que l'ajout du numéro (027-d) ; retour à C7 avec le message de réussite.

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
