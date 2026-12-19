# Ticket 027-e — Le client ajoute son adresse e-mail depuis C7

- **Statut** : en revue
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

## Réalisation (développeur, 19/12/2026)

Fonction partagée `attachProvenEmail` (deux temps, `send` puis `verify`, codes neutres `EMAIL_EMPTY`, `EMAIL_INVALID`, `EMAIL_TAKEN`, `ALREADY_PROVEN`, `CODE_EMPTY`, `CODE_INVALID`, `CODE_EXPIRED`, `TOO_MANY_ATTEMPTS`, `RATE_LIMITED`, `SEND_FAILED`, `NOT_SIGNED_IN`, `FAILED`), plugin « code par e-mail » avec `changeEmail: { enabled: true, verifyCurrentEmail: false }`. Ordre : forme de l'adresse (une adresse en `.invalid` est refusée), session, adresse déjà prouvée, limites du ticket 008 (par adresse IP puis par adresse), contrôle « déjà prise », code, envoi. Le code de `requestEmailChange` est capté (comme le code WhatsApp de 027-a) puis envoyé par notre `EmailSender` : on sait si l'envoi a échoué (Better Auth avalerait l'erreur). Après le code, le refus « Email already in use » (ou une course perdue jusqu'à la contrainte d'unicité) donne `EMAIL_TAKEN`, rien n'est modifié.

Sous-écran `/mes-rendez-vous/ajouter-adresse` (barre du haut avec la flèche et le titre, adresse puis code, focus sur « Confirmez votre adresse e-mail » à l'arrivée au second temps, marche sans JavaScript, envoi coupé gardé grâce à `useSendFailureSafeAction`). Retour sur `/mes-rendez-vous?fait=adresse` : message vert `role="status"` qui reçoit le focus, affiché seulement si le compte a bien une adresse prouvée. Sur C7, ligne `ProgressLink` « Ajouter mon adresse e-mail » à la place prévue dans « Votre compte », seulement sans adresse prouvée. Compte qui a déjà une adresse prouvée : le sous-écran renvoie à C7.

### Fichiers modifiés
- `apps/web/src/auth/attach-proven-email.ts` (+ `.test.ts`, `.int.test.ts`), `attach-proven-email-services.ts` : fonction partagée et ses services réels.
- `apps/web/src/auth/auth.ts` : `changeEmail` activé, `issueEmailChangeCode` (capture du code de `type: "change-email"`).
- `apps/web/src/client-account/add-email-state.ts`, `add-email-flow.ts` (+ `.test.ts`), `add-email-form.tsx`, `add-email-paths.ts`, `add-email-c7-parts.tsx`, `email-added-notice.tsx` : parcours, formulaire et parties de C7.
- `apps/web/src/app/(app)/(produit)/mes-rendez-vous/ajouter-adresse/page.tsx`, `actions.ts` : sous-écran.
- `apps/web/src/app/(app)/(produit)/mes-rendez-vous/page.tsx` : trois ajouts seulement (import, message de retour, ligne « Ajouter »).
- `packages/i18n/src/messages/{fr,ar}/clientAccount.json` (nouveau fichier), `messages/index.ts`.
- `e2e/tests/ajouter-adresse.spec.ts`, `e2e/tests/captures-027e.spec.ts`.

### Comment tester
1. Suite complète : `pnpm check` → vert (2 412 tests unitaires et d'intégration, build). e2e liés (`E2E_PORT=3821 … playwright test ajouter-adresse mes-rendez-vous compte-client-connexion`) : 117 réussis, 3 sautés, 0 échec, sur Chromium et WebKit, téléphone et ordinateur.
2. Test ciblé : `pnpm --filter @rdv/web test attach-proven-email` ; `pnpm --filter @rdv/web test add-email-flow.test.ts` ; Playwright `ajouter-adresse`.
3. Sur l'appareil de test : `CLIENT_ACCOUNT_VISIBLE=true`, se connecter par WhatsApp sur `/connexion`, puis « Ajouter mon adresse e-mail » sur C7. Le code est dans le journal du serveur (faux service d'e-mail).
4. Captures (non versionnées) : `docs/captures/027-e/` (fr et ar, téléphone, ordinateur, 320 px à 200 % : ligne de C7, adresse, adresse prise, code, retour à C7).

### Points d'attention pour la revue
- **Raccord avec 027-d** (développé en parallèle) : (a) les deux tickets créent `clientAccount.json` (fr, ar) et sa ligne dans `messages/index.ts` : conflit attendu, à fusionner à la main ; (b) la flèche du sous-écran reprend `clientAppointments.backLabel` (même texte), à remplacer par `clientAccount.backLabel` quand 027-d l'aura créée ; (c) le message de retour est `?fait=adresse` : 027-d gagnera à prendre la même forme (`fait=numero`) ; (d) le formulaire `AddEmailForm` reste à part et n'est pas fusionné avec celui de 027-d (la maquette prévoit « le même composant ») : à mettre en commun si la revue le demande ; (e) sur un compte sans numéro (027-d), la ligne « Ajouter mon adresse e-mail » ne s'affiche pas, puisque le compte a déjà une adresse.
- L'e-mail du code est celui de la connexion (`email.loginCode`, « …pour entrer dans votre espace Rendo ») : aucun texte d'e-mail propre n'est prévu par le PO.
- Les compteurs de débit sont ceux de P1 (`pro-login-send-*`, `pro-login-verify-ip`), comme le demande CA2 : ils sont partagés avec la connexion par e-mail.
- Non vérifié : sur l'appareil réel (téléphone Android, police système au maximum, mode sombre), au lecteur d'écran (TalkBack, VoiceOver), et la relecture de l'arabe par un locuteur natif.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
