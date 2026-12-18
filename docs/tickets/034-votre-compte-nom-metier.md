# Ticket 034 — Votre compte : corriger le nom affiché et le métier (écran P11)

- **Statut** : en revue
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

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
