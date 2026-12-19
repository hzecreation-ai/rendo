# Ticket 040-c — Le professionnel change de numéro WhatsApp (Réglages)

- **Statut** : en cours
- **Taille** : S
- **Étape** : 9 — Le compte client et la connexion du professionnel par WhatsApp
- **Ticket parent** : 040
- **Dépendances** : 040-a ; 020 (écran Réglages P9) ; 027-d (`attachProvenPhone`) ; maquette du sous-écran « Connexion par WhatsApp » validée par le porteur ; textes fixés par le PO
- **Besoins** : décision 34 ; avis du PO, règle R17 ; architecture parties 5.2, 7.2 (P9) ; ADR 005 (complément 2)
- **Recette PO** : requise (textes visibles)
- **Branche** : `feature/040-c-changer-de-numero`

## Besoin (porteur)
« email et tel uniques » (décision 34). Le PO : « le professionnel change son numéro depuis les Réglages, avec un code sur le nouveau numéro » (R17).

## Objectif
Interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé : une entrée « Connexion par WhatsApp » des Réglages montre le numéro prouvé et permet d'en changer, avec un code reçu sur le nouveau numéro.

## Critères d'acceptation
- [ ] CA1 — **Interrupteur** : faux → l'entrée est absente de P9 et la route refuse (test) ; vrai → CA2 à CA4.
- [ ] CA2 — **Sous-écran** (thème du professionnel) : numéro actuel masqué au milieu (`+212 6•• •• •• 12`), une action « Changer de numéro » ; saisie (`parseProMobile`), puis code sur le **nouveau** numéro, puis « Continuer », par `attachProvenPhone` (session exigée).
- [ ] CA3 — **Effets** : `User.phoneNumber` remplacé ; l'ancien numéro n'ouvre plus le compte, le nouveau l'ouvre (test) ; si ce `User` a aussi des fiches client, celles de l'ancien numéro sont détachées et celles du nouveau reliées (crochet de 027-a, test) ; une déclaration identique d'un autre professionnel est effacée (« la preuve l'emporte »).
- [ ] CA4 — **Refus** : nouveau numéro prouvé par un autre compte → `…phoneTaken`, aucun code envoyé, rien n'est modifié ; même numéro que l'actuel → message clair, aucun code. Erreurs du code, limitation de débit et comptage `WA_AUTH` : comme 040-a.
- [ ] CA4 bis — **Carte « Pour vous connecter » de P11** (recette PO du 034, 18/12/2026) : si le numéro n'est pas encore prouvé, la carte le montre avec la mention « pas encore vérifié » et l’action pour le vérifier ; une fois prouvé, la mention disparaît (textes à fixer par le PO avec ce ticket).
- [ ] CA5 — Tests automatiques : intégration (changement, ancien numéro refusé à la connexion, fiches client détachées et reliées, refus), Playwright Chromium et WebKit en `fr` et `ar`, axe ; suite complète verte ; captures (6, trois thèmes) validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` : nouveau téléphone, ancien numéro perdu (il entre par e-mail, puis change de numéro)
- [x] Français et arabe (droite à gauche ; numéro de gauche à droite)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)

## Textes exacts
Fixés par le PO le 2026-12-19 (avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`). Règles d'écriture : celles de la fiche 027-a. **Arabe à faire relire par une personne de langue maternelle avant la fusion.**

Repris du jeu commun `authCode.*` (fiche 027-a), sans copie : `sendWhatsApp`, `sentToPhone`, `hintWhatsApp`, `label`, `submit`, `checking`, `resend`, `resent`, `changePhone`, `notReceivedCheckPhone`, et les erreurs `wrongCode`, `expiredCode`, `tooManyAttempts`, `tooManyRequests`, `sendFailed`, `noWhatsAppNoAlt`, `codesPaused`, `phoneTaken`. Erreurs de forme : `proProfile.error.phoneRequired`, `.invalidPhone`, `.notMoroccanMobile` (existants). Flèche de retour : `proSettings.backLabel` (existant, « Retour aux réglages »).

**Numéro en entier** sur la ligne de P9, dans le sous-écran et sur P11 (S-071 ; remplace « masqué » du CA2) : c'est la donnée du professionnel, sur son propre écran, et beaucoup ont deux cartes SIM. Le masquage reste pour les journaux.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proSettings.whatsAppLogin.title` *(ligne de P9 et titre du sous-écran)* | Connexion par WhatsApp | الدخول عبر واتساب | ☑ |
| `proSettings.whatsAppLogin.pageTitle` *(onglet)* | Connexion par WhatsApp · Rendo | الدخول عبر واتساب · روندو | ☑ |
| `proSettings.whatsAppLogin.intro` | Vous pouvez vous connecter avec un code reçu sur ce numéro. Vos clients ne le voient pas. | يمكنكم الدخول برمز يصلكم على هذا الرقم. لا يراه زبائنكم. | ☑ |
| `proSettings.whatsAppLogin.current` | Numéro actuel | الرقم الحالي | ☑ |
| `proSettings.whatsAppLogin.change` *(bouton à contour)* | Changer de numéro | تغيير الرقم | ☑ |
| `proSettings.whatsAppLogin.newLabel` | Votre nouveau numéro WhatsApp | رقمكم الجديد على واتساب | ☑ |
| `proSettings.whatsAppLogin.newHint` | Un mobile marocain, qui commence par 06 ou 07. Nous y enverrons un code. | رقم هاتف محمول مغربي يبدأ بـ 06 أو 07. سنرسل إليه رمزًا. | ☑ |
| `proSettings.whatsAppLogin.keep` | Garder mon numéro | الإبقاء على رقمي | ☑ |
| `proSettings.whatsAppLogin.codeTitle` *(troisième temps)* | Confirmez votre nouveau numéro | أكّدوا رقمكم الجديد | ☑ |
| `proSettings.whatsAppLogin.changed` *(retour à P9, `role="status"`)* | Votre numéro est changé. Utilisez désormais le nouveau pour vous connecter. | تم تغيير رقمكم. استعملوا الرقم الجديد للدخول من الآن. | ☑ |
| `proSettings.whatsAppLogin.error.samePhone` | C'est déjà votre numéro actuel. Indiquez le nouveau. | هذا هو رقمكم الحالي. أدخلوا الرقم الجديد. | ☑ |
| `proAccount.login.change` *(lien sur la carte « Pour vous connecter » de P11)* | Changer | تغيير | ☑ |
| `proAccount.login.changeLabel` *(lu)* | Changer de numéro WhatsApp | تغيير رقم واتساب | ☑ |
| `proAccount.login.unverified` *(CA4 bis, sans bouton)* | Pas encore vérifié | لم يتم التحقق منه بعد | ☑ |

La clé `proSettings.whatsAppLogin.entry` prévue au découpage est inutile (`title` sert à la ligne et au titre) ; `valueLabel` (« numéro finissant par… ») aussi, puisque le numéro est affiché en entier. `proSettings.whatsAppLogin.error.phoneTaken` devient `authCode.error.phoneTaken`.

## Hors périmètre
- Retirer son numéro sans en mettre un autre (le numéro est obligatoire).
- Changer d'adresse e-mail (hors V1, ticket 034).
- Changement de numéro du client (limite acceptée en V1, ADR 005).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, architecte : sous-ticket créé au découpage de la fiche 040. Reprend l'ancien CA5 du ticket 040, sans « relier » (décision 34 : le numéro est donné et prouvé à la création du compte).
- 2026-12-19, PO (maquette P9 ; avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`, partie 3.4) : le numéro du professionnel est affiché **en entier** sur P9, dans le sous-écran et sur P11 (S-071) ; cela remplace « masqué au milieu » du CA2 et la proposition de la maquette (planches 1a, 2a, 5a à retoucher par le designer après la validation du porteur). CA4 bis : « Pas encore vérifié » sans bouton, comme la maquette (en production, un numéro non vérifié est renvoyé sur P2 avant d'arriver ici). Textes exacts fixés ci-dessus.

- 2026-12-19, architecte (maquettes de l'étape 9) : adresse **`/pro/reglages/whatsapp`** confirmée (`pro/(espace)/reglages/whatsapp/`, constante `PRO_WHATSAPP_LOGIN_PATH` dans `apps/web/src/auth/paths.ts`) ; ligne de P9 et lien « Changer » de P11 par `ProgressLink` ; l'ancien numéro reste valable jusqu'au bon code sur le nouveau (`verify` avec `updatePhoneNumber`) ; les sessions ouvertes ne sont pas fermées. Écran du code commun de 027-a.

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
