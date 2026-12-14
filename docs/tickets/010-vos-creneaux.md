# Ticket 010 — Vos créneaux : jours, heures, durée, visio ou sur place (écran P3)

- **Statut** : à faire
- **Taille** : M
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 003, 009 ; identité visuelle validée ; maquette de l'écran P3 validée (avec le choix du mode pour chaque plage)
- **Besoins** : périmètre point 1 ; règle de conception 1 ; décision 20.4 (mode par plage horaire) ; architecture parties 5.2 (`WeeklyAvailability.mode`, `Professional`), 6.1, 7.2 (P3)
- **Recette PO** : requise (propositions prêtes à cocher, durée par défaut, textes)
- **Branche** : `feature/010-vos-creneaux`

## Besoin (porteur)
« Le professionnel crée son compte et indique ses créneaux en deux minutes » (décision 16.1) ; « Le professionnel est prêt en deux minutes » (règle de conception 1).

## Objectif
Le professionnel indique en quelques gestes ses jours et heures de travail, la durée de ses rendez-vous et, **pour chaque plage**, si elle est en visio ou sur place, à partir de propositions prêtes à cocher, puis enregistre.

## Critères d'acceptation
- [ ] CA1 : écran P3 conforme à la maquette ; une action principale « Enregistrer ».
- [ ] CA2 : propositions prêtes à cocher (par ex. semaine type), fixées par le PO, modifiables jour par jour ; plusieurs plages par jour possibles.
- [ ] CA3 : durée du rendez-vous choisie parmi des valeurs simples (valeur par défaut du ticket 003) ; **chaque plage a son mode** (`VIDEO` ou `IN_PERSON`, enregistré dans `WeeklyAvailability.mode`) ; une plage nouvelle ou cochée depuis une proposition est en visio par défaut et se change en un geste ; un moyen simple de mettre toutes les plages dans le même mode est laissé au designer ; changer le mode d'une plage ne modifie pas les rendez-vous déjà pris.
- [ ] CA4 : contrôles : fin après début ; plages qui se chevauchent refusées ; au moins une plage pour enregistrer ; erreurs claires au vouvoiement.
- [ ] CA5 : heures saisies et affichées dans le fuseau du professionnel ; semaine qui commence selon l'usage marocain (à confirmer par le designer) ; noms des jours en `fr` et `ar`.
- [ ] CA6 : au premier passage, « Enregistrer » mène à « Votre lien » (P4) ; depuis les Réglages (ticket 020), il revient aux Réglages.
- [ ] CA7 : utilisable entièrement au clavier et au lecteur d'écran (cases à cocher et heures étiquetées).
- [ ] CA8 : tests automatiques (enregistrement, contrôles, Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : 7 jours sur 7, plage de minuit à minuit, aucune plage ; plages en visio et sur place le même jour
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `proSlots.title` | à fixer par le PO (fr, ar) | ☐ |
| `proSlots.preset.*` (propositions prêtes à cocher) | à fixer par le PO | ☐ |
| `proSlots.duration.label` | à fixer par le PO | ☐ |
| `proSlots.mode.video` / `proSlots.mode.inPerson` | à fixer par le PO | ☐ |
| `proSlots.save` | à fixer par le PO | ☐ |
| `proSlots.error.*` | à fixer par le PO | ☐ |

## Hors périmètre
- Congés, jours bloqués, exceptions ponctuelles (partie 13.4).
- Adresse du lieu pour les rendez-vous sur place (partie 13.4).
- Synchronisation avec Google Agenda (partie 13.4).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : durée par défaut **60 minutes**, choix parmi 15, 30, 45, 60, 90, 120 minutes [P] (S-001, S-002).
- 2026-12-14, PO : propositions prêtes à cocher, cumulables et modifiables jour par jour [P] : « en semaine, en journée » (lundi à vendredi, 9 h – 12 h et 14 h – 18 h) ; « en semaine, le soir » (lundi à vendredi, 18 h – 21 h) ; « le samedi matin » (9 h – 13 h). Libellés exacts fixés juste avant le développement (S-011).
- 2026-12-14, PO : la semaine commence le **lundi** [P], à confirmer par le designer (S-012).
- 2026-12-14, PO : visio ou sur place — question 5 posée au porteur ; recommandation : le mode se choisit **pour chaque plage horaire**, visio proposée par défaut. Si le porteur répond non : un seul mode pour tous les rendez-vous du professionnel (CA3 tel quel).
- 2026-12-14, porteur : « Oui, par plage horaire » (décision 20.4). CA3 réécrit en conséquence par l'architecte ; texte des clés `proSlots.mode.*` à fixer par le PO pour un choix par plage.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
