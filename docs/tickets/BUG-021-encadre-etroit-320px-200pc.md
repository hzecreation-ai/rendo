# BUG-021 — C6 : à 320 px avec la police à 200 %, l'encadré d'erreur est si étroit que les mots se coupent au milieu

- **Statut** : à corriger
- **Gravité** : mineure (rien ne déborde et tout reste lisible, mais la lecture est hachée ; accessibilité de niveau « courant », cas extrême)
- **Trouvé le** : 19/12/2026, par la QA du ticket 027-f (signalé par le développeur, vu sur ses captures)
- **Tickets liés** : 027-a (écran C6, composant `Message`), 027-f (encadré 4g « après coup »), BUG-020 (même largeur extrême, champ du code)
- **Branche** : `fix/BUG-021-encadre-etroit-320px`

## Étapes pour reproduire
1. Allumer `CLIENT_ACCOUNT_VISIBLE`, ouvrir `/connexion` dans une fenêtre de 320 px de large, police à 200 %.
2. Demander un code ; au second temps, faire arriver un statut « failed » 131026 (e2e : `sendWhatsAppStatus`), ou appuyer sur « Recevoir un nouveau code » après un refus.
3. Regarder l'encadré 4g, en français et en arabe, et la phrase « Nous avons envoyé un code … au {numéro}. » au-dessus.

## Attendu
Le texte de l'encadré passe à la ligne entre les mots ; aucun mot n'est coupé ; la ponctuation reste collée à son mot.

## Obtenu
Captures du développeur (non versionnées) : `c6-{fr,ar}-320px-200pc-4g-sans-whatsapp.png`.
- La colonne de texte de l'encadré ne fait qu'environ 128 px (à 200 %, 1 rem = 32 px) : marges de la page `px-5` (2 × 40 px), marges de l'encadré `px-3.5` (2 × 28 px), trait de 4 px, icône (~1 em) et écart `gap-2.5` (20 px), tous en rem, donc doublés avec la police.
- Un mot plus large que cette colonne est coupé n'importe où par `[overflow-wrap:anywhere]`, posé sur le conteneur de la page (`connexion/page.tsx`) : « WhatsAp / p. » en français ; en arabe, « الإلكتروني / . » (le point final seul sur sa ligne), un mot par ligne.
- Le numéro rappelé au-dessus passe à la ligne entre deux groupes de chiffres (« +212 6 19 51 38 / .36 » en arabe, « … 69 / 09. » en français). C'est un passage à la ligne permis (espace entre les groupes) et l'ordre est juste de droite à gauche ; l'empêcher (`whitespace-nowrap`) ferait déborder la ligne à cette largeur (le numéro entier fait plus que la colonne), donc ce n'est **pas** la correction.

Le test e2e « 320 px, police à 200 % : l'encadré 4g ne déborde pas (fr et ar) » (`e2e/tests/numero-sans-whatsapp.spec.ts`) est vert : il mesure le débordement, pas la coupure des mots. Pas de test reproducteur désactivé : il faut d'abord que le designer fixe la règle (largeur minimale de la colonne de texte).

## Piste
Décision de disposition à prendre par le designer (composant commun `Message`, utilisé partout) :
- marges de l'encadré et de l'écran bornées en px sur petit écran (par ex. `px-[min(0.875rem,3vw)]`, même principe que la correction du BUG-020) ;
- ou icône au-dessus du texte quand l'encadré est étroit (requête de conteneur sur `Message`).
Test à écrire avec la correction : à 320 px et 200 %, la colonne de texte de l'encadré fait au moins la largeur du mot le plus long du message (aucune coupure dans un mot), fr et ar.

## Correction

## Tests

## Comment tester
- Test ciblé : `E2E_PORT=3841 pnpm --filter @rdv/e2e test:e2e numero-sans-whatsapp`
- Sur l'appareil de test : police du téléphone au maximum, C6, second temps, encadré 4g.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
