# Ticket 026-a — Dossier de la fiche Play Store

- **Statut** : à faire
- **Taille** : S
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Ticket parent** : 026
- **Dépendances** : aucune
- **Besoins** : périmètre point 7 ; architecture parties 8.3 (Google Play), 9 ; ADR 001
- **Recette PO** : requise (le PO écrit les textes et relit les réponses)
- **Branche** : `feature/026-a-dossier-fiche-play-store`

## Besoin (porteur)
« Une appli web et mobile » (décision 3). Le jour où le compte Google Play est ouvert, le porteur n'a plus qu'à copier.

## Objectif
Tous les textes et toutes les réponses demandés par la console Google Play sont prêts dans le dépôt. Réalisé par le `devops` et le `product-owner`.

## Périmètre
1. Textes de la fiche, `fr` et `ar` : titre, description courte, description longue.
2. Questionnaire « sécurité des données », réponse par réponse, avec la source de chacune.
3. Classification du contenu, public visé, présence de publicité (aucune), accès pour l'examen de Google.
4. Adresses à déclarer : `/confidentialite` et `/suppression-compte`.
5. Pas-à-pas de la console, jusqu'à la piste de test fermé.

## Fichiers concernés
- `docs/play-store/` (nouveau dossier) : `fiche.md`, `securite-des-donnees.md`, `pas-a-pas.md`
- À lire : `docs/architecture.md` partie 9, `packages/i18n/src/messages/fr/privacy.json`, `apps/android/LISEZMOI.md`, décisions de la fiche 026
- `docs/deploiement.md` : un seul lien vers ce dossier

## Critères d'acceptation
- [ ] CA1 : longueurs maximales de chaque champ relevées dans l'aide officielle de Google Play, date et adresse notées ; chaque texte tient dedans (compte écrit à côté).
- [ ] CA2 : textes au vouvoiement, sans prix, chiffre inventé, promesse non tenue ni comparaison ; ils ne citent que les sept points du périmètre.
- [ ] CA3 : « sécurité des données » couvre chaque donnée de l'architecture, partie 9 (nom, numéro, adresse e-mail, rendez-vous, notifications, visio non enregistrée) et chaque destinataire ; **aucune contradiction** avec la page « Confidentialité ». Tout écart est signalé, pas masqué.
- [ ] CA4 : le cas de l'examen par Google est traité : l'appli demande une connexion par code. Proposer une solution sans affaiblir la connexion ni écrire d'identifiant dans le dépôt.
- [ ] CA5 : pas-à-pas vérifié dans l'aide officielle, dates notées : compte, fiche, test fermé, testeurs, règle des 12 testeurs pendant 14 jours, empreinte à **ajouter** à `ANDROID_CERT_SHA256`, désinstallation de l'appli installée à la main.
- [ ] CA6 : aucune donnée personnelle : nom du responsable et contact remplacés par « à saisir par le porteur ».

## Tests attendus
Aucun test automatique. La revue recoupe CA3 ligne à ligne avec la page « Confidentialité ».

## Sécurité
Une réponse fausse au questionnaire peut faire retirer l'appli. Le CA4 ne doit créer ni code fixe ni porte dérobée : si une telle solution paraît nécessaire, s'arrêter et poser la question à l'architecte.

## Changement visible
Pas dans le produit. Les textes de la fiche seront publics : montrés au porteur avant le 026.

## Travail en parallèle
Aucun fichier commun, sauf un lien dans `docs/deploiement.md` (028-c). Compatible avec 026-b.

## Conditions de vérification
- [x] Français et arabe (droite à gauche)
- Autres : sans objet (documentation)

## Textes exacts
### Textes à fixer par le PO
| Texte | fr | ar | Relu PO |
|---|---|---|---|
| Titre | à fixer | à fixer | ☐ |
| Description courte | à fixer | à fixer | ☐ |
| Description longue | à fixer | à fixer | ☐ |

Matière déjà validée, à reprendre d'abord : l'accroche au « vous » du 2026-12-14 (`CLAUDE.md`) et les textes de la page de présentation (`landing.json`).

## Hors périmètre
- Captures, icône et image (026-b) ; compte, envoi de l'appli, test fermé (026).

## Questions au porteur
Aucune nouvelle.

## Décisions
- 2026-12-24, architecte : reprend le CA3, la partie « textes » du CA2 et la partie écrite du CA1 du 026.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
