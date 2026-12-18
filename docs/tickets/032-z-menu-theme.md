# Ticket 032-z — Rendre visible les thèmes : menu « Thème » dans les Réglages (écran P10)

- **Statut** : en cours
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
- 2026-12-14, architecte : placé à l'étape 7 avec les Réglages (020), dont il dépend ; il peut être développé plus tôt, en même temps que 020, pour occuper une attente.
- 2026-12-18, porteur (décision 50) : maquette P10 validée (`docs/design/maquettes/p10-theme.md`), sans question nouvelle par rapport à la planche du 2026-12-14. Les critères 1 à 10 de sa partie 8 (et les 10 critères de `themes.md` partie 6) complètent CA1 à CA7.
- 2026-12-18, PO : bouton **« Appliquer ce thème »** et non « Enregistrer » : le libellé dit ce qui va se passer (`principes.md` 1) et c'est le texte de la planche validée le 2026-12-14. Il n'apparaît que si le thème coché n'est pas le thème actuel ; sinon « C'est votre thème actuel. ». Cocher une carte ne change que l'aperçu ; quitter l'écran sans appliquer n'enregistre rien et ne demande rien.
- 2026-12-18, PO : « Vos clients le verront à leur prochaine visite » reste juste parce que le cache de `/{slug}` est invalidé (CA3). L'aperçu d'un lien **déjà partagé** dans une conversation WhatsApp peut garder l'ancienne image : WhatsApp la garde en mémoire, on n'y peut rien ; le texte ne promet rien à ce sujet.
- 2026-12-18, PO : clés `pro.theme.*` de `themes.md` renommées en `proTheme.*` (voir « Textes exacts ») ; le designer reporte le renommage dans `themes.md` partie 6 à sa prochaine mise à jour (le ticket fait foi).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
