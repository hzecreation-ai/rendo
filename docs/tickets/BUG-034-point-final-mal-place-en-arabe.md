# BUG-034 — En arabe, le point final passe du mauvais côté après un mot latin (« Confidentialité », « Notifications »)

- **Statut** : à corriger
- **Gravité** : cosmétique (le texte reste compréhensible)
- **Taille** : S
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Trouvé le** : 24/12/2026, par la recette PO du ticket 027-x
- **Tickets liés** : 037 (page « Confidentialité »), 024 (écran « Notifications »), 027-x (constat ; défaut antérieur à ce ticket), 027-z (relecture de l'arabe, décision 55)
- **Branche** : `fix/BUG-034-point-final-mal-place-en-arabe`

À faire après la fusion du 027-x, qui modifie `privacy-page.tsx`. À corriger de préférence avant la relecture de l'arabe (décision 55), pour que la personne ne le relève pas partout. Ne bloque aucune fusion.

## Étapes pour reproduire
1. Ouvrir `/ar/confidentialite`.
2. Lire, dans « ما لا نحتفظ به », les deux lignes qui finissent par « Rendo. ».

## Attendu
Le point termine la phrase : il est à **gauche** du mot latin, puisque l'arabe se lit de droite à gauche.

## Obtenu
Le point est à **droite** de « Rendo », entre ce mot et le reste de la phrase. Vu sur les captures du 027-x ; non reproduit sur l'appareil.

## Piste
L'expression `LATIN_RUN` accepte le point parmi les caractères du mot latin. Le point final entre donc dans le `<bdi dir="ltr">` avec le mot. Elle existe en deux copies :

| Écran | Fichier | Textes touchés |
|---|---|---|
| « Confidentialité » | `apps/web/src/privacy/privacy-page.tsx` | `section.data.never.2` et `.3` (« Rendo. ») ; `section.data.client.account` (« Google. »), seulement avec `CLIENT_ACCOUNT_VISIBLE` |
| « Notifications » (Réglages) | `apps/web/src/app/(app)/pro/(espace)/reglages/notifications/notifications-panel.tsx` | `iPhone.` (première étape du blocage sur iPhone), `unsupported.text` (« Rendo. »), `unsupported.how` (« Safari. ») dans `proSettings.json` ; lu dans le code, pas vu à l'écran |

Autres écrans arabes, lecture de code : pas le même défaut. `offline-page.ts` et `isolated-name.tsx` n'isolent pas le point ; l'adresse `cndp.ma` est isolée à part ; les autres phrases arabes finissant par un mot latin (`video.json`) ne passent pas par `LATIN_RUN`.

Correction proposée : n'accepter le point qu'**entre** deux caractères latins (« cndp.ma »), jamais à la fin, et garder une seule fonction partagée au lieu de deux copies (par exemple dans `components/ui/`). La copie de « Notifications » accepte aussi un mot qui commence par un chiffre après une espace (« iPhone 16 ») : garder ce cas. Aucun texte à changer.

## Critères d'acceptation
- [ ] CA1 : en arabe, « … Rendo. », « … Google. », « … iPhone. » et « … Safari. » : le point est hors du `<bdi>`, juste après lui.
- [ ] CA2 : un point intérieur reste dans le mot (« cndp.ma ») ; une suite de mots latins, avec ou sans chiffre, reste d'un seul tenant (« iPhone 16 »).
- [ ] CA3 : le texte lu (`textContent`) est identique à celui des fichiers de traduction ; rien ne change en français.
- [ ] CA4 : une seule définition de cette règle, employée par les deux écrans.
- [ ] CA5 : dans le navigateur, sur `/ar/confidentialite`, le point de `section.data.never.2` est affiché à gauche de « Rendo ».
- [ ] CA6 : `pnpm check` et `pnpm test:e2e` verts ; captures arabes avant/après des deux écrans validées par le porteur.

Test à écrire d'abord et à voir échouer : test unitaire du CA1 sur une phrase qui finit par « Rendo. ».

## Correction

## Tests

## Comment tester
- Test ciblé :
- Sur l'appareil de test : `/ar/confidentialite`, puis Réglages, « Notifications », en arabe.

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
