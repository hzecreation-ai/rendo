# Ticket 059-r — « Vos créneaux » sans visio

- **Statut** : revue + QA verte, recette PO acceptée, captures validées ; PR #174, CI finale à passer
- **Taille** : M
- **Ticket parent** : 059
- **Dépendances** : 059-e, 059-j, 059-q ; maquette validée (P3 sans visio, bandeaux)
- **Besoins** : décision 59, règles 4 et 5 ; US-P3 (CA1, CA3), US-P6 ; ADR 010, partie 2 ter
- **Recette PO** : requise
- **Branche** : `feature/059-r-creneaux-sans-visio`

## Objectif
Le professionnel en formule sans visio ne propose que des rendez-vous sur place, comprend ce que deviennent ses plages en visio, et il est prévenu avant.

## Critères d'acceptation
- [x] CA1 : visio non comprise : P3 n'a plus de choix de mode ni « Tout en visio ». « Tout sur place » reste tant qu'il y a une plage en visio fermée. Une plage ajoutée ou une proposition cochée est sur place.
- [x] CA2 : une plage en visio déjà enregistrée reste affichée, marquée « Visio · fermée », avec « Passer sur place » et « Retirer ». Elle n'est jamais changée ni perdue par un enregistrement qui ne la touche pas, et compte pour les chevauchements.
- [x] CA3 : le serveur refuse une plage en visio nouvelle ou modifiée. Une plage identique à une plage en visio enregistrée (jour, début, fin) est acceptée. La formule est relue à l'enregistrement : page ouverte avant le changement, erreur claire, saisie gardée.
- [x] CA4 : changement à venir déjà connu : P3 l'annonce avec sa date ; le choix « Visio » reste possible jusque-là.
- [x] CA5 : sans visio et sans aucune plage sur place : P3, l'agenda (bandeau) et « Votre lien » (`proLink.bookingsClosed`) disent que les clients ne peuvent pas réserver.
  - 2026-12-28, PO : « Votre lien » : `proLink.bookingsClosed` s'il n'y a que des plages en visio ; sans aucune plage, `proLink.noSlots` (règle du 059-j). Agenda : pas de bandeau `noInPerson` quand la carte `proAgenda.noSlots` est affichée ; si elle ne l'est pas (l'agenda contient des rendez-vous), le bandeau reste.
- [x] CA5 bis : bandeau de l'agenda `videoEnds` les 7 derniers jours de visio, si une fin est connue et s'il existe une plage en visio. Un seul bandeau à la fois : suspension, grâce ou échéance d'abord.
- [x] CA6 : la visio revient (paiement ou activation) : les plages gardées rouvrent sans rien refaire.
- [x] CA7 : essai, abonnement pas ouvert, formule avec visio : P3 identique à aujourd'hui.
- [x] CA8 : visio déjà réservée, formule passée à « sans » : visible dans l'agenda, « Rejoindre la visio » marche pour les deux, le rappel part.
- [ ] CA9 : tests automatiques, axe dans les trois thèmes, suite complète verte ; captures validées par le porteur.

## Fichiers concernés
- `apps/web/src/app/(app)/pro/(espace)/creneaux/` (`slots-form.tsx`, `slots-screen.ts`), `reglages/creneaux/page.tsx`, `reglages/page.tsx` (aide de la ligne « Vos créneaux »), `lien/page.tsx`, `(menu)/agenda-screen.tsx`
- `apps/web/src/pro-subscription/` : bandeau du 059-j, deux cas de plus
- `apps/web/src/pro-slots/slots-flow.ts`, `slots-services.ts` et leurs tests
- `packages/domain/src/slots/weekly-schedule.ts` : mode des propositions reçu en paramètre, contrôle de CA3
- `packages/i18n/src/messages/{fr,ar}/` : `proSlots.json`, `proSettings.json`, `proAgenda.json`
- `e2e/tests/creneaux-sans-visio.spec.ts`, `captures-059r.spec.ts` (nouveaux)

## Tests attendus
Plages mixtes, toutes en visio, aucune ; changement de formule pendant que la page est ouverte ; envoi direct d'une plage en visio au serveur.

## Sécurité
Le refus est sur le serveur. Aucun prix dans la page ni dans les données envoyées.

## Conditions de vérification
- [x] Trois thèmes, français et arabe, téléphone et ordinateur
- [x] Police à 200 %, clavier

## Changement visible
Oui, seulement en formule sans visio ou quand elle approche. Captures obligatoires.

## Travail en parallèle
Avec 059-k à 059-n. **Après 059-j** : mêmes fichiers (bandeau, « Votre lien », Réglages).

## Textes exacts
`docs/revues/2026-12-28-deux-formules-po.md`, partie 4. L'erreur de CA3 (page ouverte avant le changement) : `proSlots.error.videoClosed`, même partie.

## Hors périmètre
Bouton pour changer de formule ou payer : la formule se dit au porteur (décision 59).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-28, architecte : les plages en visio sont gardées telles quelles. Les passer « sur place » d'office mettrait en ligne des rendez-vous que le professionnel n'a pas choisis.

## Réalisation (2026-12-28)
- **Formule** : lue par `readShownSubscription` à l'affichage et relue à chaque envoi (`readVideoAccess`). Réglages incomplets ou abonnement pas ouvert : visio ouverte, comme avant. Abonnement illisible : P3 s'affiche comme d'habitude, mais rien n'est enregistré (message de secours, saisie gardée).
- **Domaine** : `isMissingInPersonSlots`, `getVideoEndsOn`, `isVideoEndingSoon` (`subscription-display.ts`) ; `findChangedVideoRanges`, mode des propositions et chevauchement signalé sur la plage sur place (`weekly-schedule.ts`).
- **P3** : les messages décrivent ce qui est enregistré, pas ce qui est à l'écran. Plage fermée : heures en texte ; « Passer sur place » la rend ordinaire, focus sur son heure de début.
- **Agenda** : `getAgendaBanner` choisit le seul bandeau ; les deux nouveaux mènent à « Vos créneaux ».
- **« Votre lien »** : rien à changer, la règle du 059-j couvre CA5.
- Aucune migration.

### Choix à confirmer en recette
- Compte suspendu : ni « fin de la visio » ni « aucune plage sur place », dans P3 comme dans l'agenda ; « vos plages en visio sont fermées » reste dans P3.
- « Les 7 derniers jours de visio » : dernier jour compris (fin le 4 : du 29 au 4).
- Refus de CA3 : texte sous chaque plage et liens dans l'encadré, ajoutés après la recette PO (ci-dessous).

### Écart avec la maquette
- Très grande police sur téléphone : la corbeille d'une plage fermée passe sous « Passer sur place », sinon l'heure se coupait au milieu d'un nombre.

### Vu en passant, hors de ce ticket
- P3 à 320 px, police à 200 % : dans les cartes de propositions, une heure se coupe au milieu (« 18 h – 2 / 1 h »), et un mot dépasse avec une police large. Déjà le cas avant, avec ou sans visio.

## Revue + QA (28/12/2026)

**Verdict : vert.** Aucun défaut bloquant ni important ; trois remarques mineures. Aucune plage n'est effacée ni changée sans un geste du professionnel. Restent CA9 (suite e2e complète en CI, captures à valider) et la demande du PO sur CA3 : un texte sous chaque plage refusée et un lien depuis l'encadré. Ce complément sera à revérifier.

### Tests
| Commande | Résultat |
|---|---|
| `pnpm check`, avec les tests de la QA | vert, 4 199 tests |
| e2e `creneaux-sans-visio`, avec LiveKit local | 38 réussis, dont 9 ajoutés |
| e2e `retour-apres-enregistrement`, `votre-abonnement`, `captures-059r` | 94 réussis |
| e2e `vos-creneaux`, `votre-lien`, `reservations-fermees` | 266 réussis, 13 sautés |
| e2e `reglages*` | 179 réussis, 9 sautés |
| e2e `agenda-jour`, Chromium téléphone et WebKit ordinateur | 60 réussis, 2 sautés |
| e2e `parcours-reservation`, `logo-espace-pro`, `ponctuation-arabe` | 46 réussis, 10 sautés, 8 échecs sans lien |

**Les 8 échecs** sont ceux déjà décrits au 059-o : `ponctuation-arabe`, « Confidentialité » en arabe, 320 px à 200 %, sur cette machine seulement. Ce ticket ne touche pas cette page, et la CI de `develop` est verte.

### Critères d'acceptation
- CA1, CA2 : ✅ y compris double envoi et page plus ancienne : une plage fermée n'est ni doublée, ni remise après son retrait.
- CA3 : ✅ refus au serveur, répété à chaque envoi, avec et sans JavaScript ; saisie gardée. Abonnement illisible à l'envoi : rien d'enregistré, le nouvel envoi passe.
- CA4, CA5 bis : ✅ bords vérifiés à la minute, heure du Maroc. La formule est lue par `isVideoIncluded` et `nextVideoChange`, jamais par `plan`.
- CA5 : ✅ un seul bandeau ; pas de `noInPerson` avec la carte « sans créneaux » ; « Votre lien » suit la même règle.
- CA6 : ✅ aussi quand la visio revient pendant que la page est ouverte : seule la plage passée sur place change.
- CA7 : ✅ réglages absents ou incomplets : mêmes écrans, par lecture du code et par `vos-creneaux`, non modifié. Pas de comparaison d'images avec `develop`. Mise en route inchangée.
- CA8 : ✅.
- CA9 : ⚠️ axe vert dans les trois thèmes ; CI et captures en attente.
- **Compte suspendu** : ✅ vu à l'écran, en français et en arabe. Bandeau de suspension seul ; ni « fin de la visio » ni « aucune plage sur place ». « Vos plages en visio sont fermées » n'apparaît que si la dernière formule est sans visio : pas après un essai impayé, ni avec visio, ni le dernier jour de visio. Captures `60-` et `61-`, avec `CAPTURES_DIR`.
- Textes : ✅ les 12 clés comparées à l'avis du PO par un script, en français et en arabe, aux espaces insécables près.
- Clavier : ✅ focus après « Passer sur place », « Tout sur place » (première plage changée) et « Retirer » (« Ajouter une plage » du jour).
- `creneaux/actions.ts` : ✅ conflit bien résolu, `revalidatePath` avant la redirection, seulement après un enregistrement.

### Défauts mineurs, non bloquants
1. **Sans JavaScript**, page ouverte avant le changement de formule, proposition cochée puis envoyée : ses plages sont enregistrées **sur place**, avec le message de réussite, sans dire que la formule a changé (mesuré). Avec JavaScript, l'envoi est refusé avec l'erreur claire. Cas très rare.
2. Décocher puis recocher une proposition dont les plages sont fermées les remplace par des plages sur place (mesuré). C'est conforme aux règles et visible avant « Enregistrer », mais les plages gardées sont perdues. Au PO de dire si cela convient.
3. `weekly-schedule.ts`, commentaire d'`applyPreset` : une ligne dépasse largement 110 colonnes.

### Contre-épreuves
Dix-sept mutations, toutes rouges, toutes annulées.

| Où | Mutations |
|---|---|
| Refus | jamais appliqué ; heure de fin ignorée ; mode enregistré ignoré ; abonnement illisible pris pour une visio ouverte |
| Dates et formule | formule lue dans `plan` ; huit derniers jours au lieu de sept ; fin de la visio dite à un compte suspendu |
| Bandeaux | `noInPerson` malgré une suspension ; `noInPerson` avant la grâce ; `videoEnds` sans plage en visio |
| Plages | chevauchement signalé sur la plage fermée |
| Navigateur, site reconstruit | plage fermée envoyée sur place ; proposition sans JavaScript en visio ; focus perdu après « Tout sur place », puis après « Passer sur place » ; bandeau avec la carte « sans créneaux » ; aide des Réglages inchangée |

### Non vérifié
- Appareil réel, lecteur d'écran, suite e2e complète ; arabe non relu par une personne de langue maternelle.
- `agenda-semaine` et `agenda-mois` non rejoués ; le bandeau y est vérifié par `creneaux-sans-visio`.

## Recette PO (2026-12-28) : à corriger, un point
Faite sur dossier : captures fr et ar, téléphone et ordinateur, 320 px et 200 %, et code. Les 12 textes de l'avis « deux formules », partie 4, sont identiques en fr et en ar.

**À corriger : plage en visio refusée (CA3)**
1. Sous les heures de chaque plage refusée, un texte d'erreur, avec l'icône et la forme de l'erreur de chevauchement. Il est relié au bouton « Passer sur place » pour le lecteur d'écran.
2. Dans l'encadré, sous `proSlots.error.videoClosed` (inchangé), un lien par plage refusée. Il place le focus sur son bouton « Passer sur place ».

| Clé | Français | Arabe |
|---|---|---|
| `proSlots.error.videoRange` (sous la plage) | Cette plage n'est pas enregistrée : la visio est fermée. | هذه الفترة غير محفوظة: الفيديو مغلق. |
| `proSlots.error.videoRangeLink` (encadré) | {day}, {hours} : plage non enregistrée | {day}، {hours}: فترة غير محفوظة |

`{day}` s'écrit avec une majuscule en français (« Samedi, 9 h – 13 h : … »). Les heures restent de gauche à droite en arabe. Le texte et le lien disparaissent quand la plage passe sur place ou est retirée. Refaire la capture 05.

**Accepté**
- **Compte suspendu** : ni « fin de la visio » ni « aucune plage sur place », dans P3 comme dans l'agenda. « Vos plages en visio sont fermées » reste dans P3, seulement si la dernière formule est sans visio.
- **7 derniers jours de visio**, dernier jour compris (fin le 4 : du 29 au 4).
- **Abonnement illisible à l'enregistrement** : rien n'est enregistré, message de secours, saisie gardée.
- **Deux encadrés l'un sous l'autre** : conforme à la maquette validée.
- **Très grande police, corbeille sous « Passer sur place »** : accepté. Écart à noter dans la maquette.

**Hors ticket** : les heures coupées dans les propositions à 320 px et 200 % font l'objet du BUG-059 (CA7 : P3 reste identique avec la visio).

### Avis PO sur les remarques de la QA (2026-12-28) : acceptées
1. **Sans JavaScript, proposition cochée sur une page ouverte avant le changement de formule** : accepté comme limite connue. Il faut trois conditions rares à la fois. Le professionnel a bien demandé ces heures, elles restent des plages permises par sa formule, et les plages en visio déjà enregistrées ne sont pas touchées. Le risque restant est qu'un client réserve sur place à une heure pensée pour la visio. Le professionnel peut retirer ou changer ces plages dans « Vos créneaux ».
2. **Proposition décochée puis recochée** : accepté, c'est la règle. Décocher retire les plages, cocher en ajoute sur place. Ce sont deux gestes du professionnel, visibles avant « Enregistrer », et rien n'est changé en base tant qu'il n'enregistre pas. Aucun message à ajouter.

## Correction après la recette PO (2026-12-28)
- Plage refusée : texte sous les heures (sous la ligne entière sur ordinateur), avec l'icône ; il décrit le bouton « Passer sur place » à la place de l'encadré.
- Encadré : un lien par plage refusée, dans l'ordre de la semaine, vers son bouton.
- Écart de la corbeille noté dans la maquette `p3-sans-visio.md` ; défaut mineur 3 de la QA corrigé (commentaires de `weekly-schedule.ts`).
- BUG-059 créé, non corrigé ici.

## Vérification des corrections (28/12/2026)

**Verdict : vert** (commit `ac0a2ed`). Aucun défaut bloquant ni important.

- **Sous chaque plage refusée** : ✅ le texte, avec son icône ; il décrit le bouton « Passer sur place ».
- **Encadré** : ✅ un lien par plage refusée, à la souris et au clavier, vers le bon bouton. Vérifié avec trois plages, dont deux le même jour.
- **Disparition** : ✅ plage passée sur place, retirée, ou « Tout sur place ». Retirer celle du dessus ne décale rien.
- **Textes** : ✅ les deux clés identiques au tableau du PO, en français et en arabe, aux espaces insécables près.
- **Sans JavaScript** : ✅ texte présent, lien ordinaire vers le bouton, second envoi refusé de même.
- **Mise en page** : ✅ axe, 320 px à 200 %, français et arabe ; capture 05 refaite et regardée dans les trois thèmes.
- **Avec la visio** : ✅ P3 inchangé, `vos-creneaux` non modifié et vert.
- **BUG-059** : ✅ fiche claire et reproductible ; gravité mineure juste.

| Commande | Résultat |
|---|---|
| Tests unitaires et d'intégration touchés (`domain`, `web`, `i18n`) | 392, 63 et 279 réussis |
| e2e `creneaux-sans-visio` et `captures-059r` (sans les captures 320 px) | 54 réussis, dont 2 essais ajoutés |
| e2e `vos-creneaux` | 126 réussis, 2 sautés |

**Contre-épreuves**, site reconstruit, toutes rouges puis annulées : texte non relié au bouton ; tous les liens vers la première plage ; texte et lien gardés après « Passer sur place ».

**Mineur, non bloquant**
1. L'ordre des liens n'est pas toujours celui de la semaine, contrairement à la note de correction : une plage ajoutée à la main vient en dernier (mesuré : « Mercredi », puis « Lundi »). Chaque lien mène quand même au bon bouton.
2. `weekly-schedule.ts`, commentaire d'`applyPreset` : une ligne dépasse encore 110 colonnes.

**Non vérifié** : `pnpm check` après la correction et la fusion de `develop` (à la CI), appareil réel, lecteur d'écran.

### Recette PO, verdict final (2026-12-28) : accepté
Captures 05 refaites, vues dans le thème Argile (fr et ar, téléphone et ordinateur). `videoRange` et `videoRangeLink` sont identiques aux textes demandés, en fr et en ar. « Samedi » a sa majuscule, les heures arabes se lisent de gauche à droite, rien n'est coupé.

**Écarts acceptés**
1. Sur ordinateur, le texte est sous la ligne entière : il reste dans le cadre de la plage, donc sans ambiguïté.
2. Après « Passer sur place », la phrase générale de l'encadré reste jusqu'au prochain envoi : elle reste vraie, rien n'est encore enregistré, et elle rappelle d'enregistrer. Le lien et le texte de la plage disparaissent.

### Validation du porteur (2026-12-28)
Captures validées (« Valider 059-r »). Les deux remarques mineures de la dernière vérification (ordre des liens, commentaire trop long) sont traitées avec BUG-059 : liens dans l'ordre de la semaine, puis des heures, avec un test ; commentaires recoupés.
