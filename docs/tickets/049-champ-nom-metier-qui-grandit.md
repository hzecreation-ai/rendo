# Ticket 049 — Nom et métier : champ qui s'agrandit à 200 % (P2 et P11)

- **Statut** : terminé — fusionné dans develop (18/12/2026, PR #82)
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 034 (fusionné)
- **Besoins** : accessibilité « courant »
- **Recette PO** : requise
- **Branche** : `fix/049-champ-nom-metier-qui-grandit`

## Besoin (porteur)
Réserve de la recette PO du ticket 034 (18/12/2026) : à 320 px et police à 200 %, le nom long défile dans son champ (on ne voit que « Professionne… »), ce qui gêne pour repérer une faute de frappe. P2 et P11 partagent le même composant : à corriger ensemble.

## Objectif
Le nom et le métier se lisent en entier dans leur champ, même avec une police très agrandie.

## Critères d'acceptation
- CA1 : à 320 px et police à 200 %, fr et ar, un nom de 60 caractères et un métier de 80 caractères se lisent **en entier** dans leur champ (le champ passe à la ligne et grandit), sans défilement de côté de la page.
- CA2 : la touche Entrée **n'ajoute pas** de retour à la ligne : elle envoie le formulaire, comme aujourd'hui ; un retour à la ligne collé est remplacé par une espace.
- CA3 : mêmes règles qu'aujourd'hui (2 à 60 / 0 à 80, espaces retirés, `dir="auto"`, compteur, erreurs, `aria-describedby`) ; un seul composant pour P2 et P11.
- CA4 : à taille normale, rendu inchangé (une ligne) ; axe sans violation sérieuse dans les trois thèmes ; captures 320 px / 200 % fr et ar avant et après.

## Réalisation
Fait le 2026-12-18 par le développeur.

**Ce qui a été fait**
- Nouveau champ `WrappingTextField` : une zone de texte (`<textarea rows="1">`) qui se comporte comme un champ d'une ligne et **grandit** quand le texte ne tient pas (CSS `field-sizing: content` ; petit script de repli pour les navigateurs qui ne l'ont pas). Utilisé pour le nom et le métier de **P2 et P11** (un seul composant, CA3).
- Entrée envoie le formulaire (`requestSubmit`, donc mêmes vérifications avant l'envoi) et n'ajoute jamais de retour à la ligne ; un retour à la ligne collé devient une espace, curseur gardé à sa place (CA2). `aria-multiline="false"` : le lecteur d'écran annonce un champ de texte simple.
- Mêmes règles qu'avant : `maxLength` 60 / 80, `dir="auto"`, compteur, erreurs, `aria-describedby` (erreur, aide, compteur), `aria-invalid`, focus sur le premier champ en erreur, champs non pilotés. Le serveur normalisait déjà les retours à la ligne (`normalizeProfileText`) : rien à changer côté serveur.
- Taille normale : une ligne centrée dans les 52 px, même hauteur que le champ du numéro (CA4).
- `TextField` : étiquette, erreur, aide et compteur sortis dans un cadre commun `FieldFrame` (+ `describedByFor`, `FIELD_CONTROL_CLASS_NAME`), partagé par les deux champs ; rendu de `TextField` inchangé.

**Fichiers**
- `apps/web/src/components/ui/wrapping-text-field.tsx` (nouveau), `single-line.ts` et `single-line.test.ts` (nouveaux), `text-field.tsx`
- `apps/web/src/app/(app)/pro/(espace)/profil/profile-form.tsx`, `.../reglages/compte/account-form.tsx`
- `e2e/tests/votre-profil.spec.ts`, `e2e/tests/votre-compte.spec.ts`, `e2e/tests/helpers/wrapping-field.ts` (nouveau), `e2e/tests/captures-049.spec.ts` (nouveau)

**Tests**
- Unitaires : `toSingleLine` et position du curseur (7 cas).
- Bout en bout, P2 et P11 : 320 px / 200 %, fr et ar, nom de 60 et métier de 80 caractères affichés en entier (plusieurs lignes, rien de caché dans le champ, pas de défilement de côté) ; taille normale sur une ligne et 52 px ; Entrée dans le nom enregistre ; retour à la ligne collé remplacé par une espace puis enregistré (P11). Les tests axe existants (trois thèmes, fr et ar) passent.
- `pnpm check` vert (1 900 tests unitaires et d'intégration) ; e2e liés (`votre-profil`, `votre-compte`, `elements-de-base`, `pro-connexion`, `captures-049`) sur les quatre projets Chromium et WebKit : 402 réussis, 60 sautés (sautés prévus : téléphone/ordinateur, captures).

**Comment tester**
- `CAPTURES_DIR=../docs/captures/049/apres pnpm exec playwright test captures-049 --project=chromium-phone --project=chromium-desktop` depuis `e2e/` (site construit). Captures avant/après dans `docs/captures/049/avant` et `apres` (non versionnées).
- À la main : P11 ou P2, téléphone, police agrandie : taper un nom long, il passe à la ligne ; Entrée enregistre.

**Points d'attention pour la revue**
- WebKit de Playwright tape « Entrée » pour chaque retour à la ligne de `keyboard.insertText` : le test du collage utilise donc `fill` (valeur posée d'un coup, comme un vrai collage).
- Sans JavaScript, Entrée ajoute un retour à la ligne dans le champ (le serveur le remplace par une espace) ; l'envoi se fait par le bouton.
- **Non vérifié sur appareil** (téléphone Android du porteur) ni sur un vrai Safari d'iPhone.

## Revue + QA (18/12/2026)

**Verdict : vert**. Le nom et le métier passent à la ligne et se lisent en entier à 320 px / 200 %, fr et ar, sur P2 et P11 ; Entrée envoie toujours ; `TextField` n'a pas régressé.

### Suite complète
- `pnpm check` : vert (format, lint, types, build) ; 1 900 tests unitaires et d'intégration, 0 échec (racine 71, i18n 165, domain 529, integrations 130, db 269, web 696, jobs 40).
- e2e liés (`E2E_PORT=3561`) : `votre-profil`, `votre-compte`, `elements-de-base`, `pro-connexion`, `reserver-sans-compte` sur les 4 projets : Chromium 267 réussis / 13 sautés, WebKit 230 réussis / 50 sautés (sautés prévus : téléphone/ordinateur, vues coupées) ; blocs « 049 » refaits après les tests ajoutés : 36 réussis, 8 sautés, 0 échec.

### Critères d'acceptation
- CA1 : ✅ e2e P2 et P11, 320 px, police 200 %, fr et ar, Chromium et WebKit téléphone (plusieurs lignes, rien de caché, pas de défilement de côté) ; captures `apres/*-320px-200pc.png` relues (texte entier, arabe de droite à gauche) contre `avant` (« Cabinet Atlas d… »).
- CA2 : ✅ Entrée envoie (P2 et P11) ; ajouté par la QA : Entrée et Maj+Entrée avec un nom trop court n'ajoutent rien et ne partent pas ; collage : unitaires (`\r\n`, `\n`, `\r`, U+2028, U+2029, curseur) + e2e P11.
- CA3 : ✅ un seul composant `WrappingTextField` pour P2 et P11 ; `maxLength` 60 / 80, `dir="auto"`, compteur, erreurs, `aria-invalid`, `aria-describedby` (erreur, aide, compteur, même ordre qu'avant via `describedByFor`) ; normalisation du serveur inchangée (`normalizeProfileText`).
- CA4 : ✅ une ligne, 52 px, même hauteur que le numéro ; axe sans violation bloquante dans les 3 thèmes × fr/ar (tests existants verts) ; captures avant/après fr et ar, téléphone, ordinateur et 320 px / 200 %.

### Conditions de vérification
- Trois thèmes : ✅ (axe) ; police 200 % : ✅ ; 320 px : ✅ ; arabe RTL : ✅ ; sans JavaScript : ✅ (test ajouté : un retour à la ligne tapé est enregistré comme une espace) ; hors ligne et envoi en cours : ✅ par lecture (`requestSubmit` passe par `handleSubmit`, qui bloque déjà hors ligne et pendant l'envoi) ; état d'erreur : ✅.
- Accessibilité : Chromium expose le champ comme `textbox`, `multiline: false`, nom = étiquette, description = aide (arbre d'accessibilité lu par CDP) ; l'instantané ARIA est celui d'un champ d'une ligne dans Chromium et WebKit. Pas de gêne attendue pour le lecteur d'écran.
- Repli sans `field-sizing` (vérifié à la main, `CSS.supports` forcé à faux, Chromium et WebKit) : 52 px au départ, 2 lignes au nom long, 5 lignes à 320 px / 200 %, rien de caché, retour à une ligne quand le texte raccourcit. Chromium et WebKit de Playwright ont `field-sizing` : le repli n'est pas couvert par les e2e.

### Revue de code
Bloquant :
- (aucun)

Important :
- (aucun)

Mineur :
- `wrapping-text-field.tsx` (repli) : le `ResizeObserver` ne réajuste la hauteur que si la **largeur** change ; si seule la police change pendant que la page est ouverte, le texte peut rester coupé jusqu'à la frappe suivante. Ne touche que les navigateurs sans `field-sizing`.
- `wrapping-text-field.tsx`, commentaire « Sans JavaScript, le champ reste utilisable (il défile vers le bas) » : avec `overflow-hidden` et sans `field-sizing` (vieux navigateur sans script), les lignes suivantes sont cachées (le champ suit le curseur, sans barre de défilement). Cas marginal.
- Les tests « Entrée … sans retour à la ligne » de P2 et P11 ne prouvent que l'envoi (le serveur retire de toute façon les retours à la ligne) : complétés par le test QA avec un nom trop court, où la valeur reste « N ».
- `TextField` : mêmes classes qu'avant (`py-2` sorti de `FIELD_CONTROL_CLASS_NAME`), même ordre d'`aria-describedby` ; P1, C2 et « Éléments de base » verts.

### Petites corrections faites par la QA (commit séparé)
- (aucune)

### Tests ajoutés par la QA
- `votre-compte.spec.ts` « Entrée avec un nom trop court : rien ne part, l'erreur est reliée au champ, aucun retour à la ligne » : erreur visible, URL inchangée, valeur « N », focus, `aria-invalid`, description accessible = erreur ; Maj+Entrée n'ajoute rien ; base intacte.
- `votre-compte.spec.ts` « sans JavaScript, un retour à la ligne tapé dans le nom est enregistré comme une espace ».

### Contre-épreuves
- Mutation temporaire de `wrapping-text-field.tsx` (`requestSubmit` retiré, remplacement des retours à la ligne neutralisé, `[field-sizing:content]` et repli retirés), site reconstruit : 8 échecs sur les blocs « 049 » (Chromium téléphone) : les 4 tests 320 px / 200 % (P2 et P11, fr et ar), les 2 « Entrée envoie », le test QA « nom trop court », le collage. Mutation annulée, `git diff` du composant vide, site reconstruit et blocs refaits verts.

### Non vérifié
- **Non vérifié sur appareil** (téléphone Android du porteur, police système agrandie) ni sur un vrai Safari d'iPhone.
- Lecteur d'écran réel (TalkBack, VoiceOver, NVDA) : seule l'exposition de Chromium (`multiline: false`) est vérifiée.
- Clavier avec composition (IME, suggestions du clavier arabe sur Android) : la garde `isComposing` est lue, pas essayée.

## Recette PO

18/12/2026, **sur dossier** (fiche, captures `docs/captures/049/avant` et `apres`, validées par le porteur). **Non vérifié sur l'appareil de test** (téléphone Android du porteur, police système agrandie) ni sur un vrai Safari d'iPhone.

**Verdict : accepté.**

- La réserve du 034 est levée : à 320 px et police à 200 %, le nom de 60 caractères (« Cabinet Atlas de traduction juridique et assermentée, Rabat. ») et le métier de 80 caractères se lisent en entier, en français comme en arabe (lecture de droite à gauche correcte), sur P2 et P11. Avant : « Cabinet Atlas d… », « Traductrice ass… ». Le professionnel peut maintenant repérer une faute de frappe avant d'enregistrer, ce qui compte puisque ce nom part dans les rappels WhatsApp de ses clients.
- Sur ordinateur, rendu sobre : le nom tient sur une ligne, le métier long passe proprement à la ligne. Aucun texte visible nouveau ni modifié : pas de clé à fixer.
- Entrée enregistre toujours (habitude d'un champ d'une ligne gardée) ; un retour à la ligne collé devient une espace : le nom reste sur une ligne dans les rappels.
- Les 3 points mineurs de la revue (repli des vieux navigateurs, commentaire, portée d'un test) ne touchent pas l'usage réel visé (Chrome Android, Safari, navigateurs d'ordinateur récents) : pas de ticket de réserve.
- À l'essai sur le téléphone du porteur, quand il aura lieu : police système agrandie, taper un nom long sur P11 avec le clavier arabe (suggestions du clavier) et vérifier qu'Entrée enregistre sans ajouter de ligne.

## PR
