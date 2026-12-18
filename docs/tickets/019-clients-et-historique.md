# Ticket 019 — Clients, historique et nombre de rendez-vous (écrans P7 et P8)

- **Statut** : en cours (développeur, 2026-12-18)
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

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
