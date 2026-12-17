# Ticket 043 — Page de présentation : en arabe, les boutons de l'exemple de rappel reprennent ceux du vrai rappel

- **Statut** : revue + QA verte (17/12/2026)
- **Taille** : S
- **Étape** : 3 — Ta page de présentation (correctif de textes du ticket 033, livré)
- **Ticket parent** : aucun
- **Dépendances** : 033 (fusionné). Aucune maquette à valider (textes seulement). Pas en même temps que 022-d s'il n'est pas encore fusionné : les deux touchent `packages/i18n/src/messages/ar/landing.json` (voir « Décisions »).
- **Besoins** : périmètre point 4 (« je confirme / j'annule ») et point 7 (arabe) ; décision 13.9 du porteur ; S-042 de `docs/sources.md`
- **Recette PO** : requise (textes visibles et textes lus par le lecteur d'écran)
- **Branche** : `feature/043-textes-arabes-exemples`

## Besoin (porteur)
Accord du porteur le 2026-12-17 pour ce petit ticket de textes, proposé par le PO : sur la page de présentation en arabe, les exemples de rappel montrent « أؤكد » et « ألغي », alors que le vrai rappel WhatsApp porte « أؤكد الموعد » et « أُلغي الموعد » (fixés le 2026-12-16, ticket 021-c, S-042). Un client ou un professionnel qui a vu la page doit retrouver les mêmes mots dans WhatsApp. De plus, « ألغي » sans voyelle peut se lire comme un ordre adressé à une femme (« annule ! ») : c'est la raison même du choix « أُلغي » (S-042).

## Objectif
En arabe, les deux exemples de rappel de la page de présentation et les textes lus par le lecteur d'écran qui les décrivent reprennent mot pour mot les boutons du vrai rappel : « أؤكد الموعد », « أُلغي الموعد », « الانضمام إلى الفيديو ». Le français ne change pas.

## Critères d'acceptation
- [x] CA1 : `/ar`, premier exemple (haut de page) : les deux boutons du rappel affichent « أؤكد الموعد » et « أُلغي الموعد », la damma visible sur la première lettre de « أُلغي ».
- [x] CA2 : `/ar`, second exemple (« وبالنسبة لزبائنكم… ») : les trois boutons affichent « أؤكد الموعد », « أُلغي الموعد » et « الانضمام إلى الفيديو ».
- [x] CA3 : `/ar`, les textes lus par le lecteur d'écran des deux exemples (`example.alt`, `section.clients.exampleAlt`) citent ces trois mêmes boutons, tels que dans le tableau ci-dessous.
- [x] CA4 : chaque texte arabe de la page de présentation est **identique, caractère pour caractère**, à la clé du rappel correspondante (`whatsapp.button.confirm`, `whatsapp.button.cancel`, `whatsapp.button.joinVideo`) : un test le vérifie (comparaison des fichiers de messages), pour que les deux ne puissent plus diverger.
- [x] CA5 : `/` (français) : aucun changement visible ni lu ; les fichiers `fr` ne sont pas modifiés.
- [x] CA6 : sur un téléphone de 320 px de large et avec la police agrandie, les deux boutons côte à côte restent lisibles : aucun mot coupé au milieu ni texte qui déborde du cadre ; un retour à la ligne entre « أؤكد » et « الموعد » est acceptable. Même vérification sur ordinateur.
- [x] CA7 : les tableaux de textes de la documentation qui citent encore les anciens mots sont mis à jour : `docs/design/maquettes/page-de-presentation.md` (lignes `landing.example.confirm` / `.cancel`, `landing.example.alt`, `landing.section.clients.exampleJoin`) et `docs/design/identite-du-produit.md` (ligne `product.home.example.confirm` / `.cancel`), avec la mention « corrigé par le ticket 043 (2026-12-17) ».
- [ ] CA8 : suite complète verte (`pnpm check` puis `pnpm test:e2e`) ; axe sans erreur sur `/ar`.
- [ ] CA9 : captures `/ar` avant / après, téléphone et ordinateur (identité du produit : la page n'a pas de thème), montrées au porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (sans objet : la page de présentation a l'identité du produit)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [ ] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes plus longs dans des boutons côte à côte)
- [x] Conditions d'usage réelles du `CLAUDE.md` (téléphone d'abord)
- [x] Arabe, de droite à gauche
- [x] Lecteur d'écran (texte lu des deux exemples)

## Textes exacts
Fixés par le PO le 2026-12-17. Fichier : `packages/i18n/src/messages/ar/landing.json` (espace de noms `landing`). Le développeur copie les textes **tels quels** (même « أُ » avec sa damma, mêmes guillemets « » sans espace intérieure, comme dans `whatsapp.reminder.videoHint`). Arabe à faire relire par un locuteur natif avec le reste (S-042).

| Clé | Arabe actuel | Arabe nouveau | Français | Relu PO |
|---|---|---|---|---|
| `landing.example.confirm` | أؤكد | أؤكد الموعد *(= `whatsapp.button.confirm`)* | *(inchangé)* Je confirme | ☑ 2026-12-17 |
| `landing.example.cancel` | ألغي | أُلغي الموعد *(= `whatsapp.button.cancel`)* | *(inchangé)* J'annule | ☑ 2026-12-17 |
| `landing.example.alt` *(lu par le lecteur d'écran)* | مثال: صفحة الحجز لدى مهنية، مع الفيديو أو الحضور بجانب كل ساعة، والتذكير الذي يتلقاه زبونها عبر واتساب، مع أؤكد وألغي. | مثال: صفحة الحجز لدى مهنية، مع الفيديو أو الحضور بجانب كل ساعة، والتذكير الذي يتلقاه زبونها عبر واتساب، مع «أؤكد الموعد» و«أُلغي الموعد». | *(inchangé)* Exemple : la page de réservation d'une professionnelle, avec visio ou sur place à côté de chaque heure, et le rappel reçu par son client sur WhatsApp, avec Je confirme et J'annule. | ☑ 2026-12-17 |
| `landing.section.clients.exampleAlt` *(lu par le lecteur d'écran)* | مثال: التذكير قبل ساعة من موعد عبر الفيديو، مع أؤكد وألغي والانضمام إلى مكالمة الفيديو. | مثال: التذكير قبل ساعة من موعد عبر الفيديو، مع «أؤكد الموعد» و«أُلغي الموعد» و«الانضمام إلى الفيديو». | *(inchangé)* Exemple : le rappel reçu une heure avant un rendez-vous en visio, avec Je confirme, J'annule et Rejoindre la visio. | ☑ 2026-12-17 |
| `landing.section.clients.exampleJoin` *(déjà fixé au 022-d ; à faire ici seulement si 022-d n'est pas fusionné)* | الانضمام إلى مكالمة الفيديو | الانضمام إلى الفيديو *(= `whatsapp.button.joinVideo`)* | *(inchangé)* Rejoindre la visio | ☑ 2026-12-17 |

Vérifié et **gardé tel quel** (2026-12-17) : `example.caption`, `example.reminderLabel`, `example.reminderText`, `section.clients.exampleLabel`, `section.clients.exampleText`, `section.clients.exampleNote`, `example.page.*` (aucun nom de bouton du rappel). Les mots « مكالمة الفيديو » dans les phrases (hors boutons) restent : la règle du 2026-12-17 (`docs/revues/2026-12-17-maquette-c5-visio-po.md`) réserve « الفيديو » seul aux boutons et étiquettes courtes.

## Hors périmètre
- Le français (aucun changement).
- La maquette HTML `docs/design/maquettes/page-de-presentation.html` (document d'archive, validé le 2026-12-14) : non retouchée ; seuls les tableaux de textes `.md` sont mis à jour (CA7).
- Le repli « تأكيد الموعد » / « إلغاء الموعد » (S-042) : il ne s'appliquera que si la relecture native le demande, alors partout d'un coup (rappel, C4, page de présentation) ; le test du CA4 rendra ce changement automatique à vérifier.
- Toute autre page.

## Questions au porteur
Aucune (accord du 2026-12-17).

## Décisions
- 2026-12-17, porteur : d'accord pour ce ticket de textes, proposé par le PO.
- 2026-12-17, PO : les guillemets « » autour des noms de boutons dans les deux textes lus par le lecteur d'écran séparent clairement les noms des boutons du reste de la phrase (sans eux, « مع أؤكد الموعد وأُلغي الموعد » se lirait comme une phrase). Même usage que `whatsapp.reminder.videoHint`. Le français garde sa forme actuelle (aucun changement demandé).
- 2026-12-17, PO : `section.clients.exampleJoin` est déjà prévu au ticket 022-d (« à faire » à cette date). Le premier des deux tickets fusionné le corrige ; le second constate « déjà fait » dans sa réalisation. Les deux ne se font pas en même temps (même fichier).

## Réalisation (développeur, 17/12/2026)

Textes arabes de la fiche copiés tels quels (`example.confirm`, `example.cancel`, `example.alt`, `section.clients.exampleAlt`). `section.clients.exampleJoin` : **déjà fait** par le 022-d (« الانضمام إلى الفيديو »), constaté ici. Par contre, le 022-d avait déjà modifié `section.clients.exampleAlt` (« مع أؤكد وألغي والانضمام إلى الفيديو. ») : c'est remplacé par le texte de cette fiche, entre guillemets « ». Le français n'est pas touché (CA5).

**Correctif d'affichage nécessaire pour le CA6** : à 320 px et police à 200 %, les boutons côte à côte du second exemple coupaient « الموعد » au milieu (« الموع » / « د »). En cause : le `overflow-wrap: anywhere` hérité d'un parent, qui laisse un bouton rétrécir jusqu'à une seule lettre. Les boutons de l'exemple (`Reminder` dans `landing-page.tsx`) ont maintenant `overflow-wrap: break-word` : quand les deux ne tiennent plus côte à côte, « أُلغي الموعد » passe sur la ligne suivante, sans couper de mot. Sur ordinateur et sur téléphone à taille normale, rien ne change (captures).

### Fichiers modifiés
- `packages/i18n/src/messages/ar/landing.json` : les 4 textes de la fiche.
- `packages/i18n/src/messages/landing-reminder-buttons.test.ts` (nouveau, CA4) : dans les deux langues, `landing.example.confirm` / `.cancel` et `landing.section.clients.exampleJoin` sont identiques à `whatsapp.button.confirm` / `.cancel` / `.joinVideo` ; en arabe, les deux textes lus citent ces boutons entre « » ; « أُلغي » garde sa damma.
- `apps/web/src/landing/landing-page.tsx` : `overflow-wrap: break-word` sur les boutons de l'exemple de rappel (CA6).
- `e2e/tests/presentation.spec.ts` : nouveau test « 200 % à 320 px : aucun mot des boutons des exemples de rappel coupé sur deux lignes » (fr et ar, 4 navigateurs). Contre-essai fait : avec l'ancien retour à la ligne (`anywhere`), il échoue.
- `docs/design/maquettes/page-de-presentation.md` et `docs/design/identite-du-produit.md` : tableaux de textes mis à jour (CA7), avec la mention « corrigé par le ticket 043 (2026-12-17) ». Ligne `landing.section.clients.exampleAlt` ajoutée au tableau de la maquette (elle n'y était pas).

### Résultats
- `pnpm check` : vert (i18n 145, domain 478, integrations 125, db 216, web 471, jobs 40, autre 71 tests).
- E2E de la page de présentation seulement (`E2E_PORT=3221`, `presentation.spec.ts`, 4 navigateurs) : 128 réussis, 44 sautés (sautés prévus), 0 échec ; axe sans erreur sur `/ar` (CA8). La suite e2e complète n'a pas été lancée (consigne du chef de projet).
- Captures (CA9), dans `docs/captures/043/` (dossier ignoré par Git, à montrer au porteur) : `avant-` / `apres-telephone-ar.png`, `avant-` / `apres-ordinateur-ar.png`, et gros plans à 320 px avec police à 200 % : `apres-320px-police-200-ar-exemple-haut.png`, `apres-320px-police-200-ar-exemple-clients.png`.

### Comment tester
1. Suite complète : `pnpm check` puis `pnpm test:e2e` → vert.
2. Test ciblé : `pnpm --filter @rdv/i18n test`.
3. Sur l'appareil de test : `/ar` sur le téléphone Android (Chrome), les deux exemples de rappel ; puis le lecteur d'écran (TalkBack) sur ces deux exemples.

### Points d'attention pour la revue
- Le correctif CSS (`break-word`) sort du strict « textes seulement » de la fiche, mais le CA6 l'exige ; il ne touche que les boutons de l'exemple de rappel.
- **Non vérifié sur appareil** (téléphone Android, TalkBack) ; vérifié dans Chromium et WebKit simulés seulement.
- Le texte lu par le lecteur d'écran n'a pas été écouté avec un vrai lecteur d'écran (seulement vérifié dans les fichiers et le test).

## Revue + QA (17/12/2026)

**Verdict : vert**. Textes conformes à la fiche caractère pour caractère, français intact, correctif d'affichage sans effet à taille normale ; aucun bloquant.

### Suite complète
- `pnpm check` : vert (format, lint, types, build ; tests : racine 71, i18n 145, domain 478, integrations 125, db 216, web 471, jobs 40 ; 0 échec).
- E2E de la page de présentation seulement (`E2E_PORT=3241 pnpm --filter @rdv/e2e test:e2e presentation.spec.ts`, consigne du chef de projet) : 124 réussis, 44 sautés (projets « views-off », prévus), 0 échec, sur 168. La réalisation annonçait « 128 réussis » : simple erreur de compte (128 + 44 ≠ 168). Suite e2e complète non lancée (laissée à la CI).

### Critères d'acceptation
- CA1 : ✅ `ar/landing.json` comparé au tableau de la fiche par script (égalité exacte) ; damma présente (U+064F après « أ ») ; visible sur la capture 320 px.
- CA2 : ✅ mêmes valeurs ; `exampleJoin` déjà corrigé par le 022-d (constaté) ; capture `apres-320px-police-200-ar-exemple-clients.png`.
- CA3 : ✅ `example.alt` et `section.clients.exampleAlt` identiques au texte de la fiche (guillemets « » sans espace) ; P-19.
- CA4 : ✅ test `landing-reminder-buttons.test.ts` (P-19) ; contre-épreuves ci-dessous.
- CA5 : ✅ aucun fichier `fr` dans le diff ; à taille normale, rendu `/` identique au pixel près (voir ci-dessous). Seul effet en français : à 200 % et 320 px, « Je confirme » et « J'annule » n'étaient plus coupés au milieu d'un mot non plus (amélioration, même défaut que l'arabe).
- CA6 : ✅ test e2e « 200 % à 320 px : aucun mot des boutons… » (P-20), fr et ar, quatre projets dont ordinateur ; captures du développeur relues.
- CA7 : ✅ tableaux de `page-de-presentation.md` et `identite-du-produit.md` relus, mention « corrigé par le ticket 043 (2026-12-17) » présente.
- CA8 : ✅ pour `pnpm check` et la page de présentation (axe sans violation critique ni sérieuse, fr et ar, quatre projets) ; suite e2e complète par la CI.
- CA9 : ⚠️ captures présentes (`docs/captures/043/` du worktree du développeur, non versionnées) ; validation du porteur à obtenir.

### Conditions de vérification
- Police agrandie et petit écran : ✅ (P-20, captures) ; grand écran : ✅ ; arabe de droite à gauche : ✅ ; valeurs extrêmes (boutons longs côte à côte) : ✅ ; lecteur d'écran : textes vérifiés dans les fichiers et par test, pas à l'écoute ; thème, hors ligne, états vide / erreur / chargement : sans objet.

### Revue de code
Bloquant :
- (aucun)
Important :
- (aucun)
Mineur :
- `apps/web/src/landing/landing-page.tsx` : correctif limité aux `span` des boutons de `Reminder` ; commentaire juste. Rien à redire.
- `e2e/tests/presentation.spec.ts` : le test retrouve les boutons par leur texte exact (`BUTTONS`) ; s'ils changeaient sans mise à jour du test, `found: 5` le ferait échouer, donc il ne peut pas passer à vide.
- Décision 48 (`docs/decisions.md`, `CLAUDE.md`) : cohérente entre les deux fichiers. Reste, hors de ce ticket, que la ligne « Fusion d'une PR dans `develop` : les 4 conditions… accord du porteur » du `CLAUDE.md` et la condition 4 de `docs/git-workflow.md` ne renvoient pas encore à la décision 48 ; à aligner par le chef de projet ou le tech-lead si utile (non modifié ici).

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA
- Aucun dans le code ; cas P-19 et P-20 ajoutés à `docs/tests.md` (7.4).

### Contre-épreuves
- `ar/landing.json` : « أُلغي الموعد » → « ألغي الموعد » → 2 tests rouges (égalité, damma) ; « أؤكد » seul dans `exampleAlt` → test des textes lus rouge ; `ar/whatsapp.json` `joinVideo` changé → 2 tests rouges. Annulé, `git diff` vide.
- `landing-page.tsx` : `[overflow-wrap:break-word]` retiré, site reconstruit → P-20 rouge dans les 8 cas (ar : « الموعد » coupé deux fois ; fr : « confirme », « J'annule »). Annulé, `git diff` vide, site reconstruit.
- Taille normale : positions et tailles des boutons, et captures pleine page de `/` et `/ar` (Chromium et WebKit, téléphone et ordinateur), relevées sans puis avec le correctif : identiques (fichiers et pixels). Test temporaire supprimé.

### Non vérifié
- **Non vérifié sur appareil** (téléphone Android, Chrome) ni avec un vrai lecteur d'écran (TalkBack) ; seulement Chromium et WebKit simulés.
- Suite e2e complète (laissée à la CI).
- Relecture de l'arabe par un locuteur natif (prévue avec S-042).

## Recette PO (JJ/MM/AAAA)

## PR
