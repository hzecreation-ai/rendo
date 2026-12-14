# Ticket 030 — Relire tout ce qui sera publié avant le premier envoi vers le dépôt public

- **Statut** : à faire
- **Taille** : S
- **Étape** : 2 — Le code en ligne et premier essai sur ton téléphone
- **Ticket parent** : aucun
- **Dépendances** : 001 (le dépôt local contient le squelette) ; réalisé par le `tech-lead`
- **Besoins** : décision 20.1 (dépôt GitHub public) ; règles « Secrets et données » et « Git » du porteur ; architecture partie 5.4 (dépôt public) ; ADR 002
- **Recette PO** : sans objet
- **Branche** : `chore/030-revue-depot-public`

## Besoin (porteur)
« Public » (décision 20.1). Tout ce qui est versionné sera visible de tous : avant le premier envoi, le tech-lead passe en revue ce qui sera publié, historique compris, et le porteur donne son accord (`CLAUDE.md`, « Règles propres au projet »).

## Objectif
Le porteur reçoit une liste claire de ce qui sera publié, de ce qui a été retiré ou corrigé, et de ce qui reste à décider ; il donne (ou non) son accord pour créer le dépôt public et faire le premier envoi. Rien n'est envoyé dans ce ticket.

## Critères d'acceptation
- [ ] CA1 : inventaire des fichiers suivis par Git sur toutes les branches locales, **et de tout l'historique** (fichiers supprimés depuis compris), consigné dans « Réalisation » (dossiers et types de fichiers, pas le contenu).
- [ ] CA2 : recherche de secrets sur tout l'historique (clés, jetons, mots de passe, fichiers `.env`, clés de signature) avec un outil reconnu lancé en local, commande et résultat notés ; aucun secret trouvé, ou chaque secret trouvé signalé au porteur pour qu'il le **révoque** (le retirer du dépôt ne suffit pas).
- [ ] CA3 : recherche de données personnelles du porteur et de tiers : adresses, numéros de téléphone, adresses e-mail, numéros de série, **chemins du poste de travail** (par exemple dans `CLAUDE.md` et dans `docs/decisions.md`, décision 12), noms de personnes réelles ; liste des endroits trouvés et correction proposée pour chacun.
- [ ] CA4 : liste des fichiers ou dossiers qui n'ont pas à être publics, avec une proposition pour chacun (garder, retirer du suivi, réécrire) : notes de recherche et rapports (`research_notes/`, `reports/` : textes de tiers, droits de reproduction), réglages des outils de travail (`.claude/`), `CLAUDE.md`, `docs/tableau.html`, tout fichier qui mentionne un autre projet du porteur.
- [ ] CA5 : contrôle de la règle « aucune mention d'IA dans les fichiers versionnés » (règles du porteur) sur tout le dépôt et l'historique des messages de commit ; chaque écart listé avec une proposition.
- [ ] CA6 : si une correction touche l'**historique** (fichier à faire disparaître des anciens commits), la méthode est proposée au porteur avant toute action (la règle « pas de réécriture » vaut pour une branche déjà poussée ; ici rien n'est encore poussé), avec ses effets.
- [ ] CA7 : `.gitignore` relu (`.env*` sauf `.env.example`, clés, fichiers de build, captures de test contenant des données) ; `.env.example` sans aucune valeur.
- [ ] CA8 : réglages de sécurité du futur dépôt listés pour le porteur, vérifiés dans la documentation officielle de GitHub le jour du ticket (date notée) : analyse des secrets (active d'office sur un dépôt public), blocage des envois contenant un secret (« push protection »), protection des branches `main` et `develop`, licence du code (question au porteur si un choix est nécessaire).
- [ ] CA9 : compte rendu au porteur en français simple : ce qui sera publié, ce qui a été corrigé, ce qu'il doit décider ; son accord (ou son refus) noté et daté dans « Décisions ».

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [ ] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : secret trouvé dans un ancien commit ; fichier personnel déjà supprimé mais présent dans l'historique
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)

## Textes exacts
Aucun texte visible dans le produit.

## Hors périmètre
- Créer le dépôt distant et faire le premier envoi : **actions du porteur**, après son accord.
- La CI GitHub (ticket 031).
- Modifier `CLAUDE.md` ou `docs/decisions.md` : le chef de projet le fait, avec l'accord du porteur, d'après ce compte rendu.

## Questions au porteur
- Celles que la revue fera apparaître (fichiers à garder ou non, licence), chacune avec une recommandation. À poser dans le compte rendu du CA9.

## Décisions
- 2026-12-14, architecte : relecture placée juste avant la création du dépôt public (étape 2), parce que la CI (031) et la recette (005) ont besoin du dépôt distant. Points déjà repérés à examiner : chemins du poste de travail dans `CLAUDE.md` et `docs/decisions.md` ; `CLAUDE.md` et `.claude/` décrivent l'équipe d'agents, ce qui touche la règle « aucune mention d'IA dans les fichiers versionnés » ; notes de recherche et rapports d'origine.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
