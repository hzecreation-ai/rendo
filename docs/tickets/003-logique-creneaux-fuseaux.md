# Ticket 003 — Logique métier : créneaux libres et fuseaux horaires

- **Statut** : en revue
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
- [ ] CA3 : formatage d'une heure côté serveur : heure du client dans son fuseau ; si les fuseaux diffèrent, l'heure du professionnel en plus (« 18 h 00 à Paris — 17 h 00 au Maroc », forme exacte à fixer par le PO et le designer) ; en `fr` et `ar` ; chiffres occidentaux en arabe sauf décision contraire du designer. *(Fait sauf la phrase finale, qui attend le texte de la clé `time.twoZones` : voir « Points d’attention », 1.)*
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
| `time.twoZones` (forme « heure du client — heure du professionnel ») | à fixer par le PO (fr, ar) | ☐ |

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

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
