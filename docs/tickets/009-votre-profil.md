# Ticket 009 — Votre profil : nom affiché et métier (écran P2)

- **Statut** : à faire
- **Taille** : M (S → M le 2026-12-15, architecte : numéro obligatoire, normalisation, unicité, migration, renvoi sur P2)
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 008, 032-b (l'écran s'affiche dans le thème du professionnel) ; identité visuelle validée ; maquette de l'écran P2 **reprise avec le numéro** et revalidée par le porteur (décision 34)
- **Besoins** : périmètre points 1 et 2 ; principe « pas de métier privilégié » ; décisions 34 et 35 ; architecture parties 5.2 (`User`, `Professional`), 7.2 (P2), 9.3 ; ADR 005 (complément 2)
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
- [ ] CA6 ter (décision 34, PO 2026-12-15) — **unicité** : un numéro déjà porté par un autre compte (prouvé ou seulement déclaré) est refusé avec `proProfile.error.phoneTaken`, sans dire à qui il appartient ; test. Le numéro saisi ici est **déclaré, pas prouvé** : il n'ouvre aucun compte tant qu'un code WhatsApp ne l'a pas prouvé (ticket 040-a). Il n'apparaît **nulle part** côté client (page du lien, aperçu de P2, rappels) ; test.
- [ ] CA6 quater (architecte, 2026-12-15) — **critères techniques du numéro** (ADR 005, complément 2) :
  - **Normalisation** : fonction pure `parseProMobile(input)` dans `packages/domain`, avec `libphonenumber-js/max` (déjà figé en 1.13.18 ; les métadonnées `max` sont **obligatoires** : avec celles par défaut, `getType()` renvoie le plus souvent `undefined`) et le pays par défaut `MA`. Elle enlève espaces, points, tirets et parenthèses, accepte `0…`, sans `0`, `+212…`, `00212…`, et n'accepte qu'un numéro du Maroc **valide** de type `MOBILE` ; aucune liste de préfixes écrite à la main. Résultat : `{ ok: true, e164 }` (`+2126XXXXXXXX` / `+2127XXXXXXXX`) ou une erreur `EMPTY` / `INVALID` / `NOT_MOROCCAN_MOBILE`, traduite en `proProfile.error.phoneRequired` / `.invalidPhone` / `.notMoroccanMobile`. Validation **côté serveur** (action serveur) : `libphonenumber-js/max` n'est pas envoyé au navigateur. Tests unitaires : formes valides (dont `0612345678`, `612345678`, `+212 6 12 34 56 78`, `00212-7.12.34.56.78`), fixe `05…`, numéro français `+33 6…`, trop court, trop long, lettres, vide, chiffres arabes orientaux (`٠٦…` : acceptés et convertis, ou refusés avec `invalidPhone` ; choix noté dans « Réalisation »).
  - **Stockage** : migration Prisma qui ajoute `Professional.declaredPhoneE164` (texte facultatif, **unique**) et, en SQL écrit à la main dans la même migration : `CHECK ("declaredPhoneE164" ~ '^\+212[67][0-9]{8}$')` ; sur `User` : `CHECK ("phoneNumber" IS NULL OR "phoneNumberVerified" IS TRUE)`, `CHECK ("phoneNumber" ~ '^\+[1-9][0-9]{7,14}$')`, `CHECK ("email" = lower(btrim("email")))` (précédé d'un `UPDATE` qui normalise les adresses existantes). Crochet Better Auth `databaseHooks.user.create.before` / `update.before` qui met l'adresse en minuscules sans espaces. Test d'intégration : les quatre contraintes existent et refusent une valeur fautive.
  - **Déclaré, jamais lu par la connexion** : le numéro de P2 est écrit **seulement** dans `Professional.declaredPhoneE164`, jamais dans `User.phoneNumber` (la connexion par code WhatsApp de Better Auth ouvrirait le compte à quiconque reçoit un code sur ce numéro). Test d'intégration : après P2, `User.phoneNumber` reste vide.
  - **Unicité** : avant d'enregistrer, refus (`proProfile.error.phoneTaken`) si le numéro est `User.phoneNumber` d'un **autre** `User` ou `declaredPhoneE164` d'un **autre** professionnel ; la contrainte d'unicité attrape la course entre deux enregistrements simultanés et donne le même message (jamais d'erreur technique). Le professionnel qui renvoie P2 avec son propre numéro n'est pas refusé. Tests d'intégration des quatre cas.
  - **Renvoi sur P2** : la décision « P2 ou espace » passe par la fonction pure `getProOnboardingStep` de `packages/domain` (entrées `hasProfessional`, `hasProvenEmail`, `hasProvenPhone`, `hasDeclaredPhone`, `isPhoneProofRequired` ; ici `isPhoneProofRequired` est toujours faux), appelée par la garde commune des pages `/pro/…` (CA6). Tests unitaires de la table de décision complète (elle servira telle quelle à 040-a).
  - **Journaux** : numéro toujours masqué (`+2126••••12`), jamais en entier, ni dans les erreurs.
  - **Jeu de démonstration** : `pnpm db:seed` donne aux trois professionnels les numéros **déclarés** `+212600000001`, `+212600000002`, `+212600000003` (jamais prouvés) ; leurs pages et leurs rappels n'en montrent rien.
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
Arabe : pluriel poli, mots du Maroc, chiffres occidentaux ; **à faire relire par un locuteur natif** avant la publication publique (ne bloque pas ce ticket). Titre de l'onglet : `{proProfile.title} · Rendo`, selon la règle des autres pages de l'espace (pas de clé à part). « +212 » n'est pas un texte à traduire.

| Clé | Texte | Relu PO |
|---|---|---|
| `proSetup.step` (commune aux trois écrans de mise en route, P2 à P4) | fr : « Étape {current} sur {total} : {name} » ; ar : « الخطوة {current} من {total}: {name} » ({current} et {total} en chiffres occidentaux, aussi en arabe) | ☑ (2026-12-15) |
| `proSetup.stepName.profile` | fr : « votre profil » ; ar : « ملفكم الشخصي » | ☑ (2026-12-15) |
| `proProfile.title` | fr : « Votre profil » ; ar : « ملفكم الشخصي » | ☑ (2026-12-15) |
| `proProfile.nameLabel` | fr : « Votre nom » ; ar : « اسمكم » | ☑ (2026-12-15) |
| `proProfile.nameHint` | fr : « Votre nom, ou celui de votre activité. » ; ar : « اسمكم أو اسم نشاطكم. » | ☑ (2026-12-15) |
| `proProfile.professionLabel` | fr : « Votre métier » ; ar : « مهنتكم » (suivi de `common.optional`, dans l'étiquette) | ☑ (2026-12-15) |
| `common.optional` (nouvelle clé commune) | fr : « (facultatif) » ; ar : « (اختياري) » | ☑ (2026-12-15) |
| `proProfile.professionHint` | fr : « Par exemple : professeure de piano, coach sportif, traductrice. » ; ar : « مثلًا: أستاذة بيانو، مدرب رياضي، مترجمة. » | ☑ (2026-12-15) |
| `proProfile.counter` | fr : « {n} caractères sur {max} » ; ar : « عدد الأحرف: {n} من {max} » | ☑ (2026-12-15) |
| `proProfile.preview.title` | fr : « Ce que verront vos clients » ; ar : « ما سيراه زبائنكم » | ☑ (2026-12-15) |
| `proProfile.preview.note` | fr : « L'aperçu suit ce que vous tapez. » ; ar : « تتغير المعاينة حسب ما تكتبونه. » | ☑ (2026-12-15) |
| `proProfile.continue` | fr : « Continuer » ; ar : « متابعة » | ☑ (2026-12-15) |
| `common.saving` (existante, réutilisée) | fr : « Enregistrement… » ; ar : « جارٍ الحفظ… » | ☑ (2026-12-15) |
| `proProfile.error.nameRequired` | fr : « Indiquez le nom que verront vos clients. » ; ar : « أدخلوا الاسم الذي سيراه زبائنكم. » | ☑ (2026-12-15) |
| `proProfile.error.nameTooShort` | fr : « Votre nom doit compter au moins {min} caractères. » ; ar : « يجب أن يتكون اسمكم من حرفين على الأقل. » (l'arabe écrit « deux » en toutes lettres : à reprendre si {min} change) | ☑ (2026-12-15) |
| `proProfile.error.nameTooLong` | fr : « Votre nom doit compter {max} caractères au plus. » ; ar : « يجب ألا يتجاوز اسمكم {max} حرفًا. » | ☑ (2026-12-15) |
| `proProfile.error.professionTooLong` | fr : « Votre métier doit compter {max} caractères au plus. » ; ar : « يجب ألا تتجاوز مهنتكم {max} حرفًا. » | ☑ (2026-12-15) |
| `proProfile.error.saveFailed` | fr : « Votre profil n'a pas pu être enregistré. Réessayez dans un instant. » ; ar : « تعذّر حفظ ملفكم الشخصي. أعيدوا المحاولة بعد قليل. » | ☑ (2026-12-15) |
| `common.offline` (existante, réutilisée) | fr : « Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez. » ; ar : « يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة. » | ☑ (2026-12-15) |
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
- 2026-12-15, chef de projet (revue + QA du ticket 033) : ajouter aux mots refusés comme lien de professionnel : `ar`, `langue`, `robots.txt`, `sitemap.xml`, tout ce qui commence par `opengraph-image`, `pro`, `rdv`, `visio`, `mes-rendez-vous`, `api`, `exemples`, `_next`, `favicon.ico`.
- 2026-12-14, PO : métier **facultatif**, texte libre [P] ; s'il est vide, C1 et l'aperçu du lien n'affichent que le nom (S-009).
- 2026-12-15, PO (décision 34 du porteur ; avis `docs/revues/2026-12-15-decision-34-identifiants-po.md`) : le **numéro WhatsApp** du professionnel est demandé **ici, sur P2**, obligatoire, et non sur P1 (même page pour l'inscription et le retour) ni sur un écran à part (la mise en route resterait à 3 étapes) [P] ; il sert seulement à se connecter, jamais montré aux clients [P] ; mobiles marocains seulement (S-028, question 2 au porteur) ; unicité (S-027). Il est **déclaré sans code** dans ce ticket : WhatsApp n'envoie pas encore de code ; il sera prouvé par un code WhatsApp au ticket 040, avant l'ouverture au public (question 1 au porteur, proposition par défaut). D'où CA6, CA6 bis, CA6 ter et les textes ci-dessus. Le ticket 008 ne change pas.
- 2026-12-15, PO : conséquences pour l'équipe — la **maquette P2 est à reprendre** par le designer (troisième champ, séparé visuellement de ce que voient les clients ; l'aperçu « Ce que verront vos clients » ne montre pas le numéro ; partie 8 de la maquette P1 : chronométrage à refaire) et à **revalider par le porteur avant ce ticket** ; taille probablement **S → M** et modèle de données (numéro déclaré ou prouvé) à confirmer par l'architecte ; le jeu de démonstration donne un numéro fictif à chaque professionnel.

- 2026-12-15, architecte (décisions 34 et 35 ; ADR 005, complément 2) : **taille confirmée M** (champ et textes, fonction de normalisation et ses tests, migration avec contraintes, unicité, garde de renvoi sur P2, jeu de démonstration). Modèle de données : numéro **déclaré** dans `Professional.declaredPhoneE164`, jamais dans `User.phoneNumber` ; critères techniques en CA6 quater. Le numéro déclaré est **ignoré par la connexion** : 008 et 013 ne le lisent pas, et la connexion par WhatsApp (027-a, 040-b) ne lit que `User.phoneNumber`. Rien à prouver ici : la preuve arrive en 040-a, derrière l'interrupteur `PRO_WHATSAPP_LOGIN_VISIBLE`.
- 2026-12-15, PO (textes et longueurs, à partir de la maquette P2 version 2) : textes de la table « Textes exacts » fixés ; tous reprennent la maquette sauf les écarts ci-dessous.
  - **Longueurs (CA3)** [P], celles de la maquette : **nom 2 à 60 caractères**, obligatoire ; **métier 0 à 80 caractères**, facultatif. Avant de compter et d'enregistrer : espaces retirés au début et à la fin, suites d'espaces ramenées à une seule, retours à la ligne et caractères de contrôle retirés ; un nom fait seulement d'espaces = vide (`nameRequired`). On compte comme `maxlength` du navigateur (longueur JavaScript), à l'identique côté navigateur et côté serveur : un nom avec emoji tient donc en un peu moins de 60 signes visibles, sans conséquence. Le serveur refait toujours les vérifications (`nameTooShort`, `nameTooLong`, `professionTooLong` ne s'affichent en pratique que si le navigateur est contourné). Tests aux bornes : 1, 2, 60, 61 pour le nom ; 0, 80, 81 pour le métier.
  - **Ordre des messages du nom** : vide → `nameRequired` ; 1 caractère → `nameTooShort` ; plus de 60 → `nameTooLong`. Le métier n'a qu'un message (`professionTooLong`).
  - **Écart 1, titre arabe** : « ملفكم الشخصي » (« votre profil personnel ») au lieu de « ملفكم » : seul, « ملف » se lit d'abord « dossier, fichier » ; c'est aussi le titre déjà en place sur la page provisoire (`proSpace.profile.title`). Même mot dans l'étape et dans `saveFailed`. La page provisoire du ticket 008 (`proSpace.profile.title`, `proSpace.profile.placeholder`) est remplacée par P2 : ses clés sont retirées, pas gardées en double.
  - **Écart 2, compteur arabe** : « عدد الأحرف: {n} من {max} » au lieu de « {n} من {max} حرفًا » : la tournure évite l'accord du nom avec le nombre (règle des pluriels arabes), donc reste juste quelle que soit la limite.
  - **Écart 3, étape** : la maquette écrivait `proSetup.step` + `proSetup.step.profile` ; une clé ne peut pas être à la fois un texte et un groupe. Retenu : `proSetup.step` avec trois paramètres, et `proSetup.stepName.profile` ; les tickets de P3 et P4 ajouteront `proSetup.stepName.<écran>`.
  - **Écart 4, exemple de métier en arabe** : « مثلًا: » au lieu de « مثال: » (« par exemple » plutôt que « exemple »). Les trois exemples restent ceux de la maquette : trois domaines différents (musique, sport, langues), féminin et masculin mêlés, aucun métier mis en avant, aucune liste.
  - **Nouvelles clés** (absentes de la maquette) : `nameTooShort`, `nameTooLong`, `professionTooLong`, et `common.optional` (clé commune, réutilisable sur d'autres écrans). Réutilisées telles quelles : `common.saving`, `common.offline`. `proProfile.error.saveFailed` est gardée plutôt que `common.error.generic` : elle dit précisément ce qui a échoué (la saisie reste dans les champs, maquette 3f).
  - **Aperçu avec un nom vide** (ordinateur, arrivée par code e-mail) : la carte affiche `proProfile.nameLabel` (« Votre nom ») en gris, sans pastille d'initiales ; pas de clé de plus.
  - **Chiffres arabes orientaux dans le numéro** (choix laissé en CA6 quater) : **acceptés et convertis** (« ٠٦١٢٣٤٥٦٧٨ » → `+212612345678`) [P], comme le code collé du ticket 008.
  - **Points de la maquette (partie 12) confirmés** : `autocomplete="tel-national"` (cohérent avec « +212 » affiché devant) ; remise en groupes du numéro à la sortie du champ, gardée.
- 2026-12-15, architecte : la normalisation est **propre au professionnel** (mobiles marocains seulement) ; le numéro du client (ticket 015) garde sa propre règle (marocain ou étranger, fixe accepté s'il a WhatsApp), dans une fonction voisine de `packages/domain` qui peut partager le nettoyage de la saisie.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
