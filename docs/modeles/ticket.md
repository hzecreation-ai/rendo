# Ticket NNN — Titre court et parlant

<!-- Copier ce fichier en docs/tickets/NNN-titre-court.md. Supprimer les commentaires une fois rempli.
     Règle : dans une fiche, la décision la plus récente (datée) l'emporte sur les plus anciennes. -->

- **Statut** : à faire <!-- à faire | en cours | en revue | revue + QA verte, à fusionner | terminé — fusionné dans develop (JJ/MM/AAAA) | abandonné -->
- **Taille** : S <!-- S (une demi-journée d'agent) | M (une journée) | L = à découper : fiche parent (docs/modeles/ticket-parent.md) + sous-tickets, le dernier « rendre visible » -->
- **Ticket parent** : <!-- NNN si c'est un sous-ticket, sinon « aucun » -->
- **Dépendances** : aucune <!-- tickets à fusionner avant, ADR à valider, maquette validée -->
- **Besoins** : <!-- identifiants de docs/besoins.md, ex. PRO-2, ENF-3 -->
- **Recette PO** : requise <!-- requise (règle métier, valeur ou texte visible) | sans objet -->
- **Branche** : `feature/NNN-titre-court`

## Besoin (porteur)
<!-- Ce que veut le porteur, avec ses mots si possible (citation entre guillemets). Pourquoi c'est utile. -->

## Objectif
<!-- Ce qui sera vrai une fois le ticket terminé, en une ou deux phrases. -->

## Critères d'acceptation
<!-- Vérifiables, numérotés, un comportement par ligne. -->
- [ ] CA1 :
- [ ] CA2 :
- [ ] CA3 : tests automatiques ajoutés ; suite complète verte.
- [ ] CA4 : <!-- si visible : captures avant/après, essai sur l'appareil de test validé par le porteur -->

## Conditions de vérification
<!-- Cocher celles qui s'appliquent : les CA doivent tenir dans chacune. Exiger ces conditions dès la maquette
     évite des dizaines de petits bugs de texte coupé ou d'écran illisible. -->
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [ ] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
<!-- Fixés par le PO avant le développement ; le développeur les reprend tels quels. -->
| Clé | Texte | Relu PO |
|---|---|---|
| `ecran_action_titre` | | ☐ |

## Hors périmètre
<!-- Ce que ce ticket ne fait pas (pour éviter le débordement). -->

## Questions au porteur
<!-- Seulement les vrais choix, chacun avec la recommandation de l'équipe et une proposition par défaut.
     Les questions métier vont d'abord au PO, techniques à l'architecte, Git au tech lead. -->

## Décisions
<!-- Réponses du porteur, du PO, de l'architecte ou du tech lead, datées et attribuées. La plus récente l'emporte. -->
- JJ/MM/AAAA, porteur :

## Réalisation (développeur, JJ/MM/AAAA)
<!-- Ce qui a été fait, choix d'implémentation, écarts au ticket. -->

### Fichiers modifiés

### Comment tester
1. Suite complète : <!-- commande de CLAUDE.md --> → vert.
2. Test ciblé :
3. Sur l'appareil de test :

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)
<!-- Rempli par l'agent qa ; voir docs/modeles/revue.md. -->

## Recette PO (JJ/MM/AAAA)
<!-- Verdict du product-owner, sur dossier ou sur appareil ; voir docs/modeles/revue.md. -->

## PR
<!-- Rempli par le tech-lead : numéro de PR, vérifications de CI, 4 conditions, décision, date de fusion. -->
