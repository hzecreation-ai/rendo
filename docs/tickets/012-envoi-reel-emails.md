# Ticket 012 — Branchement réel de l'envoi des e-mails (Resend)

- **Statut** : à faire
- **Taille** : S
- **Étape** : 3 — Ta page de présentation et le professionnel prêt en deux minutes
- **Ticket parent** : aucun
- **Dépendances** : 005, 008, 012-a, 012-b ; compte Resend ouvert par le porteur et clé saisie par lui dans la recette
- **Besoins** : périmètre point 1 ; architecture parties 8.3 (Resend), 9.2 ; ADR 005
- **Recette PO** : requise (e-mail reçu : objet, texte, expéditeur)
- **Branche** : `feature/012-envoi-reel-emails`

## Besoin (porteur)
« Google ou code par e-mail pour le professionnel » (décision 17.7). Sans envoi réel, le porteur ne peut pas se connecter à la recette.

## Objectif
En recette, le code de connexion du professionnel arrive vraiment dans sa boîte e-mail. Le faux reste utilisé en local et en test.

*Depuis le 2026-12-24, le code est dans les sous-tickets 012-a et 012-b, et le pas-à-pas dans le 028-c. Il ne reste ici que ce qui attend le compte Resend.*

## Critères d'acceptation
- CA1 (implémentation Resend, choisie par variable d'environnement) : **déplacé au 012-a**.
- CA2 (e-mail en `fr` ou `ar`, lisible sans images) : **déplacé au 012-b** ; l'affichage de droite à gauche dans une vraie messagerie se vérifie au CA6.
- CA3 (délai, 3 tentatives, journal sans adresse complète) : **déplacé au 012-a**.
- CA4 (pas-à-pas pour le porteur) : **déplacé au 028-c**.
- [ ] CA5 : limite confirmée à l'essai : sans nom de domaine vérifié, Resend n'envoie qu'à l'adresse du titulaire du compte ; l'envoi à tous les professionnels vient avec le nom de domaine (ticket 028).
- [ ] CA5 bis : `EMAIL_MODE=real`, `EMAIL_FROM` et `RESEND_API_KEY` (droits « envoi seulement ») saisis par le porteur dans Render.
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
- 2026-12-24, architecte (tri `docs/revues/2026-12-24-tri-code-sans-comptes-architecte.md`) : code sorti vers 012-a (client Resend, `EMAIL_MODE`) et 012-b (HTML minimal, texte de l'ajout d'adresse). Ce ticket devient le branchement : réglages, essai réel, recette PO de l'e-mail reçu.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
