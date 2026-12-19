# Ticket 040-a — Le numéro du professionnel est prouvé par un code WhatsApp (P2)

- **Statut** : à faire
- **Taille** : M
- **Étape** : 9 — Le compte client et la connexion du professionnel par WhatsApp
- **Ticket parent** : 040
- **Dépendances** : 009 (numéro déclaré, `parseProMobile`, `getProOnboardingStep`), 027-a (envoi et vérification du code WhatsApp, compteurs par numéro), 027-d (`attachProvenPhone`) ; maquette du **second temps de P2** (code WhatsApp) validée par le porteur ; textes fixés par le PO
- **Besoins** : décisions 34 et 35.1 ; avis du PO, règles R0, R6, R14, R15 ; architecture parties 5.2, 7.2 (P2), 9.3 ; ADR 005 (complément 2)
- **Recette PO** : requise (textes visibles, règle « la preuve l'emporte »)
- **Branche** : `feature/040-a-preuve-numero-p2`

## Besoin (porteur)
« Le numéro du professionnel est demandé dès maintenant sur l'écran « Votre profil » (P2), sans code ; il est vérifié par un code WhatsApp à l'étape 9, avant l'ouverture au public. Tant qu'il n'est pas vérifié, il ne sert pas à se connecter. » (décision 35.1)

## Objectif
Interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE` allumé : sur P2, après « Continuer », le professionnel reçoit un code sur WhatsApp au numéro saisi et le tape sur le même écran ; son numéro devient prouvé et sert dès lors à se connecter. Un compte qui n'a qu'un numéro déclaré est renvoyé une fois sur P2 pour le prouver.

## Critères d'acceptation
- [ ] CA1 — **Interrupteur** : faux → P2 exactement comme au ticket 009 (test) ; vrai → CA2 à CA7. `getProOnboardingStep` reçoit `isPhoneProofRequired` = valeur de l'interrupteur ; prêt = profil + adresse prouvée + numéro prouvé.
- [ ] CA2 — **Second temps de P2** (maquette) : « Continuer » valide le nom, le métier et le numéro (`parseProMobile`), puis appelle `attachProvenPhone` : si le numéro est **prouvé** par un autre `User` → `proProfile.error.phoneTaken`, **aucun code envoyé** (test) ; sinon, un code part sur WhatsApp et l'écran passe à l'étape du code (un seul champ, 6 chiffres, 5 minutes, 3 essais, collage accepté, « Recevoir un nouveau code », « Modifier le numéro »). Le nom et le métier sont enregistrés dès le premier « Continuer » (le `slug` aussi), pour ne rien perdre si le professionnel quitte l'écran.
- [ ] CA3 — **Preuve** : à la réussite, `User.phoneNumber` = numéro, `phoneNumberVerified` = vrai, `Professional.declaredPhoneE164` effacé, dans la même action ; puis suite du parcours (P3 pour une inscription, sinon l'écran demandé au départ). Refus de Better Auth après le code (`PHONE_NUMBER_EXIST`, course entre deux personnes) → `proProfile.error.phoneTaken`, rien n'est modifié (test).
- [ ] CA4 — **La preuve l'emporte** (R14) : un numéro seulement **déclaré** par un autre professionnel ne bloque pas ; après la preuve, la déclaration de l'autre est effacée (crochet de 027-a), et cet autre professionnel est renvoyé sur P2 à sa prochaine page (test d'intégration avec deux professionnels).
- [ ] CA5 — **Comptes qui n'ont qu'un numéro déclaré** (créés avant l'interrupteur, en local ou en recette) : toute page `/pro/…` mène à P2, numéro prérempli depuis `declaredPhoneE164`, modifiable avant l'envoi ; une seule preuve, puis retour à la page demandée (test).
- [ ] CA6 — **Numéro déjà prouvé** : P2 l'affiche en lecture seule, de gauche à droite (présentation selon la maquette) ; pas de nouveau code ; le changement passe par les Réglages (040-c).
- [ ] CA7 — **Limitation de débit** (outil du ticket 008, compteurs de 027-a **communs** à C6, P1, P2 et Réglages pour un même numéro) : 3 codes par numéro par 15 minutes et 10 par 24 h ; 10 codes par adresse IP par heure ; **plafond global** de 300 codes `WA_AUTH` par 24 h, ajouté ici (au-delà : refus avec « réessayez plus tard » et ligne d'alerte dans les journaux). Valeurs confirmées ou corrigées dans « Décisions ». Le contrôle « déjà pris » passe aussi par la limitation (pour ne pas servir à deviner les numéros des autres).
- [ ] CA8 — **Comptage** : chaque envoi compte un `UsageEvent` `WA_AUTH` avec `professionalId` (test).
- [ ] CA9 — **Pas de SMS** : aucun envoi ni repli par SMS ; un envoi refusé par Meta donne le message d'erreur d'envoi, jamais un code technique.
- [ ] CA10 — **Erreurs** claires au vouvoiement, `fr` et `ar` : code faux, expiré, trop d'essais, trop de demandes, envoi impossible, numéro pris (avant et après le code).
- [ ] CA11 — **Journaux** : numéro toujours masqué (`+2126••••12`).
- [ ] CA12 — Tests automatiques : unitaires (`getProOnboardingStep` avec `isPhoneProofRequired` vrai), intégration (preuve, refus sans code, course, « la preuve l'emporte », compte à numéro déclaré, compteurs, plafond global, **un code reçu sur un numéro déclaré par un autre ne donne aucun accès à son compte**), Playwright Chromium et WebKit en `fr` et `ar`, téléphone et ordinateur, axe ; faux `WhatsAppClient`, aucun appel réseau ; suite complète verte ; captures (6, trois thèmes) validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : « Continuer » appuyé deux fois → un seul code
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes : numéro avec espaces et tirets, numéro collé avec `+212` et `0`
- [x] Conditions d'usage réelles du `CLAUDE.md` : professionnel sur ordinateur, code reçu sur son téléphone ; professionnel dans l'appli Android, qui passe à WhatsApp et revient
- [x] Français et arabe (droite à gauche ; numéro et code de gauche à droite)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)

## Textes exacts
Fixés par le PO avant le développement (fr, ar, vouvoiement) ; arabe relu par un locuteur natif.

Fixés par le PO le 2026-12-19 (avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`). Règles d'écriture : celles de la fiche 027-a. **Arabe à faire relire par une personne de langue maternelle avant la fusion.**

Repris du jeu commun `authCode.*` (fiche 027-a), sans copie : `confirmPhoneTitle` (« Confirmez votre numéro »), `sentToPhone`, `hintWhatsApp`, `label`, `submit`, `checking`, `resend`, `resent`, `changePhone`, `notReceivedCheckPhone` (après un premier nouveau code ; **pas** de repli par e-mail ici), et les erreurs `wrongCode`, `expiredCode`, `tooManyAttempts`, `tooManyRequests`, `sendFailed`, `noWhatsAppNoAlt`, `codesPaused`. Numéro pris, **avant comme après le code** : `proProfile.error.phoneTaken` (existant, même texte que `authCode.error.phoneTaken`) ; pas de message à part pour la course après le code (`phoneTakenMeanwhile` abandonné). Champ du numéro et ses erreurs de forme : `proProfile.phoneLabel`, `.error.phoneRequired`, `.error.invalidPhone`, `.error.notMoroccanMobile` (existants, ticket 009).

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proProfile.phoneHintCode` *(remplace `phoneHint` quand l'interrupteur est vrai)* | Il sert à vous connecter. Vos clients ne le voient pas. Nous y enverrons un code sur WhatsApp. | يُستعمل لتسجيل دخولكم. لا يراه زبائنكم. سنرسل إليه رمزًا على واتساب. | ☑ |
| `proProfile.phoneVerified` *(étiquette à côté du numéro prouvé)* | Vérifié | تم التحقق منه | ☑ |
| `proProfile.phoneProven` *(numéro prouvé, lecture seule)* | Pour en changer : Réglages, puis « Connexion par WhatsApp ». | لتغييره: الإعدادات، ثم «الدخول عبر واتساب». | ☑ |
| `proProfile.proveOnce` *(compte à numéro seulement déclaré, renvoyé une fois sur P2)* | Confirmez votre numéro WhatsApp avec un code. Cela ne se fait qu'une fois. | أكّدوا رقمكم على واتساب برمز. يتم ذلك مرة واحدة فقط. | ☑ |

Les clés `proProfile.code.sentToPhone`, `.code.hint`, `.code.changePhone` prévues au découpage sont remplacées par `authCode.sentToPhone`, `.hintWhatsApp`, `.changePhone`. Le message WhatsApp est le modèle `code_connexion` (S-067, fiches 027-a et 027-z).

Si l'architecte retient l'idée du point 3.3 de l'avis (laisser continuer un professionnel neuf quand le plafond global est atteint), texte à utiliser à la place de `codesPaused` sur P2 : `proProfile.codesPausedContinue` — « L'envoi des codes WhatsApp est suspendu pour le moment. Continuez : nous vous demanderons ce code plus tard. » / « إرسال رموز واتساب متوقف حاليًا. تابعوا، وسنطلب منكم هذا الرمز لاحقًا. »

## Hors périmètre
- Entrer par WhatsApp sur P1, prouver l'adresse sur P2 : 040-b.
- Changer de numéro : 040-c.
- Fusion de deux comptes.
- Numéros étrangers pour le professionnel (décision 35.2).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-15, architecte : sous-ticket créé au découpage de la fiche 040 (ADR 005, complément 2). Reprend les anciens CA3, CA6 et une partie du CA8 du ticket 040.

- 2026-12-19, PO (maquette P2 ; avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`) : textes exacts fixés ci-dessus. `phoneTakenMeanwhile` abandonné (course presque impossible ; le texte proposé révélait l'action d'une autre personne) : même message que le refus avant le code. `codesPaused` sans délai promis (S-072). Question à l'architecte : sur P2, un professionnel neuf bloqué par le plafond global peut-il continuer avec un numéro déclaré, prouvé plus tard par le mécanisme du CA5 ? Point signalé : un client qui devient professionnel avec une autre adresse (ADR 005, complément 2, point 4) n'a pas de chemin simple (avis, partie 3.6).

- 2026-12-15, architecte (ticket 010) : sur P2 rouvert par `?depuis=creneaux`, un numéro déjà prouvé (`hasProvenPhone`) ne peut pas être remplacé sans nouvelle preuve : le champ s'affiche en lecture seule, ou le changement passe par `attachProvenPhone`. Test.

- 2026-12-19, architecte (maquettes de l'étape 9 ; avis `docs/revues/2026-12-19-maquettes-etape-9-architecte.md`, parties 5 et 7) :
  1. **Nom et métier enregistrés avant le code (CA2) : validé.** Le premier « Continuer » enregistre nom, métier et `slug` par `saveProfessionalProfile` (`apps/web/src/pro-profile/profile-services.ts`), puis appelle `attachProvenPhone`. **Interrupteur allumé, il n'écrit pas `declaredPhoneE164`** (son unicité ferait refuser un numéro seulement déclaré par un autre, contraire au CA4) : le numéro n'est écrit qu'à la preuve, dans `User.phoneNumber`. `getProOnboardingStep` garde l'espace fermé tant que le numéro n'est pas prouvé.
  2. **CA7 corrigé** : les limites et le plafond général sont écrits au **027-a** et repris ici sans changement : par numéro 3 / 15 min et 10 / 24 h ; par adresse IP **10 / 15 min et 50 / 24 h** (au lieu de 10 par heure) ; **plafond général 50 codes / 24 h** (réglage `WA_AUTH_DAILY_CAP`, au lieu de 300 : la limite de Meta est de 250 destinataires par 24 h, partagée avec les rappels).
  3. « 3 essais » remis à zéro au nouveau code : oui, comme P1 (test au 027-a).
  4. Écran du code : composant et textes communs `authCode.*` de 027-a.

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
