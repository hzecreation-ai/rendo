# Ticket 051 — Garde-fou des aperçus de thème (ThemePreviewScope réservé à P10)

- **Statut** : en revue
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 032-z (fusionné)
- **Besoins** : ADR 007 (complément du 2026-12-18)
- **Recette PO** : sans objet
- **Branche** : `fix/051-garde-fou-apercus-de-theme`

## Besoin (porteur)
Avis de l'architecte sur le 032-z (`docs/revues/2026-12-18-032-z-avis-architecte.md`) : `ThemePreviewScope` est accepté à condition d'être réservé à P10, pour que la règle « un seul `ThemeScope` par page » reste vraie partout ailleurs.

## Objectif
Des tests empêchent d'utiliser les aperçus de thème hors de P10 et d'écrire une règle de thème qui oublierait de les exclure.

## Critères d'acceptation
- CA1 : un test refuse `ThemePreviewScope` ou `data-theme-preview` en dehors de `reglages/theme/`.
- CA2 : un test refuse toute règle CSS `:root:has([data-theme` sans l'exclusion `:not(:where([data-theme-preview]))`.
- CA3 : contre-épreuve écrite dans le ticket (chaque test échoue quand on enfreint la règle).

## Réalisation
18/12/2026, developpeur.

**Ce qui a été fait.** Un seul fichier de tests, `apps/web/src/theme-preview-placement.test.ts` (à côté de `theme-scope-placement.test.ts`), sans changement du produit :
- **CA1** : parcourt tous les fichiers de code de `apps/web/src` (`.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`) et refuse toute mention de `ThemePreviewScope`, de `data-theme-preview` ou d'un import de `theme-preview-scope` hors de `app/(app)/pro/(espace)/reglages/theme/`, du composant `components/theme-preview-scope.tsx` et des fichiers de tests. Un second test vérifie que P10 s'en sert bien (pas de réussite à vide) ; un troisième vérifie la fonction sur des cas écrits à la main (autre page, import, attribut écrit à la main, et les deux cas permis).
- **CA2** : parcourt toutes les feuilles de style de `apps/web/src` (pas seulement `styles/`, pour couvrir `app/globals.css`), retire les commentaires, découpe chaque liste de sélecteurs et, pour tout sélecteur `:root:has([data-theme…])`, exige `:not(:where([data-theme-preview]))` dans le même `:has(…)`. `:not([data-theme-preview])` sans `:where` est refusé aussi (il changerait le poids du sélecteur, voir l'avis de l'architecte). Un test vérifie que les quatre jeux ont leur règle de fond de page (pas de réussite à vide) ; un autre vérifie la fonction sur des cas écrits à la main (règle simple, variante `:lang(ar)`, liste de sélecteurs, bloc `@media`, `:not` sans `:where`, et ce qui n'est pas visé).

**CA3 — contre-épreuves** (faites le 18/12/2026 sur les vrais fichiers, chaque modification annulée ensuite par `git checkout -- <fichier>`) :
1. Import de `ThemePreviewScope` ajouté à `app/(app)/[slug]/page.tsx` (page des clients) → échec de « ThemePreviewScope et data-theme-preview n'apparaissent que dans P10 et dans le composant », qui nomme `app/(app)/[slug]/page.tsx` (1 échec sur 6).
2. Exclusion retirée dans `styles/themes/clay.css` (`:root:has([data-theme="clay"])`) → échec de « aucune feuille de style n'a de sélecteur :root:has([data-theme…]) sans l'exclusion », qui nomme `styles/themes/clay.css`, et de « les quatre jeux ont leur règle de fond de page » (2 échecs sur 6).
3. Nouvelle règle `:root:has([data-theme="ink"]:lang(ar)) { … }` ajoutée à `app/globals.css` → échec de la règle CA2, qui nomme `app/globals.css` (1 échec sur 6).
Fichiers remis dans leur état : les 6 tests passent.

**Fichiers.** `apps/web/src/theme-preview-placement.test.ts` (nouveau) ; cette fiche.

**Comment tester.** `pnpm --filter @rdv/web test theme-preview-placement.test.ts`.

**Résultats.** `pnpm check` vert (unitaires et intégration : 1882 tests, dont 685 pour `apps/web`, +6). Pas d'e2e : rien de visible ne change ; pas de captures.

**Points d'attention pour la revue.**
- Le test CA1 lit le texte des fichiers : un simple commentaire qui cite `ThemePreviewScope` dans un autre fichier le ferait échouer. C'est voulu (strict et simple) ; la sortie nomme le fichier.
- CA2 ne lit que les fichiers `.css` ; une règle écrite dans un `<style>` d'un composant ne serait pas vue (aucune n'existe aujourd'hui).
- `theme-tokens.test.ts` attend déjà le sélecteur exact dans les quatre fichiers de thème : le nouveau test le complète pour toute autre règle et tout autre fichier.

## Revue + QA

## PR
