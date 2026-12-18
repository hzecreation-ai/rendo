# Ticket 032-z — Rendre visible les thèmes : menu « Thème » dans les Réglages (écran P10)

- **Statut** : terminé — fusionné dans develop (18/12/2026, PR #75)
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : 032
- **Dépendances** : 032-a, 032-b, 020 ; 014 (page du lien, pour l'aperçu) ; maquette de l'écran P10 validée
- **Besoins** : décision 19 ; règle de conception 3 ; architecture partie 7.2 (P10) ; ADR 007
- **Recette PO** : requise (textes, noms des thèmes affichés)
- **Branche** : `feature/032-z-menu-theme`

## Besoin (porteur)
« Toutes ces directions proposées doivent être au choix via un menu thème. L'idée est présentée d'une manière simple ! » (décision 19).

## Objectif
Depuis ses Réglages, le professionnel ouvre « Thème », voit les trois thèmes avec un aperçu de sa page, en choisit un et enregistre ; tout son espace et les pages de ses clients changent aussitôt.

## Critères d'acceptation
- [ ] CA1 : entrée « Thème » dans P9 ; écran P10 conforme à la maquette : trois choix (A « Argile », B « Nuit et safran », C « Encre ») avec un aperçu rendu dans chaque thème (chaque aperçu sous son propre `ThemeScope`) ; thème actuel indiqué ; une action principale « Appliquer ce thème » (libellé fixé par le PO le 2026-12-18 au lieu d'« Enregistrer », voir « Décisions »), visible seulement si le thème coché n'est pas le thème actuel.
- [ ] CA2 : enregistrement : `Professional.theme` mis à jour pour le professionnel connecté seulement (test « A ne peut pas changer le thème de B ») ; valeur hors liste refusée.
- [ ] CA3 : effet immédiat : l'espace du professionnel s'affiche dans le nouveau thème ; cache des pages de ses clients invalidé, `/{slug}` s'affiche dans le nouveau thème à l'ouverture suivante (test de bout en bout).
- [ ] CA4 : aucun rendez-vous, aucun lien, aucun texte n'est modifié par un changement de thème.
- [ ] CA5 : choix utilisable au clavier et au lecteur d'écran (groupe de boutons radio étiqueté) ; le choix n'est pas porté par la couleur seule (nom du thème écrit).
- [ ] CA6 : la fonction devient visible : le test « aucune route ne modifie le thème » de la fiche parent est remplacé par les tests de ce ticket.
- [ ] CA7 : tests automatiques (Playwright `fr` et `ar`, axe dans les trois thèmes) ; suite complète verte ; captures validées par le porteur ; essai sur l'appareil du porteur en recette : il change de thème et ouvre sa page sur son téléphone.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : enregistrement qui échoue sans perdre le choix
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom du professionnel très long dans les aperçus
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-18, d'après la partie 9 de `docs/design/maquettes/p10-theme.md` (maquette validée, décision 50), qui reprend les textes de `docs/design/themes.md` partie 6 (planche validée le 2026-12-14, décision 22). **Arabe à faire relire par un locuteur natif avant le code, noms des thèmes compris.** Français : espaces insécables selon S-038 (dans les JSON).

**Clés renommées** (décision PO du 2026-12-18) : celles de `themes.md` partie 6 suivent la forme des autres fichiers (`proAgenda`, `proSlots`…) : `pro.theme.*` → `proTheme.*` ; `theme.<nom>.name` et `.description` → `proTheme.name.<nom>` et `proTheme.description.<nom>` ; `pro.settings.theme.row` → `proSettings.theme.label` ; `pro.theme.success` → `proTheme.applied` ; `proTheme.save` / `proTheme.saved` (ancienne version de cette fiche) → `proTheme.apply` / `proTheme.applied`. `pro.theme.chosen` n'est pas repris (absent de la maquette P10). Les noms des thèmes n'existent qu'à un endroit : la ligne « Thème » de P9 affiche `proTheme.name.<nom>`.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `proSettings.theme.label` (ligne des Réglages ; valeur affichée : `proTheme.name.<thème actuel>`) | Thème | المظهر | ☑ 2026-12-18 |
| `proTheme.pageTitle` (onglet) | Thème · Rendo | المظهر · روندو | ☑ 2026-12-18 |
| `proTheme.title` | Thème | المظهر | ☑ 2026-12-18 |
| `proTheme.intro` | Choisissez l'allure de votre espace et de la page de vos clients. | اختاروا مظهر فضائكم وصفحة زبائنكم. | ☑ 2026-12-18 |
| `proTheme.legend` (cachée à l'écran) | Thèmes disponibles | المظاهر المتاحة | ☑ 2026-12-18 |
| `proTheme.current` (étiquette) | Thème actuel | المظهر الحالي | ☑ 2026-12-18 |
| `proTheme.name.clay` | Argile | صلصال | ☑ 2026-12-18 |
| `proTheme.description.clay` | Chaleureux : terre cuite et formes rondes. | دافئ: لون الطين وأشكال مستديرة. | ☑ 2026-12-18 |
| `proTheme.name.nightSaffron` | Nuit et safran | ليل وزعفران | ☑ 2026-12-18 |
| `proTheme.description.nightSaffron` | Calme : indigo profond et touche de safran. | هادئ: نيلي عميق ولمسة زعفران. | ☑ 2026-12-18 |
| `proTheme.name.ink` | Encre | حبر | ☑ 2026-12-18 |
| `proTheme.description.ink` | Sobre : noir et blanc, lignes nettes. | بسيط: أبيض وأسود وخطوط واضحة. | ☑ 2026-12-18 |
| `proTheme.preview.title` (ordinateur) | Aperçu de la page de vos clients | معاينة صفحة زبائنكم | ☑ 2026-12-18 |
| `proTheme.preview.note` (ordinateur) | Vos menus et votre agenda prendront aussi ce thème. | ستأخذ قوائمكم ومواعيدكم هذا المظهر أيضًا. | ☑ 2026-12-18 |
| `proTheme.preview.alt` (lu, aperçu de l'ordinateur) | Aperçu de votre page avec le thème {name} | معاينة صفحتكم بمظهر {name} | ☑ 2026-12-18 |
| `proTheme.apply` (bouton plein) | Appliquer ce thème | تطبيق هذا المظهر | ☑ 2026-12-18 |
| `proTheme.applyHelp` (sous le bouton) | Vos clients le verront à leur prochaine visite. | سيراه زبائنكم في زيارتهم القادمة. | ☑ 2026-12-18 |
| `proTheme.applying` | Application du thème… | جارٍ تطبيق المظهر… | ☑ 2026-12-18 |
| `proTheme.applied` (message vert) | Thème « {name} » appliqué. Vos clients le verront à leur prochaine visite. | تم تطبيق مظهر «{name}». سيراه زبائنكم في زيارتهم القادمة. | ☑ 2026-12-18 |
| `proTheme.alreadyCurrent` (à la place du bouton) | C'est votre thème actuel. | هذا هو مظهركم الحالي. | ☑ 2026-12-18 |
| `proTheme.error` | Le thème n'a pas pu être changé. Réessayez dans un instant. | تعذّر تغيير المظهر. أعيدوا المحاولة بعد قليل. | ☑ 2026-12-18 |

Clés existantes réutilisées : `proSettings.back` et `proSettings.backLabel` (ticket 020), `common.offline`. Textes des miniatures : ceux de C1 (`booking.*`) dans la langue de l'interface, avec le nom, le métier et les initiales du professionnel connecté.

## Hors périmètre
- Choix libre des couleurs et des polices, logo, thème sombre (partie 13.4 de l'architecture).
- Choix du thème pendant l'inscription : un nouveau compte reçoit A (décision 19.2) ; le parcours « prêt en deux minutes » ne s'allonge pas.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-18, architecte (`docs/revues/2026-12-18-032-z-avis-architecte.md`) : `ThemePreviewScope` accepté, réservé à P10 (garde-fou : ticket 051) ; il remplace « chaque aperçu sous son propre `ThemeScope` » du CA1 (ADR 007, complément du 2026-12-18). Polices de P10 : graisses 400 et 600, plafond 200 Ko sur P10 seulement (`themes.md` 7.6). Ticket de suite PO : 050.
- 2026-12-14, architecte : placé à l'étape 7 avec les Réglages (020), dont il dépend ; il peut être développé plus tôt, en même temps que 020, pour occuper une attente.
- 2026-12-18, porteur (décision 50) : maquette P10 validée (`docs/design/maquettes/p10-theme.md`), sans question nouvelle par rapport à la planche du 2026-12-14. Les critères 1 à 10 de sa partie 8 (et les 10 critères de `themes.md` partie 6) complètent CA1 à CA7.
- 2026-12-18, PO : bouton **« Appliquer ce thème »** et non « Enregistrer » : le libellé dit ce qui va se passer (`principes.md` 1) et c'est le texte de la planche validée le 2026-12-14. Il n'apparaît que si le thème coché n'est pas le thème actuel ; sinon « C'est votre thème actuel. ». Cocher une carte ne change que l'aperçu ; quitter l'écran sans appliquer n'enregistre rien et ne demande rien.
- 2026-12-18, PO : « Vos clients le verront à leur prochaine visite » reste juste parce que le cache de `/{slug}` est invalidé (CA3). L'aperçu d'un lien **déjà partagé** dans une conversation WhatsApp peut garder l'ancienne image : WhatsApp la garde en mémoire, on n'y peut rien ; le texte ne promet rien à ce sujet.
- 2026-12-18, PO : clés `pro.theme.*` de `themes.md` renommées en `proTheme.*` (voir « Textes exacts ») ; le designer reporte le renommage dans `themes.md` partie 6 à sa prochaine mise à jour (le ticket fait foi).

## Réalisation (développeur, 18/12/2026)

### Ce qui est fait
- **Ligne « Thème » des Réglages (P9)** : dans « Votre activité », après « Votre lien », par `SettingsRow` (icône palette de la maquette P9) ; valeur : `proTheme.name.<thème actuel>` ; ouvre `/pro/reglages/theme`.
- **Écran P10** (CA1, CA5) : écran secondaire des Réglages (flèche « Retour aux réglages » et pas de menu du bas sur téléphone ; lien « Réglages » au-dessus du titre sur ordinateur). Trois cartes dans un `fieldset` avec `legend` cachée ; chaque carte est un `label` avec un bouton radio caché (nom lu : « Argile Thème actuel », description lue à part), une miniature de la page C1 (initiales, nom, métier, « Choisissez un créneau », jours, heures, dans la langue de l'interface) dessinée dans son thème, le nom écrit, la phrase, l'étiquette « Thème actuel », une coche pleine et un bord épais sur la carte cochée. Ordinateur : grand aperçu à droite (`role="img"`, `proTheme.preview.alt`, sans `aria-live`) ; il passe sous la liste quand la place manque (police très grande).
- **Une action** : « Appliquer ce thème » seulement si la carte cochée n'est pas le thème actuel, sinon « C'est votre thème actuel. ». Cocher ne change que l'aperçu ; quitter n'enregistre rien.
- **Appliquer** (CA2, CA3, CA4) : action serveur `applyThemeAction` ; le professionnel vient de la session, le formulaire n'envoie que le thème ; valeur hors liste refusée (`proTheme.error`) ; écriture par `forProfessional(…).updateProfile({ theme })` ; puis `revalidatePath("/pro", "layout")` et `revalidatePath("/{slug}")`. La réponse porte l'espace recalculé : `data-theme`, la couleur de barre et le fond de la page changent **sans rechargement** ; message vert `proTheme.applied` avec le focus. Pendant l'envoi : `proTheme.applying`, `aria-busy`, second appui sans effet. Hors ligne : `common.offline`, rien n'est envoyé. Réponse perdue (coupure réseau) : `proTheme.error`, le choix reste coché.
- **CA6** : aucun test « aucune route ne modifie le thème » n'existait dans le code (seulement la phrase de la fiche parent) ; les tests de ce ticket le remplacent (`theme-services.int.test.ts` : seul le thème de A change, B intact, valeur hors liste refusée ; e2e). Le commentaire « en attendant le menu Thème » de `e2e/tests/helpers/database.ts` est laissé (le raccourci SQL reste utile aux autres tests).

### Écart d'architecture signalé (petit, à valider par l'architecte)
CA1 demande « chaque aperçu sous son propre `ThemeScope` », mais la règle du 032-b est « un seul `ThemeScope` par page » (et `ThemeScope` pose une balise `theme-color` ; `:root:has([data-theme=…])` aurait aussi changé le fond de `<html>` selon la dernière miniature). Choix fait :
- nouveau composant `components/theme-preview-scope.tsx` (`ThemePreviewScope`) : pose `data-theme` et `data-theme-preview`, **sans** `theme-color` ;
- dans les quatre fichiers de thème, le bloc de `<html>` devient `:root:has([data-theme="…"]:not(:where([data-theme-preview])))`. Le `:where` est indispensable : sans lui, Lightning CSS regroupe les deux sélecteurs dans un `:is()` plus lourd, qui passait devant `[data-theme="ink"]:lang(ar)` (vu par le test des polices d'Encre et de l'identité en arabe, corrigé) ;
- tests adaptés : `theme-tokens.test.ts` (sélecteur attendu), `theme-scope-placement.test.ts` (l'aperçu ne pose ni `meta` ni `ThemeScope`), `singleThemeOf` (e2e) ignore les aperçus.

### Fichiers modifiés
- Nouveaux : `apps/web/src/app/(app)/pro/(espace)/reglages/theme/` (`page.tsx`, `actions.ts`, `theme-picker.tsx`, `client-page-preview.tsx`) ; `apps/web/src/pro-theme/theme-flow.ts` (+ `theme-flow.test.ts`), `theme-services.ts` (+ `theme-services.int.test.ts`) ; `apps/web/src/components/theme-preview-scope.tsx` ; `packages/i18n/src/messages/{fr,ar}/proTheme.json` ; `e2e/tests/menu-theme.spec.ts`, `e2e/tests/captures-032z.spec.ts`.
- Modifiés : `apps/web/src/app/(app)/pro/(espace)/reglages/page.tsx` (ligne « Thème ») ; `apps/web/src/auth/paths.ts` (`PRO_THEME_PATH`) ; `apps/web/src/components/ui/icons.tsx` (`PaletteIcon`) ; `apps/web/src/styles/themes/{clay,night-saffron,ink,brand}.css` et `theme-tokens.test.ts` ; `apps/web/src/theme-scope-placement.test.ts` ; `packages/i18n/src/messages/index.ts`, `{fr,ar}/proSettings.json` (`proSettings.theme.label`) ; `e2e/tests/support/page-checks.ts` ; `e2e/tests/reglages.spec.ts` (ordre au clavier : la ligne « Thème » s'ajoute).

### Résultat de la suite (18/12/2026)
- `pnpm check` : vert. Tests unitaires et d'intégration : racine 71, i18n 165, domain 525, integrations 130, db 252, web 670, jobs 40 = **1 853 réussis**, 0 échec.
- E2E (consigne : seulement les tests liés, `E2E_PORT=3431`, quatre projets) : `menu-theme reglages theme-du-professionnel themes.spec votre-compte adresse-inconnue elements-de-base lien-de-langue` : **571 réussis, 101 sautés, 0 échec** ; après la dernière retouche de mise en page, `menu-theme` + captures : 96 réussis, 44 sautés (captures hors Chromium, petit écran / ordinateur selon le projet, clavier sous Safari). `pnpm test:e2e` complet **non lancé** (consigne).

### Comment tester
1. `pnpm check` puis `E2E_PORT=3431 pnpm --filter @rdv/e2e exec playwright test menu-theme reglages` (après `pnpm --filter @rdv/web build:e2e`).
2. À la main : `pnpm dev`, se connecter, Réglages → « Thème » ; cocher « Encre » (seul l'aperçu change), « Appliquer ce thème » (tout l'espace passe en Encre sans recharger) ; ouvrir `/{votre-lien}` : en Encre.
3. Captures : `CAPTURES_DIR=<dossier> pnpm exec playwright test captures-032z --project=chromium-phone --project=chromium-desktop` depuis `e2e/`. Faites dans `docs/captures/032-z/` (non versionné, 28 images) : P10 dans les trois thèmes × fr/ar × téléphone/ordinateur ; Encre cochée sur un espace en Argile ; juste après « Appliquer » ; ligne « Thème » de P9 ; 320 px à 200 % (fr, ar) ; ordinateur à 200 %. **À faire valider par le porteur.**

### Points d'attention pour la revue
- Écart `ThemePreviewScope` ci-dessus : avis de l'architecte attendu.
- **Polices** : les miniatures font télécharger les polices des deux autres thèmes sur P10 (prévu par la maquette) ; je n'ai pas limité au seul poids 600 (`themes.md` 7.6) : Cairo, Readex Pro et Plex Sans sont un seul fichier variable ; seule Plex Sans Arabic (Encre, arabe) charge deux graisses. Poids non mesuré.
- **Sans JavaScript** : P10 ne marche pas (le bouton n'apparaît qu'en changeant de carte ; l'envoi passe par le script, car l'envoi natif de React remet le formulaire à zéro et décochait la carte choisie). La ligne de P9 et l'arrivée sur P10 s'affichent sans script.
- Le message vert reste affiché si l'on coche ensuite une autre carte (jusqu'au prochain envoi ou au départ de l'écran).
- Jours et heures des miniatures : exemple fixe (lun. 21 – jeu. 24, 9 h 45…), pas les vrais créneaux.
- À 1 280 px avec la police à 200 %, l'ordinateur prend la mise en page du téléphone (règle commune du cadre à 56 em) : pas de grand aperçu ; il revient, sous la liste, sur un écran plus large.
- **Non vérifié sur l'appareil du porteur** (téléphone Android, appli) ni dans un vrai Safari d'iPhone ; mode sombre forcé non vérifié ; arabe non relu par un locuteur natif.

## Revue + QA (18/12/2026)

**Verdict : vert.** Écran conforme à la maquette, cloisonnement et refus des valeurs prouvés, aucune régression des thèmes ailleurs ; un écart à la règle des polices (`themes.md` 7.6) à trancher par l'architecte, non bloquant.

Périmètre revu : les commits du 032-z seulement (`643a66f..5a819aa`), worktree séparé `qa/032-z`.

### Suite complète
- `pnpm check` : vert ; racine 71, i18n 165, domain 525, integrations 130, db 252, web 670, jobs 40 = **1 853 réussis**, 0 échec.
- E2E (consigne : tests liés seulement, `E2E_PORT=3441`, 4 projets) : `menu-theme reglages theme-du-professionnel themes.spec elements-de-base presentation pro-connexion adresse-inconnue lien-de-langue choisir-un-creneau logo-espace-pro apercu-du-lien` : **945 réussis, 195 sautés, 0 échec**. Après les ajouts QA, `menu-theme` seul : 80 réussis, 8 sautés, 0 échec (les lignes « Invalid Server Actions request » du serveur viennent des envois forgés, voulus). `pnpm test:e2e` complet non lancé (consigne).

### Critères d'acceptation
- CA1 : ✅ e2e (ligne P9, groupe, cartes, miniatures dans leur thème, aperçu de l'ordinateur, bouton seulement si autre carte) + captures relues. « Chaque aperçu sous son propre `ThemeScope` » remplacé par `ThemePreviewScope` : voir revue de code.
- CA2 : ✅ intégration (A seul écrit, B intact ; valeur hors liste, rien d'écrit) + e2e (valeur `BRAND` forcée refusée) ; ajout QA : envoi rejoué avec une autre origine ou sans session, rien d'écrit.
- CA3 : ✅ e2e : espace changé sans rechargement, fond et `theme-color` suivis, P9 et `/{slug}` dans le nouveau thème ; ajout QA : l'adresse de l'image d'aperçu du lien change (le thème entre dans sa version, ticket 017) et l'image est servie. Note : `/{slug}` est rendue à chaque demande, `revalidatePath("/{slug}")` y est sans effet mais sans risque.
- CA4 : ✅ intégration (profil, plages, rendez-vous, clients comparés avant et après) + e2e (profil, lien, plages).
- CA5 : ✅ `fieldset`/`legend`, radios natifs nommés « {nom} Thème actuel », description lue à part, coche et bord épais en plus de la couleur ; clavier vérifié dans Chromium.
- CA6 : ✅ aucun test « aucune route ne modifie le thème » n'existait ; remplacé par les tests du ticket.
- CA7 : ✅ Playwright fr/ar, axe 3 thèmes × fr/ar à l'arrivée et carte cochée ; ⚠️ captures à valider par le porteur ; essai sur l'appareil **non fait**.

### Conditions de vérification
- Trois thèmes : ✅ (axe, fond de page, barre) ; police agrandie : ✅ 320 px à 200 % fr/ar, ordinateur à 200 % ; petit écran / ordinateur : ✅ ; hors ligne et réponse perdue : ✅ (choix gardé) ; chargement : ✅ « Application du thème… », `aria-busy`, une seule requête (ajout QA) ; erreur : ✅ ; nom et métier très longs : ✅ ; fr et ar : ✅ ; thème sombre : hors V1 ; mode sombre forcé : non vérifié.

### Revue de code
Bloquant :
- (aucun)

Important :
- **Polices de P10** (`client-page-preview.tsx`) : mesuré dans Chromium, P10 en arabe télécharge 9 fichiers, **177 Ko** (Cairo, Readex Pro, et IBM Plex Sans Arabic en **400 et 600**) ; en français 4 fichiers, 68 Ko. `themes.md` 7.6 prévoit « seulement le poids 600 des deux autres familles » ; le budget de 100 Ko par page (ADR 007) est de toute façon dépassé par l'exception de 7.6. Écran du professionnel, le plus souvent sur ordinateur, ouvert rarement. À trancher par l'**architecte** : accepter l'écart (et l'écrire dans `themes.md` 7.6) ou n'écrire les miniatures qu'en 600 (environ 30 Ko de moins en arabe).
- **Écart `ThemePreviewScope`** (avis de l'architecte attendu) : avis QA **sain**. La règle « un seul `ThemeScope` par page » et une seule `theme-color` sont gardées ; le poids du sélecteur de `<html>` est inchangé (0,2,0) grâce à `:where`, ce qui garde les variantes `:lang(ar)` devant (tests des polices d'Encre en arabe verts) ; les aperçus héritent de `lang` et prennent la bonne police arabe. Limites : toute future règle `:root:has([data-theme…])` devra reprendre l'exclusion ; rien n'empêche d'utiliser `ThemePreviewScope` ailleurs que sur P10 (`singleThemeOf` ignore les aperçus). Contre-épreuve faite (ci-dessous).

Mineur :
- **Sans JavaScript**, P10 s'affiche mais rien ne permet d'appliquer (aucun bouton, aucun message ; vérifié). Le niveau d'accessibilité « courant » demande clavier, lecteur d'écran et police agrandie, pas le fonctionnement sans script ; l'architecture ne l'exige que pour la page de réservation. **Acceptable** à ce niveau ; amélioration possible : un `<noscript>` qui le dit, ou le bouton rendu côté serveur.
- Le message vert reste affiché quand on coche ensuite une autre carte (signalé par le développeur) : sans gravité.
- Branche **pas à jour avec `develop`** (035 fusionné depuis, PR #73) : fusionner `develop` avant la PR ; conflit probable dans `docs/tests.md` (la QA a ajouté la partie 7.34).

### Petites corrections faites par la QA
- (aucune)

### Tests ajoutés par la QA (commit « test(032-z) : garde-fous de l'action du thème… »)
- `menu-theme.spec.ts` « double appui pendant l'envoi » : une seule requête, « Application du thème… », `aria-busy`.
- `menu-theme.spec.ts` « envoi rejoué depuis un autre site ou sans session » : rien d'écrit ; le même envoi du site avec la session est accepté (200, thème écrit).
- `menu-theme.spec.ts` « l'image d'aperçu du lien change d'adresse avec le thème » : `og:image` différente après « Appliquer », image servie en PNG.
- Sonde manuelle (non versionnée) : session perdue puis « Appliquer » → P1, aucune erreur de page ; mesures des polices ci-dessus.

### Contre-épreuves
- `ink.css` : `:not(:where([data-theme-preview]))` retiré → `theme-tokens.test.ts` 5 échecs, e2e « ligne Thème… trois choix » échoue (fond `rgb(255, 255, 255)` au lieu de `rgb(251, 246, 241)` : la miniature d'Encre repeignait la page) ; annulé.
- `theme-picker.tsx` : `isLoading={false}` → e2e « double appui » échoue ; annulé.
- `theme-flow.ts` : refus d'une valeur hors liste remplacé par « INK » → unitaire et intégration « valeur hors liste » échouent ; annulé.
- Après chaque annulation, `git diff` vide sur le code ; site reconstruit et `menu-theme` rejoué vert.

### Non vérifié
- **Non vérifié sur l'appareil du porteur** (téléphone Android, appli) ni dans un vrai Safari d'iPhone ; police système au maximum et mode sombre forcé.
- Lecteur d'écran réel (rôles et noms vérifiés par Playwright seulement) ; clavier dans Safari (Tab ne s'arrête pas sur les radios, réglage du système).
- Captures non validées par le porteur ; arabe non relu par un locuteur natif.
- Polices sur un réseau réellement lent (poids mesuré seulement).

## Recette PO (18/12/2026)

**Verdict : accepté avec réserves.** Recette **sur dossier** : lecture de la fiche (Réalisation, Revue + QA), de la maquette P10, des fichiers de textes `fr`/`ar` et de captures (`p10-A-argile-encre-cochee-fr-ordinateur`, `p10-applique-B-nuit-et-safran-ar-telephone`, entre autres). Non faite sur l'appareil.

### Textes visibles
- `packages/i18n/src/messages/{fr,ar}/proTheme.json` : les 22 textes sont **identiques** à la table « Textes exacts » (clés comprises). Espaces insécables du français en place (deux-points des descriptions, guillemets de `proTheme.applied`). En arabe, guillemets « » sans espace : correct.
- `proSettings.theme.label` : « Thème » / « المظهر », conforme ; la ligne de P9 affiche le nom du thème actuel (`proTheme.name.<thème>`), conforme.
- Captures : libellés, étiquette « Thème actuel », bouton « Appliquer ce thème » visible seulement sur une autre carte, « C'est votre thème actuel. » sinon, message vert après application : conformes. Vouvoiement respecté partout.

### Règles du produit
- **Trois thèmes** (A Argile, B Nuit et safran, C Encre), noms écrits sur chaque carte : conforme (décision 19).
- **Argile par défaut** : la base donne `CLAY` à tout nouveau compte (`@default(CLAY)`), rien dans l'inscription ne propose de thème : conforme (décision 19.2, hors périmètre du ticket respecté).
- **Changer quand il veut** : depuis Réglages, à tout moment ; cocher ne change que l'aperçu, quitter n'enregistre rien : conforme.
- **La page des clients suit** : prouvé par la QA (`/{slug}` et image d'aperçu du lien dans le nouveau thème). La phrase « Vos clients le verront à leur prochaine visite » reste juste ; elle ne promet rien sur l'aperçu déjà affiché dans une conversation WhatsApp (voir « Décisions »).
- **Rien sur la page de présentation ni sur la connexion** : les textes `proTheme.*` et `ThemePreviewScope` ne sont utilisés que dans `reglages/` (P9, P10) : conforme (décision 21).
- **Rien d'autre ne change** (rendez-vous, lien, textes) : prouvé par la QA (CA4).

### Points mineurs tranchés
1. **P10 sans JavaScript** (rien ne permet d'appliquer) : **accepté tel quel, sans `<noscript>`.** L'espace du professionnel s'utilise dans un navigateur récent ou dans l'appli Android, où les scripts sont toujours actifs ; le niveau d'accessibilité choisi (« courant ») ne demande pas le fonctionnement sans script ; un message sur « JavaScript » serait du jargon pour le professionnel. À rouvrir seulement si un cas réel apparaît au pilote.
2. **Message vert qui reste quand on coche une autre carte** : sans risque (le message reste vrai), mais il montre « Thème Nuit et safran appliqué » au-dessus d'une autre carte cochée et d'un bouton « Appliquer ce thème » : deux messages qui se contredisent en apparence (règle « un écran, une action »). **Peut attendre** : petit ticket de suite proposé ci-dessous, non créé.

### Petit ticket de suite proposé (non créé, taille XS)
« P10 : effacer le message de réussite quand le choix change »
- CA1 : après « Appliquer », cocher une autre carte fait disparaître le message `proTheme.applied`.
- CA2 : recocher la carte du thème actuel ne le fait pas revenir ; « C'est votre thème actuel. » s'affiche comme à l'arrivée.
- CA3 : le focus reste sur la carte cochée (pas de saut de focus quand le message disparaît) ; rien n'est annoncé par le lecteur d'écran à ce moment.
- CA4 : test Playwright `fr` et `ar` ; aucun texte nouveau.

### Réserves (n'empêchent pas la fusion)
- **Essai sur l'appareil du porteur** (CA7) : changer de thème dans l'appli Android puis ouvrir sa page sur le téléphone. À faire après la fusion ; « non vérifié sur appareil » tant qu'il n'est pas fait.
- **Arabe non relu par un locuteur natif**, noms des thèmes compris (صلصال, ليل وزعفران, حبر) : réserve commune aux écrans traduits, à lever avant l'ouverture du pilote.
- Poids des polices de P10 : point technique, laissé à l'architecte.

## PR
