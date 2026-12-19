# Ticket 025 — Appli Android : projet, lien vérifié avec le site, fabrication signée

- **Statut** : en cours
- **Taille** : M
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Ticket parent** : aucun
- **Dépendances** : 005, 006 (conclusions de l'essai), 023 ; nom du produit choisi ; clé de signature de l'appli créée et gardée par le porteur, secrets de CI saisis par lui ; dépôt GitHub (pour le workflow `release.yml`)
- **Besoins** : périmètre point 7 (appli mobile) ; décision « un seul site web qui sert aussi d'appli Android sur le Play Store » ; architecture parties 3.1, 12.2 ; ADR 001
- **Recette PO** : requise (nom de l'appli, icône, écran de démarrage)
- **Maquette** : `docs/design/maquettes/site-installable.html` et `.md`, partie 2 (icône, nom, écran de démarrage, barre du haut ; designer, 2026-12-19) — à valider par le porteur
- **Branche** : `feature/025-appli-android`

## Besoin (porteur)
« Technologie : un seul site web très soigné, qui sert aussi d'appli Android sur le Play Store » (décision 17.1).

## Objectif
`apps/android` contient le projet de l'appli (Trusted Web Activity générée par Bubblewrap 1.28.1) qui ouvre le site en plein écran sans barre d'adresse ; le site prouve le lien avec l'appli ; un workflow lancé à la main fabrique l'appli signée. Réalisé par le `devops`.

## Critères d'acceptation
- [ ] CA1 : projet Bubblewrap dans `apps/android` (identifiant d'appli, nom, icône, couleurs, adresse de départ, délégation des notifications selon les conclusions du ticket 006) ; versions de JDK et de SDK Android notées dans `CLAUDE.md` (prérequis) et `docs/deploiement.md`.
- [ ] CA2 : `/.well-known/assetlinks.json` servi par le site, avec l'empreinte de la clé de signature fournie **par le porteur** (et, plus tard, celle de la signature du Play Store) ; variable d'environnement, jamais en dur.
- [ ] CA3 : `.github/workflows/release.yml` lancé à la main : fabrique l'appli signée avec les secrets de CI (noms seulement dans `docs/deploiement.md`), actions figées par SHA, artefact gardé peu de temps ; aucun envoi automatique au Play Store.
- [ ] CA4 : pas-à-pas pour le porteur : créer et garder sa clé de signature (et sa copie de secours), saisir les secrets ; la clé n'est jamais dans le dépôt ni dans un journal.
- [ ] CA5 : essai sur le téléphone Android du porteur (installation directe de l'appli fabriquée) : plein écran sans barre d'adresse (preuve que le lien est vérifié), connexion, agenda, notifications (ticket 024), visio côté professionnel (si 022-z est fait), en `fr` et `ar`.
- [ ] CA6 : liens externes (WhatsApp, Google) ouverts correctement depuis l'appli ; retour arrière cohérent.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Identité du produit pour l'icône, le nom et l'écran de démarrage (une seule appli pour tous) ; dans l'appli, l'espace du professionnel s'affiche dans son thème (essai avec au moins deux thèmes, ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : page hors ligne du ticket 023
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : professionnel hors du bureau
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur : téléphone seulement (appli Android)
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant) : TalkBack
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| Nom de l'appli (sous l'icône) | Rendo (en français comme en arabe, décision 29 ; identique à `manifest.shortName`, ticket 023) | ☑ 2026-12-19 |

## Hors périmètre
- Publication sur le Play Store (ticket 026) ; App Store (exclu en V1, décision 17.2).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-19, architecte (`docs/revues/2026-12-19-maquettes-etape-8-architecte.md`, partie 2.3 ; ADR 009 proposée) : identifiant de l'appli `ma.rendo.app` (constante, définitif après la première publication) ; `assetlinks.json` lit une liste d'empreintes SHA-256 séparées par des virgules dans le réglage `ANDROID_CERT_SHA256` (validées, 404 si absent ou invalide) ; Bubblewrap : `startUrl` `/pro`, `display` `standalone`, couleurs `#F6F1E9`, `enableNotifications: true` ; JDK 17 exactement, build-tools 36.1.0, Android 36 (essai 006).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
