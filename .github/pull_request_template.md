## Ticket
<!-- docs/tickets/NNN-titre.md ou BUG-NNN — une PR = un ticket -->

## Ce qui change
<!-- En quelques lignes, du point de vue de l'utilisateur puis du code. -->

## Résultats de tests
- Suite complète (commande de `CLAUDE.md`) : <!-- vert, nombre de tests -->
- Tests ajoutés :
- Conditions de vérification couvertes : <!-- thème sombre, police agrandie, petit écran, hors ligne, états… -->
- Essai sur l'appareil de test : <!-- fait le JJ/MM / non vérifié (raison) / sans objet -->

## Captures
<!-- Avant / après pour tout changement visible. -->

## Risques et points d'attention

## Fusion : 4 conditions
- [ ] 1. Revue + QA **verte**, écrite dans le ticket (date)
- [ ] 2. CI réellement verte : `gh pr checks N --watch`, chaque vérification attendue listée et `pass` ou `skipping` (jamais « aucune vérification signalée »)
- [ ] 3. Changement visible : captures ou essai sur l'appareil **contrôlés par l'équipe**, sans validation du porteur (décision 62) (ou sans objet)
- [ ] 4. Accord du porteur : donné d'avance vers `develop` quand 1 à 3 sont remplies, sauf doute ou point important (décision 48) ; **toujours demandé** pour `main`, les tags et les publications

## Vérifications de forme
- [ ] Branche à jour avec `develop` (`git merge develop`, pas de rebase)
- [ ] Critères d'acceptation du ticket cochés ; recette PO faite si requise
- [ ] Docs à jour (ticket, `docs/tests.md`, `docs/sources.md`, architecture / ADR si besoin)
- [ ] Aucun secret, aucune donnée personnelle
- [ ] Aucune mention d'assistant IA dans les commits et fichiers
