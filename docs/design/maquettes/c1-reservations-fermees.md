# Maquette — C1 Réservations fermées (ticket 059-i)

*Version 1 du 2026-12-28, rédigée par le designer. Statut : **validé par le porteur le 2026-12-28** (décision 58). Textes : fixés par le product-owner (`docs/revues/2026-12-28-admin-abonnement-po.md`, partie 4) ; l'arabe est à faire relire par une personne de langue maternelle arabe.*
*Planche : `c1-reservations-fermees.html`. Sources : décision 57 ; `docs/besoins.md` partie 10 (US-C1, US-C2) ; ADR 010 ; `c1-choisir-un-creneau.md`, `c2-vos-coordonnees.md`.*

---

## 1. Problème
Un client ouvre le lien reçu sur WhatsApp. Il ne peut pas réserver. Il doit le comprendre tout de suite, ne pas croire à une panne, ne pas s'inquiéter pour un rendez-vous déjà pris, et ne rien apprendre sur les affaires du professionnel.

## 2. Proposition
- En-tête et bas de page de C1, dans le thème du professionnel.
- À la place des jours et des heures : une icône de calendrier, un titre, deux phrases.
- **Pendant une réservation** : à l'appui sur « Réserver », le client revient sur cette page, où l'erreur remplace la première phrase.

## 3. Justification
- **Calendrier neutre** : une croix, un cadenas ou du rouge feraient chercher un fautif.
- **Pas de bouton** : rien d'utile à proposer ici. « Mes rendez-vous » reste en bas de page.
- **Retour sur la page fermée plutôt que sur le formulaire** : le formulaire garderait un bouton « Réserver » qui échoue à chaque appui. C'est déjà ce que fait un créneau pris entre-temps. Le ticket 059-i (CA3) est aligné ; validé par le porteur le 2026-12-28 (décision 58).

## 4. Action principale
Aucune.

## 5. États
| État | Ce qu'on voit | Planche (`id`) |
|---|---|---|
| Fermé, `fr` | Titre et deux phrases | `c1-ferme-ordi`, `c1-ferme-tel` |
| Fermé, `ar` | Idem, de droite à gauche | `c1-ferme-ar-tel` |
| Nom et métier très longs, 320 px | Retour à la ligne | `c1-ferme-320-tel` |
| 200 % | Initiales et icône effacées, textes entiers | `c1-ferme-200-tel` |
| Fermé pendant la réservation | Encadré d'erreur | `c1-ferme-erreur-tel`, `c1-ferme-erreur-ar-tel` |
| Chargement, hors ligne, erreur de lecture | Ceux de C1, inchangés | `c1-choisir-un-creneau.html` |

### Nouveau (décision 59) : professionnel sans visio — aucun écran nouveau
La planche ne change pas ; rien de plus à valider ici.

| Situation (US-C3) | Ce que voit le client |
|---|---|
| Des plages sur place existent | C1 habituel, « Sur place » à côté de chaque heure (`c1-choisir-un-creneau.html`) |
| Aucune plage sur place | Cette page, mêmes textes (`c1-ferme-tel` et les autres vues) |
| La visio ferme pendant la réservation | C1 avec `booking.error.slotUnavailable` ; cette page avec son erreur s'il n'y a aucune plage sur place (`c1-ferme-erreur-tel`) |

Critère : la page est identique que l'arrêt vienne d'une suspension ou de l'absence de plage sur place. Rien n'y parle de visio ni de formule.

## 6. Clavier et lecteur d'écran
- Ordre : langue, titre (`h1`), phrases, bas de page. Icône et initiales cachées au lecteur d'écran.
- Erreur : `role="alert"`, focus dessus à l'arrivée.
- Nom du professionnel dans un `<bdi>` au milieu d'une phrase arabe.

## 7. Thèmes, mode sombre, police, petit écran
Argile, Nuit et safran, Encre : mêmes places. `color-scheme: light`. Aucun défilement horizontal à 320 px ni à 200 %.

## 8. Critères d'acceptation (en plus de ceux du ticket)
1. Aucun bouton, aucune durée, aucun jour, aucune heure, aucune mention « heure du Maroc » sur la page.
2. Page identique pour les deux suspensions.
3. Si la question 5 est acceptée : après l'envoi de C2, la page porte `booking.error.closed` à la place de `booking.closed.text` ; recharger la page fait disparaître l'erreur ; aucun rendez-vous n'est créé.
4. Marche sans JavaScript.
5. axe sans violation critique ou sérieuse, trois thèmes, `fr` et `ar`.

## 9. Textes
`booking.closed.pageTitle`, `.title`, `.text`, `.existing`, `booking.error.closed` : avis du PO. Bas de page existant. Aucun texte manquant.

## 10. Ce qui n'a pas pu être vérifié
- La planche n'a été ouverte dans aucun navigateur, ni dans celui de WhatsApp.
- Les textes arabes, non relus par une personne de langue maternelle arabe. Polices des thèmes : celles du système.

## Historique
- 2026-12-28 — création (designer).
- 2026-12-28 — la page sert aussi au professionnel sans visio et sans plage sur place (décision 59) ; planche inchangée (designer).
