# Ticket 022-d — Boutons « Rejoindre la visio » : rappel, écran C4, écran P6

- **Statut** : en cours
- **Taille** : S
- **Étape** : 6 — La visio
- **Ticket parent** : 022
- **Dépendances** : 018, 021-c, 021-e, 022-c ; maquettes des écrans C4 et P6 (bouton visio) validées
- **Besoins** : périmètre point 5 ; règle de conception 2 ; architecture parties 7.1 (C4), 7.2 (P6), 8.1 (bouton lien du rappel) ; ADR 003, 004
- **Recette PO** : requise (moment où le bouton apparaît, textes)
- **Branche** : `feature/022-d-boutons-visio`

## Besoin (porteur)
« La visio s'ouvre en un geste depuis le rappel » (règle de conception 2).

## Objectif
Pour un rendez-vous en visio, le bouton « Rejoindre la visio » devient l'action principale sur C4 (client) et P6 (professionnel) pendant la fenêtre d'accès, et le rappel utilise le modèle `rappel_visio` ; tout reste derrière l'interrupteur `VIDEO_VISIBLE`.

## Critères d'acceptation
- [ ] CA1 : C4 et P6 : pendant la fenêtre d'accès d'un rendez-vous en visio, « Rejoindre la visio » est l'action principale (« Annuler » passe en second) ; avant, l'heure d'ouverture est indiquée.
- [ ] CA2 : rappel : avec l'interrupteur vrai, un rendez-vous en visio reçoit `rappel_visio` avec son lien `JOIN_VIDEO` ; avec l'interrupteur faux, `rappel_sur_place` (test des deux).
- [ ] CA3 : P5 (agenda) : un rendez-vous en visio dont la fenêtre est ouverte est signalé et mène à P6 en un geste.
- [ ] CA4 : tests (deux positions de l'interrupteur, avant / pendant / après la fenêtre, Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite de C4 et P6 avec le bouton, axe dans chaque thème (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-17 (`docs/revues/2026-12-17-maquette-c5-visio-po.md`, partie 3.3). `{heure}` avec `time.oneZone` côté client, sans mention côté professionnel (S-026). Arabe à faire relire par un locuteur natif.

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `clientAppointment.joinVideo` / `proAppointment.joinVideo` | Rejoindre la visio | الانضمام إلى الفيديو *(= bouton du rappel, `whatsapp.button.joinVideo`)* | ☑ 2026-12-17 |
| `appointment.videoOpensAt` | La visio ouvrira à {heure}, sur cette page. | ستُفتح مكالمة الفيديو على الساعة {heure}، في هذه الصفحة. | ☑ 2026-12-17 |
| `clientAppointment.videoNoInstall` | Rien à installer. | لا حاجة لتثبيت أي شيء. | ☑ 2026-12-17 |
| `appointment.videoOpenNow` *(phrase et annonce `role="status"`, aussi sur la page « trop tôt » du 022-e)* | La visio est ouverte. | مكالمة الفيديو مفتوحة الآن. | ☑ 2026-12-17 |
| `proAgenda.videoOpenNow` | Visio ouverte | الفيديو مفتوح | ☑ 2026-12-17 |
| page de présentation, `section.clients.exampleJoin` (ar seulement, **corrigé**) | *(inchangé)* Rejoindre la visio | الانضمام إلى الفيديو *(au lieu de « الانضمام إلى مكالمة الفيديو » : l'exemple montre le vrai bouton du rappel)* | ☑ 2026-12-17 |

## Hors périmètre
- Branchement réel et essais sur appareils (022-z).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : `rappel_visio` garde **trois boutons** (« Je confirme », « J'annule », « Rejoindre la visio »), tous visibles ; le lien vers C4 est dans le texte du message (ticket 021-c, S-007).
- 2026-12-17, designer : maquette des boutons prête, **à valider par le porteur** : `docs/design/maquettes/c5-visio.html`, partie 6 (C4 avant, pendant et après le début de la fenêtre ; P6 ordinateur et téléphone ; étiquette « Visio ouverte » dans l'agenda) et fiche `c5-visio.md` (partie 2.5, critères 14 à 17, textes proposés à fixer par le PO). Question 3 au porteur (« Je confirme » disparaît dans la fenêtre) dans `docs/design/maquettes/LISEZMOI.md`.
- 2026-12-17, PO (`docs/revues/2026-12-17-maquette-c5-visio-po.md`) : textes fixés (tableau ci-dessus), dont une ligne de la page de présentation (ticket 033, livré) à corriger dans ce ticket. Réponse au designer : si « Je confirme » disparaît de C4 pendant la fenêtre, **le statut ne change pas** (« Réservé » reste « Réservé ») ; rejoindre la visio **ne vaut pas confirmation** ; le bouton « Je confirme » du rappel reste accepté jusqu'à l'heure de début (S-021) ; « Annuler le rendez-vous » reste à contour jusqu'au début (S-049). À tester : un rendez-vous « Réservé » rejoint en visio reste « Réservé ». Recommandation au porteur : oui à la question 3.
- 2026-12-17, porteur (décision 46) : maquette C5 validée, oui aux cinq questions (demande d'accès dès l'arrivée, « Entrer dans la visio » gardé, « Je confirme » qui disparaît pendant la fenêtre sans changer le statut, page « trop tôt » qui s'ouvre seule à l'heure, « Raccrocher » sans confirmation).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
