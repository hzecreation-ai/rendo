# BUG-028 — Test e2e instable : analyse axe lancée avant que le titre de la page ne soit posé (« document-title », WebKit, CI)

- **Statut** : en revue
- **Gravité** : mineure (test instable ; rien de faux dans le produit à ce stade de l'analyse)
- **Trouvé le** : 23/12/2026, par le chef de projet (CI de la PR #114, ticket 027-g)
- **Tickets liés** : 027-g (vu sur sa PR #114), 027-e (`ajouter-adresse.spec.ts`), 007 et 032-a (aide `blockingAxeViolations`), BUG-025 (autre correction dans le même fichier, vers la ligne 278 : non touchée ici)
- **Branche** : `fix/BUG-028-e2e-axe-titre-pas-encore-pose`

## Étapes pour reproduire
1. CI, run 51423273692 (PR #114, commit 15e481a), 1er essai, `e2e partie 4/4` : `ajouter-adresse.spec.ts:84` « CA1 à CA4 : ligne secondaire, adresse, code faux puis bon, retour à C7 avec le message, ligne retirée », projet `webkit-phone-views-off`. Vert à la relance (2e essai du même run) et sur les autres projets du même essai.
2. L'échec porte sur la troisième analyse axe du test (ligne 138), juste après le retour à C7 (`/mes-rendez-vous?fait=adresse`) par la redirection de l'action serveur, donc par une navigation côté client.

## Attendu
L'analyse axe se fait sur la page complète, titre compris.

## Obtenu
```
-   []
+   [
+     "document-title : html",
+   ]
  > 138 |     expect(await blockingAxeViolations(page)).toEqual([]);
```
Le contenu de C7 était déjà affiché (message vert focalisé, adresse, lignes vérifiées juste avant), mais le document n'avait pas encore de `<title>`.

## Piste
Confirmé en local par une sonde temporaire (journal de `document.title` à chaque mutation du document, WebKit téléphone) : après « Continuer », on voit l'état `"" | /mes-rendez-vous?fait=adresse | h1 « Vos rendez-vous »` (contenu de C7 affiché, aucun titre), puis `"Mes rendez-vous · Rendo"`. Même état juste après la connexion du client (`signInAsClient`, redirection vers `/mes-rendez-vous`). Une navigation par simple lien (C7 → sous-écran → C7) ne le montre pas. Le titre arrive toujours : **pas de défaut produit**, seulement un instant de transition.

`generateMetadata` de C7 est asynchrone : avec Next 16, les métadonnées sont envoyées en flux après le contenu. Pendant une navigation côté client, l'ancien `<title>` part avec l'ancienne page et le nouveau n'arrive qu'à la résolution des métadonnées : un court instant sans titre. L'aide `blockingAxeViolations` analyse aussitôt.

## Correction
Test seulement, aucun changement du produit, aucune règle axe désactivée.
- `e2e/tests/support/page-checks.ts` : `blockingAxeViolations` attend d'abord que `document.title` soit non vide (`page.waitForFunction`, relevé toutes les 50 ms, 5 s au plus). Au-delà du délai, l'analyse se fait quand même : un titre vraiment absent reste signalé par « document-title ». Seule l'erreur de délai est avalée ; toute autre erreur remonte.
- `e2e/tests/helpers/pro-login.ts` : sa copie de `blockingAxeViolations` (identique, sans attente) est remplacée par une réexportation de celle de `support/page-checks.ts`. Les deux chemins d'import restent valables ; aucune spec n'est modifiée.
- Portée : ce sont les deux seuls endroits du dépôt qui lancent axe (`new AxeBuilder`) ; les 34 specs qui appellent `blockingAxeViolations` (12 par `helpers/pro-login`, 22 par `support/page-checks`) en profitent, notamment celles qui analysent juste après une connexion ou une action serveur qui redirige.
- `ajouter-adresse.spec.ts` n'est pas touché (correction BUG-025 vers la ligne 278 laissée à sa branche).

## Tests
- **Rouge avant, vert après** (sonde temporaire `e2e/tests/sonde-bug-028.spec.ts`, supprimée, jamais committée) : sur C7 après connexion, `<title>` retiré puis remis 2 s plus tard (l'état vu en CI, allongé) ; l'ancienne aide (analyse immédiate) renvoie `["document-title : html"]`, la nouvelle (`support/page-checks`) et la réexportation (`helpers/pro-login`) renvoient `[]`. Titre retiré pour de bon : la nouvelle aide renvoie toujours `["document-title : html"]` (règle intacte). Plus le parcours réel CA1 à CA4 avec journal des titres. 36/36 sur `webkit-phone-views-off`, `webkit-desktop-views-off`, `chromium-phone-views-off` (× 4).
- `ajouter-adresse.spec.ts:84` sur `webkit-phone-views-off`, `--repeat-each=15` : 15/15 une fois à 15 workers et une fois à 3 workers. Deux autres essais à 15 workers, pendant que d'autres agents testaient sur le poste (une soixantaine de processus node) : 7 puis 12 échecs, ceux qui sont détaillés tous par délai de 30 s du test (`page.goto`, `click`, lignes 126 à 144), aucun sur axe ni sur le titre : charge du poste.
- Non-régression, 4 projets (`webkit-phone`, `webkit-phone-views-off`, `chromium-desktop`, `chromium-desktop-views-off`), 4 workers : `ajouter-adresse`, `mes-rendez-vous`, `compte-client-email`, `adresse-inconnue` (aide `support/page-checks`), `vos-clients`, `agenda-semaine`, `connexion-google` (aide réexportée par `helpers/pro-login`) : 181 réussis, 23 sautés (prévus), 12 échecs, tous WebKit et tous par délai de 30 s sous la même charge ; rejoués seuls (`--last-failed --workers=2`) : 12/12 verts.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck` : verts.
- Non fait : suite complète (`pnpm check`, `pnpm test:e2e` entier), laissée à la CI de la PR.

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web build:e2e`, puis `E2E_SKIP_BUILD=1 E2E_PORT=3283 pnpm test:e2e ajouter-adresse.spec.ts:84 --project=webkit-phone-views-off --repeat-each=15 --workers=3`, puis la CI de la PR.
- Sur l'appareil de test : sans objet (test seulement).

## Fichiers modifiés
- `e2e/tests/support/page-checks.ts`
- `e2e/tests/helpers/pro-login.ts`
- `docs/tickets/BUG-028-e2e-axe-titre-pas-encore-pose.md`

## Revue + QA (JJ/MM/AAAA)
