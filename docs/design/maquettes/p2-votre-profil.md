# Maquette — P2 Votre profil (ticket 009)

*Version 2 du 2026-12-15, rédigée par le designer (version 1 du 2026-12-14 validée par le porteur, décision 23). Statut : **version 2 à valider par le porteur** (ajout du numéro WhatsApp, décisions 34 et 35). Textes du numéro : fixés par le product-owner le 2026-12-15 (ticket 009) ; **l'arabe est à faire relire par un locuteur natif**.*
*Planche : `p2-votre-profil.html`. Sources : ticket 009 ; avis PO `docs/revues/2026-12-15-decision-34-identifiants-po.md` (R1 à R7, R13 à R15) ; `architecture.md` 7.2 ; `docs/sources.md` S-009, S-027, S-028 ; décisions 4, 19, 20, 23, 34, 35 ; `themes.md`.*

---

## 1. Problème
Juste après la création de son compte, le professionnel doit dire **comment ses clients le verront** : son nom (dans sa page et dans les rappels WhatsApp) et, s'il le souhaite, son métier. Il ne doit pas perdre de temps, ni avoir l'impression qu'un métier est « attendu » plus qu'un autre (décision 4).

Depuis la décision 34 (2026-12-15), il doit aussi donner **son numéro WhatsApp**, obligatoire, qui lui servira à se connecter. Deux risques : qu'il croie que ce numéro sera montré à ses clients (et hésite à le donner), et que ce champ de plus allonge la mise en route au-delà de deux minutes.

## 2. Proposition
- Écran **« Étape 1 sur 3 : votre profil »** de la mise en route, sans menu (inchangé : pas d'étape de plus).
- Titre « Votre profil » et une phrase qui dit précisément **ce que voient les clients** : « Vos clients verront votre nom et votre métier sur votre page et dans leurs rappels. » (nouvelle version du PO : elle ne parle plus de « ces informations », qui auraient inclus le numéro).
- **Trois champs**, en deux groupes séparés par un trait fin :
  - **Ce que voient les clients** :
    - **Votre nom** (obligatoire), avec l'aide « Votre nom, ou celui de votre activité. » ; **déjà rempli** avec le nom donné par Google ;
    - **Votre métier (facultatif)**, texte libre, trois exemples variés, aucune liste.
  - **Ce qui sert à se connecter**, sous le trait :
    - **Votre numéro WhatsApp** (obligatoire). Le champ commence par un **« +212 » déjà écrit** (gris, fixe) ; le numéro s'écrit toujours de gauche à droite, même en arabe. Sous le champ, une petite icône « œil barré » et l'aide « Il sert à vous connecter. Vos clients ne le voient pas. »
- **Une action : « Continuer »** (vers P3), inchangée.
- **Sur ordinateur**, l'**aperçu « Ce que verront vos clients »** reste à côté du formulaire ; il montre le nom et le métier, **jamais le numéro**. C'est la preuve, sous les yeux du professionnel, que le numéro reste privé.
- Après la sortie du champ, un numéro valide est **remis en groupes** (« 6 61 23 45 67 ») ; un numéro incomplet reste tel quel, pour que le professionnel voie ce qu'il a tapé.
- Le **lien de réservation** (`slug`) est créé à l'enregistrement, sans rien demander ; il s'affiche en P4. Le thème « Argile » est déjà en place, sans aucune mention.

## 3. Justification
- **Pas d'écran à part** pour le numéro (avis PO, R3) : un écran de plus ferait passer la mise en route à 4 étapes et ajouterait un « Continuer ». Un champ sur P2 coûte 10 à 15 secondes.
- **Numéro en dernier, sous un trait** : le professionnel remplit d'abord ce qui le présente à ses clients, puis ce qui est privé. Le trait et l'icône « œil barré » rendent la différence visible sans un titre de plus à lire.
- **« +212 » déjà écrit** : il dit sans phrase de plus qu'on attend un numéro marocain (décision 35) et évite d'hésiter sur la forme. Toutes les formes courantes restent acceptées (`06…`, `6…`, `+212 6…`, `00212 6…`, avec espaces, points, tirets), y compris si la personne retape « +212 ».
- **Pavé numérique et numéro proposé par le téléphone** (`type="tel"`, `autocomplete="tel-national"`) : souvent un seul toucher pour remplir le champ.
- **Pas de code WhatsApp sur cet écran pour l'instant** (décision 35.1) : le numéro est « déclaré » ; il sera vérifié par un code à l'étape 9 (ticket 040), sur ce même écran (une maquette sera faite pour ce second temps avant le ticket 040).
- **Une seule action** : rien ne change, « Continuer » enregistre les trois champs en une fois.

## 4. Action principale (une seule)
**Continuer** : vérifie les champs, enregistre le nom, le métier et le numéro, crée le lien, puis ouvre P3. Sur téléphone, en bas, pleine largeur, visible même clavier ouvert ; sur ordinateur, à la fin du formulaire, aligné à la fin de la ligne (à droite en français, à gauche en arabe).

## 5. Règles des champs

| Champ | Obligatoire | Longueur | Règles |
|---|---|---|---|
| Votre nom | Oui | 2 à 60 caractères | Espaces en trop retirés au début et à la fin ; un nom fait d'espaces = vide ; lettres arabes, latines, chiffres, tirets, apostrophes, emoji acceptés ; `dir="auto"` ; `autocomplete="name"` |
| Votre métier | Non | 0 à 80 caractères | Mêmes règles ; aucune règle ne dépend de sa valeur |
| Votre numéro WhatsApp | Oui | saisie de 20 caractères au plus | Mobile marocain seulement (S-028, décision 35) ; formes acceptées et refusées : ticket 009, CA6 bis ; enregistré au format international (`+2126XXXXXXXX`, `+2127XXXXXXXX`) ; `type="tel"`, `inputmode="tel"`, `autocomplete="tel-national"`, `dir="ltr"` ; « +212 » affiché devant, hors du champ, caché au lecteur d'écran ; remis en groupes de chiffres à la sortie du champ s'il est valide ; unicité (CA6 ter) |

Le compteur « {n} caractères sur 60 » n'apparaît qu'à partir de 50 caractères (80 : à partir de 70). Au-delà de la limite, la saisie s'arrête. Pas de compteur pour le numéro.

Initiales de la pastille : première lettre des deux premiers mots (« Nadia Tazi » → NT ; « نادية التازي » → ن ت) ; un emoji n'est jamais pris comme initiale ; un seul mot → sa première lettre.

**Ordre des vérifications du numéro** (un seul message à la fois sous le champ) : vide → `phoneRequired` ; lettres, trop court ou trop long → `invalidPhone` ; fixe ou étranger → `notMoroccanMobile` ; déjà porté par un autre compte (réponse du serveur) → `phoneTaken`.

## 6. États

| État | Ce qu'on voit | Planche |
|---|---|---|
| Arrivée par Google | Nom prérempli ; métier et numéro vides | 1a |
| Arrivée par code e-mail (« vide ») | Les trois champs vides | 2a |
| Chargement | Aucun à l'arrivée ; à l'envoi, « Enregistrement… », champs en lecture seule | 3e |
| Nom et numéro oubliés | Les deux messages ; focus dans le premier champ en erreur | 3a |
| Numéro incomplet, trop long, avec des lettres | `invalidPhone` sous le champ, saisie gardée | 3b |
| Numéro fixe ou étranger | `notMoroccanMobile` | 3c |
| Numéro déjà utilisé | `phoneTaken` après « Continuer » ; reste sur P2, nom et métier gardés, focus dans le champ du numéro ; on ne dit jamais à qui il appartient | 3d, 3k |
| Échec de l'enregistrement | Encadré d'erreur ; saisie gardée, numéro compris | 3f |
| Hors ligne | Encadré gris ; saisie gardée | 3g |
| Formes de saisie du numéro | Toutes les formes courantes acceptées, remises en groupes | 3h |
| Valeurs très longues, alphabets mêlés | Compteur ; aperçu qui passe à la ligne ; nom latin dans l'interface arabe (et l'inverse) bien orienté | 3i, 2d |
| Professionnel au profil complet (nom et numéro) | Redirigé vers l'agenda (CA6) | — |
| Professionnel sans numéro (compte d'essai créé avant ce ticket) | Renvoyé sur P2, nom déjà rempli, numéro vide ; aucun message de plus (seuls des comptes d'essai sont concernés : pas de compte public avant le ticket 028) | comme 1a |
| Police à 200 % | Une colonne ; « +212 » garde sa place ; « Continuer » à la fin du formulaire | 3j |
| 320 px, arabe | Rien ne déborde ; le message d'erreur passe sur plusieurs lignes | 3k |

**Règle de la barre du bas** (P2, P3, P4) : elle reste fixée en bas de l'écran **seulement si l'écran fait au moins 30 em de haut** ; sinon, elle se place à la fin du contenu.

## 7. Clavier et lecteur d'écran
- Ordre : nom du produit → étape → titre → champ nom → champ métier → champ numéro → « Continuer ». L'aperçu (ordinateur) est après le bouton dans l'ordre du code, dans un `<aside>` avec son titre.
- À l'arrivée, le focus est sur le titre « Votre profil » (le clavier du téléphone ne cache pas l'écran d'emblée).
- L'étape se lit « Étape 1 sur 3 : votre profil » ; la barre de progression est décorative.
- « (facultatif) » fait partie de l'étiquette ; les aides et les erreurs sont reliées par `aria-describedby` (erreur d'abord, aide ensuite).
- Le « +212 » est caché au lecteur d'écran (`aria-hidden`) : l'étiquette et le message `notMoroccanMobile` suffisent. L'icône « œil barré » est décorative.
- Le contour de focus entoure **tout le bloc** (« +212 » et champ), pas seulement la zone de saisie.
- Entrée dans un champ envoie le formulaire. Les erreurs sont annoncées (`aria-invalid="true"`, focus déplacé dans le premier champ en erreur).
- L'aperçu ne s'annonce pas à chaque frappe (pas de `aria-live`).

## 8. Thèmes, mode sombre, police, petit écran
- Montré en **Argile** (thème d'un nouveau compte), **Nuit et safran** (2c) et **Encre** (2d) : mêmes places ; contrastes de `themes.md`. Le trait de séparation utilise `--color-border` (décor, pas d'exigence de contraste) ; le bord du bloc du numéro utilise `--color-border-input` (3:1 au moins, comme les autres champs).
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil.
- **Police à 200 %** : l'aperçu (ordinateur) passe sous le formulaire ; barre du bas non fixée ; le numéro peut défiler dans son champ, rien ne sort de l'écran.
- **320 px** : aucun défilement horizontal.

## 9. Critères d'acceptation (pour le développeur)
1. P2 porte `data-theme` du professionnel (`clay` pour un nouveau compte) ; aucun texte ne parle de thème.
2. Après une connexion Google, le champ « Votre nom » contient le nom donné par Google ; après un code e-mail, il est vide. Le numéro est toujours vide à l'arrivée d'un nouveau compte.
3. « Continuer » avec un nom vide (ou seulement des espaces) : `proProfile.error.nameRequired` sous le champ, `aria-invalid="true"`, focus dans le champ, aucune requête envoyée.
4. « Continuer » avec un numéro vide : `proProfile.error.phoneRequired` ; nom et numéro vides : les deux messages, focus dans le champ du nom ; aucune requête envoyée.
5. Numéro trop court, trop long ou avec des lettres : `proProfile.error.invalidPhone` ; fixe (`05…`) ou étranger (`+33 6…`, `0033 6…`) : `proProfile.error.notMoroccanMobile` ; saisie gardée dans les deux cas.
6. Les formes `0661234567`, `06 61 23 45 67`, `06.61.23.45.67`, `06-61-23-45-67`, `661234567`, `+212 661234567`, `00212661234567` et leurs équivalents en `07` sont acceptées et enregistrées `+212661234567` (ou `+2127…`).
7. Numéro déjà porté par un autre compte : `proProfile.error.phoneTaken` sous le champ, l'écran reste P2, nom et métier gardés, focus dans le champ du numéro ; le message ne contient aucune information sur l'autre compte.
8. Le champ du numéro a `type="tel"`, `inputmode="tel"`, `autocomplete="tel-national"`, `dir="ltr"` ; en arabe, « +212 » est à gauche et le numéro se lit de gauche à droite ; « +212 » n'est pas lu par le lecteur d'écran.
9. À la sortie du champ, un numéro valide s'affiche en groupes « 6 61 23 45 67 » ; un numéro invalide n'est pas modifié.
10. L'aperçu (ordinateur), la page du lien, la page de réservation et les rappels ne contiennent jamais le numéro du professionnel (test).
11. Le métier vide est accepté ; la page du client et l'aperçu n'affichent alors que le nom.
12. Un nom de 60 caractères et un métier de 80 caractères s'enregistrent et s'affichent en entier dans l'aperçu (aucun « … »).
13. « نادية التازي » tapé dans l'interface française et « Studio Atlas » tapé dans l'interface arabe s'affichent dans le bon sens (`dir="auto"`).
14. Pendant l'envoi : « Enregistrement… », `aria-busy="true"`, double appui sans effet.
15. Échec réseau ou serveur : `proProfile.error.saveFailed`, saisie gardée (numéro compris) ; hors ligne : `common.offline`.
16. Réussite : le lien est créé (ticket 009, CA4) et P3 s'ouvre avec le focus sur son titre.
17. Sur ordinateur, l'aperçu suit la saisie du nom et du métier sans délai visible.
18. À 320 px et 360 px, police à 200 % : aucun texte coupé, aucun défilement horizontal de la page ; « Continuer » atteignable.
19. Au clavier seul : nom → métier → numéro → Continuer, focus visible autour du bloc entier du numéro ; axe sans violation critique ou sérieuse dans les trois thèmes, `fr` et `ar`.

## 10. Textes (clés ; arabe à faire relire par un locuteur natif)

Textes du numéro et nouvelle introduction : **fixés par le PO le 2026-12-15** (ticket 009, « Textes exacts »). Les autres : version 1, relus avec la maquette validée le 2026-12-14, à reporter par le PO dans le ticket.

| Clé | Français | Arabe |
|---|---|---|
| `proSetup.step` + `proSetup.step.profile` | Étape 1 sur 3 : votre profil | الخطوة 1 من 3: ملفكم |
| `proProfile.title` | Votre profil | ملفكم |
| `proProfile.intro` *(remplacée, PO 2026-12-15)* | Vos clients verront votre nom et votre métier sur votre page et dans leurs rappels. | سيرى زبائنكم اسمكم ومهنتكم في صفحتكم وفي تذكيراتهم. |
| `proProfile.nameLabel` | Votre nom | اسمكم |
| `proProfile.nameHint` | Votre nom, ou celui de votre activité. | اسمكم أو اسم نشاطكم. |
| `proProfile.professionLabel` | Votre métier | مهنتكم |
| `common.optional` | (facultatif) | (اختياري) |
| `proProfile.professionHint` | Par exemple : professeure de piano, coach sportif, traductrice. | مثال: أستاذة بيانو، مدرب رياضي، مترجمة. |
| `proProfile.phoneLabel` *(PO 2026-12-15)* | Votre numéro WhatsApp | رقمكم على واتساب |
| `proProfile.phoneHint` *(PO 2026-12-15)* | Il sert à vous connecter. Vos clients ne le voient pas. | يُستعمل لتسجيل دخولكم. لا يراه زبائنكم. |
| `proProfile.counter` | {n} caractères sur {max} | {n} من {max} حرفًا |
| `proProfile.preview.title` | Ce que verront vos clients | ما سيراه زبائنكم |
| `proProfile.preview.note` | L'aperçu suit ce que vous tapez. | تتغير المعاينة حسب ما تكتبونه. |
| `proProfile.continue` | Continuer | متابعة |
| `common.saving` | Enregistrement… | جارٍ الحفظ… |
| `proProfile.error.nameRequired` | Indiquez le nom que verront vos clients. | أدخلوا الاسم الذي سيراه زبائنكم. |
| `proProfile.error.phoneRequired` *(PO 2026-12-15)* | Indiquez votre numéro WhatsApp. | أدخلوا رقمكم على واتساب. |
| `proProfile.error.invalidPhone` *(PO 2026-12-15)* | Ce numéro semble incomplet. Vérifiez-le. | يبدو أن هذا الرقم غير مكتمل. تحققوا منه. |
| `proProfile.error.notMoroccanMobile` *(PO 2026-12-15)* | Indiquez un numéro de mobile marocain, qui commence par 06 ou 07. | أدخلوا رقم هاتف محمول مغربي يبدأ بـ 06 أو 07. |
| `proProfile.error.phoneTaken` *(PO 2026-12-15)* | Ce numéro est déjà utilisé par un autre compte. Vérifiez-le, ou indiquez-en un autre. | هذا الرقم مستعمل في حساب آخر. تحققوا منه أو أدخلوا رقمًا آخر. |
| `proProfile.error.saveFailed` | Votre profil n'a pas pu être enregistré. Réessayez dans un instant. | تعذّر حفظ ملفكم. أعيدوا المحاولة بعد قليل. |
| `common.offline` | Vous semblez hors ligne. Vérifiez votre connexion, puis réessayez. | يبدو أنكم غير متصلين بالإنترنت. تحققوا من الاتصال ثم أعيدوا المحاولة. |

Note pour le PO : `proProfile.counter` en arabe demande la règle des pluriels (ICU) selon le nombre ; la forme donnée vaut pour 11 à 99. « +212 » n'est pas un texte à traduire (même rendu dans les deux langues).

## 11. Le parcours « prêt en deux minutes » avec le numéro
Mise à jour de la partie 8 de `p1-connexion.md` (tableaux de gestes) :
- **Avec Google** : 8 gestes au lieu de 7 (toucher le champ du numéro et accepter le numéro proposé, ou le taper) ; **1 champ** à taper au lieu de 0. Estimation : 45 à 75 secondes (avis PO, R7).
- **Avec le code par e-mail** : 11 gestes au lieu de 10, **4 champs** (adresse, code, nom, numéro). Estimation : 80 à 125 secondes, **à la limite** des deux minutes si l'e-mail tarde. Le point fragile reste l'arrivée de l'e-mail, pas le numéro.
- Ce sont des calculs, pas des mesures : chronométrage au ticket 011 (CA5), à refaire au ticket 040 avec le code WhatsApp.

## 12. Points pour l'équipe
- **`autocomplete="tel-national"` plutôt que `"tel"`** (l'avis PO, R7, cite `"tel"`) : avec « +212 » déjà affiché devant le champ, `"tel"` ferait remplir « +212 6… » à côté du « +212 » fixe. `"tel-national"` propose « 06 61 23 45 67 », qui s'accorde avec lui. La normalisation accepte les deux de toute façon. À confirmer par le PO.
- **Remise en groupes à la sortie du champ** : proposition du designer, pour relire facilement son numéro ; sans enjeu technique. Si le PO la juge superflue, elle peut être retirée sans toucher au reste.
- **Étape 9 (ticket 040)** : le second temps de cet écran (code WhatsApp envoyé au numéro saisi, comme le code e-mail de P1) demandera une maquette avant le ticket.
- **Écran « Votre compte » (ticket 034)** : l'affichage du numéro y sera dessiné avec ce ticket.
- **Aperçu sur ordinateur** : il prend ici un rôle de plus (montrer que le numéro reste privé) ; le garder.

## 13. Ce qui n'a pas pu être vérifié
- Nom réellement transmis par Google (prénom + nom, ou nom d'affichage) : à vérifier au ticket 013.
- Numéro réellement proposé par Chrome sur Android avec `tel-national` (forme exacte) : à vérifier sur le téléphone du porteur.
- Rendu sur un vrai téléphone, police système au maximum, mode sombre forcé.
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-14 — création (designer).
- 2026-12-14 — nom du produit (designer) : « RDV Pro » remplacé par « Rendo » et l'adresse d'exemple par `rendo.ma` dans la maquette (décision 28).
- 2026-12-14 — version 1 validée par le porteur (« Je valide tout », décision 23).
- 2026-12-15 — version 2 (designer), décisions 34 et 35 : troisième champ obligatoire « Votre numéro WhatsApp » sous un trait, « +212 » affiché, aide « Vos clients ne le voient pas » avec icône « œil barré », introduction remplacée (texte du PO), quatre messages d'erreur du numéro, aperçu sans numéro, vue ordinateur en arabe ajoutée (1b), parcours « deux minutes » recompté (partie 11). Statut : à valider par le porteur.
