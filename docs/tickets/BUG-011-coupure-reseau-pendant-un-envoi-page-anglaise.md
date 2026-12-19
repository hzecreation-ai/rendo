# BUG-011 — Une coupure du réseau pendant un envoi de formulaire affiche une page d'erreur en anglais (confirmation d'annulation de P6, sans doute aussi les autres formulaires)

- **Statut** : corrigé — fusionné dans develop (19/12/2026, PR #93)
- **Gravité** : moyenne (relevée par le PO le 17/12/2026 ; à l'origine « mineure » : gêne sur réseau mobile faible ; rien n'est écrit, rien n'est perdu, le professionnel peut recharger)
- **Trouvé le** : 17/12/2026, par la QA du ticket 018
- **Tickets liés** : 018 (confirmation d'annulation, état 3d de la maquette P6), 008 (P1), 009 (P2), 010 (P3), 015 (C2)
- **Branche** : `fix/bugs-tests-instables` (avec BUG-010 et BUG-016 ; nom prévu à l'origine : `fix/BUG-011-coupure-reseau-envoi`)

## Décision PO (17/12/2026, recette du ticket 018)
Ne bloque pas le 018 ; traité à part. Gravité relevée à **moyenne** : le professionnel est souvent sur réseau mobile hors du bureau, et une page en anglais sans issue casse la confiance. À corriger **avant l'ouverture du pilote** (au plus tard avec le 021-z). Attendu en plus du message `cancelFailed` : une page d'erreur traduite (`fr`, `ar`), au vouvoiement, pour toute erreur imprévue (textes à fixer par le PO avec la correction).

## Étapes pour reproduire
1. Ouvrir un rendez-vous à venir sur P6 (`/pro/rendez-vous/{id}`), appuyer sur « Annuler le rendez-vous ».
2. Couper la connexion **sans que le navigateur le sache** (`navigator.onLine` reste vrai : réseau mobile qui décroche, Wi-Fi sans Internet ; dans Playwright, `page.route` qui abandonne les requêtes POST).
3. Appuyer sur « Oui, annuler le rendez-vous ».

## Attendu
La confirmation reste ouverte avec `proAppointment.error.cancelFailed` (« Le rendez-vous n'a pas pu être annulé. Vérifiez votre connexion, puis réessayez. »), comme quand le navigateur se sait hors ligne (état 3d de la maquette P6). Même attente pour les autres formulaires à action serveur (P1, P2, P3, C2), **non vérifiés** ici : même mécanisme (`useActionState`), même absence de `error.tsx`, à confirmer.

## Obtenu
Page d'erreur générique de Next.js, en anglais : « This page couldn't load. Reload to try again, or go back. » La confirmation disparaît ; le rendez-vous reste `BOOKED` (rien n'est écrit). Reproduit dans Chromium (projet `chromium-phone`), le 17/12/2026.

Le cas « hors ligne connu » (`navigator.onLine` faux) est, lui, bien traité par `cancel-controls.tsx` (test « hors ligne » de `rendez-vous-pro.spec.ts`).

## Piste
L'appel de l'action serveur rejette (erreur de `fetch`) ; `useActionState` relance l'erreur vers la limite d'erreur la plus proche, et le site n'a aucun `error.tsx` : Next.js montre sa page par défaut. Deux corrections possibles (à trancher par l'architecte, car elles valent pour tous les formulaires) :
- envelopper l'action côté navigateur (`try`/`catch` autour de l'appel, renvoyer l'état d'erreur réseau) dans chaque formulaire, ou par une petite aide commune ;
- et/ou ajouter un `error.tsx` traduit (français, arabe) dans l'espace du professionnel et sur les pages du client, pour qu'aucune erreur imprévue n'affiche de l'anglais.

## Correction
Les deux pistes, ensemble (elles se complètent ; aucune ne change l'architecture, aucune dépendance ajoutée) :

1. **Chaque formulaire rattrape l'envoi qui n'aboutit pas.** Petite aide commune `apps/web/src/components/send-failure.ts` : `catchSendFailure` enveloppe l'action serveur ; une erreur levée par l'envoi (réseau coupé, réponse perdue ou illisible) devient l'état d'échec **déjà existant** du formulaire, saisie gardée. Les redirections et « introuvable » de Next.js sont relancées telles quelles (`unstable_rethrow`, fonction publique de `next/navigation`). Le crochet `useSendFailureSafeAction` donne à `useActionState` l'action serveur telle quelle dans la page du serveur (le formulaire marche toujours sans JavaScript : React n'écrit l'adresse de l'action dans la page que pour une action serveur), puis la version enveloppée une fois la page prise en main.
   Formulaires couverts et message montré (aucun texte nouveau) :
   - P6, confirmation d'annulation : `proAppointment.error.cancelFailed`, la confirmation reste ouverte ;
   - C2 : `booking.error.failed`, nom et numéro gardés (la même clé de réservation repart au prochain appui : un seul rendez-vous) ;
   - P1 : `proLogin.error.sendFailed` pour une demande de code, `common.error.generic` pour la vérification du code ; adresse ou code gardés ;
   - P2 (profil) : `proProfile.error.saveFailed` ; P3 (créneaux) : `proSlots.error.saveFailed` ; P11 (compte) : `proAccount.error.saveFailed` ; saisie gardée ;
   - P8 (supprimer un client) et suppression du compte : `deleteFailed`, l'encadré reste ouvert ;
   - Réglages, ligne « Langue » : `proSettings.language.error`.
   - Déjà protégés avant ce bug (inchangés) : C4 (`client-appointment-actions.tsx`) et P10 « Thème » (`theme-picker.tsx`).
2. **Page d'erreur traduite** `apps/web/src/app/(app)/error.tsx` pour toute autre erreur imprévue d'une page du site : identité du produit, titre (focalisé), phrase, bouton « Réessayer » (`common.retry`, qui relance la page). Textes envoyés au navigateur par la mise en page racine (`app/(app)/layout.tsx`, seulement `errorPage.*` et `common.retry`). Constaté pendant la vérification « avant correction » : quand un formulaire n'est pas rattrapé, c'est maintenant cette page, en français, qui s'affiche (« Cette page n'a pas pu s'afficher »), plus la page anglaise de Next.js.

### Textes nouveaux : **à valider par le PO** (proposés par le développeur le 19/12/2026, aucun texte fixé dans la fiche)
Espace de noms `errorPage` (`packages/i18n/src/messages/{fr,ar}/errorPage.json`) :

| Clé | fr | ar |
|---|---|---|
| `errorPage.title` | Cette page n'a pas pu s'afficher | تعذّر عرض هذه الصفحة |
| `errorPage.text` | Vérifiez votre connexion, puis réessayez. | تحققوا من الاتصال ثم أعيدوا المحاولة. |
| `errorPage.metaTitle` (onglet) | Page indisponible · Rendo | الصفحة غير متاحة · روندو |
| bouton (clé existante `common.retry`) | Réessayer | إعادة المحاولة |

L'arabe reprend la tournure déjà validée de `common.offline`. Arabe non relu par un locuteur natif.

## Tests
- Reproducteur de P6 réactivé (`rendez-vous-pro.spec.ts`, « BUG-011 : coupure pendant l'envoi (en ligne)… »), et recopié pour C2 (`reserver-sans-compte.spec.ts`), P1 (`pro-connexion.spec.ts`), P3 (`vos-creneaux.spec.ts`) et P8 (`supprimer-un-client.spec.ts`) : coupure simulée par `page.route` qui abandonne les envois (POST), message d'échec, saisie gardée, rien d'écrit, puis nouvel essai réussi une fois le réseau revenu.
- Vérifiés **rouges sans la correction** le 19/12/2026 (enveloppe désactivée, site reconstruit, `chromium-phone`) : 5 sur 5 ; P6 montrait alors la nouvelle page d'erreur française au lieu de la confirmation.
- Stabilité : les 5 tests, 4 navigateurs (Chromium et WebKit, téléphone et ordinateur), `--repeat-each=10` : **200/200 verts**.
- Unitaires : `apps/web/src/components/send-failure.test.ts` (échec réseau → état d'échec ; redirection et « introuvable » relancés), `apps/web/src/app/(app)/error-page.test.tsx` (textes fr et ar, bouton, aucun détail de l'erreur ni anglais), `theme-scope-placement.test.ts` (la page d'erreur pose le seul jeu de la page).

## Comment tester
- Test ciblé : `E2E_PORT=… pnpm exec playwright test rendez-vous-pro -g "BUG-011"` depuis `e2e/`, une fois `test.fixme` remplacé par `test`.
- Sur l'appareil de test : sur le téléphone, ouvrir la confirmation, passer en mode avion **après** l'ouverture de la page mais en gardant le Wi-Fi connecté à un réseau sans Internet, puis « Oui ».

## Fichiers modifiés
- `apps/web/src/components/send-failure.ts` (nouveau), `send-failure.test.ts` (nouveau)
- `apps/web/src/app/(app)/error.tsx` (nouveau), `error-page.test.tsx` (nouveau), `apps/web/src/app/(app)/layout.tsx`
- Formulaires : `pro-appointment/cancel-controls.tsx`, `booking/booking-form.tsx`, `app/(app)/(produit)/pro/connexion/login-form.tsx`, `app/(app)/pro/(espace)/profil/profile-form.tsx`, `…/creneaux/slots-form.tsx`, `…/reglages/compte/account-form.tsx`, `…/reglages/language-switch.tsx`, `pro-account/delete-account-controls.tsx`, `pro-clients/delete-client-controls.tsx`
- `packages/i18n/src/messages/{fr,ar}/errorPage.json` (nouveaux), `packages/i18n/src/messages/index.ts`
- `apps/web/src/theme-scope-placement.test.ts`
- e2e : `rendez-vous-pro.spec.ts`, `reserver-sans-compte.spec.ts`, `pro-connexion.spec.ts`, `vos-creneaux.spec.ts`, `supprimer-un-client.spec.ts`
- `docs/tests.md` (RP-11)

## Réalisation (19/12/2026, développeur)
- Fait : voir « Correction ». Tous les formulaires à action serveur du site gardent leur message d'échec et la saisie quand le réseau coupe pendant l'envoi ; toute autre erreur imprévue montre une page traduite.
- Comment tester : depuis `e2e/`, après `pnpm --filter @rdv/web build:e2e` : `E2E_PORT=3721 pnpm exec playwright test rendez-vous-pro reserver-sans-compte vos-creneaux supprimer-un-client pro-connexion -g "BUG-011"`. Sur le téléphone : voir ci-dessus (mode avion après l'ouverture de la page, Wi-Fi sans Internet).
- Points d'attention pour la revue :
  - **Textes `errorPage.*` à valider par le PO** (fr et ar) avant la fusion ; la page d'erreur n'a pas de maquette (identité du produit, mise en page proche de la page « introuvable », sans dessin ni lien d'accueil) : avis du designer souhaitable.
  - La page d'erreur n'est vérifiée qu'en test unitaire (rendu fr et ar) et vue une fois dans le navigateur pendant la vérification « avant correction » : aucun moyen propre de provoquer une erreur imprévue dans le site construit.
  - P2, P11, ligne « Langue » et suppression du compte : même aide, même mécanisme, mais pas de test de bout en bout propre à la coupure (leurs tests existants restent verts).
  - Erreur d'une action serveur elle-même (exception sur le serveur, non rattrapée par l'action) : traitée comme un échec d'envoi (message « réessayez »), plus comme une page d'erreur.
  - Hors périmètre, inchangés : « Se déconnecter » (en cas de coupure, rien ne se passe, on peut réessayer), mémorisation de la vue de l'agenda (sans effet visible). Une erreur dans la mise en page racine elle-même afficherait encore la page de Next.js (`global-error`, non ajouté).
  - Non essayé sur l'appareil de test (téléphone du porteur) ; pas de captures produites.

## Revue + QA (19/12/2026)

**Verdict : vert.** Les 9 formulaires gardent la saisie et montrent leur message existant après une coupure. Les redirections et les envois sans JavaScript marchent toujours. La page d'erreur est traduite et ne montre aucun détail. **Avant la fusion, la recette PO des textes `errorPage.*` reste à faire** (point déjà noté par le développeur).

### Suite complète
- Suite complète (worktree `qa/bugs`, 19/12/2026) : `pnpm check` vert : format, lint, types, unitaires et intégration **2 192/2 192** (domain 537, db 291, web 861, integrations 162, i18n 199, jobs 48, racine 94), build. E2e liés (`E2E_PORT=3731`, 8 projets) : `rendez-vous-pro`, `reserver-sans-compte`, `pro-connexion`, `vos-creneaux`, `supprimer-un-client` : **513 verts, 43 sautés, 0 rouge** ; `votre-profil`, `votre-compte`, `reglages`, `supprimer-son-compte`, `rejoindre-la-visio`, `essai-visio-recette`, `visio-erreurs` : **506 verts, 79 sautés, 0 rouge**.
- Stabilité : les 5 tests « BUG-011 » du développeur, 4 navigateurs, `--repeat-each=5` : **100/100 verts** ; les 2 tests ajoutés par la QA, 4 navigateurs, `--repeat-each=3` : **24/24 verts**.

### Points vérifiés
- **Aide `send-failure.ts`** : ✅ Elle sert dans les 9 formulaires à `useActionState` du site (P1, P2, P3, P6, P8, P11, « Langue », suppression du compte, C2). Grâce à `useMemo`, l'enveloppe n'est pas refaite à chaque rendu : chaque `toXxxFailed` est une fonction du module. Thème (P10) et C4 avaient déjà leur propre protection.
- **Redirections** : ✅ Sur le navigateur, Next 16.5.1 rejette la promesse de l'action avec une erreur de redirection (`server-action-reducer.js`). `unstable_rethrow` (version navigateur : `isNextRouterError`, et aussi `cause`) la relance telle quelle. Les tests « nouvel essai réussi » de P3, P6, P8, P11 et C2 passent justement par cette redirection.
- **Sans JavaScript** : ✅ Avant la prise en main, `useActionState` reçoit l'action serveur telle quelle, donc la page du serveur garde l'adresse de l'action. Les tests « sans JavaScript » de C2, P3, P6, P8 et P11 sont verts.
- **Page `error.tsx`** : ✅ Elle reçoit bien `retry` de Next 16.5.1 (`ErrorInfo` : `error`, `reset`, `retry`). Elle est traduite et au vouvoiement, avec l'identité du produit et un titre focalisé. Elle ne lit jamais `error`.
- **Vraie erreur imprévue** (essai QA, puis annulé) : une erreur levée dans la page publique `/demo-salma`, site reconstruit. Résultat : statut 500 ; page « Cette page n'a pas pu s'afficher » / « تعذّر عرض هذه الصفحة » ; onglet « Page indisponible · Rendo » / « الصفحة غير متاحة · روندو » ; `dir=rtl` en arabe ; titre focalisé ; « Réessayer » relance la page. Le message de l'erreur ne figure pas dans le HTML (seulement dans le journal du serveur). Aucun texte anglais. axe sans violation bloquante. Rien ne déborde à 320 px et police à 200 %. Vérifié dans Chromium (téléphone) et WebKit (ordinateur), en fr et en ar.

### Revue de code
Bloquant : aucun.
Important :
- Textes `errorPage.*` (fr, ar) proposés par le développeur, sans maquette : **recette PO à faire avant la fusion**. L'avis du designer est souhaitable.
Mineur :
- `app/(app)/error.tsx` : le titre prend sa taille de valeurs écrites en dur (`text-[1.625rem]`, `min-[56em]:text-[2.125rem]`) au lieu des jetons `text-title` / `text-title-lg` des autres écrans. Au chargement, Chromium entoure ce titre d'un cadre de focus. À harmoniser selon l'avis du designer.
- Toute exception d'une action serveur, et plus seulement une coupure, affiche maintenant le message « réessayez » du formulaire, et non plus la page d'erreur. C'est voulu et noté par le développeur. L'erreur reste dans le journal du serveur.
- Cas limite, déduit du code et non reproduit : un envoi fait pendant la prise en main, que React rejoue ensuite, peut encore partir avec l'action brute. Une coupure à ce moment-là montrerait la page d'erreur, mais traduite. C'est très rare : à garder en tête seulement.

### Tests ajoutés par la QA (commit séparé `197f719`)
- `votre-compte.spec.ts` « BUG-011 : coupure pendant l'envoi (en ligne)… » (P11) : encadré `saveFailed`, saisie gardée, rien d'écrit, puis l'enregistrement réussit.
- `reglages.spec.ts` « BUG-011 : coupure pendant l'envoi (en ligne)… » (ligne « Langue ») : `proSettings.language.error`, la langue ne change pas, puis elle change.

### Contre-épreuves (chacune annulée ensuite, `git diff` vide)
- Sans `unstable_rethrow` dans `send-failure.ts` → **2 rouges** unitaires (redirection et « introuvable » pris pour un échec).
- `useSendFailureSafeAction` qui rend toujours l'action brute, site reconstruit → les tests BUG-011 de C2 et de P6 sont **rouges** (une 1re fois), puis les 2 tests ajoutés par la QA aussi (une 2e fois).

### Non vérifié
- **Pas d'essai sur l'appareil** (téléphone du porteur, réseau sans Internet) et pas de captures pour le porteur.
- Pas de test de bout en bout propre à la coupure pour P2 ni pour la suppression du compte : même aide, vérifiés seulement en lisant le code.
- Erreur dans la mise en page racine (`global-error` absent) ; lecteur d'écran réel ; arabe relu par un locuteur natif.

## Textes exacts (validés par le PO le 19/12/2026, sans changement)

| Clé | fr | ar |
|---|---|---|
| `errorPage.title` | Cette page n'a pas pu s'afficher | تعذّر عرض هذه الصفحة |
| `errorPage.text` | Vérifiez votre connexion, puis réessayez. | تحققوا من الاتصال ثم أعيدوا المحاولة. |
| `errorPage.metaTitle` | Page indisponible · Rendo | الصفحة غير متاحة · روندو |
| `common.retry` (existant) | Réessayer | إعادة المحاولة |

Aucune modification à faire dans les fichiers de traduction : les valeurs ci-dessus sont celles déjà présentes dans `errorPage.json`.

## Recette PO (19/12/2026)

**Verdict : accepté.** Recette faite **sur dossier** (fiche, textes de `packages/i18n/src/messages/{fr,ar}/errorPage.json` et `common.json`, essai de la QA décrit plus haut). **Non vérifié sur l'appareil de test.**

Textes :
- `errorPage.title` : juste et prudent. Il dit ce qui s'est passé sans en donner la cause, qu'on ne connaît pas (coupure ou erreur du serveur). Vouvoiement sans objet (pas de verbe adressé).
- `errorPage.text` : gardé tel quel. La page sert aussi pour une erreur du serveur, où la connexion n'est pas en cause ; mais la phrase est une consigne et non un diagnostic, la coupure du réseau mobile reste de loin le cas le plus probable chez nos utilisateurs, et c'est mot pour mot la fin de `common.offline` déjà validée. Une phrase de plus alourdirait l'écran sans aider.
- `errorPage.metaTitle` : même forme que `notFound.metaTitle` (« Page introuvable · Rendo » / « الصفحة غير موجودة · روندو »).
- **Nom du produit en arabe** : « روندو », écrit comme partout ailleurs dans le produit (`landing`, `notFound`, `booking`, `accountDeletion`, `accountDeleted`, `clientAppointment`). Conforme.
- Arabe : formule polie au pluriel (« تحققوا… أعيدوا »), comme `common.offline` et `common.error.generic`. Relecture par un locuteur natif toujours à prévoir, comme pour l'ensemble de l'arabe du produit (pas propre à ce bug).
- Aucun texte anglais, aucun détail technique de l'erreur à l'écran (vérifié par la QA) : conforme à la décision PO du 17/12/2026.

Comportement :
- **Formulaire qui échoue** : la saisie est gardée et le formulaire affiche son message d'échec habituel (aucun texte nouveau). C'est ce que la décision PO du 17/12/2026 demandait ; c'est le bon choix pour un professionnel sur réseau mobile : il n'a rien à retaper. Accepté pour les 9 formulaires listés.
- **Réservation C2** : point métier vérifié : le nouvel essai repart avec la même clé, donc **un seul rendez-vous** même si le premier envoi était en fait arrivé. Indispensable pour ne pas créer de doublon dans l'agenda du professionnel.
- **Exception d'une action serveur** affichée comme un échec d'envoi (« réessayez ») plutôt que par la page d'erreur : accepté. Pour l'utilisateur, le résultat est le même (rien n'est fait, il peut réessayer), et il garde sa saisie.
- Connexion P1, vérification du code : `common.error.generic` (« Une erreur est survenue. Réessayez dans un instant. ») ; acceptable, le code reste saisi.

Observations (pas de ticket, pas bloquant) :
- La page d'erreur n'offre que « Réessayer ». Si l'erreur persiste, le seul recours est le bouton « retour » du navigateur. Acceptable pour une page rare ; à revoir avec le designer si le pilote montre qu'elle s'affiche souvent.
- Taille du titre et cadre de focus (point mineur de la QA) : relève du designer, pas de la recette.
- Avant la fusion : captures (fr et ar, téléphone) à montrer au porteur, puisque la page d'erreur est un changement visible.
