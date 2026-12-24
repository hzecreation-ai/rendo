# Ticket 040-y — Connexion WhatsApp du professionnel : retouches et tests, interrupteur allumé

- **Statut** : terminé, PR #126
- **Taille** : S
- **Étape** : 9 — Le compte client et la connexion du professionnel par WhatsApp
- **Ticket parent** : 040
- **Dépendances** : aucune
- **Besoins** : décisions 33, 34 et 35 ; recettes PO du 040-b et du 040-c (19/12/2026)
- **Recette PO** : requise (sur captures)
- **Branche** : `feature/040-y-retouches-connexion-whatsapp-pro`

## Besoin (porteur)
« Oui, à l'étape 9 » (décision 33). Les réserves de la recette PO se corrigent sans attendre les comptes Meta.

## Objectif
Les trois retouches demandées par le PO sont faites et les parcours P1, P2 et P9 sont couverts avec l'interrupteur allumé. Le 040-z n'aura plus qu'à allumer, essayer et chronométrer.

## Périmètre
Anciens CA6, CA7 et CA8 du 040-z, et la partie « tests » de son CA5. La valeur par défaut de `PRO_WHATSAPP_LOGIN_VISIBLE` reste **fausse**.

## Fichiers concernés
- `apps/web/src/auth-code/whatsapp-code-form.tsx` (champ du numéro, commun à P1, C6, C7 et P9) et `apps/web/src/app/(app)/pro/(espace)/reglages/whatsapp/whatsapp-login-panel.tsx`
- `apps/web/src/app/(app)/pro/(espace)/profil/profile-form.tsx` : `groupMoroccanMobileInput` déjà appelé à la sortie du champ du numéro (modèle à suivre) ; aide `emailHint` du mode adresse ; `apps/web/src/components/ui/text-field.tsx` seulement si l'icône ne peut pas passer par `hint`
- P9 `reglages/page.tsx`, P11 `reglages/compte/page.tsx`, `tab-bar-height.tsx` (même espace professionnel)
- `docs/design/maquettes/p1-connexion-whatsapp.md`, partie 6
- `e2e/tests/reglages-whatsapp.spec.ts`, `connexion-whatsapp-pro.spec.ts`, `preuve-du-numero.spec.ts`

## Critères d'acceptation
- [x] CA1 : dans « Connexion par WhatsApp », le nouveau numéro est regroupé par paires à la sortie du champ, comme sur P2. Les numéros étrangers de C6 et C7 ne sont pas modifiés : le regroupement ne s'applique qu'avec le préfixe « +212 » fixe (`phonePrefix`), donc aussi sur P1, qui partage ce composant.
- [x] CA2 : sur téléphone, à 320 px et avec la police à 200 %, la ligne « Connexion par WhatsApp » de P9 et la carte « Pour vous connecter » de P11 se lisent en entier en faisant défiler, sans rester sous la barre du bas. Si c'est déjà le cas, un test le prouve et aucun code ne change.
- [x] CA3 : sur P2, pour un professionnel entré par WhatsApp, l'aide de l'adresse (`proProfile.emailHint`) porte la même icône « œil barré » (`EyeOffIcon`, `aria-hidden`) que l'aide du numéro. L'aide reste reliée au champ.
- [x] CA4 : la partie 6 de la maquette `p1-connexion-whatsapp.md` dit que « +212 » est caché au lecteur d'écran, l'étiquette et l'aide `proLogin.phoneHint` suffisant. Documentation seulement.
- [x] CA5 : tests `@pro-whatsapp-on` pour les trois parcours : P2 (preuve du numéro), P1 (entrée par WhatsApp puis adresse), P9 (changement de numéro) ; compléter les specs existantes, sans les recopier.
- [x] CA6 : `pnpm check` et `pnpm test:e2e` verts ; captures validées par le porteur.

## Tests attendus
Bout en bout de la saisie groupée, y compris l'envoi du numéro groupé au serveur ; contrôle géométrique du dernier élément au-dessus de la barre du bas (`enlargeText`) ; axe sur P2 et le sous-écran ; règles de `docs/tests.md`, partie 1.2.

## Sécurité
Le regroupement est un confort d'affichage : le serveur continue de normaliser et de contrôler le numéro. Aucune règle de preuve ne change.

## Changement visible
**Oui** : captures à valider par le porteur (P2 et « Connexion par WhatsApp », trois thèmes répartis, `fr` et `ar`). Rien ne se voit en recette tant que l'interrupteur est éteint.

## Travail en parallèle
- Compatible avec 027-x (C1, C3, C4, C6), à une réserve près : `whatsapp-code-form.tsx` sert aussi à C6. 027-x n'a pas à le modifier ; s'il le fait, le second fusionné reprend `develop`.
- Pas en même temps qu'un autre ticket sur P2, P9 ou P11.
- Ne pas modifier les serveurs de `e2e/playwright.config.ts` : c'est le travail du 029-a.

## Conditions de vérification
- [x] Dans les trois thèmes (A, B, C) : P2, sous-écran, P9, P11
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent (fait aux sous-tickets)
- [ ] États vide, chargement, erreur (fait aux sous-tickets)
- [x] Valeurs extrêmes : numéro incomplet ou collé avec des espaces
- [ ] Conditions d'usage réelles du `CLAUDE.md` : au 040-z
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran : icône décorative muette

## Textes exacts
Aucun nouveau texte.

## Hors périmètre
- Allumer l'interrupteur, essai réel, chronométrage (040-z).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte : ticket tiré du 040-z au tri `docs/revues/2026-12-24-tri-code-sans-comptes-architecte.md`. Correspondance : CA1 et CA2 = ancien CA6 ; CA3 = CA7 ; CA4 = CA8 ; CA5 = partie « tests » du CA5.

## Réalisation (développeur, 24/12/2026)
- **CA1** : dans `WhatsAppCodeFormView`, la branche à préfixe (`phonePrefix`) appelle `groupMoroccanMobileInput` à la sortie du champ, comme P2. P1 et « Connexion par WhatsApp » en profitent ; la branche sans préfixe (C6, C7) ne change pas.
- **CA2** : déjà respecté, **aucun code changé** ; prouvé par un test (320 et 360 px, police normale et 200 %, `fr` et `ar`). Sous 21 em de large, donc à 320 px, P9 n'a pas de barre d'onglets : le cas à 360 px, police normale, est celui où elle est fixée.
- **CA3** : `hint` de `FieldFrame` accepte un `ReactNode` (type seulement, rendu inchangé pour les autres champs) ; P2 y passe l'icône et le texte.
- **CA4** : partie 6 de la maquette corrigée.
- **CA5** : specs existantes complétées pour les trois parcours.
- **CA6** : `pnpm check` vert ; e2e liés au ticket verts sur les 4 navigateurs (360 réussis, 12 sautés, sauts prévus par les specs). Suite e2e complète : en CI. Captures : à valider par le porteur.

### Fichiers modifiés
- `apps/web/src/auth-code/whatsapp-code-form.tsx`, `apps/web/src/components/ui/text-field.tsx`, `apps/web/src/app/(app)/pro/(espace)/profil/profile-form.tsx`
- `e2e/tests/reglages-whatsapp.spec.ts`, `connexion-whatsapp-pro.spec.ts`, `preuve-du-numero.spec.ts`, `captures-040y.spec.ts` (nouveau)
- `docs/design/maquettes/p1-connexion-whatsapp.md`, `docs/tests.md` (7.70)

### Comment tester
`pnpm --filter @rdv/web build:e2e`, puis `E2E_SKIP_BUILD=1 pnpm --filter @rdv/e2e exec playwright test reglages-whatsapp connexion-whatsapp-pro preuve-du-numero`. À la main : `PRO_WHATSAPP_LOGIN_VISIBLE=true`, taper « 0612345678 » puis quitter le champ.

### Points d'attention pour la revue
- À 360 px et 200 %, le numéro ne tient pas en entier dans le champ (il défile dedans). C'était déjà le cas avant, sur P2 comme sur P1 et P9 ; hors périmètre, à trancher par le designer.
- À 360 px en français, l'icône fait passer l'aide de l'adresse sur deux lignes (« pas. » seul sur la seconde), comme les autres aides longues.
- Envoi par la touche Entrée : le champ n'est pas quitté, le numéro part tel que tapé et le serveur le normalise (comme P2).
- Non vérifié sur appareil réel, ni avec un lecteur d'écran réel.

## Revue + QA (24/12/2026)

**Verdict : vert.** Aucun défaut dans le code du ticket. Restent pour CA6 : la CI complète et la validation des captures par le porteur.

### Suite
- `pnpm lint`, `pnpm typecheck`, `pnpm format:check` : verts.
- `@rdv/web` : 1 348 tests réussis, mais 8 fichiers d'intégration arrêtés à la préparation de leur base (délai de 10 s, lancés en même temps que lint et types). Tous les tests d'intégration rejoués avec 2 processus : 18 fichiers, 188 tests, verts. `pro-mobile` (domaine) : 13 verts.
- E2e `reglages-whatsapp`, `connexion-whatsapp-pro`, `preuve-du-numero` et `compte-client-email`, 4 navigateurs : 276 réussis, 8 échecs sur 284. Les 8 sont sur WebKit téléphone, presque tous sur un délai dépassé en attendant la page suivante, le poste étant chargé. Rejoués seuls, 3 fois chacun : 24 réussis sur 24. Non rejoués sur `develop` ; à surveiller en CI.
- **Non lancés ici** : le reste de `pnpm test` et la suite e2e complète (CI de la PR).

### Critères d'acceptation
- CA1 : ✅ le regroupement est dans la seule branche `phonePrefix`, employée par P1 et P9 ; C6 et C7 n'en ont pas et restent inchangés (e2e). Le numéro groupé part au serveur et le code arrive au bon numéro ; de même par Entrée, sans quitter le champ. Collage et correction au milieu : rien ne bouge pendant la frappe.
- CA2 : ✅ tests à 320 et 360 px, police normale et 200 %, `fr` et `ar` ; aucun code changé.
- CA3 : ✅ icône `aria-hidden`, description accessible du champ = l'aide seule ; planches `fr` et `ar`.
- CA4 : ✅ relu, conforme au code.
- CA5 : ✅ les trois parcours, dans les specs existantes.
- CA6 : captures validées par le porteur le 2026-12-24 ; la CI complète est celle de la PR #126.

### Conditions de vérification
Trois thèmes, 200 %, 320 et 360 px, ordinateur, `fr` et `ar` : ✅ (tests et planches). Hors ligne, vide, chargement : non touchés par le ticket.

### Revue de code
Bloquant, important : aucun.
Mineur :
- Le test « C6 inchangé » pouvait passer avant que les scripts de la page soient prêts, donc sans rien prouver. **Corrigé** (`waitForHydratedField`).
- C7 n'était couvert par aucun test. **Corrigé.**
- Numéro coupé dans le champ à 360 px et 200 % : antérieur au ticket, BUG-033.

### Tests ajoutés par la QA (commit séparé)
- `reglages-whatsapp` : vrai collage au clavier, chiffre ajouté au milieu (position du curseur), envoi par Entrée.
- `compte-client-email` : C7, aucun numéro modifié à la sortie du champ.

### Contre-épreuve
Mutation temporaire de `whatsapp-code-form.tsx` (regroupement pendant la frappe, et aussi dans la branche sans préfixe) : les 3 tests (C6, C7, collage) échouent sur les 4 navigateurs, 12 sur 12. Annulée, `git diff` du code vide, site reconstruit, 12 sur 12 verts.

### Non vérifié
Appareil réel, TalkBack et VoiceOver ; remplissage automatique du navigateur.

## Recette PO (24/12/2026)

**Verdict : accepté avec une réserve**, non bloquante. Recette **sur dossier** : cette fiche, la maquette P1, les tests de `reglages-whatsapp.spec.ts` (lus, non lancés) et les six planches avant/après (`fr` et `ar` ; téléphone 360 px, 360 px à 200 %, ordinateur). **Non vérifié sur l'appareil de test.** Faite avant que la revue + QA soit écrite : si elle change le rendu, le PO relit ce point.

### Réserves des recettes 040-b et 040-c
- **Numéro regroupé par paires** (040-c, défaut c) : **levée**. « 6 17 69 38 48 » au lieu de « 0614648229 » dans « Connexion par WhatsApp », et aussi sur P1. De gauche à droite en arabe.
- **Icône « œil barré » sous l'adresse, P2** (040-b, réserve 1) : **levée**. Même icône et même place que sous le numéro, du bon côté en arabe.
- **Maquette P1, partie 6** (040-b, réserve 2) : **levée**. « +212 » y est dit caché au lecteur d'écran.
- **P9 et P11 lisibles au-dessus de la barre du bas** (040-c, défaut b) : **levée sur dossier**, d'après le test (320 et 360 px, police normale et 200 %, `fr` et `ar`) ; les planches ne montrent pas ces deux écrans. Le contrôle sur le téléphone reste au 040-z.
- La réserve 3 du 040-b (Google) relève du 013, pas de ce ticket.

Aucun texte ne change.

### Les deux points à juger
1. **« pas. » seul sur la deuxième ligne** (360 px, français) : **accepté**. La phrase se lit en entier et garde son sens ; d'autres aides passent déjà à la ligne ainsi (« traductrice. »). Le texte n'est pas raccourci pour une seule largeur d'écran.
2. **Numéro coupé dans le champ à 360 px et 200 %** : **accepté pour ce ticket, à corriger ensuite**. Le défaut existait avant, sur P1, P2 et « Connexion par WhatsApp ». Mais les espaces prennent de la place : sur P1, on voit environ 6 chiffres au lieu de 8, alors que le regroupement sert à relire son numéro. C'est aussi contraire à la règle « utilisable à 200 % sans texte coupé » (`principes.md`, partie 4). Pas bloquant : le numéro s'affiche en entier à l'étape du code, et un numéro faux ne peut pas être prouvé.

### Réserve
- **Bug à créer** (taille S, designer puis développeur) : à 360 px et 200 %, le numéro complet doit être visible dans le champ sur P1, P2 et « Connexion par WhatsApp », par exemple avec « +212 » au-dessus du champ quand la place manque. Vérifier aussi 320 px, ainsi que C2, C6 et C7. À corriger **avant d'allumer `PRO_WHATSAPP_LOGIN_VISIBLE`** (040-z).

Captures à valider par le porteur (CA6).

## PR

PR #126. Captures validées par le porteur le 2026-12-24 (« oui je valide »). Le BUG-033 reste à corriger avant le 040-z.
