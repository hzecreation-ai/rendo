# Ticket 045 — Message prérempli de « Votre lien » dans la langue du compte

- **Statut** : terminé — fusionné dans develop (18/12/2026, PR #77)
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
- Un message arabe dans une interface française s'affiche dans la police arabe du thème pour **Argile** (Cairo) et **Nuit et safran** (Readex Pro), que le navigateur télécharge à la demande ; seul **Encre** retombe sur la police arabe du système (IBM Plex Sans n'a pas de lettres arabes), comme le lien de langue. Note corrigée par le PO le 18/12/2026 d'après la mesure de la revue + QA (la première version disait, à tort, que la police arabe n'était chargée que sur les pages en arabe). Visible sur la capture `p4-interface-fr-compte-ar-ordinateur.png`.
- Non vérifié sur l'appareil de test (téléphone du porteur).

## Revue + QA (18/12/2026)

**Verdict : vert**. Le message prérempli suit la langue du compte sur les trois sorties (WhatsApp, message préparé, « Partager autrement ») ; le reste de P4 garde la langue de l'interface ; aucune régression sur P4 ni sur l'aperçu du lien.

### Suite complète
- `pnpm check` : vert (format, lint, types, build) ; tests : racine 71, i18n 161, domain 525, integrations 130, db 261, web 666, jobs 40 ; 0 échec.
- e2e liés (`E2E_PORT=3491`, `votre-lien` et `apercu-du-lien`, 4 projets) : 160 réussis, 11 sautés (sauts existants), 5 échecs WebKit par dépassement de temps (clic ou `evaluate` sans réponse sous charge, tests de copie refusée et « trois thèmes », non touchés par le ticket) ; rejoués seuls (`--workers=1`) : 8/8 réussis. Instabilité de charge, pas du ticket. Bloc du ticket rejoué après les contre-épreuves : 8/8.

### Critères d'acceptation
- CA1 : ✅ test « P4 : message dans la langue du compte » (`text` du lien `wa.me`, message préparé, `navigator.share` sur téléphone) ; lecture du code : un seul `shareMessage` alimente les trois.
- CA2 : ✅ même test (`html[lang]`, titre, phrase, « Copier le lien ») et captures.
- CA3 : ✅ même test, interface ar / compte fr et l'inverse, `og:locale` de l'aperçu dans la langue du compte.

### Conditions de vérification
- Encodage du lien WhatsApp (sonde QA, compte ar, 3 thèmes) : `https://wa.me/?text=%D9%85%D8%B1…%20…%3A%20http%3A%2F%2Flocalhost%3A3491%2F…` ; arabe en UTF-8, espaces en `%20`, aucun `+`, lien entier encodé ; décodé, il redonne exactement le message. ✅
- Sens d'écriture : ✅ `bdi lang dir` (rtl pour l'arabe, ltr pour le français), lien en `bdi dir="ltr"`, guillemets de l'interface (captures avant/après relues).
- Trois thèmes, police 200 %, 320 px, axe, clavier, hors ligne : couverts par les tests P4 existants, tous verts (WebKit après rejeu).

### Revue de code
Bloquant :
- (aucun)
Important :
- (aucun)
Mineur :
- Ticket, « Points d'attention » : « la police arabe du thème n'est chargée que sur les pages en arabe » est inexact pour deux thèmes. Mesuré (Chromium, `CSS.getPlatformFontsForNode`) pour un message arabe dans une interface française : **Argile → Cairo**, **Nuit et safran → Readex Pro** (les familles déclarent leur plage arabe, le navigateur la télécharge à la demande) ; seul **Encre** retombe sur la police du système (Arial ici, en pratique Segoe UI sous Windows, Noto sous Android), car IBM Plex Sans n'a pas de lettres arabes. Avis QA : acceptable pour ce ticket (texte court, lisible, même règle que le lien de langue) ; si le designer veut l'harmoniser, une règle `[data-theme="ink"] [lang="ar"] { font-family: var(--font-plex-arabic), … }` suffirait (sur le modèle de `brand.css`). Pas de bug ouvert.
- Interface ar / compte fr sur téléphone : le message français, plus long qu'une ligne, se coupe dans un paragraphe de droite à gauche ; la première ligne se lit « … ici : » collé au guillemet ouvrant. C'est le comportement normal de l'isolement bidirectionnel, sans perte d'information.

### Petites corrections faites par la QA (commit séparé)
- (aucune)

### Tests ajoutés par la QA
- Aucun test versionné ; sonde temporaire (encodage `wa.me` et police, 3 thèmes), retirée. Cas notés dans `docs/tests.md`, partie 7.35.

### Contre-épreuves
- `page.tsx` : message traduit dans la langue de l'interface (`getTranslations("proLink")`) → les 8 cas du bloc 045 échouent (« Expected: مرحبًا… / Received: Bonjour… » et l'inverse) ; annulée, `git diff` vide.
- `link-share.tsx` : `lang` et `dir` retirés du `bdi` → échec sur `toHaveAttribute("lang", …)` ; annulée, `git diff` vide, site reconstruit.

### Non vérifié
- Non vérifié sur l'appareil de test (téléphone du porteur) ; ouverture réelle de WhatsApp et rendu du message dans la conversation.
- Arabe non relu par un locuteur natif (texte inchangé, déjà validé au ticket 011).

## Recette PO
**18/12/2026 — accepté.** Recette **sur dossier** (fiche, revue + QA, captures avant / après téléphone et ordinateur relues) ; non vérifié sur l'appareil de test.

- Réserve R1 de la recette du 020 levée : le message envoyé aux clients (WhatsApp, message préparé, « Partager autrement ») suit la langue du compte, comme l'aperçu du lien ; le reste de P4 suit la langue de l'interface. C'est le bon choix métier : le professionnel écrit à ses clients dans la langue qu'il a choisie pour eux, pas dans celle de son navigateur du moment.
- Aucun texte nouveau ; `proLink.shareMessage` inchangé (fr et ar validés au 011). Guillemets de l'interface autour du message : correct.
- Captures : message arabe de droite à gauche dans l'interface française, message français de gauche à droite dans l'interface arabe, lien lisible. Sur téléphone (interface ar, compte fr), le message coupé sur deux lignes place les guillemets de façon peu naturelle (« ici :» puis «http… ») : sans perte d'information, et le texte réellement envoyé est exact. Accepté tel quel.
- Note inexacte sur la police arabe corrigée dans « Points d'attention » (vraie pour Encre seulement).
- **Police arabe d'Encre : pas de ticket de suite pour l'instant.** Le cas est étroit (thème Encre + compte en arabe + interface en français, ou lien de langue), la police du système (Segoe UI, Noto) reste nette et lisible, et rien n'est faux pour le client, qui reçoit le message dans WhatsApp avec sa propre police. Si le designer reprend Encre, ou si un professionnel du pilote le remarque, ticket XS « Encre : police arabe du thème hors des pages en arabe » : règle `[data-theme="ink"] [lang="ar"]` vers la police arabe d'Encre, sur le modèle de `brand.css` ; CA : message préparé et lien de langue en arabe dans la police arabe d'Encre, interface française ; aucune autre page changée ; captures ordinateur et téléphone. Le même ticket pourrait mettre le message préparé sur sa propre ligne sous « Message préparé : » pour régler la coupure des guillemets sur téléphone.

## PR
<!-- À remplir. -->
