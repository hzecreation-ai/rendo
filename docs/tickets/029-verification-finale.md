# Ticket 029 — Vérification finale des sept points : parcours complets, accessibilité, performance

- **Statut** : à faire
- **Taille** : M
- **Étape** : 10 — Prêt pour le pilote
- **Ticket parent** : aucun
- **Dépendances** : 029-a, 029-b, 029-c, 029-d, 020, 021-z, 022-z, 024, 026, 027-z, 032-z, 033, 034, 035, 036, 037, 040-z (ajouté le 2026-12-15 ; fiche parent 040) ; iPhone emprunté
- **Besoins** : périmètre points 1 à 7 et les quatre précisions ; accessibilité « courante » ; architecture partie 11 (stratégie de test, essais manuels)
- **Recette PO** : requise (recette générale avant la version 1.0.0)
- **Branche** : `feature/029-verification-finale`

## Besoin (porteur)
« Une appli tellement simple à utiliser et ergonomique que ça donne envie de l'utiliser ! » (décision 7) ; « Donc tout doit être soigné » (décision 15.2).

## Objectif
Avant la première version, les sept points du périmètre sont vérifiés de bout en bout, automatiquement et à la main, en `fr` et `ar`, sur téléphone et ordinateur, Android et iPhone. Réalisé par l'agent `qa` ; les défauts trouvés deviennent des fiches `BUG-NNN`.

## Critères d'acceptation
*Depuis le 2026-12-24, la partie automatique est dans les sous-tickets 029-a à 029-d. Il reste ici les essais à la main et réels, puis le verdict.*
- CA1 (un parcours automatique par point et par précision) : **déplacé au 029-a**.
- CA2 (contrôle axe de tous les écrans, trois thèmes) : **déplacé au 029-b**.
- [ ] CA2 bis : parcours principaux (réservation C1 → C3, rappel → C4, visio C5, agenda P5) repassés à la main dans les trois thèmes, en `fr` et `ar`, sur téléphone et ordinateur (les 12 combinaisons au moins une fois sur ces parcours, ADR 007) ; changement de thème depuis P10 vérifié jusqu'à la page du client ; aucune mention des thèmes sur la page de présentation ni sur P1.
- [ ] CA2 ter (partie automatique **déplacée au 029-a** ; ici, une fois en vrai avec WhatsApp réel) : corriger et supprimer vérifiés de bout en bout : nom corrigé visible dans le rappel suivant ; client supprimé ; compte de professionnel supprimé (clients prévenus, données effacées dans l'heure) ; compte client supprimé.
- [ ] CA3 : essais manuels notés dans `docs/tests.md` : police à 200 % ; clavier seul sur les parcours principaux ; TalkBack (Android) et VoiceOver (iPhone) sur réservation, rappel, visio.
- [ ] CA4 : `pnpm perf` (**écrite au 029-c**) relancée sur la version finale : C1 dans les trois thèmes et page de présentation dans le budget de la partie 11.
- [ ] CA5 : « prêt en deux minutes » chronométré par une personne qui ne connaît pas l'appli (temps noté) ; « visio en un geste depuis le rappel » vérifié sur Android et iPhone.
- CA6 (relecture de sécurité) : **déplacé au 029-d** ; ici, défauts graves tous corrigés avant le verdict.
- [ ] CA7 : liste des défauts (fiches `BUG-NNN`) et verdict écrit dans « Revue + QA ».

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) et l'identité du produit : CA2, CA2 bis, CA4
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
- 2026-12-24, architecte (tri `docs/revues/2026-12-24-tri-code-sans-comptes-architecte.md`) : partie automatique sortie vers 029-a (parcours), 029-b (axe), 029-c (performance) et 029-d (sécurité), faisables sans compte. Le verdict final reste ici, après les essais réels.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
