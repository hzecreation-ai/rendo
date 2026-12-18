# Ticket 022-z — Rendre visible la visio : LiveKit Cloud réel, essais Android et iPhone

- **Statut** : à faire
- **Taille** : S
- **Étape** : 6 — La visio
- **Ticket parent** : 022
- **Dépendances** : 022-a à 022-e ; 021-z (rappels réels) ; 005 ; compte LiveKit Cloud ouvert par le porteur (projet de recette en région « Union européenne (Francfort) ») et clés saisies par lui ; iPhone emprunté pour l'essai
- **Besoins** : périmètre point 5 ; architecture parties 8.2, 11 (essais manuels), 12.4 ; ADR 003 ; décision 17.11 (iPhone emprunté)
- **Recette PO** : requise (séance réelle, en `fr` et `ar`)
- **Branche** : `feature/022-z-visio-reelle`

## Besoin (porteur)
« La visio s'ouvre en un geste depuis le rappel, sans rien installer » (décision 16.5) ; « iPhone pour les essais : emprunté au besoin » (décision 17.11).

## Objectif
En recette, la visio fonctionne avec LiveKit Cloud ; le rappel WhatsApp porte le bouton « Rejoindre la visio » ; une vraie séance est faite entre l'ordinateur du porteur et un téléphone Android, puis un iPhone.

## Critères d'acceptation
- [ ] CA1 : pas-à-pas pour le porteur dans `docs/deploiement.md`, vérifié dans la documentation officielle de LiveKit le jour du ticket (date notée) : créer le compte et le projet de recette en région UE, créer les clés, déclarer l'adresse du webhook ; aucune clé dans le dépôt.
- [ ] CA2 : `VIDEO_VISIBLE=vrai` en recette ; modèle `rappel_visio` accepté par Meta et utilisé.
- [ ] CA3 : essai réel noté dans le ticket : rappel reçu sur le téléphone du porteur → « Rejoindre la visio » → un geste jusqu'à l'écran d'entrée → séance avec le professionnel sur ordinateur ; image et son dans les deux sens ; caméra coupée puis rallumée ; raccrocher.
- [ ] CA4 : même essai côté client sur iPhone (Safari) ; et côté professionnel dans l'appli Android si le ticket 025 est fait (sinon noté « à refaire au ticket 025 »).
- [ ] CA5 : essai sur réseau mobile (4G), et en coupant le réseau quelques secondes : reconnexion ou message « Réessayer ».
- [ ] CA6 : minutes comptées pour le bon professionnel (vérifié en base) ; consommation de données d'une séance notée (entrée de l'hypothèse « 0,7 Go par séance », partie 8.4).
- [ ] CA7 : aucun enregistrement côté LiveKit (vérifié dans la console LiveKit).

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : téléphone et ordinateur
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : vrai réseau mobile, vrais appareils
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant) : TalkBack sur Android, VoiceOver sur iPhone
- [x] Réseau lent

## Textes exacts
Ceux des tickets 022-c et 022-d ; modèle `rappel_visio` du ticket 021-c.

## Hors périmètre
- Projet LiveKit de production (ticket 028).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO (avis) : taille S gardée pour le code, mais le plan prévoit le temps des essais avec le porteur (Android, iPhone emprunté, 4G).

- 2026-12-18 : **premier essai réel réussi en recette** (gratuite). Le porteur a créé un projet LiveKit Cloud gratuit, posé lui-même `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_MODE=real`, `VIDEO_VISIBLE=true` et `STAGING_MANAGE_LINK_VISIBLE=true` (ticket 044) sur `rendo-recette`, puis fait une visio à deux. Ses mots : « j'ai testé la videconference, c'est ok ». Ne remplace pas les vérifications de ce ticket (production, tâche planifiée, webhook LiveKit, iPhone).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
