# Architecture — <!-- À REMPLIR : nom du projet -->

> Tenu par l'agent `architecte`, une fois `docs/besoins.md` validé. Jalon 2 : **validé par le porteur** avant le code.
> Chaque choix important a son ADR dans `docs/decisions/` (modèle : `docs/modeles/adr.md`).

- **Statut** : à rédiger <!-- brouillon | validé par le porteur le JJ/MM/AAAA -->

## 1. Résumé
<!-- En 10 lignes, pour le porteur : ce qu'on construit et avec quoi. -->

## 2. Contraintes structurantes (rappel des besoins)
<!-- Les exigences qui orientent les choix : hors-ligne, confidentialité, plateformes, budget, etc. -->

## 3. Stack technique (détail : ADR 001)
<!-- Langage, framework, versions, outils de build, bibliothèques ; justification courte. Reporter l'essentiel dans CLAUDE.md. -->

## 4. Modules et packages
<!-- Découpage, responsabilités, dépendances autorisées entre modules. -->

## 5. Modèle de données
<!-- Entités, stockage local / distant, migrations, secrets (où, comment, jamais exportés ni journalisés), export/import. -->

## 6. Logique métier
<!-- Où vit la logique du domaine (idéalement isolée et testable sans interface ni réseau), règles principales, références. -->

## 7. Écrans et navigation (ou points d'entrée)

## 8. Services externes
<!-- Pour chacun : usage, authentification, limites, coût, ce qui se passe hors réseau. Marquer [VÉRIFIÉ] avec la date une fois la doc officielle lue. -->

## 9. Sécurité et vie privée

## 10. Gestion des erreurs

## 11. Stratégie de test
<!-- Niveaux de test, outils, seuils ; détail dans docs/tests.md. -->

## 12. Build, CI et publication
<!-- Résumé ; détail dans docs/deploiement.md. -->

## 13. Points incertains et décisions demandées au porteur

## Historique
- JJ/MM/AAAA — création (architecte).
