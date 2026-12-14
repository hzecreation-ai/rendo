# Ticket 012 — Branchement réel de l'envoi des e-mails (Resend)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 005, 008 ; compte Resend ouvert par le porteur et clé saisie par lui dans la recette
- **Besoins** : périmètre point 1 ; architecture parties 8.3 (Resend), 9.2 ; ADR 005
- **Recette PO** : requise (e-mail reçu : objet, texte, expéditeur)
- **Branche** : `feature/012-envoi-reel-emails`

## Besoin (porteur)
« Google ou code par e-mail pour le professionnel » (décision 17.7). Sans envoi réel, le porteur ne peut pas se connecter à la recette.

## Objectif
En recette, le code de connexion du professionnel arrive vraiment dans sa boîte e-mail. Le faux reste utilisé en local et en test.

## Critères d'acceptation
- [ ] CA1 : implémentation Resend de l'interface `EmailSender` (`packages/integrations`), choisie par variable d'environnement ; aucun appel réel en test.
- [ ] CA2 : e-mail en `fr` ou `ar` selon la langue de l'interface, texte simple lisible sans images, au vouvoiement.
- [ ] CA3 : délai d'attente et 3 tentatives espacées ; échec → message clair à l'écran (« réessayez »), erreur journalisée sans l'adresse complète.
- [ ] CA4 : pas-à-pas pour le porteur dans `docs/deploiement.md` (ouvrir le compte, créer la clé, la saisir dans Render) ; aucune clé dans le dépôt.
- [ ] CA5 : limite notée : sans nom de domaine vérifié, Resend n'envoie qu'à l'adresse du titulaire du compte (à vérifier dans la documentation Resend le jour du ticket, avec la date) ; l'envoi à tous les professionnels vient avec le nom de domaine (ticket 028).
- [ ] CA6 : essai réel : le porteur reçoit le code sur sa boîte e-mail et se connecte à la recette, sur ordinateur et téléphone.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : e-mail lu sur téléphone et ordinateur
- [x] Hors ligne / réseau lent : service e-mail indisponible
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche) : e-mail en arabe affiché de droite à gauche

## Textes exacts
Repris du ticket 008 (`email.loginCode.subject`, `email.loginCode.body`) ; nom d'expéditeur : à fixer par le PO (dépend du nom du produit).

## Hors périmètre
- Tout autre e-mail (confirmation au client : partie 13.4).

## Questions au porteur
Aucune (compte gratuit jusqu'à 3 000 e-mails par mois).

## Décisions

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
