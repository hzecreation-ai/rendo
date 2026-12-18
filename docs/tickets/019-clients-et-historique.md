# Ticket 019 — Clients, historique et nombre de rendez-vous (écrans P7 et P8)

- **Statut** : terminé — fusionné dans develop (18/12/2026, PR #72)
- **Taille** : M
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 016-a (menu ; découpage du 016 le 2026-12-15) ; 015 (`Appointment.bookedName`) ; identité visuelle validée ; maquettes des écrans P7 et P8 validées
- **Besoins** : périmètre point 6 ; principe « statistiques et historique » ; architecture parties 5.2 (statistiques calculées à la volée), 7.2 (P7, P8), 9.3
- **Recette PO** : requise (quels nombres afficher, périodes, textes)
- **Branche** : `feature/019-clients-historique`

## Besoin (porteur)
« Statistique on le garde, historique de rdv pour quel client... » (décision 9) ; « Le professionnel retrouve l'historique par client et le nombre de ses rendez-vous » (décision 16.6).

## Objectif
Le professionnel voit la liste de ses clients avec le nombre de rendez-vous de chacun et le nombre total de ses rendez-vous ; en ouvrant un client, il voit son historique (passés et à venir) et ses nombres.

## Critères d'acceptation
- [ ] CA1 : écran P7 conforme à la maquette : liste des clients (nom, nombre de rendez-vous, dernier ou prochain rendez-vous) ; action principale : ouvrir un client.
- [ ] CA2 : nombre total de rendez-vous du professionnel, par période et par statut (périodes et statuts fixés par le PO dans ce ticket) ; calculé par requête, sans table dédiée.
- [ ] CA3 : écran P8 conforme à la maquette : nom, numéro, nombre de rendez-vous par statut, liste des rendez-vous passés et à venir ; action principale : voir un rendez-vous (P6).
- [ ] CA4 : seuls les clients et rendez-vous du professionnel connecté (test « A ne voit rien de B »).
- [ ] CA5 : listes longues utilisables (pagination ou chargement progressif) ; tri stable.
- [ ] CA6 : un rendez-vous passé non annulé compte comme « passé » (`COMPLETED` calculé) ; `NO_SHOW` n'apparaît jamais.
- [ ] CA7 : tests automatiques (comptages calculés à la main sur le jeu de démonstration, cloisonnement, Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite pour P7 et pour P8, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : aucun client
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : 1 000 clients, client avec 200 rendez-vous, client avec zéro rendez-vous à venir
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-18, d'après la partie 9 de `docs/design/maquettes/p7-clients.md` et `p8-fiche-client.md` (maquettes validées par le porteur, décision 50). **Arabe à faire relire par un locuteur natif avant le code.** Français : espaces insécables selon S-038 (dans les JSON ; ici, espaces ordinaires). Pluriels en ICU ; en arabe, mêmes formes que `proAgenda.dayCount` (zéro, un, deux, 3 à 10, 11 à 99, autre). Nom du produit en arabe : روندو (décision 29). Les clés de la suppression d'un client (`proClient.delete.*`, `proClient.deleteConfirm.*`, `proClient.deleted`…) sont dans la fiche 035.

Clés renommées par rapport à la maquette (une clé ne peut pas être à la fois un texte et un groupe dans les JSON) : `proClient.upcoming` → `proClient.upcoming.title` ; `proClient.past` → `proClient.history.title` ; `proClient.past.empty` → `proClient.history.empty`.

**P7 — Vos clients**

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proNav.clients` (entrée du menu, absente des JSON) | Clients | الزبائن | ☑ 2026-12-18 |
| `proClients.pageTitle` (onglet) | Vos clients · Rendo | زبائنكم · روندو | ☑ 2026-12-18 |
| `proClients.title` | Vos clients | زبائنكم | ☑ 2026-12-18 |
| `proClients.totals.title` | Vos rendez-vous | مواعيدكم | ☑ 2026-12-18 |
| `proClients.totals.thisMonth` | Ce mois-ci | هذا الشهر | ☑ 2026-12-18 |
| `proClients.totals.lastMonth` | Le mois dernier | الشهر الماضي | ☑ 2026-12-18 |
| `proClients.totals.allTime` | Depuis le début | منذ البداية | ☑ 2026-12-18 |
| `proClients.totals.unit` (sous le grand nombre) | {n, plural, one {rendez-vous} other {rendez-vous}} | {n, plural, =0 {موعد} one {موعد} two {موعدان} few {مواعيد} many {موعدًا} other {موعد}} | ☑ 2026-12-18 |
| `proClients.totals.upcoming` (seulement si n > 0) | {n, plural, one {dont {n} à venir} other {dont {n} à venir}} | {n, plural, one {منها موعد قادم} two {منها موعدان قادمان} few {منها {n} مواعيد قادمة} many {منها {n} موعدًا قادمًا} other {منها {n} موعد قادم}} | ☑ 2026-12-18 |
| `proClients.totals.cancelled` (ordinateur, dans la case, seulement si n > 0) | {n, plural, one {{n} annulé en plus} other {{n} annulés en plus}} | الملغاة على حدة: {n} | ☑ 2026-12-18 |
| `proClients.totals.note` (ordinateur, sous les cases) | Les rendez-vous annulés sont comptés à part. | المواعيد الملغاة تُحسب على حدة. | ☑ 2026-12-18 (plus simple que « pas comptés dans le grand nombre ») |
| `proClients.totals.cancelledSummary` (téléphone, sous les cases, seulement si au moins un annulé depuis le début) | Annulés en plus : {month} ce mois-ci, {last} le mois dernier, {all} depuis le début. | الملغاة على حدة: {month} هذا الشهر، {last} الشهر الماضي، {all} منذ البداية. | ☑ 2026-12-18 |
| `proClients.search.label` | Chercher un client | البحث عن زبون | ☑ 2026-12-18 |
| `proClients.search.hint` | Nom ou numéro | الاسم أو الرقم | ☑ 2026-12-18 |
| `proClients.count` | {n, plural, one {{n} client} other {{n} clients}} | {n, plural, one {زبون واحد} two {زبونان} few {{n} زبائن} many {{n} زبونًا} other {{n} زبون}} | ☑ 2026-12-18 |
| `proClients.resultCount` | {n, plural, =0 {Aucun résultat} one {{n} résultat} other {{n} résultats}} | {n, plural, =0 {لا نتائج} one {نتيجة واحدة} two {نتيجتان} few {{n} نتائج} many {{n} نتيجة} other {{n} نتيجة}} | ☑ 2026-12-18 |
| `proClients.noResult` | Aucun client ne correspond à « {query} ». | لا يوجد زبون يطابق «{query}». | ☑ 2026-12-18 |
| `proClients.clearSearch` | Effacer la recherche | مسح البحث | ☑ 2026-12-18 |
| `proClients.appointmentCount` (sur chaque ligne) | {n, plural, one {{n} rendez-vous} other {{n} rendez-vous}} | {n, plural, one {موعد واحد} two {موعدان} few {{n} مواعيد} many {{n} موعدًا} other {{n} موعد}} | ☑ 2026-12-18 |
| `proClients.cancelledOnly` (étiquette grise, client sans rendez-vous non annulé) | {n, plural, one {{n} annulé} other {{n} annulés}} | {n, plural, one {موعد ملغى} two {موعدان ملغيان} few {{n} مواعيد ملغاة} many {{n} موعدًا ملغى} other {{n} موعد ملغى}} | ☑ 2026-12-18 |
| `proClients.next` | Prochain : {day} à {time} | الموعد القادم: {day} على الساعة {time} | ☑ 2026-12-18 |
| `proClients.nextToday` | Prochain : aujourd'hui à {time} | الموعد القادم: اليوم على الساعة {time} | ☑ 2026-12-18 (ajout du PO : les mots « aujourd'hui » et « demain » n'existent pas seuls dans les JSON) |
| `proClients.nextTomorrow` | Prochain : demain à {time} | الموعد القادم: غدًا على الساعة {time} | ☑ 2026-12-18 (ajout du PO) |
| `proClients.last` | Dernier : {day} | آخر موعد: {day} | ☑ 2026-12-18 |
| `proClients.lastToday` | Dernier : aujourd'hui à {time} | آخر موعد: اليوم على الساعة {time} | ☑ 2026-12-18 |
| `proClients.shown` | {shown} clients affichés sur {total} | المعروض: {shown} من أصل {total} | ☑ 2026-12-18 (arabe sans nom compté, pour éviter un pluriel sur {total}) |
| `proClients.showMore` | Voir plus de clients | عرض المزيد من الزبائن | ☑ 2026-12-18 |
| `proClients.empty.title` | Pas encore de client | لا زبائن بعد | ☑ 2026-12-18 |
| `proClients.empty.text` | Vos clients apparaîtront ici dès leur première réservation. | سيظهر زبائنكم هنا بعد أول حجز لهم. | ☑ 2026-12-18 |
| `proClients.empty.action` | Partager votre lien | مشاركة رابطكم | ☑ 2026-12-18 |
| `proClients.loadFailed` | Vos clients n'ont pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض زبائنكم. أعيدوا المحاولة بعد قليل. | ☑ 2026-12-18 |

`{day}` : jour en toutes lettres comme dans l'agenda (« mercredi 16 décembre »), année ajoutée hors année en cours. Le message vert après une suppression (`proClient.deleted`) est fixé dans la fiche 035.

**P8 — Fiche d'un client**

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proClient.pageTitle` (onglet) | Client · {client} · Rendo | زبون · {client} · روندو | ☑ 2026-12-18 (« · Rendo » ajouté, comme les autres écrans) |
| `proClient.title` (barre du téléphone) | Client | الزبون | ☑ 2026-12-18 |
| `proClient.back` (ordinateur) | Vos clients | زبائنكم | ☑ 2026-12-18 |
| `proClient.backLabel` (nom de la flèche) | Retour à vos clients | العودة إلى زبائنكم | ☑ 2026-12-18 |
| `proClient.phoneLabel` (lu seulement) | Numéro WhatsApp : | رقم واتساب: | ☑ 2026-12-18 |
| `proClient.counts.title` | Nombre de rendez-vous | عدد المواعيد | ☑ 2026-12-18 |
| `proClient.counts.upcoming` | À venir | القادمة | ☑ 2026-12-18 |
| `proClient.counts.past` | Passés | المنتهية | ☑ 2026-12-18 |
| `proClient.counts.cancelled` | Annulés | الملغاة | ☑ 2026-12-18 |
| `proClient.upcoming.title` | À venir | المواعيد القادمة | ☑ 2026-12-18 |
| `proClient.upcoming.empty` | Aucun rendez-vous à venir. | لا مواعيد قادمة. | ☑ 2026-12-18 |
| `proClient.history.title` | Historique | السجل | ☑ 2026-12-18 |
| `proClient.history.empty` | Pas encore d'historique. | لا يوجد سجل بعد. | ☑ 2026-12-18 (l'historique contient aussi les annulés : « Aucun rendez-vous passé » aurait été faux) |
| `proClient.appointmentLabel` (lu, chaque ligne) | {day}, {start} à {end}, {status}, {mode} | {day}، {start} إلى {end}، {status}، {mode} | ☑ 2026-12-18 (ajout du PO) |
| `proClient.bookedName` (seulement si `bookedName` diffère du nom de la fiche) | Nom donné : {name} | باسم: {name} | ☑ 2026-12-18 |
| `proClient.shown` | {shown} rendez-vous affichés sur {total} | المعروض: {shown} من أصل {total} | ☑ 2026-12-18 |
| `proClient.showMore` | Voir les rendez-vous plus anciens | عرض المواعيد الأقدم | ☑ 2026-12-18 |
| `proClient.notFound.title` | Ce client est introuvable | هذا الزبون غير موجود | ☑ 2026-12-18 |
| `proClient.notFound.text` | Cette fiche a peut-être été supprimée. | ربما حُذفت هذه البطاقة. | ☑ 2026-12-18 |
| `proClient.notFound.action` | Retour à vos clients | العودة إلى زبائنكم | ☑ 2026-12-18 |
| `proClient.loadFailed` | Cette fiche n'a pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض هذه البطاقة. أعيدوا المحاولة بعد قليل. | ☑ 2026-12-18 |
| `proAppointment.backToClient` (P6 ouvert depuis une fiche, ordinateur) | Fiche du client | بطاقة الزبون | ☑ 2026-12-18 (ajout du PO, voir « Décisions ») |
| `proAppointment.backToClientLabel` (P6 ouvert depuis une fiche, nom de la flèche) | Retour à la fiche du client | العودة إلى بطاقة الزبون | ☑ 2026-12-18 (ajout du PO) |

Clés existantes réutilisées : `proAgenda.status.*` et `proAgenda.past` (étiquettes), `proSlots.mode.video` et `proSlots.mode.inPerson` (« Visio », « Sur place »), `common.retry`, `common.offline`, `common.loading`.

## Hors périmètre
- Graphiques ou tableau de bord détaillé : « le détail des statistiques sera défini avec les fonctionnalités » (`docs/besoins.md`, partie 5).
- Notes sur le client, motif (jamais gardés, partie 9.1).
- Supprimer un client : ticket 035 (décision 20.3) ; P8 lui laisse la place d'une action secondaire.

## Questions au porteur
Aucune propre à ce ticket.

## Décisions
- 2026-12-14, PO : ticket placé à l'étape 7 (après les rappels et la visio) : peu de risque, aucune dépendance extérieure ; il peut être développé plus tôt pour occuper une attente.
- 2026-12-14, PO : nombres affichés [P] — total des rendez-vous **ce mois-ci**, **le mois dernier**, **depuis le début** ; par statut : **à venir**, **passés**, **annulés** (par le client ou par le professionnel). Mêmes statuts sur la fiche client (S-010).
- 2026-12-14, PO : « Supprimer ce client » sur P8 recommandé au porteur (question 4) ; s'il l'accepte, c'est un ticket à part ajouté par l'architecte, pas un ajout à celui-ci.
- 2026-12-15, PO (réponse de l'architecte au ticket 015, question 5 ; colonne `Appointment.bookedName`) : **nom de la fiche et nom tapé**. La fiche client P8 garde **son nom en titre** (`Client.displayName`, qui ne change pas quand le client réserve sous un autre nom, ticket 015, CA4). Sur chaque ligne de l'historique, le **nom tapé pour ce rendez-vous** (`bookedName`) s'affiche **seulement quand il diffère** du nom de la fiche (exemple : fiche « Yasmine Alaoui », ligne « Pour : Adam »). La liste P7 montre le nom de la fiche. L'agenda (016) et l'écran du rendez-vous (P6, 018) montrent toujours `bookedName`. Forme exacte et texte de la mention (clé, fr, ar) à fixer par le designer dans la maquette P8, puis par le PO dans ce ticket ; test : fiche « Yasmine », rendez-vous réservé sous « Adam » → titre « Yasmine », ligne avec « Adam » ; rendez-vous sous « Yasmine » → aucune mention.
- 2026-12-15, PO : dépendance précisée : **016-a** suffit (menu du professionnel ; fiche parent 016).
- 2026-12-18, porteur (décision 50) : maquettes P7 et P8 validées (`docs/design/maquettes/p7-clients.md`, `p8-fiche-client.md`) avec, pour ce ticket : (1) un champ **« Chercher un client »** (nom ou chiffres du numéro) sur P7 ; (5) dans les chiffres, le **grand nombre compte les rendez-vous à venir et passés**, les annulés à part. Les critères d'acceptation de la partie 8 des deux maquettes (P8 : critères 1 à 6) complètent CA1 à CA7.
- 2026-12-18, PO : **nombres** [P] (S-057, précise S-010) — par période (mois civil à l'heure du Maroc ; « depuis le début » sans borne) : grand nombre = rendez-vous **non annulés dont le début tombe dans la période**, passés et à venir ; « dont {n} à venir » = début après maintenant, affiché seulement si n > 0 ; annulés (par le client ou par vous) comptés **à part**, rattachés au mois de leur **début** (pas au jour de l'annulation), affichés seulement s'il y en a ; une case à zéro affiche « 0 ». Sur la ligne d'un client : nombre de rendez-vous non annulés, depuis le début ; « Prochain » = premier non annulé qui commence après maintenant ; sinon « Dernier » = dernier non annulé déjà commencé, et à défaut le dernier annulé (avec l'étiquette `proClients.cancelledOnly`). Sur P8 : à venir = non annulés qui commencent après maintenant ; passés = non annulés déjà commencés ; annulés = tous. `NO_SHOW` n'apparaît jamais.
- 2026-12-18, PO : **dates sur P7** : « aujourd'hui » et « demain » pour « Prochain », « aujourd'hui à {heure} » pour « Dernier » (clés `nextToday`, `nextTomorrow`, `lastToday`), sinon le jour en toutes lettres.
- 2026-12-18, PO : **« Nom donné : Adam »** retenu pour la mention du nom tapé à la réservation (forme du designer, au lieu de « Pour : Adam » proposé le 2026-12-15) ; arabe « باسم: » (« au nom de »), plus naturel que « الاسم المُدخل ».
- 2026-12-18, PO (point du designer, CA5 de la maquette P8) : **retour de P6 vers la fiche**. Quand P6 est ouvert depuis une fiche client, son lien de retour ramène à cette fiche, avec `proAppointment.backToClient` (ordinateur) et `proAppointment.backToClientLabel` (flèche) ; ouvert depuis l'agenda, rien ne change (« Votre agenda »). Le moyen (paramètre d'adresse ou autre) est laissé à l'architecte ; ne pas se fier à l'historique du navigateur seul (lien ouvert dans un nouvel onglet). Depuis P8, la flèche retour mène toujours à « Vos clients ».
- 2026-12-18, PO : la **recherche** ne garde rien (pas d'historique de recherche) ; le numéro n'est pas affiché sur la liste, seulement sur la fiche.

## Réalisation (développeur, 18/12/2026)

Ce qui est fait : P7 « Vos clients » (`/pro/clients`) et P8 « Fiche d'un client » (`/pro/clients/{id}`, remplace la fiche provisoire du 018), avec les textes exacts de cette fiche ; entrée « Clients » du menu ; retour de P6 vers la fiche.

- **Nombres (CA2, CA6, S-057)** : une requête pour les trois cases (`count(*) FILTER …`), une requête groupée pour la liste (nombre de rendez-vous non annulés, annulés, prochain, dernier commencé, dernier annulé), trois requêtes pour la fiche. Bornes des mois calculées dans Node à l'heure du professionnel (jamais `AT TIME ZONE`). « Passé » = non annulé déjà commencé ; `NO_SHOW` compte comme non annulé et n'est jamais montré (statut de l'agenda).
- **Liste P7** : ordre, recherche et pages faits par `@rdv/domain` sur la liste lue en entier (1 000 clients = une seule requête groupée). À venir d'abord (le plus proche), puis dernier le plus récent, puis nom et identifiant. 50 par page (`?n=100`…), « Voir plus de clients » met le focus sur le premier ajouté.
- **Recherche** : `?q=` dans l'adresse (formulaire GET : marche sans JavaScript) ; avec JavaScript, 300 ms après la frappe, l'adresse est remplacée (pas d'historique), Échap efface. Sans accents ni majuscules, hamza et voyelles brèves arabes ignorées ; une recherche faite de chiffres cherche dans le numéro, aussi tapé à la marocaine (« 06… »). Rien n'est gardé.
- **Fiche P8** : nom de la fiche en titre, numéro, trois nombres (zéro affiché), « À venir » en entier, « Historique » (passés et tous les annulés) 20 par 20. « Nom donné : … » seulement quand `bookedName` diffère du nom de la fiche. Une fiche d'un autre professionnel, inconnue ou mal formée : « introuvable », réponse 404.
- **Retour de P6** (décision du PO du 2026-12-18) : chaque ligne de P8 ouvre `/pro/rendez-vous/{id}?depuis=client` ; P6 montre alors « Fiche du client » / « Retour à la fiche du client » vers la fiche du rendez-vous, garde le paramètre pendant l'annulation (`?annuler`, redirection après « Oui ») et met « Clients » en cours dans le menu. Sans le paramètre, rien ne change.
- **États** : vide (« Partager votre lien » vers P4), recherche sans résultat, erreur (« Réessayer »), hors ligne (encadré gris, liste gardée), petit rond dans le champ pendant une recherche.

### Fichiers modifiés
- Domaine : `packages/domain/src/clients/client-list.ts` (+ test), `index.ts`.
- Données : `packages/db/src/professional-scope.ts` (`countAppointmentTotals`, `listClientActivities`, `countClientAppointments`, `listClientUpcomingAppointments`, `listClientHistory`), `index.ts` (types) ; tests `client-list.int.test.ts` (cloisonnement A/B, listes) et `demo-data.int.test.ts` (comptages faits à la main sur le jeu de démonstration, dans ce fichier pour ne jamais recharger le jeu en même temps qu'un autre fichier de tests).
- Web : `app/(app)/pro/(espace)/clients/page.tsx` (P7), `clients/[id]/page.tsx` et `not-found.tsx` (P8) ; `pro-clients/clients-flow.ts` (+ test), `client-search-field.tsx`, `list-helpers.tsx` ; `server/clients/load-clients.ts` (+ test) ; `menu-frame.tsx` (**entrée « Clients » seulement**, entre « Agenda » et « Votre lien ») ; `auth/paths.ts` (`PRO_CLIENTS_PATH`) ; `components/ui/icons.tsx` (`SearchIcon`) ; P6 : `rendez-vous/[id]/page.tsx`, `actions.ts`, `pro-appointment/pro-appointment-flow.ts` (+ test).
- Textes : `packages/i18n/src/messages/{fr,ar}/proClients.json`, `proClient.json` (nouveaux), `proNav.json` (`clients`), `proAppointment.json` (`backToClient`, `backToClientLabel`), `messages/index.ts`.
- E2E : `vos-clients.spec.ts` (nouveau), `captures-019.spec.ts` (nouveau), `helpers/database.ts` (`addClientWithAppointments`, `addManyClients`) ; parcours au clavier mis à jour pour l'entrée « Clients » : `agenda-jour.spec.ts`, `agenda-mois.spec.ts`, `votre-lien.spec.ts` ; commentaire dans `rendez-vous-pro.spec.ts`.

### Comment tester
- `pnpm check` ; `E2E_PORT=3331 pnpm --filter @rdv/web build:e2e` puis, depuis `e2e/`, `E2E_PORT=3331 pnpm exec playwright test vos-clients`.
- Captures : depuis `e2e/`, `CAPTURES_DIR=<worktree>/docs/captures/019 E2E_PORT=3331 pnpm exec playwright test captures-019 --project=chromium-phone --project=chromium-desktop` (40 images, dossier ignoré par Git) : P7 et P8 dans les trois thèmes, fr et ar, téléphone et ordinateur ; P7 vide (fr, ar), recherche, recherche sans résultat ; P8 avec historique ; introuvable ; 320 px et police à 200 %.
- À la main : `pnpm db:seed`, se connecter avec `demo-a@example.com`, menu « Clients ».

### Points d'attention pour la revue
- **Pas d'écran de chargement (squelette)** : un `loading.tsx` de Next.js s'affichait à **chaque** frappe de recherche et à chaque « Voir plus » (l'adresse change), restait bloqué sans JavaScript, et faisait répondre 200 au lieu de 404 pour une fiche introuvable. Retiré : l'écran précédent reste affiché pendant le chargement (comme P6), avec un petit rond dans le champ pendant une recherche. Écart avec les planches 3c (P7) et 4a (P8) : à valider par le PO et le designer.
- **Pagination par `?n=`** (nombre de lignes affichées) et non par curseur : la liste entière des clients est lue puis triée dans Node à chaque affichage (une requête groupée, rapide à 1 000 clients). Ordre stable (nom puis identifiant).
- **Menu** : seule l'entrée « Clients » est ajoutée ; le ticket 020 (Réglages) touche le même tableau `items` et les mêmes parcours au clavier des tests e2e : petite fusion à prévoir.
- **Dates** : sur P8, le jour est toujours en toutes lettres (« Mercredi 16 décembre », année hors année en cours) ; « aujourd'hui » et « demain » ne sont utilisés que sur P7 (les textes fixés ne prévoient pas ces mots pour P8).
- « Passé » (étiquette) sur une ligne de P8 suit l'agenda (heure de fin atteinte), alors que le nombre « Passés » suit S-057 (déjà commencé) : un rendez-vous en cours compte dans « Passés » mais n'a pas encore l'étiquette.
- Arabe des textes non relu par un locuteur natif (rappel de la fiche).
- **Non vérifié sur appareil** (téléphone Android du porteur, appli Android, police système au maximum, mode sombre forcé) ; vérifié dans Chromium et WebKit (Playwright), téléphone et ordinateur.

## Revue + QA (18/12/2026)

**Verdict : vert.** Cloisonnement, nombres (S-057), recherche, pages et retour de P6 justes et testés ; deux écarts à faire valider par le PO et le designer (écran de chargement, « Dernier » d'un client qui n'a qu'un annulé à venir), sans blocage.

### Suite complète
- `pnpm check` : vert (format, lint, types, build). Tests : racine 71, i18n 153, domain 509, integrations 130, db 249 (+1 QA : 250), web 607 (1 sauté, existant), jobs 40 ; 0 échec.
- E2E liés (`E2E_PORT=3381`, Chromium et WebKit, téléphone et ordinateur) : `vos-clients`, `agenda-jour`, `agenda-mois`, `votre-lien`, `rendez-vous-pro` → 419 réussis, 53 sautés (projets `@views-off` / `@reminders-on` hors de leur serveur), 0 échec ; après ajout QA, `vos-clients` seul → 68 réussis.

### Critères d'acceptation
- CA1 : ✅ P7 (nom, nombre, Prochain/Dernier, ligne = un lien vers P8) ; e2e + captures, conforme à la planche (téléphone : grand nombre seul, annulés en une phrase).
- CA2 : ✅ trois cases en une requête `count(*) FILTER`, bornes des mois calculées dans Node à l'heure du professionnel ; comptages à la main sur le jeu de démonstration ; bornes de mois ajoutées par la QA.
- CA3 : ✅ P8 (nom de la fiche, numéro de gauche à droite, trois nombres, à venir, historique 20 par 20, « Nom donné » seulement si différent) ; e2e fr et ar.
- CA4 : ✅ « A ne voit rien de B » en intégration (nombres, liste, fiche, historique) et en e2e (fiche de B → 404 « introuvable », rien de B dans la page). Toutes les requêtes filtrent `professionalId` ; identifiant non UUID refusé avant la base.
- CA5 : ✅ 50 par page puis +50, focus sur le premier ajouté (1 000 clients) ; historique 20 par 20 (200 rendez-vous) ; tri stable (nom puis identifiant).
- CA6 : ✅ passé = non annulé commencé ; `NO_SHOW` compté comme non annulé, montré comme « Réservé » (test QA).
- CA7 : ✅ tests automatiques, axe trois thèmes fr/ar ; ⚠️ captures (40, `docs/captures/019/`) à valider par le porteur.
- Critères des maquettes (P7 1 à 12, P8 1 à 6) : ✅ ; textes fr et ar identiques au tableau de cette fiche (relus clé par clé), aucune mention de fuseau côté pro (e2e).

### Conditions de vérification
- Trois thèmes : ✅ (axe + captures) ; police 200 % et 320 px : ✅ (e2e « rien de coupé » fr/ar, captures Nuit et safran) ; fr/ar RTL : ✅ ; téléphone et ordinateur : ✅ ; clavier : ✅ (parcours au clavier de l'agenda mis à jour, focus après « Voir plus », Échap) ; sans JavaScript : ✅ (`?q=`) ; vide : ✅ ; hors ligne : ✅ dans le code (encadré gris, liste gardée), pas d'e2e dédié ; erreur : lu dans le code seulement ; réseau lent : voir « Important » 1 ; valeurs extrêmes (1 000 clients, 200 rendez-vous, zéro à venir, nom très long) : ✅.

### Revue de code
Bloquant :
- (aucun)

Important (non bloquant, à trancher par le PO et le designer) :
1. **Pas d'écran de chargement** (écart avec les planches 3c et 4a). Avis QA : **d'accord avec le retrait**. Un `loading.tsx` réapparaîtrait à chaque frappe et à chaque « Voir plus », resterait bloqué sans JavaScript et ferait répondre 200 au lieu de 404 à une fiche introuvable (le flux commence avant `notFound()`). En contrepartie, quand on arrive depuis le menu sur un réseau lent, rien ne bouge avant la réponse (pas de préchargement des pages dynamiques sans `loading.tsx`). Proposition : un indicateur de navigation commun au menu (ticket à part, qui vaudrait aussi pour P5 et P6), plutôt qu'un squelette par écran.
2. **Pagination par `?n=`** : chaque affichage (et chaque recherche, 300 ms après la frappe) relit tous les clients avec une requête groupée sur tous les rendez-vous du professionnel, puis trie et filtre dans Node. Avis QA : **bon choix pour la V1**. 1 000 clients s'affichent sans lenteur en e2e ; la recherche « sans accents, hamza, numéro à la marocaine » serait bien plus difficile en SQL ; `q` est borné à 100 caractères et `n` à 10 000 (aucune injection possible : requêtes paramétrées, recherche faite en mémoire). La requête lit tous les rendez-vous du professionnel par l'index `(professionalId, startsAt)`. À revoir au-delà de quelques milliers de clients ou d'environ 100 000 rendez-vous par professionnel, ou si le pilote montre des lenteurs.

Mineur :
- `packages/domain/src/clients/client-list.ts`, `clientLineMomentOf` : un client dont le seul rendez-vous est un annulé **à venir** affiche « Dernier : {jour futur} » (ou « Dernier : aujourd'hui à {heure} » avant l'heure). C'est la règle S-057 à la lettre (« à défaut le dernier annulé ») mais « Dernier » avec une date future surprend. À trancher par le PO (garder, ou n'afficher que l'étiquette « annulé »).
- Étiquette « Passé » (fin atteinte) et nombre « Passés » (déjà commencé) diffèrent pendant un rendez-vous en cours : déjà signalé par le développeur, acceptable.
- `rendez-vous/[id]/page.tsx` : `fromClient` est un argument lié de l'action serveur, modifiable par le navigateur ; sans risque (il ne choisit qu'entre deux adresses fixes du même rendez-vous).
- `?depuis=client` : pas de redirection ouverte. Le retour est calculé depuis `detail.clientId` lu en base ; toute autre valeur ramène à l'agenda (test QA avec une adresse extérieure).

### Petites corrections faites par la QA (commit séparé)
- (aucune)

### Tests ajoutés par la QA
- `client-list.int.test.ts`, « un début à minuit local du 1er compte dans le mois… ; NO_SHOW compte comme non annulé » : bornes des mois dans un fuseau décalé de l'UTC (Paris, passage à l'heure d'été compris), annulé à part, `NO_SHOW` compté, nombres de P8.
- `vos-clients.spec.ts`, « P6 ouvert depuis la fiche : l'annulation garde le retour vers la fiche… ; ?depuis trafiqué : retour à l'agenda » : annulation depuis P6 ouvert depuis P8 (`?depuis=client&issue=done`, retour vers la fiche, nombres de P8 à jour), puis `depuis` = adresse extérieure, `//…`, valeur inconnue → retour à l'agenda, aucun lien extérieur. Quatre projets.

### Contre-épreuves
- `professional-scope.ts`, `listClientActivities` : filtre `c."professionalId"` retiré → « liste de P7 : seulement les clients de A » et « un client sans aucun rendez-vous » échouent ; annulée.
- `professional-scope.ts`, `countAppointmentTotals` : `>=` → `>` sur le début du mois → le test des bornes (QA) échoue ; aucun test existant ne le voyait ; annulée.
- `list-helpers.tsx`, `FocusAddedRow` : `focus()` retiré (build reconstruit) → « 1 000 clients… focus » et « 200 rendez-vous… focus » échouent (`toBeFocused`) ; annulée.
- `rendez-vous/[id]/page.tsx` : `fromClient` remplacé par `false` dans l'action → le test e2e QA échoue (`toHaveURL`) ; annulée.
- `git diff` du code vide après chaque essai ; build e2e reconstruit sur le code d'origine, `vos-clients` rejoué en vert.

### Non vérifié
- **Non vérifié sur appareil** : téléphone Android du porteur, appli Android, police système au maximum, mode sombre forcé.
- Réseau lent réel (seulement raisonné, voir « Important » 1) ; état « erreur » de P7 et P8 (lu dans le code, pas d'e2e).
- Arabe non relu par un locuteur natif.
- Captures non encore validées par le porteur.

## Recette PO (18/12/2026)

**Verdict : accepté avec réserves.** Recette **sur dossier** : lecture de la fiche (Réalisation, Revue + QA), des maquettes P7 et P8, de S-057, et de captures (`p7-liste-A-argile-fr-ordinateur`, `p7-liste-A-argile-ar-telephone`, `p8-historique-A-argile-fr-telephone`). Pas d'essai sur appareil.

### Ce qui a été vérifié
- **Nombres (S-057)** sur les captures : cases « Ce mois-ci 9 / dont 4 à venir / 2 annulés en plus », « Le mois dernier 4 » (aucune ligne d'annulés quand il n'y en a pas), « Depuis le début 16 », note « Les rendez-vous annulés sont comptés à part. » ; téléphone : phrase unique des annulés avec « 0 » pour le mois dernier. Fiche : « 2 À venir, 8 Passés, 1 Annulés » cohérent avec les listes (2 à venir ; 8 passés + 1 annulé dans l'historique). Conforme.
- **Lignes de P7** : « Prochain : demain à 16 h 00 », « Prochain : mercredi 23 décembre à 10 h 00 », « Dernier : aujourd'hui à 7 h 00 », étiquette grise « 1 annulé » pour un client sans rendez-vous non annulé ; ordre conforme (à venir le plus proche d'abord, puis dernier le plus récent). Nom très long replié sans coupure.
- **Textes** : français et arabe des captures identiques au tableau « Textes exacts » ; pluriels arabes justes (« موعدان », « 10 مواعيد », « 16 موعدًا », « 6 زبائن ») ; mois à la marocaine (« دجنبر », « فبراير »), cohérent avec l'agenda. Aucune mention de fuseau côté pro. `NO_SHOW` jamais montré (CA6).
- Rien qui contredise « ce que le produit ne fait pas » : pas de notes ni de motif, recherche sans historique, numéro visible seulement sur la fiche.

### Décisions sur les trois points
1. **Pas d'écran de chargement (squelette)** : **accepté** pour ce ticket [P]. Les raisons de la QA sont bonnes (squelette à chaque frappe et à chaque « Voir plus », bloqué sans JavaScript, 404 perdu sur une fiche introuvable). Mais le professionnel utilise l'appli **hors du bureau, sur un réseau mobile parfois faible** (`CLAUDE.md`, contexte d'usage) : appuyer sur « Clients » sans que rien ne bouge pousse à appuyer de nouveau ou à croire l'appli en panne. D'où le **ticket de suite A** ci-dessous, à faire avant le pilote. Le designer confirme l'écart et met à jour les planches 3c (P7) et 4a (P8) (« chargement : indicateur de navigation commun, voir ticket de suite »).
2. **« Dernier : {date future} » pour un client dont le seul rendez-vous est un annulé à venir** : **à corriger, peut attendre** (cas rare, aucune donnée fausse, mais « Dernier » suivi d'une date à venir se lit comme une erreur). Ticket de suite B ci-dessous. La règle S-057 est précisée ainsi : « à défaut, le dernier annulé **déjà commencé** ; s'il n'y en a aucun, pas de ligne de date ».
3. **Étiquette « Passé » (heure de fin) et nombre « Passés » (déjà commencé)** : **accepté, sans changement** [P]. L'écart ne dure que le temps d'un rendez-vous en cours, pendant lequel le professionnel est justement en rendez-vous ; l'étiquette suit l'agenda et P6 (même sens partout dans les listes), le nombre suit S-057 (un rendez-vous commencé n'est plus « à venir »). Rien à afficher de plus.

### Réserves
- **Ticket de suite A** (à créer par le chef de projet, taille S, étape avant le pilote) — « Indicateur de chargement commun au menu du professionnel » :
  - CA1 : après un appui sur une entrée du menu (Agenda, Clients, Votre lien) ou sur une ligne de P7, P5 ou P8, un signe de chargement visible apparaît en moins de 200 ms tant que l'écran suivant n'est pas affiché (forme fixée par le designer) ; il est annoncé au lecteur d'écran (`common.loading`, clé existante).
  - CA2 : aucun squelette ne remplace l'écran pendant une recherche ou un « Voir plus » ; une fiche introuvable répond toujours 404.
  - CA3 : un second appui pendant le chargement ne lance pas une seconde navigation.
  - CA4 : sans JavaScript, les pages restent utilisables (pas d'indicateur bloqué).
  - CA5 : e2e avec réseau ralenti (Playwright) sur P7 et P8, fr et ar ; essai sur le téléphone Android du porteur en 3G.
- **Ticket de suite B** (taille XS, peut attendre) — « P7 : pas de « Dernier » avec une date à venir » :
  - CA1 : un client sans rendez-vous non annulé dont tous les annulés commencent après maintenant affiche seulement l'étiquette `proClients.cancelledOnly` (« 1 annulé »), **sans ligne « Dernier »** ni « aujourd'hui à {heure} ».
  - CA2 : s'il a aussi des annulés déjà commencés, « Dernier : {jour} » montre le plus récent de ceux-là.
  - CA3 : l'ordre de la liste ne change pas (ce client reste classé avec les « autres », d'après le début de son dernier annulé) ; aucun nouveau texte.
  - CA4 : test du domaine (`clientLineMomentOf`) pour les trois cas : annulé à venir seul, annulé à venir + annulé passé, annulé aujourd'hui avant l'heure.
- **Arabe** des nouvelles clés toujours à faire relire par un locuteur natif (rappel de la fiche) ; ne bloque pas la fusion.
- Captures à valider par le porteur (condition de fusion) ; **non vérifié sur appareil**.

## PR
