# BUG-034 — En arabe, le point final passe du mauvais côté après un mot latin (« Confidentialité », « Notifications »)

- **Statut** : en revue
- **Gravité** : cosmétique (le texte reste compréhensible)
- **Taille** : S
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Trouvé le** : 24/12/2026, par la recette PO du ticket 027-x
- **Tickets liés** : 037 (page « Confidentialité »), 024 (écran « Notifications »), 027-x (constat ; défaut antérieur à ce ticket), 027-z (relecture de l'arabe, décision 55)
- **Branche** : `fix/BUG-034-ponctuation-arabe-et-numero-c3` (avec le BUG-035, un commit par bug)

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
Cause : l'expression qui repère les mots latins comptait le point parmi leurs caractères. Le point final entrait dans le `<bdi dir="ltr">` et s'affichait donc à droite du mot. Deux copies de cette règle.

- Une seule fonction, `isolateLatin` (`components/ui/isolated-latin.tsx`, à côté de `isolateName`), employée par les deux écrans. Un point n'est gardé dans le mot qu'entre deux caractères latins ou chiffres.
- Les deux copies sont retirées. « Confidentialité » accepte maintenant aussi un mot qui commence par un chiffre (« iPhone 16 »), comme « Notifications » ; aucun de ses textes n'est dans ce cas.
- Aucun texte changé, aucune clé ajoutée.

**Autres écrans** : 14 autres écrans mesurés en arabe à 320 px, police normale et à 200 % : pas le défaut. C6, C7, visio, page hors ligne et e-mails : relus dans le code, le point n'y est jamais isolé avec le mot.

**Vu en passant, pas corrigé** : en français, à 320 px et 200 %, le point d'un mot trop large pour la ligne passe seul à la ligne suivante : « professionnel. » deux fois dans « Confidentialité », « l'iPhone. » dans « Notifications » (WebKit). Autre cause (coupure d'un mot trop long), sans lien avec l'arabe.

## Tests
Plan : `docs/tests.md`, partie 7.80. Écrits d'abord et vus échouer en arabe sur les deux écrans, Chromium et WebKit ; test unitaire : 7 échecs sur 8 avec l'ancienne règle.

- Lint et types : verts. `@rdv/web` : 1456 sur 1456.
- e2e `ponctuation-arabe` : 28 sur 28 (Chromium et WebKit, téléphone et ordinateur, avec et sans compte client).
- `confidentialite`, `notifications`, `reserver-sans-compte` et `proposition-compte-client` en entier : 362 réussis, 54 sautés, aucun échec.

CA1 à CA5 : faits. CA6 : suite complète en CI ; captures à valider par le porteur. **Non vérifié sur appareil.**

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web test isolated-latin` ; `pnpm --filter @rdv/web build:e2e`, puis, depuis `e2e/`, `pnpm exec playwright test ponctuation-arabe`.
- Sur l'appareil de test : `/ar/confidentialite`, puis Réglages, « Notifications », en arabe.

## Fichiers modifiés
- `apps/web/src/components/ui/isolated-latin.tsx` et son test (nouveaux)
- `apps/web/src/privacy/privacy-page.tsx`, `apps/web/src/app/(app)/pro/(espace)/reglages/notifications/notifications-panel.tsx`
- `e2e/tests/ponctuation-arabe.spec.ts`, `e2e/tests/captures-bug034.spec.ts`, `e2e/tests/support/text-direction.ts` (nouveaux)
- `docs/tests.md`

## Revue + QA (JJ/MM/AAAA)
