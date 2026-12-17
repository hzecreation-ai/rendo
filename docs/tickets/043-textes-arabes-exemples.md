# Ticket 043 — Page de présentation : en arabe, les boutons de l'exemple de rappel reprennent ceux du vrai rappel

- **Statut** : à faire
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
- [ ] CA1 : `/ar`, premier exemple (haut de page) : les deux boutons du rappel affichent « أؤكد الموعد » et « أُلغي الموعد », la damma visible sur la première lettre de « أُلغي ».
- [ ] CA2 : `/ar`, second exemple (« وبالنسبة لزبائنكم… ») : les trois boutons affichent « أؤكد الموعد », « أُلغي الموعد » et « الانضمام إلى الفيديو ».
- [ ] CA3 : `/ar`, les textes lus par le lecteur d'écran des deux exemples (`example.alt`, `section.clients.exampleAlt`) citent ces trois mêmes boutons, tels que dans le tableau ci-dessous.
- [ ] CA4 : chaque texte arabe de la page de présentation est **identique, caractère pour caractère**, à la clé du rappel correspondante (`whatsapp.button.confirm`, `whatsapp.button.cancel`, `whatsapp.button.joinVideo`) : un test le vérifie (comparaison des fichiers de messages), pour que les deux ne puissent plus diverger.
- [ ] CA5 : `/` (français) : aucun changement visible ni lu ; les fichiers `fr` ne sont pas modifiés.
- [ ] CA6 : sur un téléphone de 320 px de large et avec la police agrandie, les deux boutons côte à côte restent lisibles : aucun mot coupé au milieu ni texte qui déborde du cadre ; un retour à la ligne entre « أؤكد » et « الموعد » est acceptable. Même vérification sur ordinateur.
- [ ] CA7 : les tableaux de textes de la documentation qui citent encore les anciens mots sont mis à jour : `docs/design/maquettes/page-de-presentation.md` (lignes `landing.example.confirm` / `.cancel`, `landing.example.alt`, `landing.section.clients.exampleJoin`) et `docs/design/identite-du-produit.md` (ligne `product.home.example.confirm` / `.cancel`), avec la mention « corrigé par le ticket 043 (2026-12-17) ».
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

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester
1. Suite complète : `pnpm check` puis `pnpm test:e2e` → vert.
2. Test ciblé : `pnpm --filter @rdv/i18n test`.
3. Sur l'appareil de test : `/ar` sur le téléphone Android (Chrome), les deux exemples de rappel ; puis le lecteur d'écran (TalkBack) sur ces deux exemples.

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
