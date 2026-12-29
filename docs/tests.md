# Plan de test

Tenu par l'agent `qa`. Références : `docs/besoins.md`, `docs/architecture.md` (stratégie de test), tickets `docs/tickets/`.

Historique : 14/12/2026 — § 2 ajouté (QA ticket 001) ; § 3 ajouté et § 1.1 complété pour la logique métier (QA ticket 003) ; § 4 « Statuts, rappels, visio et compteurs » ajouté (QA ticket 004) ; § 5 « Modèle de données et cloisonnement » ajouté (QA ticket 002).

---

## 1. Stratégie

### 1.1 Niveaux de test
| Niveau | Outil | Portée | Seuil / règle |
|---|---|---|---|
| Unitaire logique métier | Vitest (`packages/domain`, couverture v8) | Règles, calculs, cas de référence, bornes | couverture ≥ 90 % des lignes (`packages/domain/vitest.config.ts`) ; heures recalculées hors du code testé |
| Données | | Stockage, migrations, export → import = identité | Chaque migration testée |
| Réseau | | Services externes simulés, erreurs (401, 429, hors réseau) | Pas de réseau réel en test |
| Interface | | Parcours principaux, textes, disposition | |
| Manuel sur l'appareil de test | — | Ce qui ne s'automatise pas | Protocole écrit ci-dessous |

### 1.2 Règles
- **Familles de cas par fonctionnalité** : nominal, référence (calculé à la main dans le ticket et rejoué en test), limites, invalides, propriétés (plafonds, monotonie), reproductibilité.
- **Un bug ⇒ un test reproducteur** : écrit dès que le bug est connu, **désactivé avec la mention `BUG-NNN`** (ex. raison de désactivation « BUG-NNN : … ») tant que la correction n'est pas faite, pour que la suite reste verte pour toute l'équipe ; fiche `docs/tickets/BUG-NNN-titre.md`. Le développeur le réactive avec la correction (rouge avant, vert après).
- **Test instable** (passe puis échoue sans changement) : le rejouer **seul N fois** (ex. 10) pour mesurer ; s'il reste instable, fiche BUG et correction du test, jamais un simple « relancer jusqu'au vert ».
- **Rejouer sur la base avant d'accuser un ticket** : un échec inattendu est rejoué sur `develop` ; s'il y échoue aussi, il ne vient pas du ticket. Les échecs apparaissent plus souvent quand plusieurs agents compilent en même temps.
- **Conditions de vérification** : les tests d'interface couvrent les conditions cochées dans le ticket (thème sombre, police agrandie, petit écran, hors ligne, états vide/erreur/chargement).
- **Contre-épreuve** : un test important est vérifié en cassant temporairement le code (il doit échouer), puis la mutation est annulée ; consigné dans la fiche « Revue + QA ».
- **Pas de réseau en test** ; données de test anonymisées uniquement.
- Les tests ne laissent rien tourner derrière eux (tâches, processus, fichiers temporaires).
- Identifiants de cas stables (`X-NNN`), repris dans le nom ou le commentaire du test.
- **axe après une navigation dans la page** (lien `<Link>`, `router.push`/`router.replace`, action serveur qui redirige) : attendre d'abord le titre exact (`await expect(page).toHaveTitle(…)`), puis lancer axe. Next.js 16 retire le `<title>` puis le remet un rendu plus tard à chaque changement de page ; axe lancé dans ce trou signale `document-title` (BUG-012). Ne jamais exclure la règle. Depuis BUG-028, l'aide commune `blockingAxeViolations` (`support/page-checks.ts`, seule copie, réexportée par `helpers/pro-login.ts`) attend elle-même un `document.title` non vide (5 s au plus, puis analyse quand même : un titre vraiment absent reste signalé) : les pages à `generateMetadata` asynchrone reçoivent leur `<title>` en flux après le contenu, et après une redirection d'action serveur (connexion, retour à C7) la page est affichée un instant sans titre. Ne pas écrire d'autre `new AxeBuilder` dans les specs ; garder `toHaveTitle(…)` quand le titre exact fait partie du critère.
- **Tests e2e indépendants de l'heure de lancement** (BUG-023, BUG-030) : pas de date figée au chargement du fichier qu'on combine ensuite avec un « aujourd'hui » recalculé (figer un instant absolu, ou tout recalculer à chaque test) ; un rendez-vous « dans n minutes » peut tomber le lendemain (ouvrir l'agenda par `?date=` du rendez-vous) ou ouvrir « la veille » (début avant 00 h 15) ; pour une phrase qui ne doit pas dire « la veille », placer le rendez-vous loin de minuit (après-demain à midi). Vérification : décaler `Date` de Node par un module préchargé (`NODE_OPTIONS=--require …`) pour le lanceur et les serveurs (remplacer `Date` par une fonction qui recopie `now`, `UTC`, `parse` et le prototype : une sous-classe fait échouer le chargement de `next.config.ts`), et `page.clock.install({ time: Date.now() })` dans la page ; l'horloge de PostgreSQL (`now()`, `createdAt`) n'est pas décalée, donc les tests « Nouveau » ne valent rien dans ce mode.
- **Saisie juste après un changement d'écran qui déplace le focus** (BUG-024) : `fill` de Playwright donne le focus au champ, puis frappe le texte dans l'élément qui a le focus **à ce moment-là**. Si un effet de l'écran (`useEffect`) déplace le focus entre les deux (titre du second temps des formulaires de code `WhatsAppCodeFormView` / `EmailCodeFormView`), le texte est perdu sans erreur. Avant de saisir, attendre que le focus soit posé (`waitForCodeStep` de `helpers/client-login.ts`, ou `await expect(titre).toBeFocused()`), jamais un `waitForTimeout`. Vaut aussi pour P2, dont le second temps pose le focus sur son titre à son arrivée (`isTitleFocusedOnMount`, BUG-025). Les écrans qui posent le focus sur le champ lui-même (P1 par e-mail, `LoginForm`) ne sont pas concernés. Boutons « Continuer » / « متابعة » cherchés avec `exact: true` (« Continuer avec Google »).
- **Largeur utile d'un champ** (BUG-033) : `getBoundingClientRect().width` moins les bords et les marges intérieures, jamais `clientWidth` : sur un `input`, Chromium en retire déjà les marges intérieures, WebKit non. Une largeur de texte dépend des polices du système (P1, C6 et C7 n'ont pas de police téléchargée pour le texte courant) : prévoir une police large, celle de la CI (DejaVu Sans) l'est plus que Segoe UI.
- **Police à 200 % puis mesure** (BUG-027) : passer par `enlargeText(page)` de `e2e/tests/support/page-checks.ts`, jamais par un `addStyleTag` suivi aussitôt d'une mesure. La barre du bas des écrans qui utilisent `useIsBarSticky` cesse d'être fixée un rendu après le changement de taille du texte (notification de son `ResizeObserver`) ; mesurer avant, c'est parfois mesurer la barre encore fixée, posée sur le contenu. `enlargeText` attend ce tour de notification.
- **Copier-coller** (BUG-033) : WebKit sur Windows se sert du presse-papiers du poste, commun à tous les tests en cours (vérifié : un texte coupé dans un navigateur se colle dans un autre) ; chaque Chromium des tests a le sien. Pas de vrai Ctrl+C / Ctrl+V dans WebKit : événement `paste` puis `page.keyboard.insertText` (voir « coller au clavier », `reglages-whatsapp.spec.ts`).

### 1.3 Commandes
**Prérequis d'environnement (OBLIGATOIRE)** : Node **24.24.0**, pnpm **10.22.0**, Docker 28 démarré (base PostgreSQL 18 locale : `docker compose up -d db`), navigateurs de Playwright installés (`pnpm exec playwright install chromium webkit`, depuis `e2e/`). Aucune variable à poser pour les tests : la base de test est `rdv_test` du conteneur local (remplaçable par `TEST_DATABASE_URL`). Commandes vérifiées au ticket 001 (2026-12-14). Depuis le ticket 002, les tests de `@rdv/db` créent à chaque lancement leur propre base jetable `rdv_test_run_…` sur ce serveur, y rejouent toutes les migrations, puis la suppriment (le compte doit avoir le droit `CREATEDB`) ; plusieurs worktrees peuvent donc tester en même temps.

| Besoin | Commande |
|---|---|
| Suite complète (= CI) | `pnpm check` (mise en forme, lint, types, tests unitaires et d'intégration, build) puis `pnpm test:e2e` |
| Tests unitaires et d'intégration seuls | `pnpm test` |
| Un module | `pnpm --filter @rdv/domain test` (avec couverture, seuil 90 % des lignes) ; `pnpm --filter @rdv/db test` ; `pnpm --filter @rdv/web test` |
| Un seul fichier | `pnpm --filter @rdv/domain test time-zone.test.ts` (sans `--` : avec, pnpm le transmet tel quel et Vitest ignore le filtre) |
| Bout en bout | `pnpm test:e2e` (reconstruit le site ; Chromium et WebKit, téléphone et ordinateur ; port 3100, ou `E2E_PORT`) ; rapport dans `e2e/playwright-report/` |
| Bout en bout sans reconstruire | `E2E_SKIP_BUILD=1 pnpm test:e2e <fichier> --project=<projet>` après un `pnpm --filter @rdv/web build:e2e` (refus clair s'il n'y a pas de build ; après un `pnpm build` ordinaire, la visio échoue) ; une partie de la CI : depuis `e2e/`, `node scripts/split-tests.mjs --part N/12 --out <liste>` puis `E2E_SKIP_BUILD=1 pnpm test:e2e --test-list=<liste>` (ticket 057) |
| Règles d'architecture | comprises dans `pnpm test` (`tests/module-boundaries.test.ts`, lancé en premier) ; un import interdit fait aussi échouer `pnpm lint` |

Conventions de fichiers de test : `*.test.ts` (sans base ni réseau), `*.int.test.ts` (tests d'intégration avec PostgreSQL ; ils échouent si la base n'est pas démarrée, jamais sautés en silence), `e2e/tests/*.spec.ts` (Playwright).

Préparer la base dans un test de bout en bout : aides de `e2e/tests/helpers/database.ts` (`runSql`, `readJson` et les aides qui s'en servent). Depuis le BUG-002 (17/12/2026), chaque appel passe par `e2e/tests/helpers/sql-runner.mjs`, un processus Node court qui se connecte directement à la base `rdv_e2e_<port>` avec le pilote `pg` déjà installé pour `@rdv/db` (environ 0,15 s par appel au lieu de 3 à 4 s avec `prisma db execute`) ; une erreur SQL ou une base injoignable fait échouer le test avec le message de PostgreSQL. Le SQL de ces aides est écrit par les tests seulement, jamais tiré de l'extérieur.

Ne pas lancer de « clean » global ni arrêter un démon de build partagé quand plusieurs agents travaillent en parallèle.

---

## 2. Squelette et garde-fous (ticket 001)

### 2.1 Référence et nominal
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| S-R01 | `Africa/Casablanca` le 2027-02-15 et le 2027-07-01 | décalage 0 (ADR 006) | `packages/domain/src/time/time-zone.test.ts` |
| S-R02 | Paris hiver / été, Toronto hiver, Kolkata, UTC | +60 / +120, −300, +330, 0 | idem |
| S-R03 | `GET /api/health`, base `rdv_test` démarrée | 200 `{"status":"ok"}`, `Cache-Control: no-store` | `apps/web/src/app/api/health/route.int.test.ts` |
| S-R04 | Page `/` (Chromium, WebKit ; téléphone, ordinateur) | 200, titre « RDV Pro », `lang="fr"`, axe sans violation critique ou sérieuse, aucune erreur console | `e2e/tests/home.spec.ts` |
| S-R05 | En-têtes de toute réponse | CSP avec `frame-ancestors 'none'`, `default-src 'self'`, `object-src 'none'` ; `nosniff` ; `strict-origin-when-cross-origin` ; pas de `X-Powered-By` | `apps/web/src/security-headers.test.ts`, `e2e/tests/home.spec.ts` |

### 2.2 Erreurs
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| S-E01 | Base injoignable (port 1) | 503 `{"status":"error"}`, sans détail technique | `route.int.test.ts`, `packages/db/src/health.int.test.ts` |
| S-E02 | `DATABASE_URL` absente | 503 `{"status":"error"}` | `route.int.test.ts` |
| S-E03 | Fuseau inconnu | `RangeError` | `time-zone.test.ts` |
| S-E04 | Base de test arrêtée | les tests `*.int.test.ts` échouent (jamais sautés) | contre-épreuve QA 001 (`TEST_DATABASE_URL` vers le port 1) |

### 2.3 Garde-fous d'architecture
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| S-A01 | Import interdit entre modules (partie 4 de l'architecture), par nom de paquet, chemin relatif ou import dynamique | `pnpm lint` échoue avec « Dépendance interdite entre modules » | `tests/module-boundaries.test.ts` (20 interdits, 7 autorisés) |
| S-A02 | `domain` importe React, Next.js, Prisma, `node:*` | erreur de lint | idem |

### 2.4 Non couvert par un test automatique
- `pnpm dev` et `next start` lisent le `.env.local` de la racine : vérifié à la main (QA 001), pas de test.
- Police agrandie, thème sombre, arabe : sans objet pour la page provisoire (tickets 007, 032).

---

## 3. Créneaux libres et fuseaux horaires (ticket 003) — périmètre points 1 et 3, architecture 6.1 et 6.2, ADR 006

Code : `packages/domain/src/slots/`. Les heures attendues sont recalculées hors du code testé : `Intl.DateTimeFormat` (décalage affiché) et la base de fuseaux de Windows (.NET `TimeZoneInfo`), qui concordent (QA 003, 14/12/2026). Professionnel de référence : `Africa/Casablanca` (UTC+0 toute l'année depuis le 2026-09-20).

### 3.1 Référence et nominal
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| C-R01 | Plage du mardi 17–19 h (visio), maintenant = lundi 18/01/2027 8 h | 1ᵉʳ créneau mardi 19/01 17:00 UTC ; Paris « 18 h 00 » + « 17 h 00 » ; Montréal « 12 h 00 » ; arabe « 18:00 » / « 17:00 » | `reference-cases.test.ts` |
| C-R02 | Mardi 16/03/2027 17 h au Maroc | Paris 18 h (encore UTC+1) ; Montréal 13 h (UTC−4 depuis le 14/03) | idem |
| C-R03 | Mardi 06/07/2027 17 h au Maroc | Paris 19 h ; Montréal 13 h | idem |
| C-R04 | Ramadan : lundi 15/02/2027 10 h sur place | 10:00 UTC ; Paris 11 h | idem ; garde-fou S-R01 |
| C-R05 | Client au Maroc ou à Londres en hiver | une seule heure (`professional = null`) | `format-time.test.ts` |
| C-R06 | Deux plages du même jour, visio et sur place | chaque créneau porte le mode de sa plage | `free-slots.test.ts` |
| C-R07 | Valeurs par défaut | 60 min ; 15/30/45/60/90/120 ; 4 h ; 30 jours ; `Africa/Casablanca` ; semaine du lundi (S-001 à S-004, S-012) | `free-slots.test.ts`, `daylight-saving.test.ts` (D-09) |

### 3.2 Changements d'heure
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| C-D01 | Client à Paris le 28/03/2027 ; créneaux 0, 1, 2 h au Maroc | 1 h, 3 h, 4 h à Paris | `daylight-saving.test.ts` (D-01) |
| C-D02 | Client à Montréal le 14/03/2027, 6 h et 7 h UTC | 1 h puis 3 h | D-02 |
| C-D03 | Retour à l'heure d'hiver (Montréal 07/11, Paris 31/10) | même heure affichée deux fois, heure du Maroc différente | D-03, D-04 |
| C-D04 | Professionnel à Paris, plage 1–5 h le 28/03 ; 1–4 h le 31/10 | 3 créneaux ; 4 créneaux (durée réelle) | `free-slots.test.ts` |
| C-D05 | Professionnel à Toronto, 1–4 h le 14/03 ; 1–3 h le 07/11 | 2 créneaux ; 3 créneaux | D-06, D-07 |
| C-D06 | Heure sautée / doublée (2 h 30 à Paris) | avancée à 3 h 30 / première des deux | `zoned-time.test.ts` |

### 3.3 Limites
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| C-L01 | Créneau qui finit à la fin de la plage ; plage trop courte | gardé ; aucun créneau | `free-slots.test.ts` |
| C-L02 | Début exactement à maintenant + 4 h ; à maintenant + 30 jours | gardés (limites comprises) | idem |
| C-L03 | Minuit : « 00:00 » de début, « 24:00 » ou « 00:00 » de fin | plage jusqu'à minuit du jour | idem |
| C-L04 | Rendez-vous annulé ; rendez-vous qui touche sans chevaucher ; rendez-vous décalé | libère ; ne retire pas ; retire les deux créneaux touchés | idem |
| C-L05 | Durées de 5 min et 8 h ; horizon 0 ; aucune plage ; tout pris | 12 créneaux / 1 ; aucun ; aucun ; aucun | idem |
| C-L06 | Professionnel à Auckland (UTC+13) : jour de l'horizon déjà commencé chez lui, pas en UTC | créneau gardé | D-08 |
| C-L07 | Jour différent chez le client (21 h la veille à Montréal ; minuit le lendemain à Paris) | `dayOffset` −1 / +1 | `format-time.test.ts`, D-05 |

### 3.4 Invalides
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| C-E01 | Fuseau du navigateur inventé, vide, décalage fixe, nombre, absent, trop long | repli sur le fuseau du professionnel, sans erreur | `client-time-zone.test.ts`, `format-time.test.ts` |
| C-E02 | Durée nulle ou non entière, délai ou horizon négatif, jour 7 ou −1, heure mal écrite, fuseau du professionnel inconnu | `RangeError` | `free-slots.test.ts`, `zoned-time.test.ts` |

### 3.5 Contre-épreuves faites (QA 003)
Délai `<` → `<=` ; statut annulé ignoré ; dernier jour pris en UTC ; « même heure » remplacé par « même nom de fuseau » ; heure sautée avec le décalage d'après : chaque mutation fait échouer au moins un test (détail dans le ticket 003).

### 3.6 Non couvert
- Phrase « heure du client — heure du professionnel » (`time.twoZones`) : non utilisée en V1 (décision 25, S-026) ; toutes les heures s'affichent à l'heure du Maroc avec `time.oneZone`.
- Performance : mesurée à la main (30 jours, 14 plages de 12 h, créneaux de 5 min, 300 rendez-vous : environ 50 ms) ; pas de test automatique (il serait instable).

---

## 4. Statuts, rappels, visio et compteurs (ticket 004)

Fonctions pures de `packages/domain` ; aucune ne lit l'horloge (`now` en paramètre). Valeurs : `docs/sources.md` S-005 (rappels 24 h et 60 min avant) et S-006 (visio de 15 min avant le début à 30 min après la fin). Toutes les heures sont des instants UTC ; « la veille » = 24 h avant l'instant, même si le fuseau du client change d'heure (ADR 006).

### Référence (calculés à la main)
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| R-R01 | RDV 10/01/2027 18 h–19 h au Maroc (UTC+0), pris le 03/01 | rappels 09/01 18 h et 10/01 17 h UTC, `PLANNED` ; visio 17 h 45 – 19 h 30 | `packages/domain/src/reminders/reference-cases.test.ts` |
| R-R02 | RDV 28/03/2027 10 h heure de Paris (8 h UTC), jour du passage à l'heure d'été | rappel de la veille 27/03 8 h UTC (= 9 h à Paris) | idem |

### Nominal et règles
| Id | Règle | Test |
|---|---|---|
| R-N01 | `BOOKED` → `CONFIRMED` ; `BOOKED`/`CONFIRMED` → `CANCELLED` (auteur gardé) ; tout le reste refusé ; `COMPLETED` dès l'heure de fin ; `NO_SHOW` jamais produit | `appointments/appointment-status.test.ts` |
| R-N02 | Annulation : rappels `PLANNED` à sauter (client et professionnel) ; message `CANCELLED_BY_PROFESSIONAL` seulement si le professionnel annule avant le début ; ce message n'est jamais sauté | `appointments/cancellation.test.ts`, `reminders/reminder-schedule.test.ts` |
| R-N03 | Réponse au rappel : confirmer, annuler ; ignorée avec raison (annulé, commencé, déjà confirmé, statut inattendu) | `reminders/reminder-reply.test.ts` |
| R-N04 | Modèle WhatsApp : `rappel_visio` seulement si visio **et** `VIDEO_VISIBLE` vrai (faux par défaut) ; langue du rendez-vous | `reminders/reminder-template.test.ts` |
| R-N05 | Compteurs par professionnel et mois UTC ; `isOverMonthlyCap()` toujours « non » sans plafond | `usage/usage-counters.test.ts` |

### Limites
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| R-L01 | Réservé exactement 24 h avant ; puis 1 ms plus tard | veille `PLANNED` ; puis `SKIPPED` | `reference-cases.test.ts` |
| R-L02 | Réservé 3 h / 30 min / 1 min avant ; 1 an avant ; déjà commencé | (`SKIPPED`, `PLANNED`) / deux `SKIPPED` / deux `SKIPPED` / deux `PLANNED` / deux `SKIPPED` | `reminder-schedule.test.ts`, `reference-cases.test.ts` |
| R-L03 | Rappel dû exactement maintenant | `PLANNED` (1 ms plus tard : `SKIPPED`) | `reminder-schedule.test.ts` |
| R-L04 | Annulation par le professionnel 1 ms avant le début ; à l'heure de début | message créé ; aucun message | `reference-cases.test.ts`, `cancellation.test.ts` |
| R-L05 | Réponse au rappel 1 ms avant le début ; à l'heure de début | appliquée ; ignorée `APPOINTMENT_PAST` | `reference-cases.test.ts`, `reminder-reply.test.ts` |
| R-L06 | Visio : début − 15 min − 1 ms ; début − 15 min ; fin + 30 min − 1 ms ; fin + 30 min | fermé ; ouvert ; ouvert ; fermé | `video/video-access.test.ts` |
| R-L07 | Mois d'usage : 31/12 23:59:59.999 UTC ; 01/01 0 h UTC | `2026-12` ; `2027-01` | `usage-counters.test.ts` |

### Invalides
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| R-E01 | Réglage de fenêtre visio négatif, `NaN` ou infini | `RangeError` | `video-access.test.ts` |
| R-E02 | Confirmer/annuler un rendez-vous annulé, terminé ou `NO_SHOW` | refusé (`TRANSITION_NOT_ALLOWED`) | `appointment-status.test.ts`, `cancellation.test.ts` |

### Contre-épreuves faites (QA 004)
`<` → `<=` dans `planReminders` ; message d'annulation sans condition de début ; borne de fermeture de la visio incluse ; interrupteur `VIDEO_VISIBLE` ignoré ; rappel de la veille à 23 h : chaque fois au moins un test échoue.

### Hors périmètre (tickets suivants)
Envoi réel et relances (021-c) ; webhook et idempotence (021-c/d) ; salle de visio et jeton (022-b) ; plafond réel (après le pilote).

---

## 5. Modèle de données et cloisonnement (ticket 002) — architecture 5.2, 5.5, 9.3 ; ADR 002, 005, 007

Tests dans `packages/db/src/` : `schema.int.test.ts`, `professional-scope.int.test.ts`, `cascade.int.test.ts`, `demo-data.int.test.ts`, `errors.test.ts`, `professional-scope.test.ts`, `index.test.ts` ; `apps/web/src/auth-tables.test.ts`.

### Référence et nominal
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| D-R01 | Base vide, `prisma migrate deploy` | toutes les migrations du dépôt appliquées ; `btree_gist` active ; 13 `id` en UUID ; tous les instants en `timestamptz` | `schema.int.test.ts` (« migrations (CA7) ») |
| D-R02 | Nouveau professionnel (par Prisma, et par SQL brut) | thème `CLAY`, fuseau `Africa/Casablanca`, `fr`, 60 min, pas de `defaultMode` ; colonne `theme` non vide, défaut `'CLAY'` | `schema.int.test.ts` |
| D-R03 | Rendez-vous pris sur une plage, puis plage modifiée | le rendez-vous garde son mode | `schema.int.test.ts` |
| D-R04 | `seedDemoData` (date fixe) | 3 professionnels (`CLAY`, `NIGHT_SAFFRON`, `INK`), e-mails `@example.com`, chacun en visio et sur place, rendez-vous passés et à venir, chaque rendez-vous dans une plage du même mode ; relançable sans doublon | `demo-data.int.test.ts` |
| D-R05 | Tables Better Auth (plugins e-mail OTP, téléphone, Google) | aucun champ attendu par `getAuthTables` ne manque | `auth-tables.test.ts` |

### Anti-chevauchement (CA2)
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| D-C01 | Deuxième rendez-vous qui chevauche, même créneau, créneau englobant | `SlotTakenError` | `schema.int.test.ts` |
| D-C02 | Deux réservations **simultanées** du même créneau | une passe, l'autre `SlotTakenError` | idem (QA) |
| D-C03 | Fin = début du suivant ; deux professionnels à la même heure | acceptés | idem |
| D-C04 | Rendez-vous annulé | créneau libéré ; le remettre en `BOOKED` sur un créneau repris → `SlotTakenError` | idem |
| D-C05 | Rendez-vous `NO_SHOW` | le créneau reste occupé | idem (QA) |

### Cloisonnement (CA4, CA5) — chaque fonction de `forProfessional`
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| D-S01 | A lit / modifie / supprime une plage, un client, un rendez-vous de B | `null`, liste vide ou `RecordNotFoundError` ; rien ne change chez B | `professional-scope.int.test.ts` |
| D-S02 | Identifiant mal formé (`pas-un-uuid`, `1 OR 1=1`) | comme un identifiant inexistant | idem |
| D-S03 | Champ en trop (`professionalId`, `slug`, `status`, `id`) dans les données | ignoré | idem (QA pour `findOrCreateClient`, `createAppointment`, `updateAppointmentStatus`, `updateProfile`) |
| D-S04 | Rendez-vous qui vise le client d'un autre professionnel, écrit directement en base | refusé par la clé étrangère composée | `schema.int.test.ts` |
| D-S05 | Liste des fonctions exportées par `@rdv/db` | figée | `index.test.ts` |

### Suppressions en cascade (CA6)
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| D-D01 | Suppression du `User` d'un professionnel | profil, sessions, comptes, plages, clients, rendez-vous, rappels, liens, compteurs, abonnements supprimés ; l'autre professionnel intact | `cascade.int.test.ts` |
| D-D02 | Suppression d'un client | rendez-vous, rappels, liens supprimés ; compteurs, compte du client et autres fiches gardés | idem |
| D-D03 | Suppression du compte d'un client | `Client.userId` vide sur toutes ses fiches ; fiches et rendez-vous gardés | idem |

### Limites et invalides
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| D-L01 | Nom arabe + latin de plus de 500 caractères | gardé tel quel | `schema.int.test.ts` |
| D-L02 | Numéros marocain, français, canadien, 15 chiffres | acceptés | idem |
| D-I01 | Numéro sans `+`, local, avec espaces, 16 chiffres, vide | refusés par la base | idem |
| D-I02 | Plage : jour 7 ou −1, « 9:00 », « 25:00 », début ≥ fin | refusée | idem |
| D-I03 | Doublons : `slug`, `userId`, (professionnel, numéro), (rendez-vous, type de message), (fournisseur, id de webhook) ; tentatives > 3 | refusés | idem |

### Fiche client créée en même temps (BUG-001, corrigé)
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| D-B01 | 3 appels simultanés de `findOrCreateClient` pour un nouveau numéro (10 fois) | même fiche pour tous, sans erreur | `professional-scope.int.test.ts` (« BUG-001 : … renvoie la même fiche ») |
| D-B02 | A et B créent en même temps, deux fois chacun, une fiche pour le même nouveau numéro (5 fois) | une fiche par professionnel, chacune avec son nom | idem (« BUG-001 : … garde deux fiches séparées ») |
| D-B03 | `upsert` échoue sur une autre erreur que l'unicité (vérification, clé étrangère, erreur quelconque) | l'erreur d'origine remonte, aucune relecture | `professional-scope.test.ts` (QA, sans base) |
| D-B04 | Violation d'unicité mais fiche introuvable à la relecture | l'erreur d'origine remonte | idem (QA) |
| D-B05 | Reconnaissance de la violation d'unicité (`P2002`, `23505`) | vrai ; faux pour `23P01`, une erreur quelconque, un objet, `null` | `errors.test.ts` |

Contre-épreuves (QA BUG-001, 2026-12-14) : correction retirée → D-B01 et D-B02 rouges (`P2002`) ; relecture sans le filtre du professionnel → D-B02 rouge ; relecture sur toute erreur → D-B03 rouge (aucun test d'avant la QA ne le voyait).

### Non couvert par un test automatique
- `pnpm db:seed` en ligne de commande (chargement par Vite, refus si `NODE_ENV=production`, priorité d'une `DATABASE_URL` posée sur `.env.local`) : vérifié à la main par la QA 002 sur une base jetable.
- Absence de dérive entre `schema.prisma` et la migration : vérifiée en CI depuis le ticket 031 (job `integration`, étape « Migrations conformes au schéma Prisma » : `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code` sur une base migrée ; contre-épreuve faite le 2026-12-14 : un champ ajouté au schéma sans migration donne le code 2). Pas de test Vitest.
- Plages qui se chevauchent un même jour : pas de contrainte en base ; refusées par le ticket 010 (CA4).

### Alignement des types du domaine sur les énumérations (ticket 038)
Fichier : `packages/db/src/domain-enums.test.ts` (sans base). Une valeur ajoutée ou retirée **dans `schema.prisma`** fait échouer `pnpm test` et `pnpm typecheck` ; **dans le domaine**, elle fait échouer `pnpm typecheck` seulement (les listes `satisfies Record<…>` sont des copies : à mettre à jour avec le type).

| Id | Type du domaine | Énumération Prisma | Attendu |
|---|---|---|---|
| D-E01 | `AppointmentMode` | `AppointmentMode` | mêmes valeurs |
| D-E02 | `Locale` | `Locale` | mêmes valeurs |
| D-E03 | `AppointmentStatus` | `AppointmentStatus` | mêmes valeurs, plus `COMPLETED` côté domaine seulement (calculé, jamais enregistré) |
| D-E04 | `CancelledBy`, `ReminderKind`, `ReminderStatus`, `UsageKind` | mêmes noms | mêmes valeurs (ajoutés par la QA 038) |

Non couverts (pas de type recopié dans le domaine aujourd'hui) : `Theme`, `AccessLinkPurpose`, `WebhookProvider`, `WebhookEventKind`. Contre-épreuves faites (QA 038) : `"en"` ajouté à `Locale` et `"EXPIRED"` à `AppointmentStatus` du domaine, `"QUEUED"` à `ReminderStatus` du domaine → `pnpm typecheck` rouge ; `PHONE` ajouté à `AppointmentMode` et `SMS` à `UsageKind` dans `schema.prisma` puis `pnpm db:generate` → test rouge ; tout annulé.

---

## 6. Recette en ligne sur Render (ticket 005) — `render.yaml`, `docs/deploiement.md`
Fichier : `tests/render-blueprint.test.ts` (lancé par `pnpm test`, lecture du texte de `render.yaml`, sans analyseur YAML). En-tête HTTPS : `apps/web/src/security-headers.test.ts` et `e2e/tests/home.spec.ts`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| R-01 | valeurs écrites en clair | seulement `PORT`, `COREPACK_ENABLE_DOWNLOAD_PROMPT`, `NEXT_TELEMETRY_DISABLED`, `DEMO_DATA` (`allowed`, ticket 028-a) ; aucune autre ligne `value:` (forme sur une ligne comprise, ajout QA 005) | `n'écrit en clair que des réglages publics` |
| R-02 | offre et région | `plan: free` et `region: frankfurt`, exactement deux fois (site et base) ; une base sans `plan` serait payante (`0.1c-256mb`) | `reste sur l'offre gratuite…` |
| R-03 | branche, santé | `branch: develop`, `healthCheckPath: /api/health` | `publie la branche develop…` |
| R-04 | commande de build | installer, migrer, démonstration, construire, dans cet ordre | `applique les migrations avant de construire…` |
| R-05 | adresse de la base | `fromDatabase` ; aucune adresse `postgres://` | `prend l'adresse de la base chez Render…` |
| R-06 | base fermée, CI verte | `ipAllowList: []` dans la base, PostgreSQL `"18"`, `autoDeployTrigger: checksPass` (ajout QA 005) | `ferme la base à Internet…` |
| R-07 | HSTS | `Strict-Transport-Security: max-age=63072000` hors développement, absent en développement ; présent sur le site construit | test unitaire + e2e |

Contre-épreuves faites (QA 005) : HSTS envoyé aussi en développement → test unitaire rouge ; `plan: free` retiré de la base → R-02 rouge ; `RESEND_API_KEY` en clair (sur deux lignes, puis sur une ligne) → R-01 rouge (la forme sur une ligne passait avant l'ajout QA) ; `ipAllowList: []` retiré, `autoDeployTrigger: commit` → R-06 rouge. Tout annulé.

Non couvert par un test automatique (vérifiable seulement chez Render, après création par le porteur) : acceptation de Francfort en gratuit, `corepack enable` sur la machine de build, accès à la base depuis le build, `/api/health` à l'adresse de recette, durée et mémoire du build, recréation de la base expirée par « Manual Sync ». Vérifié à la main (QA 005) : site construit lancé comme chez Render (`next start`, `NODE_ENV` de production) → `/api/health` 200 `{"status":"ok"}`, HSTS présent, `noindex, nofollow` sur `/` ; `pnpm db:seed` avec `NODE_ENV=production` refusé. Relance du jeu de démonstration sans doublon : `demo-data.int.test.ts`.

### 6.1 CI : délais et nouvelles tentatives des étapes réseau (ticket 042) — `docs/deploiement.md`, « Étapes réseau »
Pas de test Vitest ni Playwright : la vérification porte sur `.github/workflows/ci.yml` (job `e2e-partie`).

| Id | Cas | Attendu | Comment |
|---|---|---|---|
| CI-R01 | Cas normal | « Téléchargement, essai 1 sur 3 », « Download complete and in download only mode », puis à l'étape d'installation « Need to get 0 B/221 MB » | journal de chaque partie e2e de la PR (`gh run view --job <id> --log`) |
| CI-R02 | Commande en échec 3 fois | 3 `::warning::` (code de la commande), `::error::` « … après 3 essais », sortie 1 | boucle extraite du YAML, faux `pnpm`/`node` (QA 042) |
| CI-R03 | Commande trop lente | code 124 à chaque essai, puis `::error::`, sortie 1 | idem, délai ramené à 2 s |
| CI-R04 | Succès au 2e ou 3e essai | sortie 0, un `::warning::` par essai raté | idem |
| CI-R05 | Miroir Azure | retiré de `/etc/apt/apt-mirrors.txt` au 3e essai seulement, et seulement s'il reste un autre miroir | idem, fichier de miroirs factice |
| CI-R06 | `APT_CONFIG` arrive jusqu'à apt | Playwright lancé en administrateur ne repasse pas par `sudo` (`transformCommandsForRoot` : `sh -c` direct) ; journal sans « Switching to root » à l'étape de téléchargement | lecture de `playwright-core` 1.66.0 + journal CI |
| CI-R07 | Syntaxe | actionlint 1.7.12 (image Docker déjà présente) sans remarque ; Prettier conforme | commande de « Étapes réseau » |

Non couvert : un vrai miroir lent sur la CI (pas reproductible à la demande) ; l'arrêt d'apt-get par `timeout` sur la vraie machine (comportement documenté de GNU `timeout`, qui signale tout son groupe de processus).

### 6.2 CI : tests de bout en bout en 12 parties, site construit une fois (ticket 057) — `docs/deploiement.md`, « Jobs »
Pas de test Vitest ni Playwright : la vérification porte sur `.github/workflows/ci.yml` (jobs `build-e2e`, `e2e-partie`, `e2e`) et `e2e/scripts/split-tests.mjs`, `build-unless-skipped.mjs`.

| Id | Cas | Attendu | Comment |
|---|---|---|---|
| CI-P01 | Découpage complet | 12 parties de même taille ; « perdus : 0 ; en double : 0 » | `node scripts/split-tests.mjs --check 12` depuis `e2e/` ; contre-vérification indépendante : union des 12 `--list --test-list` triée = `--list` complet (QA 057 : 5040 = 5040) |
| CI-P02 | Garde d'une partie | une ligne de la liste qui ne correspond à aucun test (Playwright l'ignore en silence) → « Playwright retient 419 tests au lieu de 420 », sortie 1 | contre-épreuve QA 057 (liste altérée dans `--part`) |
| CI-P03 | Garde du découpage | un test retiré de `pickPart` → « perdus : 1 », sortie 1 | contre-épreuve QA 057 (`--check` ; non lancé par la CI) |
| CI-P04 | Attente du site | build rouge, annulé ou sauté → `::error::` « a fini sans site », sortie 1 aussitôt ; artefact présent → « Site reçu » ; téléchargement en échec ou build vert sans artefact → `::error::` après 9 min | boucle extraite du YAML, faux `gh` (QA 057) |
| CI-P05 | Agrégateur `e2e` | rouge si `build-e2e` ou les parties ne sont pas `success` | lecture (deux tests de chaîne) |
| CI-P06 | Local | `E2E_SKIP_BUILD=1 pnpm test:e2e` sans `apps/web/.next/BUILD_ID` → message clair, sortie 1 ; avec build → « build sauté », `BUILD_ID` inchangé ; sans la variable → `build:e2e` | QA 057 (spec `adresse-inconnue`, `E2E_PORT=3175`) |
| CI-P07 | Artefact `site-e2e` | aucun secret ni `.env` ; CSP avec LiveKit local (`ws://127.0.0.1:*`) ; `config.env` vide | artefact du run 51422284686 téléchargé et fouillé (QA 057) |
| CI-P08 | Somme des parties | réussis + sautés de toutes les parties = total de `--list` | journaux des runs 51413645396 et 51422284686 : 3299 + 1741 = 5040 |

Non couvert : relance d'une partie plus d'un jour après le run (artefact expiré, voir la revue du ticket 057) ; saturation des 20 machines simultanées.

---

## 7. Langues, jetons du thème et éléments de base (ticket 007) — périmètre point 7, ADR 007
Fichiers : `packages/i18n/src/locales.test.ts`, `messages/messages.test.ts` ; `apps/web/src/i18n/return-path.test.ts`, `app/langue/route.test.ts`, `sample-pages.test.ts`, `i18n/locale-alignment.test.ts` ; `tests/logical-properties.test.ts` ; `e2e/tests/elements-de-base.spec.ts` (page d'exemple `/exemples/elements-de-base`, servie seulement avec `ENABLE_SAMPLE_PAGES=1`).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| L-01 | langue au premier passage | `Accept-Language` : première langue connue par qualité puis ordre ; `fr` sinon | `langue proposée par le navigateur` + e2e `navigateur réglé en arabe` |
| L-02 | langue retenue | cookie `NEXT_LOCALE` valide l'emporte ; cookie inconnu ignoré | `langue de la page` + e2e `le lien de langue passe en arabe…` |
| L-03 | `<html lang dir>` | posé par le serveur : `fr`/`ltr`, `ar`/`rtl` | e2e |
| L-04 | parité des messages | mêmes fichiers d'écran, mêmes clés, aucun texte vide en `fr` et `ar` | `messages fr / ar` |
| L-05 | lien de langue | `/langue?vers=…&retour=…` : 303 vers un chemin de notre site ; `//x`, `/\x`, `https://x`, caractère de contrôle ou non ASCII brut → `/` | `adresse de retour…`, `lien de langue`, e2e `lien de langue fabriqué` (ajout QA) |
| L-06 | page d'exemple | 404 sans `ENABLE_SAMPLE_PAGES=1` en production, titre compris | `pages d'exemple internes` ; vérifié à la main (QA 007) |
| E-01 | propriétés logiques | aucune marge, retrait, bord, position gauche / droite écrits en dur dans `apps/web/src` | `propriétés logiques seulement` |
| E-02 | champs | erreur : `aria-invalid`, bord framboise 2 px, message relié ; nom `dir="auto"` ; e-mail `dir="ltr"` aligné au début en arabe | e2e |
| E-03 | bouton en cours | `aria-busy`, `type="button"`, second appui sans effet | e2e |
| E-04 | zones à toucher | hauteur ≥ 48 px ; boutons ≥ 52 px | e2e |
| E-05 | focus clavier | contour 3 px couleur du focus sur chaque élément atteint (Chromium ; Tab de Safari sauté) | e2e |
| E-06 | axe | aucune violation critique ou sérieuse, `fr` et `ar`, quatre projets | e2e |
| E-07 | police à 200 % | aucun élément coupé, superposé, ni texte qui déborde de sa boîte ; format de l'appareil et 320 px (ajout QA) | e2e |

Contre-épreuves faites (QA 007) : `ml-1` ajouté au rond du bouton → E-01 rouge ; contrôle `//` retiré de `safeReturnPath` → L-05 rouge (deux tests) ; clé `saving` retirée de `ar/common.json` → L-04 rouge ; marge intérieure fixe `px-6` et coupure des mots retirée du bouton → E-07 **vert** avec le test du développeur (il ne voyait pas le texte qui sort du bouton), rouge après l'ajout QA « texte qui déborde » à 320 px. Tout annulé.

Non couvert par un test automatique : rendu sur le téléphone Android du porteur ; lecteur d'écran réel (TalkBack, VoiceOver) ; mode sombre forcé par le téléphone ; taille de texte du système (simulée par `font-size: 200%`) ; contrastes (calculés par le designer, test automatique au ticket 032-a) ; palette Tailwind non vidée (032-a) ; aucun chiffre sur la page (chiffres 0-9 à vérifier au premier écran qui en affiche).

### 7.1 Socle des pages et clés vérifiées (ticket 039) — ADR 007, « Complément du 2026-12-14 »
Fichiers : `apps/web/src/i18n/translation-keys.type-test.ts` (compilé par `pnpm typecheck`, jamais exécuté) ; `e2e/tests/adresse-inconnue.spec.ts`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| S-01 | clés de traduction | clé inexistante (`getTranslations`, `useTranslations`), espace de noms inexistant, langue hors `fr` / `ar` → `pnpm typecheck` rouge | garde-fou `@ts-expect-error` (5 appels faux) |
| S-02 | adresse inconnue | `/une/adresse/inconnue` et `/adresse-inconnue` → 404, page HTML `lang="fr"` `dir="ltr"` `data-theme="clay"`, CSP, aucune erreur de console autre que le 404 | e2e `adresse inconnue` (quatre projets) |
| S-03 | adresses inchangées | `/`, `/exemples/elements-de-base` (fr / ar), `/langue`, `/api/health` servis comme avant | e2e `home`, `elements-de-base` ; vérifié à la main (QA 039) |
| S-04 | `notFound()` dans une page de `(app)` | 404 (page d'erreur de Next.js, pas `global-not-found`) | vérifié à la main (QA 039), comme L-06 |

Contre-épreuves faites (QA 039) : `app-config.ts` retiré → `tsc` rouge, 5 × TS2578 ; clé `intro` changée en `intr0` dans la page d'exemple → `tsc` rouge (TS2345) ; lien `apps/web/node_modules/use-intl` retiré → `tsc` **vert** et garde-fou toujours actif (5 × TS2578 sans `app-config.ts`) : la dépendance directe n'est pas nécessaire ; `global-not-found.tsx` retiré et option coupée → S-02 rouge sur `lang` (reçu : absent). Tout annulé (`tsc` sans cache incrémental).

Non couvert : la 404 d'une adresse inconnue reste en français avec le cookie `ar` (texte anglais de Next.js) ; à reprendre avec la page « introuvable » soignée (014, 032-b).

### 7.2 Trois thèmes, identité du produit, polices (ticket 032-a) — décision 19, ADR 007, `themes.md` parties 3, 4, 7
Fichiers : `apps/web/src/styles/themes/theme-tokens.test.ts`, `apps/web/src/no-hardcoded-colors.test.ts`, `e2e/tests/themes.spec.ts` ; captures à la demande : `e2e/tests/captures-themes.spec.ts` (`CAPTURES_DIR=…`). Page : `/exemples/elements-de-base?theme=clay|night-saffron|ink|brand`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T-01 | complétude | chaque jeu (`clay`, `night-saffron`, `ink`, `brand`) définit exactement les 32 jetons de `themes.md` partie 3 ; variante `:lang(ar)` sans jeton nouveau ; aucun jeu ne redéfinit une couleur commune | unitaire |
| T-02 | `@theme` | jetons déclarés dans `globals.css` = liste de référence (sans `--nav-active-mark`) + couleurs communes ; un jeton en trop ou manquant fait échouer | unitaire |
| T-03 | contrastes (WCAG 2) | par jeu : texte ≥ 4,5:1 (20 paires), bords des champs, focus, action pleine ≥ 3:1 (7 paires) ; couleurs communes une fois ; l'échec nomme le jeu et la paire | unitaire |
| T-04 | couleur de barre | `theme-color` = `--color-bg` de chaque jeu ; une seule balise, dans `<head>` du HTML reçu | unitaire + e2e |
| T-05 | thème posé par le serveur | HTML reçu avec `data-theme` ; valeur inconnue, absente, en majuscules → `clay` ; couleurs et arrondis appliqués sans JavaScript | e2e |
| T-06 | couleurs en dur | aucun code hexadécimal ni fonction de couleur dans `apps/web/src` hors `styles/themes/` et des tests | unitaire |
| T-07 | une seule famille de police | par jeu et par langue, une famille chargée (Encre ar : Plex Sans Arabic seule ; identité : Fraunces / Noto Naskh Arabic), toutes servies par notre site, total ≤ 100 Ko (seuil à confirmer par l'architecte) | e2e, Chromium téléphone |
| T-08 | polices bloquées | `.woff2` refusés : titre visible, rien de coupé ni superposé, quatre jeux, `fr` et `ar` | e2e, **quatre projets** (ajout QA) |
| T-09 | axe | aucune violation critique ou sérieuse, quatre jeux × `fr` / `ar` × quatre projets | e2e |
| T-10 | 200 % à 320 px | rien de coupé, superposé ni qui déborde, quatre jeux × `fr` / `ar` ; police la plus large : Readex Pro (B) | e2e |
| T-11 | éléments de base | arrondi du champ et police du titre propres au jeu ; le lien de langue garde le jeu | e2e |

Mesures (QA 032-a, Chromium, page d'exemple, en-têtes compris) : identiques à celles du développeur ; Encre ar 98,8 Ko, la plus lourde.

Contre-épreuves faites (QA 032-a) : `bg-[#a63d1f]` dans `button.tsx` → T-06 rouge ; `--radius-tag` retiré de `ink.css` → T-01 rouge ; texte secondaire de B éclairci (`#9a99b0`) → T-03 rouge, 3 paires nommées ; couleur de barre de `brand` changée → T-04 rouge ; `--color-extra` ajouté à `@theme` → T-02 rouge ; `var(--font-cairo)` ajouté au texte courant de `brand` → T-07 rouge (« Cairo » reçu en plus). Tout annulé.

Non couvert : rendu sur le téléphone Android du porteur ; mode sombre forcé par le téléphone ; mesure du poids des polices dans Safari (Playwright n'y donne pas la taille transférée) ; couleur nommée (`white`, `red`) écrite en CSS ou en `style` : non détectée par T-06 ; fond de `<html>` hors du bloc `ThemeScope` (032-b).

### 7.3 Connexion du professionnel par code e-mail, écran P1 (ticket 008) — périmètre point 1, ADR 005 et 007, architecture 7.0, 7.2, 9.3
Fichiers : `packages/domain/src/auth/login-code.test.ts`, `packages/domain/src/rate-limit/rate-limit.test.ts`, `packages/db/src/rate-limit-counter.int.test.ts`, `packages/integrations/src/email/fake-email-sender.test.ts`, `apps/web/src/auth/{auth,login-flow,login-code-email}.test.ts`, `apps/web/src/auth/auth.int.test.ts`, `apps/web/src/server/{client-ip,rate-limit}.test.ts`, `e2e/tests/pro-connexion.spec.ts`, `e2e/tests/session-glissante.spec.ts` ; captures à la demande : `e2e/tests/captures-p1.spec.ts` (`CAPTURES_DIR=…`). Le code est lu dans le dossier de dépôt du faux service d'e-mail (`FAKE_EMAIL_OUTBOX_DIR`) ; chaque test e2e pose sa propre adresse IP (`X-Forwarded-For`) ; base `rdv_e2e_<port>` migrée au lancement.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| C-01 | code | 6 chiffres, valable 5 min (290 à 300 s), seule une empreinte en base | intégration |
| C-02 | première connexion | compte `User` créé (UUID de la base, adresse vérifiée), pas de `Professional` → `/pro/profil` ; P1 rouvert connecté → l'espace | intégration + e2e fr / ar |
| C-03 | connexion suivante | même compte ; avec profil → `/pro` (agenda), sans profil → `/pro/profil` | intégration + e2e |
| C-04 | cookie de session | `rendo.session_token` (`__Secure-` en HTTPS), `HttpOnly`, `Secure` hors `http://localhost`, `SameSite=Lax`, `Max-Age` 60 jours | intégration + e2e |
| C-05 | session glissante | session de plus d'un jour : nouveau cookie de 60 jours à la visite suivante d'une page `/pro…` (relais `proxy.ts`) ; session neuve : aucun cookie | e2e |
| C-06 | 3 essais | 3ᵉ code faux → « Trop d'essais… », champ remplacé par « Recevoir un nouveau code » ; le bon code ne marche plus ensuite | intégration + e2e |
| C-07 | code expiré | plus de 5 min → « Ce code a expiré… » | intégration + unitaire |
| C-08 | nouveau code | remplace l'ancien (l'ancien est refusé) ; message « … Utilisez le dernier reçu. » en `role="status"` | intégration + e2e |
| C-09 | débit, envoi | 6ᵉ envoi pour la même adresse en un quart d'heure → refus sans e-mail ; 21ᵉ depuis la même IP → refus ; saisie : 61ᵉ essai par IP → refus ; sujets jamais en clair (HMAC) ; compteur atomique (20 demandes simultanées) | unitaire + intégration + e2e |
| C-10 | adresse IP | dernière valeur de `X-Forwarded-For`, sinon `X-Real-IP`, sinon « unknown » | unitaire |
| C-11 | erreurs | adresse vide / incomplète sous le champ (`aria-invalid`, focus, texte gardé) ; code vide, faux ; encadrés `role="alert"` ; erreur inattendue → message général, jamais de détail technique | unitaire + e2e |
| C-12 | collage | « 482 915 », « 482-915 », chiffres arabes orientaux → 482915, par la saisie (`fill`) et par un vrai événement « coller » | unitaire + e2e (ajout QA) |
| C-13 | envoi en cours | « Envoi du code… », `aria-busy`, second appui sans effet (un seul POST) | e2e |
| C-14 | hors ligne | encadré `common.offline`, disparaît au retour du réseau, texte gardé, rien n'est envoyé | e2e |
| C-15 | sans JavaScript | parcours complet adresse → code faux → bon code → « Votre profil » | e2e, quatre projets (ajout QA) |
| C-16 | routes de Better Auth | `/api/auth/get-session`, `/ok`, `/email-otp/send-verification-otp`, `/sign-in/email-otp` → 404 en GET et POST | e2e (ajout QA) |
| C-17 | pages protégées | `/pro`, `/pro/profil` sans session → P1 ; déconnexion → P1 et l'espace n'est plus accessible ; `/` → P1 jusqu'au ticket 033 (depuis : page de présentation, P-10) | e2e |
| C-18 | clavier | de l'arrivée sur P1 à P2 au clavier seul ; focus dans le champ du code à l'étape 2 | e2e |
| C-19 | disposition | adresse très longue rappelée en entier sans défilement de côté ; 320 px et 200 % sans débordement, « Continuer » atteignable ; à 320 px police normale, **aucun mot des titres coupé** en fr et en ar (titres coupables `hyphens-auto`, `overflow-wrap:anywhere`) | e2e (dernier cas : ajout QA) |
| C-19 bis | champ du code (BUG-020) | à 320 px et 200 %, les 6 chiffres tiennent dans le champ (`scrollWidth - clientWidth` ≤ 1) ; composant `CodeField` commun à P1 et C6 : `inputmode=numeric`, `autocomplete=one-time-code`, `dir=ltr`, sans correcteur ; `enterKeyHint` et `maxLength` seulement sur C6 ; taille `min(1.5em, 8.5vw)`, espacement `0.3em` de cette taille (7,2 px à police normale sur toutes les largeurs, comme la maquette) | e2e fr, quatre projets + unitaire `code-field.test.tsx` (ajout QA) |
| C-20 | identité | P1 en `brand` (fr / ar), une seule famille de police servie par notre site, ≤ 100 Ko ; espace en `clay` ; aucune mention des thèmes | e2e |
| C-21 | axe | aucune violation critique ou sérieuse, étapes 1 et 2, fr et ar, quatre projets | e2e |
| C-22 | e-mail du code | langue de l'écran, code dans l'objet et le corps, ligne « Ne communiquez ce code à personne » ; journal : adresse masquée (`n••••@example.com`) ; aucun appel réseau | unitaire |
| C-23 | textes | les 32 clés de « Textes exacts » du ticket = fichiers `fr` / `ar` (comparaison faite par la QA, 64 textes, 0 écart) | lecture outillée (QA 008) |

Contre-épreuves faites (QA 008) : route `app/api/auth/[...all]/route.ts` ouverte → C-16 rouge (200 au lieu de 404) ; titre de l'étape 1 limité à `max-w-[3ch]` → C-19 rouge (mots coupés listés) ; gestionnaire du collage retiré → C-12 rouge (champ vide) ; Chromium téléphone et WebKit ordinateur. Tout annulé, site reconstruit. Contre-épreuve (QA BUG-020) : ancien style `text-[1.5em] tracking-[0.3em]` → C-19 bis rouge sur les 4 projets (60 à 62 px de défilement) ; annulé.

Non couvert : appareil du porteur (Android, ordinateur) ; lecteur d'écran réel (annonce du titre et du message « nouveau code ») ; police système au maximum sur un vrai téléphone (simulée à 200 %) ; arrivée d'un vrai e-mail (ticket 012) ; lecture de l'adresse IP derrière le relais de Render (ticket 028) ; job e2e de la CI avec son service PostgreSQL (vérifié seulement à la PR).

### 7.4 Page de présentation du produit, `/` et `/ar` (ticket 033) — décision 19.2, ADR 007, architecture 7.0 et 11
Fichiers : `e2e/tests/presentation.spec.ts`, `apps/web/src/seo/site.test.ts`, `apps/web/src/i18n/imposed-locale.test.ts`, `apps/web/src/landing/site-links.test.ts`, `apps/web/src/styles/themes/brand-image.test.ts` ; captures à la demande : `e2e/tests/captures-presentation.spec.ts` (`CAPTURES_DIR=…`). Les mesures de poids et de vitesse ne tournent que dans Chromium téléphone (tailles transférées) ; les balises et le rendu à l'avance dans Chromium ordinateur.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| P-01 | rendu à l'avance | `/` et `/ar` dans `prerender-manifest.json` (P1 absent) ; `x-nextjs-cache: HIT` | e2e |
| P-02 | langue et identité | `lang` / `dir` de l'adresse ; `data-theme="brand"` ; `theme-color` crème ; un `h1`, quatre `h2` ; deux illustrations `role="img"` décrites, rien de cliquable dedans | e2e, quatre projets |
| P-03 | thème de professionnel | seul autre jeu que `brand` : `clay`, à l'intérieur d'une illustration | e2e |
| P-04 | mots interdits | ni noms des thèmes (fr, ar), ni « thème », ni prix, paiement, abonnement, DH, € ou $ ; ni `proTheme` dans le HTML ; aussi dans le titre, la description et Open Graph | e2e (balises : ajout QA) |
| P-05 | lien de langue | `/` ↔ `/ar` direct, `hreflang` et `lang` posés, sans redirection | e2e |
| P-06 | pas de redirection automatique | navigateur arabe + cookie `ar` sur `/` → page en français | e2e |
| P-07 | vers P1 | « Créer votre compte » et « Se connecter » → `/langue?vers=<langue>&retour=%2Fpro%2Fconnexion` → P1 dans la langue de la page, même avec un cookie de l'autre langue | unitaire + e2e |
| P-08 | sans JavaScript | `/ar` s'affiche, le bouton mène à P1 en arabe | e2e |
| P-09 | professionnel connecté | « Se connecter » → son espace (`clay`) | e2e |
| P-10 | `/` | 200, sans redirection ; P1 reste à `/pro/connexion` | e2e |
| P-11 | référencement | titre, description, canonique, `hreflang` fr / ar / x-default, `og:image` 1200 × 630 servie en PNG ; hors production `noindex, nofollow` | e2e |
| P-12 | robots et plan du site | hors production : `robots.txt` « Disallow: / », `/sitemap.xml` 404 ; avec `SEARCH_INDEXING=1` : pages privées interdites (`/pro$`, `/pro/`, `/rdv/`, `/visio/`, `/mes-rendez-vous`, `/langue`, `/api/`, `/exemples/`), plan du site avec `/` et `/ar` ; `SITE_URL` mal écrit ignoré | unitaire + e2e |
| P-13 | polices | une seule famille (Fraunces en fr, Noto Naskh Arabic en ar), servie par notre site, ≤ 100 Ko (mesuré : 17,7 et 67,1 Ko) ; aucune image ni vidéo | e2e |
| P-14 | JavaScript | budget ≤ 100 Ko **non tenu** (134,4 Ko, socle Next.js) : test marqué `test.fail` ; garde-fou ≤ 140 Ko qui échoue si la page grossit | e2e (garde-fou : ajout QA) |
| P-15 | affichage principal | ≤ 2,5 s en réseau mobile lent simulé (150 ms, 1,6 Mbit/s, processeur ÷ 4) ; mesuré < 1 s | e2e |
| P-16 | accessibilité | axe sans violation critique ou sérieuse ; 200 % à 320 px sans texte coupé ni superposé, bouton atteignable ; polices bloquées : lisible ; clavier (« Aller au contenu », en-tête, bouton principal ; Chromium) ; logo « Rendo, accueil », dessin caché | e2e |
| P-17 | console | aucune erreur (CSP comprise), fr et ar | e2e |
| P-18 | couleurs de l'aperçu | prune et crème de `brand.css`, sans couleur inventée | unitaire |
| P-19 | boutons des exemples = boutons du rappel (ticket 043) | fr et ar : `landing.example.confirm` / `.cancel` et `landing.section.clients.exampleJoin` identiques à `whatsapp.button.*` ; ar : les deux textes lus citent ces boutons entre « » ; « أُلغي » garde sa damma | unitaire (`packages/i18n/src/messages/landing-reminder-buttons.test.ts`) |
| P-20 | boutons des exemples à 200 % et 320 px (ticket 043) | aucun mot d'un bouton coupé sur deux lignes (fr et ar, cinq boutons trouvés) ; à taille normale, rendu inchangé | e2e, quatre projets |

Contre-épreuves faites (QA 033) : `await cookies()` dans la page → `/` et `/ar` rendues à la demande, P-01 rouge ; `data-theme="ink"` hors de l'illustration → P-03 rouge ; « thème » dans un texte → P-04 rouge ; « abonnement » dans la description → P-04 rouge (après l'ajout QA ; avant, invisible) ; composant client de 15 Ko → garde-fou de P-14 rouge, alors que le test `test.fail` restait vert. Tout annulé, site reconstruit.

Contre-épreuves faites (QA 043, 2026-12-17) : « أُلغي » sans damma, « أؤكد » seul dans `exampleAlt`, `whatsapp.button.joinVideo` changé → P-19 rouge ; `[overflow-wrap:break-word]` retiré des boutons → P-20 rouge dans les quatre projets (« الموعد » coupé en ar, « confirme » et « J'annule » en fr). Tout annulé, site reconstruit. Rendu à taille normale comparé avant / après le correctif (fr, ar, quatre projets) : positions des boutons et captures pleine page identiques.

Non couvert : appareil du porteur ; lecteur d'écran réel ; iPhone réel, Firefox ; Lighthouse (prévu au ticket 031) ; production réelle (`SEARCH_INDEXING=1`, `SITE_URL`, aperçu du lien dans WhatsApp, ticket 028).

### 7.5 Le thème suit le professionnel, page « introuvable » (ticket 032-b) — décision 19, décision 36, ADR 007
Fichiers : `apps/web/src/server/page-theme.test.ts`, `request-professional.int.test.ts`, `access-token.test.ts`, `packages/db/src/public-lookups.int.test.ts`, `apps/web/src/theme-scope-placement.test.ts`, `no-next-internals.test.ts`, `components/ui/loading-indicator.test.ts`, `styles/themes/theme-tokens.test.ts` ; e2e `theme-du-professionnel.spec.ts`, `adresse-inconnue.spec.ts`, `lien-de-langue.spec.ts` ; captures à la demande `captures-032b.spec.ts`. Le jeu de démonstration (`/demo-salma` A, `/demo-karim` B, `/demo-yasmine` C) est chargé avant les e2e (`playwright.config.ts`).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T2-01 | jeu de chaque page | `product` → `brand` sans lecture ; espace → thème du profil, Argile sans profil ; `/{slug}` et `/rdv`, `/visio` → thème du professionnel ; valeur illisible → Argile, jamais `brand` | unitaire + intégration |
| T2-02 | rien révélé (CA3) | lien inconnu, jeton mal formé, inconnu, expiré, d'un autre usage, professionnel en cours de suppression → `brand` ; `/{slug}` → 404 sans nom (titre compris) ni thème | unitaire + intégration + e2e |
| T2-03 | nouveau compte (CA4) | Argile dès P2, puis B et C quand la base change | intégration + e2e |
| T2-04 | pages du produit (CA7) | P1 et « introuvable » en `brand`, même connecté en Encre | e2e |
| T2-05 | un seul jeu par page (CA12) | un seul `data-theme`, une seule `theme-color` ; aucun `ThemeScope` hors des mises en page de groupe ; fond de `<html>` = `--color-bg` du jeu, sans JavaScript | unitaire + e2e |
| T2-06 | « introuvable », cas 1 | adresse à plusieurs niveaux : 404, `noindex`, fr puis ar (`lang`, `dir`), h1 / h2, boutons vers `/` et `/ar`, côte à côte sur ordinateur, complet sans JavaScript, axe, 320 px à 200 %, clavier | e2e |
| T2-07 | « introuvable », cas 2 | lien de professionnel inconnu ou en suppression : 404, `noindex`, une langue (cookie), titre de l'onglet, axe, 320 px à 200 %, clavier logo puis bouton (ajout QA) | e2e |
| T2-08 | textes `notFound.*` | identiques au tableau du ticket (vérifié par script, QA) | e2e |
| T2-09 | police du lien de langue (CA10) | `--font-system` dans les quatre jeux, fr et ar ; un seul fichier de police en Argile et Nuit et safran en fr | unitaire + e2e |
| T2-10 | chargement (CA11) | « … » jamais seul sur une ligne, 320 px à 200 %, Nuit et safran, fr et ar | unitaire + e2e |
| T2-11 | aucun `next/dist/…` (CA9) | aucun fichier de `src/` ne l'importe | unitaire |

Contre-épreuves faites (QA 032-b) : contrôle de suppression retiré de `resolvePageTheme` (lien) → T2-02 rouge ; second `ThemeScope` dans `[slug]/page.tsx` → T2-05 rouge ; `:root:has(…)` retiré de `clay.css` → T2-05 et jetons rouges ; contrôle d'usage retiré de `findAccessLinkProfessional` → T2-02 rouge (intégration). Tout annulé.

Non couvert : appareil du porteur (tirer la page au-delà du bord), Safari d'iPhone réel ; cas 2 sans JavaScript (page blanche, comportement de Next.js, à l'avis de l'architecte) ; `/rdv/{jeton}` et `/visio/{jeton}` dans le navigateur (aucune page encore : 021-e, 022-c) ; budget de la page du lien (ticket 014) ; arabe relu par un locuteur natif.

### 7.6 Écran P2 « Votre profil », numéro déclaré, lien de réservation (ticket 009) — décisions 4, 34, 35 ; ADR 005 (complément 2) ; architecture 5.2, 7.0, 7.2, 9.3
Fichiers : `packages/domain/src/professional/{slug,profile,pro-mobile,onboarding}.test.ts` ; `packages/db/src/pro-account.int.test.ts`, `demo-data.int.test.ts` ; `apps/web/src/pro-profile/profile-flow.test.ts`, `profile-services.int.test.ts`, `auth/paths.test.ts`, `auth/auth{,.int}.test.ts`, `reserved-slugs.test.ts` ; e2e `votre-profil.spec.ts` (captures à la demande : `captures-009.spec.ts`).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T9-01 | forme et mots réservés du lien (CA4) | une seule liste (`RESERVED_SLUGS` + débuts réservés) ; chaque adresse de premier niveau du site est refusée comme lien | unitaire (`slug.test.ts`, `reserved-slugs.test.ts`) |
| T9-02 | création du lien (CA4) | accents retirés, nom coupé à la fin d'un mot, collision `-2`, `-3`, mot réservé sauté, nom arabe ou emoji → lien court au hasard (8 signes, lettre en tête) | unitaire + intégration |
| T9-03 | valeurs par défaut (CA5) | `Africa/Casablanca`, `CLAY`, langue de l'interface | intégration |
| T9-04 | nom et métier (CA2, CA3) | nettoyage des espaces et des retours à la ligne ; bornes nom 1 / 2 / 60 / 61, métier 0 / 80 / 81 ; ordre des messages ; métier vide → la page du lien n'affiche que le nom | unitaire + e2e |
| T9-05 | numéro (CA6 bis, quater ; règle de forme de l'architecte, 15/12/2026) | formes `06…`, `6…`, `+212…`, `00212…`, séparateurs, chiffres arabes orientaux acceptés → `+2126…`/`+2127…`, tous les blocs 06/07 compris ; fixe, autre préfixe (01, 08, 09), indicatif étranger, trop court, trop long, lettres refusés avec le bon message ; seul un numéro accepté est remis en groupes | unitaire + e2e |
| T9-06 | unicité (CA6 ter) | numéro prouvé ou déclaré d'un autre compte → `phoneTaken` ; son propre numéro accepté ; deux envois simultanés → un seul passe, l'autre `phoneTaken` | intégration + e2e |
| T9-07 | numéro privé (CA6 ter) | jamais dans `User.phoneNumber` ; page du lien et aperçu sans numéro ; `findProfessionalBySlug` ne le renvoie pas ; journaux masqués, sans message d'erreur de la base | intégration + unitaire + e2e |
| T9-08 | contraintes de la base (CA6 quater) | quatre `CHECK` présentes et refusant une valeur fautive ; motif de la contrainte du numéro identique à `PRO_MOBILE_E164_PATTERN` (ajout QA) ; migration arrêtée avec un message clair si deux adresses ne diffèrent que par la casse | intégration |
| T9-09 | garde de renvoi (CA6) | table complète de `getProOnboardingStep` ; profil sans numéro → `/pro` renvoie sur P2, nom gardé, lien inchangé ; profil complet et créneaux enregistrés → P2 renvoie à l'agenda (avant tout créneau : partie 7.109) | unitaire + e2e |
| T9-10 | bibliothèque côté serveur | sans objet depuis la règle de forme : `libphonenumber-js` retiré du projet (test e2e retiré) | — |
| T9-11 | écran | fr et ar (RTL, « +212 » à gauche, numéro LTR), trois thèmes × axe avec et sans erreurs, 320 px à 200 % en Nuit et safran arabe, clavier seul, hors ligne, sans JavaScript, aperçu et compteur (ordinateur) | e2e |
| T9-12 | textes | identiques au tableau « Textes exacts », fr et ar (52 textes, vérifié par script, QA) | script QA |
| T9-13 | réseau lent (ajout QA) | ce qui est tapé avant le chargement des scripts reste dans les champs, le focus reste dans le champ tapé, la remise en groupes marche ensuite | e2e |

Contre-épreuves faites (QA 009) : `langue` retiré de `RESERVED_SLUGS` → `reserved-slugs.test.ts` rouge ; `omit` retiré de `findProfessionalBySlug` → T9-07 rouge (intégration) ; `parseProMobile` importé dans `profile-form.tsx` → métadonnées présentes dans `.next/static`, T9-10 rouge. Tout annulé. Sans `sideEffects: false`, le paquet du navigateur reste propre (Turbopack retire déjà le code inutilisé) : la marque est une précaution, pas la garde.

Contre-épreuves de la contre-vérification (QA 009) : garde du focus retirée → T9-13 rouge ; motif du domaine passé à `[5-7]` → T9-08 rouge. Tout annulé.

Non couvert : téléphone Android du porteur (numéro proposé par Chrome, police système au maximum, mode sombre forcé), iPhone ; arabe relu par un locuteur natif ; focus sur le titre de P3 (ticket 010) ; course entre un numéro prouvé (`User.phoneNumber`) et un numéro déclaré au même instant (aucune contrainte commune aux deux tables ; rien n'écrit `User.phoneNumber` avant 040-a).

### 7.7 Écran P3 « Vos créneaux » (ticket 010) — décision 20.4, décisions PO du 2026-12-15 ; architecture 5.2, 6.1, 7.2
Fichiers : `packages/domain/src/slots/weekly-schedule.test.ts` ; `packages/db/src/professional-scope.int.test.ts` (`replaceWeeklySchedule`) ; `apps/web/src/pro-slots/{slots-flow,label-template}.test.ts` ; e2e `vos-creneaux.spec.ts`, `pro-connexion.spec.ts` (garde sans session), `votre-profil.spec.ts` (« Continuer » → P3, « Retour » depuis P3) ; captures à la demande : `captures-010.spec.ts`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T10-01 | contrôles (CA4), une seule source navigateur/serveur | ordre `timeRequired` → `quarterHour` → `endBeforeStart` (égalité comprise) → `overlap` ; plages qui se touchent acceptées ; aucune plage → `noRange` ; une ligne d'encadré par plage fautive, dans l'ordre des jours | unitaire (domaine) + e2e |
| T10-02 | minuit | fin 00:00 = minuit, enregistrée `24:00`, réaffichée 00:00 ; 00:00 – 00:00 = journée entière ; écrite « 24 h » / « 24:00 », jamais « 0 h » ; `midnightHint` | unitaire + e2e |
| T10-03 | propositions (CA2) | heures définies une fois ; cumul sans conflit ; plage chevauchée non ajoutée (`preset.kept`), case gardée cochée ; décocher retire seulement les plages inchangées ; heure changée ou plage retirée → case décochée ; au chargement, case cochée si toutes ses plages sont là | unitaire + e2e (scénario recocher/décocher complété par la QA) |
| T10-04 | mode par plage (CA3) | visio par défaut, un geste par plage, « Tout en visio / sur place » annoncés, modes mêlés gardés | e2e |
| T10-05 | enregistrement (CA3) | une transaction (erreur → rien n'est changé) ; rendez-vous jamais touchés ; durée enregistrée ; autre professionnel intact | intégration |
| T10-06 | serveur refait les contrôles | sans JavaScript : cases appliquées par le serveur ; heure hors quart d'heure refusée, semaine enregistrée inchangée (ajout QA) ; valeurs d'un navigateur contourné écartées | unitaire + e2e |
| T10-07 | garde | sans session → P1 ; profil incomplet → P2 (ajouts QA) | e2e |
| T10-08 | écran | fr et ar (RTL, heures LTR début à gauche), trois thèmes × axe avec erreurs, 320 px à 200 % (Nuit et safran, fr et ar), clavier seul (ordinateur), hors ligne, réseau lent (case cochée avant les scripts), aucune mention de fuseau | e2e |
| T10-09 | textes | identiques au tableau « Textes exacts », fr et ar (56 clés, 112 textes, même jeu de clés fr/ar ; script QA) | script QA |
| T10-10 | encadré des erreurs à 320 px et 200 % (BUG-007) | trois thèmes, fr et ar : chaque ligne de chaque texte de l'encadré (`Range.getClientRects()`) reste dans l'intérieur du cadre (bordure et marge intérieure retirées, tolérance 0,5 px) ; un mot trop long se coupe (trait d'union si la langue le permet) ; page sans défilement de côté | e2e (`vos-creneaux.spec.ts`, « encadré des erreurs à 320 px et 200 % ») |

Contre-épreuves faites (QA 010) : chevauchement en `<=` → 2 tests du domaine rouges ; transaction retirée de `replaceWeeklySchedule` → test « erreur en cours de route » rouge ; filtre `owned` retiré de la suppression → test « sans toucher B » rouge ; relecture du formulaire à l'arrivée des scripts coupée → test « réseau lent » rouge ; `isQuarterHour` toujours vrai → test serveur sans JavaScript rouge. Tout annulé.

Contre-épreuve BUG-007 (QA, 17/12/2026) : correction retirée (`gap-2.5`, `px-3.5`, sans `hyphens-auto [overflow-wrap:anywhere]`) → T10-10 rouge en français dans les trois thèmes (lancé sur Chromium et WebKit téléphone ; Nuit et safran : texte jusqu'à 317 px pour un intérieur qui s'arrête à 260 px) ; annulée, `git diff` vide.

Non couvert : téléphone Android du porteur et iPhone (champs d'heure natifs, AM/PM selon la langue du système, police système au maximum, mode sombre forcé) ; lecteur d'écran réel ; arabe relu par un locuteur natif ; écran des Réglages (ticket 020).

### 7.8 Écran P4 « Votre lien » (tickets 011 et 011-b) — périmètre points 1 et 2, règles de conception 1 et 3, décisions PO du 2026-12-15, décision 38 ; architecture 7.2
Fichiers : `apps/web/src/pro-link/booking-link.test.ts` ; `apps/web/src/seo/site.test.ts` (`siteOrigin`) ; e2e `votre-lien.spec.ts`, `vos-creneaux.spec.ts` (« Enregistrer » → agenda), `votre-profil.spec.ts` (bandeau « sur 2 ») ; captures à la demande : `captures-011.spec.ts`, `captures-011b.spec.ts`.

Depuis le ticket 011-b (décision 38) : la mise en route compte deux étapes (P2, P3) et se termine sur l'agenda ; P4 n'a plus qu'une version, ouverte par le bouton « Votre lien de réservation » de l'agenda. Le « premier passage » (étape 3 sur 3, coche, « Votre lien est prêt », focus sur le titre, « Aller à votre agenda ») n'existe plus.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T11-01 | lien (CA3) | `siteOrigin` (`SITE_URL`, sinon `RENDER_EXTERNAL_URL`, sinon `http://localhost:3000`) + `/{slug}`, jamais en dur ; affiché sans `https://`, copié et partagé avec ; le lien partagé ouvre bien C1 (lu dans le bouton WhatsApp, renforcé QA) | unitaire + e2e |
| T11-02 | message WhatsApp (CA2) | `https://wa.me/?text=` + message entier encodé (`encodeURIComponent` : `&`, `?`, `#`, accents, arabe) ; langue de l'interface ; lien complet en dernier ; message préparé affiché = message qui part ; nouvel onglet, `noopener`, « s'ouvre dans WhatsApp » en description | unitaire + e2e |
| T11-03 | copie (CA1) | adresse complète copiée ; « Lien copié » + `role="status"` ; retour au geste suivant ; copie refusée → `role="alert"`, lien complet affiché, focalisé et sélectionné ; copie de secours (sans presse-papiers moderne) : le focus reste sur le bouton (ajout QA) | e2e |
| T11-04 | « Partager autrement » | seulement avec `navigator.share` **et** écran tactile ; même message `{ text }` ; absent sur ordinateur et sans partage | e2e (partage remplacé) |
| T11-05 | version unique (011-b, CA4, CA5) | « Votre lien », cadre de l'espace, ni étape, ni coche, ni « Aller à votre agenda », pas de focus forcé ; titre d'onglet `Votre lien · Rendo` ; `?depuis=creneaux` ignoré : même page, adresse inchangée, aucune erreur | e2e |
| T11-06 | garde et cloisonnement | sans session → P1 ; profil incomplet → P2 ; sans créneaux → information + lien vers P3, partage possible ; un professionnel ne voit que son lien et ses créneaux (ajout QA) | e2e |
| T11-07 | écran | fr et ar (RTL, lien LTR), trois thèmes × axe (sans créneaux, copie refusée, `?depuis=creneaux`, agenda), 320 px à 200 % avec un lien de 80 caractères (aucun débordement, pas de « … »), barre du bas sur téléphone dans l'ordre du code, clavier seul (ordinateur, Chromium : « Rendo », « Se déconnecter », WhatsApp, copie), hors ligne, sans JavaScript (lien, WhatsApp, « Rendo » et bouton de l'agenda marchent), aucune mention de fuseau | e2e |
| T11-08 | parcours « deux minutes » (011 CA5, 011-b CA8, garde-fou) | P1 → P2 → P3 (proposition cochée) → agenda (`/pro`), bouton « Votre lien de réservation » visible → P4 dont le lien contient le `slug`, sans erreur, fr et ar | e2e ; chronométrage à la main en recette (arrivée : l'agenda avec le bouton) |
| T11-09 | textes | identiques au tableau « Textes exacts », fr et ar (21 clés, 42 textes, même jeu de clés fr/ar ; script QA) ; 011-b : `proLink.titleReady`, `proLink.goToAgenda`, `proSetup.stepName.link` retirées | script QA |
| T11-10 | bandeau à deux étapes (011-b, CA1) | « Étape 1 sur 2 : votre profil » (P2), « Étape 2 sur 2 : vos créneaux » (P3), fr et ar ; barre à 2 segments (1 puis 2 remplis), remplie de droite à gauche en arabe | e2e |
| T11-11 | fin de l'inscription (011-b, CA2) | « Enregistrer » de P3 à la première mise en route → `/pro`, sans paramètre ni message | e2e (`vos-creneaux.spec.ts`) |
| T11-12 | bouton de l'agenda (011-b, CA3) | `linkHint` puis « Votre lien de réservation » (`<a href="/pro/lien">`, seul bouton plein de l'écran) ; ≥ 48 px ; pleine largeur dans le fil sur téléphone, largeur du texte sur ordinateur ; ordre de lecture « Rendo », « Se déconnecter », titre, phrase, `linkHint`, bouton ; Tab puis Entrée ouvre P4 (fr et ar) ; 320 px à 200 % sans débordement ni coupure ; axe dans les trois thèmes | e2e |
| T11-13 | « Rendo » vers l'agenda (011-b, CA6) | dans le cadre de l'espace, lien vers `/pro`, nom accessible « Rendo, votre agenda » / « Rendo، جدول مواعيدكم » ; ramène de P4 à l'agenda (avec et sans JavaScript) | e2e |

Contre-épreuves faites (QA 011) : barre du bas non fixée → test « barre du bas » rouge ; adresse du site remplacée par `http://localhost:3000` en dur → test « premier passage » rouge (`localhost:3202` attendu) ; `encodeURIComponent` retiré → test unitaire « message entier encodé » rouge ; rendu du focus retiré de la copie de secours → test « copie sans presse-papiers moderne » rouge. Tout annulé.

Contre-épreuves faites (QA 011-b) : remplissage de la barre en `index <= current` → P2 fr rouge (2 segments remplis au lieu de 1) et, après l'ajout QA, P2 ar rouge aussi ; bouton de l'agenda sans `isBlock` et `self-start` sur téléphone → test « bouton principal, taille » rouge (210 px au lieu de > 372) ; « Rendo » vers `/pro/creneaux` → test « depuis l'agenda … « Rendo » ramène à l'agenda » rouge. Tout annulé. À savoir : retirer seulement `isBlock` ne change rien sur téléphone (un enfant d'une colonne flex s'étire de lui-même), le test n'avait donc pas à échouer.

Non couvert : téléphone Android du porteur et iPhone (ouverture de l'appli WhatsApp, vrai panneau de partage, police système au maximum, mode sombre forcé) ; WhatsApp Web sur un ordinateur non connecté ; lecteur d'écran réel ; état « Réessayer » (lecture des plages en échec : pas de moyen simple de faire échouer une seule requête) ; production sans `SITE_URL` ni `RENDER_EXTERNAL_URL` (le lien serait `localhost:3000`, voir ticket 011, revue) ; chronométrage à la main (CA5) ; arabe relu par un locuteur natif.

### 7.9 Écran C1 « Choisir un créneau », page du lien `/{slug}` (ticket 014) — périmètre point 3, décisions 19, 20.4, 25, 26, 40.1 ; architecture 6.1, 7.1, 11 ; ADR 007 (complément 2)
Fichiers : `packages/domain/src/booking/slot-picker.test.ts`, `booking-params.test.ts`, `packages/domain/src/professional/initials.test.ts`, `packages/i18n/src/calendar.test.ts`, `apps/web/src/booking/slot-picker-view.test.ts`, `booking-paths.test.ts`, `free-slots-loader.int.test.ts` ; e2e `choisir-un-creneau.spec.ts` (quatre navigateurs) ; captures à la demande : `captures-014.spec.ts`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T14-01 | bande (CA1 ter) | aujourd'hui (date du Maroc) à J+30, 31 cases ; jour choisi = premier jour libre, même lointain ; jour sans heure : `span` `aria-disabled`, bord pointillé, nom lu « …, aucun créneau libre » ; mois du jour choisi | unitaire + e2e |
| T14-02 | heures (CA2, CA4, CA10) | plages moins rendez-vous non annulés (ceux d'un autre professionnel ne comptent pas), délai de 4 h, durée du professionnel ; « 9 h 00 » / « 09:00 » ; Matin < 12 h ≤ Après-midi < 18 h ≤ Soir, période vide sans titre ; mode en mot + icône décorative sous chaque heure ; nom lu « 9 h 00, Visio » ; 50 heures affichées | unitaire + intégration + e2e |
| T14-03 | heure du Maroc (CA2, CA3, CA10) | « Heures du Maroc (GMT) » exactement une fois, jamais sur une heure, absente si le fuseau n'est pas `Africa/Casablanca`/`Africa/El_Aaiun` ; navigateur à Paris ou à Casablanca : même contenu ; aucun nom de fuseau ni deuxième heure | unitaire + e2e |
| T14-04 | adresses (CA1 bis, CA7) | heure = lien `/{slug}/reserver?creneau=AAAA-MM-JJTHH:MMZ`, sans mode ; jour = `/{slug}?jour=AAAA-MM-JJ` ; sans JavaScript : jour puis heure → C2 ; `?jour=` mal écrit, impossible (31 février), répété ou hors de la bande → premier jour libre ; `?erreur=` inconnu ignoré | unitaire + e2e |
| T14-05 | retour de C2 (CA5 bis) | `erreur=creneau-pris` / `creneau-indisponible` : même jour, heure prise absente, encadré `role="alert"` au-dessus du titre, focalisé | e2e |
| T14-06 | états (CA5) | sans plage ou tout pris sur 30 jours : `noSlot` avec le nom, ni bande ni heure ; calcul impossible (fuseau abîmé, ajout QA) : `loadFailed` + « Réessayer » seul bouton, qui recharge ; hors ligne : rien ne part, `common.offline`, la page reste ; lien inconnu : 404 | e2e |
| T14-07 | JavaScript (CA7, CA11) | changement de jour sans rechargement, focus gardé sur le jour, `role="status"` « … : 8 créneaux libres. » ; réponse > 300 ms : squelette et « Chargement… » ; flèches : la bande glisse, focus gardé, grisées aux bouts | e2e |
| T14-08 | mise en page (CA1, CA12) | ordinateur : carte du professionnel au début de la ligne (gauche en fr, droite en ar), heures en 4 colonnes ; cases ≥ 48 × 48 px, 8 px d'écart (BUG-014 : mesuré sur un jour fixé, J+2, à 8 heures, entre 9 h et 10 h sur la même ligne, quelle que soit l'heure du passage ; contre-épreuve : écart à 4 px → 8 échecs) ; 320 px à 200 % dans les trois thèmes fr et ar : aucun défilement de la page, seule la bande glisse, toutes les heures dans la largeur ; nom et métier très longs à la ligne, `dir="auto"` | e2e |
| T14-09 | accessibilité (CA11, CA12) | un `h1`, `h2` jour, `h3` périodes ; bande nommée « Jours », `aria-current="date"` ; clavier : langue, flèches, jours libres puis heures dans l'ordre (Chromium ordinateur ; WebKit sauté, Tab ne va pas aux liens sans réglage) ; axe sans violation critique ni sérieuse, trois thèmes × fr/ar | e2e |
| T14-10 | légèreté (CA6) | JavaScript ≤ 180 Ko, une seule famille de police ≤ 100 Ko, aucune image ; affichage principal ≤ 2,5 s en réseau lent simulé ; trois démos × fr/ar, Chromium téléphone | e2e |
| T14-11 | vie privée (ajout QA) | le HTML et la charge utile de React ne contiennent ni nom ni numéro de client, ni l'e-mail du professionnel, ni l'instant d'un rendez-vous pris | e2e |
| T14-12 | textes | identiques au tableau « Textes exacts », fr et ar (20 clés, 40 textes ; script QA) | script QA |

Contre-épreuves faites (QA 014) : voir la section « Revue + QA » du ticket 014.

Non couvert : téléphone Android du porteur, iPhone, navigateurs intégrés de WhatsApp et d'Instagram, mode sombre forcé, police système au maximum ; lecteur d'écran réel ; heure du serveur à 23 h 30 à Paris (seule l'heure du navigateur est réglable en e2e ; le cas du serveur est couvert par le test unitaire de `buildSlotPicker`) ; Lighthouse mobile réel (mesure simulée dans Playwright) ; arabe relu par un locuteur natif.

### 7.10 Écrans C2 « Vos coordonnées » et C3 « Rendez-vous réservé » (ticket 015) — périmètre point 3, décisions 8, 16.3, 25, 26, 34, 40, 41 ; architecture 5.2, 7.1, 9.3 ; S-028, S-032, S-033
Fichiers : `packages/domain/src/booking/client-details.test.ts`, `rate-limit/rate-limit.test.ts`, `booking/slot-picker.test.ts` (`calendarDateOf`) ; `packages/db/src/booking.int.test.ts` ; `apps/web/src/booking/booking-flow.test.ts`, `booking-services.int.test.ts`, `booking-receipt-cookie.test.ts`, `booking-paths.test.ts` ; e2e `reserver-sans-compte.spec.ts` (quatre navigateurs ; axe, mise en page et sécurité du témoin sur Chromium) ; captures à la demande : `captures-015.spec.ts`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T15-01 | numéro (CA1 quater) | tableau du ticket : `+212 6…`, `06…`, `+212 0…`, `00212`, `07…`, chiffres arabes orientaux (٠…٩ et ۰…۹), `+33`, `+1 514 555 0199` acceptés en E.164 ; `+212 6 12 34`, fixe 05, `abc`, « +212 » seul, plus de 30 caractères refusés (`invalidPhone`) ; jamais refusé parce que le numéro existe déjà | unitaire + e2e |
| T15-02 | nom (CA1 ter) | nettoyé, 1 à 60 caractères (longueur JavaScript, emoji = 2), toutes écritures ; contrainte CHECK en base ; nom piégé (`<img onerror>`, guillemets, `DROP TABLE`) gardé tel quel, jamais interprété (ajout QA) | unitaire + intégration + e2e |
| T15-03 | créneau revérifié (CA2) | adresse de C2 sans créneau valable → C1 sans message ; créneau pris entre l'affichage et l'envoi → `creneau-pris` ; plage retirée, trop proche ou mode changé → `creneau-indisponible` ; paramètre piégé → C1 (ajout QA) | unitaire + intégration + e2e |
| T15-04 | jamais deux rendez-vous sur une heure (CA2) | deux clients simultanés sur le même créneau : un seul passe, l'autre « créneau pris », rien de lui n'est écrit (contrainte d'exclusion) ; même numéro sur deux créneaux en même temps : une fiche, deux rendez-vous (BUG-001) | intégration |
| T15-05 | double envoi (CA3) | même `bookingKey` deux fois en même temps puis une troisième : un seul rendez-vous ; double appui (bouton `aria-busy`), « Retour » depuis C3 puis C2 rouverte : C3, un seul rendez-vous ; même clé avec un autre numéro : `failed` | unitaire + intégration + e2e |
| T15-06 | limites de débit (CA8) | IP 20/15 min et 200/jour (chaque envoi) ; numéro 5/h et 10/jour, professionnel 40/h (envoi valable) ; dépassement → `tooManyAttempts`, rien d'écrit, journal sans numéro ni IP ; 6ᵉ réservation du même numéro dans l'heure refusée | unitaire + intégration |
| T15-07 | témoin de C3 (CA7 ter) | `HttpOnly`, `SameSite=Lax`, `Path=/{slug}`, sans durée, rien du client ; signature fausse, expirée, autre clé → refusé ; rejoué chez un autre professionnel, rendez-vous annulé, autre navigateur → C1 sans message (ajout QA) ; `Cache-Control: private, no-store` ; recharger C3 n'écrit rien | unitaire + intégration + e2e |
| T15-08 | fiche et rappels (CA4 à CA6) | fiche retrouvée par (professionnel, numéro), son nom inchangé, nom tapé sur le rendez-vous ; fuseau du navigateur plus demandé ni gardé (ticket 058, partie 7.73) ; langue des rappels = langue de l'interface ; `DAY_BEFORE` `SKIPPED` à moins de 24 h et annonce « une heure avant » seulement | unitaire + intégration + e2e |
| T15-09 | C3 (CA7, CA7 bis, CA7 quater) | jour du Maroc en entier, `time.oneZone`, mode et phrase du mode ; numéro groupé dans `<bdi dir="ltr">` ; navigateur à Paris : même jour, même heure ; focus sur le titre ; « Terminé » → `/{slug}` | e2e |
| T15-10 | sans JavaScript, hors ligne, saisie gardée (CA1 bis, CA3) | parcours complet sans JavaScript, erreurs du serveur ; hors ligne : `common.offline`, rien ne part, puis envoi au retour ; « Changer » puis retour : saisie remise ; effacée sur C3 | e2e |
| T15-11 | mise en page et accessibilité (CA1 quinquies, CA10, CA12) | erreurs reliées (`aria-describedby`, `aria-invalid`), focus sur le premier champ en erreur ; zones ≥ 48 px ; 320 px à 200 % trois thèmes fr/ar sans débordement, « Réserver » et « Terminé » atteignables ; numéro le plus long visible en entier à 320 px ; clavier seul C1 → C2 → C3 ; axe sans violation critique ni sérieuse, champs en erreur compris | e2e |
| T15-12 | textes | identiques aux tableaux « Textes exacts » du ticket, fr et ar (29 clés, 58 textes ; script QA) | script QA |
| T15-13 | migration | nouvelle migration seule ; rendez-vous existants : `bookedName` = nom de la fiche nettoyé, coupé à 60, « ? » si vide (vérifié à la main par la QA 015 sur une base jetable) | intégration (contrainte) + essai manuel |
| T15-14 | numéro collé avec des caractères invisibles (BUG-003), C2 et P2 | marques de direction (U+200E, U+200F, U+061C), plongements et forçages (U+202A à U+202E), isolats (U+2066 à U+2069), sans-chasse (U+200B à U+200D, U+2060, U+FEFF) et espaces insécables retirés, chiffres occidentaux ou orientaux → accepté ; garde-fous QA : sur tout le plan de base, seuls ces caractères et les séparateurs disparaissent (jamais un chiffre, le « + » ni une lettre) ; fixe 05, trop court, trop long, lettre O, « + » au milieu, étranger incomplet, ou longueur maximale dépassée à cause des marques → toujours refusés | unitaire (`client-details.test.ts`, `pro-mobile.test.ts`) + e2e Chromium (`reserver-sans-compte.spec.ts`, `votre-profil.spec.ts`, « BUG-003 ») |
| T15-15 | réservations simultanées sans interblocage (BUG-004, CA2 et CA3) | verrou consultatif par professionnel (`pg_advisory_xact_lock(15004, hashtext(id))`) puis rejeu borné (3 essais) sur `P2034`, `40P01`, `40001` : deux, trois ou quatre clients sur un créneau → un seul « booked », les autres « créneau pris » ; double appui (même clé) → même rendez-vous ; jamais d'autre erreur, un seul rendez-vous en base ; verrou relâché après un succès, un « créneau pris » ou une « clé déjà servie » ; le verrou d'un professionnel fait attendre ce professionnel, jamais un autre ; aucune autre erreur n'est rejouée | unitaire (`errors.test.ts`, `transaction-retry.test.ts`) + intégration (`booking.int.test.ts`, « verrou des réservations… », ajouts QA ; `booking-services.int.test.ts`, « BUG-004 ») |

Contre-épreuves faites (QA 015) : voir la section « Revue + QA » du ticket 015.

Contre-épreuves BUG-004 (QA, 16/12/2026) : verrou et rejeu retirés → « cent tours… » rouge 6 fois sur 6 ; rejeu seul (verrou retiré) → rouge 5 fois sur 6 (c'est le verrou qui corrige) ; verrou de session (`pg_advisory_lock`) au lieu du verrou de transaction → « relâché à la fin… » rouge ; verrou retiré → « fait attendre… » rouge. Le reproducteur de `booking-services.int.test.ts` est faible (sans la correction, 1 échec sur 24 lancements parallèles, jamais sur le reproducteur lui-même) : la preuve forte est « cent tours… » dans `booking.int.test.ts`.

Non couvert : téléphone Android du porteur (clavier numérique réel, remplissage automatique de Chrome, lien ouvert depuis WhatsApp), iPhone ; lecteur d'écran réel ; mode sombre forcé ; coupure réseau pendant l'envoi (donne `failed`, saisie gardée : lecture de code) ; limites par IP et par professionnel en conditions réelles (unitaires seulement) ; arabe relu par un locuteur natif. Bugs corrigés : BUG-003 (numéro collé avec des marques de direction invisibles refusé), BUG-004 (réservations simultanées, interblocage).

---

### 7.9 Agenda P5, affichage Jour, menu, mise à jour (ticket 016-a) — périmètre point 3, règle de conception 3, décisions 38, 40, 42 ; ADR 008 ; architecture 5.2, 6.2, 7.2, 9.3
Fichiers : `packages/domain/src/agenda/agenda-request.test.ts` (adresse, date, affichage retenu, bornes de la période) et `agenda-appointments.test.ts` (statut, ordre, passé, nouveau, `since` borné, jour écrit) ; `packages/db/src/agenda-scope.int.test.ts` (cloisonnement) ; `apps/web/src/server/agenda/load-agenda.test.ts`, `apps/web/src/server/feature-flags.test.ts`, `apps/web/src/server/device-class.test.ts`, `apps/web/src/app/api/pro/agenda/affichage/route.test.ts` ; e2e `agenda-jour.spec.ts` et `votre-lien.spec.ts` (bouton du lien, menu) ; captures à la demande : `captures-016a.spec.ts`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T16a-01 | liste du jour (CA1, CA4) | ordre par heure de début, l'actif avant l'annulé à heure égale ; mot et icône du statut ; « Passé » après l'heure de fin ; chaque ligne entière est un lien vers `/pro/rendez-vous/{id}` (écran provisoire jusqu'au 018) ; nom de 60 caractères entier, sans « … » | unitaire + e2e |
| T16a-02 | nom lu (CA14) | `appointmentLabel` (« 9 h 00 à 10 h 00, Salma Bennani, sur place, confirmé »), précédé de « nouveau », suivi de « passé » ; ar « 09:00 إلى 10:00، … » | e2e |
| T16a-03 | cloisonnement (CA2) | chaque fonction de lecture de l'agenda ne rend que les rendez-vous du professionnel (A ne voit rien de B) ; ni par `?date=` ni par `GET /api/pro/agenda` ; route sans session → 401, mise en route pas finie → 403 (corps vide), `Cache-Control: private, no-store` | intégration + e2e |
| T16a-04 | navigation (CA5, CA6) | flèches et « Aujourd'hui » sans recharger, adresse `?date=`, retour du navigateur, rechargement, sans JavaScript (vrais liens) ; date invalide → aujourd'hui | e2e |
| T16a-05 | interrupteur éteint (CA7) | pas de sélecteur ; `?view=` ignoré ; aucun cookie `agendaView` ; la route du sélecteur renvoie vers l'agenda sans rien poser | unitaire + e2e |
| T16a-06 | mise à jour (CA8) | nouveau dans le jour : ligne « Nouveau », annonce `role="status"`, défilement gardé ; hors du jour : encadré (un ou plusieurs, le plus proche) et « Voir ce jour » ; `since` borné à 24 h | unitaire + e2e (mise à jour déclenchée par `visibilitychange`) |
| T16a-07 | bouton du lien et états vides (CA9, CA10) | à contour avec un rendez-vous à venir (aucun bouton plein) ; 4a carte et bouton plein seul ; 4b « Indiquer vos créneaux » plein vers P3, lien à contour, pas de flèches ; 4c « Prochain rendez-vous » et « Voir ce jour » ; visible sans défiler à 360 × 640 et 1280 × 720, fr et ar | e2e |
| T16a-08 | menu (CA11) | côté sur ordinateur (onglets cachés), onglets collés en bas sur téléphone (menu de côté caché), « Votre lien » en cours sur P4, « Menu » en haut sous 21 em (320 px à 200 %), Échap le ferme ; `aria-current="page"` | e2e |
| T16a-09 | hors ligne et erreurs (CA13) | contenu gardé, message et « Dernière mise à jour » ; un autre jour en échec : `role="alert"` et « Réessayer » à contour ; mise à jour en échec : rien aux deux premiers échecs, `updateFailed` au troisième, effacé au premier succès ; jour lent : squelette (4f) puis la liste | e2e |
| T16a-11 | minuterie (CA8) | horloge de la page maîtrisée (`page.clock`) : rien avant 30 s, une requête à 30 s avec `since` ; page cachée : aucune requête pendant 3 min ; retour sur l'onglet : une requête aussitôt | e2e |
| T16a-12 | fuseau du navigateur (ADR 006, 008) | navigateur réglé sur UTC+14, UTC−11 et Paris : titres « Aujourd'hui », « Demain » et heures restent ceux du Maroc, après navigation sans recharger | e2e |
| T16a-10 | écran | trois thèmes × axe × fr/ar (liste, jour passé, 4a, 4b) ; 320 px à 200 % fr/ar sans débordement ; 30 rendez-vous de 15 min et un de 120 min ; clavier (ordinateur) ; aucune mention de fuseau | e2e |

Non couvert : CA3 (nom tapé pour le rendez-vous, `bookedName`) en attente du ticket 015 (`it.todo` et `test.fixme`) ; mise à jour à 30 s en temps réel (vérifiée avec une horloge simulée, T16a-11) ; erreur au premier affichage (4i, `loadFailed`) : demande une panne de la base, non testée automatiquement ; téléphone Android du porteur ; lecteur d'écran réel ; arabe relu par un locuteur natif.

### 7.11 Agenda P5, affichage Semaine (ticket 016-b) — périmètre point 3, règle de conception 3, décisions 40, 42 ; ADR 008 ; maquette P5 parties 2.4, 5 à 8
Fichiers : `packages/domain/src/agenda/agenda-week.test.ts` (jours de la semaine, titre, bornes de la grille, chevauchements) ; `apps/web/src/server/agenda/load-agenda.test.ts` (semaine : bornes de lecture, grille, colonnes) ; e2e `agenda-semaine.spec.ts` (interrupteur `AGENDA_VIEWS_VISIBLE` allumé : deuxième serveur au 016-b, premier serveur depuis le 016-c, où l'allumé devient la valeur par défaut) ; interrupteur éteint : T16a-05 ; captures à la demande : `captures-016b.spec.ts`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T16b-01 | semaine et titre (CA1) | lundi à dimanche ; « 14 – 20 décembre 2026 », « 30 novembre – 6 décembre 2026 », « 28 décembre 2026 – 3 janvier 2027 » (fr et ar) ; flèches « Semaine précédente / suivante » d'une semaine, adresse `?view=week&date=…` ; « Aujourd'hui » → `/pro?view=week` | unitaire + e2e |
| T16b-02 | bornes (CA3) | heure entière avant le premier début, après la dernière fin (plages de la semaine type, rendez-vous annulés compris) ; 8 h à 20 h sans plage ni rendez-vous ; heure de 8 em avec un rendez-vous de moins de 30 min ; heures « 9 h » / « 09:00 » en face de leur ligne | unitaire + e2e |
| T16b-03 | blocs (CA4) | place = heure de début ; hauteur = durée (15, 30, 60, 120 min), 24 px au moins ; début – fin à partir de 90 min ; 1, 2 ou 3 lignes selon la durée (T16b-13) ; mot court « Annulé » ; « … » dans le bloc, nom entier dans l'infobulle (`title` = nom lu, statut compris) et le nom lu ; nom tapé | e2e |
| T16b-04 | chevauchements (CA5) | 2 blocs (actif avant annulé, côte à côte), 3 blocs, colonne libérée reprise, deux groupes le même jour, étendue affichée (24 px) ; 30 rendez-vous de 15 min : aucun ne se cache | unitaire + e2e |
| T16b-05 | aujourd'hui (CA6, CA10) | en-tête aux couleurs `--color-today-bg` ; titre lu « aujourd'hui, mercredi 16 décembre » ; chaque jour une `<section>` titrée `h3` ; nom lu `appointmentLabelWithDay` avec le statut complet | e2e |
| T16b-06 | liste (CA2, CA7) | sous 48 em de contenu (téléphone, 320 px, 200 % sur ordinateur) : sept jours l'un sous l'autre, lignes du Jour, jour vide « Aucun rendez-vous » sur une ligne, nombre à partir de 10 ; aucun débordement ; passé « Passé » | e2e |
| T16b-07 | semaine vide (CA8) | téléphone : une carte `emptyWeek`, prochain rendez-vous, « Voir ce jour » ; ordinateur : grille vide et la carte dessous ; « Voir ce jour » ouvre l'affichage Jour à cette date | e2e |
| T16b-08 | mise à jour (CA9) | nouveau dans la semaine : « Nouveau » sur le bloc, nom lu « Nouveau, … », annonce ; hors de la semaine : encadré et « Voir ce jour » | e2e |
| T16b-09 | hors ligne | changer de semaine hors ligne : `periodLoadFailed` et « Réessayer », flèches utilisables | e2e |
| T16b-10 | écran | arabe : lundi à droite, « 09:00 », plage écrite de gauche à droite, flèches retournées ; axe × 3 thèmes × fr/ar (semaine, semaine passée, semaine vide), sur téléphone (liste) et ordinateur (grille) ; aucune mention de fuseau | e2e |
| T16b-11 | « Voir ce jour » (revue + QA) | semaine choisie au sélecteur (cookie `agendaView=week`) ; « Voir ce jour » ouvre `?view=day&date=…` ; le cookie reste `week` ; `/pro` rouvre la semaine | e2e |
| T16b-12 | passés et annulés dans la grille (CA4, revue + QA) | passé : fond `--color-surface` (pas le fond doux), texte `--color-text-muted` ; annulé : fond `--color-cancelled-bg`, texte pâle | e2e |
| T16b-13 | nombre de lignes d'un bloc (CA4, maquette 2.4 règle du 2026-12-16, critères 7 et 7 bis ; B1 corrigé) | `getWeekBlockLineCount` : heure de 4 em, < 45 min → 1, 45–59 → 2, ≥ 60 → 3 ; 8 em, < 25 → 1, 25–29 → 2, ≥ 30 → 3. Grille à 1280 px, trois thèmes, fr et ar : 40 min → 1 ligne, 45 et 50 → 2, 60 → 3 (4 em) ; 20 → 1, 25 → 2, 30 → 3 (8 em) ; contenu de chaque ligne (icône du statut en tête en 1 et 2 lignes, mot du statut seulement en 3) ; aucune ligne ni icône sous le bas du bloc, rien ne déborde ; nom lu et infobulle identiques quelle que soit la forme | unitaire (domaine) + e2e |
| T16b-14 | « Nouveau » dans les blocs serrés (CA4, CA9 ; revue + QA, 2ᵉ passe) | heure de 4 em, réservations arrivées pendant l'affichage : 40 min (1 ligne), 45 min (2 lignes), 60 min (3 lignes) ; étiquette « Nouveau » visible, aucune ligne ni icône sous le bas du bloc, rien ne déborde | e2e |

Contre-épreuves (revue + QA, 16/12/2026) : actif placé après l'annulé dans `layoutWeekBlocks` → 3 tests unitaires et le test e2e de la grille échouent ; « Voir ce jour » qui garde l'affichage Semaine → T16b-11 échoue ; passé sur fond doux → T16b-12 échoue. Toutes annulées.

Contre-épreuves (correction de B1, 16/12/2026) : ancienne règle (3 lignes dès 31 min avec une heure de 4 em) → T16b-13 échoue (« Durée 40 min » : 3 lignes au lieu de 1) ; même règle sans vérifier le nombre de lignes → T16b-13 échoue sur la ligne rognée. Toutes annulées.

Contre-épreuves (revue + QA, 2ᵉ passe, 16/12/2026) : seuil de 2 lignes à 40 min au lieu de 45 → le test unitaire de `getWeekBlockLineCount` échoue ; icône du statut retirée de la ligne 1 des blocs de 2 lignes → T16b-13 échoue (« Durée 45 min ») ; étiquette « Nouveau » plus haute (`py-1.5`) → T16b-14 échoue (« Neuf 45 », ligne rognée). Toutes annulées, site reconstruit.

Contrastes (CA11), calculés à partir des valeurs des thèmes (formule WCAG) : mot « Réservé » sur fond doux 5,10:1 (Argile), 5,38:1 (Nuit et safran), 5,75:1 (Encre) ; « Confirmé » 5,22 / 5,50 / 5,88 ; texte des blocs 13,1 / 14,4 / 16,4 ; annulés (texte pâle sur gris) 6,03 / 6,25 / 5,60 ; passés (texte pâle sur blanc) 7,10 / 7,37 / 6,61. Aucune valeur sous 4,5:1 ; axe sans violation « color-contrast ».

Non couvert : téléphone Android du porteur ; lecteur d'écran réel ; arabe relu par un locuteur natif ; mode sombre forcé (016-c).

### 7.12 Logo de Rendo dans l'espace du professionnel (BUG-005) — décision 29 ; `logo.md`, « Dans l'espace du professionnel » ; ADR 007, complément du 2026-12-16
Fichiers : `apps/web/src/styles/themes/logo-tokens.test.ts` (unitaire) ; e2e `logo-espace-pro.spec.ts`, `presentation.spec.ts` (logo de la présentation), `adresse-inconnue.spec.ts` (logo de la page introuvable) ; captures à la demande : `captures-bug005.spec.ts` (`CAPTURES_DIR`).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| TB5-01 | couleurs propres au logo (CA2) | `--logo-mark` `#5b2a63` et `--logo-text` `#2a1830` définis une seule fois sur `:root`, jamais redéfinis par un thème ; contraste ≥ 7:1 sur `--color-nav-bg`, `--color-surface`, `--color-bg` des quatre jeux ; ni `bg-primary`, `text-primary` ni `font-heading` dans les composants du logo | unitaire |
| TB5-02 | logo identique dans les trois thèmes (CA1 à CA4) | agenda et P2, trois thèmes × fr/ar, quatre projets : symbole `rgb(91, 42, 99)`, nom = SVG à un seul chemin sans `<text>`, rempli de `rgb(42, 24, 48)`, mêmes tailles d'un thème à l'autre ; variante `ar` sur une page arabe ; symbole à droite en arabe ; aucune transformation ni `scale` ; aucun texte visible, texte caché « Rendo » / « روندو » ; arche provisoire absente | e2e |
| TB5-03 | lecteur d'écran et lien (CA5) | menu : lien vers `/pro`, nom « Rendo, votre agenda » / « روندو، جدول مواعيدكم » ; mise en route (P2, P3) : pas de lien ; dessins `aria-hidden` ; axe sans erreur critique ni sérieuse (Chromium) | e2e |
| TB5-04 | petit écran (CA6, CA7) | 360 px : symbole visible dans la barre du haut ; 320 px et 200 % (agenda, P2, fr et ar) : texte du logo à 36 px, nom à sa hauteur en em, symbole > 50 px, rien de rogné, aucun défilement de côté | e2e (Chromium) |
| TB5-05 | poids des polices (ADR 007) | agenda (trois thèmes × fr/ar) et P2 (Argile, fr/ar), cache vide : une seule famille (celle du thème), aucune requête Fraunces ni Noto Naskh Arabic, ≤ 100 Ko (mesuré : fr 30,7 à 39,3 Ko ; ar 52,9 à 96,1 Ko) | e2e (Chromium téléphone) |
| TB5-06 | même logo sur la présentation et la page introuvable | variante de la langue, aucun `<text>`, dessins cachés ; page introuvable (QA) : couleurs du logo et texte caché | e2e |

Contre-épreuves (revue + QA, 16/12/2026) : `font-family: var(--font-fraunces)` remis sur `.product-logo` et nom arabe retourné (`scaleX(-1)`) → les deux tests de poids, le test du menu et celui de P2 échouent (4 échecs) ; annulées, site reconstruit.

Comparaison avec `develop` (revue + QA) : présentation fr/ar et page introuvable, ordinateur et téléphone, différences de pixels limitées à la boîte du logo ; écart symbole-nom 8 → 10 à 11 px (0,55 em), symbole de la page introuvable 30 → 32 px, lissage du nom en niveaux de gris au lieu du lissage du texte.

Non couvert : téléphone Android du porteur ; lecteur d'écran réel ; arabe relu par un locuteur natif.
### 7.13 Agenda P5, affichage Mois et mise en service des trois affichages (ticket 016-c) — périmètre point 3, règle de conception 3, décisions 40, 42 ; ADR 008 ; maquette P5 parties 2.1, 2.2, 2.5, 5 à 8
Fichiers : `packages/domain/src/agenda/agenda-month.test.ts` (semaines de la grille, comptage par jour, titre, en-têtes) ; `packages/db/src/agenda-scope.int.test.ts` (`listActiveAppointmentStarts`, A ne voit rien de B) ; `apps/web/src/server/agenda/load-agenda.test.ts` (mois : bornes, nombres, nouveaux) ; `apps/web/src/server/feature-flags.test.ts` et `apps/web/src/app/api/pro/agenda/affichage/route.test.ts` (interrupteur allumé par défaut, éteint par la variable) ; e2e `agenda-mois.spec.ts` (premier serveur, interrupteur allumé) ; interrupteur éteint : tout `agenda-jour.spec.ts` (016-a), marqué `@views-off`, lancé sur le deuxième serveur (`AGENDA_VIEWS_VISIBLE=false`, projets « …-views-off ») ; captures à la demande : `captures-016c.spec.ts`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T16c-01 | comptage (CA3, CA13) | jeu compté à la main : rendez-vous non annulés, passés compris, regroupés par jour du fuseau du professionnel (23 h 30 au Maroc = même jour ; à Paris, le lendemain) ; mois lu du 1er au 1er suivant ; dans la réponse du mois, aucun nom de client dans les nombres par jour (seuls les nouveaux rendez-vous du mois, annoncés au lecteur d'écran, portent un nom, comme l'encadré du 016-a) ; un jour avec seulement un annulé n'a pas de nombre | unitaire + intégration + e2e |
| T16c-02 | grille (CA2) | 7 colonnes lundi à dimanche ; `<table>` titré par le `h2` ; `th scope="col"` au nom entier (« lundi », « الاثنين ») ; février 2027 en 4 lignes, décembre 2026 en 5, août 2027 en 6, février 2028 à 29 jours ; cases hors du mois vides, sans lien | unitaire + e2e |
| T16c-03 | cases (CA3) | lien `/pro?view=day&date=…` ; « 3 rendez-vous » sur ordinateur, « 3 » et `monthCountHint` sur téléphone ; rien si 0 ; nom lu `monthDayLabel` / `monthTodayLabel` et `aria-current="date"` ; passés pâles ; « 30 rendez-vous » tient | e2e |
| T16c-04 | taille (CA4) | 360 px : grille d'un bord à l'autre, chaque case ≥ 48 × 48 px ; 320 px et téléphone à 200 % : liste des jours qui ont des rendez-vous (« Mardi 5 · 3 rendez-vous »), lien vers ce jour, rien de coupé, aucun défilement de côté ; **ordinateur (1280 px) à 200 %** (décision du PO du 2026-12-16) : toujours la grille, Nuit et safran, fr et ar, forme courte « 3 » et `monthCountHint`, « 30 » tient dans sa case, cases ≥ 48 px, aucun texte coupé, aucun défilement de côté (ajouté à la revue + QA ; contre-épreuve : seuil passé à 41 em → le test échoue) | e2e |
| T16c-05 | navigation (CA1) | titre « Décembre 2026 » / « دجنبر 2026 » ; flèches « Mois précédent / suivant » ; « Aujourd'hui » → `/pro?view=month` ; `?date=` ouvre son mois ; hors ligne : `periodLoadFailed` et « Réessayer » à contour | unitaire + e2e |
| T16c-06 | mois vide (CA5) | grille sans nombres, carte `emptyMonth` dessous, prochain rendez-vous et « Voir ce jour » | e2e |
| T16c-07 | mise à jour (CA6) | le nombre du jour change sans recharger, sans « Nouveau » dans la case, annonce `role="status"` ; nouveau hors du mois : encadré | unitaire + e2e |
| T16c-08 | clavier (CA7) | menu → lien → Jour, Semaine, Mois → Aujourd'hui → flèches → une case par jour (31 arrêts au plus) ; Entrée ouvre le jour | e2e (Chromium ordinateur) |
| T16c-09 | sélecteur (CA8) | visible sans défiler à 360 × 640 et 1280 × 720, fr et ar ; `nav` nommée `view.label` ; trois vrais liens vers `/api/pro/agenda/affichage`, ≥ 48 px, jamais un bouton plein ; un seul `aria-current="true"` ; sans JavaScript : le choix est retenu et l'agenda s'ouvre dessus | e2e |
| T16c-10 | ouverture et mémoire (CA9) | sans choix : Jour sur téléphone (Pixel 7, iPhone 15), Semaine sur ordinateur ; après « Mois » : réouverture sur Mois à la période d'aujourd'hui ; un autre appareil (autre contexte de navigateur, même compte) garde son ouverture ; case du mois et « Voir ce jour » ne posent pas le cookie | e2e |
| T16c-11 | bouton du lien et fuseau (CA10) | visible sans défiler dans les trois affichages ; aucune mention « GMT », « heure du Maroc » | e2e |
| T16c-12 | interrupteur (CA11) | allumé par défaut, sans variable ; `AGENDA_VIEWS_VISIBLE=false` : comportement du 016-a (tout `agenda-jour.spec.ts`, T16a-05 compris) | unitaire + e2e |
| T16c-13 | axe (CA13) | trois thèmes × fr/ar × trois affichages, avec rendez-vous (dont le mois avec ses nombres) et dans les deux états vides (agenda vide, sans créneaux) : aucune violation critique ou sérieuse | e2e |

Non couvert : téléphone Android du porteur (mode sombre forcé, police système au maximum, mise à jour en arrière-plan) ; iPhone réel ; lecteur d'écran réel ; arabe relu par un locuteur natif.

### 7.14 Aperçu du lien dans WhatsApp et Instagram (ticket 017) — périmètre point 2, décisions 19, 29, 40.6 ; ADR 007 ; maquette `apercu-du-lien.md` partie 5
Fichiers : `packages/domain/src/link-preview/link-preview.test.ts` (métier de la phrase, écriture et cases des initiales) ; `apps/web/src/link-preview/preview-metadata.test.ts` (balises), `preview-version.test.ts`, `preview-image-store.test.ts` (mémoire, réponses, journal), `preview-image.test.tsx` (pixels, poids, polices) ; `apps/web/src/styles/themes/preview-image-colors.test.ts` (couleurs = jetons CSS) ; e2e `apercu-du-lien.spec.ts` (requêtes comme les robots `WhatsApp/…` et `facebookexternalhit`).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T17-01 | balises (CA1) | `og:title`, `og:description` (sans métier : « Choisissez… » ; métier finissant par un point : un seul point), `og:image` absolue `/api/apercu/{slug}/{10 hexa}` sans paramètre, `og:image:width/height/type/alt`, `og:site_name` « Rendo », `og:locale` `fr_MA`/`ar_MA`, `og:url`, `og:type` ; dans le `<head>`, avant 300 Ko, pour les deux robots ; langue du professionnel quel que soit le cookie du visiteur | unitaire + e2e |
| T17-02 | image (CA2, CA2 bis, CA2 quater) | PNG 1200 × 630 ≤ 300 Ko dans 3 thèmes × fr/ar ; fond, filet safran, forme pleine à gauche en fr et à droite en ar, bord 4 px, pastille entière dans le carré 285–915, arrondis du thème ; initiales dans la pastille (contre-épreuve QA : colonne pleine forcée à gauche → les 3 tests `ar` échouent) | unitaire + e2e |
| T17-03 | initiales (CA2 ter) | `initialsOf` de C1, jamais une seconde règle ; les tests ne figent pas « ن ا » (règle changée au BUG-006) : nom arabe sans article « نادية سلمي » → « ن س » | unitaire |
| T17-04 | version et cache (CA2 quinquies) | version change avec nom, thème, langue ; adresse à jour `max-age=31536000, immutable` ; ancienne version → image actuelle `max-age=300` ; mémoire bornée à 100 images (contre-épreuve QA : borne + 1 → le test échoue) | unitaire + e2e |
| T17-05 | échec et inconnu (CA2 sexies, CA3) | échec du dessin → image générique `max-age=300`, journal `{ professionalId, error }` sans nom ; lien inconnu ou compte en suppression → page 404 aux balises génériques, image 404 ; slugs bizarres (`%00`, `..%2F`, 3 000 caractères, majuscules, `rendo/1`, `api/1`) → 404 sans journal (essai QA au `curl`) | unitaire + e2e + essai |
| T17-06 | vie privée (CA4) | aucun client, aucun numéro dans les balises ; nom absent de l'adresse de l'image | unitaire + e2e |
| T17-07 | réseau | **aucune police cherchée sur Internet**, quelles que soient les initiales acceptées (Ɣ, Ɛ, Ẓ, ڭ, ݣ) : test désactivé, en échec à la revue + QA du 2026-12-16 (voir le ticket) | unitaire (désactivé) |

Non couvert : essai réel dans WhatsApp (téléphone, WhatsApp Web) et Instagram (CA5) ; arabe relu par un locuteur natif.

### 7.15 Espaces insécables du français (ticket 041) — règle du PO, S-038 ; `principes.md` 3.5
Fichiers : `packages/i18n/src/messages/french-spacing.test.ts` (unitaire, lit chaque `fr/*.json` à l'exécution : un nouveau fichier est couvert sans rien changer) ; textes cités en dur mis à jour dans 3 tests unitaires et 9 e2e ; captures à la demande : `captures-041.spec.ts` (`CAPTURES_DIR`).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T041-01 | chaque texte français (CA1, CA3) | U+00A0 avant `:` et `»`, après `«` ; U+202F avant `;`, `!`, `?` ; toute autre espace ou aucune espace refusée ; message d'échec : fichier, clé, extrait avec `[U+00A0]` / `[U+202F]` | unitaire |
| T041-02 | exceptions (CA4) | acceptés : `https://…`, `?!` (seul le premier signe porte l'espace), `{day}·: …` ; refusés : espace ordinaire, aucune espace, fine devant `:`, normale devant `?`, guillemets à espaces ordinaires | unitaire |
| T041-03 | aucun mot changé, arabe intact (CA1, CA2) | revue + QA : même liste de clés, textes égaux une fois les espaces retirées (35 textes changés) ; `ar/` sans différence | revue (script ponctuel) |
| T041-04 | partage WhatsApp | `wa.me/?text=` garde U+00A0 (encodé `%C2%A0`), le texte relu est identique | unitaire (`booking-link.test.ts`) |

Limite connue : une heure écrite « 10:30 » dans un texte français serait refusée (pas d'exception prévue ; les heures passent par `packages/domain`, « 9 h 30 »). Aucun texte français n'en contient au 16/12/2026.

Contre-épreuves (revue + QA, 16/12/2026) : espace ordinaire remise dans `landing.cta.alreadyAccount` (`?`), espace fine devant le `:` de `proSlots.error.summary.overlap`, aucune espace dans `proLink.preparedMessage` → chaque fois 1 échec avec fichier, clé et extrait ; exception `//` retirée du test → « accepte : adresse web » échoue ; exception des signes collés retirée → « accepte : signes collés » échoue ; toutes annulées, `git diff` vide.

Non couvert : CA8 (message WhatsApp sur le téléphone du porteur) ; objet de l'e-mail du code dans de vraies messageries (pas encore de vrai envoi) ; débordement de l'encadré d'erreurs de P3 à 320 px / 200 % : défaut antérieur, BUG-007.

### 7.16 Initiales de la pastille du professionnel, règle unique (BUG-006) — S-039 [P] ; avis PO du 2026-12-16
Fichiers : `packages/domain/src/professional/initials.test.ts` (tableau de l'avis PO et cas limites) ; `packages/domain/src/link-preview/link-preview.test.ts` (cases de l'image) ; `apps/web/src/link-preview/font-coverage.test.ts` (initiales du tableau dans la police de chaque thème) ; e2e `initiales-pastille.spec.ts` (C1), `votre-profil.spec.ts` (aperçu de P2) ; captures à la demande : `captures-bug006.spec.ts` (`CAPTURES_DIR`).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| TB6-01 | tableau de l'avis PO (12 noms) | « نادية التازي » → « ن ت », « عبد الله بنعلي » → « ع ب », « عبد الرحيم » → « ع », « Salma El Idrissi » → « SE », « Coach كريم » → « C ك », « Studio 2 » → « S »… | unitaire |
| TB6-02 | cas limites | « ال » seul → « ا » ; « عبد » seul ou en dernier mot → « ع » ; « عبد الله عبد الرحيم » → « ع ع » ; « عبدالله » collé → « ع » ; marques de direction (U+200E, U+200F, U+061C), espace insécable et espaces multiples sans effet ; chiffres et emojis jamais pris ; « أحمد » → « أ » ; aucune particule latine sautée | unitaire + essai QA |
| TB6-03 | une seule fonction | `getDisplayInitials` supprimée ; P2, C1, C2 et l'image appellent `initialsOf` | lecture + e2e (P2, C1) |
| TB6-04 | image d'aperçu | initiales du tableau couvertes par la police de chaque thème ; `PREVIEW_IMAGE_DESIGN_VERSION` = 3 (l'adresse de l'image ne dépend que du nom) | unitaire |
| TB6-05 | ordre visuel des deux lettres | nom arabe : première initiale à droite, partout (pastille fr et ar, Chromium et WebKit, image) ; nom mêlé : sens de la première initiale (`dir="auto"` des pastilles, `areInitialsRightToLeft` de l'image) : « Coach كريم » → « C » à gauche, « كريم Coach » → « ك » à droite, pages fr et ar, pastille et image | unitaire (pixels de l'image) + e2e (`initiales-pastille.spec.ts`, positions mesurées) |

Contre-épreuves (revue + QA, 16/12/2026) : article non sauté → 5 tests rouges ; règle « عبد » retirée → 2 rouges ; espace seulement si les deux initiales sont arabes → 3 rouges ; annulées, `git diff` vide.

Allongement « ـ » retiré avant de chercher l'initiale (unitaire). Contre-épreuve de la contre-vérification : `areInitialsRightToLeft` toujours vrai → 3 tests de l'image rouges.

Non couvert : téléphone Android du porteur ; WhatsApp réel ; arabe relu par un locuteur natif.

**Nom et métier près de la pastille (BUG-008)** : e2e `nom-pres-de-la-pastille.spec.ts` ; captures à la demande `captures-bug008.spec.ts`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| TB8-01 | en-tête de C1 et de C2, nom dans l'autre sens que la page | « نادية التازي », « Coach كريم » (métier « مدرب ») et « Nadia Tazi », pages fr et ar : chaque ligne du nom et du métier commence à moins de 24 px de la pastille (bord de fin à côté, bord de début dessous, début de l'en-tête si la pastille est cachée) ; téléphone (taille de l'appareil, 320 px, 320 px à 200 %) et ordinateur ; paragraphes sans `dir`, texte dans un `<bdi dir="auto">` (ordre des lettres gardé, BUG-003) | e2e (quatre projets) |

Contre-épreuve (revue + QA, 17/12/2026) : `page.tsx` et `booking-header.tsx` remis comme sur `develop` (`<p dir="auto">`) → TB8-01 rouge dans chromium-phone et chromium-desktop (ex. C1 412 px, page fr, « نادية التازي » à 194 px de la pastille ; C2 ordinateur, 390 px ; C1 ordinateur, « مدرب » 79 px) ; annulée, `git diff` vide. C3 partage l'en-tête de C2 (`BookingHeader`) : couvert par lecture, pas mesuré.

### 7.17 Service WhatsApp : interface, faux, vrai client non branché, webhooks (ticket 021-a) — périmètre point 4 ; ADR 004 ; architecture 4, 8.1, 9.3
Fichiers : `packages/integrations/src/whatsapp/*.test.ts` (unitaires, sans réseau : le vrai client reçoit une fausse fonction `fetch`) ; `fixtures/*.json` (7 exemples officiels de Meta, rejoués tels quels). Aucun e2e (rien de visible).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T021a-01 | signature `X-Hub-Signature-256` | HMAC-SHA256 du corps brut (texte ou octets, arabe), comparaison à temps constant ; valeur de référence calculée par `openssl` ; refus : clé vide, en-tête absent/vide, sans `sha256=`, `sha1=`, tronqué, trop long, non hexadécimal, autre clé, corps modifié d'un espace | unitaire (`webhook-signature.test.ts`) |
| T021a-02 | faux client | garde les envois, `wamid.FAKE-n`, journal au numéro masqué sans variables ni jeton du lien, chaque erreur simulable (permanente ou pour le prochain envoi), aucun appel à `fetch` | unitaire (`fake-whatsapp-client.test.ts`) |
| T021a-03 | vrai client, corps envoyé | adresse `graph.facebook.com/v27.0/<id>/messages`, `Bearer`, variables par position ou nommées, bouton lien à son index avec valeur encodée, pas de `components` vide | unitaire (`cloud-api-whatsapp-client.test.ts`) |
| T021a-04 | vrai client, erreurs | codes de Meta → `NOT_ON_WHATSAPP` / `RATE_LIMITED` / `REJECTED` / `UNAVAILABLE` ; HTTP 429/5xx/400 sans code ; 200 sans identifiant → panne ; réseau coupé ; délai dépassé (`isTimeout`) ; message d'erreur sans texte de Meta, sans numéro, sans jeton | unitaire |
| T021a-05 | lecture des webhooks | bouton (`payload`, `text`, `context.id`), statuts `sent`/`delivered`/`read`/`failed` (+ codes), message libre sans son texte, numéro absent accepté ; `eventId` = identifiant du message ou `<id>:<STATUT>` ; charge inattendue → liste vide, élément incomplet ou horodatage illisible / hors limites ignoré | unitaire (`webhook-events.test.ts`) |
| T021a-06 | `WHATSAPP_MODE` | absent ou vide → faux ; `fake` → aucun appel réseau même avec des clés ; `real` exige jeton et identifiant du numéro ; `REAL`, `vrai` refusés | unitaire (`create-whatsapp-client.test.ts`) |

Contre-épreuves (revue + QA, 16/12/2026) : comparaison de signature forcée à vrai → 2 rouges ; refus de la clé vide retiré → 1 rouge ; contrôle hexadécimal retiré → 3 rouges ; masquage retiré du faux → 2 rouges ; mode vide → `real` → 1 rouge ; garde de la date invalide retirée → 1 rouge ; toutes annulées, `git diff` vide.

Non couvert : vrais envois et vrais webhooks de Meta, relecture des pages de Meta (version v27.0, codes d'erreur) : ticket 021-z.

### 7.18 Liens personnels du rendez-vous et purge quotidienne (ticket 021-b) — architecture 5.2, 9.3 ; ADR 005 ; décision de l'architecte du 2026-12-16
Rien de visible. Fichiers : `packages/db/src/access-links.test.ts` (jeton, hash, formes refusées), `packages/db/src/access-links.int.test.ts` (création, usage, expiration, purge, dans une base jetable), `packages/domain/src/appointments/access-link-expiry.test.ts` (règle d'expiration), `apps/jobs/src/daily-purge.test.ts` (purge et journal), `apps/web/src/server/request-professional.int.test.ts` (thème par lien, via `@rdv/db`).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| TL-01 | jeton | 128 bits de `randomBytes`, base64url, 22 caractères, 1 000 tirages distincts | unitaire |
| TL-02 | stockage | seul le hash SHA-256 (base64url) est enregistré ; la ligne ne contient pas le jeton | intégration |
| TL-03 | formes refusées sans requête | vide, trop court, plus de 128 caractères (dont 10 000), espace, accent, `../`, `%2F`, `+/`, saut de ligne final → `hashAccessToken` rend `null` | unitaire |
| TL-04 | usage et rendez-vous (CA2) | un lien `MANAGE` ne vaut pas pour `JOIN_VIDEO` et inversement ; il ne rend que l'identifiant de **son** rendez-vous | unitaire + intégration |
| TL-05 | expiration (CA3) | fin du rendez-vous + 30 min (fenêtre du ticket 004) ; valide à −1 ms, refusé à l'instant exact ; inconnu, expiré, autre usage → `null` ; même règle pour `findAccessLinkProfessional` | unitaire + intégration |
| TL-06 | purge (CA4) | efface les liens dont l'expiration est passée ou égale à l'heure de la purge, seulement eux ; le rendez-vous reste ; deuxième passage → 0 | intégration |
| TL-07 | journal (CA5) | une seule ligne, le nombre de liens effacés ; échec : type et message de l'erreur, sans jeton | unitaire + essai QA |
| TL-08 | lanceur | `pnpm --filter @rdv/jobs job:purge` : base jetable avec 2 liens expirés et 1 valide → « 2 lien(s)… effacé(s) », code 0, le valide reste ; base absente ou tâche inconnue → message d'une ligne d'en-tête, code 1 | essai QA (16/12/2026) |

Contre-épreuves (revue + QA, 16/12/2026) : `isAccessLinkValid` en `<=` → 3 tests rouges (domaine 1, db 2) ; purge en `lt` → 1 rouge ; contrôle de l'usage retiré → 2 rouges ; annulées, `git diff` vide.

Non couvert : programmation sur Render (reportée au ticket 021-c) ; écrans C4 et C5 (021-e, 022-c).

### 7.19 Service de visio LiveKit : interface, faux, webhooks, serveur local (ticket 022-a) — périmètre point 5 ; ADR 003 ; architecture 4, 8.2, 11
Rien de visible. Fichiers : `packages/integrations/src/video/*.test.ts` (unitaires, sans réseau : le vrai client reçoit une fausse fonction `fetch`), `fixtures/*.json` (4 charges construites d'après la liste des champs de la documentation), `tests/no-video-recording.test.ts` (garde-fou du dépôt). Aucun e2e.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T022a-01 | salle | nom `rdv-` + 128 bits, différent à chaque appel ; requête `CreateRoom` avec 2 personnes, `emptyTimeout` 300, `departureTimeout` 60 ; secret jamais dans la requête | unitaire (`livekit-video-service.test.ts`) |
| T022a-02 | jeton | aucune requête réseau ; émetteur = clé ; durée 600 s par défaut, 1 à 3600 s, entier ; permissions : cette salle, caméra et micro, recevoir ; données, métadonnées, administration, création, liste, enregistrement, participant caché refusés ; `roomConfig` à 2 personnes ; refusé par un autre secret | unitaire |
| T022a-03 | erreurs | réseau coupé et 5xx/429 → `UNAVAILABLE` (à réessayer) ; 4xx → `REJECTED` ; salle inconnue (404) → liste vide ; message sans secret | unitaire |
| T022a-04 | webhooks | `participant_joined`, `participant_left`, `room_finished`, autres → `OTHER` ; `eventId`, `occurredAt`, heure d'entrée ; refus `BAD_SIGNATURE` (absente, autre secret, autre clé, corps modifié, sans empreinte, clés vides) et `MALFORMED` ; le récepteur du SDK accepte nos signatures | unitaire (`livekit-webhook.test.ts`) |
| T022a-05 | faux | 3ᵉ personne → `ROOM_FULL`, retour d'une identité présente accepté, salle vide fermée, pannes simulées (une fois ou toujours), jeton gardé et non journalisé | unitaire (`fake-video-service.test.ts`) |
| T022a-06 | `LIVEKIT_MODE` | absent / `fake` → faux sans réseau ; `real` exige adresse, clé, secret ; autre valeur refusée | unitaire (`create-video-service.test.ts`) |
| T022a-07 | jamais enregistré | aucun `*Egress*`, option ou adresse `egress`, `roomRecord: true`, `recorder: true`, `MediaRecorder` dans `apps/`, `packages/`, `e2e/` (hors commentaires) ; 10 cas détectés, 5 non-alertes | unitaire du dépôt |
| T022a-08 | `docker-compose.yml` | `docker compose config --services` : `db` seul sans profil ; `db` + `livekit` avec `--profile livekit` ; ports sur `127.0.0.1` | essai QA (17/12/2026) |

Contre-épreuves (revue + QA, 17/12/2026) : `roomRecord: true`, import de `EgressClient`, fichier avec `MediaRecorder` → garde-fou rouge ; contrôle de l'empreinte du webhook retiré → 2 rouges ; 3 personnes par salle → 3 rouges ; toutes annulées, `git diff` vide.

Non couvert : lancement réel du serveur LiveKit local et connexion d'un navigateur (022-c) ; usage en CI (022-c, 022-e) ; vraies charges de LiveKit Cloud (022-z).

### 7.20 Entrée dans la salle de visio, webhook LiveKit, minutes comptées (ticket 022-b) — périmètre point 5 ; ADR 003, 005 ; architecture 5.2, 6.1, 8.2, 9.3
Rien de visible (l'écran C5 traduira les codes de refus : 022-c). Fichiers : `packages/domain/src/video/video-room-entry.test.ts` (unitaire), `packages/db/src/video-room.int.test.ts`, `apps/web/src/server/video/video-entry.int.test.ts` et `livekit-webhook-handler.int.test.ts` (base réelle, faux service de visio, faux webhooks signés), `video-entry-http.test.ts` (forme HTTP). Aucun e2e.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T022b-01 | fenêtre | ouverte de début − 15 min (compris) à fin + 30 min (exclu) ; séance de 3 h : on entre encore à la 3ᵉ heure | unitaire + intégration |
| T022b-02 | refus | trop tôt → `TOO_EARLY` avec l'heure d'ouverture au Maroc (« 14 h 45 » / « 14:45 ») et aucune salle créée ; fermé → `ENDED` (professionnel) ou `LINK_INVALID` (client, lien expiré) ; annulé → `CANCELLED` ; sur place → `NOT_VIDEO` ; lien inconnu, mal formé ou `MANAGE` → `LINK_INVALID` | intégration |
| T022b-03 | cloisonnement | le professionnel A ne lit pas le rendez-vous de B ni n'y pose de nom de salle (`NOT_FOUND`, aucun jeton) ; compte en cours de suppression : personne n'entre | intégration |
| T022b-04 | salle | créée à la première entrée, nom gardé ; deux premières entrées simultanées → une seule salle gardée ; une identité étrangère en plus de deux → `ROOM_FULL` ; la même identité revient (reconnexion) | intégration + unitaire |
| T022b-05 | jeton | identité `client` / `professional`, nom = nom saisi / nom du professionnel, aucun numéro ; 10 min, jamais au-delà de fin + 30 min ; `recorder: false` | intégration + unitaire |
| T022b-06 | débit | 30 entrées par rendez-vous et rôle, 60 par IP, par quart d'heure → `RATE_LIMITED` (429, `Retry-After`) | intégration + unitaire |
| T022b-07 | LiveKit injoignable | `VIDEO_UNAVAILABLE` (503), aucun nom de salle gardé, jeton absent du journal ; l'essai suivant réussit | intégration |
| T022b-08 | webhook | `participant_left` → minutes (arrondies à la minute entamée) au professionnel du rendez-vous, rien à un autre ; doublon même simultané compté une fois ; 3 h avec reconnexions ; salle inconnue → 200 sans comptage ; signature absente, fausse ou d'un autre corps → 401 ; corps illisible → 400 ; base injoignable → 500 | intégration |
| T022b-09 | webhook sans clés | tout refusé, y compris un JWT forgé avec un secret vide (`livekit-webhook.test.ts`, ajouté par la QA) | unitaire |

Contre-épreuves (revue + QA, 17/12/2026) : filtre du professionnel retiré de `findVideoRoomAppointment` → 2 rouges (A chez B) ; usage `JOIN_VIDEO` non contrôlé → 1 rouge (`MANAGE`) ; durée du jeton non bornée → 2 rouges ; salle à 3 → 2 rouges ; fenêtre et statut ignorés → 3 rouges ; empreinte du corps non comparée → 2 rouges ; garde-fou « sans clés » retiré → seul le test ajouté par la QA rougit (le test d'origine signait avec de vraies clés) ; `ProcessedWebhook` contourné → 2 rouges ; nom de salle écrasé → 2 rouges. Toutes annulées, `git diff` vide.

Non couvert : vrai serveur LiveKit (participants toujours connectés à fin + 31 min, refus réel d'une 3ᵉ connexion, reconnexion après expiration du jeton) ; vraies charges de webhook de LiveKit Cloud (022-z) ; `Content-Type` de la route HTTP, vérifié par lecture seulement (taille du corps et session : 7.78).

### 7.21 Écran P6 « Rendez-vous » et annulation par le professionnel (ticket 018) — besoin 17.12, règle de conception 3, décisions 25, 26 ; architecture 5.2, 6.1, 7.2 ; S-023, S-046
Fichiers : `packages/domain/src/appointments/pro-cancellation.test.ts`, `packages/db/src/pro-appointment.int.test.ts`, `packages/db/src/appointment-locale.int.test.ts`, `apps/web/src/pro-appointment/pro-appointment-flow.test.ts`, `apps/web/src/server/feature-flags.test.ts`, `packages/i18n/src/whatsapp-messages.test.ts`, `e2e/tests/rendez-vous-pro.spec.ts` (interrupteur éteint sur le premier serveur, allumé sur le second par l'étiquette `@reminders-on`), `e2e/tests/captures-018.spec.ts`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| RP-01 | contenu (CA1, CA5) | nom tapé, statut, jour et heures du Maroc **sans** mention de fuseau, mode, numéro entier de gauche à droite aussi en arabe, « Voir la fiche du client » | e2e fr et ar + mesure QA de l'ordre des caractères |
| RP-02 | bouton « Annuler » (CA2) | présent 1 min avant le début, absent à l'heure de début, sur un passé, un annulé, même avec `?annuler` | domaine + e2e |
| RP-03 | deux temps | lien `?annuler` → confirmation ; Échap et « Non » referment, focus rendu au bouton ; « Oui » annule ; message `role="status"` focalisé | e2e |
| RP-04 | transaction (CA3) | `CANCELLED`, `cancelledBy` = `PROFESSIONAL`, `cancelledAt` ; rappels `PLANNED` → `SKIPPED` ; `CANCELLED_BY_PROFESSIONAL` `PLANNED` dans la langue du rendez-vous (sinon du professionnel) ; créneau de nouveau réservable | intégration |
| RP-05 | double envoi | deux appels simultanés : un `CANCELLED`, un `ALREADY_CANCELLED_BY_PROFESSIONAL`, un seul message | intégration (contre-épreuve : sans `FOR UPDATE` → rouge) |
| RP-06 | course | annulé par le client ou commencé pendant la confirmation : refus, rien d'écrit, message `alreadyCancelled` / `error.started` | intégration + e2e |
| RP-07 | cloisonnement (CA4) | rendez-vous d'un autre, inconnu, mal formé : 404, même page « introuvable » ; annulation chez B → `NOT_FOUND`, rien d'écrit | intégration + e2e (contre-épreuves sur les deux filtres) |
| RP-08 | `REMINDERS_VISIBLE` (S-046) | éteint (défaut) : `textNoMessage`, `cancelDoneNoMessage`, ni aperçu ni avertissement ; allumé : `text`, aperçu exact dans la langue du client, `previewOtherLanguage`, `failedWarning` si un message est `FAILED`, `cancelDone` | unitaire + e2e deux serveurs |
| RP-09 | sans JavaScript | `?annuler`, « Non » par lien, « Oui » par formulaire et redirection | e2e |
| RP-10 | hors ligne connu | erreur `cancelFailed` dans la confirmation, qui reste ouverte ; au retour du réseau, « Oui » annule | e2e |
| RP-11 | coupure pendant l'envoi (navigateur « en ligne ») | même chose que RP-10 | e2e (BUG-011 corrigé le 19/12/2026, test réactivé) |
| RP-12 | thèmes, police, petit écran | axe sans violation dans A, B, C (fr, ar) ; 320 px à 200 %, nom très long, numéro étranger : rien de coupé, bouton atteignable | e2e |

Contre-épreuves (revue + QA, 17/12/2026) : sans `FOR UPDATE` → RP-05 rouge ; sans filtre du professionnel dans le verrou ou dans les lectures → RP-07 rouge ; `canCancel` sans « pas commencé » → 2 rouges (domaine) ; aperçu forcé interrupteur éteint → 1 rouge ; annulées, `git diff` vide.

Non couvert : course réelle client/professionnel (le chemin d'annulation du client n'existe pas encore) ; lecteur d'écran réel ; appareil du porteur.

### 7.22 Écran C4 « Votre rendez-vous », lien du rappel `/rdv/{jeton}` (ticket 021-e) — périmètre points 4 et 5, décisions 25, 26, 45 ; S-044 ; maquette `c4-votre-rendez-vous.md`
Fichiers : `apps/web/src/client-appointment/client-appointment-view.test.ts` (états, messages de retour), `apps/web/src/i18n/appointment-locale-header.test.ts` (en-tête interne du relais), `packages/i18n/src/locales.test.ts` (ordre de langue), `packages/db/src/client-appointment.int.test.ts` et `appointment-locale.int.test.ts` (base jetable), `e2e/tests/votre-rendez-vous.spec.ts` (4 projets), `e2e/tests/captures-021e.spec.ts` (38 captures, hors suite).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T021e-01 | lien (CA2) | `MANAGE` valide → C4 au thème du pro ; expiré, inconnu, mal formé, `JOIN_VIDEO`, pro en cours de suppression → même page « lien plus valable », identité du produit, sans lien d'accueil, sans dire lequel | intégration + e2e |
| T021e-02 | non indexée (CA6) | `<meta name="robots" content="noindex…">` sur C4 et sur la page « lien plus valable » ; `Cache-Control` avec `no-store` ; `/rdv/` interdit dans `robots.txt` | e2e + lecture |
| T021e-03 | heure (CA4) | jour et heure du Maroc avec `time.oneZone` (« 16 h 00 (heure du Maroc, GMT) », « 16:00 (بتوقيت المغرب، GMT) ») ; navigateur en `Africa/Casablanca`, `Europe/Paris`, `America/Toronto` → même texte | e2e |
| T021e-04 | états (CA1) | réservé : phrase, « Je confirme » plein, « Annuler » à contour ; confirmé : seulement « Annuler » ; « Annuler » présent 1 min avant, absent à l'heure de début ; commencé : information, aucun bouton ; passé, annulé (client ou pro) : « Choisir un autre créneau » vers `/{slug}` | unitaire + e2e |
| T021e-05 | réponse du client (CA3) | « Je confirme » → `CONFIRMED` + `confirmedAt`, une seule fois ; « J'annule » → `CANCELLED` par le client, rappels `PLANNED` → `SKIPPED`, rappel envoyé inchangé, créneau de nouveau libre ; annulé par le pro ou commencé → rien ne change et l'écran le dit | intégration + e2e |
| T021e-06 | envois simultanés | deux annulations lues en même temps → une seule appliquée ; « Je confirme » et « J'annule » lus en même temps → l'annulation n'est jamais écrasée (écriture conditionnée au statut lu, reprise) | intégration (barrière après lecture, ajoutée par la QA) |
| T021e-07 | action par un lien refusé | lien `JOIN_VIDEO` ou `MANAGE` expiré sur un rendez-vous à venir → `NOT_FOUND`, rien n'est annulé | intégration (QA) |
| T021e-08 | langue (S-044) | cookie → langue du rendez-vous → navigateur → français ; rendez-vous en arabe avec navigateur français → arabe, `dir="rtl"` ; cookie `fr` l'emporte ; lien de langue pose le cookie ; « lien plus valable » : cookie, sinon navigateur, sinon fr puis ar | unitaire + e2e |
| T021e-09 | en-tête forgé | `x-appointment-locale` envoyé par le navigateur sur `/rdv/…` toujours effacé, y compris avec un jeton inconnu (où le relais ne pose rien lui-même) | unitaire + e2e (cas du jeton inconnu ajouté par la QA) |
| T021e-10 | sans JavaScript, hors ligne | « Je confirme » et l'annulation par `?annuler` marchent en formulaires ; hors ligne : erreur `role="alert"`, rien n'est envoyé, un nouvel appui au retour du réseau passe | e2e |
| T021e-11 | accessibilité | focus sur la question à l'ouverture, Échap et « Non » rendent le focus à « Annuler », focus sur le message de réussite ; axe sans violation bloquante (fr, ar, trois thèmes en captures) ; 320 px à 200 % fr et ar sans débordement | e2e |
| T021e-12 | textes | 25 clés `clientAppointment.*` identiques à la table du ticket, fr et ar ; insécables U+202F avant « ? », U+00A0 avant « : » | script QA (17/12/2026) |

Contre-épreuves (revue + QA, 17/12/2026) : condition `status` retirée de l'écriture → l'ancien test « deux annulations simultanées » **reste vert** (les transactions ne se chevauchaient pas), les deux nouveaux tests à barrière deviennent rouges ; contrôle d'usage et d'expiration retiré de `findManagedAppointment` → 2 rouges ; effacement de l'en-tête retiré → unitaire rouge, e2e rouge seulement sur le cas du jeton inconnu ajouté ; toutes annulées, `git diff` vide.

BUG-012 (17/12/2026) : après « Je confirme » et « Oui, annuler », le test exige le titre exact « Votre rendez-vous · {nom} » avant axe (titre retiré quelques millisecondes par Next.js au changement d'adresse `?fait=…`) ; même garde sur P6 (7.21) après « Oui, annuler » (`?issue=done`).

Non couvert : appareil réel (Android, navigateur intégré de WhatsApp), iPhone ; lecteur d'écran à la main ; arabe relu par un locuteur natif ; lien de C4 dans le vrai rappel (021-c).

### 7.23 Envoi des rappels dus et du message d'annulation, tâche planifiée unique (ticket 021-c) — périmètre point 4 ; architecture 5.2, 6.1, 8.1, 10 ; ADR 004, 006 ; décisions 25, 26
Fichiers : `packages/domain/src/reminders/reminder-dispatch.test.ts` (règles pures), `packages/db/src/reminder-dispatch.int.test.ts` (choix `SKIP LOCKED`, marque, verrous, envoi interrompu), `apps/jobs/src/send-due-reminders.int.test.ts` (passage complet, base jetable, faux WhatsApp, horloge simulée), `apps/jobs/src/scheduled-pass.test.ts` (heure de la purge, échecs isolés), `apps/jobs/src/daily-purge.test.ts`, `packages/integrations/src/whatsapp/*.test.ts` (issue inconnue), `packages/i18n/src/whatsapp-messages.test.ts` (texte des rappels). Commandes : `pnpm --filter @rdv/jobs test`, `pnpm --filter @rdv/db test reminder-dispatch`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T021c-01 | double exécution (CA1) | ligne verrouillée sautée sans attendre ; dix choix simultanés sur cinq messages → chacun une fois ; deux passages simultanés → aucun message deux fois, autant d'`UsageEvent` que d'envois | intégration |
| T021c-02 | marque « envoi en cours » | posée et validée avant l'envoi ; un message marqué n'est jamais repris ; deux envois du même choix → un seul appel ; marque retirée ou levée pour un nouvel essai → l'ancien choix n'envoie rien | intégration (dernier cas ajouté par la QA) |
| T021c-03 | envoi interrompu | message marqué, non verrouillé, choisi depuis 2 min → `FAILED` `OUTCOME_UNKNOWN`, jamais renvoyé ; choisi à l'instant ou verrouillé par un autre passage → intact | intégration |
| T021c-04 | issue inconnue | délai dépassé, réponse 200 sans identifiant, coupure en cours de route, 5xx sans code de Meta → `FAILED` `OUTCOME_UNKNOWN` ; connexion jamais ouverte (`ENOTFOUND`, `ECONNREFUSED`…) ou erreur avec code de Meta → issue connue ; Meta accepte puis l'écriture échoue → `FAILED`, jamais renvoyé | unitaire + intégration (dernier cas ajouté par la QA) |
| T021c-05 | nouveaux essais (CA5) | panne ou limite → `PLANNED` au passage suivant, pas dans le même ; 3 tentatives au plus, fenêtre de 30 min depuis `dueAt` ; sans WhatsApp ou refus → `FAILED` tout de suite | unitaire + intégration |
| T021c-06 | revérification (CA4, CA6) | rappel d'un rendez-vous annulé jamais envoyé, même après un échec ; message d'annulation envoyé même si annulé ; « une heure avant » et annulation sautés dès le début ; veille sautée dès H-1 ; message sauté sans tentative comptée | unitaire + intégration |
| T021c-07 | variables (CA2, CA3) | `pro_name` nettoyé, `date` au Maroc, `time` = `time.oneZone`, fr et ar, client à Paris → heure du Maroc ; `manage_token` dans les rappels, `JOIN_VIDEO` en bouton n° 2 de `rappel_visio`, rien dans l'annulation ; texte reconstruit égal aux clés `whatsapp.*` | unitaire + intégration |
| T021c-08 | succès | `SENT`, `sentAt`, `waMessageId`, modèle, `UsageEvent` `WA_UTILITY` (refId = id du message) ; lien créé dans la transaction, seul son hash gardé | intégration |
| T021c-09 | purge | lancée de 03:00 à 03:59 GMT (03:00, 03:55), pas à 02:55, 04:00, 12:00 ; liens et compteurs expirés effacés ; échec de la purge ou de l'envoi journalisé, l'autre partie passe, passage en erreur | unitaire + intégration |
| T021c-10 | journal (CA7) | ni numéro complet, ni fin du numéro, ni jeton, ni nom ; le faux écrit le numéro masqué ; erreur de base : type et code seulement | intégration |
| T021c-11 | volume | 500 messages dus au même passage : tous envoyés une fois | intégration (60 s au plus) |

Contre-épreuves (revue + QA, 17/12/2026) : `SKIP LOCKED` retiré → 1 rouge ; condition `lastAttemptAt` retirée → 1 rouge ; vérification de la marque retirée → les tests d'origine restent verts, le test ajouté par la QA rouge ; `hasSendStarted` ignoré → test ajouté rouge ; issue inconnue ignorée (domaine) → 1 rouge ; coupure classée « jamais ouverte » → 1 rouge ; purge à `>= 3 h` → 2 rouges. Toutes annulées, `git diff` vide.

Non couvert : la tâche en recette (offre gratuite sans tâche planifiée) ; envoi réel à Meta (021-z) ; arabe relu par un locuteur natif ; verrou `FOR SHARE` du rendez-vous (ordre seulement, la justesse tient sans lui).

### 7.24 Écran C5 « Visio » : entrée et salle à deux (ticket 022-c) — périmètre point 5, règle de conception 2, décision 46 ; ADR 003 ; architecture 7.1, 8.2 ; maquette `c5-visio.md`
Fichiers : `apps/web/src/video/media-access.test.ts` (une seule demande, refus, appareil occupé), `apps/web/src/video/video-entry-client.test.ts` (réponse de la route d'entrée), `apps/web/src/server/feature-flags.test.ts` (`VIDEO_VISIBLE`, faux par défaut), `apps/web/src/security-headers.test.ts` (`connect-src`), `apps/web/src/styles/themes/theme-tokens.test.ts` (contrastes de la salle), `packages/db/src/client-appointment.int.test.ts` (usage `JOIN_VIDEO`), `tests/no-video-recording.test.ts` (garde-fou), `e2e/tests/visio.spec.ts` (Chromium, caméra et micro simulés, serveur LiveKit local ; tests `@video-on` sur le deuxième serveur), `e2e/tests/captures-022c.spec.ts` (hors suite, `CAPTURES_DIR`).

Sur Windows avec Docker Desktop, la salle ne s'ouvre presque jamais (messages de LiveKit perdus après l'offre WebRTC) : les cas de la salle se vérifient par la CI (Linux, LiveKit en `--network host`), journaux de `gh run view --job=<id> --log`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T022c-01 | interrupteur éteint | `/visio/{jeton}` et `/pro/rendez-vous/{id}/visio` → 404 (même pour son propre rendez-vous) ; `POST /api/visio/entree` → 404 `NOT_FOUND` | unitaire + e2e (cas du professionnel ajouté par la QA) |
| T022c-02 | cloisonnement | professionnel A sur la visio d'un rendez-vous de B ou d'un rendez-vous sur place → 404, sans nom du client ; route d'entrée → `NOT_FOUND` | intégration (022-b) + e2e (QA) |
| T022c-03 | lien | jeton `JOIN_VIDEO` valable → entrée au thème du pro ; inconnu, expiré ou `MANAGE` → « lien plus valable » de C4 | intégration + e2e |
| T022c-04 | demande d'accès (CA1) | une seule demande caméra + micro dès l'arrivée, explication pendant l'attente (`role="status"`), « Entrer » `aria-disabled` ; après un refus, pas de seconde fenêtre pour le micro seul | unitaire + e2e |
| T022c-05 | entrée prête (CA1) | aperçu en miroir « Votre image », bascules `aria-pressed` au mot changeant, une seule action principale, aucun champ ; caméra coupée avant d'entrer → caméra coupée en salle | e2e |
| T022c-06 | refus (CA4) | caméra refusée → `cameraDenied` (`role="alert"`), « Entrer sans caméra » → salle caméra coupée, micro allumé ; tout refusé → « Réessayer » principal, « Entrer quand même » | e2e (salle : CI) |
| T022c-07 | salle à deux (CA2) | chacun voit l'image nommée de l'autre, entière (`contain`) ; trois boutons ≥ 56 px, ordre Micro, Caméra, Raccrocher, inversé en arabe ; arrivée et départ annoncés ; caméra coupée → initiales et « Caméra coupée » chez l'autre | e2e (CI) |
| T022c-08 | raccrocher | sans confirmation ; titre « Vous avez quitté la visio » focalisé ; « Revenir dans la visio » rentre directement avec les choix d'avant ; professionnel : un seul « Retour au rendez-vous » (plein) | e2e (CI) |
| T022c-09 | jamais d'enregistrement | aucune API d'enregistrement dans le code ; jeton d'accès en mémoire seulement, jamais journalisé | garde-fou + lecture |
| T022c-10 | accessibilité, thèmes | axe sans violation bloquante : entrée dans les trois thèmes, fr et ar, refus ; salle fr et ar ; focus sur Micro à l'entrée en salle | e2e |
| T022c-11 | 320 px, police 200 % | entrée sans débordement ; salle : message d'attente entier, mots des commandes lisibles | e2e « salle à 320 px avec la police à 200 % » (panneau dans le cadre, aucun mot coupé ; contre-épreuve : rouge avec l'ancien code) + captures de la CI ; corrigé le 17/12/2026 (seconde passe) |
| T022c-12 | langue du rendez-vous (BUG-013) | sans cookie, `/visio/{jeton}` dans la langue du rendez-vous (lien `JOIN_VIDEO` lu par le relais) ; cookie `fr` → aucune lecture en base, il l'emporte ; en-tête `x-appointment-locale` envoyé par le navigateur effacé ; lien inconnu, expiré ou d'un autre usage → rien posé ; `/rdv/` ne cherche qu'un lien `MANAGE` ; `/pro…` et `/visio/{jeton}/autre` → aucune lecture de lien | unitaire (`appointment-locale-header.test.ts`, `proxy.test.ts` avec base simulée) + e2e ; corrigé le 17/12/2026 |
| T022c-13 | adresses du relais (BUG-013) | `config.matcher` couvre `/visio/{jeton}`, `/rdv/{jeton}`, `/pro…` ; pas `/api/visio/entree` ni la page d'un professionnel | unitaire (`proxy.test.ts`, `unstable_doesMiddlewareMatch`) |

Contre-épreuves (revue + QA, 17/12/2026) : contrôle de l'interrupteur retiré de la page du professionnel → T022c-01 rouge ; condition « en visio » retirée de la lecture du rendez-vous → T022c-02 rouge ; test BUG-013 réactivé → rouge (`lang` « fr ») ; tout annulé, `git diff` vide.

Contre-épreuves (revue + QA du BUG-013, 17/12/2026) : ligne `/visio/` retirée de `LINK_PATHS` → 3 tests unitaires rouges ; usage figé à `MANAGE` dans `proxy.ts` → T022c-12 (`proxy.test.ts`) rouge ; `/visio/:path*` retiré du `matcher` → T022c-13 rouge ; tout annulé, `git diff` vide.

Non couvert : salle sur un poste Windows ; WebKit et iPhone (pas de caméra simulée) ; téléphone Android du porteur ; paysage du téléphone (lecture seule) ; lecteur d'écran à la main ; arabe relu par un locuteur natif ; captures de la salle et de la page de fin (à obtenir par la CI).

### 7.25 Boutons « Rejoindre la visio » : C4, P6, agenda P5, rappel (ticket 022-d) — périmètre point 5, règle de conception 2, décision 46 ; ADR 003, 004 ; architecture 7.1, 7.2, 8.1 ; maquette `c5-visio.md`, partie 2.5
Fichiers : `packages/domain/src/video/video-join.test.ts` (bornes de la fenêtre), `apps/web/src/client-appointment/client-appointment-view.test.ts` (C4 avec la visio), `apps/web/src/video/video-join-timing.test.ts` (délai de mise à jour), `apps/web/src/server/agenda/load-agenda.test.ts` (« Visio ouverte »), `apps/jobs/src/feature-flags.test.ts` (`VIDEO_VISIBLE` de la tâche), `packages/db/src/client-appointment.int.test.ts` (lien `JOIN_VIDEO` créé depuis C4), `e2e/tests/rejoindre-la-visio.spec.ts` (tests `@video-on` sur le deuxième serveur ; aucun n'entre dans la salle), `e2e/tests/captures-022d.spec.ts` (hors suite, `CAPTURES_DIR`).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T022d-01 | interrupteur éteint | C4, P6 et agenda de l'étape 5 ; tâche : `rappel_sur_place` ; l'action de C4 ne crée rien | unitaire + e2e |
| T022d-02 | bornes de la fenêtre | 1 min avant l'ouverture : heure annoncée ; à l'ouverture (début − 15 min), au début, à la fin, 1 min avant la fermeture : bouton ; à la fermeture (fin + 30 min) : rien ; annulé ou sur place : rien | unitaire (domaine, contre-épreuve) |
| T022d-03 | C4 avant l'ouverture | « La visio ouvrira à {heure} (heure du Maroc, GMT), sur cette page. Rien à installer. » ; barre inchangée | vue + e2e fr/ar |
| T022d-11 | ouverture la veille | rendez-vous entre 00 h 00 et 00 h 14 : « La visio ouvrira la veille à {heure}… » (C4 avec « heure du Maroc, GMT », P6 sans) | unitaire (`isVideoOpeningDayBefore`) + e2e C4 à 00 h 05 ; textes à fixer par le PO |
| T022d-04 | C4 fenêtre ouverte | « Rejoindre la visio » seul bouton plein ; « Je confirme » et la question absents ; « Annuler » à contour jusqu'au début ; statut inchangé après « Rejoindre » ; sans JavaScript : formulaire vers C5 | vue (contre-épreuve) + intégration + e2e |
| T022d-05 | P6 | avant : heure sans mention de fuseau ; fenêtre : étiquette « Visio ouverte », « Rejoindre » avant « Annuler », vers `/pro/rendez-vous/{id}/visio` ; après le début : « Rejoindre » seul | e2e fr/ar, axe |
| T022d-06 | agenda P5 | « Visio ouverte » mot + icône, nom lu, un appui ouvre P6 ; téléphone : étiquettes l'une sous l'autre, rien ne recouvre l'heure | unitaire + e2e |
| T022d-07 | mise à jour seule | délai du serveur, première demande à l'ouverture + 1 s, puis toutes les 30 s, au retour du réseau et au premier plan, jamais après la fermeture ; zone `role="status"` gardée, nouveau texte annoncé ; **hors ligne à l'ouverture : la page ne doit pas devenir la page d'erreur du navigateur** | unitaire (`openingRefreshPlan`) + e2e ; le test « demande de la page échouée » ne prouve pas les réessais (vert sans eux : Next.js recharge toute la page) ; cas hors ligne non couvert (réserve I1 du 17/12/2026) |
| T022d-08 | lien créé depuis C4 | refus : lien `MANAGE` expiré, inconnu ou `JOIN_VIDEO`, hors fenêtre, annulé, sur place ; jeton jamais journalisé | intégration (lien expiré ajouté par la QA, contre-épreuve) |
| T022d-09 | plafond | 30 liens `JOIN_VIDEO` au plus par rendez-vous, **même sous appuis simultanés** (verrou `FOR UPDATE`) | intégration (cas simultané ajouté par la QA, contre-épreuve) |
| T022d-10 | rappel | tâche : `VIDEO_VISIBLE` lu strictement (« true ») ; modèle `rappel_visio` / `rappel_sur_place` selon l'interrupteur | unitaire + intégration (021-c) |

Contre-épreuves (revue + QA, 17/12/2026) : contrôle d'échéance retiré de `findManagedAppointment` → T022d-08 rouge ; borne d'ouverture `<` → `<=` → T022d-02 rouge ; `!isVideoOpen` retiré de `canConfirm` → T022d-04 rouge ; verrou de la ligne du rendez-vous ajouté → T022d-09 vert 3/3. Seconde passe : `FOR UPDATE` retiré → T022d-09 rouge (38 liens) ; réessais retirés → test « demande de la page échouée » encore vert (ne prouve pas I1) ; garde `navigator.onLine` essayée → hors ligne à l'ouverture, la page reste et le bouton apparaît au retour du réseau. Tout annulé, `git diff` du code vide.

Non couvert : WebKit et iPhone ; téléphone Android du porteur ; icône caméra de la grille de la semaine (lecture du code) ; lecteur d'écran à la main ; arabe relu par un locuteur natif ; « la veille » sur P6 en e2e (lecture du code) ; hors ligne à l'heure d'ouverture (I1).

### 7.26 Écran C5 « Visio » : réseau faible, navigateur, refus du serveur (ticket 022-e) — périmètre point 5 ; ADR 003 ; architecture 7.1, 8.2 ; maquette `c5-visio.md`, tableau 2.4, planches 4a à 4j ; avis PO du 2026-12-17
Fichiers : `apps/web/src/video/video-page-state.test.ts` (page calculée par le serveur), `video-support.test.ts` (navigateurs intégrés, fonctions), `video-connection.test.ts` (reconnexion bornée, fermeture, connexion faible), `video-entry-client.test.ts` (`entryRefusalScreen`), `video-room-options.test.ts` (540p, simulcast, politique de reconnexion), `apps/web/src/styles/themes/theme-tokens.test.ts` (jetons `room-warning`, `room-veil`), `e2e/tests/visio-erreurs.spec.ts` (`@video-on`, Chromium ; la coupure est simulée sur la signalisation WebSocket `/rtc` par `e2e/tests/helpers/video-signal.ts`), `e2e/tests/captures-022e.spec.ts` (hors suite, job `captures-022c` lancé à la main).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T022e-01 | ordre des pages | annulé, puis terminé, puis navigateur, puis trop tôt, sinon entrée ; heure du serveur ; sur place → « lien plus valable » (client), 404 (pro) | unitaire + e2e |
| T022e-02 | navigateur (CA2) | Instagram / Facebook reconnus sur le serveur par leur nom ; sans WebRTC ou sans `getUserMedia` reconnu dans la page ; **aucune** demande caméra ; « Copier le lien » copie l'adresse, « Lien copié… » en `status` | unitaire + e2e fr/ar, axe (contre-épreuve) |
| T022e-03 | trop tôt (CA3) | « Elle ouvrira le {jour} à {heure}. » avec « (heure du Maroc, GMT) » côté client seulement ; aide du client ; passe seule à l'entrée à l'ouverture + 1 s, annonce `videoOpenNow` ; aucune demande avant | unitaire + e2e fr/ar, pro (contre-épreuve) |
| T022e-04 | terminé, annulé (CA3) | client : « Choisir un autre créneau » → `/{slug}` ; pro : un seul « Retour au rendez-vous » ; trois thèmes, axe | e2e |
| T022e-05 | refus à l'entrée | état changé → rechargement, la bonne page ; `ROOM_FULL` → page, titre focalisé, « Réessayer » rentre ; 503, trop de demandes, hors ligne → `serverUnavailable` (`alert`) sous le bouton | unitaire + e2e |
| T022e-06 | pages d'erreur sans fuite | ni appel de `/api/visio/entree`, ni jeton LiveKit, ni adresse du serveur de visio dans la page (annulé, trop tôt, terminé) | e2e ajouté par la QA (contre-épreuve) |
| T022e-07 | reconnexion (CA1) | essais 0 ; 0,3 ; 1,2 ; 2,7 s puis 3 s ; aucun essai lancé après 30 s ; voile « Connexion perdue. Reconnexion… » en `status`, « Raccrocher » utilisable ; échec → « La connexion a été coupée », titre focalisé, « Réessayer » rentre | unitaire (contre-épreuve) + e2e (CI seulement) |
| T022e-08 | autre appareil | `DUPLICATE_IDENTITY` → page à part, **sans** reconnexion automatique ; « Revenir dans la visio » reprend la place | unitaire + e2e (CI) |
| T022e-09 | connexion faible | qualité « faible » ou « perdue » → bandeau (la sienne d'abord), retiré après 5 s de bonne connexion | unitaire seulement (pas provocable en e2e) |
| T022e-11 | échec par appareil (BUG-015, M2) | micro en échec puis caméra coupée avec succès → le bandeau `deviceUnavailable` reste ; il ne part que quand l'appareil en échec réussit ; à l'entrée, micro et caméra essayés chacun à part | unitaire (`video-device-failures.test.ts`, contre-épreuve) |
| T022e-12 | connexion faible dès l'arrivée (BUG-015, M3) | qualité « faible » ou « perdue » déjà connue à l'arrivée → bandeau tout de suite ; arrêt sans écoute ni minuterie restante ; **à ajouter** (revue du 17/12/2026) : retour de l'autre (même identité) en bonne qualité → plus de bandeau | unitaire (`video-connection.test.ts`, `watchWeakConnection`, fausses minuteries, contre-épreuve) |
| T022e-10 | étiquette collée à l'image (CA5) | nom de l'autre (avec micro coupé) et « Vous » seul au coin bas de début de l'image **affichée**, aussi en bandeau et en arabe | e2e (CI) + captures |

Contre-épreuves (revue + QA, 17/12/2026) : contrôle des fonctions du navigateur retiré de l'entrée → test « sans connexion directe » rouge ; « heure du Maroc » mise aussi côté pro → test « trop tôt, côté professionnel » rouge ; appel de `/api/visio/entree` ajouté aux pages d'information → T022e-06 rouge ; abandon porté à 300 s → test « abandon après 30 secondes » rouge. Tout annulé, `git diff` du code vide.

Non couvert : salle sur un poste Windows (CI Linux seulement) ; bandeau « connexion faible » en vrai ; vraie coupure Wi-Fi (seule la signalisation est coupée dans les tests) ; vrai navigateur d'Instagram ; WebKit et iPhone ; téléphone Android du porteur ; lecteur d'écran à la main ; arabe relu par un locuteur natif.

### 7.27 Essai de la visio à deux en recette : lien de C3 vers C4 (ticket 044) — décision 49 ; recette seulement
Fichiers : `apps/web/src/server/feature-flags.test.ts` (`isStagingManageLinkEnabled`), `packages/db/src/access-links.int.test.ts` (`createManageLinkForBookedAppointment`), `e2e/tests/essai-visio-recette.spec.ts` (premier serveur : interrupteur absent ; deuxième serveur `@video-on` : `STAGING_MANAGE_LINK_VISIBLE=true`), `e2e/tests/captures-044.spec.ts` (hors suite, `CAPTURES_DIR`).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T044-01 | lecture stricte (CA1) | seule la valeur exacte `true` allume ; absente, `false`, `TRUE`, `1`, vide, ` true` → éteint | unitaire |
| T044-02 | garde-fou domaine (CA2) | `SITE_URL` **ou** `BETTER_AUTH_URL` d'hôte `rendo.ma` / `www.rendo.ma` → éteint, même hors Render ou sur `develop` ; port, casse, point final, chemin ignorés ; `…rendo.ma.example.com` n'est pas le domaine du produit | unitaire (contre-épreuve) |
| T044-03 | garde-fou branche (CA2) | `RENDER=true` : seule la branche exacte `develop` autorise (`main`, absente, `Develop`, `develop `, autre branche → éteint) ; `RENDER` absent : branche non lue | unitaire (contre-épreuve) |
| T044-04 | journal du refus (CA2) | une seule erreur par processus, sans adresse ni branche ; rien quand éteint ou autorisé | unitaire (contre-épreuve) |
| T044-05 | cloisonnement en base (CA4, CA5) | lien `MANAGE` : empreinte en base, jamais le jeton, échéance de la fenêtre d'accès ; autre professionnel, annulé, inconnu → `null`, aucun lien | intégration (contre-épreuve ×2) |
| T044-06 | action revérifiée (CA4) | formulaire rejoué sur le serveur sans interrupteur → 404, aucun lien | e2e (contre-épreuve : 303 sans la revérification) |
| T044-07 | parcours (CA3, CA4, CA6) | C3 : lien secondaire + mention, « Terminé » seul bouton plein ; C3 n'écrit rien ; appui → C4 du bon rendez-vous ; jeton absent des témoins et de l'adresse de C3 ; dans la fenêtre → C5 ; sur place et en arabe ; sans JavaScript ; axe | e2e |
| T044-08 | erreurs (CA4) | témoin absent ou rendez-vous annulé entre-temps → C1, aucun lien | e2e |
| T044-09 | police agrandie, petit écran | 320 px, police à 200 %, fr et ar : rien de coupé, lien dans l'écran, 48 px de haut | e2e ajouté par la QA (contre-épreuve : `whitespace-nowrap` → rouge) |

Non couvert : refus sur Render réel (simulé par les variables seulement) ; essai à deux sur la recette (ordinateur + téléphone Android du porteur) ; thèmes B et C (couleurs par jetons) ; étape C5 dans WebKit sur poste Windows : seule la page « navigateur non permis » y est vérifiée, faute de WebRTC (BUG-016) ; arabe relu par un locuteur natif.

### 7.28 Webhook WhatsApp : réponses au rappel et statuts de livraison (ticket 021-d) — périmètre point 4 ; architecture 5.2, 6.1, 8.1, 9.3 ; ADR 004
Fichiers : `apps/web/src/app/api/webhooks/whatsapp/route.test.ts` (GET de vérification, POST sur le corps brut), `apps/web/src/server/whatsapp/whatsapp-webhook-handler.int.test.ts` (faux webhooks signés, base jetable), `packages/db/src/whatsapp-webhook.int.test.ts`, `packages/domain/src/reminders/reminder-delivery.test.ts`, `packages/integrations/src/whatsapp/webhook-subscription.test.ts`. Rien de visible : pas d'e2e.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T021d-01 | vérification d'abonnement (CA1) | `hub.mode=subscribe` + jeton juste → défi en texte, `no-store` ; jeton faux, absent, non configuré, défi hors `[A-Za-z0-9_-]{1,200}` → 403 vide ; comparaison à temps constant (empreintes) | unitaire |
| T021d-02 | signature (CA1) | fausse, absente, clé vide, corps modifié, signature du JSON remis en forme → 401, rien d'écrit ; signée mais illisible → 400 ; autre `object`, éléments incomplets → 200 sans effet | unitaire + intégration (QA : POST de la route, contre-épreuves ×2) |
| T021d-03 | idempotence (CA2) | même événement deux fois, en série ou en même temps → un seul effet, une seule trace, une seule notification | intégration (contre-épreuve) |
| T021d-04 | effet des boutons (CA3) | « Je confirme » → `CONFIRMED` + `confirmedAt` ; « J'annule » → `CANCELLED` par `CLIENT`, rappels `PLANNED` → `SKIPPED`, créneau libre ; libellé fr ou ar, apostrophe typographique, casse ; l'autre rendez-vous du même client ne bouge pas | unitaire + intégration (QA : rendez-vous visé ; contre-épreuves ×3) |
| T021d-05 | réponses ignorées (CA4) | commencé (heure exacte comprise), annulé, déjà confirmé, autre bouton, message d'annulation, pro en suppression, rappel inconnu → rien ne change, journal avec raison et bouton, sans numéro, nom ni identifiant WhatsApp | intégration |
| T021d-06 | statuts (CA5) | `SENT` → `DELIVERED` → `READ`, jamais de retour ; `failed` → `FAILED` + premier code (`UNKNOWN` sans code), définitif ; statuts simultanés → le plus avancé (verrou `FOR UPDATE`) | unitaire + intégration (contre-épreuve ; le cas simultané est probabiliste : rouge 2 fois sur 3 sans verrou) |
| T021d-07 | message libre (CA6) | trace `INBOUND_TEXT` seule, ni texte ni numéro | intégration |
| T021d-08 | volume (CA8) | 100 événements dans une requête : tous traités, moins de 10 s ; base injoignable → 500 sans détail | intégration |
| T021d-09 | taille du corps | corps de plus de 1 Mio → 413 avant lecture complète | unitaire, réactivé par BUG-017 (voir 7.29) |

Non couvert : vrai webhook de Meta (021-z) ; libellés réels des boutons du modèle déposé ; « la trace n'est pas gardée si l'effet échoue » (pas de test qui fait échouer l'effet seul).

### 7.29 Corps des webhooks WhatsApp et LiveKit borné (BUG-017) — sécurité ; tickets 021-d, 022-b
Rien de visible. Fichiers : `apps/web/src/server/read-limited-body.test.ts`, `apps/web/src/app/api/webhooks/whatsapp/route.test.ts`, `apps/web/src/app/api/webhooks/livekit/route.test.ts` (sans base : `getDb` remplacé). Bornes : 1 Mio (WhatsApp), 64 Kio (LiveKit).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| TB017-01 | borne exacte | exactement la borne, signé → 200 ; un octet de plus → 413 `no-store`, journal `BODY_TOO_LARGE`, base jamais ouverte | unitaire (deux routes) |
| TB017-02 | `Content-Length` trop grand | 413 sans tirer un seul morceau du flux | unitaire (deux routes + lecture bornée) |
| TB017-03 | envoi « chunked » | lecture arrêtée au premier morceau qui dépasse (17ᵉ de 64 Kio, 5ᵉ de 16 Kio) | unitaire |
| TB017-04 | `Content-Length` menteur ou illisible | petit annoncé, gros envoyé → refusé à la borne ; `-5`, `abc`, `1e9` ignorés, la lecture bornée décide | unitaire (ajouté par la QA) |
| TB017-05 | annulation du flux | la source est prévenue (`cancel`) au dépassement | unitaire (ajouté par la QA) |
| TB017-06 | octets reçus (WhatsApp) | BOM signée → 200 ; BOM + accents + arabe, découpé au milieu d'un caractère → 200 ; UTF-8 invalide signé → 400 | unitaire (le second ajouté par la QA) |
| TB017-07 | base après la signature | signature fausse, clés absentes → 401, `getDb` jamais appelé | unitaire (deux routes) |
| TB017-08 | serveur réel | `next start` construit : 200 Mo annoncés ou « chunked » → 413 après moins de 2 Mo reçus, mémoire stable ; `Content-Length` menteur coupé par Node (10 octets lus, reste → 400) | essai manuel de la QA (18/12/2026) |

Contre-épreuves (QA, 18/12/2026) : annulation retirée → TB017-05 rouge ; borne retirée dans la boucle → 10 rouges ; signature sur le texte décodé → 3 rouges ; toutes annulées.

Non couvert : gros envoi sur Render (plateforme devant le serveur) ; vrais webhooks de Meta et de LiveKit (021-z, 022-z).

### 7.30 État des messages WhatsApp sur P6, « Message en échec » sur P5 (ticket 021-f) — périmètre point 4 ; architecture 7.2, 8.1 ; décision 26 ; S-045 ; maquettes `p5-agenda.md`, `p6-rendez-vous.md` (2.4 à 2.6)
Fichiers : `packages/domain/src/reminders/reminder-display.test.ts`, `packages/db/src/agenda-scope.int.test.ts`, `packages/db/src/pro-appointment.int.test.ts`, `apps/web/src/server/agenda/load-agenda.test.ts`, `apps/web/src/app/(app)/pro/(espace)/(menu)/agenda-message-failed.test.tsx` (rendu serveur de la ligne et de la grille), `e2e/tests/etat-des-rappels.spec.ts` (interrupteur éteint sur le premier serveur, allumé par `@reminders-on`), `e2e/tests/captures-021f.spec.ts`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T021f-01 | interrupteur éteint (CA4) | ni carte « Messages WhatsApp » ni étiquette, sur P6, Jour et Semaine ; `isMessageFailed` toujours faux | unitaire + e2e (contre-épreuve) |
| T021f-02 | étiquette « Message en échec » (CA1) | un `FAILED`, rendez-vous non annulé, début pas atteint ; rien sur annulé, commencé, passé, sans échec ; ligne (mot + icône + nom lu), grille (icône en tête + nom lu), P6 sous le nom | domaine + unitaire + rendu serveur + e2e (contre-épreuves ×2) |
| T021f-03 | réponse du client (CA2) | aucune / « A confirmé le… » / « A annulé le… » ; annulation du client > confirmation ; annulation du pro n'est pas une réponse | domaine + e2e fr et ar |
| T021f-04 | état et détail de chaque message (CA2) | ordre annulation, veille, une heure avant ; mots Prévu, Envoyé, Reçu, Lu, Échec, Pas envoyé avec icône ; dates du Maroc sans mention de fuseau ; `noWhatsApp` seulement sur `NOT_ON_WHATSAPP` | domaine + e2e |
| T021f-05 | raison d'un « Pas envoyé » | réservé tard (`dueAt` < `createdAt`) ; annulé avant la limite d'envoi ; sinon parti trop tard | domaine (contre-épreuve) + e2e |
| T021f-06 | lecture d'un seul tenant (CA3) | « Rappel de la veille, lu, envoyé le… » ; icônes décoratives ; axe trois thèmes, fr et ar | e2e |
| T021f-07 | disposition ordinateur | « Rendez-vous » puis « Client » dans une colonne, « Messages WhatsApp » en haut de l'autre (à droite en fr, à gauche en ar) | e2e QA (contre-épreuve) |
| T021f-08 | mise à jour au retour sur l'onglet | réponse et état changés en base pendant que la page est cachée → affichés au retour | e2e QA (contre-épreuve) |
| T021f-09 | 320 px et 200 %, fr et ar | rien de coupé, P6 et ligne de l'agenda | e2e |
| T021f-10 | cloisonnement | `hasFailedMessage` et messages lus sous la portée du professionnel ; A ne voit rien de B | intégration |

Non couvert : grille de la semaine avec l'interrupteur allumé dans un vrai navigateur (le deuxième serveur a les affichages éteints ; rendu serveur seulement) ; retour du réseau (`online`) ; essai sur appareil.

---

### 7.31 Écran P9 « Réglages », langue en un appui, déconnexion (ticket 020) — périmètre points 1, 2 et 7, règle de conception 3, décision 50 ; maquette `p9-reglages.md`
Fichiers : `apps/web/src/pro-settings/settings-flow.test.ts`, `apps/web/src/auth/paths.test.ts`, `e2e/tests/reglages.spec.ts` (4 projets), `e2e/tests/captures-020.spec.ts` (captures, non versionnées) ; ordres du clavier mis à jour dans `agenda-jour`, `agenda-mois`, `votre-lien`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T020-01 | écran (CA1) | titre d'onglet, `h1`, deux `h2` « Votre activité » / « Préférences », lignes avec valeur actuelle (adresse du lien en `bdi dir="ltr"`), aucun bouton plein, « Réglages » `aria-current` dans le menu, plus de « Se déconnecter » dans le menu, fr et ar | e2e |
| T020-02 | P3 sous les Réglages (CA2) | `/pro/reglages/creneaux` sans étape, `existingUnchanged` ; « Enregistrer » → `/pro/reglages?enregistre=creneaux`, message `role="status"` focalisé ; rendez-vous déjà pris intact en base | e2e (fr, ar) |
| T020-03 | P4 depuis les Réglages (CA3) | `/pro/lien?depuis=reglages` : écran secondaire (flèche, pas de menu du bas), retour à P9 ; ouvert par le menu, P4 inchangé | e2e |
| T020-04 | langue (CA4) | un appui : `lang`/`dir` basculent, focus sur le titre, `Professional.locale` et cookie `NEXT_LOCALE` posés ; sans JavaScript aussi ; hors ligne : encadré, rien d'envoyé ; langue inconnue refusée ; échec de la base : cookie non posé | e2e + unitaire (contre-épreuves QA ×2 : liste blanche, ordre base puis cookie) |
| T020-05 | déconnexion (CA5) | sans confirmation → P1 ; retour arrière (page chargée ou hydratée, après un passage par l'agenda, deux retours) ne rouvre pas l'espace | e2e |
| T020-06 | accessibilité (CA6) | axe sans violation bloquante, 3 thèmes × fr/ar, P3 et P4 secondaires ; ordre du clavier ; 320 px et police 200 % sans défilement de côté ni texte coupé (fr, ar) ; 200 % sur ordinateur | e2e (contre-épreuve QA : sans `overflow-wrap:anywhere` sur la valeur, le test 320 px échoue en fr et ar) |
| T020-07 | garde | sans session, `/pro/reglages` et `/pro/reglages/creneaux` → P1 | e2e |

Non couvert : échec de la base pendant le changement de langue en e2e (unitaire seulement) ; vrai téléphone, mode sombre forcé ; lecteur d'écran réel.

### 7.32 Écrans P7 « Vos clients » et P8 « Fiche d'un client » (ticket 019) — périmètre point 6, décisions 9, 16.6, 50 ; S-057 ; architecture 5.2, 7.2 ; maquettes `p7-clients.md`, `p8-fiche-client.md`
Fichiers : `packages/domain/src/clients/client-list.test.ts` (mois, ordre, recherche, `?n=`, dates), `packages/db/src/client-list.int.test.ts` (cloisonnement, listes, bornes des mois), `packages/db/src/demo-data.int.test.ts` (comptages à la main sur le jeu de démonstration), `apps/web/src/server/clients/load-clients.test.ts`, `apps/web/src/pro-clients/clients-flow.test.ts`, `apps/web/src/pro-appointment/pro-appointment-flow.test.ts`, `e2e/tests/vos-clients.spec.ts`, `e2e/tests/captures-019.spec.ts` (captures, hors CI).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T019-01 | cloisonnement (CA4) | A ne voit ni les clients, ni les nombres, ni la fiche, ni l'historique de B ; fiche de B, inconnue ou mal formée → « introuvable », 404, rien de B dans la page | intégration + e2e (QA : contre-épreuve, filtre du professionnel retiré) |
| T019-02 | nombres de P7 (CA2, S-057) | grand nombre = non annulés dont le début tombe dans le mois civil local ; « dont n à venir » si n > 0 ; annulés à part, au mois de leur début ; minuit local du 1er compris, minute d'avant dans le mois précédent ; `NO_SHOW` compté comme non annulé | intégration + jeu de démonstration + e2e (QA : bornes à Paris, contre-épreuve `>=` → `>`) |
| T019-03 | nombres de P8 (CA3, CA6) | à venir = non annulés après maintenant ; passés = non annulés commencés ; annulés = tous ; zéro affiché | intégration + e2e |
| T019-04 | ligne et ordre (CA1, CA5) | Prochain, sinon Dernier non annulé, sinon dernier annulé + étiquette ; à venir d'abord, puis le plus récent, puis nom et identifiant ; même ordre à chaque chargement | unitaire + e2e |
| T019-05 | recherche | sans casse ni accents, arabe (hamza, voyelles brèves), chiffres du numéro (aussi « 06… », chiffres arabes orientaux) ; 100 caractères au plus ; sans JavaScript par `?q=` ; Échap et « Effacer la recherche » ; nombre de résultats annoncé | unitaire + e2e |
| T019-06 | pages (CA5) | 50 clients, puis +50, focus sur le premier ajouté ; historique 20 par 20, focus sur le premier ajouté ; `?n=` trafiqué → une page, borné à 10 000 | unitaire + e2e (QA : contre-épreuve, focus retiré) |
| T019-07 | retour de P6 | `?depuis=client` : « Fiche du client » vers la fiche du rendez-vous, gardé après l'annulation, nombres de P8 à jour ; autre valeur (adresse extérieure comprise) → retour à l'agenda | unitaire + e2e (QA ; contre-épreuve, paramètre perdu à l'annulation) |
| T019-08 | textes, langues, disposition | textes exacts fr/ar, aucune mention de fuseau ; RTL, numéro de gauche à droite ; 320 px et 200 % sans débordement ; axe dans les trois thèmes | e2e + captures |
| T047-01 | « Dernier » jamais à venir (ticket 047, S-057 précisée) | client sans non annulé : « Dernier » = dernier annulé **déjà commencé** (début ≤ maintenant, borne comprise) ; que des annulés à venir, même plus tard aujourd'hui → étiquette « n annulé(s) » seule, ni « Dernier » ni « aujourd'hui à … » ; ordre inchangé (classé d'après le dernier annulé, même à venir) | unitaire + intégration + e2e (QA : contre-épreuves `lastPastCancelledStartsAt` → `lastCancelledStartsAt`, `<=` → `<` dans la requête, tri par la date affichée) |

Non couvert : appareil réel (Android, appli, police système, mode sombre forcé) ; réseau lent (pas d'écran de chargement, voir la fiche) ; état « erreur » de P7 et P8 en e2e (lu dans le code seulement) ; arabe non relu par un locuteur natif.

### 7.33 Supprimer un client depuis P8 (tickets 035 et 048) — décisions 20.3, 50 ; S-058 ; architecture 5.5, 7.2 ; maquette `p8-fiche-client.md` (2.2, partie 8, critères 7 à 13)
Fichiers : `e2e/tests/captures-048.spec.ts` (captures 048, hors CI), `packages/db/src/client-deletion.int.test.ts`, `apps/web/src/pro-clients/delete-client-flow.test.ts`, `e2e/tests/supprimer-un-client.spec.ts`, `e2e/tests/captures-035.spec.ts` (captures, hors CI).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T035-01 | effacement complet (CA2) | fiche, tous les rendez-vous (annulés compris), `Reminder`, `AccessLink` effacés en une instruction ; `UsageEvent` gardés ; compte client (`User`) et sa fiche chez un autre professionnel intacts ; plus rien dans P5, P7, P8 | intégration + e2e |
| T035-02 | aucun message (CA3, décision 50) | aucun `Reminder` restant ni créé (pas de `CANCELLED_BY_PROFESSIONAL`) ; un rappel en cours d'envoi : la tâche trouve le message disparu et n'écrit rien | intégration ; envoi en cours lu dans le code (`FOR SHARE`) |
| T035-03 | créneaux et liens (CA3) | même heure reprenable ; lien personnel déjà envoyé → « Ce lien n'est plus valable » | intégration + e2e |
| T035-04 | cloisonnement (CA4) | fiche d'un autre professionnel, inconnue ou mal formée → `RecordNotFoundError`, rien d'effacé chez B | intégration (QA : contre-épreuve, filtre du professionnel retiré) |
| T035-05 | double envoi et verrou (CA4) | deux suppressions simultanées : une seule réussit ; sans JavaScript, deux onglets : un seul effet ; la suppression attend le verrou des réservations du professionnel | intégration + e2e (QA : test du verrou, contre-épreuve verrou retiré) |
| T035-06 | encadré (CA1) | jamais en un clic ; vrais nombres (0, 2, 4, 200) ; lignes « à venir » et « aucun message » seulement s'il y a des rendez-vous à venir ; focus sur la question ; Échap et « Non » rendent le focus au bouton ; sans JavaScript par `?supprimer` | unitaire + e2e (QA : contre-épreuve, focus retiré) |
| T035-07 | retour à P7 (CA5) | `?supprime=1`, message `role="status"` focalisé ; nombres recalculés ; sans témoin, pas de message | e2e |
| T035-08 | témoin `rdv_client_deleted` | HttpOnly, `Path=/pro/clients`, SameSite=Lax, 60 s, nom jamais dans l'adresse ; nom en lettres arabes rendu intact | unitaire + e2e (QA) |
| T035-09 | hors ligne | erreur dans l'encadré resté ouvert ; au retour du réseau, « Oui » supprime | e2e |
| T035-10 | fiche neuve (CA6) | même numéro qui réserve de nouveau → nouvelle fiche sans historique | intégration |
| T035-11 | textes, langues, disposition | textes exacts fr/ar ; RTL ; axe dans les trois thèmes, encadré ouvert ; 320 px et 200 % : aucun débordement **et aucun mot coupé** | e2e + captures (QA : `brokenWords`, coupure admise après un trait d'union ; contre-épreuve, correction retirée) |
| T035-12 | lignes de rendez-vous de P8 à 320 px et 200 % (BUG-018) | « À venir » et historique compris dans le test 320 px du 035 ; fr et ar : chaque morceau des lignes (jour, plage, étiquettes, mode) dans la zone de texte de la ligne (hors marge intérieure) ; plage à la ligne autour du tiret, jamais dans une heure ; aucun mot coupé ; au-dessus de 21 em, plage d'un bloc | e2e (QA du 18/12/2026 : contre-épreuve, classes `@max-[21em]` retirées → 6 échecs sur téléphone chromium et webkit, fr et ar, et test 320 px du 035 en fr) |
| T048-01 | nombres revérifiés au « Oui » (ticket 048, CA1, CA2) | le nombre « à venir » affiché part avec « Oui » ; recompté **sous le verrou** des réservations, même transaction ; s'il a **augmenté** : rien d'effacé (fiche, rendez-vous, rappels), `UpcomingAppointmentsChangedError`, fiche réaffichée `?supprimer&verifier=1`, nouveaux nombres, ligne `deleteConfirm.changed` en tête (`role="alert"`, focalisée) ; « Oui » de nouveau supprime | intégration + e2e fr/ar (QA : contre-épreuves verrou pris après le recomptage, comparaison neutralisée, focus retiré) |
| T048-02 | baisse ou rendez-vous passé/annulé ajouté (CA4) | un rendez-vous annulé ou commencé entre-temps, ou un passé/annulé ajouté : la suppression se fait ; double envoi : un seul effet ; cloisonnement intact | intégration + e2e |
| T048-03 | sans JavaScript (CA3) | même redirection, nouveaux nombres et ligne affichés, second « Oui » supprime | e2e |
| T048-04 | ligne lue une fois | `?verifier=1` retiré de l'adresse (`replaceState`) ; « Non » puis rouvrir, ou recharger : plus de ligne | unitaire + e2e |
| T048-05 | nombre envoyé par le navigateur | non entier, négatif, chaîne, infini → 0 (le plus prudent) ; un nombre trop grand ne fait que lever le garde-fou pour le professionnel lui-même (sa propre donnée, il est connecté) : sans enjeu de sécurité | unitaire + lecture |
| T048-06 | disposition | 320 px et 200 % fr/ar : rien ne déborde, aucun mot coupé (icône masquée sous 20 em) | e2e + captures (QA : contre-épreuve, classes retirées → fr échoue) |

Non couvert : appareil réel (Android, appli, police système, mode sombre forcé) ; visio en cours au moment de la suppression (lu dans le code) ; arabe non relu par un locuteur natif.

### 7.34 Écran P11 « Votre compte », nom et métier (ticket 034) — décisions 20.3, 50 ; architecture 5.5, 7.2 ; maquette `p11-votre-compte.md`
Fichiers : `apps/web/src/pro-account/account-flow.test.ts`, `apps/web/src/pro-account/account-services.int.test.ts`, `packages/db/src/professional-scope.int.test.ts` (`updateProfile`), `apps/web/src/pro-settings/settings-flow.test.ts`, `e2e/tests/votre-compte.spec.ts` (4 projets), `e2e/tests/captures-034.spec.ts` (captures, hors CI) ; ordres du clavier mis à jour dans `reglages`, `agenda-jour`, `agenda-mois`, `votre-lien` (le nom en bas du menu de côté devient un arrêt).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T034-01 | écran (CA1) | onglet, `h1`, phrase, champs de P2 préremplis (`dir="auto"`), encadré du lien toujours visible (`bdi dir="ltr"`), carte « Pour vous connecter » en lecture seule (`dl`, adresse et numéro `dir="ltr"`, aucun champ ni bouton), un seul bouton ; téléphone : flèche de retour, pas de menu du bas ; ordinateur : « Réglages » `aria-current` ; fr et ar | e2e |
| T034-02 | entrées | ligne « Votre compte » de P9 (« {nom} · {métier} » ou le nom seul) ; nom en bas du menu de côté, lu « {nom}, votre compte » | e2e (QA : contre-épreuve, fin du nom lu retirée → échec fr et ar) |
| T034-03 | lien inchangé, effets (CA2, CA3) | `slug` inchangé ; `/{slug}` et `og:title` portent le nouveau nom ; champs ajoutés au formulaire (`slug`, `theme`, `locale`, `id`, `userId`, `professionalId` de B) sans effet | intégration + e2e (QA : contre-épreuve, `professionalId` lu du formulaire → échec) |
| T034-04 | cloisonnement (CA4) | A ne modifie que lui ; B intact | intégration + e2e |
| T034-05 | validation (CA5) | nom vide / trop court / trop long, métier trop long : messages de P2, focus, `aria-invalid`, aucune requête ; **refait par le serveur** (sans JavaScript, nom vide refusé) ; champ bloqué à 60, compteur | unitaire + e2e (QA : contre-épreuve, validation du serveur retirée → échec) |
| T034-06 | sans changement | retour à `/pro/reglages` sans message, rien d'écrit (aux espaces près) | unitaire + e2e (QA : contre-épreuve, écriture forcée → échec) |
| T034-07 | envoi | changement → `?enregistre=compte`, message `role="status"` focalisé ; échec de la base → `saveFailed`, saisie gardée, journal sans le nom ; hors ligne → encadré, rien ne part ; double envoi → une seule requête, « Enregistrement… », champs en lecture seule ; sans JavaScript | unitaire + intégration + e2e |
| T034-08 | CSRF | envoi rejoué avec une autre origine (`Origin`) → refusé (erreur), rien d'écrit ; le même envoi depuis le site → 303 | e2e (QA) |
| T034-09 | accessibilité, disposition | axe sans violation bloquante, 3 thèmes × fr/ar ; 320 px et police 200 % sans défilement de côté (fr, ar) ; 200 % sur ordinateur | e2e + captures |
| T034-10 | garde | sans session, `/pro/reglages/compte` → P1 | e2e |

Non couvert : appareil réel (Android, appli, police système, mode sombre forcé) ; lecteur d'écran réel ; échec de la base en e2e (unitaire et intégration seulement) ; rappels WhatsApp réels avec le nouveau nom (lecture du code : `reminder-dispatch.ts` lit `displayName` à l'envoi) ; arabe non relu par un locuteur natif.

### 7.35 Écran P10 « Thème » et ligne « Thème » de P9 (ticket 032-z) — décisions 19, 21, 50 ; ADR 007 ; architecture 7.2 ; maquette `p10-theme.md`
Fichiers : `apps/web/src/pro-theme/theme-flow.test.ts`, `apps/web/src/pro-theme/theme-services.int.test.ts`, `apps/web/src/styles/themes/theme-tokens.test.ts` (sélecteur de `<html>` sans les aperçus), `apps/web/src/theme-scope-placement.test.ts` (`ThemePreviewScope` sans `theme-color`), `e2e/tests/menu-theme.spec.ts` (4 projets), `e2e/tests/captures-032z.spec.ts` (captures, hors CI) ; non-régression : `themes.spec`, `theme-du-professionnel.spec`, `presentation.spec`, `pro-connexion.spec`, `elements-de-base.spec`, `apercu-du-lien.spec`, `reglages.spec` (ordre du clavier).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T032z-01 | écran (CA1) | ligne « Thème » de P9 (« Thème {nom du thème} ») → P10 ; onglet, `h1`, phrase ; groupe radio « Thèmes disponibles », 3 cartes (nom, description lue à part, « Thème actuel ») ; miniatures `aria-hidden` dans leur thème ; grand aperçu `role="img"` sur ordinateur ; « C'est votre thème actuel. » sans bouton ; fr et ar | e2e |
| T032z-02 | cocher / quitter | cocher : seul l'aperçu change, bouton visible, espace et base inchangés ; quitter sans appliquer : rien d'enregistré | e2e |
| T032z-03 | appliquer (CA3) | `data-theme`, fond de `<html>` et `theme-color` changent sans rechargement ; message `role="status"` focalisé ; P9 et `/{slug}` dans le nouveau thème ; adresse de l'image d'aperçu du lien changée et servie | e2e (QA : image d'aperçu) |
| T032z-04 | cloisonnement, valeur (CA2, CA4) | seul le thème de A change ; B, plages, rendez-vous, clients, lien intacts ; valeur hors liste (`BRAND`, absente) refusée | unitaire + intégration + e2e (QA : contre-épreuve, refus retiré → 2 échecs) |
| T032z-05 | garde-fous du serveur | envoi rejoué avec une autre origine ou sans session → rien d'écrit ; le même envoi du site, avec la session → écrit ; session perdue dans la page → P1, sans erreur | e2e (QA) |
| T032z-06 | envoi | double appui → une requête, « Application du thème… », `aria-busy` ; hors ligne → encadré, rien ne part, choix gardé ; réponse perdue → `proTheme.error` focalisé, choix gardé, second essai passe | e2e (QA : double appui ; contre-épreuve, état de chargement retiré → échec) |
| T032z-07 | aperçus sans effet sur la page | un aperçu ne change ni le fond de `<html>` ni la barre (un seul jeu hors aperçus) | unitaire + e2e (QA : contre-épreuve, `:not(:where([data-theme-preview]))` retiré d'`ink.css` → fond blanc au lieu d'Argile, échec) |
| T032z-08 | accessibilité, disposition | axe 3 thèmes × fr/ar, à l'arrivée et carte cochée ; clavier Tab / flèches / Tab / Entrée (Chromium) ; 320 px et 200 % fr/ar ; 200 % sur ordinateur ; nom et métier très longs | e2e + captures |
| T050-01 | message de réussite effacé (ticket 050) | après « Appliquer », cocher une autre carte retire `proTheme.applied` (bouton « Appliquer ce thème » seul) ; recocher le thème actuel ne le fait pas revenir, « C'est votre thème actuel. » ; focus gardé sur le bouton radio (au clavier, Espace), plus aucun `role="status"` ; fr et ar, 4 projets | e2e (QA : contre-épreuves, condition d'effacement retirée → 8 échecs sur la ligne CA1 ; message rendu dès que le choix est le thème actuel → 8 échecs sur la ligne CA2) |

Mesure QA (18/12/2026, Chromium) : polices de P10 en arabe 9 fichiers, 177 Ko (Plex Sans Arabic en 400 et 600) ; en français 4 fichiers, 68 Ko. `themes.md` 7.6 prévoit seulement le poids 600 des deux autres familles. Sans JavaScript, P10 s'affiche mais ne permet pas d'appliquer (aucun bouton).

Non couvert : appareil réel (Android, appli, police système, mode sombre forcé) ; lecteur d'écran réel ; clavier dans Safari (focus des boutons radio par Tab désactivé par le système) ; arabe non relu par un locuteur natif.

### 7.36 Message prérempli de P4 dans la langue du compte (ticket 045) — réserve R1 de la recette PO du ticket 020
Fichiers : `e2e/tests/votre-lien.spec.ts` (bloc « P4 : message dans la langue du compte », 4 projets), `e2e/tests/captures-045.spec.ts` (captures, hors CI) ; `createProfessionalProfile` accepte la langue du compte.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T045-01 | message dans la langue du compte (CA1) | interface ar / compte fr et l'inverse : `text` du lien `wa.me` = `proLink.shareMessage` dans `Professional.locale` ; même texte dans « Message préparé » et dans « Partager autrement » (téléphone) | e2e (QA : contre-épreuve, traduction dans la langue de l'interface → échec des 8 cas) |
| T045-02 | écran dans la langue de l'interface (CA2) | `html[lang]`, titre, phrase, « Copier le lien » dans la langue du cookie | e2e |
| T045-03 | sens d'écriture | message préparé dans `q > bdi[lang][dir]` (rtl pour l'arabe), lien en `bdi dir="ltr"`, guillemets de l'interface | e2e (QA : contre-épreuve, `lang`/`dir` retirés → échec) + captures |
| T045-04 | aperçu du lien (CA3) | `og:locale` de `/{slug}` (agent WhatsApp) dans la langue du compte, comme le message | e2e |
| T045-05 | encodage | lien `wa.me` : arabe en UTF-8 encodé, espaces en `%20` (jamais `+`), `:` et `/` du lien encodés | vérifié par la QA (sonde temporaire) ; `whatsAppShareUrl` (`encodeURIComponent`) inchangé |

Non couvert : appareil réel ; ouverture réelle de WhatsApp. Police d'un message arabe dans une interface française (sonde QA, Chromium) : Cairo (Argile) et Readex Pro (Nuit et safran) affichent l'arabe ; Encre retombe sur la police du système (IBM Plex Sans n'a pas de lettres arabes).

### 7.37 Garde-fous des aperçus de thème (ticket 051) — ADR 007, complément du 2026-12-18 ; avis de l'architecte sur le 032-z
Fichier : `apps/web/src/theme-preview-placement.test.ts` (unitaire, lit les fichiers de `apps/web/src`).

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T051-01 | aperçu réservé à P10 (CA1) | `ThemePreviewScope`, `data-theme-preview` ou un import de `theme-preview-scope` hors de `reglages/theme/`, du composant et des tests → échec qui nomme le fichier ; P10 s'en sert bien | unitaire (QA : contre-épreuve, attribut ajouté à `components/theme-scope.tsx` → échec) |
| T051-02 | fond de page sans les aperçus (CA2) | tout sélecteur `:root:has([data-theme…])` d'un `.css` porte `:not(:where([data-theme-preview]))` dans le même `:has` ; `:not` sans `:where` refusé ; les quatre jeux ont leur règle | unitaire (QA : contre-épreuve, `:where` retiré d'`ink.css` → 2 échecs) |

Non couvert (vérifié par la QA) : `html:has(…)`, `:root:has(> … [data-theme])`, `:root:has(div[data-theme])` ; règles hors `.css` (classes Tailwind arbitraires, `<style>`).

### 7.38 Nom et métier qui passent à la ligne sur P2 et P11 (ticket 049) — accessibilité « courant » ; réserve de la recette PO du 034
Fichiers : `apps/web/src/components/ui/single-line.test.ts` (unitaire), `e2e/tests/votre-profil.spec.ts` et `e2e/tests/votre-compte.spec.ts` (blocs « ticket 049 », 4 projets), `e2e/tests/helpers/wrapping-field.ts`, `e2e/tests/captures-049.spec.ts` (captures, hors CI). Composant : `WrappingTextField` (zone de texte d'une ligne qui grandit) ; `TextField` partage le cadre `FieldFrame`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T049-01 | lecture en entier (CA1) | 320 px, police 200 %, fr et ar, nom de 60 et métier de 80 caractères : plusieurs lignes, rien de caché dans le champ, pas de défilement de côté ; P2 et P11 | e2e (QA : contre-épreuve, `field-sizing` et repli retirés → 4 échecs) |
| T049-02 | taille normale (CA4) | une ligne, 52 px (même hauteur que le numéro sur P2), `dir="auto"`, `aria-multiline="false"` | e2e |
| T049-03 | Entrée (CA2) | Entrée envoie (P2 → P3, P11 → Réglages) ; avec un nom trop court : rien ne part, erreur reliée (`aria-describedby`), focus, valeur inchangée sans retour à la ligne ; Maj+Entrée non plus | e2e (QA : contre-épreuve, `requestSubmit` retiré → 3 échecs) |
| T049-04 | collage (CA2) | « \r\n », « \n », « \r », U+2028, U+2029 → une espace, curseur gardé ; enregistré | unitaire + e2e (QA : contre-épreuve, remplacement retiré → échec) |
| T049-05 | sans JavaScript | un retour à la ligne tapé dans le nom est enregistré comme une espace (serveur) | e2e (QA) |
| T049-06 | repli sans `field-sizing` | hauteur ajustée par le script : 1 ligne à 52 px, 2 lignes au nom long, 5 lignes à 320 px / 200 %, rien de caché | vérifié à la main par la QA (Chromium et WebKit, `CSS.supports` forcé à faux) |
| T049-07 | non-régression de `TextField` | P1 (connexion), C2 (réservation), « Éléments de base » : suites e2e vertes | e2e |

Non couvert : lecteur d'écran réel (Chromium expose bien `multiline: false` ; WebKit/VoiceOver et TalkBack non vérifiés) ; appareil réel (Android, police système) ; repli sans `field-sizing` quand seule la police change sans changement de largeur.

### 7.39 Indicateur de chargement de l'espace du professionnel (ticket 046) — ENF simplicité, réseau mobile faible ; réserve de la recette PO du 019 ; maquette `indicateur-de-chargement.md` (direction A)
Fichiers : `apps/web/src/navigation/navigation-progress-store.test.ts` (unitaire, 15 cas, faux minuteurs), `e2e/tests/indicateur-de-chargement.spec.ts` (4 projets ; bloc « cas limites (QA 046) » ajouté par la QA), `e2e/tests/captures-046.spec.ts` (captures, hors CI). Réseau lent simulé par `page.route` : les requêtes RSC de navigation (en-tête `rsc: 1`, hors préchargement) sont retenues avant de partir au serveur. Règle de code : dans l'espace du professionnel, tout lien de Next.js passe par `ProgressLink` (aucun import de `next/link` ailleurs, vérifié par la QA le 2026-12-18) ; depuis le ticket 052, une règle de lint (`no-restricted-imports`, `eslint.config.mjs`) refuse `next/link` dans `apps/web/src/app/(app)/pro/(espace)/`, sous-dossiers compris.

| ID | Cas | Données / conditions | Type |
|---|---|---|---|
| T046-01 | apparition (CA1) | P5 → P7 par le menu, fr : barre entre 100 et 200 ms (mesurée dans la page), 4 px, toute la largeur, en haut, couleurs `--color-primary` / `--color-primary-soft`, `aria-hidden`, rien de focalisable ; titre et sa position inchangés ; axe pendant l'attente | e2e |
| T046-02 | annonce (CA1) | zone `role="status"` unique, vide au repos, « Chargement… » / « جارٍ التحميل… » après 1 s, vidée à l'arrivée | unitaire + e2e |
| T046-03 | sens de lecture | trait parti de la gauche en fr, de la droite en ar (animation figée à 300 ms) | e2e |
| T046-04 | second appui (CA3) | même ligne 3 fois (clic, clic, Entrée) → une seule requête ; autre ligne pendant l'attente → la dernière s'affiche | unitaire + e2e (QA : contre-épreuve, garde « même lien » retirée → 3 requêtes, échec) |
| T046-05 | lien arrêté par un script | « Supprimer ce client » : jamais de barre, l'encadré se rouvre | e2e |
| T046-06 | pas de squelette (CA2) | « Voir plus » garde les 50 lignes puis 60 ; recherche sans barre ; fiche introuvable en 404 | e2e |
| T046-07 | barre jamais bloquée | « retour » du navigateur, coupure du réseau (`common.offline`), erreur 500 du serveur (QA), lien vers l'écran affiché : pas de barre (QA) | e2e (QA : contre-épreuve, règle « même écran » retirée → barre bloquée, échec) |
| T046-08 | position fixe (QA) | « Voir plus » en bas d'une liste de 60, page défilée : barre toujours à y = 0 | e2e (QA : contre-épreuve, `fixed` → `absolute` → échec) |
| T046-09 | rechargement complet | ligne de P5 → P6 : barre et annonce sur l'agenda pendant le chargement | e2e |
| T046-10 | période de l'agenda | barre puis départ, annonce vidée | e2e |
| T046-11 | mouvement réduit | barre pleine, immobile, aucune animation | e2e |
| T046-12 | sans JavaScript (CA4) | aucune barre dans le HTML, menu utilisable | e2e |
| T046-13 | 320 px, police 200 % | fr et ar, trois thèmes : « Menu » se referme, barre de 4 px, rien de coupé, axe | e2e |
| T046-14 | pas de fuite (QA) | page de présentation et page publique du professionnel : ni barre ni zone d'annonce | e2e |
| T046-15 | contrastes | trait sur rail : Argile 5,1:1, Nuit et safran 7,9:1, Encre 16,3:1 ; sur blanc 6,3 / 9,3 / 18,0 (seuil 3:1) | calcul QA |
| T052-01 | règle de lint (ticket 052) | import ou réexport de `next/link` dans `(espace)/` et `(espace)/(menu)/` : `pnpm lint` en échec, message citant `ProgressLink` ; `progress-link.tsx` et pages hors espace non concernés ; `livekit-server-sdk` et `web-push` toujours interdits dans l'espace (configuration effective comparée avant/après sur 10 fichiers) | lint (QA : contre-épreuve) |

Non couvert : essai sur le téléphone Android du porteur en 3G (CA5), appli Android, plein soleil, assombrissement forcé par le téléphone, TalkBack/VoiceOver réels ; lien `<a>` ordinaire qui ne quitte pas la page (téléchargement, arrêt par l'utilisateur) : aucun dans l'espace aujourd'hui.

### 7.40 Supprimer son compte de professionnel (ticket 036) — décisions 20.3, 50, 51 ; S-059, S-060 ; architecture 5.5, 9.3 ; maquettes `p11-votre-compte.md`, `suppression-compte.md`
Fichiers : `packages/domain/src/professional/account-deletion.test.ts` (échéance de l'effacement, « dans moins d'une heure »), `packages/db/src/account-deletion.int.test.ts` (base jetable propre au fichier ; deux temps, cascade, cloisonnement, CA5), `apps/jobs/src/erase-deleted-accounts.int.test.ts` et `scheduled-pass.test.ts` (tâche planifiée, horloge simulée, journal), `apps/web/src/pro-account/delete-account-flow.test.ts`, `apps/web/src/auth/auth.int.test.ts` (connexion refusée), `e2e/tests/supprimer-son-compte.spec.ts` (4 projets + projets « affichages éteints »), `e2e/tests/captures-036.spec.ts` (captures, hors CI).

| ID | Cas | Données / conditions | Type |
|---|---|---|---|
| T036-01 | encadré (CA1) | lignes `upcoming` (+ `soon`) ou `noUpcoming`, `message` ou `noMessage` selon `REMINDERS_VISIBLE`, `erase` avec 0, 1, n clients, `final` ; jamais en un clic ; « Non » et Échap rendent le focus | unitaire + e2e |
| T036-02 | premier temps (CA2) | une transaction : demande posée, rendez-vous non commencés annulés (rappels `SKIPPED`, message planifié dans la langue du rendez-vous), rendez-vous commencé non annulé, sessions et abonnements supprimés ; 50 rendez-vous | intégration |
| T036-03 | double envoi (CA7) | deux appels successifs et deux simultanés : un seul effet ; hors ligne : rien ne part, puis un seul effet | intégration + e2e |
| T036-04 | réservation concurrente | C2 ouverte avant la demande : réservation refusée après (même verrou que BUG-004) | intégration (QA : contre-épreuve, contrôle retiré → échec) |
| T036-05 | pendant la suppression (CA3) | `/{slug}` introuvable, liens personnels expirés, garde de `/pro/…` qui ferme une session restante, API 401 | intégration + e2e |
| T036-06 | connexion refusée (CA3) | code faux : erreur habituelle (rien n'est révélé) ; code juste : encadré `deletionInProgress`, aucune session | intégration (QA : contre-épreuve, crochet neutralisé → échec) |
| T036-07 | second temps (CA4) | attend le message `PLANNED`, efface dès qu'il est envoyé, échoué ou sauté ; délai forcé à 55 min ; codes de connexion de l'adresse effacés, pas ceux d'une adresse voisine | domaine + intégration (QA : contre-épreuve, délai forcé à 65 min → test domaine en échec) |
| T036-08 | cloisonnement | un autre professionnel intact ; fiche d'un autre pro reliée au compte : reste, `userId` vide ; **compte client** relié à une fiche du pro effacé : reste, avec sa session et ses fiches ailleurs (QA) | intégration (QA : contre-épreuve, effacement étendu aux comptes clients → échec) |
| T036-09 | CA5 | même adresse et même numéro : compte neuf, sans donnée | intégration + e2e |
| T036-10 | journal (CA8) | ni adresse, ni numéro, ni nom, ni identifiant ; échec de l'effacement journalisé sans donnée, la purge passe quand même | intégration + unitaire |
| T036-11 | page publique (CA6) | `/suppression-compte` et `/ar/…` sans session, identité du produit, quatre blocs, contact `CONTACT_EMAIL` (phrase omise sinon), 7 jours, ligne du message seulement si WhatsApp branché | e2e |
| T036-12 | sans JavaScript | `?supprimer` ouvre l'encadré, « Oui » supprime, « Non » revient | e2e |
| T036-13 | petit écran | téléphone : barre « Enregistrer » cachée encadré ouvert ; 320 px à 200 % sans défilement de côté ; axe dans les trois thèmes, fr et ar | e2e (QA : contre-épreuve, classe retirée → échec) |
| T036-14 | plus aucun rappel pendant l'effacement (ticket 054, CA1) | dans la transaction de la demande : tous les `DAY_BEFORE`/`HOUR_BEFORE` encore `PLANNED` du pro passent à `SKIPPED`, y compris d'un rendez-vous commencé (non annulé) ; les `CANCELLED_BY_PROFESSIONAL` restent `PLANNED` ; le rappel d'un autre pro reste `PLANNED` | intégration (QA : contre-épreuve, filtre `professionalId` retiré → échec) |
| T036-15 | filet de la tâche des rappels (ticket 054, CA2, CA3) | `deletionRequestedAt` posé sans passer par la demande : rappel en retard `SKIPPED`, rien ne part ; après la demande, seul `annulation_par_le_professionnel` part ; domaine : rappels sautés (`ACCOUNT_DELETION_REQUESTED`), message d'annulation envoyé | domaine + intégration (QA : contre-épreuves, filet neutralisé → échec ; filet étendu au message d'annulation → échec) |

Non couvert : téléphone Android du porteur et appli Android ; effacement réel en recette (service `cron` encore en commentaire dans `render.yaml`) ; TalkBack/VoiceOver réels ; relecture native de l'arabe.

### 7.41 Icônes du site (ticket 053) — identité du produit (décisions 22 et 29), `docs/design/logo.md`
Fichiers : `apps/web/src/app-icons.test.ts` (unitaire, 5 cas), `e2e/tests/icones-du-site.spec.ts` (4 projets), `e2e/tests/captures-053.spec.ts` (captures, hors CI, `CAPTURES_DIR`). Les icônes sont des fichiers statiques de `apps/web/src/app/` (conventions de Next.js), refaits par `node scripts/build-icons.mjs` depuis `apps/web` ; le script doit redonner des fichiers identiques (vérifié par la QA le 2026-12-18 : `git status` vide après exécution).

| ID | Cas | Données / conditions | Type |
|---|---|---|---|
| T053-01 | adresses servies (CA3, CA5) | `/icon.svg` `image/svg+xml`, `/favicon.ico` `image/x-icon` (2 images), `/apple-icon.png` `image/png` 180 × 180 ; statiques au build, avant `[slug]`, sans base | e2e + build |
| T053-02 | déclaration sur chaque page (CA1, CA2) | `link rel=icon` = `/favicon.ico` et `/icon.svg`, `apple-touch-icon` = `/apple-icon.png` : présentation, connexion, page publique (Nuit et safran), rendez-vous du client, « introuvable », en fr et en ar | e2e (QA : contre-épreuve, `apple-icon.png` retiré → 5 tests en échec) |
| T053-03 | même icône quel que soit le thème (CA4) | `/pro`, `/pro/clients`, `/pro/reglages` en Argile et en Encre ; couleurs écrites, ni `var(` ni `currentColor` | e2e + unitaire |
| T053-04 | dessin conforme au script | `icon.svg` = `iconSvg(tab32)` ; trait et point plus gros que le symbole aux petites tailles | unitaire (QA : contre-épreuve, trait 7 → 5 → échec) |
| T053-05 | `.ico` | 16 et 32 px, PNG de la bonne taille ; assemblage de `packIco` | unitaire |
| T053-06 | écran d'accueil d'iPhone (CA2) | 180 × 180, opaque (alpha 255 partout, PNG décodé par la QA) ; **depuis le ticket 023** (planche 2c validée, décision 52) : fond crème `#F6F1E9`, trait prune (avant : fond `#5B2A63`, trait crème) | unitaire + contrôle QA |
| T053-07 | adresse sondée par Safari | `/apple-touch-icon.png` reste « introuvable » (404, identité du produit), refusée par la forme sans base | e2e (`adresse-inconnue.spec.ts`) |

Non couvert : vrai onglet de navigateur (captures à barre reconstituée), ordinateur du porteur, onglet sombre, écran d'accueil d'un iPhone réel ; lisibilité à 16 px (risque « cible » de logo.md) à juger à l'œil.

### 7.42 Site installable, service worker sans cache, page « hors ligne » (ticket 023) — périmètre point 7 ; ADR 009 ; architecture 5.3, 7 ; maquette `site-installable.md` (décision 52)
Fichiers : `apps/web/src/installable/*.test.ts(x)` (manifeste, service worker exécuté dans un faux environnement, page hors ligne, inscription), `apps/web/src/styles/themes/offline-page-colors.test.ts`, `apps/web/src/app-icons.test.ts` (icônes du manifeste), `e2e/tests/site-installable.spec.ts` (4 projets ; service worker vérifié sous Chromium seulement), `e2e/tests/captures-023.spec.ts` (captures, hors CI). **Le service worker est bloqué dans tout le reste de la suite** (`serviceWorkers: "block"` de `playwright.config.ts`) : seuls les tests de `site-installable.spec.ts` le voient. Sous service worker, Playwright ne voit pas le `Set-Cookie` d'une navigation relayée : lire le cookie gardé (`context.cookies()`), pas l'en-tête.

| ID | Cas | Données / conditions | Type |
|---|---|---|---|
| T023-01 | manifeste (CA1, CA4) | `/manifest.webmanifest` `application/manifest+json` : `id`/`start_url` `/pro`, `scope` `/`, `standalone`, nom, description, couleurs `#f6f1e9`, icônes 192/512 `any`, 512 `maskable` et `monochrome` servies à la bonne taille, pas de `prefer_related_applications` | unitaire + e2e |
| T023-02 | pages reliées (CA1) | un seul `rel="manifest"` et `apple-mobile-web-app-title` « Rendo » sur `/`, `/ar`, P1, `/pro`, `/pro/clients`, `/pro/lien`, `/pro/reglages` ; aucun sur C1, C4, `/confidentialite`, `/suppression-compte` (fr, ar), `/hors-ligne`, « introuvable » ; `/pro/compte-supprime` non relié (page commune) | e2e (QA : contre-épreuve, manifeste ajouté à la mise en page `(app)` → échec) |
| T023-03 | aucun cache (CA2) | le code de `/sw.js` ne cite ni `caches`, ni `indexedDB`, ni `localStorage` ; `caches.keys()` vide après navigations et coupure | unitaire + e2e (QA : contre-épreuve, `caches.open` ajouté → échec) |
| T023-04 | erreurs du serveur transmises (CA2) | 404, 500, 502 et 503 passent telles quelles (pas la page hors ligne) ; vraie 404 sous service worker : « introuvable », statut 404 | unitaire + e2e (QA : contre-épreuve, `!response.ok` → page hors ligne → échec) |
| T023-05 | seulement les navigations `GET` | requêtes `cors`, `no-cors`, navigation `POST` : non touchées ; préchargement utilisé sans seconde requête | unitaire |
| T023-06 | mise à jour sans blocage (CA2) | `skipWaiting`, préchargement, `clients.claim` ; aucun `clients.matchAll` ni `navigate()` | unitaire |
| T023-07 | parcours principaux sous service worker (ajout QA) | connexion par code, espace `/pro`, session glissante (cookie prolongé à 60 jours, lu dans le navigateur) ; réservation C1 → C2 → C3 enregistrée | e2e Chromium (QA : contre-épreuve, `fetch(url, { credentials: "omit" })` → connexion en échec) |
| T023-08 | coupure réseau (CA2, CA5) | `/pro` hors ligne (`navigator.onLine` faux ; site injoignable : partie 7.85) : page hors ligne (503) à la même adresse, `brand`, h1 fr, h2 ar ; « Réessayer » : « Nouvel essai… », encadré gris dans le `status` du bloc, focus gardé, pas de rechargement ; retour du réseau : la page s'ouvre seule | e2e Chromium |
| T023-09 | « Réessayer » avec réseau | rechargement à la même adresse, encadré vide | e2e |
| T023-10 | page `/hors-ligne`, `navigator.onLine` simulé faux (sinon textes « injoignable », partie 7.85) | 200, `noindex` (balise et en-tête), titre bilingue, textes exacts, 2 boutons, 0 lien, 2 `status`, axe, ordre du clavier fr → ar | e2e |
| T023-11 | 320 px à 200 %, ordinateur | rien de coupé, dessin masqué, boutons ≥ 48 px ; côte à côte au-delà de 56 em | e2e |
| T023-12 | budget de C1 (CA3) | JavaScript et affichage principal de C1 et de la présentation dans leurs budgets avec l'inscription | e2e (`choisir-un-creneau`, `presentation`) |
| T023-13 | icônes reproductibles | `node scripts/build-icons.mjs` redonne des fichiers identiques (QA 19/12 : `git status` vide) | contrôle QA |

Non couvert : WebKit (service worker non vérifié par Playwright : iPhone à la main), installation réelle sur le téléphone du porteur, onglet « Application » de Chrome, appli Android (025), mode sombre forcé et police système au maximum sur un vrai téléphone.

### 7.43 Page « Confidentialité » (ticket 037) — décision 20.2 ; S-014, S-015 ; architecture 7.0, 9 ; avis de l'architecte du 2026-12-19 (partie 1) ; maquette `confidentialite.md`
Fichiers : `apps/web/src/server/privacy-settings.test.ts` (réglages et garde de production), `apps/web/src/privacy/privacy-links.test.ts`, `privacy-texts.test.ts`, `apps/web/src/seo/site.test.ts` (plan du site), `packages/db/src/login-code-purge.int.test.ts`, `apps/jobs/src/daily-purge.test.ts`, `tests/privacy-settings-not-in-repo.test.ts`, `tests/privacy-cookies-listed.test.ts` (QA), `e2e/tests/confidentialite.spec.ts` (4 projets), `e2e/tests/captures-037.spec.ts` (captures, hors CI). Contrôle QA : textes fr et ar comparés clé par clé à la fiche (script de la passe QA, 190 valeurs ; seuls écarts : ceux notés dans la réalisation).

| ID | Cas | Données / conditions | Type |
|---|---|---|---|
| T037-01 | page servie (CA1) | `/confidentialite` et `/ar/confidentialite` sans session, HTML, `lang`/`dir`, identité du produit (aussi pour un pro connecté), sept `h2` aux ancres de la maquette, aucun bouton dans `main` | e2e |
| T037-02 | réglages (CA2) | nom et contact fictifs affichés ; `CNDP_RECEIPT` vide → ligne absente ; invalide → `null` et un seul avertissement sans la valeur ; aucune valeur par défaut | unitaire + e2e |
| T037-03 | garde de production | `SEARCH_INDEXING=1` sans nom ou sans contact → `next build` s'arrête (message nommant le réglage, sans valeur) ; sans `SEARCH_INDEXING` (recette, poste) → aucune erreur | unitaire (QA : contre-épreuve, marqueur `"1"` → `"2"` → 3 tests en échec) + essai QA de `next build` |
| T037-04 | réglages hors du dépôt | `.env.example` vide, `render.yaml` `sync: false`, e2e fictifs seulement | unitaire |
| T037-05 | `?depuis=reglages` | seule cette valeur montre « Retour aux réglages » (lien fixe `/pro/reglages`) ; une adresse dans le paramètre est ignorée ; canonique sans paramètre | e2e |
| T037-06 | liens (CA3) | présentation, `/suppression-compte`, P1, C1, C2 (avant « Réserver »), P9 (langue du pro, avec retour) ; « précédent » depuis C2 garde la saisie | e2e (QA : contre-épreuve, lien de C2 vers `/` → 2 tests en échec) |
| T037-07 | indexation (CA5) | `noindex` hors production ; plan du site avec les deux adresses et `hreflang` en production ; date de mise à jour affichée | unitaire + e2e |
| T037-08 | purge des codes | `Verification` échue (passée ou pile à l'instant) effacée, encore valable gardée ; nombre seul au journal | intégration (QA : contre-épreuve, seuil décalé d'une heure → échec) |
| T037-09 | cookies listés | chaque écriture de cookie du site correspond à une ligne de la partie « Cookies » ; aucun `document.cookie` ; une ligne par cookie en fr et en ar | unitaire QA (contre-épreuve, cookie `rdv_espion` ajouté → échec) |
| T037-10 | accessibilité, petit écran | axe sans violation bloquante en fr et ar ; 320 px à 200 % sans défilement de côté ; sommaire : `aria-current`, focus sur le titre choisi | e2e |

Non couvert : téléphone Android du porteur, appli Android, iPhone ; lecteur d'écran réel ; relecture native de l'arabe ; cookies posés par Better Auth lui-même (par exemple le témoin de l'aller-retour Google), hors du code du dépôt.

### 7.44 Appli Android : projet Bubblewrap, lien vérifié, fabrication signée (ticket 025) — périmètre point 7 ; ADR 001, 009 ; architecture 3.1, 12.2 ; maquette `site-installable.md`, partie 2
Fichiers : `apps/web/src/installable/android-asset-links.test.ts`, `apps/web/src/app-icons.test.ts` (écran de démarrage), `tests/android-app.test.ts` (garde-fous sur `apps/android` et `release.yml`, lecture du texte), `e2e/tests/appli-android.spec.ts` (404 sur le premier serveur, fichier sur le deuxième, `@android-linked`). Fabrication réelle : `apps/android/LISEZMOI.md` (atelier Docker, **clé jetable** hors du dépôt, effacée ensuite).

| ID | Cas | Données / conditions | Type |
|---|---|---|---|
| T025-01 | projet de l'appli (CA1) | `ma.rendo.app`, « Rendo », `/pro`, `standalone`, crème partout, notifications déléguées, icônes du ticket 023, `host` fictif, aucun mot de passe | unitaire |
| T025-02 | `enableSiteSettingsShortcut` à `true` | à `false`, l'appli plante au démarrage | unitaire (garde-fou) + essai QA du 19/12 : deux APK fabriqués ; à `false`, `ManageDataLauncherActivity` disparaît du manifeste et l'émulateur Android 16 donne « Component class R.u does not exist » au lancement ; à `true`, pas de plantage |
| T025-03 | empreintes `ANDROID_CERT_SHA256` (CA2) | une ou plusieurs, majuscules, doublons retirés ; trop courte, SHA-1, sans « : », hors hexadécimal écartées ; absent ou invalide → 404 et avertissement **sans la valeur** | unitaire (QA : contre-épreuve, expression permissive → 2 tests en échec) |
| T025-04 | `/.well-known/assetlinks.json` servi (CA2) | 404 sans réglage ; JSON exact sans redirection avec une empreinte fictive | e2e (4 projets) |
| T025-05 | `release.yml` (CA3) | manuel seulement ; actions figées par SHA ; secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD` seuls ; clé effacée `if: always()` ; artefact ≤ 3 jours ; aucun envoi au Play Store ; `contents: read` | unitaire (QA : contre-épreuve, `if: success()` → échec) |
| T025-06 | écran de démarrage | SVG égal au script, tracé du logo, symbole centré, capitales 30 dp, 24 dp d'écart, 5 PNG avec transparence ; icônes existantes inchangées (`node scripts/build-icons.mjs` → `git status` vide) | unitaire + contrôle QA |
| T025-07 | fabrication et secrets | fabrication de bout en bout avec une clé jetable : `.apk`, `.aab`, empreinte ; « Écran de démarrage remplacé » ; mot de passe absent du journal ; clé PKCS12 créée par le Java 23 du poste lisible par le JDK 17 de l'atelier | essai QA (atelier Docker) |

Non couvert : workflow `release.yml` lancé sur GitHub (il faut les secrets du porteur) ; téléphone Android du porteur (CA5, CA6 : plein écran par la vraie vérification, connexion, thèmes, notifications, liens externes, retour arrière, mode avion, police au maximum, TalkBack).

### 7.45 Notifications au professionnel (ticket 024) — décision 17.8 ; ADR 009 ; architecture 5.2, 7.2, 8.3 ; avis de l'architecte du 2026-12-19 (partie 3) ; maquette `notifications.md` ; textes du PO (S-061, S-062)
Fichiers : `packages/integrations/src/push/*.test.ts` (liste blanche, clés de l'appareil, clés VAPID, vrai envoi sans réseau, faux), `packages/i18n/src/push-messages.test.ts`, `apps/web/src/push/*.test.ts`, `apps/web/src/server/push/pro-push-notifier.test.ts`, `apps/web/src/auth/pro-return-path.test.ts`, `apps/web/src/installable/service-worker.test.ts` (gestionnaires `push` et `notificationclick`), `apps/web/src/booking/booking-flow.test.ts`, `packages/db/src/push-subscriptions.int.test.ts`, `e2e/tests/notifications.spec.ts` (4 projets ; autorisation, service worker et abonnement **simulés** dans la page par `helpers/push.ts`, envoi par le faux du serveur, `PUSH_MODE=fake`, clés tirées à chaque lancement), `e2e/tests/captures-024.spec.ts` (captures, hors CI). Contrôle QA : textes fr et ar comparés clé par clé à la fiche (102 valeurs, 0 écart, clés renommées comprises).

| ID | Cas | Données / conditions | Type |
|---|---|---|---|
| T024-01 | interface et faux (CA1) | `web-push` seulement dans `web-push-sender.ts` ; `TTL` 24 h, `urgency: high`, `topic` = rendez-vous sans tirets, 5 s ; 404/410 → `EXPIRED` ; aucune erreur levée | unitaire |
| T024-02 | demande seulement après un geste (CA2) | aucune question au chargement de P9 ni de l'écran ; une question à l'appui sur « Activer » ; hors ligne : rien n'est demandé | e2e |
| T024-03 | états de l'écran (CA2) | désactivées, en attente, activées (+ essai), bloquées (étapes ordinateur, Chrome Android, appli, iPhone), iPhone hors écran d'accueil, navigateur sans notifications, échec, hors ligne ; ligne de P9 avec l'état | e2e |
| T024-04 | abonnement (CA3) | lié au compte connecté ; plusieurs appareils ; **10 au plus** (le plus ancien sort) ; désactiver ou se déconnecter ne retire que pour ce compte ; 404/410 → retiré ; service hors liste blanche refusé | intégration + e2e (QA : contre-épreuve, plafond porté à 11 → échec, après ajout QA de la valeur attendue) |
| T024-05 | déclencheurs (CA4) | réservation nouvelle (pas un double envoi) → « Nouveau rendez-vous » ; « Je confirme » C4 → « Rendez-vous confirmé » ; « J'annule » C4 → « Rendez-vous annulé par le client » ; webhook WhatsApp (`onClientReply`) ; **annulation par le professionnel (P6) → aucune notification** | unitaire + e2e (QA : réservation, annulation C4 en arabe et P6 ajoutées ; contre-épreuves : `onBooked` vidé → échec ; envoi ajouté à l'annulation de P6 → échec) |
| T024-06 | contenu (CA5) | nom tapé, date entière (jamais « aujourd'hui »/« demain »), heure du Maroc sans mention, langue du pro, nom latin isolé en arabe, jamais le numéro ; appui → `/pro/connexion?retour=/pro/rendez-vous/{id}` | unitaire + e2e (date calculée à J+10, plus de date figée) |
| T024-07 | sans frein (CA6) | envoi après la réponse (`after()`), erreurs journalisées sans adresse ni nom ; base injoignable : rien ne remonte | unitaire |
| T024-08 | `?retour=` | seulement `/pro/…` (jamais P1) ; refusés : `//`, `/\`, `https://`, `/..`, caractères de contrôle ou non ASCII, > 300 ; formes encodées (`%2F%2F`, `%5C`, `%2e%2e`) : on reste sur le site ; mise en route non finie → P2 | unitaire + e2e (QA : contre-épreuve, garde-fou contourné → redirection vers un autre site → échec) |
| T024-09 | service worker | toujours une notification ; seules les adresses `/pro/…` suivies ; **aucun cache** (T023-03 inchangé) | unitaire |
| T024-10 | clés VAPID | paire vérifiée, `subject` `https://` ; absentes ou fausses → pas de ligne dans P9, écran introuvable, rien n'est envoyé ; script `vapid:keys` refuse un dossier du dépôt (aussi écrit avec une autre casse sous Windows, correction QA) et n'affiche pas les clés | unitaire + essai QA du script |
| T024-11 | accessibilité, petit écran | axe sans violation bloquante dans les 3 thèmes (désactivées puis activées) ; 320 px à 200 % sans défilement de côté ; **exemple de notification lisible à 320 px et 200 %** (titre en 3 lignes au plus) | e2e (QA : ajouté le 19/12, en échec tant que l'exemple n'est pas corrigé) |

Non couvert : vrai service de notification (Google, Apple…) et notification affichée par le système ; téléphone Android du porteur, appli Android (025), iPhone (CA7) ; lecteur d'écran réel ; relecture native de l'arabe.

### 7.46 Coupure du réseau pendant un envoi, page d'erreur traduite (BUG-011) ; repère de prise en main de C2 (BUG-010) ; C5 sans WebRTC (BUG-016) — réseau mobile faible ; accessibilité « courant »
Fichiers : `apps/web/src/components/send-failure.test.ts`, `apps/web/src/app/(app)/error-page.test.tsx`, `apps/web/src/theme-scope-placement.test.ts` ; e2e « BUG-011 » de `rendez-vous-pro`, `reserver-sans-compte`, `pro-connexion`, `vos-creneaux`, `supprimer-un-client`, `votre-compte` et `reglages` (coupure simulée par `page.route` qui abandonne les POST, navigateur « en ligne ») ; « BUG-010 » et parcours C1 → C2 → C3 de `reserver-sans-compte` ; « … puis l'écran C5 » (`rejoindre-la-visio`) et « … puis C5 dans la fenêtre » (`essai-visio-recette`).

| ID | Cas | Données / conditions | Type |
|---|---|---|---|
| ENV-01 | coupure pendant l'envoi | P1 (demande de code), P3, P6, P8, C2, P11, ligne « Langue » : message d'échec existant du formulaire, saisie gardée, rien d'écrit ; nouvel essai réussi au retour du réseau | e2e (P11 et « Langue » ajoutés par la QA le 19/12/2026) |
| ENV-02 | redirections et « introuvable » | `redirect()` et `notFound()` relancés tels quels, jamais pris pour un échec | unitaire (contre-épreuve QA : sans `unstable_rethrow` → 2 rouges) + e2e (nouvel essai réussi = redirection) |
| ENV-03 | sans JavaScript | formulaires envoyés en HTML ordinaire (action serveur telle quelle avant la prise en main) | e2e « sans JavaScript » existants (C2, P3, P6, P8, P11) |
| ENV-04 | page d'erreur imprévue | fr et ar, vouvoiement, titre focalisé, « Réessayer », identité du produit, aucun détail de l'erreur, onglet traduit | unitaire ; essai QA du 19/12/2026 sur une erreur provoquée (statut 500, Chromium et WebKit, axe sans violation, 320 px à 200 %), non gardé en test |
| ENV-05 | repère `data-hydrated` de C2 | absent avant la prise en main, présent après ; réservation enregistrée (le fuseau ne l'est plus, ticket 058) | e2e (contre-épreuve QA : repère toujours présent → rouge) |
| ENV-06 | C5 selon le navigateur | « Votre visio » si WebRTC et caméra, sinon « Ouvrez ce lien dans Chrome ou Safari » | e2e (contre-épreuve QA : visio toujours refusée → 4 rouges dans Chromium) |

Non couvert : P2 et suppression du compte en coupure (même aide, pas d'e2e propre) ; erreur dans la mise en page racine (`global-error`, non ajouté) ; vrai réseau mobile sur le téléphone du porteur ; relecture native de l'arabe.

### 7.47 Connexion du client par code WhatsApp, écran C6 (ticket 027-a) — décisions 8, 17.7, 34, 35 ; ADR 005 ; architecture 7.1, 9.3 ; avis de l'architecte et du PO du 2026-12-19 ; maquette `c6-compte-client.md`
Fichiers : `apps/web/src/auth-code/whatsapp-code-flow.test.ts` (parcours sans base), `apps/web/src/auth-code/whatsapp-code.int.test.ts` (Better Auth réel, plugin « numéro de téléphone », faux WhatsApp ; bloc « contournements (revue + QA) »), `packages/db/src/client-account.int.test.ts` (rattachement, lecture), `apps/web/src/auth/client-return-path.test.ts`, `apps/web/src/auth/paths.test.ts`, `apps/web/src/server/feature-flags.test.ts`, `packages/domain/src/rate-limit/rate-limit.test.ts`, `e2e/tests/compte-client-connexion.spec.ts` (interrupteur éteint sur le premier serveur ; `@client-account-on` sur le second), `e2e/tests/captures-027a.spec.ts` (captures, hors CI). Code lu par les tests de bout en bout dans le dossier du faux WhatsApp (`FAKE_WHATSAPP_OUTBOX_DIR`). Contrôle QA : textes fr et ar comparés clé par clé à la fiche (94 valeurs, 0 écart).

| ID | Cas | Données / conditions | Type |
|---|---|---|---|
| T027a-01 | code (CA1) | 6 chiffres, 5 minutes, modèle `code_connexion` dans la langue de l'écran, bouton « Copier le code », un `UsageEvent` `WA_AUTH` par code parti | intégration |
| T027a-02 | essais | 3 faux → bloqué ; nouveau code → essais à zéro, l'ancien ne passe plus ; expiré ; **rejoué après usage → refusé, une seule session** ; code d'un numéro refusé pour un autre ; **30 codes faux en parallèle → compteur ≤ 3** | intégration (QA : 4 cas ajoutés) |
| T027a-03 | compte | premier bon code crée le compte (`u-<uuid>@rendo.invalid`, nom vide, numéro prouvé) ; retour → même compte ; numéro seulement déclaré par un pro → jamais son compte | intégration |
| T027a-04 | limites (CA5) | numéro 3 / 15 min et 10 / 24 h ; IP 10 / 15 min et 15 / 24 h (≤ 30 % du plafond, test) ; ordre IP → numéro → part « étranger » → plafond général, **le premier refus arrête la suite** (étranger refusé → plafond général intact) ; plafond général `WA_AUTH_DAILY_CAP` (alerte 80 % et 100 % sans numéro), dont 10 vers l'étranger ; **même numéro sous 5 formes → un seul compteur** ; **20 demandes en parallèle → 3 codes** ; **15 numéros en parallèle depuis une IP → 10 codes** ; Better Auth refuse un numéro non E.164 | unitaire + intégration (QA : 4 cas ajoutés ; contre-épreuve : clé « par numéro » rendue propre à l'IP → 3 échecs) |
| T027a-10 | numéro sous empreinte (ADR 005, complément 3) | après un envoi, aucune ligne de `Verification` ne contient le numéro (E.164, sans « + », national) ; la ligne du code existe sous l'empreinte HMAC ; nouveau code et bon code marchent sous l'empreinte ; empreinte stable, liée au secret, clé réservée, refus sans secret en production | unitaire + intégration (contre-épreuves : réglage `storeIdentifier` retiré → 3 échecs ; clé sans préfixe réservé → 1 échec) |
| T027a-05 | rattachement (CA3) | fiches du numéro chez tous les pros ; fiche créée plus tard reliée ; changement de numéro ; « la preuve l'emporte » ; lecture filtrée par compte **et** numéro prouvé | intégration |
| T027a-06 | cloisonnement (CA4) | compte seulement client : `/pro`, `/pro/profil`, `/pro/reglages` → P1 ; **`/api/pro/agenda` → 401** | e2e (QA : appel d'API ajouté ; contre-épreuve : garde retirée → arrive sur `/pro/profil`, échec) |
| T027a-07 | `?retour=` | seulement `/mes-rendez-vous…` ; refusés : autre site, `//`, `\`, `/..`, **`%2e%2e`** (correction QA), contrôle, non ASCII, > 300 | unitaire (contre-épreuve : contrôle du chemin retiré → 7 échecs) |
| T027a-08 | interrupteur (CA8) | `CLIENT_ACCOUNT_VISIBLE` éteint par défaut → `/connexion` 404 ; l'action le relit | unitaire + e2e |
| T027a-09 | écran (CA2, CA6) | « +212 » écrit, numéro vide, invalide, double appui (un seul code), hors ligne, clavier seul, arabe et numéro étranger, axe aux deux temps, 320 px à 200 % | e2e (4 projets) |

Non couvert : vrai envoi par Meta (027-z) ; téléphone Android du porteur ; lecteur d'écran réel ; relecture native de l'arabe ; code de P1 à 320 px et 200 % : BUG-020, corrigé (test réactivé, voir C-19 bis). Le champ du code de C6 est désormais testé (défilement mesuré, point collé au numéro).

### 7.48 C7 « Mes rendez-vous » et C4 depuis C7 (ticket 027-b)
Commandes : `pnpm --filter @rdv/db test client-account.int.test.ts` ; `pnpm --filter @rdv/web test mes-rendez-vous` ; e2e `mes-rendez-vous` (deuxième serveur, `@client-account-on`) et non-régression de C4 : `votre-rendez-vous rejoindre-la-visio compte-client-connexion`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T027b-01 | isolation (CA4) | A ne voit rien de B : liste, `findAppointment`, `applyReply` (NOT_FOUND, statut inchangé), `createJoinVideoLink` (null, **aucun lien créé**) ; fiche reliée d'un autre numéro ou compte sans numéro prouvé → rien ; numéro changé → l'ancienne fiche disparaît ; pro en suppression → disparaît | intégration (QA : cas « fiche reliée sans numéro prouvé » ajouté ; contre-épreuves : filtre du numéro retiré → 3 échecs ; filtre suppression retiré → 1 ; `applyReply` sans `findAppointment` → 2) |
| T027b-02 | gardes des actions | interrupteur éteint → 404 sans lecture ; sans session → C6 `?retour=` ; `forClientAccount` avec l'utilisateur de la session et l'id lié (jamais un champ du formulaire) ; réponse inconnue → rien ; `VIDEO_VISIBLE` éteint → aucun lien | unitaire (QA, `actions.test.ts` ; contre-épreuves : interrupteur retiré de la garde → 1 échec ; garde retirée des actions → 4) |
| T027b-03 | listes | « À venir » = fin après maintenant, annulés compris, du plus proche ; « Passés » du plus récent, 20 par 20 (`?n=`), focus sur la 21ᵉ ligne ; 100 rendez-vous chez 5 pros | intégration + e2e (contre-épreuves : « à venir » par le début → 1 échec ; annulés exclus → 1) |
| T027b-04 | lignes (CA2) | statut de C4 ; annulé barré, « Annulé » jamais barré ; « Visio ouverte » seulement pendant la fenêtre, jamais annulé ni sur place ; fuseau dit une fois ; nom lu complet | unitaire + e2e |
| T027b-05 | C4 depuis C7 (CA3) | thème du pro (A, B, C), mêmes actions que `/rdv/{jeton}`, autre client → 404, id mal formé → 404 | e2e |
| T027b-06 | disposition | arabe, 320 et 1280 px, police à 200 %, axe | e2e (contre-épreuve : colonne étroite et `overflow-wrap` retirés → 4 échecs) |

Non couvert : état « erreur de lecture » de C7 en e2e ; appareil réel ; lecteur d'écran réel ; relecture native de l'arabe.

### 7.49 C6 par e-mail, C7 sans numéro, ajout du numéro, `attachProvenPhone` (ticket 027-d)
Commandes : `pnpm --filter @rdv/web test attach-proven-phone` (unitaire et intégration) ; `pnpm --filter @rdv/integrations test fake-whatsapp-client` ; e2e `compte-client mes-rendez-vous pro-connexion` (deuxième serveur, `@client-account-on`). Échecs d'envoi simulés de bout en bout par un fichier `<chiffres>.fail` dans `FAKE_WHATSAPP_OUTBOX_DIR` (tests seulement, jamais posé en recette ni en production).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T027d-01 | bascule WhatsApp ↔ e-mail (CA1) | un seul formulaire visible, sans rechargement, focus dans le champ, `aria-live`, saisie gardée, `?moyen=email` ; sans JavaScript : lien vers `?moyen=email`, retour gardé | e2e |
| T027d-02 | code par e-mail (CA2) | majuscules → minuscules, compte créé, adresse existante → même compte, arrivée sur C7 | intégration + e2e |
| T027d-03 | aucun rattachement par l'adresse (CA3) | fiche du numéro invisible tant que le numéro n'est pas prouvé | intégration + e2e |
| T027d-04 | « déjà pris » (CA5, CA6) | prouvé par un autre `User` → `PHONE_TAKEN`, aucun code, aucun `WA_AUTH` ; déclaré par un pro → ne bloque pas ; refus `PHONE_NUMBER_EXIST` après le code → `PHONE_TAKEN`, rien modifié ; sans session → refus | unitaire + intégration (contre-épreuves QA : contrôle retiré → 3 échecs ; contrôle avant les limites → 4 ; correspondance `PHONE_NUMBER_EXIST` retirée → 1) |
| T027d-05 | ordre des limites | IP 15 min, IP 24 h, numéro 15 min, numéro 24 h, puis « pris », puis (nouveau code seulement) dernier envoi en 131026 de moins de 24 h (027-f), puis part étranger et plafond général, puis envoi ; un numéro pris ou sans WhatsApp ne consomme rien des plafonds | unitaire |
| T027d-06 | encadrés vers l'e-mail | « pas de WhatsApp », « envoi suspendu », « Le code n'arrive pas ? » → formulaire e-mail, fr et ar | e2e |
| T027d-07 | compte qui a déjà un numéro prouvé | onglet resté ouvert sur le sous-écran → aucun code envoyé, retour à C7 | e2e (contre-épreuve QA : redirection retirée de l'action → échec) |
| T027d-08 | disposition | C6 e-mail, C7 sans numéro, sous-écran : 320 px à 200 %, fr et ar, axe | e2e |
| T027d-09 | faux WhatsApp | `.fail` ne vise que ce numéro ; genre inconnu ou hérité (`constructor`) ignoré | unitaire (contre-épreuve QA : `in` remis → 1 échec) |
| T027d-10 | encadré 4g affiché après coup (027-f) | au second temps de C6, le lien « Le code n'arrive pas ? Recevez-le par e-mail » reste sous l'encadré et ouvre le formulaire e-mail, fr et ar | e2e (`numero-sans-whatsapp`) |

Non couvert : appareil réel, navigateur intégré de WhatsApp, TalkBack et VoiceOver ; relecture native de l'arabe.

### 7.50 Le client supprime son compte depuis C7 (ticket 027-c) ; codes WhatsApp effacés par empreinte (BUG-019)
Commandes : `pnpm --filter @rdv/db test client-account-deletion.int.test.ts account-deletion.int.test.ts verification-identifier.test.ts` ; `pnpm --filter @rdv/web test delete-client-account-flow.test.ts whatsapp-code.int.test.ts` ; e2e `supprimer-compte-client` (deuxième serveur, `@client-account-on`), non-régression `supprimer-son-compte mes-rendez-vous compte-client-connexion`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T027c-01 | une transaction (CA2) | `User` et sessions supprimés ; 10 fiches détachées ; rendez-vous, statut et rappels inchangés ; aucun `Reminder` créé ; panne de la base → rien d'effacé ni détaché | intégration (QA, contre-épreuve : rappels effacés dans la transaction → 1 échec) |
| T027c-02 | double envoi | deux appels simultanés → `DELETED` + `GONE` ; identifiant mal formé ou inconnu → `GONE`, rien touché | intégration (QA, contre-épreuve : `FOR UPDATE` retiré → 1 échec, 3 fois sur 3) |
| T027c-03 | compte avec espace pro (décision 33) | `User`, sessions et codes gardés, fiches détachées ; session du navigateur gardée (`DETACHED`) | intégration + unitaire (QA, contre-épreuve : garde `hasProfessional` retirée → 1 échec) |
| T027c-04 | après (CA3) | cookies effacés ; C7 redemande la connexion ; nouveau code → compte neuf relié de nouveau aux fiches | intégration + e2e |
| T027c-05 | confirmation (CA1) | jamais en un appui ; focus sur la question ; « Non » et Échap rendent le focus au bouton ; sans JavaScript `?supprimer` ; hors ligne → erreur, rien ne part | e2e (QA, contre-épreuve : focus de la question retiré → 1 échec) |
| T027c-06 | page `/compte-supprime` | identité du produit, titre focalisé, aucun bouton ni lien dans `main`, axe, fr/ar, 320 px à 200 % ; interrupteur éteint → 404 ; mot réservé | e2e + unitaire |
| TBUG019-01 | empreinte | même valeur qu'au 027-a (valeur figée) ; codes `phone-number-otp-`/`-reset-` du numéro prouvé et déclaré effacés, un autre numéro gardé ; code réellement rangé par Better Auth effacé avec le compte client | unitaire + intégration (QA : valeur figée et test Better Auth ajoutés ; contre-épreuves : numéro cherché en clair → 3 échecs ; clé changée → 1) |

Non couvert : appareil réel ; lecteur d'écran réel ; relecture native de l'arabe.

**Tâche planifiée sans `BETTER_AUTH_SECRET` (BUG-022, 19/12/2026).** Fichier : `apps/jobs/src/job-environment.test.ts`. Commande : `pnpm --filter @rdv/jobs test job-environment.test.ts`. Essai à la main (depuis `apps/jobs`, base injoignable volontaire pour prouver qu'elle n'est pas ouverte) : `BETTER_AUTH_SECRET= DATABASE_URL=postgresql://x:y@127.0.0.1:1/none node scripts/run-job.mjs scheduled`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| TBUG022-01 | variable absente, vide ou faite d'espaces | `MissingEnvironmentVariableError` qui nomme `BETTER_AUTH_SECRET`, jamais sa valeur ; `NODE_ENV=development` ne dispense pas | unitaire (QA, contre-épreuves : `trim()` retiré → 1 échec ; `scheduled` sans variable obligatoire → 5 échecs) |
| TBUG022-02 | refus avant tout travail | `runJob("scheduled")` refuse sans appeler la tâche ; à la main : un seul message, code de sortie 1, aucune erreur Prisma (base jamais ouverte) | unitaire + essai à la main (QA, contre-épreuve : appel de `assertJobEnvironment` retiré → 1 échec) |
| TBUG022-03 | tâches à la main | `send-reminders` et `daily-purge` sans la variable : pas de refus (aucune ne calcule d'empreinte) | unitaire + essai à la main |
| TBUG022-04 | espion de `JOBS.scheduled` | retiré après le test (`vi.restoreAllMocks`) | unitaire (QA, contre-épreuve : `restoreAllMocks` retiré → 1 échec) |
| TBUG022-05 | secret jamais au journal | passage avec une valeur repère et une base injoignable : la valeur n'apparaît nulle part | essai à la main (QA) |

Non couvert (BUG-022) : vrai passage sur Render (tâche planifiée pas encore active).

### 7.51 Numéro sans WhatsApp signalé après l'envoi du code (ticket 027-f) — décision 17.7 ; architecture 8.1, 9.3 ; avis de l'architecte du 2026-12-19 (partie 2) ; maquette `c6-compte-client.md` (4g, 4h)
Commandes : `pnpm --filter @rdv/domain test auth-code-delivery` ; `pnpm --filter @rdv/db test auth-code-message` ; `pnpm --filter @rdv/web test whatsapp-code` ; `pnpm --filter @rdv/web test delivery-polling` ; `pnpm --filter @rdv/web test connexion/actions.test` ; `pnpm --filter @rdv/jobs test daily-purge` ; e2e `numero-sans-whatsapp` (deuxième serveur, `@client-account-on`) et non-régression `compte-client-connexion etat-des-rappels`. Le statut de Meta arrive par le **vrai** webhook, signé avec la clé de test `WHATSAPP_APP_SECRET` posée dans `e2e/playwright.config.ts` (aucune route de test dans le site).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T027f-01 | table (CA1) | une ligne par code accepté par Meta : UUID, `waMessageId`, empreinte HMAC du numéro (préfixe `auth-code-phone:`), `SENT`, 24 h ; aucune colonne ne porte le numéro ; refus immédiat → aucune ligne ; migration sans dérive (`migrate diff` → « No difference detected ») | intégration (contre-épreuve : fenêtre de 24 h retirée de la lecture du dernier envoi → 1 échec) |
| T027f-02 | webhook (CA2) | statut d'un message qui n'est pas un rappel → `AuthCodeMessage` ; `FAILED` seulement depuis `SENT`, jamais de retour en arrière ; premier code de Meta gardé ; même événement deux fois → `DUPLICATE` ; ni rappel ni code → `UNKNOWN_MESSAGE` ; journal sans numéro ; rappels inchangés | unitaire + intégration + e2e `etat-des-rappels` (contre-épreuves : repli vers `AuthCodeMessage` retiré → 3 échecs ; `FAILED` permis depuis `DELIVERED` → 1 échec) |
| T027f-03 | interrogation (CA3) | première demande à 3 s, puis toutes les 3 s, 10 au plus (30 s) ; arrêt dès `DELIVERED`, `NO_WHATSAPP`, `FAILED`, `UNKNOWN` ; hors ligne ou erreur → arrêt sans message ; onglet mis de côté → une dernière demande au retour ; `NO_WHATSAPP` → 4g, autre échec → 4h | unitaire (minuteries simulées) + e2e 4 projets (contre-épreuve : test `navigator.onLine` retiré → 1 échec) |
| T027f-04 | action d'état (CA3, CA6, CA7) | interrupteur éteint → 404 sans lecture ; identifiant mal formé ou d'un autre type → `UNKNOWN` sans lecture ; deviné → `UNKNOWN` ; ne rend qu'un état | unitaire (QA, `connexion/actions.test.ts` ; contre-épreuve : interrupteur retiré → 1 échec) + intégration |
| T027f-05 | « Recevoir un nouveau code » (CA4) | dernier code du numéro en 131026 depuis moins de 24 h → 4g, aucun envoi, ni `UsageEvent`, ni plafond général (limites IP et numéro d'abord) ; même numéro depuis un autre navigateur → 4g ; plus de 24 h → repart ; sans JavaScript → 4g ; « Changer de numéro » puis même numéro → repart (choix du développeur, accepté) | unitaire + intégration + e2e sans JavaScript (contre-épreuve : règle placée après le plafond général → 1 échec) |
| T027f-06 | purge (CA5) | lignes échues effacées (échéance atteinte comprise), les autres gardées ; journal du nombre seulement | unitaire + intégration |
| T027f-07 | écran | fr et ar, axe, aucun code d'erreur affiché, 320 px à 200 % sans débordement | e2e 4 projets (rejoué deux fois : 56/56) |

Non couvert : vrai 131026 de Meta (027-z) ; appareil réel ; lecteur d'écran réel ; mots coupés dans l'encadré à 320 px et 200 % (BUG-021) ; P1, P2, P9 et C7 n'ont pas encore leur action d'état (leurs tickets).

### 7.52 P2 : preuve du numéro par un code WhatsApp (ticket 040-a)
Commandes : `pnpm --filter @rdv/web test phone-proof` (unitaire et intégration, dont `pro-phone-proof.test.ts`) ; `pnpm --filter @rdv/web test attach-proven-phone proxy profile-next-path paths` ; `pnpm --filter @rdv/domain test onboarding` ; e2e `preuve-du-numero votre-profil pro-connexion compte-client` (troisième serveur `@pro-whatsapp-on`, port +2 ; quatrième `@pro-codes-paused`, port +3, plafond général de 1 et sa propre clé d'empreinte).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T040a-01 | interrupteur éteint (CA1) | P2, garde et arrivée après P1 exactement comme au 009 ; plafond jamais lu | unitaire `pro-phone-proof.test.ts` (QA ; contre-épreuve : interrupteur ignoré → 1 échec) + e2e `votre-profil` (premier serveur) |
| T040a-02 | premier « Continuer » (CA2) | nom, métier et lien enregistrés sans numéro ; code envoyé ; second temps, titre focalisé, « Étape 1 sur 2 » ; numéro prouvé par un autre → `phoneTaken`, aucun code | unitaire + intégration + e2e fr/ar |
| T040a-03 | preuve (CA3) | `User.phoneNumber` vérifié, `declaredPhoneE164` effacé ; `PHONE_NUMBER_EXIST` → `phoneTaken`, rien modifié | intégration (contre-épreuve QA : effacement retiré → 1 échec) + e2e |
| T040a-04 | la preuve l'emporte (CA4) | numéro seulement déclaré par un autre : ne bloque pas, sa déclaration effacée, renvoyé sur P2 ; le code ne donne aucun accès à son compte | intégration |
| T040a-05 | numéro seulement déclaré (CA5) | toute page `/pro/…` → `/pro/profil?retour=…`, encadré `proveOnce`, numéro prérempli, puis la page demandée | intégration + e2e (thème Encre) |
| T040a-06 | adresse de retour (CA5, sécurité) | en-tête interne forgé par le navigateur (`x-rdv-pro-request-path`, `x-middleware-request-…`) remplacé ; `retour` hors de `/pro/` (`https://`, `//`, `/..`, `/\`) ignoré dans la requête et dans le champ caché modifié | unitaire `proxy.test.ts`, `profile-next-path.test.ts` (contre-épreuves QA : en-tête non écrasé → 1 échec ; filtre retiré → 1 échec) + e2e QA |
| T040a-07 | numéro déjà prouvé (CA6) | lecture seule (texte, « Vérifié », `phoneProven`), aucun code depuis P2, même avec `intent=verify` forgé | unitaire + e2e |
| T040a-08 | ordre des contrôles (CA7) | IP et numéro, puis « déjà pris », puis 131026 du dernier code (027-f, nouveau code seulement), puis plafonds, puis envoi ; un numéro pris ne consomme pas le plafond | unitaire (contre-épreuve QA : plafond avant « déjà pris » → 2 échecs) |
| T040a-09 | plafond général atteint (CA7 bis) | `CAP_REACHED` (et non `CODES_PAUSED`) → règle du 009, numéro déclaré, aucun code ni `UsageEvent`, encadré focalisé, « Continuer » ; plafond lu sans consommer par la garde | unitaire + intégration (contre-épreuve QA : `CAP_REACHED` remplacé → 4 échecs) + e2e fr/ar |
| T040a-10 | comptage (CA8) | `UsageEvent` `WA_AUTH` avec le `professionalId` du demandeur | intégration |
| T040a-11 | sans JavaScript | premier temps, code, puis P3 | e2e QA (4 projets) |
| T040a-12 | double appui sur réseau lent | un seul code envoyé | e2e QA (non contre-éprouvé : il faudrait reconstruire le site) |

Non couvert : appareil réel (ordinateur + téléphone, appli Android qui passe à WhatsApp et revient), TalkBack et VoiceOver ; relecture native de l'arabe ; thème Nuit et safran non capturé.

### 7.53 Le client ajoute son adresse e-mail depuis C7, `attachProvenEmail` (ticket 027-e) — décision 34 ; ADR 005, complément 2 ; maquette `c7-mes-rendez-vous.md` (1a, 3a à 3d)
Commandes : `pnpm --filter @rdv/web test attach-proven-email` (unitaire et intégration) ; `pnpm --filter @rdv/web test add-email-flow.test.ts` ; e2e `ajouter-adresse compte-client mes-rendez-vous` (deuxième serveur, `@client-account-on`). Faux service d'e-mail (codes lus dans son dossier de dépôt).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T027e-01 | ordre du premier temps (CA2) | forme (vide, invalide, `.invalid`), puis session et `ALREADY_PROVEN` (rien compté), puis compteurs IP puis adresse (P1 : `pro-login-send-*`), puis « déjà prise » (aucun code), puis code, puis envoi | unitaire (contre-épreuves QA : `.invalid` accepté → 1 échec ; session après les compteurs → 1 ; « déjà prise » avant les compteurs → 1) |
| T027e-02 | second temps (CA2) | code incomplet, faux, expiré, 3 essais, IP limitée ; adresse prouvée entre les deux temps → `ALREADY_PROVEN`, jamais remplacée ; code d'une adresse ne prouve pas une autre | unitaire + intégration (contre-épreuve QA : contrôle retiré au second temps → 1 échec) |
| T027e-03 | refus après le code | adresse prise entre-temps (« Email already in use » ou contrainte d'unicité) → `EMAIL_TAKEN`, compte inchangé (adresse `.invalid`, non prouvée) | intégration (contre-épreuve QA : correspondance retirée → 1 échec) |
| T027e-04 | effets (CA3) | adresse en minuscules, prouvée, provisoire disparue ; code e-mail de C6 → même compte ; aucune fiche `Client` reliée par l'adresse | intégration |
| T027e-05 | C7 (CA1) | ligne secondaire « Ajouter mon adresse e-mail » seulement sans adresse prouvée ; compte entré par e-mail : ni ligne ni sous-écran ; `?fait=adresse` et `?fait=numero` affichent chacun leur seul message | e2e (QA ; contre-épreuve : ligne toujours affichée → échec) |
| T027e-06 | parcours et erreurs (CA4) | adresse invalide, prise (aucun e-mail parti), code faux ; focus ; « Changer d'adresse e-mail » garde l'adresse ; retour à C7 avec message focalisé | unitaire + e2e |
| T027e-07 | disposition | fr et ar, 320 et 1280 px à 200 %, adresse très longue de gauche à droite, axe | e2e |

Non couvert : appareil réel, TalkBack et VoiceOver, relecture native de l'arabe ; texte de l'e-mail du code (celui de la connexion, à trancher par le PO).

### 7.54 Changer de numéro WhatsApp depuis les Réglages (ticket 040-c) — décision 34 ; ADR 005, compléments 2 et 3 ; maquette `p9-connexion-whatsapp.md`
Commandes : `pnpm --filter @rdv/web test whatsapp-login settings-flow feature-flags` (unitaire et intégration) ; e2e `reglages-whatsapp reglages votre-compte` (premier serveur : interrupteur éteint ; troisième `@pro-whatsapp-on` ; quatrième `@pro-codes-paused` pour la mention de P11). Captures : `captures-040c` avec `CAPTURES_DIR`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T040c-01 | interrupteur éteint (CA1) | ni ligne dans P9, ni « Changer » ni « Pas encore vérifié » dans P11 ; `/pro/reglages/whatsapp` → 404 ; action → introuvable | e2e (premier serveur) pour P9, P11 et la page ; l'action n'a qu'une lecture (garde relue dans `changeProPhoneAction`) |
| T040c-02 | sous-écran (CA2) | numéro actuel en entier, `<bdi dir="ltr">` ; « Changer de numéro » → focus dans le champ ; « Garder mon numéro » → focus sur « Changer de numéro » ; code sur le **nouveau** numéro, titre du code focalisé | e2e fr/ar, axe |
| T040c-03 | effets (CA3) | `User.phoneNumber` remplacé ; ancien numéro valable jusqu'au bon code, puis n'ouvre plus le compte ; nouveau l'ouvre ; fiches de l'ancien détachées, du nouveau reliées ; déclaration identique d'un autre pro effacée ; déclaration du pro lui-même effacée (`clearDeclaredPhone`) ; `WA_AUTH` compté **au nom du professionnel** (`requesterUserId`) | intégration + e2e (QA : déclaration effacée et comptage, contre-épreuves faites) |
| T040c-04 | refus sans code (CA4) | même numéro → `samePhone` ; fixe ou étranger → `notMoroccanMobile` ; prouvé par un autre → `phoneTaken` ; « nouveau code » sur un numéro venu du navigateur égal à l'actuel → refusé ; aucun message envoyé | unitaire + intégration + e2e |
| T040c-05 | code faux | second temps, `wrongCode`, numéro inchangé | unitaire + intégration |
| T040c-06 | retour à P9 | `?enregistre=whatsapp`, message `role="status"` focalisé, ligne mise à jour | e2e fr/ar |
| T040c-07 | carte de P11 (CA4 bis) | numéro prouvé : « Changer » (lu « Changer de numéro WhatsApp ») vers le sous-écran ; seulement déclaré, interrupteur allumé (codes suspendus) : « Pas encore vérifié », sans lien ; interrupteur éteint : le numéro seul | e2e |
| T040c-08 | disposition | 320 px à 200 % en arabe, à chaque temps : aucun débordement | e2e |
| T040c-09 | champ du nouveau numéro | « +212 » fixe devant le champ, hors du champ, caché au lecteur d'écran (comme P2, maquette) ; champ vide au départ | e2e fr/ar (QA) |

Non couvert : appareil réel, TalkBack et VoiceOver ; relecture native de l'arabe ; garde de l'interrupteur sur l'action seule (sans la page).

### 7.55 P1 : connexion du professionnel par un code WhatsApp ; P2 : adresse prouvée (ticket 040-b) — décisions 33 à 35 ; ADR 005 ; décisions de l'architecte du 2026-12-19 (fiche 040-b) ; maquettes `p1-connexion-whatsapp.md`, `p2-preuve-du-numero.md` (4a à 4d)
Commandes : `pnpm --filter @rdv/web test pro-whatsapp-login email-proof-flow pro-return-path` (unitaire et intégration) ; e2e `connexion-whatsapp-pro` (troisième serveur `@pro-whatsapp-on`, compte client visible aussi), `pro-connexion compte-client-connexion` (premier et deuxième serveurs).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T040b-01 | P1, choix du moyen (CA1, CA2, CA6) | e-mail par défaut ; un seul formulaire à la fois ; bascule sans recharger (focus, annonce), lien `?moyen=whatsapp` sans JavaScript ; retour vers l'e-mail aux deux temps | e2e fr/ar, 4 projets |
| T040b-02 | numéro (CA3) | vide, invalide, pas un mobile marocain : message sous le champ, saisie gardée ; « +212 » fixe ; plafond atteint → `codesPausedUseEmail` | unitaire + e2e |
| T040b-03 | quel compte s'ouvre (CA4) | numéro prouvé → son compte ; compte client → ce compte, puis P2 ; numéro inconnu → compte neuf ; numéro seulement déclaré → compte neuf, déclaration effacée ; `UsageEvent` du bon professionnel | intégration |
| T040b-04 | P2 adresse (CA5) | adresse demandée, numéro en lecture seule ; adresse prise → `emailTaken`, aucun code ; bon code → adresse prouvée, puis P3 ; ensuite le code e-mail ouvre le même compte ; rien n'est envoyé à une adresse `.invalid` | intégration + e2e fr/ar |
| T040b-05 | rien avant la preuve (décision 1 a) | « Continuer », code faux ou abandon : aucun `Professional` ; bon code : profil créé ; après abandon, `deleteClientAccount` (C7) supprime le compte | unitaire + intégration (contre-épreuve : enregistrement avant le code → 3 échecs, dont la suppression refusée) |
| T040b-06 | garde (décision 1 b) | interrupteur allumé : session C6 → `/pro` et `/pro/reglages` mènent à P2, `/api/pro/agenda` → 403 ; éteint : P1 et 401 (027-a, CA4) | e2e (contre-épreuve : garde inversée → 8 échecs) |
| T040b-07 | textes communs de P1 (décision 3) | `emptyCode` et `tooManyRequests` du jeu `authCode.*`, en fr et en ar | e2e `pro-connexion` |
| T040b-08 | P1 déjà connecté (CA7) | interrupteur allumé : un compte ouvert par son numéro qui rouvre P1 va sur P2 | e2e fr/ar (contre-épreuve QA : condition retirée de la page → échec, 19/12/2026) |
| T040b-09 | nom et métier gardés en champs cachés (décision 1 a) | au bon code, revérifiés côté serveur : nom trafiqué → rien d'enregistré, erreur sous le nom | unitaire (contre-épreuve QA : revérification retirée → échec) |

Non couvert : appareil réel (vrai WhatsApp), Google (ticket 013), relecture native de l'arabe des clés `proLogin.phoneHint` et `proProfile.emailHint`.

### 7.56 Un seul formulaire « adresse puis code e-mail » pour C6 et C7 (ticket 055)
Refonte sans changement visible : `auth-code/email-code-form.tsx` sert à C6 (entrée par e-mail) et à `/mes-rendez-vous/ajouter-adresse`. Commandes : `pnpm check` ; e2e `compte-client ajouter-adresse mes-rendez-vous` ; captures avant/après : `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-027d captures-027e --project=chromium-phone-views-off --project=chromium-desktop-views-off`, sur la branche puis sur `develop`, comparées au pixel (seules les zones des adresses et numéros tirés au hasard peuvent différer).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T055-01 | rendu inchangé | captures fr et ar, téléphone, ordinateur, 320 px à 200 % : identiques hors données aléatoires | captures (QA, comparaison au pixel) |
| T055-02 | double appui sur C7 | deux envois dans le même instant → une seule requête | e2e (QA ; contre-épreuve : garde retirée → 2 requêtes) |
| T055-03 | hors ligne sur C7 | encadré gris, aucun e-mail, saisie gardée, encadré retiré au retour du réseau | e2e (QA) |
| T055-04 | sans JavaScript sur C7 | adresse, code, retour à C7 avec le message | e2e (QA) |
| T055-05 | niveau du titre, longueur | C7 : second temps en `h2` sous le seul `h1`, `maxlength` 264 ; C6 : `h1`, pas de `maxlength` | e2e (QA) + e2e existants de C6 |
| T055-06 | typage des erreurs | un écran doit fournir les textes de `sendFailed` et `generic` (erreurs produites par le formulaire lui-même) | `tsc` (contre-épreuve QA : écran fictif sans ces textes refusé, TS2739) |

Non couvert : appareil réel ; captures WebKit ; double appui de C6 testé par `dblclick` seulement (ne prouve pas la garde, voir fiche 055).

### 7.57 Encadré `Message` lisible à 320 px et police à 200 % (BUG-021)
Règle du designer du 2026-12-19 (`elements-de-base.md`, partie 4) : blancs plafonnés en px, icône au-dessus du texte sous 15 rem (`@container/message`). Aide de mesure : `e2e/tests/support/message-layout.ts` (mots coupés par `Range`, colonne ≥ mot le plus long, place de l'icône, marges). Commande : `E2E_PORT=… pnpm --filter @rdv/e2e test:e2e numero-sans-whatsapp compte-client-email preuve-du-numero reglages-whatsapp pro-connexion --grep BUG-021`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| TB021-01 | 320 px, 200 %, fr et ar | aucun mot coupé, colonne ≥ mot le plus long, icône au-dessus au début de la ligne (à droite en arabe), marges de l'écran 20 px (C6, P1) / 16 px (P2, P9), aucun défilement de côté : C6 4g, C6 hors ligne, C6 envoi suspendu, P1 hors ligne, P2 et P9 codes suspendus | e2e 4 projets |
| TB021-02 | police normale, 320 et 360 px | icône à côté, marges 20/16 px, marges intérieures 14 px, écart 10 px | e2e 4 projets |
| TB021-03 | police normale, 360, 412 et 1 280 px, comparaison à `develop` | géométrie de chaque élément de l'encadré et capture de l'encadré identiques sur C6, P2, P9 et P5 « hors ligne » (hors heure affichée) ; seul écart : P5 « période non chargée » prend toute la largeur (`w-full` voulu par la règle) au lieu de la largeur de son texte | comparaison outillée (QA, spec jetable, Chromium téléphone et ordinateur, 72 cas) |
| TB021-04 | usages de `Message` | aucun dans un parent qui le rétrécit (`items-start`, `w-fit`, ligne `flex`) hormis l'agenda, enveloppé en `w-full` ; aucune requête de conteneur sans nom dans le contenu d'un encadré | relecture (QA) |

Contre-épreuve (QA BUG-021) : ancien `message.tsx` remis, marges des écrans gardées → 12 tests à 200 % rouges (« icône beside », « colonne de 170,5 px < demanderons »), 8 en police normale verts ; annulé.

Non couvert : appareil réel (police du téléphone au maximum) ; WebKit pour la comparaison à `develop` ; écrans hors e2e à 200 % (P6, P7/P8, C1 à C4, P11) : relus seulement.

### 7.58 « Continuer avec Google » sur P1 (ticket 013) — décisions 17.7, 34, 56 ; ADR 005, complément 2 ; décision de l'architecte du 2026-12-23 (fiches 013 et 027-g) ; maquette `p1-connexion.md`
Tout se teste **sans les clés du porteur** : clés factices (`test-client-id` en intégration, `e2e-not-a-real-client` sur tous les serveurs e2e), point d'échange des jetons de Google remplacé en intégration, page de Google interceptée (`page.route`) en e2e. Commandes : `pnpm --filter @rdv/web test google pro-return-path security-headers` ; e2e `connexion-google pro-connexion notifications` (après `pnpm --filter @rdv/web build:e2e`).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T013-01 | clés absentes ou vides (CA4) | pas de fournisseur, pas de bouton (P1 du ticket 008), action et `GET /api/auth/callback/google` en 404 | unitaire `google.test.ts` |
| T013-02 | une seule route ouverte | avec les clés : seul `GET /api/auth/callback/google` passe à Better Auth ; `get-session`, `error`, `callback/github`, `sign-in/*`, `email-otp/request-email-change`, `email-otp/change-email` → 404 | unitaire + e2e (contre-épreuve QA : garde élargie à `/api/auth` → 2 échecs) |
| T013-03 | départ vers Google | `client_id`, `redirect_uri` = `<site>/api/auth/callback/google`, portée `openid email profile`, `state`, PKCE ; sans JavaScript aussi ; `form-action 'self' https://accounts.google.com` | intégration + e2e fr/ar, 4 projets + unitaire CSP |
| T013-04 | première connexion | `User` créé, adresse prouvée, nom gardé (arrivée `/pro`), `image` null, jetons `Account` null | intégration (contre-épreuve QA : crochet `account.create` retiré → 3 échecs) |
| T013-05 | connexion suivante | même `User`, nom inchangé, jetons toujours null | intégration (contre-épreuve QA : crochet `account.update` retiré → échec) |
| T013-06 | adresse non confirmée par Google | refus `google_email_unverified`, aucun `User`, aucune session, même compte déjà relié ; aucun effet sur code e-mail et WhatsApp | unitaire + intégration (contre-épreuve QA : refus neutralisé → 2 échecs) |
| T013-07 | même adresse (CA3) | majuscules chez Google → même compte né par code e-mail (jetons null aussi à la liaison, ajout QA) ; compte né par WhatsApp puis adresse prouvée (recette 040-b) ; compte pro complet ; adresse locale non prouvée → `account_not_linked`, aucune liaison | intégration |
| T013-08 | refus, annulation, état perdu (CA5) | retour sur P1 (avec `?retour=` gardé), encadré `role="alert"` `proLogin.error.googleCancelled`, jamais le code brut ; compte en cours de suppression → `proAccount.deletionInProgress` | intégration + e2e fr/ar |
| T013-09 | `?retour=` | seulement `/pro/…` accepté ; autre site, `//…`, hors de l'espace, P1 → `/pro` | unitaire `pro-return-path.test.ts` |
| T013-10 | connexion lancée hors de `/pro` (préparation 027-g) | compte créé sans nom | unitaire + intégration |
| T013-11 | disposition | Google avant « ou » et le champ, hors du formulaire du code, bouton du code à contour (e-mail et WhatsApp) ; hors ligne : rien ne part ; 320 px à 200 % sans débordement ; axe sans violation | e2e fr/ar ; contour du focus clavier 3 px vérifié par la QA (23/12/2026) |

Non couvert : vrai compte Google (CA7, attend le projet Google du porteur) ; appareil réel ; lecteur d'écran réel ; relecture native de l'arabe ; arrivée réussie de bout en bout dans un navigateur (couverte en intégration seulement).

### 7.59 Numéro sans WhatsApp signalé après coup sur P2, P9 et C7 ; code e-mail de P2 sur la vue commune (ticket 056)

Commandes : `pnpm --filter @rdv/web test` ; e2e `suivi-envoi-et-code-email` (après `pnpm --filter @rdv/web build:e2e`) ; captures : `CAPTURES_DIR=… pnpm --filter @rdv/e2e exec playwright test captures-056 --project=chromium-phone-pro-whatsapp --project=chromium-desktop-pro-whatsapp --project=chromium-phone-views-off --project=chromium-desktop-views-off`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T056-01 | P2, statut 131026 après le premier code | encadré `noWhatsAppNoAlt` sans nouvel envoi | e2e (contre-épreuve QA : `checkDelivery` retiré → rouge) ; `phone-proof-flow.test.ts` (`deliveryId` gardé) |
| T056-02 | P9, statut 131026 | encadré ; numéro du compte inchangé en base | e2e |
| T056-03 | C7 « Ajouter votre numéro », statut 131026 / 131049 | `noWhatsAppNoAlt` / `sendFailed` | e2e |
| T056-04 | actions d'état P2, P9, C7 | interrupteur éteint → introuvable ; identifiant mal formé → `UNKNOWN` sans base ; sans session → `UNKNOWN` | `actions.test.ts` (contre-épreuve QA : contrôle de session retiré → rouge) |
| T056-05 | réseau coupé pendant l'interrogation | arrêt sans message | e2e |
| T056-06 | P2 « adresse » sur `EmailCodeFormView` | focus du titre, code faux, nouveau code, changer d'adresse, bon code → P3 ; sans JavaScript | e2e |
| T056-07 | espacement des chiffres | 7,2 px à 320 px police normale ; 6 chiffres entiers à 200 % (C6 e-mail, C7 adresse, P2 adresse) | e2e |
| T056-08 | erreurs typées | erreur d'écran rangée nulle part refusée par `tsc` | `email-code-form.test.tsx` (`@ts-expect-error`) |

Instabilité connue : en WebKit sous charge, un code tapé quelques ms après l'arrivée du second temps part vide (C6, C7) ; présente aussi sur `develop` : BUG-024. Rejouer seul avant d'accuser un ticket.

Non couvert : appareil réel ; captures WebKit ; suite complète sur le poste (CI).

### 7.60 « Continuer avec Google » sur C6 pour le client (ticket 027-g) — décision 56 ; ADR 005, complément 2 ; réponses de l'architecte du 2026-12-23 (fiche 027-g) ; maquette `c6-compte-client.md`, partie 12
Même dispositif que le 013 (clés factices, Google simulé en intégration, page de Google interceptée en e2e). Commandes : `pnpm --filter @rdv/web test google client-return-path actions step-trail privacy-texts` ; e2e (après `pnpm --filter @rdv/web build:e2e`, depuis `e2e/`) `compte-client-google connexion-google compte-client-connexion compte-client-email confidentialite`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T027g-01 | sans clés Google ou `CLIENT_ACCOUNT_VISIBLE` éteint (CA2) | pas de bloc ; action en 404, rien ne part | unitaires `google.test.ts`, `connexion/actions.test.ts` (contre-épreuve QA : interrupteur retiré de `isClientGoogleLoginVisible` → 2 échecs) ; e2e C6 en 404 sur le premier serveur |
| T027g-02 | place du bloc (CA1) | après le formulaire et son lien, hors du formulaire du code ; WhatsApp seul bouton plein ; aide reliée par `aria-describedby`, masquée avec le formulaire e-mail ; aucun bloc au second temps, retour par « Changer de numéro » | `step-trail.test.tsx` (contre-épreuve QA : condition du premier temps retirée → échec) + e2e fr/ar, 4 projets, axe |
| T027g-03 | adresses calculées par le serveur (CA4) | C7 ou page du client ; `/pro…`, autre site, `//`, `/\`, `javascript:`, `..`, `%2e%2e`, retour à la ligne → C7 ; échec sur C6 avec `retour` gardé | `client-return-path.test.ts`, `connexion/actions.test.ts` (contre-épreuve QA : `retour` brut → 5 échecs) |
| T027g-04 | P1 inchangé après la mise en commun de `googleSignInDestination` | 404 sans clés ; `/pro` et P1 quel que soit l'interrupteur client ; `start_failed` sur P1, rien de personnel au journal | `pro/connexion/actions.test.ts` (ajout QA ; contre-épreuve : garde retirée et `retour` brut → 2 échecs) |
| T027g-05 | nouveau compte depuis C6 | arrivée C7, nom vide, `image` et jetons null, aucun `Professional` | intégration |
| T027g-06 | une adresse = un compte (CA5) | compte par code e-mail (majuscules), WhatsApp puis adresse (027-e), pro par Google sur P1, pro par code : un seul `User`, une ligne `Account`, nom inchangé, arrivée selon l'écran | intégration |
| T027g-07 | adresse non confirmée (CA6) | sans compte : `google_email_unverified`, rien de créé ; avec un compte de même adresse : `account_not_linked` (affiché `googleCancelled`), ni liaison ni session | intégration + e2e (encadré) |
| T027g-08 | aucune fiche `Client` reliée (CA7) | compte sans numéro, aucune fiche reliée | intégration |
| T027g-09 | refus chez Google (CA8) | retour C6 (`retour` gardé), encadré `role="alert"` sous l'intro, jamais le code brut, formulaire WhatsApp prêt | intégration + e2e fr/ar |
| T027g-10 | numéro déjà à un autre compte sur « Ajouter votre numéro » (CA9) | `clientAccount.error.phoneHasAccount`, aucun code | e2e `compte-client-email` |
| T027g-11 | Confidentialité (CA10) | interrupteur allumé : ligne Google client, ligne du compte, date du 23/12 ; éteint : page du 037 | unitaire + e2e fr/ar |
| T027g-12 | hors ligne, double appui, sans JavaScript, 320 px à 200 % | rien ne part / un seul départ / départ par le serveur / libellé entier, logo carré, sans défilement | e2e |

Non couvert : vrai compte Google (CA12) ; navigateur intégré de WhatsApp ; appareil réel ; lecteur d'écran réel ; relecture native de l'arabe ; arrivée réussie de bout en bout dans un navigateur (intégration seulement) ; état OAuth perdu depuis C6 (BUG-026, corrigé : voir 7.61).

### 7.61 Retour de Google sans état : écran de départ tiré du cookie d'origine (BUG-026) ; un seul encadré Google sur P1 (BUG-029) — décision de l'architecte du 2026-12-23 (fiche BUG-026, parties 0 à 8)
Correction dans la route de retour (`routeAuthRequest`) : seule l'adresse repère exacte `<site>/pro/connexion?origine=inconnue` (`onAPIError.errorURL`) est réécrite, d'après le cookie `rdv_google_origin` (`pro`/`client`, liste fermée), jamais posé ni effacé par la route. Les retours rejoués se testent avec une **boîte à cookies** (`CookieJar` de `google.int.test.ts`) : aucun en-tête `cookie` de retour rejoué fabriqué à la main. Commandes : `pnpm --filter @rdv/web test google pro-login-methods actions privacy` ; `pnpm test` (racine, pour `tests/privacy-cookies-listed.test.ts`) ; e2e (après `pnpm --filter @rdv/web build:e2e`, depuis `e2e/`) `connexion-google-origine connexion-google compte-client-google pro-connexion confidentialite`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| TB026-01 | départ C6 ou P1 | cookie `rdv_google_origin` = `client` / `pro`, `Path=/api/auth/callback/google`, 1 h, `HttpOnly`, `Lax`, `Secure` si le site est en https ; rien si l'action répond « introuvable » | `actions.test.ts` (P1, C6) + e2e `connexion-google-origine` |
| TB026-02 | retour réussi puis rejoué (ligne consommée), départ C6 | C6 `?error=…`, sans `retour` ni `origine`, aucune session de plus, cookie gardé | intégration, scénario 1 (contre-épreuve QA : effacement remis dans la route → `'/pro/connexion' to be '/connexion'`) + e2e (même adresse revisitée) |
| TB026-03 | refus chez Google puis rejoué ; départ P1 réussi puis rejoué | C6 ; P1 sans `origine` | intégration, scénarios 2 et 3 + e2e |
| TB026-04 | deux onglets (C6 puis P1) | retour de C6 avec sa ligne → C6 avec `retour` (l'état l'emporte) ; sans ligne → P1 (dernier départ) | intégration, scénario 4 (Better Auth 1.7.30 ne consomme pas la ligne d'un retour refusé : ligne effacée en base pour simuler 10 min) |
| TB026-05 | aucune réponse de la route ne vise le cookie d'origine ; `Set-Cookie` de Better Auth gardés | jamais de `Set-Cookie` `rdv_google_origin=` (réécrite, non réécrite, succès, 404) | unitaire + garde dans chaque visite de l'intégration |
| TB026-06 | réécriture limitée à l'adresse repère exacte | autre site, `http`, autre port, `//`, `/\`, `site@autre`, `site.autre`, `/pro/connexion/`, `origine=autre`, réponse 200 : inchangés ; état connu jamais touché | unitaire (adresses piégées ajoutées par la QA ; contre-épreuve : contrôle d'origine retiré → échec) |
| TB026-07 | cookie forgé (`client2`, `CLIENT`, adresse, vide, `%63lient`, `"client"`) ; absent ; compte client éteint au retour | P1 | unitaire + intégration (contre-épreuve QA : toute valeur non vide = `client` → 3 échecs) |
| TB026-08 | code `error` hors `^[a-z0-9_]{1,64}$` | `state_mismatch` | unitaire |
| TB026-09 | Confidentialité | ligne `cookies.6` fr/ar (textes du PO), toujours affichée ; dates au 23/12/2026 | `privacy-texts.test.ts`, `tests/privacy-cookies-listed.test.ts`, e2e `confidentialite` |
| TB029-01 | P1 avec WhatsApp allumé, retour Google en erreur, arrivée e-mail ou `?moyen=whatsapp` | un seul `role="alert"`, dans le formulaire d'arrivée, au-dessus du bouton Google ; aucun après bascule ; bouton Google dans les deux | `pro-login-methods.test.tsx` (contre-épreuve QA : encadré dans les deux formulaires → `2 to be 1`) + e2e `@pro-whatsapp-on` |

Non couvert : vrai compte Google ; « précédent » puis rechargement sur un appareil réel ; lecteur d'écran réel ; relecture native de l'arabe.

### 7.62 Codes de connexion WhatsApp envoyés selon `WHATSAPP_MODE` (ticket 027-y) — décision 17.7 ; ADR 004, 005 ; architecture 8.1, 9
Commandes : `pnpm --filter @rdv/web test server/whatsapp/auth-code` ; `pnpm --filter @rdv/integrations test whatsapp-client` ; `pnpm exec vitest run tests/e2e-fake`. `fetch` est simulé, aucun réseau.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T027y-01 | mode absent, vide, `fake` | faux client, dossier de dépôt gardé, aucun appel réseau | `auth-code-whatsapp-client.test.ts` |
| T027y-02 | `real` avec les deux clés | vrai client, un seul par processus | même fichier |
| T027y-03 | `real` sans clé, mode inconnu | erreur qui nomme le réglage, sans aucune valeur, non gardée | même fichier + `create-whatsapp-client.test.ts` |
| T027y-04 | corps de `code_connexion`, fr et ar | code dans le corps, puis bouton `url` n° `"0"`, même code | `cloud-api-whatsapp-client.test.ts` + même fichier que 01 |
| T027y-05 | refus de Meta (131026, 131048, 190), réseau coupé | une ligne au journal, `kind` et `metaCode` seulement ; message existant | même fichier que 01 |
| T027y-06 | limite par adresse IP ou plafond atteint | aucun code créé, aucun appel à Meta | même fichier que 01 |
| T027y-07 | interrupteurs éteints, `WHATSAPP_MODE=real` | aucun des cinq appelants ne crée le client | `auth-code-senders-hidden.test.ts` |
| T027y-08 | serveurs des tests de bout en bout | `WHATSAPP_MODE` fixé à `fake`, quoi que dise `.env.local` | `tests/e2e-fake-whatsapp.test.ts` |

Non couvert : envoi réel et aperçu du modèle par Meta (027-z).

### 7.63 Client Resend, choisi par `EMAIL_MODE` (ticket 012-a) — périmètre point 1 ; architecture 8.3 et 9.2 ; ADR 005
Fichiers : `packages/integrations/src/email/{resend-email-sender,create-email-sender}.test.ts`, `apps/web/src/auth/server.test.ts`, `tests/e2e-fake-email.test.ts`. `fetch` remplacé et minuteries simulées : aucun appel réel.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T012a-01 | demande envoyée (CA1) | adresse, `Authorization`, `Idempotency-Key` (UUID), corps `from`, `to`, `subject`, `text` | unitaire |
| T012a-02 | `EMAIL_MODE` (CA2) | absent ou `fake` → faux ; `real` sans réglage → erreur qui le nomme ; inconnu → erreur sans recopier la valeur | unitaire |
| T012a-03 | nouvelles tentatives (CA3) | 3 au plus, après 0,5 s puis 1,5 s, ou `retry-after` sous 3 s ; 10 s par tentative ; réseau coupé, délai dépassé, 409 en cours, 429 de débit, 500, 502, 503, 504 | unitaire (contre-épreuves) |
| T012a-04 | pas de nouvelle tentative (CA4, CA6) | 400, 401, 403, 422 → `REJECTED` ; quotas → `QUOTA` ; 403 « propre adresse » → `SANDBOX_RECIPIENT` ; autre 409 (sans nom compris) → `REJECTED` ; 429 inconnu, 501 → `UNAVAILABLE` | unitaire (contre-épreuve) |
| T012a-05 | clé d'idempotence (CA5) | la même à chaque tentative, délai dépassé compris ; une autre pour un autre message | unitaire (contre-épreuves) |
| T012a-06 | journal et erreurs (CA7) | adresse masquée et cause seulement ; ni clé, ni objet, ni code, même cités par `fetch` ou Resend | unitaire (contre-épreuves) |
| T012a-07 | adresse en `.invalid` (CA8) | `REJECTED`, aucun appel | unitaire (contre-épreuve) |
| T012a-08 | serveurs des e2e, quoi que dise `.env.local` | `EMAIL_MODE: "fake"` dans l'environnement commun, repris par chaque serveur | garde `tests/e2e-fake-email.test.ts` (contre-épreuve) |

Non couvert : envoi réel, réponses réelles de Resend (dont le texte du 403), arrivée de l'e-mail (ticket 012).

### 7.64 Modèles WhatsApp déposés chez Meta (ticket 021-y)
Sans base ni réseau, `fetch` toujours simulé. Commande : `pnpm --filter @rdv/jobs test whatsapp-templates`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T021y-01 | modèle rempli avec ses exemples, fr et ar | identique au message construit par l'appli, étoiles du gras à part ; règles de Meta respectées | `packages/i18n/src/whatsapp-templates.test.ts` |
| T021y-02 | rappels et annulation réellement envoyés | mêmes variables et même position du bouton que le modèle | `apps/jobs/src/whatsapp-templates-sent-variables.test.ts` |
| T021y-03 | code de connexion réellement envoyé | code en première position, bouton d'index 0, nom et langue du modèle | `apps/web/src/auth-code/whatsapp-code-template.test.ts` |
| T021y-04 | `submit` sans « oui », modèle déjà présent, contenu différent | rien n'est déposé ; jamais redéposé ; signalé | `apps/jobs/src/whatsapp-templates-command.test.ts` |
| T021y-05 | jeton, identifiants, numéro dans les sorties et les erreurs | absents ou masqués | idem, et `packages/integrations/src/whatsapp/message-templates-api.test.ts` |

Non couvert : tout ce qui dépend de Meta (acceptation, aperçu, forme exacte des réponses) : 021-z et 027-z.

### 7.65 Gardes de configuration de production et du jeu de démonstration (ticket 028-a) — architecture 5.4, 9, 12.2
Commandes sans base : `pnpm --filter @rdv/web test production-config` ; `pnpm --filter @rdv/jobs test job-environment`. Avec la base (préparation commune du paquet) : `pnpm --filter @rdv/db test seed.test.ts`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T028a-01 | marqueur posé, chaque réglage du tableau absent, vide ou mal réglé (CA1) | refus qui nomme ce réglage ; sans aucun réglage, tout est listé d'un coup | `production-config.test.ts` |
| T028a-02 | valeurs repérables « VALEUR- » (CA2) | aucune dans l'erreur ni dans les avertissements | `production-config.test.ts`, `job-environment.test.ts` (contre-épreuve QA) |
| T028a-03 | `SITE_URL` en `www`, même identique à `BETTER_AUTH_URL` | refus : seule `https://rendo.ma` est admise | `production-config.test.ts` (QA) |
| T028a-04 | `BETTER_AUTH_SECRET`, `DATABASE_URL` (CA3) | exigés au démarrage, pas à la construction | `production-config.test.ts` + `next build` / `next start` à la main |
| T028a-05 | tâche planifiée (CA4) | refus avant tout travail, code 1 ; `daily-purge` seule non concernée | `job-environment.test.ts` + `run-job.mjs` à la main |
| T028a-06 | sans marqueur ; réglages de la recette (CA5) | ni refus ni avertissement | `production-config.test.ts` + `pnpm build` à la main |
| T028a-07 | `db:seed` avec `RENDER=true` (CA6) | refus sans `DEMO_DATA=allowed`, avant la création du client de base | `seed.test.ts` (contre-épreuve QA) |

Non couvert : comportement réel chez Render (ordre entre synchronisation et déploiement).

### 7.70 Connexion WhatsApp du professionnel : retouches (ticket 040-y)
Commandes : e2e `reglages-whatsapp connexion-whatsapp-pro preuve-du-numero` (troisième serveur `@pro-whatsapp-on`, après `pnpm --filter @rdv/web build:e2e`) ; captures : `captures-040y` avec `CAPTURES_DIR`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T040y-01 | sortie du champ, « +212 » fixe (CA1) | P1, P2 et « Connexion par WhatsApp » : « 0612345678 » ou « +212 0612-345678 » → « 6 12 34 56 78 », et le code part bien à ce numéro ; incomplet, fixe ou étranger : inchangé | e2e fr/ar, 4 projets (rouge avant le code sur P1 et P9) |
| T040y-02 | C6, sans « +212 » fixe (CA1) | « +33612345678 », « +212612345678 », « 0612345678 » : inchangés | e2e |
| T040y-03 | P9 et P11 au-dessus de la barre du bas (CA2) | 320 et 360 px, police normale et 200 %, fr et ar : chaque ligne de texte de la ligne « Connexion par WhatsApp » et de la carte « Pour vous connecter » se voit en entier en défilant ; dernier texte de la page découvert à la fin | e2e, `hiddenTextLines` (contre-épreuve : barres forcées en `position: fixed` → 8 échecs sur 8) |
| T040y-04 | P2, aide de l'adresse (CA3) | icône `aria-hidden`, description accessible du champ = `proProfile.emailHint` seul ; axe | e2e fr/ar |
| T040y-05 | C7, « Ajouter votre numéro » (CA1, revue + QA) | mêmes valeurs qu'en T040y-02 : inchangées ; scripts attendus par `waitForHydratedField`, sinon rien n'est prouvé | e2e `compte-client-email` |
| T040y-06 | collage au clavier, chiffre ajouté au milieu, Entrée (revue + QA) | rien ne bouge pendant la frappe, curseur en place, regroupé à la sortie ; par Entrée, le code part au bon numéro | e2e `reglages-whatsapp` |

Contre-épreuve (revue + QA) : regroupement pendant la frappe et dans la branche sans préfixe → T040y-02, 05 et 06 échouent (12 sur 12).

Non couvert : appareil réel, TalkBack et VoiceOver.

### 7.69 E-mails lisibles en arabe, texte propre à l'ajout d'adresse (ticket 012-b) — périmètre points 1 et 7 ; décision 34 ; architecture 8.3
Commandes : `pnpm --filter @rdv/integrations test src/email/` ; `pnpm --filter @rdv/web test src/auth/`. `fetch` simulé ou faux service d'e-mail : aucun envoi réel.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| T012b-01 | version HTML (CA1) | `dir="ltr" lang="fr"` ou `dir="rtl" lang="ar"`, retours à la ligne en `<br>`, rien d'autre que le texte | `email-html.test.ts` (contre-épreuve) |
| T012b-02 | échappement (CA2) | `&`, `<`, `>`, guillemets et apostrophe, une seule fois | même fichier (contre-épreuve) |
| T012b-03 | demande à Resend (CA1) | `text` inchangé et `html`, en fr et en ar | `resend-email-sender.test.ts` (contre-épreuve) |
| T012b-04 | textes des deux e-mails (CA3) | objet et corps exacts du PO, langue portée par le message | `login-code-email.test.ts` |
| T012b-05 | connexion, fr et ar (CA3) | `email.loginCode.*` | `auth.int.test.ts` |
| T012b-06 | ajout depuis « Mes rendez-vous », fr et ar (CA4) | `email.addEmailCode.*` | `attach-proven-email.int.test.ts` (contre-épreuve) |
| T012b-07 | ajout depuis « Votre profil », fr et ar (CA4) | `email.addEmailCode.*` | `pro-whatsapp-login.int.test.ts` (contre-épreuve) |
| T012b-08 | code lu dans le dossier du faux (CA5) | les parcours par code e-mail aboutissent | e2e `ajouter-adresse`, `compte-client-email`, `pro-connexion`, `connexion-whatsapp-pro`, `suivi-envoi-et-code-email` |

Non couvert : affichage dans de vraies messageries (ticket 012).

### 7.66 Mesure de performance locale `pnpm perf` (ticket 029-c) — architecture, partie 11 ; ADR 007, complément 2
**Usage** : base PostgreSQL démarrée et Chromium de Playwright installé, comme pour `pnpm test:e2e`, puis `pnpm perf` (environ 3 minutes). La commande construit le site, crée une base jetable avec le jeu de démonstration, démarre le site sur le port 3190, fait trois passages de Lighthouse par page (médiane gardée), affiche le tableau, puis arrête et supprime ce qu'elle a lancé ou créé. Code de sortie : 0 budget tenu, 1 budget dépassé, 2 mesure impossible. Réglages : `PERF_PORT` (autre port), `PERF_SKIP_BUILD=1` (reprend le dernier `pnpm build`). Jamais en CI.

**Méthode** : Lighthouse 13.9.1, réglages « mobile » écrits dans `scripts/perf.mjs` (écran 412 × 823, 150 ms d'aller-retour, 1,6 Mbit/s, processeur ÷ 4), méthode `simulate` : la page est chargée sans frein, puis Lighthouse calcule ses temps sur ce réseau. JavaScript et polices : corps transférés, compressés, sans en-têtes. Navigateur neuf à chaque passage, en français.

**Premier relevé, 2026-12-24 à 13 h 13** (poste Windows, d'autres agents compilaient en même temps : indice de puissance de Lighthouse de 1239 à 2615, contre 4090 au plus haut dans la journée) :

| Page | JavaScript (budget) | Polices (100 Ko) | LCP médian (2 500 ms) | Passages (ms) | Budget |
|---|---|---|---|---|---|
| `/` | 134,8 Ko (150) | 17,7 Ko | 930 ms | 952, 930, 908 | tenu |
| `/ar` | 134,8 Ko (150) | 67,1 Ko | 914 ms | 918, 914, 914 | tenu |
| `/demo-salma` (thème A) | 153,3 Ko (180) | 32,9 Ko | 686 ms | 686, 607, 732 | tenu |
| `/demo-karim` (thème B) | 153,3 Ko (180) | 30,7 Ko | 716 ms | 608, 732, 716 | tenu |
| `/demo-yasmine` (thème C) | 153,3 Ko (180) | 39,3 Ko | 621 ms | 621, 611, 755 | tenu |

Ordre de grandeur du ticket 033 retrouvé : 134,4 Ko de JavaScript, polices 17,7 et 67,1 Ko, LCP de 924 et 972 ms. Un passage de `/demo-karim` a affiché l'avertissement « Clearing the browser cache timed out » (sans effet : le profil du navigateur est neuf).

**Recoupement avec un frein réellement appliqué** (méthode `devtools` de Lighthouse, 562 ms par requête, bien plus sévère ; essai du même jour, hors de la commande) : `/` 2 393 ms, `/ar` 2 620 ms, `/demo-salma` 2 045 ms, `/demo-karim` 2 112 ms, `/demo-yasmine` 1 867 ms. `/ar` relancée seule : 2 130 ms (2 059, 2 240, 2 130). Avec cette méthode, la marge de la page de présentation est donc mince et le résultat dépend de la charge du poste ; le budget se juge avec `simulate`, la méthode par défaut de Lighthouse (décision de l'architecte du 2026-12-24 ; `devtools` reste indicative, juge final : le vrai téléphone, au 029).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| TP029c-01 | relevé réel enregistré (`tests/fixtures/perf-demo-karim.json`) | scripts et polices comptés sans en-têtes ; budget de C1 tenu | `tests/perf-budget.test.ts` |
| TP029c-02 | relevé sans LCP ou sans JavaScript | erreur, jamais compté pour zéro | idem |
| TP029c-03 | médiane | valeur du milieu, chaque grandeur à part ; un seul mauvais passage ne fait pas échouer | idem |
| TP029c-04 | budget | valeurs de l'architecture ; égal = tenu ; chaque dépassement nommé | idem |
| TP029c-05 | budget JavaScript abaissé exprès à 100 Ko | « DÉPASSÉ : JavaScript », code de sortie 1 | à la main, 2026-12-24 |
| TP029c-06 | port 3190 déjà pris ; navigateur qui ne démarre pas | message clair, code 2 ; base jetable supprimée, port libéré | à la main, 2026-12-24 |
| TP029c-07 | nettoyage : ordre, retrait ou ajout d'une étape pendant le nettoyage, étape en échec | tout est défait, une seule fois | `tests/perf-cleanup.test.ts` |
| TP029c-08 | migrations en échec à la création de la base jetable | base supprimée, erreur d'origine rendue | `packages/db/src/testing.int.test.ts` |
| TP029c-09 | signal d'arrêt pendant la préparation ou pendant un passage | code 2, base supprimée, port libéré | à la main (signal simulé dans le processus), 2026-12-24 |

Non couvert : vrai téléphone et vrai réseau (ticket 029) ; HTTPS (le site local est en `http` : la négociation TLS n'est pas comptée, un vrai chargement est donc plus lent) ; C1 en arabe ; Ctrl+C au clavier (signal simulé seulement) ; arrêt forcé du processus, qui laisse la base `rdv_test_run_…` ; Linux et macOS.

### 7.67 Identifiant WhatsApp gardé par son empreinte, purge des événements de webhook (BUG-031) — vie privée ; tickets 021-d, 027-f, 037 ; solution de l'architecte du 2026-12-24 (fiche BUG-031)
L'identifiant d'un message de Meta (`wamid.…`) contient un numéro en base64. Un contrôle « rien trouvé » fait avec l'identifiant en clair passe toujours : chercher par `hashWhatsAppMessageId`. Commandes : `pnpm --filter @rdv/db test whatsapp auth-code-message processed-webhook client-account` ; `pnpm --filter @rdv/web test whatsapp` ; `pnpm --filter @rdv/jobs test daily-purge` ; e2e `numero-sans-whatsapp suivi-envoi-et-code-email etat-des-rappels`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| TB031-01 | empreinte | même entrée et même clé → même empreinte ; autre clé, autre identifiant ou autre statut → autre empreinte ; différente d'un HMAC fait avec la clé nue | `whatsapp-message-id.test.ts` |
| TB031-02 | exemples de Meta livrés tels quels : statut, bouton, message libre (CA1) | aucune colonne de `ProcessedWebhook` ne contient l'identifiant ni sa partie en base64 ; renvoi → `DUPLICATE` | `whatsapp-webhook-handler.int.test.ts` (rouge avant la correction : 3 échecs) |
| TB031-03 | code envoyé (CA2) | ni `AuthCodeMessage` ni `UsageEvent` ne contient l'identifiant ; un `UsageEvent` sous l'empreinte | `whatsapp-code.int.test.ts` (contre-épreuves : `refId` en clair → 3 échecs ; `waMessageId` en clair → 5 échecs) |
| TB031-04 | idempotence (CA3) | même événement deux fois, même en même temps → un seul effet ; deux statuts du même message → deux événements | `whatsapp-webhook.int.test.ts`, `auth-code-message.int.test.ts` |
| TB031-05 | statut d'un code, réponses et statuts des rappels (CA4) | inchangés ; clé différente entre l'envoi et le webhook → `UNKNOWN_MESSAGE` | intégration + e2e |
| TB031-07 | clé lue par la route | empreinte faite avec `rateLimitHashKey`, comme à l'envoi des codes ; clé absente en production → 500, rien d'écrit, ni identifiant ni détail au journal | `api/webhooks/whatsapp/route.test.ts` (contre-épreuve : autre clé → 2 échecs) |
| TB031-06 | purge (CA5) | 14 jours pile effacé, 14 jours moins 1 ms et 13 jours gardés, WhatsApp et LiveKit ; journal du nombre seulement | `processed-webhook.int.test.ts` (contre-épreuve : 13 jours → 2 échecs), `daily-purge.test.ts` |

Non couvert : vrai message de Meta (021-z).

### 7.71 Numéro de téléphone lisible en entier dans son champ, police à 200 % (BUG-033)
Commandes : e2e `connexion-whatsapp-pro preuve-du-numero reglages-whatsapp reserver-sans-compte compte-client-connexion compte-client-email -g "BUG-033"` (après `pnpm --filter @rdv/web build:e2e`) ; captures : `captures-bug033` avec `CAPTURES_DIR`.

Mesure commune : `phoneFieldProblemsAtAllSizes` (`support/page-checks.ts`). La largeur du texte est mesurée dans un `span` temporaire et comparée à la largeur utile du champ, jamais par `scrollWidth` ni `clientWidth` ; le champ ne doit pas non plus pouvoir défiler (`scrollLeft`). Chaque test passe par 1280, 360 et 320 px avec la police normale, puis 360 et 320 px à 200 %, pendant la saisie et après la sortie du champ.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| B033-01 | P1, P2, P9 à 200 % (CA1, CA2) | « 06 12 34 56 78 » puis « 6 12 34 56 78 » en entier, texte de 32 px ; « +212 » au-dessus, même cadre, sans trait, aligné avec le premier chiffre | e2e fr/ar, 4 projets ; P2 en « Argile » et « Nuit et safran » (rouge avant correction) |
| B033-02 | C2, C6, C7 à 200 % (CA3) | « +212 6 12 34 56 78 » et « +33 6 12 34 56 78 » en entier, texte de 22 à 32 px, valeur inchangée | e2e fr/ar, 4 projets ; C2 en « Argile » et « Nuit et safran » (rouge avant correction) |
| B033-03 | les six écrans, police normale (CA4) | « +212 » sur la ligne avec son trait, marges de 14 px, champ de 52 px, texte de 16 px | mêmes tests (déjà vrai avant correction) |
| B033-04 | mise en page à 200 % (CA5, CA6) | ni chevauchement ni défilement horizontal, ligne de saisie d'au moins 48 px, axe | mêmes tests, `layoutProblems`, `blockingAxeViolations` |
| B033-05 | P1, champ vide en erreur, 320 px à 200 % (CA5, CA6) | bord d'erreur et contour de focus sur le cadre entier, aucun sur le champ ; description : l'erreur puis l'aide | e2e |
| B033-06 | les six écrans à 200 %, police plus large que celle de la page (échec de la CI, PR #131) | Verdana ou DejaVu Sans imposée : numéro en entier à 320 et 360 px ; même réserve calculée en em (chiffres de 0,636 em), sans dépendre des polices installées ; marge de 14 px du côté du numéro, 4 px du côté vide | mêmes tests (rouge avant la réserve : C2, C6 et C7 défilaient de 2 à 5 px à 320 px ; P2 dépassait de moins de 1 px) |

Contre-épreuve (revue + QA) : conteneur `phone` retiré, taille `cqi` retirée, regroupement pendant la frappe → 13 échecs sur 13 (B033-01, 02 et T040y-06, Chromium et WebKit). Marge du champ portée à 80 px (numéro vraiment coupé), puis remise à 14 px → signalées sur P1 et C6, fr et ar, Chromium et WebKit (B033-06).

Non couvert : appareil réel, zoom du texte de Chrome Android, TalkBack et VoiceOver ; numéro de plus de 12 chiffres avec l'indicatif (peut encore défiler, limite acceptée par le designer).

### 7.68 Proposition de compte client après la réservation (ticket 027-x) — précision « compte client facultatif » ; ADR 005, 007 ; architecture 7.1, 9.3 ; maquette `c3-proposition-compte.md`
Commandes : `pnpm --filter @rdv/web test booking privacy merci google` ; `pnpm --filter @rdv/db test booking` ; `pnpm test:e2e proposition-compte-client` (quatre serveurs : les quatre combinaisons des deux interrupteurs).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T027x-01 | interrupteur éteint (CA1) | rien du compte client dans C1, C3, C4 ni `/suppression-compte`, même caché ; `/connexion` introuvable | e2e |
| T027x-02 | C3 sans session (CA2, CA10) | encadré titré, bouton à contour ; au-dessus de « Terminé » sur téléphone, en dessous sur ordinateur et à 200 %, même ordre au clavier ; trois thèmes, fr et ar, 320 px, axe | e2e |
| T027x-03 | « Créer mon compte » (CA3) | `/connexion?retour=…`, sans numéro dans l'adresse ; interrupteur éteint → introuvable ; témoin absent, faux, expiré, rendez-vous annulé ou base injoignable → sans préremplissage, ancien témoin effacé ; marche sans JavaScript | `merci/actions.test.ts` + e2e |
| T027x-04 | témoins signés (CA4) | 60 et 10 minutes, `Path=/connexion`, falsifications refusées, préfixes non interchangeables | `booking-receipt-cookie.test.ts` |
| T027x-05 | `findBookingReceiptPhone` (CA5) | le numéro seul ; rien si annulé, inconnu ou mal formé | `booking.int.test.ts` |
| T027x-06 | C3 → C6 → C7 (CA5) | numéro prérempli, aucun message avant l'appui (rechargement compris), un seul après, rendez-vous dans C7 | e2e |
| T027x-07 | témoin effacé après connexion (CA5) | code WhatsApp, code e-mail ; Google : session ouverte seulement, pas après un refus | e2e ; `google.test.ts`, `google.int.test.ts` |
| T027x-08 | client connecté (CA6) | même numéro → ligne et lien ; autre → ligne seule, sans numéro ; aucun numéro prouvé → rien | `client-account-state.test.ts` + e2e |
| T027x-09 | liens de C1 et C4 (CA7) | à côté de « Confidentialité » ; bas de C4 ouvert par le rappel, absent depuis C7 | e2e |
| T027x-10 | « Confidentialité » (CA8, CA9, CA12) | textes exacts selon les quatre combinaisons des deux interrupteurs | `privacy-recipients.test.ts` + e2e |
| T027x-11 | cookies de la page | `rdv_login_prefill` a sa ligne 7 | `tests/privacy-cookies-listed.test.ts` |
| T027x-12 | encadré écrit deux fois (revue + QA) | à chaque taille : un seul titre et un seul bouton accessibles, un seul focalisable, aucun `id` en double | e2e |
| T027x-13 | C4 avec le lien : trois thèmes, fr et ar, 320 px puis 200 % | rien de coupé, lien au-dessus de la barre et cliquable, axe | e2e |
| T027x-14 | témoin de réservation d'une heure (recette PO, R3) | cookie effacé après une heure ; plus vieux : refusé par le serveur, base non lue | `booking-receipt-cookie.test.ts`, `booking-receipt.test.ts`, `reserver-sans-compte.spec.ts` |

Non couvert : vrai téléphone, vrai message WhatsApp (027-z) ; relecture de l'arabe.

### 7.74 Relecture de sécurité : portes d'entrée du serveur (ticket 029-d) — architecture 9 ; ADR 002, 005 ; points d'attention « données personnelles »
Chaque porte d'entrée, qui a le droit de l'ouvrir, où c'est contrôlé, et le test qui le prouve. Des correctifs font l'objet des fiches BUG-040 et BUG-041 (tests : partie 7.78).

**Méthode d'inventaire** (à refaire quand une route, une page ou une action s'ajoute)
- `git ls-files apps/web | grep -E 'route.ts|page.tsx|layout.tsx|proxy|next.config'` pour les routes et les pages.
- `grep -rln '"use server"' apps packages` : 21 fichiers d'actions.
- Relevé des gardes (`requireReadyPro`, `forProfessional`, `forClientAccount`, etc.) dans toutes les pages et actions, puis des appels `console.*` et `log(...)` dans `apps/` et `packages/`.
- Tests : intitulés relevés, puis tous retrouvés dans le dépôt par recherche ; onze lus en entier par sondage. Les numéros de ligne sont ceux du 24/12/2026.

Chemins relatifs à `apps/web/src`, sauf mention contraire. `db/` = `packages/db/src/`, `e2e/` = `e2e/tests/`.

**Gardes communes**
- `requireReadyPro` : `server/pro-guard.ts:59-78`.
- `requireProfileStep` : même fichier, 84-92.
- `readReadyProForApi` (401 ou 403) : même fichier, 104-117.
- `requireClientAccountUser` : `server/client-account-guard.ts:12-17`.
- Professionnel visible : `server/request-professional.ts:72-75`.
- Liens personnels : `server/managed-appointment.ts:9-21`.

#### Espace du professionnel

| Porte d'entrée | Droit | Contrôle | Test |
|---|---|---|---|
| Toutes les pages `/pro/…` (sauf connexion) | session | `pro/(espace)/layout.tsx:28`, puis garde de chaque page | e2e `compte-client-connexion` « CA4 : un client connecté n'entre dans aucune page du professionnel » ; `pro-connexion` « déconnexion : retour à P1, et l'espace n'est plus accessible » |
| `/pro` (agenda) | pro prêt, ses données | `(menu)/page.tsx:34,39` | e2e `agenda-jour` « cloisonnement : A ne voit rien de B, ni par ?date= ni par la route de l'agenda » ; `db/agenda-scope.int` « B ne voit rien de A sur le même jour », « … sur le même mois » |
| GET `/api/pro/agenda` | pro prêt | `app/api/pro/agenda/route.ts:22-23,38` | même test e2e (données de B, 401 sans session) ; « route de l'agenda : 403 tant que la mise en route n'est pas finie, sans données » |
| GET `/api/pro/agenda/affichage` | public, cookie de préférence | `route.ts:13-28` | sans objet (aucune donnée) ; `route.test.ts` |
| `/pro/clients` | pro prêt | `clients/page.tsx:75,78` | sans session, fiche et rendez-vous compris : T029d-04 ; `db/client-list.int` « liste de P7 : seulement les clients de A, avec leurs nombres à lui », « nombres de P7 : seulement les rendez-vous de A » |
| `/pro/clients/[id]` | pro prêt, sa fiche | `clients/[id]/page.tsx:66,69,165` | e2e `vos-clients` « introuvable : identifiant inconnu, mal formé, ou fiche d'un autre professionnel (CA4) » ; `db/client-list.int` « fiche P8 : la fiche de B lue par A ne donne rien » |
| Action : supprimer un client | pro prêt, sa fiche | `clients/[id]/actions.ts:37-39` | `db/client-deletion.int` « A ne supprime rien chez B : même réponse qu'une fiche inconnue » ; envoi rejoué : T029d-01 |
| `/pro/rendez-vous/[id]` | pro prêt, son rendez-vous | `rendez-vous/[id]/page.tsx:85,87,201` | e2e `rendez-vous-pro` « introuvable : identifiant inconnu, mal formé, ou rendez-vous d'un autre professionnel (CA4) » ; `db/pro-appointment.int` « A ne voit rien de B : même réponse qu'un identifiant inconnu (CA4) » |
| Action : annuler un rendez-vous | pro prêt, son rendez-vous | `rendez-vous/[id]/actions.ts:20-23` | `db/pro-appointment.int` « A ne peut pas annuler chez B : « introuvable », rien n'est écrit (CA4) » ; envoi rejoué : T029d-02 |
| `/pro/rendez-vous/[id]/visio` | pro prêt, son rendez-vous en visio | `visio/page.tsx:25-28,58,61` | e2e `visio` « cloisonnement : A n'ouvre ni la visio d'un rendez-vous de B, ni celle d'un rendez-vous sur place » ; sans session : T029d-05 |
| `/pro/creneaux`, `/pro/reglages/creneaux` et leur action | pro prêt | pages `:22` ; `creneaux/actions.ts:22` | `db/professional-scope.int` « replaceWeeklySchedule : remplace toute la semaine et la durée de A, sans toucher B ni les rendez-vous » ; e2e `reglages` « sans session, P9 et P3 sous les Réglages renvoient à P1 » |
| `/pro/lien` | pro prêt | `lien/page.tsx:50-51` | e2e `votre-lien` « garde : sans session, P1 ; profil incomplet, P2 » |
| `/pro/profil` et ses actions | session (mise en route) | `profil/page.tsx:52` ; `profil/actions.ts:52,141` | e2e `votre-profil` « numéro déjà utilisé par un autre compte : phoneTaken, rien sur l'autre compte » ; `db/professional-scope.int` « updateProfile de A ne touche pas un autre professionnel même avec un id glissé » |
| `/pro/reglages` et action langue | pro prêt | `reglages/page.tsx:92` ; `reglages/actions.ts:27` | e2e `reglages` (ci-dessus) |
| `/pro/reglages/theme` et action | pro prêt | `theme/page.tsx:48` ; `theme/actions.ts:27` | e2e `menu-theme` « envoi rejoué depuis un autre site ou sans session : refusé, rien n'est écrit ; le vrai envoi passe » |
| `/pro/reglages/compte` et actions (corriger, supprimer) | pro prêt | `compte/page.tsx:66,69` ; `compte/actions.ts:34,57` | e2e `votre-compte` « sans session, P11 renvoie à P1 », « envoi venu d'un autre site (en-tête Origin) : refusé, rien n'est écrit ; le même envoi du site passe » ; `db/account-deletion.int` « compte les rendez-vous à venir, le plus proche et les fiches clients ; rien d'un autre professionnel » ; suppression rejouée : T029d-03 |
| `/pro/reglages/whatsapp` et actions | interrupteur, pro prêt | `whatsapp/page.tsx:43-44` ; `whatsapp/actions.ts:47-48,91` | e2e `reglages-whatsapp` « numéro prouvé par un autre compte : refusé, aucun code ; fixe : refusé » |
| `/pro/reglages/notifications` et 3 actions | pro prêt, ses appareils | `notifications/page.tsx:37` ; `push/push-subscription-actions.ts:25,39,56` | `db/push-subscriptions.int` « désactiver retire l'appareil de ce compte seulement ; un appareil expiré est retiré », « nom tapé pour ce rendez-vous, heure, fuseau, langue et appareils ; rien chez un autre professionnel » ; actions : T029d-06 ; page sans session : T029d-04 |

#### Client avec compte

| Porte d'entrée | Droit | Contrôle | Test |
|---|---|---|---|
| `/mes-rendez-vous` | session, numéro prouvé | `(produit)/mes-rendez-vous/page.tsx:74,140` ; filtre dans `db/client-account.ts` | `db/client-account.int` « A ne voit que les rendez-vous de son numéro prouvé, jamais ceux de B », « un compte sans numéro prouvé ne voit rien, même relié » ; e2e `mes-rendez-vous` « sans session : C6, puis retour sur C7 après la connexion » |
| `/mes-rendez-vous/[id]` | session, son rendez-vous | `mes-rendez-vous/[id]/page.tsx:50-52` | e2e `mes-rendez-vous` « CA3 : … ; un autre client : introuvable » ; `db/client-account.int` « A ne voit rien de B, ni dans la liste, ni par l'identifiant (introuvable), ni pour agir » |
| Actions : répondre, rejoindre la visio | session, son rendez-vous | `mes-rendez-vous/[id]/actions.ts:26-35,62-70` | `actions.test.ts` « sans session (expirée) : C6 avec retour sur ce rendez-vous, sans rien lire », « réponse : par la porte du compte de la session, avec l'identifiant lié ; introuvable : rien de notifié » |
| Ajouter une adresse | session | page `:33-34` ; `ajouter-adresse/actions.ts:42` | `auth/attach-proven-email.int` « adresse déjà prise (majuscules comprises) : EMAIL_TAKEN… », « le code d'une adresse ne prouve pas une autre adresse », « sans session : NOT_SIGNED_IN, rien n'est envoyé » |
| Ajouter un numéro | session | page `:35-36` ; `ajouter-numero/actions.ts:52-56,92` | e2e `compte-client-email` « CA5, 027-g CA9 : numéro prouvé par un autre compte → … aucun code envoyé », « sans session : le sous-écran renvoie à C6, puis y revient » |
| Supprimer son compte | session, pas d'espace pro | `client-account-deletion/delete-client-account-action.ts:26-28` | `db/client-account-deletion.int` « CA4 : un compte qui porte un espace professionnel est refusé, rien n'est modifié » ; e2e `supprimer-compte-client` « CA4 : … » |

#### Liens personnels et réservation sans compte

| Porte d'entrée | Droit | Contrôle | Test |
|---|---|---|---|
| `/rdv/[token]` et actions | jeton `MANAGE` non expiré | `rdv/[token]/page.tsx:23,59` ; `actions.ts:31-40,69-74` | `db/client-appointment.int` « refuse un lien d'un autre usage, expiré ou inconnu », « lien de visio ou lien MANAGE expiré : NOT_FOUND, le rendez-vous à venir n'est pas annulé » ; e2e `votre-rendez-vous` « lien expiré, inconnu, mal formé ou de visio : même page… » ; `db/access-links.int` « donne accès à son rendez-vous seulement, et pour son usage seulement (CA2) » |
| `/visio/[token]` | jeton `JOIN_VIDEO` non expiré | `visio/[token]/page.tsx:52-55` | `db/client-appointment.int` « usage JOIN_VIDEO … : lit le rendez-vous de son lien, jamais celui d'un lien MANAGE » |
| POST `/api/visio/entree` | jeton `JOIN_VIDEO`, ou pro prêt et son rendez-vous | `app/api/visio/entree/route.ts:42,53-55` ; `server/video/video-entry.ts` | `video-entry.int` « CA5 : le professionnel A ne peut pas entrer dans la salle d'un rendez-vous de B », « CA1 : lien inconnu, mal formé ou d'un autre usage (MANAGE) : LINK_INVALID » ; `db/video-room.int` « A ne lit pas le rendez-vous de B et ne peut pas poser son nom de salle » ; route sans session, mise en route pas finie, corps trop grand : TB040-01 à 05 (partie 7.78) |
| `/[slug]`, `/[slug]/reserver`, réservation | public, professionnel visible | `[slug]/layout.tsx:24-25` ; `page.tsx:36-39` ; `reserver/page.tsx:37-38` ; `reserver/actions.ts:42-58` | e2e `adresse-inconnue` « professionnel en cours de suppression : la même page, sans son nom ni son thème » |
| `/[slug]/merci` et actions | témoin signé et professionnel du lien | `merci/page.tsx:59-60` ; `merci/actions.ts:37-48,90-103` | `db/booking.int` « ne renvoie que ce que C3 affiche, pour le professionnel du lien seulement » ; e2e `reserver-sans-compte` « témoin d'un professionnel rejoué chez un autre, signature changée, rendez-vous annulé : C1, sans message » |

#### Connexion, webhooks, tâche planifiée, pages publiques

| Porte d'entrée | Droit | Contrôle | Test |
|---|---|---|---|
| Connexion pro (4 actions) et client (4 actions) | public, limites de débit | `(produit)/pro/connexion/actions.ts:80,116,159,169` ; `(produit)/connexion/actions.ts:66,110,153,164` | `auth/auth.int` « code faux trois fois… », « code expiré… », « limitation de débit… » (envois) |
| `/api/auth/[...all]` | seul le retour de Google | `auth/google-callback-route.ts:51-53` | e2e `connexion-google` « seul le retour de Google est ouvert : les autres routes de Better Auth répondent 404 » |
| GET `/api/webhooks/whatsapp` | jeton de vérification | `route.ts:19-23` | `route.test.ts` « jeton faux : 403, rien de renvoyé » |
| POST `/api/webhooks/whatsapp` | signature Meta avant lecture | `server/whatsapp/whatsapp-webhook-handler.ts` (~72) | `route.test.ts` « sans base configurée, signature fausse : 401 (et non 500), la base n'est jamais ouverte » ; rejeu : `db/whatsapp-webhook.int` « un même événement reçu deux fois n'est traité qu'une fois » |
| POST `/api/webhooks/livekit` | signature LiveKit | `server/video/livekit-webhook-handler.ts:39` | `route.test.ts` « signature fausse : 401, la base n'est jamais ouverte » ; rejeu : `livekit-webhook-handler.int` « webhook reçu deux fois (même à la fois) : compté une seule fois » |
| Tâche planifiée | aucune entrée réseau | `apps/jobs/src/index.ts` | `scheduled-pass.test`, `send-due-reminders.int`, `erase-deleted-accounts.int` ; `db/account-deletion.int` « n'efface que les comptes demandés… » |
| GET `/api/apercu/[slug]/[version]` | public, professionnel visible | `server/request-professional.ts:72-75` | `preview-image-store.test` « lien inconnu ou compte en suppression : 404 » |
| Santé, langue, manifeste, sitemap, robots, aperçu Rendo, effacement du message « client supprimé » | public, aucune donnée de compte | sans objet | sans objet |

#### Cookies

| Cookie | HttpOnly | SameSite | Secure | Portée, durée |
|---|---|---|---|---|
| session `rendo.*` | oui | Lax | oui, hors localhost HTTP | site, 60 j glissants |
| `rdv_booking` (signé) | oui | Lax | si HTTPS | `/{slug}`, 1 h |
| `rdv_login_prefill` (signé) | oui | Lax | si HTTPS | `/connexion`, 10 min |
| `rdv_client_deleted` (nom du client) | oui | Lax | si HTTPS | `/pro/clients`, 60 s |
| `rdv_google_origin` | oui | Lax | si HTTPS | retour Google, 1 h |
| `agendaView` | oui | Lax | si HTTPS | `/pro`, 1 an |
| langue | oui | Lax | si HTTPS | site, 1 an |

**En-têtes** (`security-headers.ts:112-120`, posés sur `/:path*` par `next.config.ts:41-43`, donc aussi sur les réponses de données)
- CSP, `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, HSTS 2 ans.
- Tests : `security-headers.test.ts`, e2e `home` et `adresse-inconnue` ; réponses de données et pages à jeton : T029d-09.

#### Tests ajoutés par le ticket
Commandes : `pnpm --filter @rdv/web test push-subscription-actions google.int` ; `pnpm --filter @rdv/jobs test run-job-log` ; e2e `-g "029-d|cloisonnement"`. Rejouer l'envoi d'une action serveur : `captureAction` de `e2e/tests/helpers/action-replay.ts` (sans cookie, ou avec la session d'un autre compte) ; toujours finir par le vrai envoi, qui prouve que l'envoi rejoué était bien formé.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T029d-01 | suppression d'un client rejouée sans session, puis par un autre professionnel | rien n'est supprimé, ni chez l'un ni chez l'autre ; le vrai envoi supprime | `supprimer-un-client.spec.ts` |
| T029d-02 | annulation d'un rendez-vous rejouée de même | statut inchangé ; le vrai envoi annule | `rendez-vous-pro.spec.ts` |
| T029d-03 | suppression du compte rejouée sans session | aucune demande, rendez-vous gardés ; le vrai envoi l'enregistre | `supprimer-son-compte.spec.ts` |
| T029d-04 | `/pro`, clients, fiche, rendez-vous, notifications ouverts sans session, par leur adresse exacte | P1 ; la réponse ne contient pas le nom du client | `pro-connexion.spec.ts` |
| T029d-05 | visio du professionnel ouverte sans session | P1, sans le nom du client | `visio.spec.ts` |
| T029d-06 | trois actions des notifications : sans session, compte client, mise en route pas finie, compte en suppression, appareil d'un autre compte | refus, rien d'écrit ni retiré | `push-subscription-actions.int.test.ts` |
| T029d-07 | base qui refuse l'écriture au retour de Google (compte à créer, compte à relier) | erreur au journal, sans adresse, nom, numéro ni jeton ; rien de créé | `google.int.test.ts` |
| T029d-08 | base qui refuse l'écriture pendant `scheduled`, `send-reminders`, `daily-purge` (vraie commande) | code de sortie 1, sans adresse, nom ni numéro | `run-job-log.int.test.ts` |
| T029d-09 | en-têtes de sécurité sur `/api/pro/agenda` (200 et 401), `/rdv/{jeton}`, `/visio/{jeton}` ; pages à jeton | en-têtes présents ; `no-store` et `noindex` | `agenda-jour`, `votre-rendez-vous`, `visio` (`expectSecurityHeaders`) |

Non couvert : journaux des vrais services (Meta, Resend, Google, Render) ; erreurs de page non rattrapées écrites par Next.js ; adresse IP derrière Render (028) ; essai d'intrusion par un tiers.

### 7.79 Journal de la connexion et fuseau de la base (BUG-043, BUG-044)
Commandes : `pnpm --filter @rdv/web test auth-journal google.int` ; `pnpm --filter @rdv/db test client.int`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| B043-01 | contrainte de la base refusée au retour de Google, compte à créer | étape, type et codes au journal ; aucune valeur de la ligne ; aucun compte | `google.int.test.ts` (rouge avant correction) |
| B043-02 | même refus, compte à relier | de même | même fichier (rouge avant correction) |
| B043-03 | même refus, session à ouvrir : erreur que Better Auth ne rattrape pas | réponse 500, pas de session ; de même au journal | même fichier (rouge avant correction) |
| B043-04 | formes d'arguments reçues : message seul, erreur seule, erreur imbriquée (`cause`, `meta`, `errors`), objet de détails, erreur qui se contient elle-même | rien d'autre que l'étape connue, le type et les codes | `auth-journal.test.ts` |
| B043-05 | autour du `handler` : erreur levée, réponse 500, redirection | 500 vide et une ligne sûre ; signalée ; rendue telle quelle | `auth-journal.test.ts` |
| B043-06 | mêmes demandes à un Better Auth réglé pareil, avec et sans `onAPIError.throw` : 404, 400 (corps invalide, code faux), 401, 403 (compte en suppression), retours de Google refusés (302) | statut, corps et adresse identiques ; l'objet rendu garde toutes les clés et toutes les fonctions `api` | `google.int.test.ts` |
| B044-01 | base jetable réglée par défaut sur un fuseau à neuf heures d'UTC (`ALTER DATABASE`) | la connexion est en UTC | `packages/db/src/client.int.test.ts` (rouge avant correction) |
| B044-02 | même base : écriture par Prisma ; lecture, par Prisma et en SQL, d'une heure écrite par un autre programme ; `now()` comparé à une date donnée | mêmes instants, sans décalage | même fichier (rouge avant correction) |
| B044-03 | `options`, `application_name` et `PGOPTIONS` déjà réglés | gardés ; UTC l'emporte sur un autre fuseau | même fichier (rouge avant correction) |

Le fuseau d'essai n'est pas `Africa/Casablanca` : selon la date et la version des fuseaux de PostgreSQL, il vaut UTC ou UTC+1, et le test pourrait passer sans rien prouver.

Contre-épreuves (revue + QA, 24/12/2026) : 5 modifications pour le journal et 3 pour le fuseau, une par une, font échouer au moins un test ; détail dans les deux fiches.

### 7.78 Durcissement des entrées du serveur et des réglages (BUG-040, BUG-041, BUG-042) — architecture 9.3, 12.2 ; tickets 022-b, 028-a
Rien de visible, aucun texte nouveau.

**Borne de lecture de l'entrée en visio (BUG-040).** Sans base : `pnpm --filter @rdv/web test visio/entree video-entry-http read-limited`. Borne : 1 Kio. La garde du professionnel est la vraie ; session, compte et parcours d'entrée sont remplacés.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| TB040-01 | longueur annoncée au-delà de la borne | 413 `BODY_TOO_LARGE`, `private, no-store`, aucun morceau lu ; ni session, ni base, ni parcours d'entrée | `visio/entree/route.test.ts` |
| TB040-02 | longueur non annoncée | 413, lecture arrêtée au premier morceau qui dépasse (5ᵉ de 256 octets) | `visio/entree/route.test.ts` |
| TB040-05 | longueur annoncée plus petite que l'envoi réel | 413, lecture arrêtée au même endroit | `visio/entree/route.test.ts` |
| TB040-03 | borne exacte | 1 024 octets : lu normalement ; 1 025 : 413 | `visio/entree/route.test.ts` |
| TB040-04 | accès du professionnel | sans session 401 ; mise en route pas finie 403 ; prêt : identifiant tiré de la session | `visio/entree/route.test.ts` |

**Réglages, plafond des codes par e-mail, cookie de langue, adresse de retour (BUG-041).** Sans base : `pnpm --filter @rdv/domain test rate-limit.test` ; `pnpm --filter @rdv/web test production-config login-flow attach-proven-email.test pro-return-path langue/route`. Avec la base : `pnpm --filter @rdv/web test auth.int`.

| Id | Vérifié | Attendu | Test |
|---|---|---|---|
| TB041-01 | réglages réservés aux tests, en production | `FAKE_PUSH_OUTBOX_DIR`, `ENABLE_SAMPLE_PAGES`, `CSP_ALLOWS_LOCAL_VIDEO_SERVER` refusés, quelle que soit la valeur | `production-config.test.ts` |
| TB041-02 | longueur de `BETTER_AUTH_SECRET` | 32 caractères acceptés, 31 refusés (espaces autour non comptés), au démarrage seulement, jamais la valeur dans l'erreur | `production-config.test.ts` |
| TB041-03 | `LIVEKIT_URL` | `wss://` exigé ; `ws://`, `https://`, sans protocole, avec un espace ou sans hôte : refus | `production-config.test.ts` |
| TB041-04 | codes par e-mail | 10 par adresse et par jour, même valeur que par numéro WhatsApp ; 11ᵉ refusé avec `authCode.error.tooManyRequests`, sans e-mail ; permis de nouveau le lendemain | `rate-limit.test.ts`, `login-flow.test.ts`, `attach-proven-email.test.ts`, `auth.int.test.ts` |
| TB041-08 | plafond quotidien commun | un seul compteur pour P1, C6 et l'ajout d'une adresse ; de nouveau permis à 00:00 UTC | `attach-proven-email.int.test.ts` |
| TB041-05 | ordre des compteurs | adresse IP, adresse e-mail (quart d'heure), adresse e-mail (jour), les mêmes pour la connexion et pour l'ajout d'une adresse | `login-flow.test.ts`, `attach-proven-email.test.ts` |
| TB041-06 | cookie de langue | `Secure` si le site est servi en HTTPS, absent en HTTP local ; `HttpOnly`, `SameSite=Lax` | `langue/route.test.ts` |
| TB041-07 | adresse de retour du professionnel | « .. » encodé refusé, comme côté client | `pro-return-path.test.ts` |

**Second contrôle de la garde de production (BUG-042).** Sans base : `pnpm --filter @rdv/web test production-config` ; `pnpm --filter @rdv/jobs test job-environment` ; `pnpm exec vitest run tests/render-blueprint.test.ts`.

| Id | Sans `SEARCH_INDEXING=1` | Attendu | Test |
|---|---|---|---|
| TB042-01 | `SITE_URL` ou `BETTER_AUTH_URL` sur le domaine du produit (avec ou sans `www`, protocole, port, casse) | site refusé, à la construction et au démarrage | `production-config.test.ts` |
| TB042-02 | Render sert la branche `main` | site refusé ; tâches d'envoi refusées | `production-config.test.ts`, `job-environment.test.ts` |
| TB042-03 | message | ne nomme que `SEARCH_INDEXING`, aucune valeur | `production-config.test.ts`, `job-environment.test.ts` |
| TB042-04 | recette, poste local, CI sur `develop` et sur `main`, autre domaine | aucun refus | `production-config.test.ts`, `job-environment.test.ts` |
| TB042-05 | `render.yaml` | branche `develop`, aucun des trois réglages déclaré | `tests/render-blueprint.test.ts` |
| TB042-06 | site réel | construction et démarrage refusés avec les variables de Render sur `main`, acceptés sur `develop` et sans elles | essai manuel du développeur (24/12/2026) |

Contre-épreuves (revue + QA, 24/12/2026) : 12 modifications du code ou des valeurs factices, une par une, font échouer un test ; détail dans les trois fiches.

Non couvert : gros envoi et variables réelles chez l'hébergeur ; même clé d'empreinte pour tous les écrans (lecture seulement).

### 7.73 Fuseau horaire du client plus demandé ni gardé, colonne effacée (ticket 058, deux PR) — décision 25 ; ADR 006 ; loi 09-08
Commandes : `pnpm --filter @rdv/web test booking privacy` ; `pnpm --filter @rdv/db test booking` ; `pnpm --filter @rdv/jobs test send-due-reminders` ; e2e `reserver-sans-compte confidentialite compte-client-google proposition-compte-client supprimer-un-client` ; captures : `captures-058` avec `CAPTURES_DIR`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T058-01 | ancien champ caché encore envoyé (CA1) | C2 n'a plus le champ ; ajouté à la main avec « Europe/Paris » et envoyé : réservation acceptée, champ ignoré | `reserver-sans-compte.spec.ts` |
| T058-02 | navigateur réglé sur Paris (CA1) | C2 et C3 : même jour et 9 h, heure du Maroc ; instant enregistré 09:00 UTC | `reserver-sans-compte.spec.ts` |
| T058-03 | réservation enregistrée (CA2) | colonne vide, lue en SQL | test retiré avec la colonne (seconde PR) |
| T058-04 | schéma et migrations (CA3) | champ `@ignore` (première PR), puis champ retiré et migration `20261224160000_drop_client_time_zone` (seconde PR, CA5) : « No difference detected », code 0 | étape de la CI « Migrations conformes au schéma Prisma » (contre-épreuve : champ retiré du schéma → colonne signalée, échec) |
| T058-05 | heure d'un rappel | heure du Maroc, « (heure du Maroc, GMT) » | `send-due-reminders.int.test.ts` |
| T058-06 | « Confidentialité », fr et ar (CA4) | quatre données du client, numérotées sans trou ; aucun mot sur le fuseau ; nouvelle date avec et sans compte client | `privacy-texts.test.ts`, `confidentialite.spec.ts`, `compte-client-google.spec.ts`, `proposition-compte-client.spec.ts` |
| T058-07 | scripts lents (BUG-010) | `data-hydrated` absent puis présent ; réservation enregistrée | `reserver-sans-compte.spec.ts` |
| T058-08 | effacement de la colonne sur une base remplie (CA6) | base jetable, 7 premières migrations, démonstration et 1 200 rendez-vous de plus (900 avec un fuseau) ; après la migration, mêmes nombres de lignes et mêmes empreintes MD5 pour les 15 tables, hors `clientTimeZone` ; schéma : seule cette colonne disparaît | essai à la main, seconde PR |
| T058-09 | version en ligne pendant le déploiement | client Prisma de la première PR sur une base sans la colonne : tous les tests d'intégration de `packages/db` passent, sauf T058-03 qui la lisait exprès | essai à la main, seconde PR |

Non couvert : migration sur la base de la recette (à constater au déploiement).

### 7.72 Plan Render de production (ticket 028-b) — architecture 5.4, 12.2 ; ADR 002
Sans base ni réseau : `pnpm exec vitest run tests/render-production-blueprint.test.ts`. Contre-épreuve : 20 modifications du plan ou des gardes, une par une, font chacune échouer le test (2026-12-24).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T028b-01 | services | site, tâche planifiée et base seulement ; branche `main` et Francfort partout ; offres et disque chiffrés en tête du fichier | `render-production-blueprint.test.ts` |
| T028b-02 | commandes | migrations dans `preDeployCommand`, identiques au script `db:deploy` ; jamais `db:seed` ; pas de `preDeployCommand` sur la tâche | idem |
| T028b-03 | secrets | en clair, seulement des réglages publics à leur valeur exacte ; tout le reste en `sync: false` ou fourni par Render ; aucune adresse de base ni e-mail | idem |
| T028b-04 | réglages de recette | ni `DEMO_DATA`, ni `FAKE_*`, ni `STAGING_*`, ni `PUSH_MODE` | idem |
| T028b-05 | lien avec les gardes du 028-a | liste identique des deux côtés ; un réglage ajouté ou retiré d'un seul côté fait échouer | idem |
| T028b-06 | les vraies gardes, avec des valeurs factices | plan complet : aucun refus ; chaque réglage obligatoire retiré : refus qui le nomme | idem |
| T028b-07 | base fermée à Internet, PostgreSQL 18 | `ipAllowList: []` | idem |
| T028b-08 | schéma officiel de Render (https://render.com/schema/render.yaml.json) | fichier valide ; une offre inconnue est refusée | à la main, 2026-12-24 |
| T028b-09 | `preDeployCommand` sur une base vide, puis une seconde fois | migrations appliquées, puis rien à faire | à la main (base jetable locale), 2026-12-24 |

Non couvert : comportement réel chez Render (création du Blueprint, installation de pnpm, premier passage de la tâche) ; ticket 028.

### 7.77 Captures et visuels de la fiche Play Store (ticket 026-b) — périmètre point 7 ; ADR 001, 007
Commandes : `docs/play-store/visuels/LISEZMOI.md`, partie 0. Hors suite : la spec ne tourne qu'avec `CAPTURES_DIR`, et seulement lancée par sa commande, qui arrête l'horloge du site (`e2e/scripts/fixed-clock.cjs`). Le contrôle des images tourne dans `pnpm test`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T026b-01 | chaque image versionnée (CA1) | dimensions, PNG 8 bits par couleur, sans alpha (icône : 32 bits), poids admis, aucune métadonnée | `tests/play-store-visuals.test.ts` |
| T026b-02 | image en trop ou manquante dans le dossier | échec | idem |
| T026b-03 | icône | identique à celle de l'appli installée (023) | idem |
| T026b-04 | six écrans, fr et ar (CA2, CA3) | thème « Argile », aucune adresse locale dans le texte affiché, caméra coupée | `captures-play-store.spec.ts` |
| T026b-05 | deux lancements (CA4) | fichiers identiques | à la main, 24/12/2026 : 12 sur 12 |
| T026b-06 | sans `CAPTURES_DIR` (CA5) | 2 tests sautés | à la main, 24/12/2026 |
| T026b-07 | avec `CAPTURES_DIR`, sans la commande | refus « Horloge non arrêtée », aucune image écrite | à la main, 24/12/2026 |

Contre-épreuve : l'icône copiée à la place d'une capture fait échouer T026b-01 sur ce fichier.

Non couvert : ce que montrent les images (regardées une à une avant d'être versionnées).

### 7.80 Ponctuation après un mot latin en arabe (BUG-034), numéro d'un seul tenant sur C3 (BUG-035) — `principes.md` partie 5 ; tickets 015, 024, 037
Commandes : `pnpm --filter @rdv/web test isolated-latin` ; e2e `ponctuation-arabe` et `reserver-sans-compte -g "BUG-035"` (après `pnpm --filter @rdv/web build:e2e`) ; captures : `captures-bug034` et `captures-bug035` avec `CAPTURES_DIR`.

Mesure commune : `support/text-direction.ts`. La position de chaque signe est lue à l'écran, caractère par caractère (`Range`), et comparée à celle du caractère latin ou du chiffre qui le précède, même si le signe est dans un autre élément. Le sens attendu est celui du `lang` le plus proche. Chaque écran est mesuré à 320 px, police normale puis à 200 %.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| B034-01 | règle d'isolation (CA1 à CA4) | point final hors du `<bdi>` ; « cndp.ma », « iOS 16.4 », « iPhone 16 » et « Exemple SARL » d'un seul tenant ; texte lu inchangé ; français tel quel | `isolated-latin.test.tsx` (rouge avant correction) |
| B034-02 | « Confidentialité », fr et ar (CA5) | « … Rendo. » (deux fois) et « … cndp.ma. » : point à gauche du mot en arabe, à droite en français ; avec le compte client, « … Google. » | e2e, 4 projets de chacun des deux serveurs (rouge en arabe avant correction) |
| B034-03 | « Notifications », fr et ar | navigateur sans notifications : « … Rendo. », « … Safari. » ; iPhone bloqué : « … iPhone. » | e2e, 4 projets (rouge en arabe avant correction) |
| B034-04 | autres écrans en arabe | présentation, suppression du compte, P1, C1, C2, C4, agenda, rendez-vous, clients, lien, créneaux, réglages, compte, thème : aucun signe du mauvais côté | e2e, 4 projets (déjà vrai avant correction) |
| B035-01 | C3, numéro marocain puis étranger, deux rappels puis un seul, fr et ar (CA1, CA2) | une seule ligne à 1280, 360 et 320 px (`lineCountOf`) ; arabe en « Encre », où le numéro se coupait à 1280 px | `reserver-sans-compte.spec.ts`, 4 projets (rouge avant correction) |
| B035-02 | mêmes cas, point qui suit (CA3, CA5) | sur la ligne du numéro et du bon côté ; phrase lue inchangée | mêmes tests |
| B035-03 | 320 px à 200 % (CA4) | ni débordement ni défilement ; numéro coupé seulement s'il est plus large que la ligne | mêmes tests, `layoutProblems` |

Contre-épreuve (revue + QA) : ancienne règle d'isolation remise → B034-01 à 03 échouent en arabe ; bloc `inline-block` retiré → B035-01 échoue.

Mesurés une fois par la revue + QA, sans test permanent : C6, C7 vide, visio et page hors ligne en arabe (rien du mauvais côté) ; C3 dans les trois thèmes, à 320, 375 et 1280 px. Non couvert : appareil réel ; e-mails en arabe : 7.82.

### 7.82 « Rendo » isolé dans les e-mails en arabe (BUG-048) — `principes.md` partie 5 ; tickets 012-b, 027-e
Commandes : `pnpm --filter @rdv/i18n test text-isolation push-messages` ; `pnpm --filter @rdv/web test login-code-email` ; e2e `pro-connexion -g "BUG-048"` (après `pnpm --filter @rdv/web build:e2e`).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| B048-01 | les deux e-mails en arabe | « Rendo » entre U+2068 et U+2069, une seule fois ; objet sans caractère invisible ; code entre une espace et la fin de la ligne | `login-code-email.test.ts` (rouge avant correction) |
| B048-02 | les deux e-mails en français | textes exacts inchangés, aucun caractère invisible | même fichier |
| B048-03 | e-mail de connexion reçu, mis en HTML | deux-points à gauche de « Rendo », sur sa ligne ; code à gauche du nom | `pro-connexion.spec.ts`, 4 projets (rouge avant correction) |
| B048-04 | fonction commune aux notifications et aux e-mails | arabe isolé, français tel quel ; texte des notifications inchangé | `text-isolation.test.ts`, `push-messages.test.ts` |

Contre-épreuve (revue + QA) : isolation retirée → B048-01 et B048-03 échouent, Chromium et WebKit.

Non couvert : vraies messageries (ticket 012).

### 7.83 Contrastes réellement lus par le contrôle axe (BUG-036) — accessibilité « courant » ; ADR 007 ; décision de l'architecte du 2026-12-24 (fiche BUG-036)
Commandes : e2e `controle-axe` et `axe-tous-les-ecrans -g "BUG-036"` (après `pnpm --filter @rdv/web build:e2e`).

`blockingAxeViolations` (`support/page-checks.ts`) fait lire à axe les textes arabes et C1 sur ordinateur (la bande du haut est remplacée par un vrai élément identique), remet tout en place, et échoue si la page montre du texte sans qu'aucun contraste ait été mesuré. Exception : option `noReadableContrastReason` de l'appel, avec sa raison. Aucun écran n'en a besoin.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| B036-01 | texte sur un dégradé, seul puis avec un texte réservé aux lecteurs d'écran | « color-contrast : aucun contraste lu (1 à vérifier à la main) » | `controle-axe`, 4 projets (rouge avant correction) |
| B036-02 | même page avec l'exception, puis avec un texte trop clair en plus | aucun échec, puis la violation signalée | `controle-axe`, 4 projets |
| B036-03 | page sans texte ; textes cachés, réservés aux lecteurs d'écran ou sans lettre ni chiffre ; contrôles désactivés et leurs libellés | aucun échec | `controle-axe`, 4 projets |
| B036-04 | après l'analyse, réussie ou interrompue | `getImageData` d'origine, bande de C1, aucun style ni trace en plus | `controle-axe`, 4 projets (analyse interrompue : rouge avant correction, faute de mise en place) |
| B036-05 | contraste abîmé : arabe dans l'identité du produit et en « Encre », C1 sur ordinateur | violation `color-contrast` | `axe-tous-les-ecrans`, Chromium (rouge avant correction) |
| B036-06 | texte posé sur la bande du haut assombrie : page d'essai, puis lien de langue de C1 | comparé à la bande, pas au fond de la page : violation | `controle-axe`, 4 projets ; `axe-tous-les-ecrans`, Chromium (rouge sans la bande de remplacement) |

**Toutes les specs qui appellent l'aide, Chromium et WebKit (24/12/2026)** : aucune violation, aucun écran sans contraste lu. Exception : la salle de visio, non vérifiée en local (détail dans la fiche) ; à lire dans la CI.

Limite : une lecture **partielle** (un nom en lettres latines lu, tout l'arabe sauté) n'est pas signalée ; B036-05 garde ce cas. À relancer à chaque montée d'axe-core.

### 7.75 Parcours de bout en bout, tous interrupteurs allumés (ticket 029-a) — périmètre points 1 à 7 et précisions ; architecture, partie 11

**Stratégie.** Un cinquième serveur (port +4, projets « …-all-on ») est réglé comme la future production : `AGENDA_VIEWS_VISIBLE`, `REMINDERS_VISIBLE`, `VIDEO_VISIBLE`, `CLIENT_ACCOUNT_VISIBLE` et `PRO_WHATSAPP_LOGIN_VISIBLE` allumés, services faux, LiveKit local, abonnement ouvert avec des valeurs fictives (ticket 059-i), garde de production éteinte (`SEARCH_INDEXING` vide). Il a **sa propre base** (`…_all_on`) : la tâche planifiée lancée par un parcours traite toute la base, elle ne doit pas envoyer les messages des autres tests.

Les parcours ne vérifient pas ce que les specs d'écran prouvent déjà (textes exacts, refus, mise en page) : ils suivent une personne jusqu'à ce que **l'autre** voie le résultat.

**Commandes** : `pnpm test:e2e parcours-` ; visio : `docker compose --profile livekit up -d livekit` avant.

**Aides** (`e2e/tests/helpers/`) :
- `all-on.ts` : `test` (base du cinquième serveur), `allOn("<projet>", …)` (marque `@all-on:<projet>`), les deux personnes, la réservation, les messages reçus. Les textes sont lus dans les fichiers de traduction : le même parcours tourne en français et en arabe.
- `letTimePass` : « le temps passe » pour **un** rendez-vous. Toutes ses dates reculent d'autant ; l'horloge n'est pas touchée, donc aucune dépendance à l'heure ni aux autres parcours. Deux rendez-vous d'un même professionnel ne peuvent pas arriver à la même heure (contrainte de la base).
- `scheduled-pass.mjs` : un passage du **vrai** `runScheduledPass` (`apps/jobs`), un seul à la fois. Seul écart avec l'hébergeur : le faux WhatsApp dépose ses messages dans un dossier, pour que le test suive les liens et les boutons du message.

#### Parcours et répartition
Chaque parcours tourne deux fois, une fois par langue, avec un autre moteur ou un autre format. L'autre personne est toujours au format opposé (téléphone ↔ ordinateur). Raison : les quatre projets × deux langues sont déjà couverts écran par écran ; ici, chaque valeur (moteur, format, langue) est couverte plusieurs fois et chaque point l'est en `fr` et en `ar`, pour 24 tests au lieu de 96.

| Id | Parcours | `fr` | `ar` | Spec |
|---|---|---|---|---|
| T029a-01 | présentation → compte → profil et numéro prouvé → créneaux → lien → réservation sans compte (réseau lent, coupure à l'envoi) → agenda sans recharger, notification, « Semaine » | chromium-desktop | webkit-phone | `parcours-reservation` |
| T029a-02 | modes inversés dans les créneaux → C1 → C3 → agenda → rappel sur place sans bouton de visio, rappel visio avec | webkit-phone | chromium-desktop | `parcours-reservation` |
| T029a-03 | rien avant l'heure → rappel de la veille → « Je confirme » dans WhatsApp → professionnel (notification, agenda, « Lu ») → rappel d'une heure avant, un seul → lien du message → annulation → professionnel | chromium-phone | webkit-desktop | `parcours-rappels-et-visio` |
| T029a-04 | rappel → « J'annule » dans WhatsApp → agenda du professionnel, plus aucun rappel | webkit-phone | chromium-desktop | `parcours-rappels-et-visio` |
| T029a-05 | rappel → visio ouverte par le lien du message ; professionnel depuis l'agenda ; images dans les deux sens ; coupure puis reprise ; fin | chromium-phone | chromium-desktop | `parcours-rappels-et-visio` |
| T029a-06 | le professionnel annule → message WhatsApp → heure de nouveau libre, aucun rappel, pas de notification de son propre geste | webkit-desktop | chromium-phone | `parcours-rappels-et-visio` |
| T029a-07 | trois réservations d'un même numéro → nombre de rendez-vous, une seule fiche, à venir et historique | chromium-desktop | webkit-phone | `parcours-historique-et-compte` |
| T029a-08 | deux professionnels → compte client depuis C3 → « Mes rendez-vous » → confirmation vue par la professionnelle → compte supprimé, rendez-vous gardés, rappel envoyé | webkit-phone | chromium-desktop | `parcours-historique-et-compte` |
| T029a-09 | thème choisi → C1, C2, C3 et lien du rappel ; « Confidentialité » et connexions à l'identité du produit | chromium-phone | webkit-desktop | `parcours-historique-et-compte` |
| T029a-10 | ancien nom dans le premier rappel → nom corrigé → nouveau nom dans le suivant et sur la page | webkit-desktop | chromium-phone | `parcours-corriger-supprimer` |
| T029a-11 | client supprimé → heure libre, lien du rappel mort, aucun message, plus rien en base | chromium-desktop | webkit-phone | `parcours-corriger-supprimer` |
| T029a-12 | compte de professionnel supprimé → client prévenu, tout effacé par la tâche, page 404, même adresse = compte neuf | webkit-phone | chromium-desktop | `parcours-corriger-supprimer` |

T029a-05 reste sur Chromium : le WebKit de Playwright n'a pas WebRTC sous Windows (BUG-016). Safari est à vérifier sur un iPhone (029).

#### Point du périmètre → specs
| Point ou précision | Parcours complet | Specs d'écran (non réécrites) |
|---|---|---|
| 1. Compte et créneaux | T029a-01 | `presentation`, `pro-connexion`, `connexion-google`, `votre-profil`, `preuve-du-numero`, `vos-creneaux` |
| 2. Lien de réservation | T029a-01 | `votre-lien`, `apercu-du-lien` |
| 3. Réservation sans compte, vue dans l'agenda | T029a-01 | `choisir-un-creneau`, `reserver-sans-compte`, `agenda-jour`, `agenda-semaine`, `agenda-mois` |
| 4. Rappel WhatsApp, « je confirme / j'annule » | T029a-03, 04 | `etat-des-rappels`, `votre-rendez-vous`, `suivi-envoi-et-code-email`, `numero-sans-whatsapp` |
| 5. Visio depuis le rappel | T029a-05 | `rejoindre-la-visio`, `visio`, `visio-erreurs` |
| 6. Historique et nombre de rendez-vous | T029a-07 | `vos-clients`, `rendez-vous-pro` |
| 7. Français et arabe, web et appli | tous, `fr` et `ar` | `lien-de-langue`, `reglages`, `site-installable`, `appli-android` (appli installée : essai réel, 029) |
| Deux rappels | T029a-03 | `etat-des-rappels` ; `send-due-reminders.int.test.ts` |
| Notification du professionnel | T029a-01, 03 | `notifications` |
| Annulation par le professionnel | T029a-06 | `rendez-vous-pro` |
| Compte client | T029a-08 | `compte-client-connexion`, `compte-client-email`, `compte-client-google`, `mes-rendez-vous`, `ajouter-adresse`, `proposition-compte-client` |
| Thèmes | T029a-09 | `menu-theme`, `theme-du-professionnel`, `themes` |
| Confidentialité | T029a-09 | `confidentialite` |
| Visio et sur place par plage | T029a-02 | `vos-creneaux`, `choisir-un-creneau` |
| Corriger son nom | T029a-10 | `votre-compte` |
| Supprimer un client | T029a-11 | `supprimer-un-client` |
| Supprimer son compte (professionnel) | T029a-12 | `supprimer-son-compte` |
| Supprimer son compte (client) | T029a-08 | `supprimer-compte-client` |

#### Contre-épreuves (2026-12-24)
Douze défauts posés ensemble dans le code, un par parcours, puis annulés (`git diff` vide ensuite). Les 24 tests ont échoué, chacun sur la vérification visée.

| Id | Défaut posé | Échec obtenu |
|---|---|---|
| T029a-01 | l'agenda ne se met plus à jour au retour sur l'onglet | rendez-vous absent de l'agenda |
| T029a-02 | la tâche ignore le mode du rendez-vous | `rappel_visio` au lieu de `rappel_sur_place` |
| T029a-03, 04 | boutons du message WhatsApp non reconnus | pas de notification de confirmation ; statut resté « Réservé » |
| T029a-05 | le bouton « Rejoindre la visio » porte le mauvais jeton | bouton « Entrer dans la visio » absent |
| T029a-06 | message d'annulation jamais créé | aucun message reçu |
| T029a-07 | rendez-vous annulés comptés | 3 au lieu de 2 |
| T029a-08 | supprimer le compte client efface ses rendez-vous | rendez-vous introuvable |
| T029a-09 | page du lien du rappel au thème par défaut | « Argile » au lieu de « Encre » |
| T029a-10 | nom corrigé non enregistré | ancien nom dans le second rappel |
| T029a-11 | client non effacé | heure toujours prise |
| T029a-12 | la tâche n'efface plus les comptes | compte encore en base |

Contre-épreuves de la revue (chaque interrupteur éteint seul, heure et langue des messages, notifications, ordre de la tâche) : fiche 029-a, « Revue + QA ».

**Garde-fou** : `tests/e2e-all-on-server.test.ts` compare le cinquième serveur aux interrupteurs de la production (`VISIBLE_SETTINGS`) ; un interrupteur ajouté d'un seul côté le fait échouer.

**Non couvert** : vrais services (WhatsApp, e-mail, notification sur un téléphone), Safari et iPhone, appli Android installée : essais réels du 029.

### 7.76 Contrôle axe de tous les écrans (ticket 029-b) — accessibilité « courant » ; architecture, partie 11 ; ADR 007

**Méthode.** L'inventaire est relevé à l'exécution, pas à la lecture : l'aide `blockingAxeViolations` a été modifiée le temps d'un lancement pour noter chaque analyse (spec, adresse, thème, langue, largeur, titre, messages, champs en erreur). Résultat sous Chromium, téléphone et ordinateur : 996 analyses dans 43 specs, puis 100 dans `axe-tous-les-ecrans.spec.ts`. Les mêmes specs tournent aussi sous WebKit en CI, sauf la nouvelle, la visio et l'essai axe de `reserver-sans-compte` (C2 n'est donc analysé que sous Chromium).

**Lecture du tableau.** A « Argile », B « Nuit et safran », C « Encre », P identité du produit. « 3 × fr/ar » : les trois thèmes, chacun en `fr` et en `ar`. Téléphone et ordinateur partout, sauf mention. **En gras** : ajouté par ce ticket.

#### Écran × thème × langue → spec
| Écran | Thèmes et langues | États | Spec |
|---|---|---|---|
| C1 Choisir un créneau | 3 × fr/ar | avec des heures | `choisir-un-creneau` |
| | **A ar, B fr (téléphone), C ar (ordinateur)** | **heure prise entre-temps, aucun créneau, créneaux illisibles** | **`axe-tous-les-ecrans`** |
| C2 Vos coordonnées | 3 × fr/ar | vide, en erreur | `reserver-sans-compte` |
| C3 Rendez-vous réservé | 3 × fr/ar | avec la proposition de compte ; sans elle (320 px à 200 %) | `proposition-compte-client`, `reserver-sans-compte` |
| | C fr/ar | client connecté : même numéro, autre numéro | `proposition-compte-client` |
| C4 Votre rendez-vous | 3 × fr/ar | réservé (320 px, normal et à 200 %) ; réservé, A et C aux deux formats | `proposition-compte-client`, `votre-rendez-vous` |
| | A, B, C fr ; C ar | visio ouverte | `rejoindre-la-visio` |
| | A fr | confirmé, encadré d'annulation, annulé | `votre-rendez-vous` |
| | **A ar, B fr (téléphone), C ar (ordinateur)** | **confirmé, encadré d'annulation ouvert, annulé par chacun, commencé, passé** | **`axe-tous-les-ecrans`** |
| C4 depuis C7 | B ar, C fr, **A fr/ar** | réservé | `mes-rendez-vous`, **`axe-tous-les-ecrans`** |
| C5 entrée | A, B, C fr ; C ar | caméra et micro prêts ; refusés (B, C) | `visio` |
| | A fr, **B fr, A et C ar** | caméra coupée | `visio`, **`axe-tous-les-ecrans`** |
| C5 pages d'état | A, B, C fr et A ar : annulé ; A fr, B ar : trop tôt ; A fr, C ar : terminé, autre navigateur | | `visio-erreurs` |
| C5 salle | A fr, C ar (couleurs communes aux trois thèmes, `common.css`) | attente, à deux, reconnexion, coupée, autre appareil | `visio`, `visio-erreurs` |
| C6 Connexion du client | P fr/ar | numéro, e-mail, code, Google refusé, numéro sans WhatsApp | `compte-client-connexion`, `compte-client-email`, `compte-client-google`, `numero-sans-whatsapp` |
| | **P fr (téléphone), ar (ordinateur)** | **numéro refusé, code faux** | **`axe-tous-les-ecrans`** |
| C7 Mes rendez-vous | P fr/ar | liste, encadré de suppression ; vide en fr | `mes-rendez-vous`, `supprimer-compte-client` |
| | **P fr (téléphone), ar (ordinateur)** | **vide** | **`axe-tous-les-ecrans`** |
| C7, ajouter un numéro, une adresse | P fr/ar | saisie, code, erreur | `compte-client-email`, `ajouter-adresse`, `suivi-envoi-et-code-email` |
| P1 Connexion | P fr/ar | e-mail, WhatsApp, code par e-mail, Google refusé ; erreur en fr | `pro-connexion`, `connexion-whatsapp-pro`, `connexion-google` |
| | **P fr (téléphone), ar (ordinateur)** | **WhatsApp : numéro refusé, code, code faux** | **`axe-tous-les-ecrans`** |
| P2 Votre profil | 3 × fr/ar | vide, en erreur | `votre-profil`, `logo-espace-pro` |
| | A fr/ar | code du numéro, code de l'adresse, codes suspendus | `preuve-du-numero`, `connexion-whatsapp-pro`, `suivi-envoi-et-code-email` |
| | **A fr, C ar (ordinateur), B ar (téléphone)** | **code du numéro, code faux** | **`axe-tous-les-ecrans`** |
| P3 Vos créneaux (et depuis P9) | 3 × fr/ar ; depuis P9, A fr/ar | rempli, en erreur | `vos-creneaux`, `reglages` |
| P4 Votre lien | 3 × fr/ar | copie refusée | `votre-lien` |
| P5 Votre agenda | 3 × fr/ar | jour, semaine, mois ; agenda vide, sans créneaux ; chargement | `agenda-jour`, `agenda-semaine`, `agenda-mois`, `indicateur-de-chargement` |
| P6 Rendez-vous | 3 × fr/ar | à venir, encadré d'annulation, annulé, état des messages | `rendez-vous-pro`, `etat-des-rappels` |
| P7 Vos clients | A, B, C fr ; A ar | liste ; vide, sans résultat (A fr) | `vos-clients` |
| | **A fr, C ar (ordinateur), B ar (téléphone)** | **vide, liste, sans résultat** | **`axe-tous-les-ecrans`** |
| P8 Fiche d'un client | A, B, C fr ; C ar | fiche, encadré de suppression | `vos-clients`, `supprimer-un-client` |
| | **A fr, C ar (ordinateur), B ar (téléphone)** | **rien à venir** | **`axe-tous-les-ecrans`** |
| P6 et P8 introuvables | **A fr, C ar (ordinateur), B ar (téléphone)** | | **`axe-tous-les-ecrans`** |
| P9 Réglages | 3 × fr/ar | | `reglages` |
| P9 Notifications | A, B, C fr | à activer, activées | `notifications` |
| | **A fr, C ar (ordinateur), B ar (téléphone)** | **à activer, puis activées (A, C) ou bloquées (B)** | **`axe-tous-les-ecrans`** |
| P9 Connexion par WhatsApp | A fr/ar ; C fr/ar | chaque temps ; numéro sans WhatsApp (C) | `reglages-whatsapp`, `suivi-envoi-et-code-email` |
| | **A fr, C ar (ordinateur), B ar (téléphone)** | **numéro actuel, refus, code faux** | **`axe-tous-les-ecrans`** |
| P10 Thème | 3 × fr/ar | thème actuel, autre thème choisi | `menu-theme` |
| P11 Votre compte | 3 × fr/ar | compte, encadré de suppression | `votre-compte`, `supprimer-son-compte` |
| | **A fr, C ar (ordinateur), B ar (téléphone)** | **nom vide, enregistré** | **`axe-tous-les-ecrans`** |
| Menu de l'espace, 320 px à 200 % | 3 × fr/ar fermé ; **A fr, B ar, C ar ouvert** | | `indicateur-de-chargement`, **`axe-tous-les-ecrans`** |
| Page de présentation | P fr/ar | | `presentation` |
| « Confidentialité » | P fr/ar | selon les interrupteurs | `confidentialite`, `proposition-compte-client` |
| `/suppression-compte` | P fr/ar | | `supprimer-son-compte`, `proposition-compte-client` |
| Compte supprimé, client | P fr/ar | | `supprimer-compte-client` |
| Compte supprimé, professionnel | **P fr (téléphone), ar (ordinateur)** | | **`axe-tous-les-ecrans`** |
| « Introuvable » | P fr, ar, bilingue | | `adresse-inconnue` |
| « Lien expiré » | P fr, bilingue ; **P fr (téléphone), ar (ordinateur)** | | `votre-rendez-vous`, **`axe-tous-les-ecrans`** |
| Page d'erreur imprévue | **P fr (téléphone), ar (ordinateur)** | | **`axe-tous-les-ecrans`** |
| Page hors ligne | P, bilingue | | `site-installable` |

**Cases laissées volontairement**
- C1 à C7, P1 à P11 : tout état n'est pas croisé avec chaque thème, langue et format (la fiche ne le demande pas). Les composants communs (boutons, champs, encadrés d'erreur, de réussite et d'information) le sont, sur la page d'exemple : `themes`, trois thèmes et identité du produit, `fr` et `ar`.
- Message « n'a pas pu s'afficher » de C7 et de P4 à P8 : il demande une panne de la base. C'est l'encadré d'erreur commun, contrôlé sur la page d'exemple et, dans C1, par la nouvelle spec.
- C5 en salle, thème B : les couleurs de la salle ne dépendent pas du thème.
- WebKit pour la nouvelle spec : axe lit le même HTML et les mêmes couleurs ; les specs existantes y tournent déjà.

#### Tests ajoutés
| Id | Test | Analyses |
|---|---|---|
| T029b-01 | client, un test par thème : états de C1, C4, C5 | 30 |
| T029b-02 | professionnel, un test par thème : états de P2, P6 à P9, P11, menu ouvert | 48 |
| T029b-03 | identité du produit, un test par langue : P1, C6, C7, lien expiré, compte supprimé, page d'erreur | 22 |
| T029b-04 | BUG-036, trois tests réactivés avec la correction (7.83) | 3 |

Cinquième serveur (`@all-on:…`), un seul projet par test. Avant chaque analyse : titre exact, thème, langue, sens, polices chargées, transitions finies. `expect.soft` : une violation n'empêche pas de contrôler les états suivants, et le rapport nomme l'état.

#### Contrastes qu'axe n'examinait pas (BUG-036)
Une analyse sans violation ne prouve pas que les contrastes ont été lus. Deux cas silencieux, trouvés par la contre-épreuve :
- **texte arabe en « Encre » et dans l'identité du produit** : axe prend ces polices à lettres liées pour des polices d'icônes et saute le texte ;
- **C1 sur ordinateur, trois thèmes** : la bande décorative du haut (`::before`) rend toute la page « à vérifier à la main ».

`judgeAllContrasts` contourne les deux, sans couper de règle, depuis le BUG-036 dans l'aide commune, donc pour toutes les specs (7.83).

**Reste « à vérifier à la main » pour axe** (ni réussite ni violation) : texte en partie sous une barre fixe (menu du bas, barre d'action) et miniatures de P10. Les couleurs des thèmes sont vérifiées par le calcul dans les tests des jetons (ADR 007).

#### Contre-épreuve (2026-12-24)
Couleur du texte remplacée par celle des bordures (1,2:1) à six endroits : C1 sans créneau, P6 et P8 introuvables, lien expiré, compte de professionnel supprimé, page d'erreur.
| Essai | Résultat |
|---|---|
| première version de la spec | 5 tests sur 8 échouent ; les 3 autres, en arabe sur ordinateur, passent à tort : c'est ce qui a révélé BUG-036 |
| avec `judgeAllContrasts` | 8 sur 8 échouent, et les 15 états abîmés sont tous nommés |
| code restauré (`git diff` vide), site reconstruit | 8 sur 8 passent |

**Non couvert** : clavier, police à 200 %, TalkBack et VoiceOver à la main (029).
### 7.81 Tests intermittents et journal d'un refus de Google (BUG-045, BUG-046, BUG-047)
Commandes : `pnpm test:e2e reseau-ferme google pro-connexion` ; `pnpm --filter @rdv/web test auth-journal google.int`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| B045-01 | adresse extérieure demandée par la page, par un contexte ouvert à la main et par son client HTTP | échec ; le site, lui, répond | `reseau-ferme.spec.ts` (rouge sans le mandataire) |
| B045-02 | Google sans JavaScript, sur P1 et sur C6 | réponse 303 vers Google avec la clé factice, lue sans être suivie | `connexion-google.spec.ts`, `compte-client-google.spec.ts` |
| B046-01 | sixième code demandé, en français et en arabe, même si un quart d'heure passe pendant le test | cinq envois comptés, le sixième refusé | `pro-connexion.spec.ts` |
| B047-01 | Google refuse l'échange, parcours complet | statut et motif au journal ; ni texte libre, ni code, ni clé ; retour sur P1 | `google.int.test.ts` (rouge avant correction) |
| B047-02 | motif ou statut inconnu | « non répertorié » ; statut absent | `auth-journal.test.ts` |
| B047-03 | codes connus de PostgreSQL, Prisma, Node.js et Rendo ; mots et nombres inconnus | gardés ; « non répertorié » | même fichier |

**Règle pour les nouveaux tests** : aucun test ne sort de la machine (`e2e/tests/support/closed-network.ts`). Un test qui attend un refus de débit ne doit pas dépendre de l'heure : les limites se comptent par quart d'heure d'horloge (`holdEmailCodeCount`).

Mesures avant et après, sous WebKit : dans les fiches BUG-045 et BUG-046.

Contre-épreuves de la revue + QA (24/12/2026), toutes annulées : plafond des codes retiré, porté à 6 ou baissé à 4 (B046-01 rouge) ; mandataire retiré (B045-01 rouge) ; codes ou motif écrits sans contrôle (B047-02 et B047-03 rouges). Numéros de test sans doublon : BUG-050. Tests d'intégration encore liés à l'heure : BUG-051. Test axe de `agenda-mois`, lent : BUG-049.

### 7.84 Tests qui dépendaient de l'heure ou de la vitesse du poste (BUG-049, BUG-051)
Commandes : `pnpm --filter @rdv/web test auth.int whatsapp-code.int phone-proof.int booking-services.int` ; `pnpm test:e2e agenda-jour agenda-mois reserver-sans-compte`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| B051-01 | limites par adresse e-mail, numéro et adresse IP, comptées à une heure fixe | refus au premier envoi de trop, à toute heure ; rouge si le plafond change | `auth.int`, `whatsapp-code.int`, `phone-proof.int`, `booking-services.int` |
| B051-02 | plafond général des codes WhatsApp, à une heure fixe | envoi suspendu ; rouge si le plafond change | `whatsapp-code.int`, `phone-proof.int` |
| B051-03 | réservation à moins de 24 h, quelle que soit l'heure du test | rappel de la veille sauté, un seul rappel annoncé | `reserver-sans-compte.spec.ts` |
| B049-01 | agenda ouvert, page lente à démarrer | aucune mise à jour avant 30 s d'horloge de la page, une à 30 s | `agenda-jour.spec.ts` |
| B049-02 | contrôle axe de l'agenda, un test par thème | 20 écrans par thème, 60 en tout, aucune violation bloquante | `agenda-mois.spec.ts` |

**Règle pour les nouveaux tests** : un test d'intégration qui attend un refus de débit donne une heure fixe à `consumeRateLimit`. Un test qui avance l'horloge de la page l'arrête avant de charger la page.

Épreuves avant et après : dans les fiches BUG-049 et BUG-051.

Contre-épreuves de la revue + QA (24/12/2026), toutes annulées : plafonds baissés de 1 ou portés très haut (B051-01 et B051-02 rouges) ; créneau à 30 h (B051-03 rouge) ; mise à jour de l'agenda retirée, à 10 s ou à 35 s (B049-01 rouge).

### 7.85 Page « hors ligne » quand c'est Rendo qui ne répond pas (BUG-052) — complète la partie 7.42
Commandes : `pnpm --filter @rdv/web test offline-page service-worker` ; `pnpm test:e2e site-installable`. Captures des deux cas : `captures-bug052.spec.ts` (hors CI, `CAPTURES_DIR`).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| B052-01 | site arrêté, navigateur connecté, service worker réel | textes « injoignable » fr et ar, titre d'onglet compris ; 503 de la page hors ligne ; aucun cache | `site-installable.spec.ts` (Chromium) |
| B052-02 | `navigator.onLine` faux | textes du ticket 023 inchangés, Wi-Fi barré | `offline-page.test.ts`, `site-installable.spec.ts` |
| B052-03 | l'état change, puis « Réessayer » raté | tout passe au cas lu **après** l'échec, dans les deux sens et les deux langues ; encadré dans le bloc touché, focus gardé | `site-installable.spec.ts` |
| B052-04 | cas « injoignable », page laissée ouverte dix minutes | aucune requête ; phrase « Elle s'ouvrira toute seule… » absente, aussi pour le lecteur d'écran | `site-installable.spec.ts` |
| B052-05 | deux événements `online` | un seul rechargement | `site-installable.spec.ts` |
| B052-06 | ouverture | cas choisi dans l'en-tête, avant le corps : pas de clignotement | `offline-page.test.ts` |
| B052-07 | 320 px à 200 %, et ordinateur, dans les deux cas | rien de coupé, encadré compris ; axe à 320 px | `site-installable.spec.ts` |
| B052-08 | sans JavaScript | cas « hors connexion » seul | `site-installable.spec.ts` |

**Règle pour les nouveaux tests** : un test qui attend les textes hors connexion sur `/hors-ligne` simule `navigator.onLine` faux (`fakeOnLine`, `e2e/tests/support/offline-page.ts`).

Contre-épreuves de la revue + QA (25/12/2026), toutes annulées : dans la fiche BUG-052.

Non couvert : service worker sous WebKit (iPhone à la main), appareil réel.

### 7.86 Règle de l'abonnement : échéance, état, réservations ouvertes (ticket 059-a) — besoins 10.2, 10.3, US-A5 ; ADR 010, parties 2 et 2 bis
Commande : `pnpm --filter @rdv/domain test src/subscription`. Fonctions pures, sans base ni horloge : l'instant présent est donné par le test.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T059a-01 | les 13 exemples du besoin 10.3 et celui de US-A5 | dates recopiées du besoin | `reference-cases.test.ts` |
| T059a-02 | veille, jour et lendemain de E et de E + 7, à 0 h et 23 h 59 | essai ou actif, grâce, suspendu | `subscription-status.test.ts` |
| T059a-03 | paiement reçu le 7e ou le 8e jour ; reçu à temps et noté tard ; reçu un mois et noté le suivant | la réception départage, le jour noté sert de départ après la grâce | même fichier |
| T059a-04 | jour de référence : 31 janvier, prolongation, prolongation annulée | 28 février puis 31 mars ; remplacé ; rendu | même fichier, `reference-cases.test.ts` |
| T059a-05 | ordre de priorité | suppression, suspension à la main, pas ouvert, dates | `subscription-status.test.ts` |
| T059a-06 | date d'ouverture absente, à venir ou illisible | pas ouvert, réservations ouvertes | même fichier |
| T059a-07 | aperçus « après » et ligne annulable | même résultat que la ligne une fois notée ; dernière ligne non annulée | `subscription-entry.test.ts` |
| T059a-08 | saisies : durée, montant, jours, motif, date de réception | bornes acceptées, le reste refusé | même fichier |

**Règle pour les nouveaux tests** : une date attendue se recopie du besoin ou se compte à la main ; elle ne se calcule pas avec les fonctions testées.

Sonde jour par jour et contre-épreuves de la revue + QA (28/12/2026) : dans la fiche 059-a.

### 7.87 Tables de l'abonnement et effacement d'un compte abonné (ticket 059-b) — besoins 10.8, US-A10 ; décision 59 ; ADR 010, parties 1 et 8
Commandes : `pnpm --filter @rdv/db test domain-enums schema.int cascade.int account-deletion subscription-facts demo-data.int` ; `pnpm --filter @rdv/web test auth-tables`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T059b-01 | paiement ou prolongation incomplet, hors limites, ou avec un champ de l'autre genre | refusé par la contrainte du genre | `schema.int.test.ts` |
| T059b-02 | même clé d'envoi, deux envois simultanés | une seule ligne | `schema.int.test.ts` |
| T059b-03 | annulation sans date ou sans motif | refusée | `schema.int.test.ts` |
| T059b-04 | deux suspensions ouvertes ; suspension sans motif ou levée avant son début | refusées ; nouvelle suspension possible après la levée | `schema.int.test.ts` |
| T059b-05 | même e-mail d'abonnement réservé deux fois ; quatrième essai | refusés | `schema.int.test.ts` |
| T059b-06 | faits d'un professionnel | lignes dans l'ordre noté, annulées comprises ; ni montant, ni moyen, ni texte libre | `subscription-facts.int.test.ts` |
| T059b-07 | effacement d'un compte abonné | paiements gardés sans lien ni texte, journal sans lien, le reste supprimé ; autre professionnel intact | `account-deletion.int.test.ts` |
| T059b-08 | recherche dans **toutes** les tables après l'effacement | ni identifiant, ni adresse, ni nom, ni texte de la personne | `account-deletion.int.test.ts` (QA) |
| T059b-09 | erreur au milieu de l'effacement | registre intact ; compte effacé au passage suivant | `account-deletion.int.test.ts` |
| T059b-10 | ligne notée pendant que l'effacement attend | nettoyée aussi | `account-deletion.int.test.ts` (QA) |
| T059b-11 | suppression directe d'un compte avec prolongation, note ou motif | refusée par la base | `cascade.int.test.ts` |
| T059b-12 | démonstration rechargée | aucune ligne orpheline ; celles des autres restent | `demo-data.int.test.ts` |
| T059b-13 | tables de connexion | champs du second facteur identiques à ceux du greffon installé | `auth-tables.test.ts` |
| T059b-14 | paiement sans formule ; prolongation avec une formule | refusés ; la base n'a pas de formule par défaut | `schema.int.test.ts` |
| T059b-15 | activation de la visio sans motif, ou avec formule, durée, montant, monnaie, moyen, date de réception, note ou jours | refusée ; acceptée avec son seul motif | `schema.int.test.ts` |
| T059b-16 | faits d'un professionnel qui a une activation | formule rendue sur le paiement ; activation rendue à sa place, sans motif | `subscription-facts.int.test.ts` |
| T059b-17 | effacement d'un compte avec une activation | activation supprimée, formule gardée sur les paiements ; suppression directe refusée | `account-deletion.int.test.ts`, `cascade.int.test.ts` |
| T059b-18 | états de l'abonnement | mêmes valeurs en base et dans `domain` (type et exécution) | `domain-enums.test.ts` |

**Règle pour les nouveaux tests** : un compte qui a une prolongation, une activation de la visio, une note ou un motif ne se supprime pas par un simple `DELETE` ; passer par `eraseDueAccountsForJob`, ou supprimer d'abord ses lignes. Une nouvelle table qui cite un professionnel doit recevoir une ligne dans T059b-08 pour y être couverte.

Migration essayée à la main sur une base remplie (100 000 comptes), avec l'ancien et le nouveau code : résultats et contre-épreuves dans la fiche.

Non couvert : migration sur la base de Render.

### 7.88 Réglages d'ouverture de l'abonnement et de l'administration (ticket 059-c) — besoins 10.4, US-A9 ; ADR 010, parties 4 et 7
Commandes : `pnpm --filter @rdv/domain test` ; `pnpm --filter @rdv/web test subscription-config admin-config` ; `pnpm --filter @rdv/jobs test subscription-config` ; `pnpm exec vitest run render` (plans Render).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059C-01 | sept réglages lisibles ; veille, jour, lendemain | fermé sans rien de manquant, puis ouvert avec date, prix par formule et durée, et consignes | `subscription-settings.test.ts` |
| 059C-02 | un réglage absent, vide ou fait d'espaces ; plusieurs à la fois | fermé, chacun nommé, dans l'ordre | `subscription-settings.test.ts` |
| 059C-03 | date impossible, avec heure ou espace, hors de 2020 à 2099, chiffres arabes | fermé, « illisible » ; le 29/02/2028 est admis | `subscription-settings.test.ts` |
| 059C-04 | prix nul, négatif, décimal, avec espace ou unité ; 10 000 000 centimes, puis un de plus | fermé, « illisible » ; admis à la borne | `subscription-settings.test.ts` |
| 059C-05 | une seconde avant et à 0 h GMT, en hiver et en été | fermé, puis ouvert | `subscription-config.test.ts` (site et tâche) |
| 059C-06 | valeur illisible, lue deux fois | aucune erreur ; une ligne au journal, nom du réglage seulement | `subscription-config.test.ts`, `admin-config.test.ts` |
| 059C-07 | `ADMIN_EMAIL` : majuscules, espaces autour, vide, mal écrite, deux adresses | comparée sans majuscules ni espaces ; sinon aucun administrateur, même pour une adresse vide | `admin-config.test.ts` |
| 059C-08 | `ADMIN_SETUP_ALLOWED` | permis par `true` exact seulement, avec un avertissement | `admin-config.test.ts` |
| 059C-09 | production, abonnement ouvert, `EMAIL_MODE` absent ou `fake` | la tâche démarre | `subscription-config.test.ts` (tâche) |
| 059C-10 | plans Render | réglages déclarés sans valeur ; sans eux, le site et la tâche démarrent | `render-blueprint.test.ts`, `render-production-blueprint.test.ts` |
| 059C-11 | pas encore ouvert, prix en partie lisibles | prix lisibles rendus, `null` pour les autres | `subscription-settings.test.ts` |

**Règle pour les nouveaux tests** : aucun prix ni consigne réels ; des valeurs repérables (`VALEUR-…`), pour vérifier qu'elles ne sortent pas.

Contre-épreuves de la revue + QA (28/12/2026), toutes annulées : dans la fiche 059-c.

Non couvert : écran de Render (plusieurs lignes, champs vides), à contrôler au 059-z.

### 7.89 E-mails d'abonnement : textes, envoi une seule fois, suivi (ticket 059-d) — besoin US-P4 ; ADR 010, partie 6 ; avis du PO du 2026-12-28 (deux avis)
Commandes : `pnpm --filter @rdv/i18n test subscription-emails` ; `pnpm --filter @rdv/integrations test email` ; `pnpm --filter @rdv/db test subscription-notices` ; `pnpm --filter @rdv/jobs test subscription-email`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059D-01 | les sept e-mails, essai ou abonnement, en français et en arabe | objet et corps entiers, dates avec l'année, « Rendo » isolé en arabe, ligne vide autour des prix et des consignes | `subscription-emails.test.ts` |
| 059D-02 | « paiement reçu » : quatre phrases de formule, compte suspendu à la main ou non | bonne phrase, bonne date ; ligne « restent arrêtées » seulement si suspendu | `subscription-emails.test.ts` |
| 059D-03 | consigne avec `$&` ou `{date}` | recopiée telle quelle | `subscription-emails.test.ts` |
| 059D-04 | clé d'idempotence fournie, puis absente | transmise à chaque tentative ; absente : une clé par appel, comme avant | `resend-email-sender.test.ts` |
| 059D-05 | dix réservations simultanées | une seule obtient l'envoi | `subscription-notices.int.test.ts` |
| 059D-06 | échec, envoi interrompu, essais épuisés, un seul essai (site) | reprise avec le même identifiant, dans la limite de 3 essais et de 11 heures | `subscription-notices.int.test.ts` |
| 059D-07 | panne avant l'envoi, puis après | ni perte, ni doublon | `subscription-email.int.test.ts` |
| 059D-08 | contenu changé avant la reprise ; professionnel effacé pendant l'envoi | un seul e-mail ; rien n'est levé | `subscription-email.int.test.ts` |
| 059D-09 | adresse non prouvée ou en `.invalid` ; base injoignable | aucun appel au service ; cause rendue, rien n'est levé | `send-subscription-email.test.ts` |
| 059D-10 | journal | adresse masquée ; ni prix, ni consigne, ni erreur d'origine | `send-subscription-email.test.ts` |

**Règle pour les nouveaux tests** : prix et consignes en repères (« [prix] », « [consignes de paiement] »), jamais une coordonnée bancaire, même fausse.

Contre-épreuves de la revue + QA (28/12/2026), neuf mutations toutes annulées : dans la fiche 059-d.

Non couvert : envoi réel par Resend, affichage dans de vraies messageries, consignes réelles en arabe (059-z, CA6 bis).

### 7.90 Formules sans et avec visio (ticket 059-q) — besoins 10.3 bis, US-A6 bis ; ADR 010, partie 2 ter
Commandes : `pnpm --filter @rdv/domain test` ; `pnpm --filter @rdv/db test domain-enums`. Avec le seul filtre `src/subscription`, la commande sort en erreur à cause du seuil de couverture, même si tous les tests passent.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059Q-01 | les 15 exemples du besoin et les trois cas de l'ADR | visio, sur place ou rien, la veille à 23 h 59 et le jour à 0 h ; échéance du document | `reference-plans.test.ts` |
| 059Q-02 | payé pendant l'essai, « Sans visio » | actif, aucune formule du jour, visio comprise jusqu'à la fin de l'essai, fermeture annoncée | `subscription-status.test.ts` |
| 059Q-03 | plusieurs périodes payées d'avance | seul le prochain vrai changement est rendu | `subscription-status.test.ts` |
| 059Q-04 | pas ouvert, même avec un paiement noté | visio comprise, aucune formule | `subscription-status.test.ts` |
| 059Q-05 | suspension à la main, puis réactivation | aucune réservation, puis la formule des dates | `subscription-status.test.ts` |
| 059Q-06 | activation le premier jour sans visio, le jour de l'échéance, le lendemain | ouverte, ouverte, sans effet | `subscription-status.test.ts` |
| 059Q-07 | formule changée ou activation ajoutée à un registre | état, échéance et fin de grâce identiques | `subscription-status.test.ts` |
| 059Q-08 | réserver en visio, dans chaque état | jamais si le compte est suspendu ou en suppression, ni si la visio n'est pas comprise | `subscription-status.test.ts` |
| 059Q-09 | activer la visio | permis si actif avec au moins un jour sans visio jusqu'à l'échéance | `subscription-entry.test.ts` |
| 059Q-10 | aperçus d'un paiement, d'une activation, de son annulation | résultat constaté une fois la ligne notée | `subscription-entry.test.ts` |
| 059Q-11 | montant de 100 000 DH, puis un centime de plus | admis, refusé | `subscription-entry.test.ts` |
| 059Q-12 | lignes rendues par la base | acceptées telles quelles ; formules et genres identiques des deux côtés | `domain-enums.test.ts` |

**Règle pour les nouveaux tests** : ne jamais déduire la visio de l'état ni de `plan` ; lire `isVideoIncluded`, ou `isVideoBookingOpen` pour une réservation.

Sonde indépendante et contre-épreuves de la revue + QA (28/12/2026) : dans la fiche 059-q.

Visio déjà réservée qui a lieu après la fermeture : prouvée au 059-e (partie 7.92).

### 7.91 Second facteur et garde de l'administration (ticket 059-g) — besoin 10.5 ; ADR 010, partie 4
Commandes : `pnpm --filter @rdv/web test src/admin admin-guard` ; `pnpm --filter @rdv/db test rate-limit-counter` ; `pnpm --filter @rdv/domain test`. Vrai plugin de Better Auth, base jetable, heure simulée ; les codes de l'application sont calculés par le test d'après la RFC 6238.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059G-01 | `ADMIN_EMAIL` absent, personne connecté, faux cookie, autre compte, adresse non prouvée | introuvable, même réponse ; rien d'écrit, aucun essai compté | `second-factor-flow.int.test.ts`, `admin-guard.test.ts` |
| 059G-02 | code de 15 min et de 2 h, puis une milliseconde de plus | écriture et lecture permises, puis renvoi vers la vérification | `admin-account.test.ts`, `admin-guard.test.ts` |
| 059G-03 | mise en place sans `ADMIN_SETUP_ALLOWED`, au début et à la confirmation | refusée, rien ne change | `second-factor-flow.int.test.ts` |
| 059G-04 | premier code juste | même session gardée, accès sur elle seulement, une ligne au journal | idem |
| 059G-05 | mise en place commencée, pas confirmée | aucun code n'ouvre l'accès | idem |
| 059G-06 | mise en place refaite | ancienne clé et anciens codes de secours refusés, accès ouverts fermés | idem |
| 059G-07 | code déjà utilisé : autre session, fenêtre suivante, deux envois simultanés | un seul passe | idem, `rate-limit-counter.int.test.ts` |
| 059G-08 | code de secours, avec ou sans tiret | une seule fois ; les autres restent valables | `second-factor-flow.int.test.ts` |
| 059G-09 | 6ᵉ essai du compte, 11ᵉ de l'adresse IP, essais de la mise en place | refus sans vérifier le code, même juste | idem |
| 059G-10 | clé illisible, journal impossible à écrire | accès refusé | idem |
| 059G-11 | journaux après réussites, échecs et panne | ni code, ni clé, ni code de secours, ni adresse, ni cookie | idem |
| 059G-12 | chaque adresse du plugin, en GET et en POST, connecté | 404 par la route du site et par Better Auth | idem |
| 059G-13 | administrateur avec second facteur : e-mail, WhatsApp, Google ; aussi professionnel | connexion sans étape de plus, sans accès à l'administration ; son espace s'ouvre | idem |
| 059G-14 | gardes entières sur la vraie base : réglage, session, adresse prouvée, 15 min et 2 h | introuvable, renvoi ou accès, comme décidé | `admin-guard.int.test.ts` |
| 059G-15 | limite par adresse IP et limite du jour, puis fenêtre suivante | refus, puis code juste accepté | `second-factor-flow.int.test.ts` |
| 059G-16 | premier code envoyé deux fois en même temps, 25 fois de suite | exactement une réussite, avec son accès et sa ligne au journal ; second facteur utilisable ensuite | idem |
| 059G-17 | 60 envois dans le même quart d'heure | code juste accepté au quart d'heure suivant | idem |
| 059G-18 | accès impossible à ouvrir pendant la mise en place (session disparue, journal en panne) | second facteur remis en attente, rien au journal ; la confirmation suivante passe | idem |
| 059G-19 | mise en place refaite pendant le contrôle d'un code | ce code n'ouvre aucun accès | idem |
| 059G-20 | mise en place commencée : connexion par e-mail et par WhatsApp | sans étape de plus, second facteur toujours en attente | idem |

Contre-épreuves (28/12/2026), toutes annulées : usage unique, limites, adresses désactivées, choix de la nouvelle session et refus d'une mise en place non confirmée, retirés un par un ; des tests échouent à chaque fois. Même essai après les corrections : limite du jour, marquage du compte, remise en attente, relecture du second facteur et réservation du code avant contrôle.

Non couvert : parcours dans un navigateur (écran au 059-k).

### 7.92 Réservations fermées, ou fermées en visio (ticket 059-e) — besoins 10.3 bis, US-C1 à US-C3 ; ADR 010, parties 2 ter et 3
Commandes : `pnpm --filter @rdv/db test closed` ; `pnpm --filter @rdv/web test booking free-slots video-entry subscription reserver/actions` ; `pnpm --filter @rdv/jobs test send-due`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059E-01 | impayé, dernier jour de grâce à 23 h 59, puis 0 h | acceptée, puis refusée ; rien d'écrit | `booking-closed.int.test.ts` |
| 059E-02 | suspendu à la main, abonnement pas ouvert, puis réactivé | refusée, puis acceptée | `booking-closed.int.test.ts` |
| 059E-03 | suspension et réservation en même temps | la réservation attend, puis est refusée ; trente tours : avant, ou pas du tout | `booking-closed.int.test.ts` |
| 059E-04 | formule sans visio, premier jour à 0 h | visio refusée, sur place acceptée | `booking-closed.int.test.ts` |
| 059E-05 | visio déjà réservée, puis impayé, suspendu ou sans visio | lien, réponses, salle, « Mes rendez-vous », agenda, annulation : inchangés, tables de l'abonnement illisibles | `closed-bookings-unchanged.int.test.ts`, `video-entry.int.test.ts` |
| 059E-06 | rappels d'un compte suspendu | envoyés tous les deux | `send-due-reminders.int.test.ts` |
| 059E-07 | visio, rappels et réponses | aucun import de l'abonnement | `subscription-boundary.test.ts` |
| 059E-08 | créneaux d'un compte fermé, ou sans visio | aucun, ou seulement sur place ; « fermé » distingué de « aucun créneau libre » ; jamais « pris » | `free-slots-loader.int.test.ts` |
| 059E-09 | fermeture juste après la vérification du créneau | « plus disponible », ni rendez-vous, ni rappel, ni notification | `booking-services.int.test.ts` |
| 059E-10 | double envoi après la suspension | sa confirmation | `booking-services.int.test.ts`, `booking-flow.test.ts` |
| 059E-11 | action serveur appelée directement : réglages absents, un illisible, ouverts et impayé, suspendu à la main | acceptée, acceptée, refusée, refusée avec la même adresse de retour | `reserver/actions.int.test.ts` |
| BUG-053 | second envoi du même formulaire, premier enregistré avant la vérification du créneau | même confirmation, un seul rendez-vous, une seule notification ; avec un autre numéro : « créneau pris » | `booking-services.int.test.ts` (ordre imposé, 25 tours), `booking-flow.test.ts` |

**Règle pour les nouveaux tests** : `withoutSubscriptionTables` renomme des tables ; seulement dans une base jetable, sans autre test en même temps.

Contre-épreuves de la revue + QA (28/12/2026) : dans la fiche 059-e.

Lecture des réglages par C1 et C2, site construit avec l'abonnement ouvert : partie 7.96.

### 7.93 Lecture et écritures de l'administration (ticket 059-f) — besoins US-A1 à US-A8, US-A10 ; décision 59 ; ADR 010, parties 2 bis et 5
Commande : `pnpm --filter @rdv/db test admin-scope` (base locale nécessaire).

| Id | Cas | Attendu | Test (`admin-scope.int.test.ts`) |
|---|---|---|---|
| 059F-01 | liste, chaque état | ordre de US-A1 ; état identique à celui des réservations | « ordre de US-A1… » |
| 059F-02 | payé « Sans visio » pendant l'essai | formule affichée « Avec visio », fermeture annoncée | même test |
| 059F-03 | fiche | registre, motifs, échéance avant et après, e-mails non partis, sommes du mois et depuis le début | `findProfessional` |
| 059F-04 | chaque action dans chaque état | effet attendu ou refus nommé ; un refus n'écrit rien | « écritures », « refus nommés » |
| 059F-05 | même clé quatre fois à la fois, puis après d'autres actions | une ligne, une entrée au journal, même réponse | « double envoi… » |
| 059F-06 | paiement et suspension simultanés | l'un part de l'état laissé par l'autre | « paiement et suspension simultanés » |
| 059F-07 | annulation et paiement simultanés | jamais une autre ligne que la dernière | « annulation et paiement simultanés » |
| 059F-08 | suppression du compte et paiement simultanés | noté avant la demande, ou refusé | « suppression du compte et paiement… » |
| 059F-09 | motif ou note sans rien de visible | motif refusé ; note non gardée | « motif… », « note sans rien de visible » |
| 059F-10 | journal | ordre, pages, motif de chaque action, compte effacé | `listActions` |
| 059F-11 | clients et rendez-vous témoins | aucune valeur, aucune table de client dans les requêtes ; `refId` jamais lu | « aucune donnée de client » |
| 059F-12 | accès ouvert, second facteur posé, code refusé, par les fonctions du 059-g | relus dans le journal, sans professionnel ni motif | « accès écrits par le 059-g » |

**Règles pour les nouveaux tests** : une fonction ajoutée à `forAdmin` doit être appelée dans 059F-11, sinon le test échoue. Lire `shownPlan`, jamais `status.plan`, pour la formule affichée.

Contre-épreuves de la revue + QA (28/12/2026) : dans la fiche 059-f.

Non couvert : longueur des textes libres (059-m) ; durée de la liste (BUG-054).
Non couvert : lecture des réglages par les pages C1 et C2, et site construit avec l'abonnement ouvert (059-i).

### 7.94 E-mails d'abonnement liés aux dates (ticket 059-h) — besoins US-P4, 10.8 ; ADR 010, parties 6 et 7
Commandes : `pnpm --filter @rdv/jobs test send-subscription scheduled-pass` ; `pnpm --filter @rdv/domain test` ; `pnpm --filter @rdv/db test subscription` (base locale nécessaire).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059H-01 | échéance le 4 février 2027 | 28 janvier, 3, 5 et 12 février, à 9 h | `subscription-notice.test.ts`, « de l'inscription à la suspension… » |
| 059H-02 | neuf comptes suivis deux mois : payé, prolongé, suspendu, supprimé… | exactement les jours du besoin | `send-subscription-notices.int.test.ts`, « neuf comptes suivis… » |
| 059H-03 | jour d'ouverture | « Abonnement ouvert » aux anciens comptes en essai, une fois | « jour de l'ouverture… » |
| 059H-04 | avant 9 h, ou abonnement pas ouvert | rien, base non lue | « rien, et aucune lecture de la base… » |
| 059H-05 | tâche arrêtée 10 jours | un seul e-mail, celui du jour | « tâche arrêtée 10 jours » |
| 059H-06 | deux passages simultanés | un seul e-mail par compte | « deux passages en même temps » |
| 059H-07 | paiement, suspension ou suppression pendant le passage | e-mail annulé | « … entre la liste et l'envoi » |
| 059H-08 | service en panne une heure, puis toute la journée | un essai perdu ; troisième essai le lendemain | « pannes et limites » |
| 059H-09 | quota épuisé, plafond atteint | reprise le lendemain, le plus pressé d'abord | « pannes et limites » |
| 059H-10 | e-mails en panne, rappel WhatsApp dû | rappel envoyé, passage en erreur | « un vrai rappel dû part… », `scheduled-pass.test.ts` |
| 059H-11 | production sans envoi réel, réglage illisible | échec visible, réglage nommé, rien de noté | « réglages et journal » |
| 059H-12 | journal | ni nom, ni adresse entière, ni prix, ni consigne | « ni nom, ni adresse entière… » |

**Règle pour les nouveaux tests** : écrire les jours attendus à la main d'après US-P4, jamais avec le calcul du code. Passer `environment` et `sender` : aucun test ne lit les réglages du poste ni n'envoie d'e-mail.

Contre-épreuves de la revue + QA (28/12/2026) : dans la fiche 059-h.

Non couvert : vrai envoi, débit et quota réels de Resend (059-z) ; plus de 50 comptes à la même échéance (mesuré dans la fiche, sans test permanent).

### 7.95 Calculateurs gardés par fuseau (BUG-054) — ADR 006
Commande : `pnpm --filter @rdv/domain test time-zone`.

| Id | Cas | Attendu | Test (`time-zone.test.ts`) |
|---|---|---|---|
| B054-01 | plusieurs appels, un puis deux fuseaux | une création de `Intl.DateTimeFormat` par fuseau | « une seule création… » |
| B054-02 | fuseau inconnu, deux fois | `RangeError` à chaque appel | « un fuseau inconnu… » |
| B054-03 | plus de 50 fuseaux | le plus ancien sort ; juste s'il revient | « le nombre de fuseaux gardés est borné… » |
| B054-04 | cinq changements d'heure, à la milliseconde | décalage d'avant, d'après, puis d'avant | « change d'heure exactement… » |

Durée de la liste de l'administration : mesurée à la main (fiche BUG-054), pas de test de durée, qui serait instable.

### 7.96 Page du client quand les réservations sont fermées (ticket 059-i) — besoins US-C1 à US-C3 ; maquette `c1-reservations-fermees.md`
Commande : `pnpm test:e2e reservations-fermees`. Cinquième serveur (partie 7.75) : l'abonnement y est ouvert depuis le 1er janvier 2026, avec des prix fictifs. Un professionnel créé par un test est en essai ; `helpers/subscription.ts` crée les autres cas.

| Id | Cas | Attendu |
|---|---|---|
| 059I-01 | page fermée, trois thèmes, `fr` et `ar`, nom très long, 320 px, 200 % | textes exacts, ni jour, ni heure, ni bouton ; liens du bas ; axe |
| 059I-02 | essai fini, sans suspension à la main ; compte en essai | C1 et C2 fermées ; C1 et C2 ouvertes |
| 059I-03 | réponse du serveur, données de navigation, aperçu du lien, scripts | même page pour les deux suspensions, aucun mot sur la raison, aperçu inchangé |
| 059I-04 | fermeture pendant la réservation, avec et sans JavaScript | retour ici, erreur avec le focus, aucun rendez-vous ; avec JavaScript, l'erreur part au rechargement |
| 059I-05 | réouverture | créneaux affichés au chargement suivant |
| 059I-06 | « Choisir un autre créneau » depuis « Votre rendez-vous » | page fermée ; clavier : langue, puis bas de page |
| 059I-07 | sans visio, aucune plage sur place | page fermée, et erreur si cela arrive pendant une réservation |
| 059I-08 | sans visio, plages sur place | elles seules ; « plus disponible » au retour ; « aucun créneau libre » si tout est pris |
| 059I-09 | rendez-vous pris avant la fermeture | C3, « Votre rendez-vous » (« Je confirme ») et « Mes rendez-vous » inchangés ; C2 rouverte sur la même heure : C3 |

Contre-épreuves de la revue + QA (28/12/2026) : dans la fiche 059-i.

**Échecs groupés et sans rapport entre eux** (page d'erreur, « n'ont pas pu s'afficher ») : chercher « too many clients already » dans `docker logs rdv-pro-db-1`. La base locale accepte 100 connexions, partagées par les tests de tous les worktrees.
Non couvert : lecture des réglages par les pages C1 et C2, et site construit avec l'abonnement ouvert (059-i) ; double envoi pendant la vérification du créneau (BUG-053, test désactivé).

### 7.97 Administration : code et liste (ticket 059-k) — besoins US-A1, US-A2, US-A9 ; ADR 010, partie 4
Commandes : `pnpm --filter @rdv/web test src/admin admin-guard proxy` ; `pnpm test:e2e administration`.

**Serveurs** : premier sans `ADMIN_EMAIL` ; deuxième avec l'abonnement pas ouvert ; troisième sans second facteur ni mise en place permise ; quatrième avec la liste et l'abonnement ouvert ; cinquième avec la mise en place permise. Un seul administrateur par serveur : sa session est écrite en base (`helpers/admin-login.ts`), sauf dans le parcours complet.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059K-01 | visiteur, client, professionnel ; `ADMIN_EMAIL` absent, même pour le compte de l'administrateur ; `fr` et `ar` ; GET, POST, HEAD ; dix adresses | statut, en-têtes et contenu identiques à ceux d'une adresse inconnue de même forme | `administration.spec.ts` |
| 059K-02 | relais : sans session, autre compte, en-tête forgé, panne | cachée ; rien lu sans session ; journal sans adresse | `proxy.test.ts` |
| 059K-03 | connexion, mise en place, premier code, codes de secours, liste, retour en arrière | une seule clé malgré un double appui ; codes montrés une fois ; rien de secret dans une adresse | `administration-code.spec.ts` |
| 059K-04 | code vide, faux, code de secours déjà utilisé, sixième essai | textes du PO, saisie gardée, focus sur le champ | idem |
| 059K-05 | code de 119 et de 121 minutes, jamais saisi | liste, puis écran du code | `administration.spec.ts` |
| 059K-06 | second facteur absent, mise en place non permise | consigne, ni champ ni bouton | idem |
| 059K-07 | un professionnel par état | mot, icône propre, échéance, suspension, ordre de US-A1 | idem, `professional-list-view.test.ts` |
| 059K-08 | recherche par nom, e-mail, numéro sous toutes ses formes, arabe | bon résultat ; aucune requête, rien dans l'adresse ; nombre annoncé, rien si le champ est vide | idem, `professional-search.test.ts` |
| 059K-09 | tête : ouvert, date à venir, réglages manquants, prix illisible, suspendus | textes du PO ; quatre prix, deux décimales ; jamais les consignes ; suspensions à la main non comptées | `professional-list-view.test.ts` |
| 059K-10 | client d'un professionnel | absent de la réponse | `administration.spec.ts` |
| 059K-11 | chaque page et action sous `/admin` ; `forAdmin` ailleurs ; `loading.tsx` | garde en première instruction, sinon échec | `admin-guard-placement.test.ts` |
| 059K-12 | 320 px, police à 200 %, nom très long, 120 lignes, clavier, hors ligne | rien de coupé, aucun défaut bloquant d'axe | `administration.spec.ts` |
| 059K-13 | retour en arrière après la déconnexion | « introuvable », la liste n'est pas reprise de la mémoire du navigateur | `administration.spec.ts` |
| 059K-14 | accès expiré pendant l'usage | lien de l'en-tête et relecture : écran du code | idem |
| 059K-15 | page ajoutée sous `[slug]` ; adresse encodée ou mal encodée | échec si la page n'est pas traitée ; reconnue, ou laissée telle quelle | `admin-address.test.ts` |
| 059K-16 | abonnement pas ouvert ; mise en place, première et de remplacement | réglages manquants, aucune échéance ; consigne ou avertissement | `administration.spec.ts`, `administration-code.spec.ts` |

Contre-épreuves de la revue + QA (28/12/2026) : dans la fiche 059-k.

Non couvert : essai sur appareil ; vraie application d'authentification ; écran « liste illisible ».

### 7.98 Codes envoyés quand le relais a ouvert l'instance de connexion (BUG-055) — ADR 005
Commande : `pnpm --filter @rdv/web test whatsapp-code.int attach-proven-email.int`. Le relais et les pages ont chacun leur copie du module ; les tests en chargent une seconde.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| B055-01 | code WhatsApp demandé par une autre copie du module que celle de l'instance | le code arrive | `whatsapp-code.int.test.ts` |
| B055-02 | vingt numéros en même temps, par les deux copies | chaque code n'ouvre que son numéro | idem |
| B055-03 | ajout d'adresse e-mail, dix personnes en même temps, par les deux copies | chaque compte reçoit son adresse | `attach-proven-email.int.test.ts` |

Vérifié à la main sur un serveur construit et neuf (28/12/2026), avec et sans le correctif. Non couvert : ce démarrage en e2e, car l'ordre des demandes n'y est pas fixé.

### 7.99 Connexion, suppression du compte et « Confidentialité » avec l'abonnement (ticket 059-o) — besoins US-P1, 10.8, 10.9 ; maquette `p12-votre-abonnement.md`
Commandes : `pnpm test:e2e abonnement-pages-existantes confidentialite pro-connexion supprimer-son-compte` ; `pnpm --filter @rdv/web test privacy delete-account-flow subscription-date`.

**Serveurs** : premier sans réglages ; quatrième avec l'abonnement ouvert et sans compte client ; cinquième avec les deux.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059O-01 | P1, abonnement ouvert, e-mail et WhatsApp, `fr` et `ar` | mention sous l'introduction ; ni prix, ni lien ; un seul champ | `abonnement-pages-existantes.spec.ts` |
| 059O-02 | première inscription, abonnement ouvert | mêmes étapes ; pas de mention à l'étape du code | idem |
| 059O-03 | P11, abonnement actif, `fr` et `ar` | échéance en toutes lettres, dernière ligne avant « définitive » | idem |
| 059O-04 | P11 : essai, impayé, en grâce ; suspendu à la main sans paiement, paiement annulé, lendemain de l'échéance ou abonnement pas ouvert | aucune ligne | idem ; `delete-account-flow.test.ts` |
| 059O-11 | P11 : suspendu à la main avec du temps payé, jour de l'échéance compris ; essai déjà payé | échéance annoncée | idem |
| 059O-05 | « Confidentialité », compte client allumé ou éteint | textes exacts, à leur place ; date changée ; Resend ; usage du numéro | `abonnement-pages-existantes.spec.ts` |
| 059O-06 | sept réglages complets, date d'ouverture à venir | mêmes lignes que le jour de l'ouverture | `privacy-recipients.test.ts`, `subscription-settings.test.ts` |
| 059O-07 | un réglage absent ou illisible | page inchangée | idem |
| 059O-08 | réglages absents, même avec un paiement noté | P1, P11 et « Confidentialité » inchangées | `pro-connexion`, `supprimer-son-compte`, `confidentialite` |
| 059O-09 | page de présentation, abonnement ouvert | rien sur l'abonnement, sauf le lien du pied (059-p) | `abonnement-pages-existantes.spec.ts` |
| 059O-10 | 320 px, police à 200 %, axe | rien de coupé, aucun défaut bloquant | idem |

Vérifié à la main (28/12/2026) : HTML des pages comparé avant et après le ticket, et deux constructions du site (fiche 059-o) ; par la QA, le même jour : comparaison avec `develop`, étape du code WhatsApp sans mention, onze cas du temps payé sur P11, barre de côté au défilement. Non couvert : essai sur appareil, lecteur d'écran.

**BUG-056** (antérieur au ticket) : partie 7.103.

### 7.103 Nom et métier tapés avant le chargement des scripts (BUG-056) — complète T9-13
Commande : `pnpm test:e2e votre-compte votre-profil`. Scripts retenus par `holdScripts` ; quatre navigateurs.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| B056-01 | P11 prérempli, nom et métier changés avant les scripts | textes gardés, puis enregistrés | `votre-compte.spec.ts` |
| B056-02 | curseur au milieu du nom, frappe continue ; métier vidé | suite insérée au curseur ; champ vide | idem |
| B056-03 | 320 px, nom de 60 caractères | champ agrandi, rien de caché, compteur juste | idem |
| B056-04 | brouillon non enregistré, sortie de la page, retour en arrière | valeur enregistrée, comme avant | idem |
| B056-05 | P2, nom donné par Google, frappe continue | nom corrigé gardé | `votre-profil.spec.ts` |
| B056-06 | texte collé sur deux lignes et métier en arabe avant les scripts, envoi en échec, puis réussi | saisie gardée ; nom enregistré sur une ligne | `votre-compte.spec.ts` |

Vérifié à la main (28/12/2026) : aucun avertissement de React sur le serveur de développement. Non couvert : essai sur appareil ; frappe avant les scripts après un retour en arrière.

### 7.105 Retour du navigateur après un enregistrement (BUG-057)
Commande : `pnpm test:e2e retour-apres-enregistrement`. Quatre navigateurs. Au retour, l'écran montre ce qui est enregistré ; un nouvel envoi, avec un autre champ changé, garde la première valeur en base.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| B057-01 | P11 : nom changé, retour, puis métier | nouveau nom au retour, gardé en base | `retour-apres-enregistrement.spec.ts` |
| B057-02 | « Vos créneaux » depuis les Réglages : début changé, retour, puis durée | nouvelle heure au retour, gardée en base | idem |
| B057-03 | « Vos créneaux » de la mise en route | idem | idem |
| B057-04 | P2 rouvert depuis P3, numéro déclaré ou prouvé : nom changé, retour, puis métier | nouveau nom au retour, gardé en base | idem |
| B057-05 | « Connexion par WhatsApp » : numéro changé, retour | nouveau numéro affiché | idem |
| B057-06 | langue changée, retour | nouvelle langue | idem |
| B057-07 | P11 : retour, puis second enregistrement coupé, puis repris | échec affiché, saisie gardée, base inchangée ; puis enregistré | idem |
| B057-08 | mise en route P2, P3, agenda, retour, puis durée | P3 avec les créneaux enregistrés, gardés en base | idem |
| B057-09 | P2 rouvert depuis P3, codes suspendus : nom changé, retour | nouveau nom | idem |
| B057-10 | client : numéro ajouté, retour, envoi d'un autre numéro | renvoi à « Mes rendez-vous », numéro inchangé | idem |

Non couvert : essai sur appareil ; deux onglets ou deux appareils ouverts en même temps. P2 en première saisie : partie 7.109.

### 7.100 Administration : fiche d'un professionnel et journal (ticket 059-l) — besoins US-A3, US-A10, US-P4 (CA7)
Commandes : `pnpm --filter @rdv/web test src/admin admin-guard` ; `pnpm --filter @rdv/db test admin-scope` ; `pnpm test:e2e administration`. Serveurs : ceux de la partie 7.97. Le journal est commun à tous les tests : chacun n'y cherche que ses lignes (`helpers/admin-history.ts`).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059L-01 | de la liste à la fiche, puis retour | un seul lien par ligne ; coordonnées, compteurs (ce mois-ci, depuis le début) ; ni bouton ni lien d'action | `administration-fiche.spec.ts` |
| 059L-02 | chaque état ; abonnement pas ouvert, même suspendu à la main | mot, échéance, date de suspension en grâce seulement ; phrase « pas encore ouvert » ou « en suppression » | idem, `professional-record-view.test.ts` |
| 059L-03 | e-mail en échec, ou réservé sans résultat | deux phrases et deux encadrés distincts ; nom court et jour du dernier essai ; ni objet ni adresse | idem |
| 059L-04 | historique : vide, long, tous les genres, ligne annulée, réactivation à la même heure que la suspension | le plus récent d'abord ; montants à deux décimales ; ligne barrée, « Noté le… » puis « Annulé le… », effet et motif de l'annulation non barrés | idem |
| 059L-05 | visio activée, puis annulée (CA10) | formule avant et après, motif ; formule de chaque paiement | idem, `journal-view.test.ts` |
| 059L-06 | identifiant inconnu, mal formé ; compte effacé après l'ouverture de la liste | même page « introuvable », 404 | `administration-fiche.spec.ts` |
| 059L-07 | journal : chaque action, accès compris | date et heure du Maroc, valeurs changées seulement, motif, lien vers la fiche | idem, `journal-view.test.ts` |
| 059L-08 | journal : compte effacé | « Compte effacé », sans lien, nom ni motif | idem |
| 059L-09 | actions ajoutées entre deux pages ; repère inconnu ou illisible | rien de sauté ni de répété ; première page | idem, `admin-scope.int.test.ts` |
| 059L-10 | client, rendez-vous, message compté | absents de la réponse de la fiche et du journal | `administration-fiche.spec.ts` |
| 059L-11 | fiche et journal pour toute autre personne ; accès expiré | réponse d'une adresse inconnue ; écran du code | `administration.spec.ts`, `administration-fiche.spec.ts` |
| 059L-12 | 320 px, police à 200 %, motif et note de 500 caractères sans espace, nom long, hors ligne, clavier | rien de coupé, police large comprise (`wideFontProblems`) ; aucun défaut bloquant d'axe | `administration-fiche.spec.ts` |
| 059L-13 | trois comptes suivis par les vraies actions : durée fausse annulée, prolongations, suspensions répétées, payé après la suspension, visio activée | dates calculées à la main d'après `docs/besoins.md`, 10.3 ; le journal dit la même chose | `professional-history.int.test.ts` |
| 059L-14 | données de navigation (RSC) et préchargement : visiteur, professionnel, code de plus de 2 heures ; fiche existante, inconnue, mal formée, journal | comme une adresse inconnue, ou renvoi vers l'écran du code ; aucun nom ni motif | `administration-fiche.spec.ts` |
| 059L-15 | nom, note et motifs écrits comme du HTML ou un lien | montrés tels quels, aucun élément créé | idem |
| 059L-16 | requêtes d'une page du journal | quatre, quel que soit le nombre d'actions | `admin-scope.int.test.ts` |
| 059L-17 | formule de la situation (CA10) : essai, essai déjà payé, sans visio, retour de la visio payé, visio activée, activation annulée, grâce, suspendu, en suppression, pas ouvert | formule du jour et dernier jour avant le changement ; « Visio comprise pendant l'essai » ; rien sans paiement hors de l'essai | `subscription-status.test.ts`, `professional-record-view.test.ts`, `administration-fiche.spec.ts` |
| 059L-18 | numéro déclaré ou prouvé ; compte en arabe | « Pas encore vérifié » à côté du premier seulement ; « Arabe » | `professional-record-view.test.ts`, `administration-fiche.spec.ts` |
| 059L-19 | formule de huit comptes suivis par les vraies actions, au début et à la fin de chaque jour ; la même dans `shownPlan` | calcul à la main d'après `docs/besoins.md`, 10.3 bis | `professional-history.int.test.ts` |
| 059L-20 | compte effacé : paiements, activation et annulations au journal | formule des paiements gardée ; ni nom, ni lien, ni motif | idem |

Non couvert : essai sur appareil ; écrans « fiche illisible » et « journal illisible » ; compte effacé pendant la lecture, vérifié en base seulement (partie 7.93).

### 7.104 Administration : formule dans la liste (ticket 059-k, CA13) — besoins US-A1 (CA1) ; décisions 59 et 60
Commandes : `pnpm --filter @rdv/web test src/admin/professional` ; `pnpm test:e2e administration.spec`. Serveurs : ceux de la partie 7.97.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059K-17 | aucun paiement (essai, grâce, suspendu à la main) ; seul paiement annulé | aucune formule | `professional-list-view.test.ts`, `administration.spec.ts` |
| 059K-18 | essai déjà suivi d'un paiement sans visio, `plan` vide | « Avec visio », sans le changement à venir | idem |
| 059K-19 | payé avec ou sans visio : actif, en grâce, suspendu pour impayé ou à la main | la formule, sous l'échéance et avant la date de suspension | idem |
| 059K-20 | payé, en suppression | ni échéance ni formule | idem |
| 059K-21 | comptes suivis par les vraies actions, au début et à la fin de chaque jour | même formule du jour que la fiche | `professional-history.int.test.ts` |
| 059K-22 | 320 px, police à 200 %, police large, avec toutes ces lignes | rien de coupé, aucun défaut bloquant d'axe | `administration.spec.ts` |
| 059K-23 | visio activée en cours de période | « Avec visio » | `administration.spec.ts`, `professional-history.int.test.ts` |
| 059K-24 | dix comptes, un par situation : la liste, puis la fiche de chacun | même formule du jour, ou aucune des deux côtés | `administration.spec.ts` |
| 059K-25 | nom du lien de chaque ligne pour un lecteur d'écran | nom, état, échéance, formule, suspension, séparés | idem |
| 059K-26 | requêtes de la liste | quatre, quel que soit le nombre de professionnels | `admin-scope.int.test.ts` |

Non couvert : essai sur appareil.

### 7.102 Administration : noter un paiement, annuler une ligne (ticket 059-m) — besoins US-A4, US-A5, US-P4
Commandes : `pnpm --filter @rdv/domain test src/subscription` ; `pnpm --filter @rdv/db test admin-scope` ; `pnpm --filter @rdv/web test src/admin admin-guard` ; `pnpm test:e2e administration`. Serveurs : ceux de la partie 7.97. Le cas du code ne tourne que dans un projet (un code ne sert qu'une fois).

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059M-01 | exemple de US-A5 : « 1 an » par erreur, annulé avec un motif, puis « 1 mois » | échéances calculées à la main ; deux e-mails « paiement reçu », aucun pour l'annulation | `administration-paiements.spec.ts`, `admin-actions.int.test.ts` |
| 059M-02 | formulaire à l'arrivée ; tout oublié | rien de coché, reçu aujourd'hui ; une erreur par champ, premier champ visé, saisie gardée | idem |
| 059M-03 | montant : prérempli, corrigé à la main, puis formule et durée changées ; virgule, vide, 0, lettres, signe moins, trois décimales, plus de 100 000 DH | jamais écrasé ; erreur à côté du champ, propre à un montant illisible ; rien d'enregistré | idem |
| 059M-04 | date de réception future, ou avant la création du compte | erreur, aperçu retiré | idem |
| 059M-05 | paiement pendant l'essai, la grâce, après la suspension pour impayé, pendant une suspension à la main | échéance et état annoncés puis enregistrés ; « ne rouvrira pas » dans le dernier cas | idem |
| 059M-06 | paiement après la suspension, puis annulation : page du client | créneaux rouverts aussitôt, puis refermés | `administration-paiements.spec.ts` |
| 059M-07 | « Sans visio » pendant la grâce ; activation de la visio annulée, pendant l'essai ou non | avertissement seulement si la visio ferme aussitôt | idem, `admin-actions.int.test.ts` |
| 059M-08 | double appui ; deux envois simultanés | un paiement, un e-mail | idem |
| 059M-09 | réponse perdue, puis renvoi ; ou saisie corrigée | premier paiement reconnu ; ou premier paiement montré, rien de plus noté | idem |
| 059M-10 | retour en arrière, puis même paiement | un second paiement | `administration-paiements.spec.ts` |
| 059M-11 | situation changée entre l'aperçu et l'envoi, minuit compris | rien d'enregistré, nouvel effet montré, saisie gardée ; second envoi accepté | idem, `admin-scope.int.test.ts` |
| 059M-12 | annulation : déjà faite ailleurs ; autre ligne notée entre-temps | fiche à jour sans erreur ; fiche avec « la situation a changé » | idem |
| 059M-13 | annulation qui suspend, ou qui laisse à 7 jours ou moins de l'échéance | « suspendu aussitôt » ; « un e-mail peut partir » | idem |
| 059M-14 | note et motif de plus de 500 caractères | refus à l'écran et par `forAdmin`, saisie gardée | idem |
| 059M-15 | code de plus de 15 minutes : faux, puis juste | rien d'enregistré avant un nouvel appui ; saisie et aperçu gardés | `administration-paiements.spec.ts` |
| 059M-16 | e-mail en échec, base en panne, paiement déjà annulé | paiement gardé, échec visible dans la fiche, un seul essai ; aucun e-mail pour un paiement annulé | `admin-actions.int.test.ts` |
| 059M-17 | compte en suppression, abonnement pas ouvert, ligne ou compte inconnu, adresse directe | action absente et refusée ; retour à la fiche, ou « introuvable » | idem, `administration-paiements.spec.ts` |
| 059M-18 | écrans d'action pour toute autre personne | réponse d'une adresse inconnue | `administration.spec.ts` |
| 059M-19 | 320 px, police à 200 %, police large, clavier ; chaque état | rien de coupé ; aucun défaut bloquant d'axe | `administration-paiements.spec.ts` |
| 059M-20 | téléphone : écrans de paiement et d'annulation ; fiche | bouton juste après l'aperçu et ses avertissements, jamais fixé ; la fiche garde sa barre fixée | `administration-paiements.spec.ts` |
| 059M-21 | échéances à la main : jour de référence 31, 29 février, un an, dernier instant de grâce, suspension à la main ; annulation puis nouveau paiement | aperçu identique à la fiche ; jour de référence rendu | `admin-actions.int.test.ts` |
| 059M-22 | deux onglets, même paiement, au même instant | un seul noté ; l'autre montre la suite | idem |
| 059M-23 | annuler la ligne d'un autre compte, ou d'un compte en suppression | refusé, rien d'annulé | idem |
| 059M-24 | aperçu, paiement et annulation envoyés directement : sans session, autre compte, code absent ou trop ancien | réponse d'une adresse inconnue, ou nouveau code demandé ; rien d'écrit | `administration-actions-directes.spec.ts` |

Non couvert : essai sur appareil et lecteur d'écran ; vraie application d'authentification et vrai envoi d'e-mail ; écrans sans JavaScript.

### 7.101 « Votre abonnement », bandeau de l'agenda et « Votre lien » (ticket 059-j) — besoins US-P2, US-P3, US-P5 ; maquette `p12-votre-abonnement.md`
Commandes : `pnpm --filter @rdv/domain test subscription`, `pnpm --filter @rdv/db test subscription-notices`, `pnpm --filter @rdv/web test pro-subscription subscription-view subscription-cards`, `pnpm test:e2e votre-abonnement`. Abonnement ouvert sur le cinquième serveur, fermé sur le premier. La visio (059J-10) demande le serveur LiveKit local.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059J-01 | cinq états, avec ou sans paiement annulé, avant ou après l'ouverture | phrases et ordre de l'avis du PO ; suspendu à la main : ni date, ni « Comment payer » | `subscription-view.test.ts`, `votre-abonnement.spec.ts` |
| 059J-02 | formule : essai, payé pendant l'essai, sans visio, retour de la visio payé, grâce | prochain changement seulement ; « Pour ajouter la visio » seulement sans visio et sans retour payé | idem |
| 059J-03 | échéance − 8, − 7, échéance, lendemain, fin de la grâce, lendemain, à la minute près | consignes annoncées avant − 7 ; bandeau de − 7 à l'échéance, puis grâce, puis arrêt | `subscription-display.test.ts`, `subscription-view.test.ts` |
| 059J-04 | e-mail des consignes parti, raté, en cours, pour une autre échéance, d'une autre sorte, d'un autre compte | « Les consignes sont dans l'e-mail… » dans le premier cas seulement | `subscription-notices.int.test.ts`, `pro-subscription.int.test.ts` |
| 059J-05 | bandeau en Jour, Semaine et Mois | même texte, lien de 48 px, ni alerte ni fermeture, rien de caché | `votre-abonnement.spec.ts` |
| 059J-06 | HTML et données de navigation de P12, de l'agenda, des Réglages et de « Votre lien », scripts de P12 | ni prix, ni consignes, ni motif | idem |
| 059J-07 | un compte suspendu, un autre en essai, un visiteur | chacun ne voit que le sien ; le visiteur va à la connexion | idem |
| 059J-08 | « Votre lien » : ouvert, impayé, sans visio avec puis sans plage sur place, suspendu à la main | message seulement quand aucun client ne peut réserver | idem, `subscription-display.test.ts` |
| 059J-09 | abonnement pas ouvert, puis suspendu à la main, puis réactivé | rien et 404 ; page, ligne et bandeau sans date ; de nouveau rien | `votre-abonnement.spec.ts` |
| 059J-10 | compte suspendu : agenda, visio, annulation, clients, « Votre compte », suppression du compte | tout fonctionne | idem |
| 059J-11 | abonnement illisible, puis rétabli ; hors ligne | erreur et « Réessayer » sur P12 ; agenda, « Votre lien » et Réglages s'affichent | idem, `pro-subscription.int.test.ts` |
| 059J-12 | trois thèmes, fr et ar, 320 px, 200 %, adresse e-mail très longue, clavier, axe | rien de coupé ni superposé, point du bon côté | `votre-abonnement.spec.ts` |
| 059J-13 | adresse de contact absente, ou très longue | seules les phrases qui la citent disparaissent ; adresse entière, en texte, de gauche à droite | `subscription-cards.test.tsx` |
| 059J-14 | avec visio ; sans visio puis avec ; grâce après un mois payé, avec et sans visio ; consignes parties en grâce et suspendu | phrases et dates exactes ; captures avec `CAPTURES_DIR` | `votre-abonnement.spec.ts` |
| 059J-15 | « Votre lien » sans plage : impayé, suspendu à la main, essai, grâce, sans visio, avec visio | un seul avertissement : arrêt d'abord, sinon « Vous n'avez pas encore indiqué vos créneaux » et son lien | idem |
| 059J-16 | agenda vide en Jour, Semaine et Mois : essai, échéance proche, grâce, les deux suspensions, visio seule sans visio dans la formule, sans plage | invitation et bouton plein, sauf si aucun client ne peut réserver : phrase seule, bouton secondaire ; carte sans créneaux inchangée | idem |
| 059J-17 | agenda vide sur téléphone, avec un bandeau | un seul espace sous le bandeau | idem |

Non couvert : bandeau d'un agenda resté ouvert au passage de minuit (il change au prochain chargement) ; lecteur d'écran et appareil réel.

### 7.106 Page « Conditions de l'abonnement » (ticket 059-p) — besoins 10.9 ; décisions 58, 60, 61 ; maquette `conditions-abonnement.md`
Commandes : `pnpm --filter @rdv/i18n test subscription-emails`, `pnpm --filter @rdv/web test terms proxy site.test`, `pnpm --filter @rdv/jobs test subscription`, `pnpm test:e2e conditions-abonnement`. Abonnement réglé sur les quatrième et cinquième serveurs, pas réglé sur le premier.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059P-01 | textes fr et ar | mot pour mot l'avis du PO, aucun de plus que la date ; ni prix ni adresse | `terms-texts.test.ts` |
| 059P-02 | réglages complets (date passée ou à venir) ; un des sept absent ; date illisible | publiée ; pas publiée | `terms-links.test.ts` |
| 059P-03 | page réglée, fr et ar, quatre navigateurs | langue, sens, parties, vendeur et contact des réglages, contact sans lien, aucun bouton, axe | `conditions-abonnement.spec.ts` |
| 059P-04 | 320 px à 200 %, police large, lien d'évitement au clavier | rien de coupé | idem |
| 059P-05 | `?depuis=abonnement`, autre valeur, adresse étrangère | retour fixe, gardé par la langue ; sinon le logo | idem, `terms-links.test.ts` |
| 059P-06 | abonnement pas réglé | 404 dans la langue de l'adresse, titre « introuvable », aucun lien nulle part | `conditions-abonnement.spec.ts` |
| 059P-07 | pied de la page de présentation, réglé ou non ; variante demandée directement | lien après « Confidentialité », page servie d'avance ; renvoi à la page | idem, `proxy.test.ts` |
| 059P-08 | bas de « Votre abonnement » : essai, impayé, illisible ; suspendu à la main avant l'ouverture | lien sous les cartes, aller et retour ; aucun lien dans le dernier cas | `conditions-abonnement.spec.ts`, `votre-abonnement.spec.ts` |
| 059P-09 | e-mails : ouvert, relances, grâce, impayé ; suspendu à la main, paiement reçu | lien de la langue avant la dernière ligne ; aucun | `subscription-emails.test.ts`, `send-subscription-notices.int.test.ts` |
| 059P-10 | `SITE_URL` absente, illisible, autre protocole | échec visible, réglage nommé sans sa valeur, rien de noté | `send-subscription-notices.int.test.ts` |
| 059P-11 | `/suppression-compte`, réglé ou non (CA6) | ligne des paiements entre l'effacement et les copies ; sinon absente | `conditions-abonnement.spec.ts` |
| 059P-12 | lien réservé « conditions » ; plan du site | refusé à un professionnel ; pages listées en production si réglé, jamais la variante | `slug.test.ts`, `reserved-slugs.test.ts`, `site.test.ts`, `sitemap.xml/route.test.ts` (QA) |
| 059P-13 | nom du vendeur ou contact absent ou illisible, puis les deux, fr et ar | sa ligne omise ; partie entière omise, titre compris | `terms-page.test.tsx` (QA) |
| 059P-14 | page de présentation, abonnement réglé : balises de l'aperçu du lien | image d'aperçu gardée, comme sans l'abonnement | `conditions-abonnement.spec.ts` (QA) |

Non couvert : vraie messagerie ; lecteur d'écran et appareil réel ; règle de Google Play (059-z) ; bases de recette et de production.

### 7.107 Administration : prolonger, suspendre, réactiver, activer la visio (ticket 059-n) — besoins US-A6 à US-A8, US-P4
Commandes : celles de la partie 7.102. Le cas du code ne tourne que dans un projet, différent de celui du 059-m.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059N-01 | prolonger pendant l'essai, la grâce, après l'impayé, au dernier instant de grâce et à minuit (heure du Maroc) ; 1, 10, 25, 365 jours | échéance, état et formule annoncés puis enregistrés ; bouton daté ; aucun e-mail | `secondary-actions.int.test.ts`, `administration-suspension.spec.ts` |
| 059N-02 | fins de mois : 28 février, 29 février, puis un paiement | jour de référence de la nouvelle échéance | `secondary-actions.int.test.ts` |
| 059N-03 | nombre de jours vide, 0, 366, négatif, à virgule, en lettres ; chiffres arabes | erreur à côté du champ, saisie gardée, aucun aperçu ; chiffres arabes acceptés | `subscription-preview.test.ts`, idem |
| 059N-04 | prolonger un compte impayé, puis annuler la ligne : page du client | créneaux rouverts, puis refermés | `administration-suspension.spec.ts` |
| 059N-05 | suspendre pendant qu'une cliente réserve | réservation refusée ; rendez-vous et rappels gardés ; e-mail sans le motif | `administration-suspension.spec.ts` |
| 059N-06 | rappel déjà prévu d'un compte suspendu | il part | `send-due-reminders.int.test.ts` |
| 059N-07 | réactiver : échéance à 8 jours ou plus, à 7 jours ou moins, grâce, impayé, avant l'ouverture ; minuit entre l'aperçu et l'envoi | « rouvriront aussitôt », ou « restera suspendu pour impayé » ; « aucun e-mail » à plus de 7 jours et avant l'ouverture, sinon « un e-mail peut partir » ; à minuit, rien d'enregistré si le texte n'est plus vrai ; aucun jour rendu | `secondary-actions.int.test.ts`, `administration-suspension.spec.ts` |
| 059N-08 | avant l'ouverture | « Suspendre » puis « Réactiver » seulement ; e-mail de suspension envoyé | idem |
| 059N-09 | activer la visio : fermée ; encore ouverte (essai déjà suivi d'un paiement) ; un mois d'avance | texte et date justes, échéance inchangée, aucun e-mail | idem |
| 059N-10 | annuler une activation | « la visio ferme » seulement si elle ferme vraiment | `secondary-actions.int.test.ts` |
| 059N-11 | double appui ; deux envois simultanés ; déjà fait dans un autre onglet | un effet, une ligne au journal, un e-mail ; fiche à jour, sans erreur | idem |
| 059N-12 | situation changée entre l'aperçu et l'envoi, minuit compris ; prolongation et suspension au même instant | rien d'enregistré ; nouvel effet et saisie gardée, ou retour à la fiche | idem, `admin-scope.int.test.ts` |
| 059N-13 | réponse perdue, puis renvoi | une seule prolongation | idem |
| 059N-14 | motif vide, ou de plus de 500 caractères ; panne | erreur à côté du champ, saisie gardée ; motif absent du journal du serveur | `secondary-actions.int.test.ts` |
| 059N-15 | code de plus de 15 minutes | redemandé sur place, motif gardé, rien d'enregistré avant un nouvel appui | `administration-suspension.spec.ts` |
| 059N-16 | action impossible, compte en suppression ou inconnu, adresse directe | action absente et refusée ; retour à la fiche, ou « introuvable » | idem |
| 059N-17 | les quatre actions et l'aperçu envoyés directement : sans session, autre compte, code absent ou trop ancien | réponse d'une adresse inconnue, ou nouveau code demandé ; rien d'écrit ; avec un code récent, enregistré une fois | `administration-actions-directes.spec.ts` |
| 059N-18 | les quatre écrans pour toute autre personne | réponse d'une adresse inconnue | `administration.spec.ts` |
| 059N-19 | e-mail de suspension : français, arabe, échec, base en panne, déjà réactivé | un seul essai ; le compte reste suspendu ; échec visible dans la fiche | `secondary-actions.int.test.ts` |
| 059N-20 | 320 px, police à 200 %, police large, clavier seul, axe | rien de coupé ; boutons d'action jamais fixés | `administration-suspension.spec.ts` |

Non couvert : essai sur appareil et lecteur d'écran ; vrai envoi d'e-mail ; écrans sans JavaScript.

### 7.108 « Vos créneaux » sans visio et bandeaux (ticket 059-r) — besoins US-P3 (CA1, CA3), US-P6 ; maquette `p3-sans-visio.md`
Commandes : `pnpm --filter @rdv/domain test slots subscription`, `pnpm --filter @rdv/web test slots-flow slots-services subscription-view`, `pnpm test:e2e creneaux-sans-visio`. Abonnement ouvert sur le cinquième serveur, fermé sur le premier. La visio (059R-11) demande le serveur LiveKit local.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| 059R-01 | sans visio, plages mêlées | aucun choix de mode ni « Tout en visio » ; plages en visio « fermées », à leur place dans le jour | `creneaux-sans-visio.spec.ts` |
| 059R-02 | enregistrer sans toucher aux plages fermées | base inchangée | idem, `slots-services.int.test.ts` |
| 059R-03 | ajout, proposition cochée, avec et sans JavaScript | plage sur place ; une proposition ne recouvre pas une plage fermée | idem, `slots-flow.test.ts`, `weekly-schedule.test.ts` |
| 059R-04 | « Passer sur place » au clavier, « Tout sur place », « Retirer » | plage ordinaire, focus sur son heure de début ; « Tout sur place » disparaît avec la dernière plage fermée | `creneaux-sans-visio.spec.ts` |
| 059R-05 | chevauchement avec une plage fermée, avant ou après elle | erreur sous la plage sur place | idem, `weekly-schedule.test.ts` |
| 059R-06 | formule changée pendant que la page est ouverte ; page falsifiée ; plage nouvelle, heure ou jour changé, sur place passée en visio | refus, rien d'enregistré, saisie gardée ; sous chaque plage en cause, un texte lu avec son bouton, et un lien dans l'encadré, jusqu'à ce qu'elle passe sur place ou soit retirée | `creneaux-sans-visio.spec.ts`, `slots-flow.test.ts`, `slots-services.int.test.ts` |
| 059R-07 | fin de la visio connue : 8 jours avant, 7 derniers jours, dernier jour, lendemain, à la minute près | P3 l'annonce dès qu'elle est connue ; bandeau les 7 derniers jours, s'il y a une plage en visio | `subscription-display.test.ts`, `subscription-view.test.ts`, `creneaux-sans-visio.spec.ts` |
| 059R-08 | aucune plage sur place : en visio seulement, puis aucune plage, avec et sans rendez-vous | P3, agenda (trois vues) et « Votre lien » le disent ; carte sans créneaux seule quand elle s'affiche | `creneaux-sans-visio.spec.ts` |
| 059R-09 | échéance, grâce, suspension en même temps | leur bandeau d'abord, un seul à la fois | `subscription-view.test.ts` |
| 059R-10 | la visio revient | plages rouvertes sans rien refaire, visibles du client | `creneaux-sans-visio.spec.ts` |
| 059R-11 | visio réservée, puis formule sans visio | rappel parti, visible dans l'agenda, les deux entrent en visio | idem |
| 059R-12 | essai, formule avec visio, abonnement pas ouvert, réglages incomplets | P3 et Réglages comme avant | idem, `slots-services.int.test.ts` |
| 059R-13 | abonnement illisible à l'enregistrement ; plages d'un autre compte | rien d'enregistré ; aucun droit tiré de l'autre compte | `slots-services.int.test.ts` |
| 059R-14 | trois thèmes, fr et ar, heures longues, 320 px, 200 %, police large, axe | rien de coupé ni superposé ; heure jamais coupée au milieu | `creneaux-sans-visio.spec.ts` |
| 059R-15 | page ouverte sans visio, la visio revient avant l'envoi | seule la plage passée sur place change | `creneaux-sans-visio.spec.ts` (QA) |
| 059R-16 | sans JavaScript, formule changée page ouverte, deux envois, puis retour de la visio | refus à chaque envoi, saisie gardée, puis enregistrée | idem |
| 059R-17 | double envoi ; page plus ancienne envoyée après un retrait | plage fermée ni doublée ni remise | idem |
| 059R-18 | abonnement illisible à l'envoi, à l'écran | échec dit, saisie gardée, nouvel envoi accepté | idem |
| 059R-19 | compte suspendu : après l'essai, fin de la visio connue, avec visio, sans visio | bandeau de suspension seul ; « fermées » seulement sans visio | idem |
| 059R-20 | clavier : ordre dans une plage fermée, « Retirer », « Tout sur place » | focus sur l'élément utile suivant | idem |

Non couvert : page restée ouverte au passage de minuit (l'affichage change au prochain chargement ; l'enregistrement, lui, relit la formule) ; lecteur d'écran et appareil réel.

### 7.110 Heures entières en très grande police (BUG-059) — complète 7.108
Commande : `pnpm test:e2e heures-entieres`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| B059-01 | « Vos créneaux », 320 et 390 px, police à 200 %, fr et ar, Chromium et WebKit | aucune heure coupée au milieu ; une plage ne se coupe qu'après le tiret ; aucun mot coupé ni dépassant | `heures-entieres.spec.ts` |
| B059-02 | agenda vide et agenda sans créneaux, mêmes réglages | boutons sans mot coupé | idem |
| B059-03 | agenda Jour, Semaine, Mois ; client ; rendez-vous ; avant la visio | ni heure ni mot coupé, rien ne dépasse | idem |
| B059-04 | écran d'annulation ; encadré de confirmation dans les deux autres thèmes | aucune heure ni aucun mot coupé, dans le message comme dans les boutons | idem |
| B059-07 | boutons des clients, de « Votre lien », des Réglages, des suppressions et des pages introuvables | aucun mot coupé | idem |
| B059-09 | nom lu de la première proposition (arbre d'accessibilité de Chrome), fr et ar, taille normale puis 320 px et 200 % | texte complet, mots séparés | idem |
| B059-05 | propositions et cartes de l'agenda vide, thèmes « Nuit et safran » et « Encre » | comme B059-01 et B059-02 | idem |
| B059-08 | carte « Messages WhatsApp » du rendez-vous, thèmes « Nuit et safran » et « Encre » | aucun mot coupé (« Réponse ») | idem |
| B059-06 | propositions en police large, 320 px, 100 % et 200 % | rien ne dépasse | `creneaux-sans-visio.spec.ts` |
| 059R-21 | plages ajoutées à la main (mercredi, puis lundi) et refusées | liens de l'encadré dans l'ordre de la semaine, puis des heures | `creneaux-sans-visio.spec.ts` |

Non couvert : appareil réel.

### 7.109 Retour vers « Votre profil » pendant la mise en route (BUG-058) — ticket 009 (CA6)
Commandes : `pnpm test:e2e retour-mise-en-route` ; `pnpm --filter @rdv/web test pro-profile profil/actions`. Quatre navigateurs ; preuve du numéro éteinte, allumée, codes suspendus.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| B058-01 | première saisie, retour depuis P3, tout corrigé (fr, ar) ; sans JavaScript | P2 rempli, étape 1 sur 2 ; corrections en base, lien tiré du nom corrigé (ticket 060) ; P3 | `retour-mise-en-route.spec.ts` |
| B058-02 | numéro d'un autre compte à la correction | refus sous le champ, saisie gardée, base inchangée | idem, `actions.int.test.ts` |
| B058-03 | créneaux enregistrés : deux retours, ou adresse directe | agenda | idem |
| B058-04 | numéro prouvé, ou compte ouvert par WhatsApp avec son adresse prouvée | P2 rempli, identifiant en lecture seule, aucun nouveau code, P3 | `retour-mise-en-route.spec.ts` |
| B058-05 | code pas encore saisi, page rouverte, autre numéro | même parcours de preuve | idem |
| B058-06 | `?retour=`, numéro prouvé, retour ; avec et sans créneaux | page demandée au départ ; nom changé avant la preuve gardé | idem, `actions.int.test.ts` |
| B058-07 | codes suspendus : retour, autre numéro | P2 rempli, numéro déclaré remplacé, aucun code, P3 | `retour-mise-en-route.spec.ts` |
| B058-08 | numéro déclaré pendant la suspension, prouvé avant tout créneau | P3, pas l'agenda | idem, `profile-next-path.test.ts` |
| B058-09 | page restée ouverte, mise en route finie ailleurs | saisie différente : message, saisie gardée, rien d'écrit ; saisie identique : agenda | idem, `actions.int.test.ts`, `unsaved-input.test.ts` |
| B058-10 | page restée ouverte, autre numéro ou autre adresse déjà prouvés | message, aucun code, identifiant prouvé inchangé ; puis « Continuer » enregistre le nom | idem |
| B058-11 | deux envois simultanés ; deux comptes vers le même numéro | un envoi en entier ; un seul compte l'obtient | `actions.int.test.ts` |
| B058-12 | second temps envoyé deux fois | P3, sans erreur | idem |
| B058-13 | deux onglets à la saisie du code, deux numéros, l'un après l'autre | le second est refusé avec un message, le numéro prouvé reste | `retour-mise-en-route.spec.ts` (QA) |
| B058-14 | compte ouvert par WhatsApp, autre adresse prouvée pendant la saisie du code | message, saisie gardée, adresse prouvée inchangée | idem (QA) |
| B058-15 | `?retour=`, numéro prouvé dans un autre onglet, nom changé | message, saisie gardée, rien d'écrit, aucun code | idem (QA) |
| B058-16 | sans JavaScript, autre numéro prouvé ailleurs | message, saisie gardée, rien d'écrit | idem (QA) |
| B058-17 | sans JavaScript, page périmée : mise en route finie ailleurs ; `?retour=` et numéro prouvé ailleurs | message, saisie gardée, rien d'écrit | idem (QA) |
| B058-18 | `?retour=`, autre numéro prouvé ailleurs, aucun créneau | message, puis numéro en lecture seule ; « Continuer » enregistre le nom, P3 | idem |
| B058-19 | page de P2 en réponse à un envoi ; simple ouverture, en-tête interne envoyé par le navigateur | aucune redirection ; redirigée comme avant | `actions.int.test.ts` |
| B058-20 | requêtes directes : ouverture avec l'en-tête interne forgé, envoi sans action, visiteur sans session | redirigée ; rien d'écrit ; connexion | `retour-mise-en-route.spec.ts`, `proxy.test.ts` (QA) |

Non couvert : essai sur appareil ; page gardée telle quelle par Safari au retour.

### 7.111 Tests instables : numéros de test, choix de l'affichage de l'agenda (BUG-060)
Commandes : `pnpm --filter @rdv/db test client-account.int.test.ts` ; `pnpm test:e2e agenda-mois -g "mémoire par appareil|sans relire" --repeat-each=20 --workers=2`.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| B060-01 | choisir « Mois », puis rouvrir l'agenda aussitôt | la page demandée s'ouvre, en « Mois » ; rien ne ramène à l'ancienne adresse | `agenda-mois.spec.ts` |
| B060-02 | choisir « Mois », mois suivant, puis « Jour » | choix retenus ; la page entière n'est jamais relue | idem |
| B060-03 | `POST` : affichage connu ; inconnu, absent, interrupteur éteint | même cookie que sans JavaScript, réponse 204 ; sinon aucun cookie | `affichage/route.test.ts` |
| B060-04 | choisir « Mois » et ouvrir « Clients » aussitôt, puis revenir par le menu | « Clients » s'ouvre ; l'agenda revient en « Mois » | `agenda-mois.spec.ts` |
| B060-05 | délai avant la barre de chargement, même si le clic est lent à traiter | entre 90 et 200 ms, mesuré depuis le début du clic (écouteur en phase de capture) | `indicateur-de-chargement.spec.ts` |

**Règle** : aucun numéro ni adresse au hasard dans un test. Intégration : `uniquePhone()` (`@rdv/db/testing`). e2e : `uniqueMobile()`, `uniqueSpacedMobile()`, `uniqueCanadianPhone()`, `uniqueClientIp()` (`helpers/database.ts`), `uniqueEmail()`. Le préfixe 068 leur est réservé : ne pas l'employer pour un numéro fixe enregistré en base.

Non couvert : Safari sur un vrai iPhone ou un vrai Mac.

### 7.112 Le lien suit le nom pendant la mise en route (ticket 060) — décision 63 ; ticket 009 (CA4, CA6)
Commandes : `pnpm --filter @rdv/domain test slug.test.ts` ; `pnpm --filter @rdv/db test pro-account professional-scope` ; `pnpm --filter @rdv/web test pro-link-freeze` ; `pnpm test:e2e retour-mise-en-route`. e2e : quatre navigateurs.

| Id | Cas | Attendu | Test |
|---|---|---|---|
| T060-01 | nom corrigé après le retour de P3, par le navigateur (fr, ar) ou par « Retour » ; sans JavaScript ; preuve du numéro allumée, avant et après le code | lien tiré du nouveau nom, page publique ouverte ; ancienne adresse introuvable et de nouveau libre | `retour-mise-en-route.spec.ts`, `pro-account.int.test.ts` |
| T060-02 | même nom, accent, majuscule ; adresse sans suffixe libérée | lien inchangé, suffixe gardé | `slug.test.ts`, `pro-account.int.test.ts` |
| T060-03 | lien voulu déjà pris ; « X 2 » corrigé en « X » | suffixe suivant ; son propre lien ne compte pas comme pris | `pro-account.int.test.ts` |
| T060-04 | arabe → arabe, latin → arabe, arabe → latin | inchangé, inchangé, tiré du nouveau nom | idem, `slug.test.ts` |
| T060-05 | créneaux enregistrés, puis nom corrigé ; puis créneaux retirés de la base | nom changé, lien inchangé | idem, `retour-mise-en-route.spec.ts` |
| T060-06 | P4, P9 ou P11 ouvert avant tout créneau, puis nom corrigé (un essai par écran) | lien inchangé, il ouvre la page | `retour-mise-en-route.spec.ts` |
| T060-07 | P3 et agenda ouverts ; P4 et P9 demandés d'avance par le menu (vérifié), liens survolés | rien n'est figé, le lien suit le nom | idem |
| T060-08 | nom corrigé pendant l'ouverture de P4, ou pendant l'enregistrement des créneaux, dans les deux ordres | aucune erreur ; le lien montré est celui de la base ; il ne bouge plus | `pro-account.int.test.ts` |
| T060-09 | deux corrections simultanées ; deux professionnels vers le même lien | nom et lien du même envoi ; deux liens différents | idem |
| T060-10 | compte inséré sans la colonne ; créneaux enregistrés par la version précédente ; numéro refusé | lien inchangé | idem |
| T060-11 | `freezeSlug`, `replaceWeeklySchedule`, `createWeeklyAvailability` | colonne à faux ; même lien rendu deux fois ; autre professionnel non touché | `professional-scope.int.test.ts` |
| T060-12 | garde-fou : écran de l'espace qui montre le lien sans `freezeSlug()`, ou qui lit `professional.slug` | refusé | `pro-link-freeze.test.ts` |

Non couvert : essai sur appareil ; panne de la base pendant que P4 fige le lien (même chemin que la lecture impossible, `loadFailed`).

## 8. Fonctionnalité A (ticket NNN) — besoins AAA-1 (modèle de section)

### 2.1 Référence et nominal
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| A-R01 | | | |

### 2.2 Limites

### 2.3 Invalides

### 2.4 Hors périmètre
