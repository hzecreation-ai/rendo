# Ticket 027-b — Le client retrouve tous ses rendez-vous (écran C7)

- **Statut** : en revue
- **Taille** : S
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : 027-a ; 021-e (C4) ; identité visuelle validée ; maquette de l'écran C7 validée
- **Besoins** : précision « il regroupe ses rendez-vous chez tous les professionnels » ; architecture partie 7.1 (C7), 9.3 ; ADR 005
- **Recette PO** : requise (ce que voit le client « avec compte », partie 13.3 de l'architecture ; textes)
- **Branche** : `feature/027-b-mes-rendez-vous`

## Besoin (porteur)
« Gère tous tes rendez-vous clients en un seul endroit ! » (accroche) — vu du client : tous ses rendez-vous, chez tous ses professionnels.

## Objectif
Le client connecté voit la liste de ses rendez-vous à venir et passés, chez tous les professionnels où son numéro est connu, et ouvre un rendez-vous (même contenu et mêmes actions que C4).

## Critères d'acceptation
- [ ] CA1 : écran C7 conforme à la maquette ; action principale : ouvrir un rendez-vous ; à venir d'abord, passés ensuite.
- [ ] CA2 : chaque ligne : professionnel (nom, métier), jour et heure du Maroc, mode, statut ; « Heures du Maroc (GMT) » dit une seule fois en haut de la liste, discrètement (même texte que `booking.chooseSlot.timeZoneNote`, ticket 014), pas sur chaque ligne (décision 25).
- [ ] CA3 : ouvrir un rendez-vous affiche le même contenu que C4, avec les mêmes actions (annuler ; rejoindre la visio si visible), sans jeton : l'accès est vérifié par la session et le numéro vérifié.
- [ ] CA4 : seulement les rendez-vous liés au numéro vérifié (test) ; état vide clair.
- [ ] CA5 : déconnexion.
- [ ] CA6 : derrière l'interrupteur `CLIENT_ACCOUNT_VISIBLE` ; tests (Playwright Chromium et WebKit `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit pour la liste (C7) ; un rendez-vous ouvert s'affiche dans le thème de son professionnel : captures avec des rendez-vous chez les trois professionnels de démonstration (A, B, C) (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : 100 rendez-vous chez 5 professionnels
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-19 (avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`). Règles d'écriture : celles de la fiche 027-a. **Arabe à faire relire par une personne de langue maternelle avant la fusion.**

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `clientAppointments.pageTitle` *(onglet)* | Mes rendez-vous · Rendo | مواعيدي · روندو | ☑ |
| `clientAppointments.title` | Vos rendez-vous | مواعيدكم | ☑ |
| `booking.chooseSlot.timeZoneNote` | *(existant)* Heures du Maroc (GMT) | *(existant)* بتوقيت المغرب (GMT) | ☑ |
| `clientAppointments.upcoming` | À venir | القادمة | ☑ |
| `clientAppointments.past` | Passés | السابقة | ☑ |
| `clientAppointments.rowLabel` *(lu)* | {name}, {profession}, {day} à {time}, {mode}, {status} | {name}، {profession}، {day} على الساعة {time}، {mode}، {status} | ☑ |
| `clientAppointments.rowLabelNoProfession` *(lu, métier vide)* | {name}, {day} à {time}, {mode}, {status} | {name}، {day} على الساعة {time}، {mode}، {status} | ☑ |
| `clientAppointments.rowVideoOpen` *(lu, ajouté au nom du lien pendant la fenêtre)* | , visio ouverte | ، الفيديو مفتوح | ☑ |
| Statuts | reprennent `clientAppointment.status.*` (Réservé, Confirmé, Annulé, Passé) | *(existants)* | ☑ |
| Étiquette « Visio ouverte » | reprend `proAgenda.videoOpenNow` (Visio ouverte) | *(existant)* الفيديو مفتوح | ☑ |
| Mode | reprend `booking.chooseSlot.mode.video` / `.inPerson` (Visio / Sur place) | *(existants)* | ☑ |
| `clientAppointments.morePast` | Voir les rendez-vous plus anciens | عرض المواعيد الأقدم | ☑ |
| `clientAppointments.empty` | Aucun rendez-vous pour l'instant. | لا توجد مواعيد حاليًا. | ☑ |
| `clientAppointments.emptyHint` | Pour réserver, utilisez le lien que votre professionnel vous a envoyé. | للحجز، استعملوا الرابط الذي توصلتم به من المهني. | ☑ |
| `clientAppointments.loadFailed` | Vos rendez-vous n'ont pas pu s'afficher. Réessayez dans un instant. | تعذّر عرض مواعيدكم. أعيدوا المحاولة بعد قليل. | ☑ |
| `clientAppointments.back` *(haut de C4 ouvert depuis la liste)* | Mes rendez-vous | مواعيدي | ☑ |
| `clientAppointments.backLabel` *(lu)* | Retour à mes rendez-vous | العودة إلى مواعيدي | ☑ |
| `clientAppointments.account.title` | Votre compte | حسابكم | ☑ |
| `clientAppointments.account.phone` | Numéro WhatsApp | رقم واتساب | ☑ |
| `clientAppointments.account.email` | Adresse e-mail | البريد الإلكتروني | ☑ |
| `clientAppointments.account.both` *(si le compte a les deux)* | Vous pouvez vous connecter avec l'un ou l'autre. | يمكنكم الدخول بأيٍّ منهما. | ☑ |
| `clientAppointments.logout` | Se déconnecter | تسجيل الخروج | ☑ |
| `common.retry`, `common.offline`, `common.privacy` | *(existants)* | | ☑ |

Règles d'affichage liées aux textes (S-069) : un rendez-vous à venir **annulé** reste dans « À venir », à sa place, jusqu'à son heure de fin ; jour et heure barrés, mot « Annulé » jamais barré ; jamais « Visio ouverte » sur un rendez-vous annulé ; dans « Passés », « Annulé » passe avant « Passé ». Jour toujours en entier (« Lundi 21 décembre · 11 h 15 »), jamais « aujourd'hui » ni « demain ».

## Hors périmètre
- Réserver depuis C7 (pas d'annuaire : on réserve par le lien du professionnel).
- Profil du client, préférences (non prévus).
- Heure du client à l'étranger (décision 25).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : ce que voit le client « avec compte » (point 13.3 de l'architecture) : la liste de ses rendez-vous et, pour chacun, le contenu de C4 ; **rien de plus** en V1.
- 2026-12-14, PO : « Supprimer mon compte » sur cet écran recommandé au porteur (question 4) : il supprime le compte de connexion et défait le lien avec les fiches ; les fiches restent chez chaque professionnel, qui peut les supprimer. À ajouter à ce ticket si le porteur l'accepte.
- 2026-12-14, porteur : accepté (décision 20.3). Architecte : fait dans un sous-ticket à part, 027-c, pour garder celui-ci de taille S ; C7 lui laisse la place d'une action secondaire.
- 2026-12-14, PO (recette du ticket 003) : l'heure de chaque ligne (CA2) est écrite avec les textes `time.oneZone`, `time.twoZones`, `time.twoZonesOtherDay` du ticket 003 (aucun nom de fuseau d'`Intl`) ; si un professionnel n'est pas dans un fuseau du Maroc, nouveaux textes à demander au PO [P] (S-019).
- 2026-12-14, PO : décision 25 du porteur appliquée ; elle remplace la ligne précédente. Chaque ligne donne le jour et l'heure du Maroc, sans mention répétée ; « Heures du Maroc (GMT) » est dit une fois en haut de la liste ; un rendez-vous ouvert reprend C4 (`time.oneZone`) ; plus de `time.twoZones` ni `time.twoZonesOtherDay`, plus de « chez vous » (CA2 réécrit) [P] (S-026).
- 2026-12-14, architecte (ADR 007, complément, point 1) : la page de présentation est rendue à l'avance et ne sait pas si le client est connecté ; son lien « Mes rendez-vous » mène toujours à `/mes-rendez-vous`. Sans session de client, cette adresse conduit donc à la connexion du client (C6, ticket 027-a), puis revient à C7 après connexion. Test à ajouter.

- 2026-12-19, PO (maquette C7 ; avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`) : textes exacts fixés ci-dessus. Rendez-vous à venir annulé : gardé dans « À venir » jusqu'à son heure de fin, statut écrit (S-069), comme le point 3 des critères de la maquette (`c7-mes-rendez-vous.md`, partie 8).

- 2026-12-19, architecte (maquettes de l'étape 9 ; avis `docs/revues/2026-12-19-maquettes-etape-9-architecte.md`, parties 1, 4, 6, 8) :
  1. **Adresses** : liste dans `app/(app)/(produit)/mes-rendez-vous/` ; rendez-vous ouvert à `/mes-rendez-vous/{id}` dans `app/(app)/mes-rendez-vous/[id]/` (hors de `(produit)`, mise en page qui résout le thème du professionnel par une nouvelle zone `client-account-appointment` de `apps/web/src/server/page-theme.ts`). `{id}` = identifiant du rendez-vous ; pas la forme d'un UUID, autre client, pas de numéro prouvé → **404**. Sans session → C6 avec `?retour=`.
  2. **C4 depuis C7 (CA3)** : mêmes composants (`apps/web/src/client-appointment/`) et mêmes fonctions de la base que `/rdv/{jeton}`, avec une entrée par compte au lieu du jeton ; « Rejoindre la visio » crée un lien `JOIN_VIDEO` et ouvre C5 `/visio/{jeton}` inchangé ; notification au professionnel comme `rdv/[token]/actions.ts`. Pas de lien `MANAGE` créé pour ouvrir C4 (il expire après le rendez-vous). Lien « Mes rendez-vous » en haut, vers la liste.
  3. **Passés par lots de 20, validé** : `CLIENT_HISTORY_PAGE_SIZE` et `readShownCount` (`packages/domain/src/clients/client-list.ts`), paramètre `?n=`, comme P8. Tous les rendez-vous à venir sont affichés.
  4. **Chargement (règle du 046)** : `ProgressLink` pour les lignes, « Voir les rendez-vous plus anciens », le lien retour de C4 et les sous-écrans ; `NavigationProgress` monté dans les deux mises en page (`(produit)/mes-rendez-vous/layout.tsx` et `mes-rendez-vous/[id]/layout.tsx`). **Pas de `loading.tsx`** : les blocs gris de la planche 7a ne sont pas faits.
  5. **Lecture** par `forClientAccount(db, userId)` (filtre `Client.userId` **et** numéro prouvé du compte), écrit au 027-a. Tests : A ne voit rien de B (liste et `/{id}`) ; un `User` qui a aussi un espace professionnel ne voit que les rendez-vous où il est client.
  6. « Visio ouverte » : `isVideoAccessOpen` (`packages/domain/src/video/video-access.ts`), calculé sur le serveur.

- 2026-12-15, architecte (décisions 34 et 35) : l'état « compte sans numéro prouvé » de C7 (liste vide, action « Ajouter mon numéro WhatsApp ») est fait au sous-ticket **027-d**, pas ici : un tel compte n'existe qu'à partir de 027-d. Ici, C7 suppose un numéro prouvé (seul cas possible avec 027-a). Laisser la place, dans la mise en page, à une action de plus (027-d) et à une action secondaire (027-e).

## Réalisation (développeur, 19/12/2026)

Ce qui est fait :
- **C7 `/mes-rendez-vous`** (identité du produit) : titre, « Heures du Maroc (GMT) » une seule fois sous le titre (absent quand la liste est vide), « À venir » (tous, le plus proche en haut, fin après maintenant : un annulé y reste jusqu'à son heure de fin, jour barré, « Annulé » non barré), « Passés » (le plus récent en haut, 20 par 20, `?n=`, `CLIENT_HISTORY_PAGE_SIZE` et `readShownCount` comme P8, focus sur la première ligne ajoutée). Chaque ligne est un seul lien `ProgressLink` lu en entier (`rowLabel` / `rowLabelNoProfession` + `rowVideoOpen`). Statut = celui de C4 au même instant (`buildClientAppointmentView`) ; « Visio ouverte » = même règle que l'agenda (`VIDEO_VISIBLE` et fenêtre ouverte), jamais sur un annulé. Ordinateur (≥ 40 em) : mode et statut en colonne à droite ; sous 20 em : pastille, chevron et icônes masqués. États vide, erreur de lecture (encadré + « Réessayer ») et hors ligne (encadré gris).
- **« Votre compte »** : numéro WhatsApp prouvé, adresse e-mail seulement si prouvée, phrase `account.both` si les deux, « Se déconnecter » (sans confirmation, vers C6). Places laissées en commentaire pour 027-e (ligne « Ajouter mon adresse e-mail »), 027-c (bouton « Supprimer mon compte ») et 027-d (carte du compte sans numéro).
- **C4 depuis C7 `/mes-rendez-vous/{id}`** (hors de `(produit)`) : nouvelle zone `client-account-appointment` de `page-theme.ts` → thème du professionnel ; contenu de C4 extrait dans `ClientAppointmentScreen`, partagé avec `/rdv/{jeton}` (même affichage, mêmes actions) ; lien « Mes rendez-vous » (`back`, lu `backLabel`) en haut, en `ProgressLink`. Actions par la session : `applyClientReply` et nouveau lien `JOIN_VIDEO` vers C5 inchangé, notification au professionnel comme sur `/rdv`. Aucun lien `MANAGE` créé.
- **Accès** : `CLIENT_ACCOUNT_VISIBLE` éteint → 404 (liste, rendez-vous, actions) ; sans session → C6 `?retour=` puis retour ; identifiant mal formé, rendez-vous d'un autre compte, fiche sans le numéro prouvé → 404.
- **Données** (`@rdv/db`, `forClientAccount`) : `listUpcomingAppointments`, `listPastAppointments` (borne de lecture), `findAppointment`, `applyReply`, `createJoinVideoLink`, `getAccountSummary` ; même filtre partout (fiche reliée **et** numéro prouvé). `createJoinVideoLinkForVerifiedAppointment` extrait de `createJoinVideoLinkFromManageLink` (même comportement). Aucune nouvelle fonction exportée (le test des exports est inchangé).
- **Chargement** : `NavigationProgress` monté dans les deux mises en page ; pas de `loading.tsx`.

Fichiers : `apps/web/src/app/(app)/(produit)/mes-rendez-vous/` (layout, page, actions), `apps/web/src/app/(app)/mes-rendez-vous/[id]/` (layout, page, actions), `apps/web/src/app/(app)/rdv/[token]/page.tsx` (repose sur l'écran commun), `apps/web/src/client-account/` (adresses, logique d'une ligne + tests), `apps/web/src/client-appointment/` (`client-appointment-screen.tsx`, `appointment-status-tag.tsx`, `withNoticeParam`), `apps/web/src/server/` (`client-account-guard.ts`, `client-account-appointment.ts`, `page-theme.ts`, `request-professional.ts` + tests), `apps/web/src/navigation/progress-link.tsx` (commentaire élargi), `apps/web/src/theme-scope-placement.test.ts`, `packages/db/src/` (`client-account.ts`, `client-appointment.ts`, `access-links.ts`, `index.ts` + tests), `packages/i18n/src/messages/{fr,ar}/clientAppointments.json`, `e2e/tests/mes-rendez-vous.spec.ts`, `e2e/tests/captures-027b.spec.ts`, `e2e/tests/helpers/database.ts`.

### Comment tester
- `pnpm check` (vert le 19/12 : 2 351 tests unitaires et d'intégration), puis `E2E_PORT=3761 pnpm --filter @rdv/e2e exec playwright test mes-rendez-vous` (36 verts, Chromium et WebKit, téléphone et ordinateur, fr et ar, axe, 320 px et 200 %). Non-régression : `votre-rendez-vous rejoindre-la-visio compte-client-connexion theme-du-professionnel indicateur-de-chargement` (289 verts, 3 sautés comme avant).
- Captures (non versionnées) : `docs/captures/027-b/`, par `CAPTURES_DIR=… playwright test captures-027b --project=chromium-phone-views-off --project=chromium-desktop-views-off` : liste fr/ar téléphone et ordinateur, 320 px à 200 %, C4 ouvert chez les trois professionnels de démonstration (Argile, Nuit et safran, Encre), état vide. Pas de capture « avant » : l'adresse répondait « introuvable ».
- En local : `CLIENT_ACCOUNT_VISIBLE=true`, se connecter sur `/connexion` avec le numéro d'une fiche client (faux WhatsApp : code dans le journal ou le dossier `FAKE_WHATSAPP_OUTBOX_DIR`).

### Points d'attention pour la revue
- **Professionnel en cours de suppression** : ses rendez-vous disparaissent de C7 tout de suite (comme toutes ses pages côté client : C1, C4 par jeton, C5), alors que la maquette (partie 5) les montrait « annulés, puis disparus à l'effacement ». Choix fait pour ne jamais avoir de ligne qui mène à une page « introuvable ». À confirmer par le PO.
- **Année** : le jour suit la règle de P8 (`formatClientDay`) : l'année est ajoutée quand elle n'est pas celle d'aujourd'hui (« Vendredi 1 janvier 2027 »), alors que la planche montrait « Lundi 4 janvier » sans année.
- Un rendez-vous dont la visio reste ouverte après l'heure de fin (30 min) est déjà dans « Passés », avec « Visio ouverte » et le statut de C4 (Réservé/Confirmé).
- Un groupe vide (« À venir » sans rendez-vous, ou « Passés ») n'est pas affiché ; les deux vides : l'état vide.
- `.env.local` absent de ce worktree : non nécessaire aux tests (ni lu ni créé).
- Non vérifié : appareil réel (Android, iPhone), TalkBack/VoiceOver, mode sombre forcé ; l'état « erreur de lecture » n'a pas de test de bout en bout (base injoignable difficile à simuler) ; arabe à faire relire par une personne de langue maternelle.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
- 2026-12-14, chef de projet : décision 26 du porteur : sur les écrans du client et dans les rappels, le fuseau est précisé : « heure du Maroc, GMT » (fr) / « بتوقيت المغرب، GMT » (ar, à faire relire) ; aucune mention de l'heure sur les écrans du professionnel.
