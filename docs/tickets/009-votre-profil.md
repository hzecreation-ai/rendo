# Ticket 009 — Votre profil : nom affiché et métier (écran P2)

- **Statut** : en revue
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
- [x] CA1 : écran P2 conforme à la maquette : **trois champs** (nom, métier, numéro WhatsApp ; décision 34), une action principale « Continuer ».
- [x] CA2 : nom affiché obligatoire ; métier en texte libre, facultatif ou obligatoire selon le PO ; aucun choix de métier dans une liste, aucune règle qui dépend du métier.
- [x] CA3 : saisie en alphabet arabe et latin acceptée ; longueurs maximales fixées et testées.
- [x] CA4 : `slug` créé automatiquement, unique, en lettres latines minuscules, chiffres et tirets ; un nom sans lettre latine (écrit en arabe) reçoit un `slug` court généré ; collision → suffixe ; mots réservés refusés, au moins : `pro`, `ar`, `fr`, `en`, `connexion`, `rdv`, `visio`, `api`, `mes-rendez-vous`, `confidentialite`, `suppression-compte`, `langue`, `exemples`, et tout nom de dossier technique du site (liste complète tenue à un seul endroit, architecture partie 7.0). Règle testée.
- [x] CA5 : fuseau du professionnel = `Africa/Casablanca` par défaut ; langue = langue de l'interface au moment de l'inscription ; thème = `CLAY` (A « Argile ») par défaut, sans question posée (décision 19.2).
- [x] CA6 : un professionnel qui a déjà un profil **complet (nom et numéro)** et revient sur P2 est redirigé vers l'agenda ; un professionnel sans numéro (compte créé avant ce ticket, ou mise en route interrompue) qui ouvre n'importe quelle page de son espace est renvoyé sur P2, nom déjà rempli s'il existe (décision 34).
- [x] CA6 bis (décision 34, PO 2026-12-15) — **numéro WhatsApp obligatoire** : troisième champ de P2, sous le nom et le métier, avec l'aide `proProfile.phoneHint` ; mobiles marocains seulement (S-028) : formes `06…`, `07…`, `6…`, `7…`, `+212 6…`, `00212 6…`, avec espaces, points ou tirets acceptées, enregistrées au format international ; fixe (`05…`), numéro étranger, trop court ou avec des lettres → message d'erreur sous le champ, saisie gardée ; préfixe `+212` affiché, numéro toujours de gauche à droite (aussi en arabe). La normalisation (prévue au ticket 040, CA2) est faite ici et réutilisée par 040. Tests unitaires des formes valides et refusées.
- [x] CA6 ter (décision 34, PO 2026-12-15) — **unicité** : un numéro déjà porté par un autre compte (prouvé ou seulement déclaré) est refusé avec `proProfile.error.phoneTaken`, sans dire à qui il appartient ; test. Le numéro saisi ici est **déclaré, pas prouvé** : il n'ouvre aucun compte tant qu'un code WhatsApp ne l'a pas prouvé (ticket 040-a). Il n'apparaît **nulle part** côté client (page du lien, aperçu de P2, rappels) ; test.
- [x] CA6 quater (architecte, 2026-12-15) — **critères techniques du numéro** (ADR 005, complément 2) :
  - **Normalisation** : fonction pure `parseProMobile(input)` dans `packages/domain`, avec `libphonenumber-js/max` (déjà figé en 1.13.18 ; les métadonnées `max` sont **obligatoires** : avec celles par défaut, `getType()` renvoie le plus souvent `undefined`) et le pays par défaut `MA`. Elle enlève espaces, points, tirets et parenthèses, accepte `0…`, sans `0`, `+212…`, `00212…`, et n'accepte qu'un numéro du Maroc de forme 06/07 à 10 chiffres (voir décision du 2026-12-15). Résultat : `{ ok: true, e164 }` (`+2126XXXXXXXX` / `+2127XXXXXXXX`) ou une erreur `EMPTY` / `INVALID` / `NOT_MOROCCAN_MOBILE`, traduite en `proProfile.error.phoneRequired` / `.invalidPhone` / `.notMoroccanMobile`. Validation **côté serveur** (action serveur) : `libphonenumber-js/max` n'est pas envoyé au navigateur. Tests unitaires : formes valides (dont `0612345678`, `612345678`, `+212 6 12 34 56 78`, `00212-7.12.34.56.78`), fixe `05…`, numéro français `+33 6…`, trop court, trop long, lettres, vide, chiffres arabes orientaux (`٠٦…` : acceptés et convertis, ou refusés avec `invalidPhone` ; choix noté dans « Réalisation »).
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
- 2026-12-15, architecte (question du développeur) : la règle "valide de type MOBILE selon libphonenumber-js/max" est remplacée par une règle de forme : tout numéro marocain à 10 chiffres qui commence par 06 ou 07 (`^\+212[67][0-9]{8}# Ticket 009 — Votre profil : nom affiché et métier (écran P2)

- **Statut** : en revue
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
- [x] CA1 : écran P2 conforme à la maquette : **trois champs** (nom, métier, numéro WhatsApp ; décision 34), une action principale « Continuer ».
- [x] CA2 : nom affiché obligatoire ; métier en texte libre, facultatif ou obligatoire selon le PO ; aucun choix de métier dans une liste, aucune règle qui dépend du métier.
- [x] CA3 : saisie en alphabet arabe et latin acceptée ; longueurs maximales fixées et testées.
- [x] CA4 : `slug` créé automatiquement, unique, en lettres latines minuscules, chiffres et tirets ; un nom sans lettre latine (écrit en arabe) reçoit un `slug` court généré ; collision → suffixe ; mots réservés refusés, au moins : `pro`, `ar`, `fr`, `en`, `connexion`, `rdv`, `visio`, `api`, `mes-rendez-vous`, `confidentialite`, `suppression-compte`, `langue`, `exemples`, et tout nom de dossier technique du site (liste complète tenue à un seul endroit, architecture partie 7.0). Règle testée.
- [x] CA5 : fuseau du professionnel = `Africa/Casablanca` par défaut ; langue = langue de l'interface au moment de l'inscription ; thème = `CLAY` (A « Argile ») par défaut, sans question posée (décision 19.2).
- [x] CA6 : un professionnel qui a déjà un profil **complet (nom et numéro)** et revient sur P2 est redirigé vers l'agenda ; un professionnel sans numéro (compte créé avant ce ticket, ou mise en route interrompue) qui ouvre n'importe quelle page de son espace est renvoyé sur P2, nom déjà rempli s'il existe (décision 34).
- [x] CA6 bis (décision 34, PO 2026-12-15) — **numéro WhatsApp obligatoire** : troisième champ de P2, sous le nom et le métier, avec l'aide `proProfile.phoneHint` ; mobiles marocains seulement (S-028) : formes `06…`, `07…`, `6…`, `7…`, `+212 6…`, `00212 6…`, avec espaces, points ou tirets acceptées, enregistrées au format international ; fixe (`05…`), numéro étranger, trop court ou avec des lettres → message d'erreur sous le champ, saisie gardée ; préfixe `+212` affiché, numéro toujours de gauche à droite (aussi en arabe). La normalisation (prévue au ticket 040, CA2) est faite ici et réutilisée par 040. Tests unitaires des formes valides et refusées.
- [x] CA6 ter (décision 34, PO 2026-12-15) — **unicité** : un numéro déjà porté par un autre compte (prouvé ou seulement déclaré) est refusé avec `proProfile.error.phoneTaken`, sans dire à qui il appartient ; test. Le numéro saisi ici est **déclaré, pas prouvé** : il n'ouvre aucun compte tant qu'un code WhatsApp ne l'a pas prouvé (ticket 040-a). Il n'apparaît **nulle part** côté client (page du lien, aperçu de P2, rappels) ; test.
- [x] CA6 quater (architecte, 2026-12-15) — **critères techniques du numéro** (ADR 005, complément 2) :
  - **Normalisation** : fonction pure `parseProMobile(input)` dans `packages/domain`, avec `libphonenumber-js/max` (déjà figé en 1.13.18 ; les métadonnées `max` sont **obligatoires** : avec celles par défaut, `getType()` renvoie le plus souvent `undefined`) et le pays par défaut `MA`. Elle enlève espaces, points, tirets et parenthèses, accepte `0…`, sans `0`, `+212…`, `00212…`, et n'accepte qu'un numéro du Maroc de forme 06/07 à 10 chiffres (voir décision du 2026-12-15). Résultat : `{ ok: true, e164 }` (`+2126XXXXXXXX` / `+2127XXXXXXXX`) ou une erreur `EMPTY` / `INVALID` / `NOT_MOROCCAN_MOBILE`, traduite en `proProfile.error.phoneRequired` / `.invalidPhone` / `.notMoroccanMobile`. Validation **côté serveur** (action serveur) : `libphonenumber-js/max` n'est pas envoyé au navigateur. Tests unitaires : formes valides (dont `0612345678`, `612345678`, `+212 6 12 34 56 78`, `00212-7.12.34.56.78`), fixe `05…`, numéro français `+33 6…`, trop court, trop long, lettres, vide, chiffres arabes orientaux (`٠٦…` : acceptés et convertis, ou refusés avec `invalidPhone` ; choix noté dans « Réalisation »).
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
). Raison : la bibliothèque refuse les blocs 06/07 non encore attribués (0683, 0685, 0686, 0729, 0732 à 0739, 074x, 0756 à 0759, 079x) et prendrait du retard sur chaque nouveau bloc de l'ANRT (752, 753, 784, 785 attribués en 2025). La preuve du numéro reste le code WhatsApp de l'étape 9.
- 2026-12-15, architecte : la normalisation est **propre au professionnel** (mobiles marocains seulement) ; le numéro du client (ticket 015) garde sa propre règle (marocain ou étranger, fixe accepté s'il a WhatsApp), dans une fonction voisine de `packages/domain` qui peut partager le nettoyage de la saisie.

## Réalisation (développeur, 15/12/2026)

### Ce qui a été fait
- **Écran P2** (`/pro/profil`) conforme à la maquette version 2 : bandeau de mise en route « Étape 1 sur 3 : votre profil » (barre décorative), titre (focus à l'arrivée), introduction, nom, métier « (facultatif) », trait, numéro WhatsApp avec « +212 » fixe (caché au lecteur d'écran, toujours à gauche, numéro de gauche à droite), aide avec l'œil barré, une action « Continuer ». Sur ordinateur, aperçu « Ce que verront vos clients » (pastille d'initiales, nom, métier ; jamais le numéro ; nom vide → « Votre nom » en gris, sans pastille). Compteur à 10 caractères de la limite. Numéro remis en groupes à la sortie du champ. États : erreurs sous les champs (erreur puis aide, à l'écran et dans `aria-describedby`), focus dans le premier champ en erreur, « Enregistrement… » (champs en lecture seule, double appui sans effet), `saveFailed` en encadré, hors ligne (rien ne part), sans JavaScript (le serveur renvoie la page).
- **Vérifications** : avant l'envoi (aucune requête) pour le nom, le métier et le numéro vide ; le serveur refait tout. Le numéro n'est analysé que sur le serveur.
- **Domaine** (`packages/domain/src/professional/`) : `profile.ts` (nettoyage des textes, longueurs 2–60 / 0–80, ordre des messages, initiales), `pro-mobile.ts` (`parseProMobile`, règle de forme 06/07 à 10 chiffres, sans bibliothèque ; `libphonenumber-js` retirée de `@rdv/domain`), `phone-input.ts` (nettoyage de la saisie, remise en groupes, masque des journaux), `onboarding.ts` (`getProOnboardingStep`, table complète testée), `slug.ts` (mots réservés, création du lien, suffixes, lien court tiré au hasard). **Une seule liste de mots réservés** : `RESERVED_SLUGS` + `RESERVED_SLUG_PREFIXES` dans `slug.ts` ; un test de `apps/web` (`reserved-slugs.test.ts`) échoue si une page de premier niveau du site n'y est pas.
- **Chiffres arabes orientaux** dans le numéro : acceptés et convertis (choix du PO). « +212 06… » est aussi accepté (le 0 après l'indicatif est retiré).
- **Base** : migration `20261215140000_declared_phone_and_identifier_checks` (colonne `Professional.declaredPhoneE164` unique ; quatre `CHECK` écrites à la main, précédées de l'`UPDATE` qui normalise les adresses). Fonctions `findProAccountByUserId`, `isPhoneTakenByAnotherAccount`, `saveProfessionalProfile` (`packages/db/src/pro-account.ts`), erreur `PhoneTakenError`. Le numéro est écrit **seulement** dans `declaredPhoneE164`. La lecture publique `findProfessionalBySlug` ne renvoie plus `declaredPhoneE164` (type `PublicProfessional`).
- **Better Auth** : crochets `databaseHooks.user.create.before` / `update.before` (adresse en minuscules sans espaces).
- **Garde commune** (`apps/web/src/server/pro-guard.ts`) : `requireReadyPro` (agenda et futurs écrans) et `requireProfileStep` (P2) ; P1 utilise la même règle (`auth/paths.ts`, `onboardingStepOf`). Compte et profil lus en une seule requête par page, partagée avec le thème de la mise en page.
- **Mises en page** : `(espace)/layout.tsx` ne pose plus que le thème ; l'en-tête avec « Se déconnecter » est passé dans le groupe `(espace)/(menu)/` (l'agenda y a été déplacé, même adresse `/pro`) ; les écrans de mise en route ont leur bandeau (`setup-header.tsx`).
- **Textes** : espaces `proProfile` et `proSetup` (textes exacts du ticket), `common.optional` ; clés provisoires `proSpace.profile.*` retirées.
- **Jeu de démonstration** : numéros déclarés `+212600000001` à `+212600000003`, jamais prouvés ; la page `[slug]` n'affiche plus de ligne vide quand le métier est vide.

### Fichiers modifiés
- Domaine : `packages/domain/src/professional/{slug,profile,pro-mobile,phone-input,onboarding}.ts` et leurs tests, `packages/domain/src/text/western-digits.ts`, `packages/domain/src/index.ts`, `packages/domain/package.json` (`sideEffects: false`).
- Base : `packages/db/prisma/schema.prisma`, migration ci-dessus, `packages/db/src/{pro-account,errors,public-lookups,demo-data,index}.ts`, tests `pro-account.int.test.ts`, `demo-data.int.test.ts`, `index.test.ts`, `cascade.int.test.ts` (son numéro de compte est maintenant vérifié, exigé par la nouvelle contrainte).
- Web : `app/(app)/pro/(espace)/{layout,setup-header,sign-out-button}.tsx`, `(menu)/{layout,page}.tsx`, `profil/{page,profile-form}.tsx`, `profil/actions.ts`, `app/(app)/[slug]/page.tsx`, `auth/{auth,paths}.ts`, `server/{pro-guard,request-professional}.ts`, `pro-profile/{profile-flow,profile-services,counter-template}.ts`, `components/ui/{text-field,icons}.tsx` ; tests `pro-profile/*.test.ts`, `auth/paths.test.ts`, `reserved-slugs.test.ts`, `auth/auth*.test.ts`.
- Textes : `packages/i18n/src/messages/{fr,ar}/{proProfile,proSetup,proSpace,common}.json`, `messages/index.ts`.
- E2E : `e2e/tests/votre-profil.spec.ts` (nouveau), `captures-009.spec.ts` (nouveau, sur demande), `helpers/database.ts` (profil créé avec un numéro déclaré, ou sans), `pro-connexion.spec.ts`.

### Comment tester
- `pnpm check` puis `E2E_PORT=3152 pnpm test:e2e` : tout vert le 15/12/2026 (unitaires et intégration : 55 + 36 + 238 + 8 + 113 + 169 = 619 tests ; domaine couvert à 100 % ; e2e : 626 réussis, 218 sautés — captures et cas propres à un format).
- À la main : `pnpm dev`, se connecter sur `/pro/connexion`, remplir P2. Essayer `0661234567`, `+212 6 61 23 45 67`, `٠٦١٢٣٤٥٦٧٨` (acceptés), `05 22 12 34 56` et `+33 6 12 34 56 78` (refusés), `06 00 00 00 01` (déjà utilisé, jeu de démonstration).
- Captures (non versionnées) : `docs/captures/009/` — P2 en A, B, C × téléphone et ordinateur ; A en arabe × téléphone et ordinateur ; erreurs du numéro (vides, incomplet, fixe, déjà utilisé) ; 320 px à 200 % en Nuit et safran, fr et ar. Commande en tête de `captures-009.spec.ts`.

### Points d'attention pour la revue
- **Écran après P2** : P3 n'existe pas encore ; « Continuer » ouvre l'agenda provisoire (`PRO_AFTER_PROFILE_PATH` dans `auth/paths.ts`, à changer au ticket 010). Le focus sur le titre de P3 (maquette, point 16) est donc à vérifier au ticket 010.
- **« Se déconnecter » sur P2** : la maquette n'a pas de menu ; le lien provisoire est gardé au bout du bandeau, sinon on ne pourrait pas changer de compte avant d'avoir fini la mise en route (et les tests de 008 s'en servent). À trancher par le designer si besoin.
- **Barre du bas sur téléphone** : la règle « fixée si l'écran fait au moins 30 em » est calculée en JavaScript avec la vraie taille du texte (une requête `@media` en `em` ignore la police agrandie) ; sans JavaScript, la barre n'est jamais fixée.
- **Ordre erreur puis aide** dans `TextField` (composant commun) : changé pour P2 (maquette, partie 7) ; il vaut aussi pour P1. L'étiquette de `TextField` accepte maintenant un contenu riche (« (facultatif) »).
- **Mots réservés** ajoutés à la liste du ticket et du chef de projet : `hors-ligne`, `aide`, `admin`, `rendo`, `www`, `icon`, `static`, `public`, `assets`, `manifest.webmanifest`, `sw.js`, et les débuts `twitter-image`, `apple-icon`, `icon-`. L'architecture (partie 7.0) renvoie encore « au ticket 009 » : à faire pointer par l'architecte vers `packages/domain/src/professional/slug.ts`.
- **Préfixes mobiles** : règle de forme (tout 06/07 à 10 chiffres), voir la décision de l'architecte du 2026-12-15 dans « Décisions ». Les tests tirent leurs numéros au hasard en 061….
- **Longueur** : un numéro marocain de 9 chiffres utiles exactement (10 avec le 0) ; moins ou plus → `invalidPhone` (la bibliothèque jugeait « 0612 345 67 » possible).
- **Journaux** : en cas d'échec, seuls le nom de l'erreur et le numéro masqué (`+2126••••67`) sont écrits, jamais le message d'erreur de la base (une contrainte `CHECK` y recopie la ligne refusée).
- **Non vérifié** : sur le téléphone Android du porteur (numéro proposé par Chrome avec `tel-national`, police système au maximum, mode sombre forcé) et sur iPhone ; textes arabes non relus par un locuteur natif ; captures pas encore validées par le porteur (CA7).

### Suites de la revue + QA (développeur, 15/12/2026)
- **Point bloquant 1 (réseau lent)** : les champs de P2 ne sont plus pilotés par React (`defaultValue`, comme P1). Ce qui est tapé avant le chargement des scripts est gardé ; l'aperçu et le compteur sont lus dans les champs (à l'arrivée et à chaque frappe) ; la remise en groupes écrit directement dans le champ ; après une réponse du serveur, les champs sont remis à neuf avec les valeurs renvoyées. Le reproducteur « réseau lent… » de `votre-profil.spec.ts` est activé. **Point à relire** : à l'arrivée des scripts, le titre ne prend plus le focus si le professionnel tape déjà dans un champ (sinon sa frappe était coupée, le clavier du téléphone se refermait, et la sortie du champ remettait le numéro en groupes). Le reproducteur a donc été adapté : il attend que React ait pris la main sur le champ, vérifie le nom et le numéro gardés tels quels et le focus resté dans le numéro, puis la remise en groupes à la sortie du champ. Il passe sur les 4 formats.
- **Vérifications** : `pnpm check` vert (55, 36, 239 avec 100 % de couverture, 8, 114, 169) ; `E2E_PORT=3152 pnpm test:e2e` : 634 réussis, 218 sautés, 0 échec ; captures de P2 refaites (14, `docs/captures/009/`, non versionnées).
- **Remise en groupes** : `groupMoroccanMobileInput` (déplacée dans `pro-mobile.ts`) passe par `parseProMobile` : seul un numéro que le serveur acceptera est regroupé, toute autre saisie reste telle quelle (tests unitaires et e2e).
- **Migration** : avant l'`UPDATE` des adresses, un bloc SQL cherche les comptes dont l'adresse est identique à la casse ou aux espaces près ; s'il en trouve, la migration s'arrête avec le message « Migration du ticket 009 arrêtée : plusieurs comptes ont la même adresse e-mail… » et la liste des adresses, pour choisir à la main le compte à garder (aucune fusion automatique). Test d'intégration (dans une transaction annulée). La migration a été modifiée sur place : elle n'est encore appliquée sur aucune base partagée (branche pas fusionnée) ; une base locale qui l'aurait déjà appliquée verra un écart de somme de contrôle avec `pnpm db:migrate`.

## Revue + QA (15/12/2026)

**Verdict : rouge** (un bloquant). Le serveur, la base, la règle du lien, la garde et les textes sont justes et bien testés ; mais sur réseau lent, ce que le professionnel tape avant le chargement des scripts est **effacé** à ce moment-là (nom, métier, numéro). C'est la cause du seul échec de la suite e2e.

### Suite complète
- `pnpm install --frozen-lockfile`, `pnpm check` : vert. Unitaires et intégration : 55 + 36 (i18n) + 238 (domaine) + 8 + 113 (db) + 169 (web) = 619 réussis, 0 échec.
- `E2E_PORT=3162 pnpm test:e2e`, 1ʳᵉ fois : 629 réussis, **1 échec**, 218 sautés — `[webkit-desktop] 320 px, police à 200 %, Nuit et safran, arabe` : le numéro rempli avait disparu, l'écran affichait `phoneRequired`. Rejoué seul 6 × 4 formats : 24/24 vert (le test n'existe pas sur `develop`). Cause trouvée : voir bloquant 1.
- 2ᵉ fois, après l'ajout du reproducteur désactivé : 630 réussis, 0 échec, 222 sautés (218 + les 4 formats du reproducteur).

### Critères d'acceptation
- CA1 : ✅ trois champs, une action, trait avant le numéro, « +212 » caché au lecteur d'écran — e2e et lecture.
- CA2 : ✅ métier texte libre facultatif, aucune liste, aucune règle selon le métier — lecture, `profile-flow.test.ts`.
- CA3 : ✅ bornes 1/2/60/61 et 0/80/81, arabe et latin, emoji — unitaires et e2e.
- CA4 : ✅ une seule liste (`slug.ts`), tous les mots du ticket et du chef de projet, collision `-2`/`-3`, nom arabe → lien court au hasard, mot réservé sauté — unitaires, intégration, `reserved-slugs.test.ts` (contre-épreuve faite).
- CA5 : ✅ Casablanca, `CLAY`, langue de l'interface — `pro-account.int.test.ts`.
- CA6 : ✅ seule page de l'espace aujourd'hui (`/pro`) gardée par `requireReadyPro`, P2 par `requireProfileStep`, P1 par la même règle ; profil sans numéro renvoyé sur P2 avec son nom, lien inchangé — unitaires et e2e.
- CA6 bis : ✅ formes acceptées et refusées, saisie gardée après erreur du serveur, « +212 » à gauche et numéro LTR en arabe — unitaires et e2e. Préfixes 06/07 refusés par la bibliothèque : non tranché ici (examiné par l'architecte).
- CA6 ter : ✅ quatre cas d'unicité et la course (intégration) ; numéro absent de la page du lien (`omit`, contre-épreuve faite) et de l'aperçu (e2e) ; aucun rappel n'existe encore.
- CA6 quater : ✅ `parseProMobile` avec `/max` et `MA` ; migration avec l'`UPDATE` puis les quatre `CHECK` (présence et refus testés) ; crochets Better Auth ; `User.phoneNumber` vide après P2 ; `getProOnboardingStep` table complète ; journaux masqués sans message de la base ; jeu de démonstration `+21260000000N`, jamais prouvés. Bibliothèque absente du navigateur : grep de `.next/static` (0 fichier) et test e2e (contre-épreuve faite).
- CA7 : ❌ suite pas fiable tant que le bloquant 1 reste (le test 320 px échoue quand la machine est chargée) ; captures non validées par le porteur.
- Textes : ✅ 52 textes (26 clés × fr/ar) comparés par script au tableau « Textes exacts » : 0 écart. Clés `proSpace.profile.*` retirées.

### Conditions de vérification
- Trois thèmes × fr/ar avec axe, avec et sans erreurs : ✅ (e2e) ; police à 200 % à 320 px (Nuit et safran, arabe) : ✅ ; clavier seul : ✅ ; sans JavaScript : ✅ ; hors ligne : ✅ ; **réseau lent : ❌** (bloquant 1) ; téléphone et ordinateur : ✅ (4 formats Playwright). Thème sombre : sans objet (`color-scheme: light`).

### Revue de code
Bloquant :
1. `apps/web/src/app/(app)/pro/(espace)/profil/profile-form.tsx` — les trois champs sont **contrôlés** (`value` + `useState`) : à l'hydratation, React remet leur valeur à celle du serveur (vide), et efface ce que le professionnel a tapé pendant le chargement des scripts. Reproduit sur les 4 formats (scripts retardés de 2,5 s : nom et numéro vides ensuite). P1 n'a pas le défaut (champs non contrôlés, même essai : saisie gardée). Le réseau lent est une condition du ticket et du `CLAUDE.md`. Correction proposée : champs non contrôlés (`defaultValue`, comme P1), l'état de React ne servant qu'à l'aperçu et au compteur (lu dans `onChange`, et une fois au montage depuis le DOM) ; la remise en groupes écrit directement dans le champ. Reproducteur prêt : `votre-profil.spec.ts`, « réseau lent : ce qui est tapé avant le chargement des scripts n'est pas effacé », en `test.fixme` — retirer `fixme`.

Important :
- (aucun)

Mineur :
- `packages/db/src/pro-account.ts` — la course entre un numéro **prouvé** (`User.phoneNumber`) et le même numéro **déclaré** au même instant n'est attrapée par aucune contrainte (deux tables). Sans effet aujourd'hui (rien n'écrit `User.phoneNumber`) ; à traiter en 040-a (verrou ou vérification dans la même transaction).
- Migration : l'`UPDATE` qui met les adresses en minuscules échouerait si deux comptes avaient la même adresse à la casse près (contrainte d'unicité). Aucune base publique n'existe encore ; à savoir si la recette Render en contient.
- `packages/domain/package.json` — `sideEffects: false` n'est pas ce qui garde la bibliothèque hors du navigateur (contre-épreuve : sans lui, `.next/static` reste propre) ; c'est une précaution, à laisser. La vraie garde est le test e2e.
- `groupMoroccanMobileInput` remet en groupes toute saisie de forme `0[67]` + 8 chiffres, même un numéro que le serveur refusera (0683…) ; la maquette (point 9) dit « un numéro invalide n'est pas modifié ». Sans conséquence (le message d'erreur s'affiche) ; à voir avec la décision de l'architecte sur les préfixes.
- Changements hors périmètre annoncés : groupe `(menu)` (adresse `/pro` inchangée, e2e de 008 et 032-b verts) ; ordre erreur puis aide de `TextField` (P1 : e2e de 008 verts, `aria-describedby` dans l'ordre affiché) ; `cascade.int.test.ts` (numéro rendu vérifié et sur 8 chiffres, exigé par les nouvelles contraintes : juste). Aucune régression trouvée.

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA
- `votre-profil.spec.ts`, « réseau lent : ce qui est tapé avant le chargement des scripts n'est pas effacé » (désactivé, `test.fixme`, échoue sur les 4 formats avec le code actuel).
- `docs/tests.md`, partie 7.6 (T9-01 à T9-13).

### Contre-épreuves
- `"langue"` retiré de `RESERVED_SLUGS` → `reserved-slugs.test.ts` échoue ; annulé.
- `omit: { declaredPhoneE164: true }` retiré de `findProfessionalBySlug` → `pro-account.int.test.ts` « la page du lien ne reçoit jamais le numéro déclaré » échoue ; annulé.
- `parseProMobile` importé et appelé dans `profile-form.tsx` → métadonnées dans `.next/static`, le test e2e « aucune métadonnée de libphonenumber-js » échoue ; annulé, site reconstruit.
- `sideEffects: false` retiré → `.next/static` reste sans métadonnées ; annulé.
- `git diff` vide après chaque essai.

### Non vérifié
- Téléphone Android du porteur (numéro proposé par Chrome avec `tel-national`, police système au maximum, mode sombre forcé) et iPhone.
- Arabe relu par un locuteur natif.
- Captures de `docs/captures/009/` non regardées par la QA une à une ; non validées par le porteur.
- Focus sur le titre de P3 (ticket 010).

### Contre-vérification (15/12/2026, commits 30f3ea4 et 0bafb4f)

**Verdict : vert.** Le point bloquant est corrigé, les deux mineurs aussi ; la nouvelle règle du numéro est juste et cohérente avec la base.

- **Suite** : `pnpm install --frozen-lockfile` et `pnpm check` : vert (55 + 36 + 239 + 8 + 114 + 169 = 621 tests, 0 échec ; 622 avec le test ajouté par la QA). `E2E_PORT=3162 pnpm test:e2e`, deux fois : 633 réussis puis 632, 218 sautés ; le seul test en échec est `theme-du-professionnel.spec.ts`, « nouveau compte : Argile dès P2… » (1 puis 2 formats, délai de 30 s dépassé pendant un `page.goto`). Ce test n'est pas touché par 009 ; rejoué seul 5 × 4 formats : 20/20. La suite prenait alors 2,9 min au lieu de 1,6 (machine chargée par d'autres agents), et le format qui passe met 29,5 s. Pas rejoué sur `develop`. Bug à part : `BUG-002-test-theme-espace-trop-lent.md`. Il ne bloque pas 009, mais peut faire échouer la CI.
- **Bloquant 1 (réseau lent)** : ✅ les champs ne sont plus pilotés par React (`defaultValue`, `key` changée à chaque réponse du serveur, aperçu et compteur lus dans les champs). Le reproducteur est activé et vert sur les 4 formats.
- **Écart sur le focus, accepté** : à l'arrivée des scripts, le titre ne prend plus le focus si un champ l'a déjà. C'est juste : sans cela, la frappe serait coupée, le clavier du téléphone se refermerait, et la sortie du champ réécrirait le numéro pendant la saisie. Le cas normal (aucun champ touché) garde le focus sur le titre, comme dans la maquette, partie 7 (test « parcours » vert). Contre-épreuve : garde retirée → le reproducteur échoue (« 6 61 23 45 67 » au lieu de « 06 61 23 45 67 », numéro regroupé parce que le champ a perdu le focus) ; annulé. Une réserve, mineure : le reproducteur attend que React ait pris la main en cherchant une propriété interne `__reactProps…` sur le champ. C'est fragile à une montée de version de React ; si elle casse, attendre plutôt un signe visible (par exemple un attribut posé par un effet).
- **Règle du numéro** (décision de l'architecte, ADR 005 mis à jour) : ✅ `parseProMobile` sans bibliothèque. Indicatif étranger → `NOT_MOROCCAN_MOBILE`, quelle que soit la longueur ; numéro marocain sans 9 chiffres utiles → `INVALID` ; préfixe autre que 6 ou 7 → `NOT_MOROCCAN_MOBILE`. Blocs 0683, 0729, 0745, 0790 acceptés. `libphonenumber-js` a disparu du code, de `package.json` et du fichier de verrouillage. **Test ajouté par la QA** (`pro-account.int.test.ts`, « même règle dans le domaine et dans la contrainte CHECK ») : l'expression de la contrainte lue dans PostgreSQL est identique à `PRO_MOBILE_E164_PATTERN`, et les vingt blocs 060 à 079 acceptés par le domaine passent cette contrainte. Contre-épreuve : motif du domaine passé à `[5-7]` → le test échoue ; annulé.
- **Remise en groupes** : ✅ elle passe par `parseProMobile` ; un numéro refusé reste tel quel (tests unitaires et e2e).
- **Migration modifiée sur place** : ✅ le bloc `DO $$` arrête la migration avec un message clair si deux adresses ne diffèrent que par la casse ou les espaces ; test dans une transaction annulée (la base partagée n'est pas modifiée). Sans risque pour la base partagée `rdv`, qui n'a pas encore cette migration. Seules les bases e2e par port (`rdv_e2e_3152`, `rdv_e2e_3162`) l'ont, avec l'ancienne somme de contrôle : `prisma migrate deploy` des e2e ne s'en plaint pas (deux suites passées). Ne pas lancer `pnpm db:migrate` (`migrate dev`) sur ces bases-là.
- **Textes** : comparés de nouveau par script, 0 écart.
- **Reste non vérifié** : comme ci-dessus (appareil du porteur, iPhone, arabe relu par un locuteur natif, captures validées par le porteur).

## Recette PO (JJ/MM/AAAA)

## PR
