# Ticket 036 — Supprimer son compte de professionnel (depuis l'appli et par un lien web)

- **Statut** : à faire
- **Taille** : M
- **Étape** : 7 — Tes clients, tes réglages et ton thème
- **Ticket parent** : aucun
- **Dépendances** : 018, 021-c (message d'annulation au client), 034 (écran P11) ; maquettes de la confirmation sur P11 et de la page `/suppression-compte` validées
- **Besoins** : décision 20.3 (« le professionnel [...] supprime son compte ») ; exigence de Google Play (suppression depuis l'appli **et** depuis un lien web, avis du PO, S-013) ; loi 09-08, droit d'effacement ; architecture parties 5.5, 6.1, 7.0, 9.3
- **Recette PO** : requise (textes, règle pour les rendez-vous à venir, page web)
- **Branche** : `feature/036-supprimer-compte-pro`

## Besoin (porteur)
« Corriger et supprimer : Oui » (décision 20.3). Google Play l'exige pour publier une appli où l'on crée un compte ; désactiver ou « geler » le compte ne suffit pas (avis du PO).

## Objectif
Depuis « Votre compte », le professionnel supprime son compte après une confirmation qui redit l'effet. Ses clients qui ont un rendez-vous à venir sont prévenus par le message WhatsApp d'annulation habituel, puis toutes ses données sont effacées. Une page web publique explique comment demander la suppression.

## Critères d'acceptation
- [ ] CA1 : action secondaire « Supprimer mon compte » en bas de P11 ; confirmation qui dit l'effet (nombre de rendez-vous à venir annulés, clients prévenus par WhatsApp, effacement définitif) ; jamais en un seul clic.
- [ ] CA2 : premier temps, dans une seule transaction : `Professional.deletionRequestedAt` posé ; rendez-vous à venir annulés par le professionnel (mêmes effets qu'au ticket 018 : rappels `SKIPPED`, message `CANCELLED_BY_PROFESSIONAL` planifié) ; toutes les sessions supprimées ; abonnements aux notifications supprimés.
- [ ] CA3 : pendant la suppression : connexion refusée avec un message clair ; `/{slug}` répond « introuvable » ; liens personnels des rendez-vous → « lien expiré ».
- [ ] CA4 : second temps, par la tâche planifiée : effacement de `User`, `Account`, `Session`, `Verification` liées, `Professional` et, en cascade, créneaux, clients, rendez-vous, messages, liens, compteurs ; dès que les messages d'annulation de ce professionnel ne sont plus `PLANNED`, et **au plus tard 1 heure** après la demande. Test avec horloge simulée.
- [ ] CA5 : après l'effacement, une nouvelle inscription avec la même adresse e-mail crée un compte neuf, sans aucune donnée ancienne.
- [ ] CA6 : page publique `/suppression-compte` (identité du produit, `fr` et `ar`) : comment supprimer son compte depuis l'appli, ce qui est effacé et quand, et comment demander l'aide du produit si l'on n'a plus accès à son compte (contact de la page de confidentialité, ticket 037) ; son adresse est notée dans `docs/deploiement.md` pour la fiche du Play Store (ticket 026).
- [ ] CA7 : seul le professionnel connecté peut demander la suppression de son propre compte ; double envoi → un seul effet.
- [ ] CA8 : journaux sans donnée personnelle ; aucune copie gardée hors des sauvegardes de l'hébergeur (durée de ces sauvegardes notée pour la page de confidentialité).
- [ ] CA9 : tests automatiques (deux temps, cascade, cloisonnement, Playwright `fr` et `ar`, axe dans les trois thèmes pour P11 et dans l'identité du produit pour la page web) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Dans les trois thèmes (A, B, C) pour P11 : 6 captures en matrice réduite, axe dans chaque thème ; bouton qui détruit bien distinct, en particulier dans le thème A
- [x] Identité du produit pour `/suppression-compte`
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : demande envoyée deux fois
- [x] États vide, chargement, erreur : aucun rendez-vous à venir ; message d'annulation en échec
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : 50 rendez-vous à venir ; rendez-vous qui commence dans 5 minutes
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : depuis l'appli Android
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `proAccount.delete` | à fixer par le PO (fr, ar) | ☐ |
| `proAccount.deleteConfirm.question` / `.effect` (avec le nombre de rendez-vous) / `.yes` / `.no` | à fixer par le PO | ☐ |
| `proAccount.deletionInProgress` (message à la connexion) | à fixer par le PO | ☐ |
| `accountDeletion.title` / `accountDeletion.body` (page web) | à fixer par le PO | ☐ |

## Hors périmètre
- Export des données avant suppression (non prévu).
- Suppression du compte d'un client (ticket 027-c).
- Arrêt d'un abonnement payant (aucun encaissement en V1).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, architecte : suppression **en deux temps** (partie 5.5) pour que les clients ayant un rendez-vous à venir reçoivent le message d'annulation avant l'effacement ; délai maximal 1 heure. **Règle à confirmer par le PO** avant le développement ; l'autre possibilité, plus simple à coder mais plus lourde pour le professionnel, est de refuser la suppression tant qu'il reste des rendez-vous à venir.

- 2026-12-15, architecte (décision 33, ticket 040) : quand le professionnel a relié un numéro WhatsApp, son `User` peut aussi servir de compte client (même numéro). L'effacement du `User` (CA4) efface donc aussi ce compte client ; ses fiches chez les autres professionnels restent, avec `Client.userId` remis à vide (comme au ticket 027-c). La confirmation n'en parle pas (cas rare) ; à confirmer par le PO.
- 2026-12-15, PO : **confirmé** — la confirmation ne parle pas du compte client porté par le même numéro (cas rare) ; ses fiches chez les autres professionnels restent. Et, avec la décision 34 du porteur (numéro obligatoire), le CA5 vaut **aussi pour le numéro** : après l'effacement, une nouvelle inscription avec la même adresse ou le même numéro crée un compte neuf, sans donnée ancienne (S-027).
- 2026-12-15, architecte (ADR 005, complément 2) : l'adresse et le numéro (prouvé dans `User.phoneNumber` ou déclaré dans `Professional.declaredPhoneE164`) sont libérés **à l'effacement** du `User` (une heure au plus après la demande), pas à la demande : pendant cette heure, ils restent refusés comme « déjà utilisés ». Les connexions sont refusées dès la demande (CA existant). Test d'intégration : après l'effacement, la même adresse et le même numéro créent un compte neuf.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
