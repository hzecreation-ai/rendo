# Ticket 027-c — Le client supprime son compte (depuis « Mes rendez-vous », écran C7)

- **Statut** : terminé — fusionné dans develop (19/12/2026, PR #98)
- **Taille** : S
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : 027-a, 027-b ; maquette de la confirmation sur C7 validée
- **Besoins** : décision 20.3 (« le client supprime le sien ») ; loi 09-08, droit d'effacement ; architecture parties 5.5, 7.1 (C7), 9.3 ; ADR 005
- **Recette PO** : requise (textes de la confirmation, ce qui reste chez les professionnels)
- **Branche** : `feature/027-c-supprimer-compte-client`

## Besoin (porteur)
« Corriger et supprimer : Oui. [...] le client supprime le sien » (décision 20.3).

## Objectif
Un client connecté supprime son compte depuis « Mes rendez-vous », après une confirmation qui explique que ses rendez-vous restent chez chaque professionnel. Son compte de connexion disparaît.

## Critères d'acceptation
- [ ] CA1 : action secondaire « Supprimer mon compte » sur C7 ; confirmation qui dit l'effet : le compte et la connexion sont effacés ; les rendez-vous restent chez chaque professionnel, à qui l'on peut demander de les effacer ; jamais en un seul clic.
- [ ] CA2 : effet dans une seule transaction : `User` du client et ses sessions supprimés ; `Client.userId` remis à vide sur toutes ses fiches ; aucun rendez-vous n'est annulé ni supprimé ; aucun message n'est envoyé.
- [ ] CA3 : après la suppression, le client est déconnecté et revient sur une page d'information (identité du produit) ; un nouveau code WhatsApp crée un compte neuf, qui se relie de nouveau aux fiches portant ce numéro (règle du ticket 027-a).
- [ ] CA4 : seul le client connecté supprime son propre compte ; un professionnel connecté n'accède pas à cette action (deux usages séparés, fiche parent 027).
- [ ] CA5 : derrière l'interrupteur `CLIENT_ACCOUNT_VISIBLE` ; tests (transaction, liens remis à vide, Playwright Chromium et WebKit `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Identité du produit (C7 est commun à plusieurs professionnels), avec le test « pas de thème de professionnel » (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : demande envoyée deux fois
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : client relié à 10 professionnels
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-19 (avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`). Règles d'écriture : celles de la fiche 027-a. **Arabe à faire relire par une personne de langue maternelle avant la fusion.**

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `clientAppointments.deleteAccount` | Supprimer mon compte | حذف حسابي | ☑ |
| `clientAppointments.deleteConfirm.question` | Supprimer votre compte ? | حذف حسابكم؟ | ☑ |
| `clientAppointments.deleteConfirm.effect` | Votre compte et vos moyens de connexion seront effacés. | سيُحذف حسابكم ووسائل الدخول إليه. | ☑ |
| `clientAppointments.deleteConfirm.kept` | Vos rendez-vous restent chez chaque professionnel. Ceux à venir ne sont pas annulés, et leurs rappels WhatsApp partiront comme prévu. | تبقى مواعيدكم لدى كل مهني. المواعيد القادمة لا تُلغى، وستُرسل تذكيراتها على واتساب كما هو مقرر. | ☑ |
| `clientAppointments.deleteConfirm.askPro` | Pour les faire effacer, demandez-le à chaque professionnel. | لحذفها، اطلبوا ذلك من كل مهني. | ☑ |
| `clientAppointments.deleteConfirm.yes` | Oui, supprimer mon compte | نعم، حذف حسابي | ☑ |
| `clientAppointments.deleteConfirm.no` | Non, garder mon compte | لا، الإبقاء على حسابي | ☑ |
| `clientAppointments.deleting` | Suppression… | جارٍ الحذف… | ☑ |
| `clientAppointments.error.deleteFailed` | Votre compte n'a pas pu être supprimé. Vérifiez votre connexion, puis réessayez. | تعذّر حذف حسابكم. تحقّقوا من الاتصال ثم أعيدوا المحاولة. | ☑ |
| `clientAccount.deleted.pageTitle` *(onglet)* | Compte supprimé · Rendo | تم حذف الحساب · روندو | ☑ |
| `clientAccount.deleted.title` | Votre compte est supprimé | تم حذف حسابكم | ☑ |
| `clientAccount.deleted.text` | Vos rendez-vous restent chez vos professionnels. Vous pouvez créer un nouveau compte quand vous voulez. | تبقى مواعيدكم لدى المهنيين. يمكنكم إنشاء حساب جديد متى شئتم. | ☑ |

`deleteConfirm.effect` est découpé en trois lignes (`effect`, `kept`, `askPro`) : une idée par phrase. `kept` annonce l'envoi des rappels, jamais leur réception (S-046, S-073). La clé `clientAccount.deleted` seule (prévue au découpage) devient `clientAccount.deleted.text` : une clé ne peut pas être à la fois un texte et un groupe.

## Hors périmètre
- Effacer les fiches et rendez-vous chez les professionnels : chacun le fait depuis la fiche du client (ticket 035).
- Changement de numéro (limite acceptée en V1, ADR 005).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO (avis) : « Supprimer mon compte » sur « Mes rendez-vous » supprime le compte de connexion et défait le lien avec les fiches ; les fiches restent chez chaque professionnel, qui peut les supprimer.
- 2026-12-14, architecte : un sous-ticket à part plutôt qu'un ajout à 027-b, pour garder 027-b de taille S.
- 2026-12-15, architecte (décision 33, ticket 040) : un même numéro vérifié = un seul `User`, qui peut porter à la fois un espace professionnel et des fiches client. Si ce `User` a un `Professional`, « Supprimer mon compte » sur C7 **ne supprime pas le `User`** : il remet seulement `Client.userId` à vide sur ses fiches (le professionnel supprime son compte depuis P11, ticket 036). Test à ajouter. Sans objet tant que 040 n'est pas fait, mais à coder dès ici pour ne pas y revenir.
- 2026-12-15, PO (décision 34 du porteur) : après la suppression, l'adresse e-mail et le numéro du client sont **libérés** : un nouveau code (WhatsApp ou e-mail) crée un compte neuf (S-027). La confirmation dit « votre compte et vos moyens de connexion sont effacés », sans détailler.
- 2026-12-19, PO (maquette C7 ; avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`, question 6) : vérifié que les rappels continuent après la suppression (ils partent vers le numéro de la réservation ; CA2 ne touche ni aux rendez-vous ni aux messages). La confirmation le dit, en annonçant l'envoi et non la réception (S-073). Textes exacts fixés ci-dessus.

## Réalisation (développeur, 19/12/2026)

Fait en parallèle du 027-b (C7), sur une branche partie du 027-a. Pour ne pas toucher à la page C7 du 027-b, le point
d'entrée est un composant prêt à brancher (voir « À brancher au merge du 027-b »). BUG-019 est corrigé dans la même
branche (sa fiche).

- **Base** (`deleteClientAccount`, `@rdv/db`) : une transaction, verrou sur le `User` (`FOR UPDATE`). Fiches `Client`
  du compte détachées chez tous les professionnels ; aucun rendez-vous, aucun rappel touché, aucun message créé
  (CA2). Compte seulement client : codes en attente effacés (adresse en clair, numéro par son empreinte, BUG-019,
  `change-email-otp-<id>:`), puis le `User` (sessions, `Account`, abonnements en cascade). Compte qui porte un
  `Professional` : `User`, sessions et codes gardés, fiches seulement détachées (décision du 2026-12-15).
  Issue `DELETED` / `DETACHED` / `GONE` (compte déjà parti : second envoi, même suite qu'une réussite).
- **Action** `deleteClientAccountAction` : interrupteur relu (sinon « introuvable »), compte pris dans la session
  (CA4), sans session → C6 avec retour sur C7 ; réussite → cookies de session effacés (sauf `DETACHED`, la session
  sert aussi à l'espace pro) puis `/compte-supprime` (redirection qui remplace l'historique) ; échec →
  `clientAppointments.error.deleteFailed`, rien d'effacé.
- **Encadré** `DeleteClientAccountControls` (sur le modèle de P11, ticket 036) : bouton à contour framboise, encadré
  avec la question (focus), trois lignes, « Oui » plein framboise et « Non » ; Échap et « Non » rendent le focus au
  bouton ; `aria-busy` et `deleting` pendant l'envoi ; hors ligne : rien ne part, erreur `role="alert"` ; sans
  JavaScript : lien `?supprimer`, formulaire ordinaire. Mise en forme par le conteneur `@container/c7` du 027-b.
- **Page** `/compte-supprime` (identité du produit, titre qui prend le focus, aucun bouton, pas d'indexation,
  « introuvable » si l'interrupteur est éteint) ; `compte-supprime` ajouté aux mots réservés des liens.
- **Partagé** : l'effacement des cookies de session de P11 est sorti dans `auth/session-cookies.ts`
  (`clearAuthCookies`), utilisé par P11 et C7 (pas de changement de comportement pour P11).

### Branchement dans C7 (fait le 19/12/2026, après le merge du 027-b, PR #97)
1. Dans `apps/web/src/app/(app)/(produit)/mes-rendez-vous/page.tsx`, remplacer le commentaire
   `{/* Ticket 027-c : bouton à contour « Supprimer mon compte » ici. */}` (fin de `AccountSection`) par
   `<DeleteClientAccountSection pagePath={pagePath} searchParams={query} />` (import depuis
   `../../../../client-account-deletion/delete-client-account-section`), en le passant à `AccountSection` par une
   propriété (`deleteSection: ReactNode`), comme fait sur la branche d'essai.
2. Fichiers `packages/i18n/src/messages/{fr,ar}/clientAppointments.json` créés des deux côtés (conflit « add/add ») :
   garder les clés des deux (les nôtres : `deleteAccount`, `deleteConfirm.*`, `deleting`, `error.deleteFailed`).
3. Dans `e2e/tests/supprimer-compte-client.spec.ts`, retirer `.fixme` de `test.describe.fixme("supprimer son compte
   depuis C7 …")`.

Vérifié avant le merge sur une branche d'essai locale (027-c + 027-b, branchement ci-dessus), supprimée ensuite :
les 6 tests C7 × 4 navigateurs verts, avec `compte-client-connexion` et `supprimer-son-compte` (171 réussis).

### Fichiers modifiés
- `packages/db/src/client-account-deletion.ts` (+ `.int.test.ts`), `packages/db/src/index.ts`, `index.test.ts`
- `packages/db/src/verification-identifier.ts` (déplacé depuis `apps/web/src/auth/`, + test), `account-erasure.ts`,
  `account-deletion.int.test.ts` (BUG-019)
- `apps/web/src/client-account-deletion/` : `delete-client-account-flow.ts` (+ test), `-action.ts`, `-controls.tsx`,
  `-section.tsx`
- `apps/web/src/app/(app)/(produit)/compte-supprime/page.tsx`
- `apps/web/src/auth/session-cookies.ts`, `apps/web/src/app/(app)/pro/(espace)/reglages/compte/actions.ts`,
  `apps/web/src/auth/auth.ts`, `apps/web/src/auth-code/whatsapp-code.int.test.ts` (import déplacé)
- `apps/jobs/src/erase-deleted-accounts.ts`, `render.yaml` (bloc en attente de la tâche planifiée)
- `packages/domain/src/professional/slug.ts` (+ test)
- `packages/i18n/src/messages/{fr,ar}/clientAppointments.json`, `clientAccount.json`, `index.ts`
- `e2e/tests/supprimer-compte-client.spec.ts`, `e2e/tests/captures-027c.spec.ts`

### Comment tester
- `pnpm --filter @rdv/db test client-account-deletion.int.test.ts` (transaction, 10 professionnels, compte neuf
  relié de nouveau, double envoi simultané, compte pro gardé, panne de la base : rien de changé).
- `pnpm --filter @rdv/web test delete-client-account-flow.test.ts`.
- `E2E_PORT=3781 pnpm test:e2e supprimer-compte-client` (page d'après fr/ar, axe, 320 px à 200 %, 404 interrupteur
  éteint ; parcours C7 après le branchement).
- Captures : `docs/captures/027-c/` (non versionné) : bouton, encadré, erreur hors ligne, « Suppression… », page
  d'après ; fr et ar, téléphone, ordinateur, 320 px à 200 %. Faites sur la branche d'essai (C7 du 027-b).

### Points d'attention pour la revue
- `verificationIdentifierHasher` passe de `apps/web` à `@rdv/db` : la tâche planifiée (effacement du compte pro) doit
  calculer la même empreinte, et `apps/jobs` ne peut pas importer `apps/web`. La clé reste donnée par l'appelant.
  Conséquence : la tâche planifiée a besoin de `BETTER_AUTH_SECRET` (ajouté au bloc commenté de `render.yaml`, par
  `fromService`) ; sans elle, en production, l'effacement échoue à chaque passage (règle « refus en production »).
- Compte qui porte un espace pro (cas du 040, pas encore possible) : les fiches sont détachées mais seront **reliées
  de nouveau** à la prochaine session par `syncClientAccountLinks` (même numéro prouvé). Limite à trancher avec 040
  (architecte) ; la page d'après dit « Votre compte est supprimé » à ce professionnel (l'encadré ne change pas,
  critère 16).
- Non fait, faute de texte fixé par le PO : la phrase pour le compte client sur `/suppression-compte` (place prévue
  par la maquette `suppression-compte.md`) et les places « compte client » de la page « Confidentialité » (037).
- Arabe à faire relire par une personne de langue maternelle (fiche).
- Non vérifié sur l'appareil de test (téléphone du porteur).

## Revue + QA (19/12/2026)

**Verdict : vert**. Données justes (une transaction, verrou, rien sur les rendez-vous ni les rappels, compte pro gardé), écran conforme ; deux remarques importantes à trancher avant 040, pas avant la fusion.

### Suite complète
- `pnpm check` : vert (format, lint, types, build) ; 2 379 tests unitaires et d'intégration (domain 563, db 323, web 971, i18n 215, integrations 165, jobs 48, outils 94), 0 échec. Tests ajoutés par la QA : `@rdv/db` 30/30 et `whatsapp-code.int.test.ts` 19/19 sur les fichiers concernés.
- e2e (`E2E_PORT=3871`) `supprimer-compte-client supprimer-son-compte mes-rendez-vous compte-client-connexion` : 205 réussis, 5 sautés, 2 échecs par dépassement de temps sur `webkit-phone-views-off` (`mes-rendez-vous` : « CA3 … introuvable » et « arabe, 1280 px ») ; rejoués seuls 3 fois : 24/24 verts. Instabilité de charge (plusieurs agents compilent), pas du ticket.

### Critères d'acceptation
- CA1 : ✅ e2e (deux temps, focus sur la question, « Non » et Échap rendent le focus au bouton, sans JavaScript `?supprimer`) ; textes fr et ar conformes au tableau (JSON et captures).
- CA2 : ✅ `client-account-deletion.int.test.ts` (10 professionnels, rendez-vous et rappels identiques avant et après, aucun `Reminder` créé, panne → rien de changé) + e2e (2 fiches, 2 réservés, 4 rappels prévus, aucun message WhatsApp).
- CA3 : ✅ cookies effacés (`clearAuthCookies` : code de P11 déplacé tel quel, comportement de P11 inchangé, `supprimer-son-compte` vert) ; C7 redemande la connexion ; compte neuf relié de nouveau (intégration + e2e). Pas de `cookieCache` dans Better Auth : les sessions effacées en base ne valent plus nulle part.
- CA4 : ⚠️ le compte vient toujours de la session (`getSessionUser`, aucun champ du formulaire) ✅ ; mais un professionnel connecté **accède** à l'action (voir « Important » 1), comme le veut la décision du 2026-12-15 qui remplace en partie ce critère.
- CA5 : ✅ interrupteur relu dans l'action et dans la page (`/compte-supprime` → 404 éteint, e2e) ; Chromium et WebKit, fr et ar, axe ; captures à valider par le porteur.
- Mot réservé `compte-supprime` : ✅ (`slug.ts` + test).

### Conditions de vérification
- Identité du produit (`singleThemeOf` = `brand`) : ✅ ; police à 200 % à 320 px : ✅ (rien de coupé, e2e et captures) ; téléphone et ordinateur : ✅ (captures) ; hors ligne : ✅ (rien ne part, `role="alert"`) ; double envoi : ✅ ; chargement : ✅ (« Suppression… », `aria-busy`) ; fr/ar droite à gauche : ✅ ; 10 professionnels : ✅ ; clavier : ✅ ; thème sombre : hors V1.

### Revue de code
Bloquant :
- (aucun)

Important :
1. **Compte qui porte un espace pro (point ouvert du développeur, pour l'architecte)**. Aujourd'hui (avant 040), un professionnel connecté ouvre C7 (`requireClientAccountUser` accepte toute session), voit « Supprimer mon compte » et, après « Oui », lit « Votre compte est supprimé » alors que rien n'est effacé (`DETACHED`, 0 fiche). Après 040, les fiches détachées seront **reliées de nouveau** à la session suivante par `syncClientAccountLinks` (même numéro prouvé) : l'action n'a alors qu'un effet passager, sous un message faux. Avis QA : c'est un vrai problème, mais pas pour cette PR (interrupteur éteint, aucune donnée perdue, aucun pro n'a encore de numéro prouvé). À trancher **avant 040** par l'architecte et le PO. Proposition : appliquer CA4 à la lettre (pas de bouton, action refusée quand le `User` porte un `Professional`) plutôt qu'ajouter au modèle une marque « ne plus relier ».
2. **BUG-019 côté tâche planifiée** : sans `BETTER_AUTH_SECRET`, l'échec est silencieux ou illisible. BUG-022 créé (voir la fiche BUG-019).

Mineur :
- Coupures de mots à 320 px et 200 % : « Supprime/r votre compte ? » (titre de l'encadré) et « Suppre/ssion… » (bouton), à cause de `overflow-wrap:anywhere` sans césure. Rien n'est caché, mais `hyphens-auto` sur le titre (comme « Vos ren-dez-vous ») serait plus lisible. Même défaut déjà présent sur C7 (« mathématiqu/es », 027-b).
- `mes-rendez-vous/page.tsx` : l'import relatif de `DeleteClientAccountSection` est placé avant les imports de paquets.
- Échap ferme l'encadré même quand le focus est ailleurs sur la page (écouteur sur `document`).

### Petites corrections faites par la QA (commit séparé)
- (aucune)

### Tests ajoutés par la QA (commit `test(027-c, BUG-019) : …`)
- `verification-identifier.test.ts`, « valeur figée (BUG-019) » : empreinte égale à celle de la version du 027-a.
- `whatsapp-code.int.test.ts` : un code réellement rangé par Better Auth (plugin « numéro de téléphone ») est effacé par `deleteClientAccount`.

### Contre-épreuves (toutes annulées, `git diff` vide ensuite)
- Garde `hasProfessional` retirée → « décision 33 » échoue.
- `FOR UPDATE` retiré → « deux envois simultanés » échoue (3 fois sur 3).
- Rappels effacés dans la transaction → « CA2 » échoue.
- Numéro cherché en clair au lieu de l'empreinte → les 2 tests BUG-019 de `@rdv/db` et le test Better Auth échouent.
- Clé de l'empreinte changée → « valeur figée » échoue.
- Focus de la question retiré (build e2e) → e2e « CA1 à CA3 » échoue (`toBeFocused`).

### Non vérifié
- **Non vérifié sur l'appareil de test** (téléphone du porteur), ni au lecteur d'écran réel.
- Arabe : relecture par une personne de langue maternelle toujours à faire.
- Captures relues par la QA (fr/ar, téléphone, ordinateur, 320 px à 200 %), **à valider par le porteur**.

**Contre-vérification du 19/12/2026 (QA, commit `21fc373`) : toujours vert.** `pnpm check` vert (2 381 tests) ; e2e `supprimer-compte-client supprimer-son-compte mes-rendez-vous` : 158 réussis, 2 sautés, 0 échec. CA4 : bouton absent pour un compte pro, envoi forgé refusé par la base avant toute écriture (`notFound`, ni page d'après ni cookies effacés : C7 s'ouvre ensuite avec la même session), aucun nouveau texte ; contre-épreuves rejouées : garde `hasProfessional` retirée → test d'intégration CA4 en échec ; garde de `DeleteClientAccountSection` retirée seule (build e2e) → e2e CA4 en échec (`toHaveCount(0)` sur le bouton) ; annulées, `git diff` vide. Mineurs corrigés : césure vue sur captures à 320 px et 200 % (« Suppri-mer votre compte ? », « Sup-pres-sion… », « Non, gar-der mon compte »), import remis en ordre, Échap limité au focus dans l'encadré (lu, non testé). WebKit `mes-rendez-vous` rejoué seul 3 fois (phone et desktop) : 47/48, le seul échec est sur C6 (champ du code resté vide avant d'arriver sur C7, 1 fois sur 6 rejoué seul), code que ce ticket ne touche pas ; les tests C4 et 200 % signalés par le développeur passent tous. Instabilité confirmée, non causée par le ticket (non rejoué sur `develop`).

### Corrections après la revue + QA (développeur, 19/12/2026)
- **Important 1, CA4 appliqué à la lettre** : un compte qui porte un espace professionnel n'a plus le bouton
  (`DeleteClientAccountSection` ne rend rien) ; un envoi forgé est refusé par la base (`PROFESSIONAL_ACCOUNT`, avant
  toute écriture) et l'action répond « introuvable », sans cookies effacés ni page d'après. Remplace la décision du
  2026-12-15 (détacher seulement les fiches), dont l'effet était passager et le message faux. Tests :
  `client-account-deletion.int.test.ts` « CA4 … rien n'est modifié » (contre-épreuve dans le test : sans espace pro,
  le même compte est supprimé ; garde retirée → le test échoue, vérifié) ; e2e « CA4 : … n'a pas le bouton, et un
  envoi est refusé sans rien changer » (contre-épreuve : bouton présent avant que le compte reçoive un espace pro).
- Mineurs : `hyphens-auto` sur le titre de l'encadré et les trois boutons ; import de `DeleteClientAccountSection`
  remis à sa place dans `mes-rendez-vous/page.tsx` ; Échap ne referme l'encadré que si le focus est dedans.
- BUG-022 non touché (traité à part).
- Suite : `pnpm check` vert (db 324, web 972, domain 563, i18n 215, integrations 165, jobs 48) ; e2e
  `supprimer-compte-client supprimer-son-compte mes-rendez-vous` : 154 réussis, 4 échecs WebKit dans
  `mes-rendez-vous` (027-b, C4 et 200 %), même instabilité de charge que relevée par la QA ; rejoués seuls :
  15/16 puis le restant 3/3 verts. Aucun ne passe par le code de ce ticket.

## Recette PO (19/12/2026)

**Verdict : accepté avec réserves.** Recette **sur dossier** : fiche, textes des fichiers `clientAppointments.json` et `clientAccount.json` (fr, ar), captures `docs/captures/027-c/` (téléphone, ordinateur, 320 px à 200 %), revue + QA. **Non vérifié sur l'appareil de test** (téléphone du porteur).

### 1. Textes à l'écran
Conformes au tableau « Textes exacts », mot pour mot, en fr et en ar (fichiers de traduction et captures) :
- encadré de confirmation : question, `effect`, `kept`, `askPro`, « Oui, supprimer mon compte » / « Non, garder mon compte » ✅ (captures 2) ;
- « Suppression… » / « جارٍ الحذف… » sur le bouton plein pendant l'envoi ✅ (captures 4) ;
- erreur hors ligne `error.deleteFailed` dans l'encadré, sous la question, avec le bandeau hors ligne commun en haut de page ✅ (captures 3) ;
- page `/compte-supprime` : titre et texte, identité du produit, aucun bouton ✅ (captures 5). Titre d'onglet : vérifié dans le fichier seulement.

Remarques sans réserve : dans les captures arabes, le métier du professionnel reste en français (« Professeure de mathématiques ») : c'est une donnée saisie par le professionnel, pas un texte du produit. Les coupures de mots à 320 px et 200 % relevées par la QA (« Supprime/r », « Suppre/ssion… ») ne gênent pas la lecture ; elles seront à reprendre avec le même défaut de C7 (027-b) si le porteur les remarque à l'essai.

### 2. Règle métier : rendez-vous et rappels gardés (décision 54, point 6 ; S-073)
✅ L'encadré dit exactement ce qui se passe : « Vos rendez-vous restent chez chaque professionnel. Ceux à venir ne sont pas annulés, et leurs rappels WhatsApp partiront comme prévu. » La revue + QA prouve le même effet en base (CA2 : rendez-vous et rappels identiques avant et après, aucun `Reminder` ni message créé, 10 professionnels). Le texte annonce l'envoi, jamais la réception (S-046, S-073). La page d'après redit que les rendez-vous restent chez les professionnels, sans répéter les rappels : suffisant, le client vient de le lire.

Cohérence vérifiée : le client garde un moyen d'annuler un rendez-vous à venir après la suppression, par le lien personnel du rappel (C4, sans compte). Rien à ajouter au texte.

### 3. Compte qui porte aussi un espace pro (correctif en cours, CA4)
Avis PO : d'accord avec la proposition de la QA, **CA4 appliqué à la lettre** : pas de bouton « Supprimer mon compte » sur C7 quand le compte porte un espace professionnel, action refusée côté serveur. Raison métier : la page d'après dirait « Votre compte est supprimé » alors que rien n'est effacé (message faux). Le professionnel supprime son compte depuis P11 (036), ce qui détache aussi ses fiches client.
- **Aucun texte nouveau** : le bouton est simplement absent ; une demande refusée (forgée, sans passer par l'écran) revient sur C7 sans message. Ne pas réutiliser `error.deleteFailed`, qui parle de connexion.
- Réserve 1 : ce correctif est dans la même PR et repasse une revue + QA courte avant la fusion. Pas de nouveau ticket.

### 4. Textes en attente : place « compte client » de `/suppression-compte` et de la page Confidentialité
**Ticket d'accueil : 027-z** (déjà prévu par l'architecte le 2026-12-19, décision point 4 de la fiche 027-z). Raison : ces lignes ne doivent paraître que lorsque le compte client existe pour de vrai ; elles s'affichent **seulement si `CLIENT_ACCOUNT_VISIBLE` est allumé**, comme les écrans (une page qui décrit une fonction absente induit en erreur). `privacy.updatedOn` change avec 027-z. Espaces insécables selon S-038 (avant « ? », « : », à l'intérieur des guillemets). Arabe : relecture par une personne de langue maternelle avec les écrans de l'étape 9 (décision 55). Règle : S-076.

**`/suppression-compte`** (bloc « Vous êtes client d'un professionnel ? », après `accountDeletion.clients.body`) :

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `accountDeletion.clients.account` | Vous avez un compte client ? Connectez-vous, ouvrez « {myAppointments} », puis choisissez « {delete} » en bas de la page. | لديكم حساب زبون؟ سجّلوا الدخول، وافتحوا «{myAppointments}»، ثم اختاروا «{delete}» أسفل الصفحة. | ☑ 2026-12-19 |
| `accountDeletion.clients.accountEffect` | Votre compte et vos moyens de connexion sont effacés aussitôt. Vos rendez-vous restent chez chaque professionnel, qui peut les effacer à votre demande. | يُحذف حسابكم ووسائل الدخول إليه فورًا. تبقى مواعيدكم لدى كل مهني، ويمكنه حذفها بطلب منكم. | ☑ 2026-12-19 |

`{myAppointments}` = `booking.footer.myAppointments` (« Mes rendez-vous » / « مواعيدي ») ; `{delete}` = `clientAppointments.deleteAccount` (« Supprimer mon compte » / « حذف حسابي ») : mêmes clés que les écrans, comme les étapes du professionnel (critère 2 de la maquette `suppression-compte.md`). Pas de second bouton : l'action principale de la page reste « Se connecter ».

**Page Confidentialité** (places réservées « Étape 9 » de la fiche 037) :

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `privacy.section.data.client.account` *(partie 2, après `client.5`)* | Si vous créez un compte : votre numéro WhatsApp ou votre adresse e-mail, ou les deux, pour vous connecter. | إذا أنشأتم حسابًا: رقم واتساب الخاص بكم أو بريدكم الإلكتروني، أو كلاهما، لتسجيل دخولكم. | ☑ 2026-12-19 |
| `privacy.section.data.client.accountLinks` | Votre compte regroupe les rendez-vous pris avec votre numéro chez tous vos professionnels. Chaque professionnel ne voit que les siens. | يجمع حسابكم المواعيد المحجوزة برقمكم لدى جميع المهنيين. ولا يرى كل مهني إلا مواعيده. | ☑ 2026-12-19 (données sensibles possibles : un professionnel ne voit jamais les autres) |
| `privacy.section.recipients.meta.data` *(remplace le texte de 037)* | Le numéro, le nom du professionnel, le jour et l'heure, pour les rappels et les messages d'annulation ; le numéro et le code, pour les codes de connexion. Meta les garde 30 jours au plus. | الرقم واسم المهني واليوم والساعة، من أجل التذكيرات ورسائل الإلغاء؛ والرقم والرمز، من أجل رموز الدخول. تحتفظ بها Meta مدة أقصاها 30 يومًا. | ☑ 2026-12-19 (R16 ; vaut aussi pour les codes du professionnel, 040) |
| `privacy.section.recipients.resend.data` *(remplace le texte de 037)* | L'adresse e-mail du professionnel, ou du client qui en a donné une, pour lui envoyer un code de connexion. | البريد الإلكتروني للمهني، أو للزبون الذي قدّمه، لإرسال رمز الدخول إليه. | ☑ 2026-12-19 |
| `privacy.section.retention.clientAccount` *(partie 5, après `retention.2`)* | Le compte d'un client : jusqu'à ce qu'il le supprime, depuis « Mes rendez-vous ». Il est alors effacé aussitôt ; les rendez-vous restent chez chaque professionnel. | حساب الزبون: إلى أن يحذفه من «مواعيدي». يُحذف حينها فورًا، وتبقى المواعيد لدى كل مهني. | ☑ 2026-12-19 |
| `privacy.section.rights.client.account` *(partie 6, après `rights.client.text`)* | Si vous avez un compte, vous pouvez le supprimer vous-même dans « Mes rendez-vous ». | إذا كان لديكم حساب، يمكنكم حذفه بأنفسكم من «مواعيدي». | ☑ 2026-12-19 |
| `privacy.section.cookies.6` *(cookie `rdv_login_prefill`, 027-z)* | Votre réservation, gardée 10 minutes au plus pour remplir votre numéro quand vous créez votre compte. | حجزكم، يُحتفظ به 10 دقائق على الأكثر لملء رقمكم عند إنشاء حسابكم. | ☑ 2026-12-19 (durée de l'architecte, fiche 027-z ; à corriger si elle change) |

Quand l'interrupteur est éteint, `meta.data` et `resend.data` gardent le texte de 037 (rien sur le client ni sur les codes WhatsApp) ; les autres lignes sont absentes. Le cookie de session (`cookies.1`) couvre déjà le client connecté.

Limite acceptée : un compte qui porte aussi un espace pro ne voit pas « Supprimer mon compte » sur C7 (section 3) ; la page ne le détaille pas, ce professionnel supprime tout depuis P11.

### 5. BUG-022 (tâche planifiée sans clé d'empreinte)
- **Ne bloque pas 027-z** : la suppression du compte client tourne dans le site, avec la clé du site (`process.env.BETTER_AUTH_SECRET`, déjà exigée pour la connexion). Elle ne passe pas par la tâche planifiée.
- **Bloque l'activation de la tâche planifiée, donc la mise en production** (ticket « Passer la recette en payant », puis ouverture du pilote). Raison métier : avec `NODE_ENV=production` et la clé absente, **aucun** compte professionnel n'est plus effacé, alors que `/suppression-compte` et la page Confidentialité promettent « tout est effacé dans l'heure » (S-059) ; c'est le droit d'effacement de la loi 09-08 (S-016). Sans `NODE_ENV`, les codes restent en silence (effet mineur, purge quotidienne). À corriger avant d'activer la tâche, avec un journal qui nomme la variable manquante.

### Réserves
1. Correctif CA4 (section 3) : dans cette PR, revue + QA courte avant la fusion.
2. Textes de la section 4 : à coder dans 027-z (fiche 027-z mise à jour le 19/12/2026).
3. Arabe : relecture par une personne de langue maternelle avant d'allumer `CLIENT_ACCOUNT_VISIBLE` (décision 55, 027-z).

Aucun ticket nouveau : les réserves vont dans des tickets existants (027-c lui-même, 027-z, BUG-022).

## PR
