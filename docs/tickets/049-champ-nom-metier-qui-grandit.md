# Ticket 049 — Nom et métier : champ qui s'agrandit à 200 % (P2 et P11)

- **Statut** : en revue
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

## Revue + QA

## Recette PO

## PR
