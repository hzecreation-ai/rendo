# Ticket 029 — Vérification finale des sept points : parcours complets, accessibilité, performance

- **Statut** : à faire
- **Taille** : M
- **Étape** : 10 — Prêt pour le pilote
- **Ticket parent** : aucun
- **Dépendances** : 020, 021-z, 022-z, 024, 026, 027-z ; iPhone emprunté
- **Besoins** : périmètre points 1 à 7 et les quatre précisions ; accessibilité « courante » ; architecture partie 11 (stratégie de test, essais manuels)
- **Recette PO** : requise (recette générale avant la version 1.0.0)
- **Branche** : `feature/029-verification-finale`

## Besoin (porteur)
« Une appli tellement simple à utiliser et ergonomique que ça donne envie de l'utiliser ! » (décision 7) ; « Donc tout doit être soigné » (décision 15.2).

## Objectif
Avant la première version, les sept points du périmètre sont vérifiés de bout en bout, automatiquement et à la main, en `fr` et `ar`, sur téléphone et ordinateur, Android et iPhone. Réalisé par l'agent `qa` ; les défauts trouvés deviennent des fiches `BUG-NNN`.

## Critères d'acceptation
- [ ] CA1 : un test de bout en bout par point du périmètre (1 à 7) et par précision, en Chromium et WebKit, formats téléphone et ordinateur, `fr` et `ar` ; réunis dans un parcours lisible dans `docs/tests.md`.
- [ ] CA2 : contrôle axe sur C1 à C7 et P1 à P9 : aucune violation critique ou sérieuse.
- [ ] CA3 : essais manuels notés dans `docs/tests.md` : police à 200 % ; clavier seul sur les parcours principaux ; TalkBack (Android) et VoiceOver (iPhone) sur réservation, rappel, visio.
- [ ] CA4 : performance de C1 (Lighthouse mobile, réseau lent simulé) dans le budget de la partie 11.
- [ ] CA5 : « prêt en deux minutes » chronométré par une personne qui ne connaît pas l'appli (temps noté) ; « visio en un geste depuis le rappel » vérifié sur Android et iPhone.
- [ ] CA6 : relecture de sécurité : test « A ne voit rien de B » présent pour chaque route ; aucun secret ni numéro complet dans les journaux ; en-têtes de sécurité présents.
- [ ] CA7 : liste des défauts (fiches `BUG-NNN`) et verdict écrit dans « Revue + QA ».

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Aucun nouveau ; relecture de tous les textes `fr` et `ar` par le PO.

## Hors périmètre
- Nouvelles fonctions ; tout défaut se corrige par une fiche `BUG-NNN`.

## Questions au porteur
Aucune.

## Décisions

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
