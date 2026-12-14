# Ticket 003 — Logique métier : créneaux libres et fuseaux horaires

- **Statut** : terminé — fusionné dans develop (2026-12-14)
- **Taille** : M
- **Étape** : 1 — Les fondations
- **Ticket parent** : aucun
- **Dépendances** : 001
- **Besoins** : périmètre points 1 et 3 ; architecture parties 6.1 (créneaux libres) et 6.2 ; ADR 006
- **Recette PO** : requise (valeurs par défaut : durée d'un rendez-vous, délai minimal pour réserver, horizon de réservation)
- **Branche** : `feature/003-creneaux-fuseaux`

## Besoin (porteur)
« On réserve un créneau, et la visio a lieu le jour du rendez-vous » (modèle Doctolib, `CLAUDE.md`). Certains clients vivent à l'étranger : une erreur d'une heure fait rater le rendez-vous.

## Objectif
`packages/domain` sait calculer les créneaux libres d'un professionnel et formater une heure pour le client et le professionnel, en fonctions pures (sans base ni réseau), couvertes par des tests.

## Critères d'acceptation
- [x] CA1 : fonction de calcul des créneaux libres : créneaux hebdomadaires (heure locale + fuseau IANA du professionnel) découpés selon la durée, convertis en instants UTC, moins les rendez-vous non annulés, moins le passé et le délai minimal, jusqu'à l'horizon. **Chaque créneau libre porte le mode de sa plage** (`VIDEO` ou `IN_PERSON`) ; deux plages du même jour en modes différents donnent des créneaux de modes différents (test).
- [x] CA2 : cas de référence calculés à la main et écrits dans la partie « Réalisation », rejoués en test : professionnel à `Africa/Casablanca` (UTC+0), client à `Europe/Paris` en heure d'hiver et d'été, client à `America/Toronto` ou `America/Montreal`.
- [x] CA3 : formatage d'une heure côté serveur : heure du client dans son fuseau ; si les fuseaux diffèrent, l'heure du professionnel en plus (« 18 h 00 à Paris — 17 h 00 au Maroc », forme exacte à fixer par le PO et le designer) ; en `fr` et `ar` ; chiffres occidentaux en arabe sauf décision contraire du designer. *(Fait pour le domaine, qui rend les morceaux. Textes fixés par le PO le 2026-12-14, voir « Textes exacts » ; l'assemblage de la phrase à l'écran est reporté au ticket 014, puis 015, 021-c, 021-e et 027-b.)*
- [x] CA4 : fuseau inconnu ou invalide envoyé par le navigateur : repli sur le fuseau du professionnel, sans erreur.
- [x] CA5 : limites testées : créneau qui finit exactement à la fin de la plage ; plage plus courte que la durée ; rendez-vous annulé qui libère le créneau ; minuit ; dernier jour de l'horizon.
- [x] CA6 : les valeurs par défaut (durée, délai minimal, horizon) sont des constantes nommées, regroupées, avec la valeur fixée par le PO dans ce ticket.
- [x] CA7 : couverture ≥ 90 % des lignes de ces fonctions ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : aucun créneau défini, aucun créneau libre
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : durée de 5 min et de 8 h, horizon de 0 jour
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `time.oneZone` (une seule heure : client au Maroc, à la même heure que le Maroc, ou fuseau du client inconnu) | fr : « {time} (heure du Maroc, GMT) » — ar : « {time} (بتوقيت المغرب، GMT) » | ☑ 2026-12-14 |
| `time.twoZones` (forme « heure du client — heure du professionnel », même jour) — **non utilisé en V1 (décision 25)** | fr : « {clientTime} chez vous ({proTime} au Maroc) » — ar : « {clientTime} بتوقيتكم ({proTime} بتوقيت المغرب) » | ☑ 2026-12-14 |
| `time.twoZonesOtherDay` (le jour du Maroc diffère de celui du client, `dayOffset` ≠ 0) — **non utilisé en V1 (décision 25)** | fr : « {clientTime} chez vous ({proTime} au Maroc, {proDate}) » — ar : « {clientTime} بتوقيتكم ({proTime} بتوقيت المغرب، {proDate}) » | ☑ 2026-12-14 |

Variables : `{time}`, `{clientTime}`, `{proTime}` = heures rendues par `formatTimeForClient` (« 18 h 00 » / « 18:00 ») ; `{proDate}` = date du rendez-vous **au Maroc**, jour de la semaine, jour et mois, sans année : « mardi 19 janvier » / « الثلاثاء 19 يناير » (règle des dates de `docs/design/principes.md`). Exemples : « 18 h 00 chez vous (17 h 00 au Maroc) » ; « 21 h 00 chez vous (2 h 00 au Maroc, mardi 19 janvier) ». Ces textes ne s'emploient que si le fuseau du professionnel est un fuseau du Maroc (`Africa/Casablanca`, `Africa/El_Aaiun`) : c'est le cas de tous les professionnels en V1 (ticket 009, CA5). Les noms de fuseau d'`Intl` (`zoneLabel`) ne sont **jamais affichés**. Arabe : forme polie au pluriel (`docs/design/principes.md`, partie 3), à relire par le porteur sur les captures du ticket 014.

## Hors périmètre
- Congés, jours bloqués, rendez-vous ajouté à la main (partie 13.4).
- Écrans (tickets 010 et 014).

## Questions au porteur
Aucune (les valeurs par défaut sont fixées par le PO, partie 13.3 de l'architecture).

## Décisions
- 2026-12-14, PO : durée d'un rendez-vous par défaut **60 minutes** ; durées proposées 15, 30, 45, 60, 90, 120 minutes [P] (`docs/sources.md`, S-001, S-002).
- 2026-12-14, PO : délai minimal avant de pouvoir réserver **4 heures** [P] (S-003).
- 2026-12-14, PO : horizon de réservation **30 jours glissants** à partir de maintenant [P] ; raison principale : en V1 le professionnel ne peut pas bloquer ses congés (S-004).
- 2026-12-14, PO : si le porteur accepte la question 5, le mode (visio ou sur place) vient de la plage horaire et accompagne chaque créneau libre calculé.
- 2026-12-14, porteur : question 5 acceptée (« Oui, par plage horaire », décision 20.4) ; CA1 précisé en conséquence (architecte).
- 2026-12-14, architecte : le délai minimal de 4 heures est le même en recette et en production ; aucune variable pour le réduire (essai des rappels : ticket 021-z, CA4).
- 2026-12-14, PO (recette) : textes `time.oneZone`, `time.twoZones`, `time.twoZonesOtherDay` fixés en `fr` et `ar` (partie « Textes exacts ») [P] (S-019). L'heure du client est désignée par « chez vous » / « بتوقيتكم », pas par un nom de lieu : le client lit sa propre heure, sur son propre téléphone ; seul le Maroc est nommé. Registre poli (vouvoiement, forme polie au pluriel en arabe) conforme à la décision 15.4.
- 2026-12-14, PO (recette) : on n'affiche **jamais** les noms de fuseau d'`Intl` (« heure : France », « heure : Toronto ») [P], pour trois raisons : la forme « heure : France » est maladroite ; un client de Montréal lirait « Toronto » (le fuseau `America/Toronto` couvre la plupart de l'Ontario et du Québec [F] base IANA, `zone1970.tab`) ; et la base IANA range le fuseau `Africa/El_Aaiun` (Laâyoune, Dakhla) sous le code de pays « EH » [F] `zone1970.tab` : un nom de pays tiré de cette base ne doit jamais apparaître pour une ville du Maroc [P]. `zoneLabel` peut rester dans le domaine, inutilisé à l'écran.
- 2026-12-14, PO (recette) : quand le jour diffère entre le client et le Maroc, on écrit la **date du Maroc en entier** (« mardi 19 janvier »), jamais « la veille » ou « le lendemain », trop faciles à lire à l'envers [P] (S-019). Les jours proposés au client (écran C1) sont ceux **de son calendrier** à lui.
- 2026-12-14, PO (recette) : « fuseaux différents » = heure différente à cet instant (un client à Londres voit une heure en hiver, deux en été) : accepté [P]. Quand une seule heure est affichée, elle est toujours dite « heure du Maroc » (`time.oneZone`) : c'est vrai aussi pour Londres en hiver et pour un fuseau du client inconnu (repli sur le fuseau du professionnel).
- 2026-12-14, PO (recette) : retour à l'heure d'hiver dans le pays du client (deux créneaux à la même heure locale, par ex. « 1 h 30 » deux fois à Montréal le 07/11/2027) : accepté sans texte de plus ; cas très rare (créneau au Maroc entre 5 h et 7 h un dimanche, ou entre 0 h et 2 h pour Paris). Ce qui les distingue : l'heure du Maroc, écrite **sur chaque créneau** dès qu'elle diffère (règle reportée au ticket 014) [P].
- 2026-12-14, PO (recette) : heures des rendez-vous toujours avec les minutes (« 9 h 00 », « 09:00 ») : une liste de créneaux reste alignée et une heure dans un message ne se lit pas de travers [P] ; la maquette P3 écrit « 9 h » pour les plages saisies par le professionnel : au designer de confirmer la forme des créneaux au ticket 014.
- 2026-12-14, PO (recette) : bornes comprises pour le délai minimal et l'horizon (un créneau qui commence exactement à maintenant + 4 h ou + 30 jours est proposé) ; horizon compté en 30 × 24 h (sans effet au Maroc) : acceptés [P] (S-003, S-004).
- 2026-12-14, PO (recette) : découpe depuis le début de la plage, un créneau finit au plus tard à la fin de la plage ; heure sautée au changement d'heure avancée, heure doublée prise une fois : acceptés [P] (S-020).
- 2026-12-14, PO : décision 25 du porteur (« d'abord le Maroc seulement ») : en V1, toutes les heures montrées au client (écrans, rappels, messages) sont l'heure du Maroc, avec `time.oneZone` ou la note « Heures du Maroc (GMT) » (ticket 014) ; `time.twoZones` et `time.twoZonesOtherDay` ne sont pas utilisés, ni les règles « chez vous », « calendrier du client » et « heure du Maroc sur chaque créneau » ci-dessus [P] (S-026, qui remplace S-019 en V1). Le code de ce ticket ne change pas : le calcul des fuseaux reste en place, sans être affiché, pour plus tard si la diaspora le demande.

## Réalisation (développeur, 14/12/2026)

Tout est dans `packages/domain/src/slots/`, en fonctions pures (aucune base, aucun réseau) ; `src/index.ts` ne reçoit qu'une ligne (`export * from "./slots"`). `src/time/time-zone.ts` n'est pas modifié (seulement réutilisé).

- **Créneaux libres (CA1, CA5)** : `computeFreeSlots({ timeZone, durationMin, weeklyAvailability, appointments, now, minNoticeMin?, horizonDays? })` rend une liste triée de `{ startsAt, endsAt, mode }` (instants UTC, mode `VIDEO`/`IN_PERSON` de la plage). Chaque plage est placée sur chaque jour, dans le fuseau du professionnel, convertie en UTC, découpée depuis son début ; un créneau doit finir au plus tard à la fin de la plage. Retirés : chevauchement avec un rendez-vous non annulé (`status !== "CANCELLED"`), début avant `now + 4 h`, début après `now + 30 jours`. Les deux limites sont **comprises** (un créneau qui commence exactement à `now + 4 h` ou à `now + 30 j` est proposé). `now` est un paramètre : la fonction reste pure.
- **Valeurs par défaut (CA6)** : `slot-settings.ts` regroupe `DEFAULT_APPOINTMENT_DURATION_MIN = 60`, `APPOINTMENT_DURATION_CHOICES_MIN = [15, 30, 45, 60, 90, 120]`, `MIN_BOOKING_NOTICE_MIN = 240`, `BOOKING_HORIZON_DAYS = 30`, `DEFAULT_PROFESSIONAL_TIME_ZONE = "Africa/Casablanca"`, `WEEKDAYS_FROM_MONDAY = [1, 2, 3, 4, 5, 6, 0]` (semaine du lundi, pour les écrans 010 et 014).
- **Fuseau du client (CA4)** : `resolveClientTimeZone(valeurReçue, fuseauDuPro)` garde le fuseau du navigateur s'il est reconnu (nom IANA remis en forme : `europe/paris` → `Europe/Paris`), sinon rend celui du professionnel, sans erreur (texte vide, inventé, décalage fixe `+01:00`, nombre, absent…). `normalizeTimeZone` est exportée pour valider un fuseau à l'enregistrement.
- **Formatage (CA3)** : `formatTimeForClient({ instant, clientTimeZone, professionalTimeZone, locale })` rend `client: { timeZone, time, zoneLabel }` et `professional` (même forme + `dayOffset`) **seulement si l'heure du professionnel diffère à cet instant**, sinon `null`. Heures sur 24 h : « 18 h 00 » en `fr` (espaces insécables, heure sans zéro devant : « 9 h 05 »), « 18:00 » en `ar` (chiffres occidentaux, « 09:05 »). `zoneLabel` vient de la base de langues de `Intl` : « heure : France », « heure : Maroc », « توقيت فرنسا », « توقيت المغرب ». `dayOffset` = jour du client moins jour du professionnel (−1 : la veille pour le client ; +1 : le lendemain).

### Cas de référence calculés à la main (CA2, rejoués dans `reference-cases.test.ts`)
Professionnel à `Africa/Casablanca` (UTC+0 toute l'année depuis le 2026-09-20), plage du mardi 17 h – 19 h en visio et du lundi 10 h – 12 h sur place, rendez-vous de 60 min, délai 4 h.

| Cas | Calcul | Client à Paris | Client à Montréal (`America/Montreal` / `America/Toronto`) |
|---|---|---|---|
| Hiver : maintenant = lundi 18/01/2027 8 h | Lundi 10 h et 11 h < 8 h + 4 h → retirés. 1ᵉʳ créneau : mardi 19/01 17 h Maroc = 17:00 UTC, visio | UTC+1 → **18 h 00** (+ « 17 h 00 » du professionnel) ; en arabe « 18:00 » / « 17:00 » | UTC−5 → **12 h 00** (+ « 17 h 00 ») |
| Entre les deux changements d'heure : mardi 16/03/2027 | 17 h Maroc = 17:00 UTC | Encore à l'heure d'hiver (passage le 28/03) → **18 h 00** | Déjà à l'heure d'été depuis le 14/03 (UTC−4) → **13 h 00** |
| Été : mardi 06/07/2027 | 17 h Maroc = 17:00 UTC | UTC+2 → **19 h 00** (+ « 17 h 00 ») | UTC−4 → **13 h 00** |
| Ramadan 2027 : lundi 15/02/2027 (maintenant = dimanche 14/02 8 h) | 10 h sur place au Maroc = **10:00 UTC** (plus aucun changement d'heure au Maroc) | **11 h 00** | — |
| Client au Maroc | même fuseau | une seule heure : « 17 h 00 », `professional = null` | — |

Avant le 2026-09-20, le Maroc était à UTC+1 : le même 17 h aurait valu 16:00 UTC. Le garde-fou de l'ADR 006 (ticket 001) reste en place.

### Fichiers modifiés
- `packages/domain/src/index.ts` (une ligne)
- `packages/domain/src/slots/` (nouveau) : `slot-settings.ts`, `zoned-time.ts`, `free-slots.ts`, `client-time-zone.ts`, `format-time.ts`, `index.ts`, et les tests `zoned-time.test.ts`, `free-slots.test.ts`, `client-time-zone.test.ts`, `format-time.test.ts`, `reference-cases.test.ts`
- ce ticket

### Comment tester
- `pnpm --filter @rdv/domain test` : 80 tests (dont 73 nouveaux), couverture du paquet 100 % des lignes (97,6 % des branches).
- Suite complète le 14/12/2026 dans le worktree : `pnpm check` vert (format, lint, types, tests : racine 30, domain 80, db 2, web 10 ; build) ; `pnpm test:e2e` vert (16/16).
- Conditions de vérification : état vide (aucune plage → aucun créneau ; tout est pris → aucun créneau), durées de 5 min et de 8 h, horizon de 0 jour : testés. Les autres conditions (thème, police, petit écran, hors ligne) sont sans objet : aucun écran dans ce ticket.

### Points d'attention pour la revue
1. **Texte `time.twoZones` non fixé** : le PO ne l'a pas encore écrit (fr, ar). Le domaine ne fabrique pas la phrase ; il rend ses morceaux (`client.time`, `client.zoneLabel`, `professional.time`, `professional.zoneLabel`, `professional.dayOffset`) que la clé assemblera (ticket 007 / 014). À trancher par le PO et le designer : utiliser les noms de `Intl` (« heure : France ») ou des textes à nous (« à Paris », « au Maroc ») ; et que dire quand le jour diffère (`dayOffset` ≠ 0, ex. 2 h au Maroc = 21 h la veille à Montréal).
2. **Montréal** : `America/Montreal` est un ancien nom ; `Intl` le ramène à `America/Toronto` et le nom affiché est « heure : Toronto ». Même heure, mais le mot « Toronto » peut surprendre un client de Montréal ; un argument de plus pour des textes à nous.
3. **« Fuseaux différents » = heure différente à cet instant** : un client à Londres en hiver (même heure que le Maroc) ne voit qu'une heure ; en été il en voit deux.
4. **Changement d'heure** (professionnel hors du Maroc) : la plage est découpée en durée réelle ; une heure murale sautée est avancée, une heure doublée prend la première (comme `Temporal`, option « compatible »). Testé sur Paris les 28/03 et 31/10/2027.
5. **Plages** : « 00:00 » ou « 24:00 » en fin de plage = minuit à la fin du jour (une plage ne passe pas minuit, maquette P3) ; une plage vide ou à l'envers ne donne rien ; deux plages qui se chevauchent (interdit par l'architecture) donnent des créneaux au même début rendus une seule fois. Une heure mal écrite, une durée non entière ou nulle, un jour hors 0–6 ou un fuseau du professionnel inconnu lèvent une `RangeError` (erreur de programmation, les données sont validées à l'enregistrement).
6. **Statut du rendez-vous** : typé `string` ici (seul `CANCELLED` libère le créneau) pour ne pas doubler le type des statuts du ticket 004, développé en même temps ; à resserrer sur ce type après les deux fusions.
7. **Branche** : `feature/003-creneaux-fuseaux` (nom donné au lancement), au lieu de `feature/003-logique-creneaux-fuseaux` prévu dans la fiche ; la fiche est corrigée.
8. **Recette PO requise** : valeurs par défaut (CA6) et texte `time.twoZones`.

## Revue + QA (2026-12-14)

**Verdict : vert.** Calculs justes (recalculés hors du code), règles et valeurs conformes à l'architecture et à `docs/sources.md`, aucun bloquant ; CA3 reste ouvert pour la seule phrase finale, qui attend le texte du PO.

Branche de QA : `qa/003` (worktree `rdv-pro-003-qa`), partie de `feature/003-creneaux-fuseaux` (3bfe8b7).

### Suite complète
- Commandes : `pnpm install --frozen-lockfile`, `pnpm check`, puis `E2E_PORT=3113 pnpm test:e2e`.
- Résultat sur le code du développeur : format, lint (0 avertissement), types et build verts ; tests racine 30, domain 80, db 2, web 10 ; e2e 16/16 ; 0 échec, 0 ignoré.
- Avec les tests ajoutés par la QA : domain 89 (7 fichiers), suite complète relancée verte (voir plus bas). Couverture du paquet domain : 100 % des lignes, 97,6 % des branches.

### Critères d'acceptation
- CA1 : ✅ lecture de `free-slots.ts` + tests « découpe une plage… », « donne à chaque créneau le mode de sa plage… » (visio et sur place le même jour), délai, horizon, annulés ; contre-épreuves 1 à 3.
- CA2 : ✅ les quatre cas du tableau recalculés par la QA avec deux sources indépendantes du code (`Intl.DateTimeFormat` avec décalage affiché, et base de fuseaux de Windows) : hiver 17:00 UTC = Paris 18 h, Montréal 12 h ; 16/03/2027 = Paris 18 h, Montréal 13 h ; été = Paris 19 h, Montréal 13 h ; ramadan, lundi 15/02/2027 10 h au Maroc = 10:00 UTC = Paris 11 h. Les deux sources mettent bien le Maroc à UTC+0 ces jours-là (Node : base IANA 2026e). Rejoués dans `reference-cases.test.ts`.
- CA3 : ⚠️ partiel, laissé non coché à juste titre. Heure du client, heure du professionnel seulement si elle diffère, `fr` (« 18 h 00 », espaces insécables vérifiés octet par octet) et `ar` (« 18:00 », chiffres occidentaux, noms de fuseaux en `ar-MA-u-nu-latn`) : ✅ testés. La phrase « … à Paris — … au Maroc » attend la clé `time.twoZones` (PO). Avis QA : ce n'est pas un défaut du code ; le domaine rend les morceaux, la phrase s'assemble à l'écran. Le PO fixe le texte en recette, ou le chef de projet reporte explicitement la phrase au ticket qui affiche l'heure (007 ou 014), pour qu'elle ne se perde pas.
- CA4 : ✅ `client-time-zone.test.ts` (inventé, vide, espaces, décalage fixe, nombre, `null`, objet, texte de 200 signes) et `format-time.test.ts` (repli en arabe).
- CA5 : ✅ fin exacte de plage, plage trop courte, annulé qui libère, minuit (« 00:00 », « 24:00 »), dernier jour de l'horizon (limite comprise), tous testés ; la QA ajoute le dernier jour vu dans le fuseau du professionnel (D-08).
- CA6 : ✅ `slot-settings.ts` : 60 min (S-001), 15/30/45/60/90/120 (S-002), 240 min = 4 h (S-003), 30 jours (S-004), semaine du lundi (S-012) ; mêmes valeurs que la partie « Décisions ». Test de valeurs renforcé (D-09 : ordre complet des sept jours).
- CA7 : ✅ couverture 100 % des lignes ; suite complète verte.

### Conditions de vérification
- États vides (aucune plage, tout pris) : ✅ ; valeurs extrêmes (5 min, 8 h, horizon 0) : ✅ ; thème, police agrandie, petit écran, hors ligne, usage réel : sans objet (aucun écran).
- Changement d'heure dans le fuseau du client : ✅ ajouté par la QA (Paris 28/03 et 31/10/2027, Montréal 14/03 et 07/11/2027).
- Performance (30 jours) : mesurée à la main, 14 plages de 12 h, créneaux de 5 min, 300 rendez-vous : 5 017 créneaux en 40 à 50 ms ; cas réaliste (60 min) : 36 ms. Suffisant.

### Revue de code
Bloquant :
- (aucun)

Important (à régler à la fusion avec le ticket 004, développé en parallèle) :
- `packages/domain/src/index.ts` : conflit de fusion certain avec 004 (les deux ajoutent leurs exports ; essai `git merge-tree`). Résolution simple : garder les deux blocs. Aucun nom exporté en double entre les deux tickets (vérifié).
- `free-slots.ts:12` `AvailabilityMode` et `AppointmentMode` du ticket 004 (`appointment-status.ts:15`) sont le même type `"VIDEO" | "IN_PERSON"` ; le créneau libre est recopié dans le rendez-vous : n'en garder qu'un (l'un alias de l'autre), dans le premier ticket fusionné après les deux.
- `free-slots.ts:30` `ExistingAppointment.status: string` → à resserrer en `AppointmentStatus` (ticket 004) ; garder la comparaison avec `CANCELLED`. Le ticket 002 (en cours) déclare aussi `AppointmentMode` et `AppointmentStatus` en enum Prisma : mêmes valeurs à garder.

Mineur :
- `free-slots.ts:108` horizon = 30 × 24 h exactement, et non 30 jours de calendrier : pour un professionnel dans un fuseau à changement d'heure, la limite bouge d'une heure. Sans effet au Maroc ; à écrire dans la doc de la fonction si on le garde.
- `free-slots.ts:81` un `now` invalide (`new Date("x")`) rend une liste vide sans erreur, alors que les autres paramètres invalides lèvent une `RangeError`. Proposition : vérifier `now` comme les autres.
- `client-time-zone.ts:15` le commentaire dit les décalages fixes refusés, mais `Etc/GMT-1` ou `EST5EDT` (noms IANA de décalage fixe ou anciens) sont acceptés. Sans risque réel (un navigateur envoie un nom de ville) ; préciser le commentaire.
- `free-slots.ts:132` seuls deux créneaux au **même** début sont dédoublonnés ; deux plages qui se chevauchent avec des débuts différents donneraient des créneaux qui se chevauchent. L'architecture interdit ce chevauchement : la validation à l'enregistrement (ticket 010) doit le garantir.
- `time/time-zone.ts` (code du ticket 001, non modifié) crée un `Intl.DateTimeFormat` à chaque appel ; c'est l'essentiel du temps de calcul. Un cache par fuseau est possible si la page de réservation devient lente ; pas utile aujourd'hui.
- `client-time-zone.test.ts:12` « ancien nom (America/Montreal) » ne vérifie que « non nul » (le nom rendu dépend de la version d'ICU) : acceptable.

Pureté de `packages/domain` : ✅ aucun import hors du paquet, seulement `Intl` ; règle de lint et `module-boundaries.test.ts` verts. Conventions (`kebab-case`, `…Min`, `…At`, `timeZone`, intitulés de tests en français, commentaires en français) : ✅. Commits : aucune mention d'IA ni de co-auteur.

### Petites corrections faites par la QA (commit séparé)
- Aucune dans le code. Ajouts : tests (commit `test(domain): changements d'heure…`) et `docs/tests.md` § 3.

### Tests ajoutés par la QA
`packages/domain/src/slots/daylight-saving.test.ts` (9 tests) :
- D-01 : client à Paris le 28/03/2027 ; créneaux 0, 1, 2 h au Maroc → 1 h, 3 h, 4 h à Paris.
- D-02 : client à Montréal le 14/03/2027 : 6 h UTC = 1 h, 7 h UTC = 3 h.
- D-03, D-04 : retour à l'heure d'hiver (Montréal 07/11, Paris 31/10) : même heure affichée deux fois.
- D-05 : la veille à Montréal le 28/03 (`dayOffset` −1, déjà en heure d'été).
- D-06, D-07 : professionnel à Toronto, plages coupées par le changement d'heure (2 et 3 créneaux).
- D-08 : professionnel à Auckland : le dernier jour de l'horizon est pris dans son fuseau, pas en UTC (aucun test du développeur ne le prouvait : contre-épreuve 3).
- D-09 : ordre des jours du lundi au dimanche (S-012).

### Contre-épreuves
1. `free-slots.ts:130` `startMs < earliestStartMs` → `<=` : 3 tests échouent (délai de 4 h, limite comprise, créneau passé).
2. `free-slots.ts:109` statut annulé ignoré (tous les rendez-vous occupent) : « rend libre le créneau d'un rendez-vous annulé » échoue.
3. `free-slots.ts:118` dernier jour calculé en UTC : seul D-08 (QA) échoue.
4. `format-time.ts:91` « même heure » remplacé par « même nom de fuseau » : le test « Londres en hiver » échoue.
5. `zoned-time.ts:61` heure sautée avec le décalage d'après : « avance une heure sautée… » échoue.
Chaque mutation annulée (`git checkout` du fichier) ; `git diff` vide ensuite.

### Points pour la recette PO (la QA ne tranche pas)
- Texte de `time.twoZones` (fr, ar) et choix entre les noms de `Intl` (« heure : France », « توقيت فرنسا ») et des textes à nous (« à Paris », « au Maroc »).
- Client à Montréal : `Intl` nomme le fuseau « heure : Toronto » / « توقيت تورونتو » (et ramène `America/Montreal` à `America/Toronto`).
- Jour différent (`dayOffset` ≠ 0) : que dire au client (« la veille », la date complète…).
- Retour à l'heure d'hiver chez le client : deux créneaux peuvent afficher la même heure (« 1 h 30 » deux fois à Montréal le 07/11/2027) ; l'heure du Maroc, affichée en plus, les distingue.
- « Fuseaux différents » = heure différente à cet instant (Londres : une heure en hiver, deux en été).

### Non vérifié
- Essai sur appareil : sans objet (aucun écran).
- Comportement sur un serveur dont la base de fuseaux serait ancienne (avant 2026c) : non testé ici ; le garde-fou S-R01 (ticket 001) le détecte.

## Recette PO (14/12/2026)
**Verdict : accepté avec réserves**, **sur dossier** (lecture du ticket, de la revue + QA, de `packages/domain/src/slots/format-time.ts` et des cas de référence ; aucun écran, pas d'appareil).
- Comportement : juste. Valeurs conformes aux décisions du PO (60 min, 15 à 120 min, 4 h, 30 jours, lundi) ; cas de référence (Maroc UTC+0, Paris hiver et été, Montréal, ramadan 2027) justes, recalculés par la QA hors du code ; repli sur le fuseau du professionnel sans erreur ; changements d'heure du client couverts par la QA.
- Textes : `time.oneZone`, `time.twoZones`, `time.twoZonesOtherDay` fixés en `fr` et `ar` (partie « Textes exacts »), prudents (le Maroc est toujours écrit en clair, jamais de « la veille » ambigu), vouvoiement et forme polie en arabe. Les noms de fuseau d'`Intl` ne sont pas affichés (partie « Décisions »).
- Utile à l'utilisateur dans ses conditions d'usage réelles : oui. Le client de la diaspora lit d'abord **son** heure, et l'heure du Maroc le protège d'une erreur d'une heure (téléphone mal réglé, voyage, changement d'heure). Le client au Maroc ne voit qu'une heure.
- Sources : S-001 à S-004 et S-012 déjà au registre ; ajoutés le 2026-12-14 : S-017 (fuseau par défaut du professionnel), S-019 (affichage des heures), S-020 (découpe des plages) ; S-003 et S-004 précisés (bornes comprises).
- Suite (réserves, écrites dans les tickets qui les reprennent, dépôt principal, branche `docs/recette-003-004`) :
  - **014** : assembler les textes `time.*` ; heure du Maroc sur chaque créneau quand elle diffère ; jours du calendrier du client ; date du Maroc fournie par le serveur quand le jour diffère ; « heure du Maroc » dite une fois quand une seule heure est affichée (premier affichage compris) ; aucun nom de fuseau d'`Intl` ; « Maroc » seulement pour un fuseau du Maroc ; forme « 9 h 00 » à confirmer avec le designer ; parenthèses vérifiées en arabe sur capture.
  - **015, 021-e, 027-b** : récapitulatif avec les mêmes textes `time.*` (lignes ajoutées à 021-c pour les messages ; 015, 021-e et 027-b renvoient déjà au ticket 003).
  - **021-c** : format de l'heure dans les messages = textes `time.*`.
  - Pour le tech-lead (pas une réserve métier) : resserrer `ExistingAppointment.status` et unifier `AvailabilityMode` / `AppointmentMode` après la fusion de 003 et 004 (revue + QA, « Important »).

## PR
**PR locale** (pas de dépôt distant), revue par le tech-lead le 2026-12-14 : diff `develop...feature/003-creneaux-fuseaux`.

- **Forme** : un seul ticket ; 6 commits au format `type(portée): résumé` avec `Ticket : 003` ; aucune mention d'IA ni de co-auteur ; aucun secret ni chemin du poste ; fichiers dans le périmètre (`packages/domain/src/slots/`, une ligne dans `packages/domain/src/index.ts`, `docs/tests.md`, ce ticket). Écart de nom de branche (`feature/003-creneaux-fuseaux`) justifié et corrigé dans la fiche.
- **Mise à jour** : `git merge develop` (sans rebase), sans conflit.
- **Vérifications** : CI non exécutée (pas de dépôt distant) ; la suite locale fait foi. Après la mise à jour, `pnpm install --frozen-lockfile` puis `pnpm check` : vert (format, lint 0 avertissement, types ; tests racine 30, domain 89, db 2, web 10 ; couverture `domain` 100 % des lignes, seuil 90 % ; build).
- **4 conditions** : (1) revue + QA verte écrite dans le ticket : oui ; (2) CI : sans dépôt distant, suite locale verte ; (3) changement visible : sans objet (aucun écran) ; (4) accord du porteur : non applicable (PR locale). Recette PO : acceptée avec réserves, réserves reportées dans les tickets concernés (fusion `docs/recette-003-004`).
- **Points suivis** : conflit attendu avec 004 dans `packages/domain/src/index.ts` (traité à la fusion de 004) ; doublons de types (`AvailabilityMode`/`AppointmentMode`, `DisplayLocale`/`MessageLocale`, `ExistingAppointment.status` en texte libre) confiés au ticket 038.
- **Décision** : **approuvée**, fusionnée dans `develop` le 2026-12-14 (`git merge --no-ff`).
- 2026-12-14, chef de projet : décision 26 du porteur : sur les écrans du client et dans les rappels, le fuseau est précisé : « heure du Maroc, GMT » (fr) / « بتوقيت المغرب، GMT » (ar, à faire relire) ; aucune mention de l'heure sur les écrans du professionnel.
