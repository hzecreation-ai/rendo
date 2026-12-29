# Ticket 022 — La visio en un geste, sans rien installer (fiche parent)

- **Statut** : à faire
- **Besoins** : périmètre point 5 ; règle de conception 2 ; contexte d'usage (réseau mobile instable, client sur iPhone dans Safari) ; architecture parties 5.2 (`Appointment.videoRoomName`, `AccessLink`, `UsageEvent`), 6.1 (fenêtre d'accès), 7.1 (C5), 7.2 (P6), 8.2, 10, 11
- **ADR** : 003 (visio), 005 (liens personnels)

## Besoin (porteur)
« Ça me fait penser à Doctolib car tu peux réserver et faire ta visio le jour du rdv ! » (décision 1) ; « La visio s'ouvre en un geste depuis le rappel, sans rien installer » (décision 16.5) ; visio « intégrée, dans le navigateur, à deux, jamais enregistrée » (`CLAUDE.md`).

## Ce que tu pourras faire à la fin
Le jour d'un rendez-vous en visio, ton client appuie sur « Rejoindre la visio » dans son rappel WhatsApp et se retrouve face à toi, dans son navigateur, sans rien installer (Android ou iPhone). Toi, tu la rejoins depuis ton agenda, sur ordinateur ou dans l'appli. Si le réseau faiblit, on peut couper la caméra et continuer en audio. Rien n'est enregistré.

## Découpage
| Sous-ticket | Contenu | Ce qui change pour l'utilisateur | Taille | Statut |
|---|---|---|---|---|
| 022-a | Service LiveKit : interface, faux, serveur LiveKit local pour les tests, webhooks | rien (caché) | S | terminé, PR #45 |
| 022-b | Accès à la salle : fenêtre, jeton d'accès, 2 participants, comptage des minutes | rien (caché) | M | terminé, PR #51 |
| 022-c | Écran C5 « Visio » : entrée, salle à deux, caméra refusée | rien (caché : adresse refusée tant que la visio est cachée) | M | terminé, PR #54 |
| 022-e | Écran C5 : réseau faible, navigateur incompatible, refus du serveur (ajouté le 2026-12-14, découpage de 022-c) | rien (caché) | S | terminé, PR #60 |
| 022-d | Boutons « Rejoindre la visio » : rappel, écran C4, écran P6 | rien (caché derrière l'interrupteur) | S | terminé, PR #57 |
| 022-z | **Rendre visible** : LiveKit Cloud réel, essais Android et iPhone | la visio apparaît | S | à faire |

## Comment la fonction reste cachée
- Interrupteur `VIDEO_VISIBLE` = faux (défaut) : `/visio/{jeton}` répond « introuvable » ; les boutons « Rejoindre la visio » de C4 et P6 sont absents ; les rappels utilisent `rappel_sur_place` (ticket 004, CA6).
- Tests qui vérifient les deux positions de l'interrupteur.
- Le professionnel peut déjà choisir « visio » comme mode (ticket 010) : le rendez-vous est enregistré comme tel, sans salle tant que l'interrupteur est faux.

## Décisions communes à tous les sous-tickets
- 2026-12-14, architecte : en local, en test et en CI, la visio tourne contre un **serveur LiveKit local de développement** (logiciel libre, image Docker officielle, aucun compte nécessaire) ; LiveKit Cloud n'est branché qu'au 022-z. À vérifier dans la documentation officielle de LiveKit au ticket 022-a, avec la date.
- 2026-12-14, architecte : **aucun enregistrement** : aucune API d'enregistrement (« egress ») n'est importée ; test qui échoue sinon (ADR 003).

## Points à relire par un professionnel (domaine sensible)
Sans objet (domaine « courant »). Rappel : une consultation **médicale** en visio relève de la télémédecine (autorisation du ministère de la Santé) ; le produit ne la présente pas comme telle.
