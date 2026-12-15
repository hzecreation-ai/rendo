# Ticket 021-b — Liens personnels du rendez-vous (jetons) et purge quotidienne

- **Statut** : à faire
- **Taille** : S
- **Étape** : 5 — Les rappels WhatsApp et l'annulation
- **Ticket parent** : 021
- **Dépendances** : 002, 004
- **Besoins** : périmètre points 4 et 5 (« un geste depuis le rappel ») ; architecture parties 5.2 (`AccessLink`), 9.3 ; ADR 005
- **Recette PO** : sans objet
- **Branche** : `feature/021-b-liens-personnels`

## Besoin (porteur)
« La visio s'ouvre en un geste depuis le rappel » (règle de conception 2) : le client ouvre son rendez-vous ou sa visio depuis le rappel, sans se connecter.

## Objectif
Le serveur sait créer, pour un rendez-vous, un lien personnel (`MANAGE` vers `/rdv/{jeton}`, `JOIN_VIDEO` vers `/visio/{jeton}`), le vérifier et le faire expirer après le rendez-vous. Seul le hash du jeton est gardé.

## Critères d'acceptation
- [ ] CA1 : jeton aléatoire de 128 bits au moins, encodé pour une adresse ; seul son hash est enregistré ; comparaison en temps constant.
- [ ] CA2 : un jeton ne donne accès qu'à **son** rendez-vous et à **son** usage (`MANAGE` ou `JOIN_VIDEO`).
- [ ] CA3 : expiration après la fin de la fenêtre d'accès du rendez-vous (ticket 004) ; jeton expiré ou inconnu → refus sans dire lequel des deux.
- [ ] CA4 : script de purge quotidienne dans `apps/jobs` (jetons expirés supprimés) ; programmé dans `render.yaml` une fois par jour.
- [ ] CA5 : le jeton n'apparaît jamais dans les journaux.
- [ ] CA6 : tests (création, vérification, mauvais usage, expiration, purge) ; suite complète verte.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : jeton expiré, inconnu, mal formé
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : jeton très long
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun.

## Hors périmètre
- Écrans C4 (021-e) et C5 (022-c).

## Questions au porteur
Aucune.

## Décisions

- 2026-12-15, architecte (après le ticket 032-b) : le hash du jeton est déjà en place dans `apps/web/src/server/access-token.ts` (SHA-256 en base64url) et lu par `findAccessLinkProfessional` (`@rdv/db`). Ici : déplacer `hashAccessToken` et la fabrication du jeton (`randomBytes(16).toString("base64url")`, 22 caractères) dans `packages/db` (fichier `access-links.ts`, exporté par `index.ts`), pour que la tâche planifiée `apps/jobs` utilise exactement le même hash ; `apps/web` l'importe de `@rdv/db` et `access-token.ts` est supprimé ; test : un jeton créé puis haché retrouve le thème par `findAccessLinkProfessional`. La comparaison en temps constant du CA1 est remplie par la recherche sur le hash dans un index unique : le noter, sans comparaison à part. Exception au cloisonnement : `docs/architecture.md`, partie 9.3.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
