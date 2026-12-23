# BUG-028 — Test e2e instable : analyse axe lancée avant que le titre de la page ne soit posé (« document-title », WebKit, CI)

- **Statut** : en cours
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
`generateMetadata` de C7 est asynchrone : avec Next 16, les métadonnées sont envoyées en flux après le contenu. Pendant une navigation côté client, l'ancien `<title>` part avec l'ancienne page et le nouveau n'arrive qu'à la résolution des métadonnées : un court instant sans titre. L'aide `blockingAxeViolations` analyse aussitôt.

## Correction

## Tests

## Comment tester
- Test ciblé :
- Sur l'appareil de test : sans objet (test seulement).

## Fichiers modifiés

## Revue + QA (JJ/MM/AAAA)
