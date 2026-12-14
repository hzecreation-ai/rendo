# Ticket 034 — Votre compte : corriger le nom affiché et le métier (écran P11)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 009, 020 ; maquette de l'écran P11 validée
- **Besoins** : décision 20.3 (« le professionnel corrige son nom et son métier ») ; loi 09-08, droit de rectification (avis du PO) ; architecture parties 5.5, 7.2 (P11)
- **Recette PO** : requise (textes, règle du lien inchangé)
- **Branche** : `feature/034-votre-compte`

## Besoin (porteur)
« Corriger et supprimer : Oui » (décision 20.3). Sans cette correction, une faute de frappe dans le nom resterait dans tous les rappels WhatsApp du professionnel (avis du PO).

## Objectif
Depuis ses Réglages, le professionnel ouvre « Votre compte », corrige son nom affiché et son métier, et enregistre. Son lien de réservation ne change pas.

## Critères d'acceptation
- [ ] CA1 : entrée « Votre compte » dans P9 ; écran P11 conforme à la maquette : nom affiché (obligatoire) et métier (facultatif, texte libre), mêmes règles de saisie que P2 (ticket 009) ; une action principale « Enregistrer ». La place de « Supprimer mon compte » est prévue en bas de l'écran (ticket 036), absente ici.
- [ ] CA2 : le lien (`slug`) **ne change pas** quand le nom change ; le texte de l'écran le dit.
- [ ] CA3 : effets : la page du lien, l'aperçu du lien (pour les nouveaux partages) et les messages WhatsApp **à venir** prennent le nouveau nom ; les messages déjà envoyés restent tels quels.
- [ ] CA4 : seul le professionnel connecté modifie son propre profil (test « A ne modifie rien chez B »).
- [ ] CA5 : erreurs claires au vouvoiement (nom vide, trop long).
- [ ] CA6 : tests automatiques (Playwright `fr` et `ar`, axe dans les trois thèmes) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom très long, nom en arabe, métier effacé
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `proSettings.account` (entrée dans les Réglages) | à fixer par le PO (fr, ar) | ☐ |
| `proAccount.title` | à fixer par le PO | ☐ |
| `proAccount.nameLabel` / `proAccount.professionLabel` | à fixer par le PO (reprendre P2) | ☐ |
| `proAccount.linkUnchanged` | à fixer par le PO | ☐ |
| `proAccount.save` / `proAccount.saved` | à fixer par le PO | ☐ |

## Hors périmètre
- Changer son lien, son adresse e-mail ou son compte Google (non prévus).
- Supprimer son compte (ticket 036).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : le lien reste celui créé à l'inscription, même si le nom change, parce qu'il a déjà été partagé (partie 5.5).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
