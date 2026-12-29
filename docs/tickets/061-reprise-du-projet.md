# Ticket 061 — Reprise du projet par un autre agent

- **Statut** : en revue
- **Taille** : S
- **Étape** : 10 — Prêt pour le pilote (ajouté le 2026-12-29)
- **Ticket parent** : aucun
- **Dépendances** : aucune
- **Besoins** : décision 64
- **Recette PO** : sans objet (documentation, aucun texte du produit)
- **Branche** : `feature/061-reprise-du-projet`

## Besoin (porteur)
« donc si par la suite, un autre agent ou autre llm, veut continuer sur ce projet ! ça va etre fluide ? » (2026-12-29)

## Objectif
Un agent, quel que soit l'outil, reprend le projet avec le seul dépôt, sans l'historique de conversation.

## Critères d'acceptation
- [x] CA1 : `AGENTS.md`, 40 lignes au plus, renvoie à `CLAUDE.md` (seule référence des règles), puis à `docs/reprise.md`.
- [x] CA2 : `README.md` : produit, pile technique, prérequis, lancement, tests, plan du dépôt, liens.
- [x] CA3 : `docs/reprise.md` : état daté, tickets restants, non vérifié, numéros libres, pièges, façon de travailler, rôles.
- [x] CA4 : modèle de PR aligné sur les décisions 48 et 62.
- [x] CA5 : `CLAUDE.md` : liste des documents et état des jalons seulement ; aucune règle changée.
- [x] CA6 : chemins cités existants, commandes connues, Prettier vert, aucune donnée personnelle.
- [ ] CA7 : CI réellement verte.

## Hors périmètre
- Changer une règle ou recopier les définitions complètes des agents.
- Corriger les autres documents périmés (voir « Points d'attention »).

## Décisions
- 2026-12-29, porteur : décision 64.

## Réalisation (2026-12-29)
Documentation seule, aucun code.

### Points d'attention pour la revue
- `docs/git-workflow.md` annonce neuf vérifications de CI et `docs/deploiement.md` dix-sept ; il y en a 18, plus une sautée. Non corrigé ici, signalé dans `docs/reprise.md`.
- `docs/git-workflow.md` demande encore l'accord du porteur pour tout envoi ; `CLAUDE.md` laisse libres les envois de branches de travail.
- `.claude/skills/tableau/SKILL.md` dit que le porteur n'est pas développeur ; `CLAUDE.md` dit le contraire depuis le 2026-12-19.
- Une partie de « Travailler avec le porteur » (relances sur les comptes, Render, nombre d'agents) vient des consignes du chef de projet, sans autre trace dans le dépôt.
