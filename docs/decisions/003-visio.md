# ADR 003 — Service de visio

- **Statut** : accepté (2026-12-14, par le porteur : « Je valide tout »)
- **Besoins** : périmètre point 5 « la visio s'ouvre en un geste depuis le rappel, sans rien installer » ; règle de conception 2 ; décision 13.4 (visio incluse dans l'abonnement, plafond après le pilote). ADR liées : 001, 004.
- **Ticket** : à créer au découpage (salle de visio).

## Contexte
Visio à deux (le professionnel et son client), dans le navigateur, sans compte ni installation pour le client, iPhone compris ; pas d'enregistrement ; interface en français et en arabe (droite à gauche) et accessible ; réseau mobile parfois instable ; coût par séance faible car inclus dans un abonnement de 50 à 150 DH ; compter les minutes par professionnel.

Documentation vérifiée le 2026-12-14 :
- Daily : 10 000 minutes gratuites par mois, puis 0,0040 USD par minute-participant (10 001–100 000), dégressif ; audio seul 0,00099 USD ; pas de frais fixe — https://www.daily.co/pricing/video-sdk/
- Daily Prebuilt (salle toute faite) : langues proposées da, de, en, es, fi, fr, it, jp, ka, nl, no, pl, pt, pt-BR, ru, sv, tr — **pas d'arabe** — https://docs.daily.co/reference/daily-js/instance-methods/set-daily-lang ; Safari iOS 14.3+ pris en charge — https://docs.daily.co/reference/daily-js/static-methods/supported-browser.md
- Whereby Embedded : offre gratuite limitée à 30 minutes par réunion ; Build 10,99 USD/mois avec 2 000 minutes puis 0,0042 USD/min — https://whereby.com/information/embedded/pricing ; langues proposées [NON VÉRIFIÉ]
- LiveKit Cloud : Build gratuit (5 000 minutes, 50 Go) ; Ship 50 USD/mois (150 000 minutes, 250 Go, puis 0,0005 USD/min et 0,12 USD/Go) ; Scale 500 USD/mois (1,5 M minutes, 3 To, puis 0,0004 USD/min et 0,10 USD/Go) — https://livekit.com/pricing
- LiveKit : composants React tout faits (`VideoConference`, `PreJoin`) et briques de base — https://docs.livekit.io/reference/components/react/ ; webhooks signés `participant_joined`, `participant_left`, `room_finished`… — https://docs.livekit.io/home/server/webhooks/ ; données de projet stockables en UE (Francfort) — https://docs.livekit.io/deploy/admin/regions/data-residency ; épinglage du trafic en Europe réservé à l'offre Scale — https://docs.livekit.io/deploy/admin/regions/region-pinning.md
- Versions : livekit-client 2.26.3, @livekit/components-react 2.9.26, livekit-server-sdk 2.20.2 (registre npm).
- Zoom Video SDK (0,0035 USD/min, 10 000 minutes offertes) et Jitsi as a Service (facturé par utilisateur actif mensuel, 99 USD pour 300) : chiffres des notes de recherche du 2026-12-13 [NON REVÉRIFIÉS ce jour].

## Options
Coûts pour une séance de 45 minutes à deux (90 minutes-participant, ≈ 0,7 Go de données [ESTIMATION]), 1 USD ≈ 10,1 DH.

1. **Daily (salle toute faite « Prebuilt »)** : le moins de travail ; ≈ 0,36 USD ≈ 3,6 DH la séance ; 10 000 minutes gratuites (≈ 110 séances par mois). **Rejetée** : pas d'interface en arabe, alors que l'arabe est exigé dès le lancement ; il faudrait de toute façon construire notre interface (Daily « call object »), et le coût est ≈ 2 fois celui de LiveKit.
2. **Whereby Embedded** : salle toute faite, ≈ 0,38 USD la séance plus 10,99 USD/mois ; offre gratuite limitée à 30 minutes. Rejetée : coût, arabe non vérifié.
3. **Zoom Video SDK** : ≈ 0,32 USD la séance ; interface à construire ; marque Zoom. Rejetée : même travail que LiveKit pour un coût plus élevé.
4. **Jitsi** (géré : facturé par utilisateur actif, défavorable quand chaque professionnel a beaucoup de clients différents ; ou hébergé par nous : serveur relais à maintenir). Rejetée.
5. **Lien Google Meet** (comme l'ancien projet) : le client et le professionnel quittent l'outil, le professionnel doit avoir un compte Google, pas de comptage. Rejetée : contraire à « intégrée, en un geste ».
6. **LiveKit Cloud + interface construite avec `@livekit/components-react`** : **retenue**. ≈ 0,05 USD de minutes + ≈ 0,07–0,08 USD de données ≈ **0,12 USD ≈ 1,2 DH la séance** au-delà des forfaits ; interface à nous (arabe, droite à gauche, gros boutons, lecteur d'écran) à partir de composants fournis ; logiciel libre (LiveKit Server) qu'on pourrait héberger plus tard si les prix changent ; webhooks pour compter les minutes.

## Décision
- **LiveKit Cloud**, projet créé avec la **région de données « Union européenne (Francfort) »** ; un projet pour la recette, un pour la production.
- Le serveur crée une salle par rendez-vous (nom aléatoire, **2 participants maximum**, fermeture automatique quand elle est vide) et délivre un **jeton d'accès court** seulement pendant la fenêtre d'accès (15 min avant, 30 min après la fin, réglable) à la personne qui présente le lien personnel du rappel ou est le professionnel connecté.
- Interface : écran d'entrée (aperçu caméra et micro, bouton **Entrer**), puis salle à deux tuiles avec trois boutons (micro, caméra, raccrocher), en fr et ar.
- Réseau faible : diffusion en plusieurs qualités, réception adaptative, reconnexion automatique (options par défaut de LiveKit à garder actives) ; résolution maximale 540p ; couper la caméra = audio seul.
- **Aucun enregistrement** : aucune fonction d'enregistrement (« egress ») n'est appelée dans le code.
- Comptage : webhooks LiveKit → `UsageEvent` (minutes-participant par professionnel).

## Choix du porteur
Aucun choix propre à la visio ; le budget du pilote est la question 10 de l'architecture.

**Réponse du porteur (2026-12-14)** : « Je valide tout » ; budget du pilote accepté (question 10).

## Conséquences
- \+ Coût par séance environ deux à trois fois plus bas que les autres services ; marge préservée pour un abonnement de 50 à 150 DH.
- \+ Interface entièrement en arabe et accessible, parce que c'est la nôtre.
- \+ Porte de sortie : LiveKit est un logiciel libre.
- − Une interface de visio à construire et tester (bornée : deux personnes, trois boutons).
- − Au-delà de 5 000 minutes par mois (≈ 55 séances), passage à l'offre Ship à 50 USD/mois : saut de coût pendant le pilote.
- − Le coût dépend des données consommées (hypothèse 0,7 Go par séance) : à mesurer au pilote.
- − Le flux passe par le serveur LiveKit le plus proche, sans garantie qu'il soit en Europe (transfert à déclarer à la CNDP).
- Garde-fou : test qui échoue si le code importe une API d'enregistrement LiveKit ; tests des règles de fenêtre d'accès et du maximum de 2 participants ; essai manuel sur Android/Chrome et iPhone/Safari avant le pilote.
