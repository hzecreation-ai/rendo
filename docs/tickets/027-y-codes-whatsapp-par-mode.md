# Ticket 027-y — Codes de connexion WhatsApp envoyés par le client choisi par WHATSAPP_MODE

- **Statut** : en cours
- **Taille** : S
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : aucune
- **Besoins** : précision « compte client facultatif, par un code reçu sur WhatsApp » ; architecture parties 8.1, 9 ; ADR 004, 005
- **Recette PO** : sans objet
- **Branche** : `feature/027-y-codes-whatsapp-par-mode`

## Besoin (porteur)
« Code reçu sur WhatsApp pour le client. Ni mot de passe ni SMS » (décision 17.7).

## Objectif
Les codes de connexion partent par le même réglage que les rappels : `WHATSAPP_MODE=real` les envoie vraiment, sinon le faux. Aujourd'hui le site utilise un faux codé en dur, même en mode réel.

## Périmètre
`getAuthCodeWhatsAppClient()` passe par `createWhatsAppClient` avec `WHATSAPP_MODE`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` et les options du faux actuel (dossier `FAKE_WHATSAPP_OUTBOX_DIR`, préfixe d'identifiant).

## Fichiers concernés
- `apps/web/src/server/whatsapp/auth-code-whatsapp-client.ts` et un `.test.ts` (nouveau)
- `apps/web/src/auth-code/whatsapp-code-services.ts` (commentaire seulement)
- `packages/integrations/src/whatsapp/cloud-api-whatsapp-client.test.ts` (corps envoyé pour `code_connexion`)
- Modèle à suivre : `apps/jobs/src/index.ts`, qui choisit déjà son client ainsi

## Critères d'acceptation
- [ ] CA1 : `WHATSAPP_MODE` absent ou `fake` → faux, même dossier de dépôt ; les tests de bout en bout ne changent pas.
- [ ] CA2 : `real` avec les deux clés → vrai client.
- [ ] CA3 : `real` sans clé → erreur au premier usage qui nomme le réglage manquant, jamais une valeur ; une page qui n'envoie pas de code s'affiche normalement. Valeur inconnue → erreur claire.
- [ ] CA4 : corps envoyé pour `code_connexion` : code en paramètre du corps, puis bouton `sub_type: "url"`, `index: "0"`, même code.
- [ ] CA5 : ni code, ni numéro complet, ni jeton dans le journal, y compris quand Meta répond une erreur.
- [ ] CA6 : `pnpm check` et `pnpm test:e2e` verts.

## Tests attendus
Unitaires de `getAuthCodeWhatsAppClient` pour chaque mode (l'environnement est rendu tel quel après chaque test) ; unitaire du corps exact ; `fetch` simulé, aucun réseau.

## Sécurité
Tant que `CLIENT_ACCOUNT_VISIBLE` et `PRO_WHATSAPP_LOGIN_VISIBLE` sont éteints, aucun chemin n'envoie de code : le vérifier pour les cinq appelants (connexion du client, ajout du numéro, connexion du professionnel, profil, réglages WhatsApp). Le plafond `WA_AUTH_DAILY_CAP` et les limites par adresse IP restent appliqués avant l'envoi.

## Changement visible
Non. Aucune capture. Aucun effet sur la recette : `WHATSAPP_MODE` n'y est pas `real`.

## Travail en parallèle
Aucun autre ticket du lot ne touche ces fichiers. 021-y écrit ses tests dans des fichiers à part.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent : échec d'envoi → message existant
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun nouveau texte.

## Hors périmètre
- Dépôt et acceptation du modèle `code_connexion`, allumage, essai réel (027-z).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte : sous-ticket créé au tri `docs/revues/2026-12-24-tri-code-sans-comptes-architecte.md`. La forme de l'envoi suit la documentation Meta des modèles « Copier le code », lue ce jour ; à confirmer par l'aperçu de Meta au 027-z.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
