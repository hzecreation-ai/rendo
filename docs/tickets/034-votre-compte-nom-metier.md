# Ticket 034 — Votre compte : corriger le nom affiché et le métier (écran P11)

- **Statut** : terminé — fusionné dans develop (18/12/2026, PR #74)
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 009, 020 ; maquette de l'écran P11 validée
- **Besoins** : décision 20.3 (« le professionnel corrige son nom et son métier ») ; loi 09-08, droit de rectification (avis du PO) ; architecture parties 5.5, 7.2 (P11)
- **Recette PO** : requise (textes, règle du lien inchangé)
- **Branche** : `feature/034-votre-compte`

## Besoin (porteur)
« Corriger et supprimer : Oui » (décision 20.3). Sans cette correction, une faute de frappe dans le nom resterait dans tous les rappels WhatsApp du professionnel (avis du PO).

## Objectif
Depuis ses Réglages, le professionnel ouvre « Votre compte », corrige son nom affiché et son métier, et enregistre. Son lien de réservation ne change pas.

## Critères d'acceptation
- [ ] CA1 : entrée « Votre compte » dans P9 ; écran P11 conforme à la maquette : nom affiché (obligatoire) et métier (facultatif, texte libre), mêmes règles de saisie que P2 (ticket 009) ; une action principale « Enregistrer ». La place de « Supprimer mon compte » est prévue en bas de l'écran (ticket 036), absente ici.
- [ ] CA2 : le lien (`slug`) **ne change pas** quand le nom change ; le texte de l'écran le dit.
- [ ] CA3 : effets : la page du lien, l'aperçu du lien (pour les nouveaux partages) et les messages WhatsApp **à venir** prennent le nouveau nom ; les messages déjà envoyés restent tels quels.
- [ ] CA4 : seul le professionnel connecté modifie son propre profil (test « A ne modifie rien chez B »).
- [ ] CA5 : erreurs claires au vouvoiement (nom vide, trop long).
- [ ] CA6 : tests automatiques (Playwright `fr` et `ar`, axe dans les trois thèmes) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom très long, nom en arabe, métier effacé
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-18, d'après la partie 9 de `docs/design/maquettes/p11-votre-compte.md` (maquette validée, décision 50). **Arabe à faire relire par un locuteur natif avant le code.** Français : espaces insécables selon S-038 (dans les JSON). Les clés de la suppression du compte (`proAccount.delete.*`, `proAccount.deleteConfirm.*`…) sont dans la fiche 036.

**Champs : pas de nouvelles clés.** P11 réutilise directement celles de P2 (`proProfile.nameLabel`, `.nameHint`, `.professionLabel`, `.professionHint`, `.counter`, `.error.nameRequired`, `.error.nameTooShort`, `.error.nameTooLong`, `.error.professionTooLong`) : un seul texte, une seule règle. `proAccount.nameLabel` et `proAccount.professionLabel` (ancienne version de cette fiche) ne sont donc pas créées.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proSettings.account.label` (ligne des Réglages ; valeur affichée : « {nom} · {métier} », ou le nom seul si le métier est vide) | Votre compte | حسابكم | ☑ 2026-12-18 |
| `proNav.accountLabel` (nom en bas du menu de côté, devenu un lien ; lu) | {name}, votre compte | {name}، حسابكم | ☑ 2026-12-18 |
| `proAccount.pageTitle` (onglet) | Votre compte · Rendo | حسابكم · روندو | ☑ 2026-12-18 |
| `proAccount.title` | Votre compte | حسابكم | ☑ 2026-12-18 |
| `proAccount.intro` | Vos clients voient votre nom et votre métier sur votre page et dans leurs rappels. | يرى زبائنكم اسمكم ومهنتكم في صفحتكم وفي تذكيراتهم. | ☑ 2026-12-18 |
| `proAccount.linkUnchanged` (encadré d'information) | Votre lien ne change pas : {link}. Les messages déjà envoyés à vos clients gardent l'ancien nom. | رابطكم لا يتغير: {link}. الرسائل المرسلة سابقًا إلى زبائنكم تحتفظ بالاسم القديم. | ☑ 2026-12-18 (« messages » plutôt que « rappels » : vaut aussi pour les messages d'annulation et le lien déjà partagé) |
| `proAccount.save` | Enregistrer | حفظ | ☑ 2026-12-18 |
| `proAccount.saved` (message vert sur P9) | Vos changements sont enregistrés. | تم حفظ تغييراتكم. | ☑ 2026-12-18 |
| `proAccount.error.saveFailed` | Vos changements n'ont pas pu être enregistrés. Réessayez dans un instant. | تعذّر حفظ تغييراتكم. أعيدوا المحاولة بعد قليل. | ☑ 2026-12-18 |
| `proAccount.login.title` | Pour vous connecter | لتسجيل دخولكم | ☑ 2026-12-18 |
| `proAccount.login.email` | Adresse e-mail | البريد الإلكتروني | ☑ 2026-12-18 |
| `proAccount.login.phone` | Numéro WhatsApp | رقم واتساب | ☑ 2026-12-18 |
| `proAccount.login.private` | Vos clients ne les voient pas. | لا يراهما زبائنكم. | ☑ 2026-12-18 |

`{link}` : l'adresse sans `https://` (« rendo.ma/nadia-tazi »), isolée de gauche à droite dans la page arabe. Clés existantes réutilisées : `proProfile.*` (ci-dessus), `common.optional`, `common.saving`, `common.offline`, `proSettings.back` et `proSettings.backLabel`.

## Hors périmètre
- Changer son lien, son adresse e-mail ou son compte Google (non prévus).
- Supprimer son compte (ticket 036).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : le lien reste celui créé à l'inscription, même si le nom change, parce qu'il a déjà été partagé (partie 5.5).
- 2026-12-18, porteur (décision 50) : maquette P11 validée (`docs/design/maquettes/p11-votre-compte.md`). Point 3 : le **nom en bas du menu de côté ouvre « Votre compte »** (clé `proNav.accountLabel`) ; « Se déconnecter » n'est plus que dans les Réglages (ticket 020). Les critères 1 à 6 de la partie 8 de la maquette complètent CA1 à CA6.
- 2026-12-18, PO : la carte **« Pour vous connecter »** (adresse e-mail et numéro WhatsApp, en lecture seule, « Vos clients ne les voient pas. ») fait partie de ce ticket. Rien n'y est modifiable : le numéro le sera au ticket 040-c, l'adresse n'est pas prévue. Cohérent avec P2, qui dit déjà du numéro « Il sert à vous connecter ».
- 2026-12-18, PO : enregistrer **sans changement** revient aux Réglages sans message ; avec un changement, `proAccount.saved`. Le texte « Votre lien ne change pas » est toujours visible, même avant une modification (c'est la crainte n° 1).

## Réalisation (développeur, 18/12/2026)

Écran P11 « Votre compte » (`/pro/reglages/compte`), écran secondaire des Réglages (comme P3 sous les Réglages) : flèche « Retour aux réglages » sans menu du bas sur téléphone, lien « Réglages » au-dessus du titre et menu de côté sur ordinateur.
- **CA1** : ligne « Votre compte » en tête du groupe « Votre activité » de P9 (composant `SettingsRow`, icône personne), valeur « {nom} · {métier} » ou le nom seul si le métier est vide (chaque partie en `bdi dir="auto"`). P11 : titre, phrase, champs nom et métier **repris de P2** (mêmes clés `proProfile.*`, mêmes règles `@rdv/domain` : 2 à 60 / 0 à 80, espaces retirés, `dir="auto"`, compteur à 10 de la limite), encadré `proAccount.linkUnchanged` toujours visible, une seule action « Enregistrer ». Sur ordinateur : carte des champs avec « Enregistrer » à gauche, carte « Pour vous connecter » à droite ; sur téléphone : une colonne, « Enregistrer » en barre du bas (fixée si l'écran est assez haut), **après les champs dans l'ordre du code** et avant la carte « Pour vous connecter » (maquette partie 6 : carte de gauche en `display: contents` sur téléphone, barre placée à la fin par `order`). Rien n'est encore réservé pour « Supprimer mon compte » (036) : un commentaire marque sa place en fin de formulaire.
- **Pour vous connecter** (décision du PO) : liste de définitions en lecture seule, adresse e-mail de la session et numéro déclaré sur P2, groupés « +212 6 61 23 45 67 » (`formatClientPhone`), `dir="ltr"`, alignés au début en arabe ; « Vos clients ne les voient pas. ».
- **CA2** : seuls `displayName` et `profession` sont écrits, par `forProfessional(db, id).updateProfile` (ticket 002), qui ignore tout autre champ ; le `slug` n'est jamais touché (test d'intégration + e2e : l'ancienne adresse `/{slug}` montre le nouveau nom).
- **CA3** : rien à recopier : la page du lien, l'aperçu (`og:title`) et l'envoi des rappels (`reminder-dispatch.ts`) lisent `Professional.displayName` au moment où ils servent ; les messages déjà envoyés ne sont pas stockés avec le nom. e2e : page du lien et `og:title` portent le nouveau nom. Les initiales du menu suivent (lues à chaque page).
- **CA4** : le professionnel vient de la session (`requireReadyPro`), jamais du formulaire ; tests « A ne modifie rien chez B » en intégration et en e2e.
- **CA5** : nom vide / trop court / trop long, métier trop long : messages de P2 sous le champ, focus dans le premier champ en erreur, **aucune requête** (vérifié avant l'envoi, refait par le serveur). Échec de la base : `proAccount.error.saveFailed`, saisie gardée ; hors ligne : `common.offline`, rien ne part ; pendant l'envoi : `common.saving`, champs en lecture seule, double envoi sans second effet.
- **Retour** : un changement → `/pro/reglages?enregistre=compte`, message vert `proAccount.saved` (`role="status"`, focus) ; sans changement (aux espaces près) → `/pro/reglages` sans message, rien n'est écrit (décision du PO).
- **Nom en bas du menu de côté** (décision 50) : initiales et nom deviennent un lien vers P11, lu « {nom}, votre compte » (`proNav.accountLabel`).
- Marche sans JavaScript (e2e).

### Fichiers modifiés
- Nouveaux : `apps/web/src/app/(app)/pro/(espace)/reglages/compte/{page.tsx,actions.ts,account-form.tsx}`, `apps/web/src/pro-account/{account-flow.ts,account-services.ts}` + `account-flow.test.ts` + `account-services.int.test.ts`, `packages/i18n/src/messages/{fr,ar}/proAccount.json`, `e2e/tests/votre-compte.spec.ts`, `e2e/tests/captures-034.spec.ts`.
- Modifiés : `reglages/page.tsx` (ligne « Votre compte » et message de retour), `menu-frame.tsx` (nom en lien), `auth/paths.ts` (`PRO_ACCOUNT_PATH`, `PRO_SETTINGS_AFTER_ACCOUNT_PATH`), `pro-settings/settings-flow.ts` (+ test : valeur `compte`), `messages/{fr,ar}/{proSettings,proNav}.json` (`proSettings.account.label`, `proNav.accountLabel`), `messages/index.ts` ; e2e `reglages.spec.ts` (nom du menu devenu un lien, deux arrêts de plus dans l'ordre du clavier, « Clients » dans le menu du bas), `agenda-jour`, `agenda-mois`, `votre-lien` (un arrêt de Tab de plus : le nom en bas du menu).

### Comment tester
- `pnpm check` : vert le 18/12/2026 (racine 71, i18n 161, domaine 525, intégrations 130, base 252, web 657 dont 11 nouveaux pour P11, jobs 40 ; build vert).
- e2e (`E2E_PORT=3391`, 4 projets) : `votre-compte reglages` : 173 réussis, 19 sautés, 0 échec. `agenda-jour agenda-mois agenda-semaine vos-creneaux votre-lien logo-espace-pro initiales-pastille vos-clients theme-du-professionnel rendez-vous-pro` : 688 réussis, 103 sautés, 5 échecs, tous des ordres du clavier sur ordinateur (le nom du menu devient un arrêt de Tab) : corrigés, rejoués verts (5/5).
- Captures (non versionnées) : `docs/captures/034/`, 16 images (P11 Argile fr/ar téléphone/ordinateur, Nuit et safran ar, Encre fr nom vide et nom long, 320 px à 200 % fr/ar, retour aux Réglages avec le message fr/ar téléphone/ordinateur). Depuis `e2e/` : `CAPTURES_DIR=../docs/captures/034 pnpm exec playwright test captures-034 --project=chromium-phone --project=chromium-desktop`.
- À la main : `pnpm dev`, compte prêt, Réglages → « Votre compte » (ou le nom en bas du menu de côté), changer le nom, « Enregistrer », puis ouvrir son lien.

### Points d'attention pour la revue
- **Nom lu du lien du menu** : d'abord fait avec `aria-label`, mais axe signalait `label-content-name-mismatch` (sérieux) à cause des initiales. Le nom est maintenant lu par le contenu : initiales cachées, nom visible, et la suite de `proNav.accountLabel` (« , votre compte ») en `sr-only` (texte coupé autour du nom). Le nom calculé par Playwright peut porter une espace avant la virgule ; les tests l'acceptent.
- **e2e `reglages.spec.ts` « menu de l'espace »** : il attendait encore `["Agenda", "Votre lien", "Réglages"]` dans le menu du bas, sans « Clients » (ticket 019) ; il échouait déjà sur la base. Corrigé ici (une ligne) ; à reporter si le 019/020 le corrige de son côté.
- **Numéro affiché** : le numéro **déclaré** sur P2 (`declaredPhoneE164`) ; le numéro prouvé par code WhatsApp n'existe pas encore pour un professionnel (étape 9, 040-c le rendra modifiable). Sans numéro, la ligne n'apparaît pas.
- **Champs d'une ligne** (`input`) comme P2, et non des champs de plusieurs lignes à 200 % (planche 2d) : même composant que P2, comme le veut la maquette (« un seul composant de formulaire ») ; un nom de 60 caractères à 200 % défile dans le champ.
- Encadré du lien : icône « information » du composant `Message` (la planche montre l'icône du lien) ; je n'ai pas touché au composant partagé.
- Sur téléphone, la barre de titre porte « Votre compte » et le `h1` le répète sous la barre, comme P3 sous les Réglages (020).
- Changements limités dans `reglages/page.tsx` et `menu-frame.tsx` (le menu « Thème » viendra s'y ajouter).
- Non vérifié sur appareil (téléphone Android du porteur) ; arabe relu par le PO seulement (pas de locuteur natif).

## Revue + QA (18/12/2026)

**Verdict : vert**. P11 fait ce que demandent la fiche et la maquette : seul le professionnel connecté corrige son nom et son métier, le lien ne bouge jamais, et le serveur refait les vérifications.

### Suite complète
- Commande : `pnpm check` (worktree `qa/034`) : vert. Racine 71, i18n 161, domaine 525, intégrations 130, base 252, web 657, jobs 40 ; build vert. Rejoués après l'ajout des tests : format, lint et types verts.
- e2e (`E2E_PORT=3421`, 4 projets, plus les projets « views-off ») : `votre-compte reglages` : 189 réussis, 19 sautés, 0 échec (dont les 4 tests ajoutés par la QA × 4 projets) ; `agenda-jour agenda-mois votre-lien logo-espace-pro initiales-pastille vos-clients` : 413 réussis, 55 sautés, 0 échec.

### Critères d'acceptation
- CA1 : ✅ ligne « Votre compte » de P9 (« {nom} · {métier} », ou le nom seul), écran conforme (champs et clés de P2, encadré du lien toujours visible, carte « Pour vous connecter » en lecture seule, une seule action), pas encore de « Supprimer mon compte » ; e2e fr/ar et captures.
- CA2 : ✅ `slug` jamais écrit (seuls `displayName` et `profession` partent vers `updateProfile`, qui ignore le reste) ; test QA ajouté : `slug`, `theme`, `locale`, `id`, `userId` et `professionalId` de B glissés dans le formulaire n'ont aucun effet ; texte de l'écran conforme.
- CA3 : ✅ page du lien et `og:title` en e2e ; rappels : lu dans le code, `reminder-dispatch.ts` lit `Professional.displayName` au moment de l'envoi, rien n'est recopié.
- CA4 : ✅ professionnel lu de la session (`requireReadyPro`) ; « A ne modifie rien chez B » en intégration et en e2e.
- CA5 : ✅ messages de P2 au vouvoiement, focus, `aria-invalid`, aucune requête ; validation refaite par le serveur (test QA sans JavaScript).
- CA6 : ✅ Playwright fr et ar, axe dans les trois thèmes, suite verte ; ⚠️ captures (16 images, `docs/captures/034/`) à valider par le porteur.

### Conditions de vérification
- Trois thèmes : ✅ (axe ×3 ×fr/ar, captures) ; police 200 % : ✅ (320 px fr/ar, ordinateur) ; petit écran 320 px : ✅ sans défilement de côté ; hors ligne : ✅ ; états erreur / enregistrement : ✅ ; valeurs extrêmes (nom de 60, nom arabe, métier effacé) : ✅ ; sans JavaScript : ✅ ; double envoi : ✅ ; CSRF : ✅ ; RTL : ✅.

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- `menu-frame.tsx` : `splitAroundLink` cherche le **dernier** endroit où le nom apparaît dans « {nom}, votre compte ». Pour un nom comme « te » ou « كم », le morceau visible devient la fin de « compte » / « حسابكم » au lieu du début : le texte affiché et le nom lu restent justes (même chaîne), seul l'endroit de la coupure change. Sans effet visible ; un `indexOf` serait plus juste si on y revient.
- Sans JavaScript, un double clic sur « Enregistrer » envoie deux fois : la seconde requête trouve le nom déjà changé et ramène aux Réglages **sans** le message vert. Un seul effet en base, donc conforme ; seul le message peut manquer.
- Le CSRF repose sur la vérification d'origine de Next.js (une requête **sans** en-tête `Origin` est acceptée, comme partout dans le site ; les navigateurs l'envoient toujours sur un POST d'un autre site). Rien de propre à ce ticket.

**Avis sur les écarts signalés par le développeur** :
- Champs d'une ligne à 200 % (au lieu de champs de plusieurs lignes, planche 2d) : acceptable, même composant que P2 comme le veut la maquette (« un seul composant ») ; un nom long défile dans le champ (capture 320 px : « Professionne… »). À signaler au porteur avec les captures ; si on change, c'est P2 et P11 ensemble.
- Icône « information » au lieu de l'icône du lien dans l'encadré : acceptable, cohérent avec les autres encadrés.
- Titre répété (barre du haut + `h1`) sur téléphone : comme P3 sous les Réglages (020), cohérent. À 320 px / 200 % le titre de la barre se cache (règle du 020) et le `h1` reste.
- Correction de `reglages.spec.ts` (« Clients » dans le menu du bas) : juste.
- Numéro affiché = numéro déclaré sur P2 : conforme à la fiche (le numéro prouvé arrive à l'étape 9).

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA (`e2e/tests/votre-compte.spec.ts`, « garde-fous du serveur de P11 », 4 projets)
- Champs ajoutés au formulaire (`slug`, `theme`, `locale`, identifiants de B) : seuls le nom et le métier de A changent, `slug` et thème intacts, B intact.
- Sans JavaScript, nom vide : refusé par le serveur, message sous le champ, rien d'écrit.
- Envoi rejoué avec une autre origine : refusé, rien d'écrit ; le même envoi depuis le site passe (303).
- Double envoi pendant l'enregistrement : une seule requête, « Enregistrement… », champs en lecture seule.

### Contre-épreuves (code cassé temporairement, site reconstruit, puis annulé : `git diff` vide sur `apps/`)
- `actions.ts` : professionnel pris dans un champ `professionalId` du formulaire → « champs ajoutés » échoue (B modifié).
- `account-flow.ts` : validation retirée → « sans JavaScript, nom vide » échoue.
- `account-flow.ts` : comparaison « sans changement » retirée → « sans changement : retour sans message » échoue (`?enregistre=compte`).
- `menu-frame.tsx` : fin « , votre compte » du nom lu retirée → « le nom en bas du menu ouvre P11 » échoue en fr et en ar.
- CSRF : la contre-épreuve est dans le test (même envoi accepté avec la bonne origine).

### Non vérifié
- **Non vérifié sur appareil** (téléphone Android du porteur, appli, police système au maximum, mode sombre forcé).
- Lecteur d'écran réel (nom calculé par Playwright et axe seulement).
- Rappels WhatsApp réels portant le nouveau nom (lecture du code).
- Arabe non relu par un locuteur natif.
- Captures à valider par le porteur.

## Recette PO (18/12/2026)

**Verdict : accepté avec réserves.** Recette **sur dossier** : fiche, maquette P11, décision 50, fichiers de textes `fr`/`ar` (`proAccount`, `proSettings.account`, `proNav.accountLabel`) et 5 captures (P11 Argile fr et ar téléphone, Nuit et safran fr 320 px à 200 %, P9 après enregistrement fr ordinateur). Non vérifié sur appareil. Écrans déjà validés par le porteur. Aucune réserve ne bloque la PR.

### Textes visibles
- Les 13 clés de la partie « Textes exacts » sont reprises **mot pour mot** en `fr` et en `ar` (espace insécable avant le deux-points en français). Les champs reprennent bien `proProfile.*` de P2 : un seul texte, une seule règle.
- Arabe : vouvoiement (forme en ـكم) tenu partout ; dans l'encadré, l'adresse reste lisible de gauche à droite dans la phrase arabe (capture Argile ar). Relu par le PO seulement : la relecture par un locuteur natif reste à faire avant le pilote, comme pour les autres écrans.
- « Messages » plutôt que « rappels » dans l'encadré (choix du PO) : bien appliqué en fr et en ar.
- Sur P9, la ligne « Votre compte » montre « {nom} · {métier} » et le message vert « Vos changements sont enregistrés. » apparaît au retour : conforme.

### Règles
- **Le lien ne change jamais** : seuls le nom et le métier sont écrits ; test QA avec `slug` glissé dans le formulaire sans effet ; l'ancienne adresse montre le nouveau nom. Conforme (règle [P], architecture 5.5).
- **Page du lien, aperçu et rappels à venir prennent le nouveau nom** : la page et `og:title` sont vérifiés en e2e ; les rappels lisent le nom au moment de l'envoi (lu dans le code). Conforme. Note : l'aperçu déjà affiché dans une conversation WhatsApp peut garder l'ancien nom (WhatsApp le garde en mémoire) ; le texte « Les messages déjà envoyés… gardent l'ancien nom » couvre ce cas sans rien promettre de plus.
- Seul le professionnel connecté modifie son profil ; erreurs au vouvoiement ; sans changement, retour sans message : conforme aux décisions du PO.
- Droit de rectification (loi 09-08, art. 8, S-016) : le professionnel corrige lui-même son nom et son métier, à tout moment, gratuitement.

### Écarts avec la maquette (tranchés)
1. **Champs d'une seule ligne à 200 % (le nom long défile)** : **accepté pour ce ticket**, avec une réserve. Garder le même composant que P2 est juste. Mais cet écran sert justement à repérer une faute de frappe : à 320 px et 200 %, on ne voit que « Professionne… », ce qui gêne la personne qui agrandit le texte. Petit ticket de suite proposé (ci-dessous), **P2 et P11 ensemble**. Peut attendre : la saisie reste possible et juste.
2. **Icône « information » au lieu de l'icône du lien** : **accepté**, sans suite. Même langage que les autres encadrés ; le texte dit déjà « Votre lien ».
3. **Titre répété sur téléphone (barre du haut + grand titre)** : **accepté**, sans suite. Même règle que P3 sous les Réglages (020) ; à 200 % seule la barre perd son titre.
4. **Numéro affiché = numéro déclaré sur P2** : **accepté pour l'instant**. Il est exact (c'est le numéro du compte) et privé. Réserve : tant qu'il n'est pas prouvé par un code WhatsApp (étape 9), il ne sert pas encore à se connecter, alors que la carte s'appelle « Pour vous connecter ». À régler dans le ticket **040-c**, pas par un nouveau ticket : critère à ajouter à 040-c, « si le numéro n'est pas encore prouvé, la carte le montre avec la mention “pas encore vérifié” et l'action pour le vérifier ; une fois prouvé, la mention disparaît » (textes à fixer par le PO avec 040-c).

### Petit ticket de suite proposé (à créer par le chef de projet ; non créé)
**« Nom et métier : champ qui s'agrandit à 200 % (P2 et P11) »**, taille S, après 034.
- CA1 : à 320 px et police à 200 %, `fr` et `ar`, un nom de 60 caractères et un métier de 80 caractères se lisent **en entier** dans leur champ (le champ passe à la ligne et grandit), sans défilement de côté de la page.
- CA2 : la touche Entrée **n'ajoute pas** de retour à la ligne : elle envoie le formulaire, comme aujourd'hui ; un retour à la ligne collé est remplacé par une espace.
- CA3 : mêmes règles qu'aujourd'hui (2 à 60 / 0 à 80, espaces retirés, `dir="auto"`, compteur, erreurs, `aria-describedby`) ; un seul composant pour P2 et P11.
- CA4 : à taille normale, rendu inchangé (une ligne) ; axe sans violation sérieuse dans les trois thèmes ; captures 320 px / 200 % fr et ar avant et après.

### Divers (sans suite)
- Les mineurs de la QA (coupure du nom lu dans le menu, message vert absent après un double envoi sans JavaScript) n'ont pas d'effet pour l'utilisateur : rien à faire.
- Registre des sources : la règle « le lien ne change pas quand le nom change » est un choix du projet [P] (architecture 5.5) ; à porter dans `docs/sources.md` avec 034 lors de la prochaine mise à jour du registre, et ajouter 034 aux tickets de S-016.

## PR
