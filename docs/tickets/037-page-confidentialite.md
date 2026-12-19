# Ticket 037 — Page « confidentialité »

- **Statut** : à faire
- **Taille** : S
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Ticket parent** : aucun
- **Dépendances** : 032-b (identité du produit sur les pages communes) ; 036 (page `/suppression-compte`, à laquelle elle renvoie) ; textes fixés par le PO d'après la partie 9 de l'architecture ; **nom du responsable et adresse de contact choisis par le porteur** (voir `docs/tickets/LISEZMOI.md`) ; maquette validée
- **Besoins** : décision 20.2 (« Page "confidentialité" : Oui ») ; Google Play, règle « User Data » (S-015) ; CNDP, information des personnes dans un formulaire (S-014) ; architecture parties 7.0, 9
- **Recette PO** : requise (tous les textes)
- **Maquette** : `docs/design/maquettes/confidentialite.html` et `.md` (designer, 2026-12-19 ; structure, places des textes et des réglages, textes proposés à réécrire par le PO) — à valider par le porteur
- **Branche** : `feature/037-page-confidentialite`

## Besoin (porteur)
« Oui » (décision 20.2). Google Play l'exige pour publier une appli : lien dans la fiche du Play Store **et** dans l'appli ; la CNDP demande d'informer les personnes qui laissent leurs coordonnées dans un formulaire (avis du PO).

## Objectif
Une page publique, simple, en français et en arabe, au vouvoiement, dit qui édite le produit et comment le joindre, quelles données sont gardées, pourquoi, où elles vont, combien de temps, et comment les corriger ou les supprimer. Elle est accessible depuis les endroits où l'on donne ses données.

## Critères d'acceptation
- [ ] CA1 : page `/confidentialite` (identité du produit), en `fr` et `ar`, en HTML (pas un PDF), accessible sans compte ; texte fixé par le PO.
- [ ] CA2 : contenu minimal : responsable (nom choisi par le porteur) et moyen de contact ; données gardées (partie 9.1) ; finalités ; destinataires et pays (partie 9.2 : hébergeur en Europe, Meta, LiveKit, Resend, Google) ; durées de conservation (dont celle des sauvegardes, notée au ticket 036) ; droits d'accès, de rectification, d'opposition et d'effacement, et comment les exercer (P11, fiche client chez le professionnel, `/suppression-compte`, contact) ; emplacement du numéro de récépissé de la CNDP, à compléter quand le porteur l'aura.
- [ ] CA3 : liens vers cette page depuis C2 (mention d'information, ticket 015), P1, les Réglages (P9), la page de présentation (033) et `/suppression-compte` (036) ; dans l'appli Android, accessible depuis les Réglages.
- [ ] CA4 : adresse de la page notée dans `docs/deploiement.md` pour la fiche du Play Store (026) et l'écran d'autorisation Google (028).
- [ ] CA5 : page indexable en production ; date de dernière mise à jour affichée.
- [ ] CA6 : tests automatiques (page servie, liens présents depuis chaque écran cité, Playwright `fr` et `ar`, axe) ; suite complète verte ; captures validées par le porteur.

## Conditions de vérification
- [ ] Thème clair et thème sombre (thème sombre hors V1)
- [x] Identité du produit (pas de thème de professionnel), avec le test « pas de thème de professionnel » (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [ ] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : texte long en arabe
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : client qui ouvre le lien depuis le formulaire, sur téléphone
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `privacy.title` / `privacy.updatedAt` | à fixer par le PO (fr, ar) | ☐ |
| `privacy.section.*` (responsable, données, finalités, destinataires, durées, droits, contact, CNDP) | à fixer par le PO | ☐ |
| `common.privacyLink` (lien depuis les autres écrans) | à fixer par le PO | ☐ |

## Hors périmètre
- Bandeau de consentement aux cookies : seuls des cookies nécessaires (session, langue) sont prévus ; à revoir si un outil de mesure d'audience est ajouté (non prévu).
- Conditions générales d'utilisation (non demandées).
- La formalité auprès de la CNDP : action du porteur.

## Questions au porteur
- Le nom affiché comme responsable et l'adresse de contact sont publics : voir la question dans `docs/tickets/LISEZMOI.md`.

## Décisions
- 2026-12-18, PO (recette du ticket 035) : ajouter le cookie `rdv_client_deleted` à la liste des cookies nécessaires (espace du professionnel seulement). Texte proposé : « le nom du client que vous venez de supprimer, gardé une minute au plus pour afficher la confirmation, puis effacé ». Texte exact (fr, ar) à fixer avec le reste de la page.
- 2026-12-17, PO (`docs/revues/2026-12-17-maquette-c5-visio-po.md`, S-050) : la page dit que la visio n'est jamais enregistrée (ni image ni son) ; qu'elle passe par le service LiveKit (destinataire, pays à préciser) ; que le service compte seulement la durée de la visio par professionnel ; et qu'il ne peut pas empêcher l'autre personne de filmer son propre écran. Texte exact à écrire avec le reste de la page.
- 2026-12-16, PO (`docs/revues/2026-12-16-maquettes-etape-5-po.md`, ticket 021-f) : la page dit aussi que le professionnel voit l'état des messages WhatsApp envoyés au client (envoyé, reçu, lu) et sa réponse au rappel ; « lu » dépend du réglage de confirmation de lecture du client dans WhatsApp. Texte exact à écrire avec le reste de la page.
- 2026-12-15, chef de projet (ticket 016-a, architecte) : ajouter le cookie `agendaView` à la liste des cookies de la page « confidentialité ». Texte proposé : « l’affichage de l’agenda choisi sur cet appareil, gardé un an ».
- 2026-12-14, PO (avis) : page simple, `fr` et `ar`, vouvoiement, textes écrits par le PO d'après la partie 9 de l'architecture ; ticket placé à l'étape 8, avant 026 ; liens depuis C2, P1 et les Réglages.
- 2026-12-15, PO (décision 34 du porteur) : la page cite, pour le professionnel, l'adresse e-mail **et le numéro WhatsApp, tous deux obligatoires**, gardés pour la connexion ; le numéro n'est jamais montré à ses clients ; il est transmis à Meta quand un code est envoyé sur WhatsApp (à partir de l'étape 9). Pour le client qui crée un compte : son numéro ou son adresse e-mail (au choix), transmis à Meta ou au service d'envoi des e-mails pour le code. Texte final écrit par le PO au moment du ticket.

### Décision du porteur sur le contact
- 2026-12-18, porteur : **adresse de contact** = son e-mail actuel, pour l’instant (à remplacer par `contact@rendo.ma` quand le domaine sera pris). Elle n’est écrite dans **aucun fichier du dépôt** (dépôt public) : c’est un réglage du site, `CONTACT_EMAIL`, saisi par le porteur dans Render ; en local et dans les tests, une adresse fictive. Le code lit ce réglage pour remplir `{contact}`.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
