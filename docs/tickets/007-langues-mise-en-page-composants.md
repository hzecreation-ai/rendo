# Ticket 007 — Français et arabe, mise en page et éléments de base

- **Statut** : en revue
- **Taille** : M
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 001 ; système de thèmes du designer validé par le porteur, au moins le thème A « Argile » (`docs/design/`) ; composants de base décrits par le designer (boutons, champs, messages)
- **Besoins** : périmètre point 7 (français et arabe) ; règle de conception 3 ; accessibilité « courante » ; décision 19 (thèmes) ; architecture parties 2, 3.3, 4, 7, 10 ; ADR 001, 007
- **Recette PO** : requise (textes communs, choix de langue)
- **Branche** : `feature/007-langues-composants`

## Besoin (porteur)
« Français et arabe dès le lancement » (décision 13.5) ; « Vouvoiement partout » (décision 15.4) ; « une appli tellement simple à utiliser et ergonomique que ça donne envie de l'utiliser » (décision 7).

## Objectif
Chaque écran futur s'appuie sur une base commune : langue `fr` ou `ar` (droite à gauche) choisie et retenue, **jetons sémantiques** (noms de rôle des couleurs, police, arrondis, ombres) avec les valeurs du thème A « Argile », et quelques éléments accessibles réutilisables. Les thèmes B, C et l'identité du produit s'ajoutent au ticket 032-a sans toucher aux éléments. Aucun écran métier dans ce ticket.

## Critères d'acceptation
- [ ] CA1 : next-intl configuré dans `apps/web` avec `fr` et `ar` ; `<html lang dir>` posé par le serveur ; langue choisie retenue (cookie) ; langue proposée au premier passage selon le navigateur, `fr` par défaut.
- [ ] CA2 : messages dans `packages/i18n`, **un fichier par écran** (espace de noms), en `fr` et `ar`, pour que deux tickets menés en parallèle n'écrivent pas dans le même fichier ; test qui échoue si une clé existe dans une langue et pas dans l'autre.
- [ ] CA3 : jetons **sémantiques** du système de thèmes (noms en anglais, par ex. `--color-primary`, `--radius-card`, `--font-body`) déclarés dans `@theme` sans `inline`, avec les valeurs du thème A dans `styles/themes/clay.css` sous `[data-theme="clay"]` (ADR 007) ; les éléments n'utilisent que ces noms de rôle, jamais une couleur en dur ; police du thème A (Cairo) servie par notre site selon l'ADR 007 (`next/font`, `preload: false`, `display: 'swap'`, latin et arabe, deux graisses) ; tailles et espacements du designer ; propriétés logiques seulement (début / fin), aucune marge gauche / droite physique (règle de lint ou test).
- [ ] CA4 : éléments de base : bouton principal, bouton secondaire, champ de saisie avec étiquette et message d'erreur, message d'information, sélecteur de langue ; zones à toucher ≥ 48 px ; contrastes conformes à l'identité visuelle ; noms lisibles par les lecteurs d'écran.
- [ ] CA5 : page d'exemple interne (non liée depuis le produit, absente en production) qui montre ces éléments en `fr` et `ar`, pour la revue et la recette.
- [ ] CA6 : police agrandie à 200 % : rien n'est coupé ni superposé sur la page d'exemple (test Playwright avec capture en format téléphone et ordinateur, `fr` et `ar`).
- [ ] CA7 : contrôle axe sans violation critique ou sérieuse ; navigation au clavier avec contour de focus visible.
- [ ] CA8 : tests automatiques ajoutés ; suite complète verte ; captures `fr` / `ar`, téléphone / ordinateur jointes à la PR et validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (seulement si l'identité visuelle validée en prévoit deux)
- [x] Thème A « Argile » seulement ; les trois thèmes et l'identité du produit au ticket 032-a (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : champ en erreur, bouton en cours d'envoi
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : libellés longs en arabe
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : lisible en plein jour sur téléphone
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent : polices et styles légers (pas de police téléchargée inutile)

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `common.language.fr` | à fixer par le PO — provisoire (maquette) : « Français » dans les deux langues | ☐ |
| `common.language.ar` | à fixer par le PO — provisoire (maquette) : « العربية » dans les deux langues | ☐ |
| `common.language.label` | à fixer par le PO — provisoire (maquette) : « Langue » / « اللغة » | ☐ |
| `common.error.generic` | à fixer par le PO — provisoire (maquette) : « Une erreur est survenue. Réessayez dans un instant. » / « حدث خطأ. أعيدوا المحاولة بعد قليل. » | ☐ |
| `common.loading` | à fixer par le PO — provisoire (maquette) : « Chargement… » / « جارٍ التحميل… » | ☐ |
| `common.saving` *(nouvelle, proposée par la maquette ; bouton en cours)* | à fixer par le PO — provisoire : « Enregistrement… » / « جارٍ الحفظ… » | ☐ |

Textes de la page d'exemple interne (espace `sampleElements`, jamais montrée aux utilisateurs) : repris de la maquette « Éléments de base » ; l'arabe de `sampleElements.intro`, `disabled`, `longLabel` et `info` a été écrit par le développeur. Non relus par le PO ni par un locuteur natif.

## Hors périmètre
- Anglais (plus tard si besoin, décision 13.5).
- Les écrans eux-mêmes (tickets suivants).

## Questions au porteur
Aucune (le système de thèmes est validé avec le designer).

## Décisions
- 2026-12-14, architecte : depuis la décision 19, l'« identité visuelle » devient trois thèmes au choix du professionnel et une identité du produit. Ce ticket pose la base avec le thème A seulement (thème par défaut) ; le ticket 032-a ajoute B, C et l'identité du produit (ADR 007).

## Réalisation (développeur, 14/12/2026)

Langue `fr` / `ar` posée par le serveur (`<html lang dir>`), retenue par cookie `NEXT_LOCALE`, proposée au premier passage selon `Accept-Language`, `fr` par défaut. Messages dans `packages/i18n`, un fichier JSON par écran et par langue. Jetons sémantiques dans `@theme` (sans `inline`), valeurs du thème A dans `styles/themes/clay.css` sous `[data-theme="clay"]`, couleurs communes (statuts, framboise) dans `styles/themes/common.css`. Police Cairo par `next/font` (servie par notre site, `preload: false`, `swap`, latin + arabe, 400 et 600 ; c'est une police variable : un seul fichier par alphabet). Éléments : bouton principal / secondaire (désactivé, en cours), champ avec étiquette, aide et erreur, message (information, réussite, erreur), lien de langue. Page d'exemple interne `/exemples/elements-de-base`.

### Fichiers modifiés
- `packages/i18n/src/locales.ts` (+ test) : langues, cookie, choix de la langue d'après le navigateur, sens d'écriture.
- `packages/i18n/src/messages/{fr,ar}/common.json`, `sampleElements.json`, `messages/index.ts`, `messages.test.ts` (CA2 : clés identiques dans les deux langues, chaque fichier déclaré, aucun texte vide) ; `packages/i18n/src/index.ts`, `tsconfig.json` (types Node pour les tests).
- `apps/web/next.config.ts` (plugin next-intl), `src/i18n/request.ts`, `src/i18n/return-path.ts` (+ test), `src/i18n/locale-alignment.test.ts` (langues identiques à `@rdv/domain`).
- `apps/web/src/app/langue/route.ts` (+ test) : lien de langue sans JavaScript (cookie puis retour à la page, adresse de retour limitée à notre site).
- `apps/web/src/app/layout.tsx` (langue, sens, police ; titre « Rendo »), `src/fonts.ts`, `src/app/globals.css`, `src/styles/themes/clay.css`, `common.css`.
- `apps/web/src/components/ui/` : `button.tsx`, `text-field.tsx`, `message.tsx`, `language-switcher.tsx`, `icons.tsx`.
- `apps/web/src/app/exemples/elements-de-base/page.tsx`, `src/sample-pages.ts` (+ test) : page visible seulement en développement ou avec `ENABLE_SAMPLE_PAGES=1`.
- `tests/logical-properties.test.ts` : refuse toute marge, retrait, bord ou position gauche / droite écrits en dur dans `apps/web/src` (avec contre-épreuve).
- `e2e/tests/elements-de-base.spec.ts`, `e2e/playwright.config.ts` (`ENABLE_SAMPLE_PAGES=1` pour le serveur de test).

### Comment tester
- `pnpm check` puis `E2E_PORT=3170 pnpm test:e2e` (70 réussis, 2 sautés : Tab dans Safari).
- `pnpm dev` puis ouvrir `http://localhost:3000/exemples/elements-de-base` ; cliquer « العربية » ; recharger : l'arabe reste.
- Captures (fr / ar, téléphone / ordinateur, Chromium / WebKit, police normale et 200 %) : `docs/captures/007/` du dépôt principal (ignoré par Git).

### Points d'attention pour la revue
- **Nom des jetons** : `--font-body` (ticket, ADR 007) au lieu de `--font-family` (`themes.md`, maquette) ; ajout de `--radius-button` et `--font-heading` proposés par la maquette (partie 12, décision laissée au chef de projet et à l'architecte). Dans `@theme`, les jetons valent `unset` : sans `data-theme`, pas de couleur par défaut cachée.
- **Hors périmètre laissé à 032-a** : palette Tailwind non vidée, pas de test « couleur en dur », `data-theme` posé en dur sur la page d'exemple (pas de composant `ThemeScope`), contrastes non testés automatiquement.
- **Toutes les pages deviennent rendues à la demande** (la mise en page lit le cookie de langue). La page de présentation statique (`/`, `/ar`, ticket 033) devra fixer sa langue par l'adresse.
- **Nouvelles adresses** `/langue` et `/exemples` : à ajouter aux mots refusés comme lien de professionnel (ticket 009).
- **Vérification des clés par TypeScript** non branchée : l'augmentation `AppConfig` de next-intl n'atteint pas `use-intl` (non visible depuis `apps/web` avec pnpm). La parité fr / ar est vérifiée par test. À voir avec l'architecte.
- Cookie de langue sans `Secure` (préférence sans risque ; WebKit refuse les cookies `Secure` sur http://localhost en test).
- `ENABLE_SAMPLE_PAGES` n'est pas dans `.env.example` (fichier non lisible par l'agent) : à ajouter si utile.
- Page d'accueil provisoire (« RDV Pro ») non touchée : remplacée aux tickets 008 / 033.
- Police à 200 % : le bouton « Enregistrement… » débordait à 412 px ; corrigé (marge intérieure qui se réduit sur petit écran, retour à la ligne permis).
- **Non vérifié sur appareil** (téléphone Android du porteur), ni au lecteur d'écran réel (TalkBack / VoiceOver), ni avec le mode sombre forcé du téléphone.

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
