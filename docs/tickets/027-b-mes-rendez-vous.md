# Ticket 027-b — Le client retrouve tous ses rendez-vous (écran C7)

- **Statut** : terminé — fusionné dans develop (19/12/2026, PR #97)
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

## Revue + QA (19/12/2026)

**Verdict : vert.** Isolation des données tenue partout (liste, détail, actions), C4 par jeton inchangé, règles d'affichage et textes conformes ; deux écarts avec la maquette à trancher par le PO (ci-dessous). Passe faite dans un worktree séparé (`qa/027-b`), diff relu : `136eecf..9827ad7` (la branche repose sur 027-a, PR #94, pas encore fusionnée).

### Suite complète
- `pnpm check` : vert, **2 357 tests** unitaires et d'intégration (2 351 du développeur + 6 ajoutés par la QA), lint, types, build.
- `E2E_PORT=3801` : `mes-rendez-vous votre-rendez-vous rejoindre-la-visio compte-client-connexion` → **225 verts, 3 sautés** (les mêmes qu'avant), Chromium et WebKit, téléphone et ordinateur ; rejoué en entier après les ajouts de la QA : même résultat.

### Critères d'acceptation
- CA1 : ✅ e2e (à venir puis passés, chez trois pros, identité du produit) + captures relues (fr/ar, téléphone, ordinateur, 320 px à 200 %, vide).
- CA2 : ✅ e2e et unitaire : nom, métier, jour, heure, mode, statut ; « Heures du Maroc (GMT) » une seule fois (`toHaveCount(1)`), absent quand la liste est vide ; nom lu complet ; statut = celui de C4 (`buildClientAppointmentView` partagé).
- CA3 : ✅ e2e : chaque ligne ouvre C4 dans le thème de son pro (A, B, C), « Je confirme », « Oui, annuler », « Rejoindre la visio » → C5 ; accès par session et numéro prouvé, aucun jeton dans l'adresse.
- CA4 : ✅ intégration + e2e : seulement les fiches reliées **et** au numéro prouvé ; autre client → 404 ; état vide.
- CA5 : ✅ e2e : « Se déconnecter » sans confirmation → C6, C7 redemande la connexion.
- CA6 : ✅ interrupteur éteint → 404 (e2e pour les pages, unitaire QA pour les actions) ; axe, fr et ar, Chromium et WebKit. ⚠️ Captures à valider par le porteur.

### Isolation (priorité 1)
- IDOR sur `/mes-rendez-vous/{id}` : 404 pour un autre compte, un id inconnu, un id mal formé (e2e + intégration). Actions serveur : l'id vient des arguments liés par la page, mais un appel forgé passe quand même par `forClientAccount(…).applyReply / createJoinVideoLink`, qui refait `findAppointment` avec l'utilisateur de la session → `NOT_FOUND` / `null`, rien d'écrit, **aucun lien créé** (vérifié par la QA).
- Seul filtre : `client.userId = session` **et** `client.phoneE164 = numéro prouvé` **et** pro sans suppression en cours, identique pour liste, détail, réponse, visio et thème de la mise en page.
- Numéro non prouvé (compte par e-mail, lien égaré) → rien, 404. Interrupteur éteint → 404 avant toute lecture. **Session expirée → C6 avec `?retour=`** (et non 404), comme le prévoient la fiche et l'avis de l'architecte (ADR 007, complément 1) : conforme.
- Aucun lien `MANAGE` créé (le code n'en crée nulle part) ; `JOIN_VIDEO` : mêmes refus que C4 (sur place, annulé, fenêtre fermée) et même plafond de 30 liens par rendez-vous, partagé avec C4 par jeton (`FOR UPDATE`).

### Non-régression de C4 (`/rdv/{jeton}`)
✅ Extraction dans `ClientAppointmentScreen` relue ligne à ligne : contenu, messages, actions, `key={view.phase}`, `?annuler` et sélecteur de langue identiques ; seul ajout, `top` (absent sur `/rdv`). e2e `votre-rendez-vous` et `rejoindre-la-visio` verts (thèmes A, B, C, sans JavaScript, arabe).

### Conditions de vérification
- Identité du produit (C7) / thème du pro (C4) : ✅ ; police à 200 % et 320 px : ✅ (e2e + captures ; à 320 px / 200 %, les mots très longs se coupent en plein mot, « mathématiqu-es », accepté aux valeurs extrêmes) ; arabe de droite à gauche : ✅ (numéro de gauche à droite, chevrons retournés) ; hors ligne : encadré gris présent (lu, non testé en e2e sur C7) ; états vide ✅, chargement (barre commune) ✅, erreur : lu seulement ; 100 rendez-vous chez 5 pros : ✅ ; thème sombre : sans objet (pas de mode sombre dans l'identité validée).

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun) — les actions serveur `mes-rendez-vous/[id]/actions.ts` n'avaient aucun test de leurs gardes (interrupteur, session, utilisateur de la session) : ajouté par la QA.

Mineur :
- `(produit)/mes-rendez-vous/page.tsx` : l'état « erreur de lecture » n'a ni « Votre compte » ni « Se déconnecter » ; conforme à la planche 7b, mais le client ne peut pas se déconnecter tant que la base ne répond pas. À voir avec le designer, rien à faire dans ce ticket.
- `packages/db/src/access-links.ts:52-54` : commentaire mal recoupé (ligne courte « client) : crée un lien personnel pour ce »), sans effet.

### Écarts avec la maquette, à trancher par le PO (non tranchés par la QA)
1. **Pro en cours de suppression** : ses rendez-vous disparaissent tout de suite de C7 (comme C1, C4 par jeton, C5), alors que la maquette (partie 5, ligne « Rendez-vous d'un professionnel qui a supprimé son compte ») les montre « annulés par lui, puis disparus une fois ses données effacées ». Raison du développeur : aucune ligne ne doit mener à une page « introuvable ».
2. **Année** : ajoutée quand ce n'est pas l'année en cours (« Vendredi 1 janvier 2027 », règle de P8 `formatClientDay`), la planche montrait « Lundi 4 janvier » sans année. Visible dès maintenant sur les captures (rendez-vous de janvier).

### Petites corrections faites par la QA (commit séparé)
- `apps/web/src/navigation/progress-link.tsx` : commentaire remis à 110 colonnes (deux lignes dépassaient).

### Tests ajoutés par la QA
- `client-account.int.test.ts` : « fiche reliée sans le numéro prouvé (lien égaré, compte sans numéro) : introuvable, aucune action » (liste, détail, réponse, visio, statut inchangé, aucun lien) ; le cas A/B vérifie en plus qu'aucun lien n'a été créé pour B.
- `apps/web/src/app/(app)/mes-rendez-vous/[id]/actions.test.ts` (5 tests) : interrupteur éteint → 404 sans lecture ; sans session → C6 `?retour=` ; `forClientAccount` appelé avec l'utilisateur de la session et l'id lié (un id glissé dans le formulaire est ignoré) ; réponse inconnue → rien ; visio refusée ou cachée → retour sur C4, aucun lien.

### Contre-épreuves (toutes annulées, `git diff` vide ensuite)
- Filtre `phoneE164: provenPhone` retiré de `ownedWhere` → 3 échecs (dont le test ajouté).
- Filtre `deletionRequestedAt: null` retiré → 1 échec.
- `applyReply` sans `findAppointment` (écriture par id nu) → 2 échecs (A/B et test ajouté).
- « À venir » filtré par le début au lieu de la fin → 1 échec ; annulés exclus des « À venir » → 1 échec.
- Interrupteur retiré de `requireClientAccountUser` → 1 échec ; garde de session retirée des deux actions → 4 échecs.
- Disposition : `overflow-wrap`, grille d'une colonne sous 20 em et masquage des icônes retirés de C7, site reconstruit → les 4 tests « arabe, 320/1280 px et police à 200 % » échouent ; site reconstruit ensuite sans la mutation.

### Non vérifié
- **Non vérifié sur appareil** (téléphone Android du porteur, iPhone) ; TalkBack / VoiceOver réels ; état « erreur de lecture » et encadré hors ligne de C7 en e2e ; relecture de l'arabe par une personne de langue maternelle (demandée avant la fusion) ; captures pas encore validées par le porteur.

## Recette PO (19/12/2026)

**Verdict : accepté.** Recette **sur dossier** (fiche, textes de `packages/i18n/src/messages/{fr,ar}/clientAppointments.json`, 24 captures de `docs/captures/027-b/`, maquette `c7-mes-rendez-vous.md`). **Non vérifié sur l'appareil de test** (téléphone Android du porteur, iPhone).

1. **Textes** : les 19 clés `clientAppointments.*` sont mot pour mot celles du tableau « Textes exacts », en français et en arabe (titre d'onglet compris). Sur les captures : « Vos rendez-vous », « Heures du Maroc (GMT) » une seule fois, « À venir », « Passés », statuts, « Visio ouverte », « Votre compte », « Numéro WhatsApp », « Se déconnecter », état vide (phrase et aide) : conformes ; même chose en arabe (مواعيدكم، بتوقيت المغرب (GMT)، القادمة، السابقة، حسابكم، رقم واتساب، تسجيل الخروج). Règles de S-069 visibles : annulé à venir gardé à sa place, jour barré, « Annulé » non barré, pas de « Visio ouverte » sur un annulé ; jour en entier, jamais « aujourd'hui » ni « demain ».
2. **Écarts avec la maquette, tranchés** :
   - a. **Professionnel en cours de suppression : ses rendez-vous disparaissent tout de suite de C7. Accepté.** Aucune règle ni décision du porteur n'est contredite : quand le professionnel demande la suppression, le client reçoit le message WhatsApp d'annulation (ticket 036, T036-15 ; « quand le professionnel annule, le client reçoit automatiquement un message WhatsApp », périmètre du 2026-12-14), et l'effacement a lieu dans l'heure. Montrer une ligne « Annulé » pendant ce court délai n'apporte rien au client, et une ligne qui ouvre une page « introuvable » serait pire. Ça reste cohérent avec C1, C4 par jeton et C5 (page « introuvable » qui ne révèle rien, `page-introuvable.md`, point 4). La ligne de la maquette (partie 5, « Annulé par lui (message reçu), puis disparaît… ») est à corriger par le designer : « disparaît dès la demande de suppression (message d'annulation reçu sur WhatsApp) ». C'est une correction de documentation, sans ticket [P] (S-074).
   - b. **Année affichée quand ce n'est pas l'année en cours. Accepté.** Ça suit la règle de P8 (`formatClientDay`). Le jour reste en entier, sans « aujourd'hui » ni « demain ». Sans l'année, un rendez-vous de janvier vu en décembre (cas des captures) ou un passé de l'an dernier serait ambigu. Planche à aligner par le designer, comme au point a [P] (S-075).
3. **Mineur QA (état « erreur de lecture » sans « Se déconnecter »)** : **acceptable**, conforme à la planche 7b. L'état est passager, avec « Réessayer ». La déconnexion passe elle aussi par la base, donc elle échouerait très probablement au même moment. Aucun ticket.
4. **Arabe** : textes conformes à la fiche ; relecture par une personne de langue maternelle reportée en une fois avant le 027-z (décision 55). **Ne bloque pas la fusion.**

Registre des sources : S-074 et S-075 ajoutés à `docs/sources.md`.

## PR
- 2026-12-14, chef de projet : décision 26 du porteur : sur les écrans du client et dans les rappels, le fuseau est précisé : « heure du Maroc, GMT » (fr) / « بتوقيت المغرب، GMT » (ar, à faire relire) ; aucune mention de l'heure sur les écrans du professionnel.
