# Ticket 045 — Message prérempli de « Votre lien » dans la langue du compte

- **Statut** : en revue
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 020 (fusionné)
- **Besoins** : PRO-2
- **Recette PO** : requise
- **Branche** : `fix/045-message-prerempli-langue-du-compte`

## Besoin (porteur)
Réserve R1 de la recette PO du ticket 020 (18/12/2026). Le message que le professionnel envoie à ses clients depuis P4 doit suivre la langue choisie sur son compte (`Professional.locale`), comme l'aperçu du lien. Aujourd'hui il suit la langue de l'interface (cookie) : un professionnel qui a changé de langue sur la page de connexion, ou qui utilise un autre navigateur, peut voir un aperçu en français et un message en arabe.

## Objectif
Le message prérempli de P4 est toujours écrit dans la langue du compte, quelle que soit la langue de l'interface.

## Critères d'acceptation
- CA1 : le message prérempli de P4 (bouton WhatsApp et texte à copier) est écrit dans `Professional.locale`, quelle que soit la langue de l'interface.
- CA2 : l'interface de P4 reste dans la langue de l'interface.
- CA3 : test e2e : interface en arabe, compte en français → message en français, aperçu en français ; et l'inverse.

Aucun texte nouveau. Pas de question au porteur.

## Réalisation
Fait le 2026-12-18.

**Ce qui a été fait**
- P4 lit la langue du compte (`Professional.locale`) avec le lien et traduit `proLink.shareMessage` dans cette langue (`getTranslations({ locale, namespace })`). Le même texte part dans « Partager sur WhatsApp », s'affiche dans « Message préparé » et part dans « Partager autrement » (CA1). Le reste de l'écran garde la langue de l'interface (CA2). Aucune clé nouvelle.
- Le message préparé affiché est isolé dans sa langue et son sens d'écriture (`<bdi lang dir>`) : un message arabe dans une interface française s'écrit de droite à gauche, et inversement. Les guillemets restent ceux de la langue de l'interface. Le lien reste écrit de gauche à droite.

**Fichiers**
- `apps/web/src/app/(app)/pro/(espace)/lien/page.tsx` : langue du compte lue, message traduit dans cette langue.
- `apps/web/src/app/(app)/pro/(espace)/lien/link-share.tsx` : propriété `shareMessageLocale`, message préparé isolé.
- `e2e/tests/helpers/database.ts` : `createProfessionalProfile` accepte la langue du compte (par défaut `fr`, rien ne change pour les autres tests).
- `e2e/tests/votre-lien.spec.ts` : `openLink` accepte `accountLocale` (par défaut la langue de l'interface) ; nouveau bloc « message dans la langue du compte » (CA3) : interface ar / compte fr et l'inverse, écran dans la langue de l'interface, lien WhatsApp, message préparé (`lang`, `dir`), « Partager autrement » sur téléphone, `og:locale` de l'aperçu du lien dans la langue du compte.
- `e2e/tests/captures-045.spec.ts` : captures sur demande (`CAPTURES_DIR`).

**Comment tester**
- `pnpm check` puis, depuis `e2e/`, `pnpm exec playwright test votre-lien apercu-du-lien` (site construit par `pnpm --filter @rdv/web build:e2e`).
- À la main : compte en français, cookie de langue en arabe (lien de langue de la page de connexion), ouvrir « Votre lien » : écran en arabe, message en français.
- Captures avant / après (hors dépôt) : `docs/captures/045/avant/` et `docs/captures/045/apres/`, téléphone et ordinateur, interface ar / compte fr et interface fr / compte ar.

**Résultats** : `pnpm check` vert (tests : web 666, db 261, domain 525, i18n 161, integrations 130, jobs 40, racine 71) ; e2e `votre-lien` et `apercu-du-lien` : 165 réussis, 11 sautés (sauts déjà existants : clavier et barre du bas selon l'appareil), 0 échec.

**Points d'attention pour la revue**
- Un message arabe dans une interface française s'affiche dans la police de secours du système (la police arabe du thème n'est chargée que sur les pages en arabe) : même règle que le lien de langue. Visible sur la capture `p4-interface-fr-compte-ar-ordinateur.png`.
- Non vérifié sur l'appareil de test (téléphone du porteur).

## Revue + QA
<!-- À remplir par l'agent qa. -->

## Recette PO
<!-- À remplir par le product-owner. -->

## PR
<!-- À remplir. -->
