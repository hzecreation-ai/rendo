# BUG-011 — Une coupure du réseau pendant un envoi de formulaire affiche une page d'erreur en anglais (confirmation d'annulation de P6, sans doute aussi les autres formulaires)

- **Statut** : en revue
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

## Revue + QA (JJ/MM/AAAA)
