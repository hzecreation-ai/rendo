# Ticket 040-b — Le professionnel entre par un code WhatsApp (P1) ; adresse e-mail prouvée sur P2

- **Statut** : en cours
- **Taille** : M
- **Étape** : 9 — Le compte client et la connexion du professionnel par WhatsApp
- **Ticket parent** : 040
- **Dépendances** : 040-a ; 008 (P1, outil de limitation de débit), 013 (bouton Google sur P1) ; 027-a (connexion par code WhatsApp, `signUpOnVerification`, adresse provisoire), 027-e (`attachProvenEmail`) ; maquettes P1 complétée (choix « e-mail » / « WhatsApp ») et P2 « adresse e-mail » (compte entré par WhatsApp) validées par le porteur ; textes fixés par le PO
- **Besoins** : décisions 33, 34 et 35 ; avis du PO, règles R0, R1, R6 (symétrie), R13, R15 ; architecture parties 7.2 (P1, P2), 9.3 ; ADR 005 (compléments 1 et 2), 007
- **Recette PO** : requise (textes visibles, règle de rattachement)
- **Branche** : `feature/040-b-connexion-whatsapp-p1`

## Besoin (porteur)
« une fois ces 2 info renseignées dans le compte pro/client, le user peut se connecter à ce moment-là via son mail ou tel, aucune différence » (décision 34).

## Objectif
Interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé : sur P1, le professionnel peut recevoir son code sur WhatsApp au lieu de l'e-mail. Un numéro prouvé ouvre son compte ; un numéro inconnu crée un compte neuf, et P2 demande alors l'adresse e-mail, prouvée par un code e-mail.

## Critères d'acceptation
- [ ] CA1 — **Interrupteur** : faux → P1 comme aux tickets 008 et 013 (test) ; vrai → CA2 à CA7.
- [ ] CA2 — **P1, une action principale** : « Continuer avec Google » reste l'action principale ; en dessous, **un seul** formulaire de code à la fois : e-mail par défaut (comme 008), avec un lien « Recevoir plutôt un code sur WhatsApp » qui le remplace par le champ du numéro et le bouton « Recevoir un code sur WhatsApp » (et un lien de retour vers l'e-mail). Jamais deux boutons de code côte à côte. Sans Google, le bouton du formulaire affiché devient le bouton principal plein (comme la planche 2d). Bascule sans recharger ni perdre la saisie ; au clavier, focus dans le nouveau champ, annoncée au lecteur d'écran.
- [ ] CA3 — **Numéro** : normalisé par `parseProMobile` (ticket 009) avant tout envoi ; mobile marocain seulement ; champ `type="tel"`, `inputmode="tel"`, `autocomplete="tel"`, `dir="ltr"`, préfixe `+212` affiché. Code : mêmes règles et même code que 027-a ; `UsageEvent` `WA_AUTH` (`professionalId` si le compte a un espace professionnel, vide sinon) ; compteurs communs (040-a, CA7).
- [ ] CA4 — **Rattachement** (Better Auth cherche par `User.phoneNumber`, donc par numéro **prouvé** seulement) : numéro prouvé d'un compte avec espace professionnel → agenda (ou P2 s'il manque l'adresse) ; numéro prouvé d'un compte sans espace professionnel (compte client) → P2 ; numéro inconnu → compte neuf (adresse provisoire `u-<uuid>@rendo.invalid`, nom vide, numéro prouvé) → P2. Un numéro seulement **déclaré** par un professionnel n'ouvre jamais son compte : il est traité comme inconnu, et la déclaration est effacée (« la preuve l'emporte », 040-a CA4). Tests des quatre cas.
- [ ] CA5 — **Adresse sur P2** (compte sans adresse prouvée) : champ « Votre adresse e-mail » sur P2, prouvé par un code e-mail au second temps de l'écran, par `attachProvenEmail` (027-e) : adresse déjà prise → `…emailTaken`, **aucun code envoyé** (Better Auth répondrait « succès » sans rien envoyer) ; à la réussite, `User.email` = adresse, `emailVerified` = vrai, et l'adresse provisoire disparaît. Ensuite, le code par e-mail et Google ouvrent ce même compte (test). L'adresse provisoire n'est **jamais** affichée, et `EmailSender` refuse d'écrire à une adresse en `.invalid` (test).
- [ ] CA6 — **Pas de SMS** : si le numéro n'a pas WhatsApp ou si le code n'arrive pas, l'écran du code propose « Recevoir plutôt un code par e-mail ».
- [ ] CA7 — **Identité et session** : P1 garde l'identité du produit (`data-theme="brand"`), aucune mention des thèmes (décision 21) ; même session que 008 (60 jours glissants) ; un professionnel déjà connecté qui ouvre P1 va dans son espace, quel que soit le chemin.
- [ ] CA8 — **Erreurs** claires au vouvoiement, `fr` et `ar` : numéro vide, invalide, non marocain, code faux, expiré, trop d'essais, trop de demandes, envoi impossible, adresse prise.
- [ ] CA9 — Tests automatiques : intégration (rattachement, compte neuf, adresse prouvée puis connexion par e-mail et par Google dans le même compte, adresse prise sans code envoyé, adresse provisoire jamais écrite), Playwright Chromium et WebKit en `fr` et `ar`, téléphone et ordinateur (P1 e-mail ↔ WhatsApp ; P2 avec adresse), axe ; faux `WhatsAppClient` et faux `EmailSender` ; suite complète verte ; captures validées par le porteur (P1 en `fr` et `ar`, téléphone et ordinateur ; P2 « adresse » en matrice réduite).

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Identité du produit pour P1 ; trois thèmes pour P2
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : demande de code envoyée deux fois → un seul code
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes : numéro avec espaces et tirets, numéro étranger, adresse avec majuscules
- [x] Conditions d'usage réelles du `CLAUDE.md` : ordinateur + code sur le téléphone ; appli Android qui passe à WhatsApp et revient
- [x] Français et arabe (droite à gauche ; numéro, adresse et code de gauche à droite)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)

## Textes exacts
Fixés par le PO avant le développement (fr, ar, vouvoiement) ; arabe relu par un locuteur natif.

Fixés par le PO le 2026-12-19 (avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`). Règles d'écriture : celles de la fiche 027-a. **Arabe à faire relire par une personne de langue maternelle avant la fusion.**

**P1.** Repris du jeu commun `authCode.*` (fiche 027-a), sans copie : `useWhatsApp`, `useEmail`, `switchedToWhatsApp`, `switchedToEmail`, `phoneLabel`, `sendWhatsApp`, `sendEmail`, `title`, `sentToPhone`, `sentToEmail`, `hintWhatsApp`, `hintEmail`, `label`, `submit`, `signingIn`, `resend`, `resent`, `changePhone`, `changeEmail`, `notReceivedUseEmail`, et les erreurs `emptyPhone`, `emptyEmail`, `invalidEmail`, `emptyCode`, `wrongCode`, `expiredCode`, `tooManyAttempts`, `tooManyRequests`, `sendFailed`, `noWhatsApp`, `codesPausedUseEmail`. Erreurs de forme du numéro : `proProfile.error.invalidPhone` et `.notMoroccanMobile` (existants). P1 passe ainsi à `authCode.*` pour l'e-mail aussi ; les anciennes clés `proLogin.sendCode`, `.sending`, `.code.*`, `.codeLabel`, `.validate`, `.signingIn`, `.resend`, `.resent`, `.changeEmail`, `.emailLabel`, `.error.*` sont alors retirées (textes identiques, sauf `tooManyRequests` et `emptyCode`, voir 027-a).

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proLogin.phoneHint` *(sous le champ, préfixe « +212 » fixe)* | Un mobile marocain, qui commence par 06 ou 07. | رقم هاتف محمول مغربي يبدأ بـ 06 أو 07. | ☑ |

**P2, adresse e-mail (professionnel entré par WhatsApp).** Repris de `authCode.*` : `emailLabel`, `confirmEmailTitle`, `sentToEmail`, `hintEmail`, `checking`, `resend`, `resent`, `changeEmail`, et les erreurs `emptyEmail`, `invalidEmail`, `emailTaken` et celles du code. Le numéro prouvé s'affiche en lecture seule avec `proProfile.phoneVerified` (« Vérifié », fiche 040-a).

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proProfile.emailHint` | Elle sert à vous connecter. Vos clients ne la voient pas. | يُستعمل لتسجيل دخولكم. لا يراه زبائنكم. | ☑ |

Les clés `proLogin.useWhatsApp`, `.useEmail`, `.phoneLabel`, `.sendWhatsAppCode`, `.code.sentToPhone`, `.code.hintWhatsApp`, `.changePhone`, `.notReceived`, `.error.emptyPhone`, `.error.noWhatsApp`, `proProfile.emailLabel`, `.code.sentToEmail`, `.emailCode.title`, `.changeEmail` et `.error.emailTaken` des maquettes sont remplacées par leurs équivalents `authCode.*`.

## Hors périmètre
- SMS (décision 17.7) ; fusion de deux comptes.
- Changer d'adresse e-mail une fois prouvée (hors V1, ticket 034).
- Changer de numéro : 040-c.
- L'aide `proLogin.existingEmailHint` (inutile depuis la décision 34).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, architecte : sous-ticket créé au découpage de la fiche 040. Reprend les anciens CA1, CA2, CA4, CA7, CA9 et CA11 du ticket 040, mis à jour par les décisions 34 et 35 (compte neuf → adresse obligatoire et prouvée sur P2).
- 2026-12-19, PO (maquettes P1 et P2 ; avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`) : textes exacts fixés ci-dessus, avec le jeu commun `authCode.*` de la fiche 027-a ; P1 y passe entièrement (e-mail compris). Quand le plafond global est atteint, P1 propose l'e-mail (`codesPausedUseEmail`, S-072).

- 2026-12-19, architecte (maquettes de l'étape 9 ; avis `docs/revues/2026-12-19-maquettes-etape-9-architecte.md`) : confirmé, un numéro seulement **déclaré** tapé sur P1 crée un compte neuf et la preuve tranche (CA4). Écran du code et textes communs `authCode.*` de 027-a ; numéro sans WhatsApp : refus immédiat par 027-a, signalement après coup par 027-f (le lien e-mail du CA6 reste la sortie). Limites : celles de 027-a.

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
