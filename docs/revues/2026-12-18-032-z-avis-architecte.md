# Avis architecte — ticket 032-z, aperçus des thèmes et polices de P10

> architecte, 18/12/2026. Objet : deux écarts signalés par le développeur et la QA dans [032-z](../tickets/032-z-menu-theme.md) (« Réalisation », « Revue + QA ») : le composant `ThemePreviewScope` au lieu de « chaque aperçu sous son propre `ThemeScope` » (CA1), et le poids des polices de P10 en arabe.
> **[F]** fondé sur une source publiée ; **[P]** choix du projet. Le porteur tranche.

**En bref : les deux écarts sont acceptés. Rien à refaire avant la fusion.** Un petit ticket de suite (garde-fou par test, taille S) est décrit au point 1 ; il peut attendre. Les règles sont écrites dans l'ADR 007 (complément du 2026-12-18) et dans `docs/design/themes.md` (partie 7, point 6).

## 1. `ThemePreviewScope` — validé, avec garde-fou (ticket de suite, non bloquant)

**Diagnostic.** CA1 disait « chaque aperçu sous son propre `ThemeScope` ». Pris au pied de la lettre, il violait deux règles du 032-b [P] : un seul `ThemeScope` par page (donc une seule balise `theme-color`), et le fond de `<html>` qui suit le jeu de la page (`:root:has([data-theme=…])`). Avec trois `ThemeScope`, la barre du navigateur et le fond de la page auraient pris le thème de la dernière miniature. Le développeur a donc :
- créé `ThemePreviewScope` (`apps/web/src/components/theme-preview-scope.tsx`) : il pose `data-theme` et `data-theme-preview`, sans `theme-color` ;
- exclu les aperçus du bloc de `<html>` dans les quatre fichiers de thème : `:root:has([data-theme="…"]:not(:where([data-theme-preview])))`.

**Pourquoi c'est juste.**
- La mécanique de l'ADR 007 est intacte : le serveur pose toujours le thème de la page par un seul `ThemeScope` ; l'aperçu ne fait que réutiliser les mêmes jetons sur un bloc, ce que le sélecteur `[data-theme="…"]` permettait déjà. Aucun JavaScript, aucun mécanisme « forcer le thème » dans le produit.
- Le `:where(...)` ne compte pour rien dans le poids du sélecteur : le bloc de `<html>` garde le poids (0,2,0) d'avant, et les variantes `[data-theme="ink"]:lang(ar)` restent devant. La QA l'a prouvé par contre-épreuve (sans l'exclusion, la miniature d'Encre repeint la page : 5 tests unitaires et 1 e2e échouent).
- C'est le plus simple : refaire avec trois `ThemeScope` demanderait d'assouplir deux règles prouvées par des tests, pour un seul écran.

**Ce qui reste fragile** (relevé par la QA) :
1. rien n'empêche d'utiliser `ThemePreviewScope` ailleurs que sur P10, et le contrôle e2e `singleThemeOf` ignore les aperçus : un écran qui en abuserait passerait les tests « un seul jeu par page » ;
2. toute nouvelle règle CSS de la forme `:root:has([data-theme…])` devra reprendre l'exclusion.

Le point 2 est déjà tenu par `theme-tokens.test.ts`, qui attend le sélecteur exact dans les quatre fichiers. Le point 1 mérite un test, mais il ne crée aucun défaut aujourd'hui (un seul usage, sur P10) : il peut attendre.

**Ticket de suite proposé (S, à créer par le chef de projet ; non bloquant pour la fusion)** — « Garde-fou : aperçus de thème réservés au menu Thème »
- CA1 : un test unitaire (à côté de `theme-scope-placement.test.ts`) échoue si `ThemePreviewScope` ou l'attribut `data-theme-preview` apparaît dans un fichier de `apps/web/src` hors de `app/(app)/pro/(espace)/reglages/theme/`, du composant lui-même et des tests.
- CA2 : un test unitaire échoue si un fichier de `apps/web/src/styles` contient `:root:has([data-theme` sans `:not(:where([data-theme-preview]))` dans le même sélecteur.
- CA3 : contre-épreuve écrite dans le ticket (import temporaire de `ThemePreviewScope` dans une autre page → le test échoue).
- Aucun changement visible ; pas de captures.

Si le chef de projet préfère, ces deux tests peuvent aussi être ajoutés par le développeur sur la branche du 032-z avant la PR (une demi-heure) ; ce n'est pas exigé.

**Le texte de CA1** (« sous son propre `ThemeScope` ») est remplacé, pour la suite, par « sous son propre `ThemePreviewScope` » : écrit dans l'ADR 007. Je ne touche pas à la fiche (le PO y écrit) ; le chef de projet peut y reporter une ligne dans « Décisions ».

## 2. Polices de P10 — écart accepté, écrit dans `themes.md` 7.6 ; pas de ticket de suite

**Diagnostic.** Mesure de la QA (Chromium, corps des fichiers) : P10 en arabe télécharge 9 fichiers, 177 Ko (Cairo, Readex Pro, IBM Plex Sans Arabic 400 et 600) ; en français 4 fichiers, 68 Ko. `themes.md` 7.6 prévoyait « seulement le poids 600 des deux autres familles ».

**Pourquoi accepter.**
- **La règle « 600 seulement » ne peut pas s'appliquer telle quelle** : Cairo, Readex Pro et IBM Plex Sans sont servies en un seul fichier variable (toutes graisses dans le même fichier, ticket 032-a). Limiter au 600 ne change rien pour elles. Seule IBM Plex Sans Arabic, en graisses fixes, peut perdre un fichier. Le gain réel est d'environ 30 Ko, en arabe seulement, et seulement quand le thème actuel n'est pas Encre (sinon la page elle-même a besoin du 400).
- **Le prix d'une limitation** : les miniatures devraient être écrites tout en 600, donc moins fidèles à la vraie page C1 (jours, heures et métier y sont en 400). Un aperçu doit montrer la vraie page : c'est sa seule raison d'être.
- **Le contexte limite le coût** : écran du professionnel seul, ouvert rarement (changer de thème), le plus souvent sur ordinateur ; polices en `swap`, donc texte lisible tout de suite ; aucun préchargement ; le budget de 100 Ko ne visait que les pages ordinaires et 7.6 était déjà une exception déclarée.
- Les pages des clients (C1 à C5) et le reste de l'espace du professionnel ne sont pas touchés : leurs tests de poids (une seule famille, 100 Ko au plus) restent stricts.

**Règle écrite** (`themes.md` 7.6 et ADR 007) : sur P10 seulement, les miniatures chargent les familles des deux autres thèmes **dans les graisses que la page C1 utilise** (400 et 600 ; fichier variable quand il existe) ; plafond **200 Ko de polices** sur P10, en français comme en arabe, mesuré comme les autres (corps des fichiers). Aucune autre page n'a d'exception.

**Pas de ticket de suite.** Si le test de poids de P10 n'existe pas encore sous cette forme, la QA de 029 (vérification finale) mesure P10 une fois contre ce plafond ; si un jour P10 dépasse 200 Ko, on réduira alors les miniatures au 600.

## Question au porteur
Aucune : ces deux points sont techniques et n'ont pas d'effet visible pour lui ni pour ses clients.

Sources : ADR 007 (mécanique des thèmes, complément du 2026-12-15 sur le budget des polices, complément du 2026-12-16) ; `docs/design/themes.md` partie 7 ; fiche 032-z (« Réalisation », « Revue + QA » du 18/12/2026, mesures et contre-épreuves de la QA) ; code lu : `theme-preview-scope.tsx`, `styles/themes/*.css`, `theme-scope-placement.test.ts`. Spécificité nulle de `:where()` : MDN, https://developer.mozilla.org/en-US/docs/Web/CSS/:where **[F, connu, non revérifié aujourd'hui ; prouvé par la contre-épreuve de la QA]**.
