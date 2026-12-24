# Ticket 028-c — Pas-à-pas des comptes, dans l'ordre

- **Statut** : à faire
- **Taille** : S
- **Étape** : 10 — Prêt pour le pilote
- **Ticket parent** : 028
- **Dépendances** : 012-a, 021-y, 028-b
- **Besoins** : architecture parties 8, 12.2 ; ADR 002, 003, 004, 005
- **Recette PO** : sans objet
- **Branche** : `feature/028-c-pas-a-pas-des-comptes`

## Besoin (porteur)
« Le porteur ouvre lui-même les comptes » (décision 17.4). Il doit pouvoir le faire d'une traite, sans attendre l'équipe entre deux étapes.

## Objectif
`docs/deploiement.md` guide le porteur compte par compte, dans l'ordre, jusqu'aux essais réels en recette puis à la production. Réalisé par le `devops`.

## Périmètre
1. **Resend, recette** : compte, clé à droits « envoi seulement », `EMAIL_MODE`, `EMAIL_FROM`, `RESEND_API_KEY` ; limite « seulement votre propre adresse » sans domaine vérifié ; quotas gratuits relevés sur la page des prix.
2. **Meta, recette** : compte développeur, appli, portefeuille, numéro de test, destinataires déclarés, utilisateur système et jeton permanent, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, adresse du webhook et champ `messages` ; commandes du 021-y dans l'ordre (`wa:hello`, `print`, `submit`, `status`).
3. **LiveKit** : adresse du webhook, clé de signature, projet de production en région UE, enregistrement absent.
4. **Passer la recette en payant** : partie existante à compléter (tâche planifiée, coût, retour en arrière).
5. **Production, dans l'ordre** : domaine → DNS → Blueprint `render.production.yaml` → domaine vérifié chez Resend → Meta (vérification de l'entreprise, numéro dédié, nom affiché, modèles redéposés) → LiveKit → Google (client de production, écran d'autorisation publié) → `ANDROID_CERT_SHA256` → alerte de panne.

## Fichiers concernés
`docs/deploiement.md` seulement. Parties existantes à garder : variables de la recette, « Passer la recette en payant », Google, Notifications, Appli Android, Suppression de compte, Confidentialité.

## Critères d'acceptation
- [ ] CA1 : un tableau d'entrée donne l'ordre, ce que chaque compte débloque (ticket), le coût et le délai annoncé par le fournisseur, avec sa source.
- [ ] CA2 : chaque étape dit où cliquer, quoi copier, dans quel réglage de Render, et comment vérifier que c'est bon.
- [ ] CA3 : chaque chapitre est vérifié dans la documentation officielle ; adresse et date notées. Ce qui n'a pas pu être vérifié est marqué comme tel.
- [ ] CA4 : points de non-retour signalés : domaine à acheter **avant** le dépôt des modèles (l'adresse y est écrite) ; Blueprint et passage en payant = dépense.
- [ ] CA5 : noms de variables, commandes et services identiques au code (012-a, 021-y, 028-a, 028-b).
- [ ] CA5 bis : `ANDROID_CERT_SHA256` corrigée partout dans `docs/deploiement.md`, d'abord dans le tableau des variables, qui parle encore de « celle de la clé du Play Store » : c'est l'empreinte de la clé du porteur **plus les trois de Google**, séparées par des virgules, soit quatre dans `assetlinks.json`. Renvoyer à `docs/play-store/pas-a-pas.md`, partie 3, sans recopier.
- [ ] CA6 : aucun secret, aucune donnée personnelle, aucune capture d'un compte réel.

## Tests attendus
Pas de test automatique nouveau. La revue vérifie chaque nom de variable et de commande par recherche dans le dépôt (`docs/` n'est pas contrôlé par Prettier).

## Sécurité
Le porteur seul saisit les clés, dans Render ou dans son terminal. Rappeler les droits minimaux de chaque clé et comment la révoquer.

## Changement visible
Non. Aucune capture. Aucun effet sur la recette (documentation ignorée par Render).

## Travail en parallèle
`docs/deploiement.md` est aussi touché par 012-a, 021-y et 028-a (et cité par 026-a, qui écrit ailleurs). Commencer quand on veut ; **fusionner en dernier**.

## Conditions de vérification
Sans objet (documentation).

## Textes exacts
Aucun.

## Hors périmètre
- Ouvrir les comptes ; console Google Play (026-a).

## Questions au porteur
Aucune nouvelle. Déjà posées au tri du 2026-12-24, avec « oui » par défaut : passer la recette en payant quand les comptes Meta sont ouverts ; acheter le domaine en même temps.

## Décisions
- 2026-12-24, architecte (retouche validée par le chef de projet) : CA5 bis ajouté, Google signant une nouvelle appli avec trois clés (relevé du 026-a, à revérifier le jour du ticket). Dans l'ordre de production, `ANDROID_CERT_SHA256` se pose avec l'empreinte du porteur et celles de Google déjà obtenues au test interne ; le test fermé (026) vient après la mise en production.
- 2026-12-24, architecte : reprend le CA4 du 028, le CA4 du 012 et le CA1 du 021-z (partie écrite). La vérification faite « le jour du ticket » est à relire si les comptes s'ouvrent plusieurs semaines plus tard.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
