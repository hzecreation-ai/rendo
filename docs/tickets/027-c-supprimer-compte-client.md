# Ticket 027-c — Le client supprime son compte (depuis « Mes rendez-vous », écran C7)

- **Statut** : revue + QA verte (19/12/2026)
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

## Recette PO (JJ/MM/AAAA)

## PR
