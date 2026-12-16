# BUG-003 — Un numéro collé avec des marques de direction invisibles est refusé (C2, et P2 du professionnel)

- **Statut** : à corriger
- **Gravité** : mineure (gêne réelle pour un client sur téléphone en arabe qui colle son numéro ; contournement : le taper)
- **Trouvé le** : 16/12/2026, par QA du ticket 015 (revue + QA)
- **Tickets liés** : 015 (numéro du client, C2), 009 (numéro du professionnel, P2 : même nettoyage `cleanPhoneInput`)
- **Branche** : `fix/BUG-003-numero-colle-marques-de-direction`

## Étapes pour reproduire
1. Sur C2, coller dans « Votre numéro WhatsApp » un numéro copié depuis la fiche d'un contact WhatsApp ou depuis les contacts d'un téléphone réglé en arabe (le texte copié contient souvent des marques de direction invisibles, par exemple `U+202A … U+202C` ou `U+200E`).
2. Appuyer sur « Réserver ».

## Attendu
Le numéro est accepté (`+212612345678`) : ces marques ne se voient pas et ne changent rien au numéro.

## Obtenu
`booking.error.invalidPhone` (« Vérifiez ce numéro… ») alors que le numéro affiché est juste. Lecture de code et essai par test unitaire (`parseClientPhone("‪+212 6 12 34 56 78‬")` → `{ ok: false }`) ; non reproduit sur l'appareil.

## Piste
`cleanPhoneInput` (`packages/domain/src/professional/phone-input.ts`) retire espaces, points, tirets et parenthèses, mais pas les marques de direction Unicode (`U+200E`, `U+200F`, `U+202A` à `U+202E`, `U+2066` à `U+2069`). Les ajouter aux caractères retirés (une ligne). Le numéro du professionnel (P2, ticket 009) en profite aussi.

## Correction

## Tests
Test reproducteur désactivé : `packages/domain/src/booking/client-details.test.ts`, « BUG-003 : marques de direction invisibles autour d'un numéro collé : ignorées » (`it.skip`). Rouge si on le réactive (vérifié le 16/12/2026) ; à réactiver avec la correction, et à compléter par un cas dans `pro-mobile.test.ts`.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/domain test client-details.test.ts`
- Sur l'appareil de test : copier son numéro depuis WhatsApp (téléphone en arabe), le coller sur C2, réserver.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
