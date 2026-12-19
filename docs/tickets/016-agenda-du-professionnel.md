# Ticket 016 — Agenda du professionnel en trois affichages, jour, semaine, mois (écran P5, accueil ; fiche parent)

- **Statut** : terminé — tous les sous-tickets fusionnés dans develop (016-a PR #27, 016-b PR #29, 016-c PR #32)
- **Besoins** : périmètre point 3 (« le professionnel le voit aussitôt dans son agenda ») ; règle de conception 3 ; contexte d'usage (ordinateur au bureau, téléphone dehors) ; décisions 38, 40 (point 5) et 42 du porteur ; architecture parties 5.2 (`Appointment.bookedName`), 6.2, 7.2 (P5), 9.3
- **ADR** : 006 (heures) ; 007 (thèmes)
- **Maquette** : `docs/design/maquettes/p5-agenda.md` et `.html`, **version 2, validée par le porteur le 2026-12-15 (décision 42)**
- **Taille** : L au total (M jusqu'au 2026-12-15) ; découpée en trois sous-tickets M le 2026-12-15 (PO, sur proposition du designer, maquette P5 partie 11)

## Besoin (porteur)
« Gère tous tes rendez-vous clients en un seul endroit » (accroche, décision 5) ; « le pro, il sera sûrement sur son ordinateur, mais utilise aussi l'app mobile quand il est en dehors du bureau. Donc tout doit être soigné. » (décision 15.2) ; « lagenda peut s'afficher sur plusieur mode, jour semaine et mois » (décision 40) ; à la maquette version 2 (chaque appareil retient le dernier affichage choisi ; on peut consulter le passé) : « oui je valide » (décision 42).

## Ce que tu pourras faire à la fin
En ouvrant ton espace, tu arrives sur ton agenda : ta journée sur ton téléphone, ta semaine sur ton ordinateur. En haut, tu passes d'un geste à « Jour », « Semaine » ou « Mois », tu avances ou recules avec les flèches, et « Aujourd'hui » te ramène à aujourd'hui. Chaque appareil se souvient du dernier affichage que tu as choisi. Pour chaque rendez-vous, tu vois le nom de la personne, l'heure, visio ou sur place, et s'il est réservé, confirmé ou annulé. Un rendez-vous qui vient d'être pris apparaît en moins de 30 secondes, sans recharger la page, même s'il tombe en dehors de ce que tu regardes. Le bouton « Votre lien de réservation » reste en haut, et le menu (Agenda, Votre lien, puis Clients et Réglages quand ils arrivent) est en place.

## Découpage
| Sous-ticket | Contenu | Ce qui change pour l'utilisateur | Taille | Statut |
|---|---|---|---|---|
| 016-a | Affichage **Jour**, menu du professionnel, bouton du lien, états vides, mise à jour toutes les 30 s, encadré « nouveau » ; **sélecteur** Jour / Semaine / Mois, flèches, « Aujourd'hui », **mémoire par appareil** et adresse `?view=&date=` construits mais cachés | l'agenda réel remplace l'agenda provisoire, **en affichage Jour** sur téléphone comme sur ordinateur | M | à faire |
| 016-b | Affichage **Semaine** : grille sur ordinateur, jours l'un sous l'autre sur téléphone | rien de plus (caché derrière l'interrupteur) | M | à faire |
| 016-c | Affichage **Mois** (grille, liste à 320 px et à 200 %) puis **rendre visible** : interrupteur allumé, ouverture en Semaine sur ordinateur, captures des trois affichages, recette PO sur appareil | le sélecteur apparaît : Jour, Semaine, Mois | M | en revue |

Ordre : 016-a d'abord (il débloque 018, 019 et 020). 016-b et 016-c peuvent être développés en parallèle après 016-a (composants différents) ; 016-c est fusionné **après** 016-b, et l'interrupteur n'est allumé qu'à ce moment-là.

## Comment la fonction reste cachée
- Interrupteur `AGENDA_VIEWS_VISIBLE` = faux (défaut) jusqu'au 016-c (nom et forme à confirmer par l'architecte, question 5 du 016-a) :
  - pas de sélecteur Jour / Semaine / Mois ; l'agenda s'ouvre en **Jour** sur tous les appareils ;
  - `?view=week` et `?view=month` sont ignorés sans erreur (affichage Jour, à la date demandée) ; `?date=` marche ;
  - le cookie de mémoire n'est ni lu ni écrit.
- Les flèches, « Aujourd'hui » et le titre de la période sont **visibles dès 016-a** (ils servent à l'affichage Jour).
- Tests qui vérifient les deux positions de l'interrupteur (016-a pour « faux », 016-c pour « vrai »).
- Pourquoi un interrupteur plutôt qu'un sélecteur qui grandit (« Jour », puis « Jour, Semaine », puis les trois) : le porteur a validé les trois affichages ensemble ; un sélecteur incomplet en recette poserait des questions inutiles, et l'ouverture « Semaine sur ordinateur » (décision 40) n'a de sens qu'avec la semaine. À confirmer par l'architecte (question 5 du 016-a).
- **Confirmé le 2026-12-15 (architecte, ADR 008)** : interrupteur, variable d'environnement `AGENDA_VIEWS_VISIBLE` lue par le serveur à chaque requête, avec une valeur par défaut écrite dans le code (faux jusqu'au 016-c, qui la passe à vrai) ; détail dans la réponse 5 du 016-a.

## Décisions communes à tous les sous-tickets
- 2026-12-15, PO (décision 38 du porteur, ticket 011-b) : **l'accès au lien ne doit pas disparaître** quand cet écran remplace l'agenda provisoire. L'inscription se termine sur l'agenda, et le lien n'est plus une étape : l'agenda est donc l'endroit où le professionnel le retrouve.
  - L'agenda garde un bouton « Votre lien de réservation » vers `/pro/lien`, **visible sans défiler**, sur téléphone comme sur ordinateur, dans les trois affichages.
  - **État vide** : ce bouton est l'action principale (bouton plein), avec le texte d'accompagnement du 011-b.
  - **Avec des rendez-vous** : l'action principale reste « ouvrir un rendez-vous » (règle 3) ; le bouton du lien reste présent, en bouton secondaire (contour), en haut de l'agenda.
  - **Navigation** : la maquette P5 ajoute l'entrée « Votre lien » au menu ; elle s'ajoute au bouton, elle ne le remplace pas.
- 2026-12-15, architecte (ticket 010) : un professionnel qui abandonne sur P3 arrive sur un agenda sans aucune plage. **Tranché par le PO le 2026-12-15 avec la maquette P5** (état 4b) : agenda sans créneaux ni rendez-vous → carte « Vous n'avez pas encore de créneaux. » et bouton plein « Indiquer vos créneaux » vers P3 ; le lien en contour. Pas d'étape de plus dans `getProOnboardingStep`.
- 2026-12-15, architecte (ticket 015, question 5) : l'agenda montre **`Appointment.bookedName`**, le nom tapé par le client pour ce rendez-vous (la personne attendue), et non le nom de la fiche client. Vaut pour les trois affichages, les annonces et l'encadré « nouveau ».
- 2026-12-15, PO (décision 42 du porteur et maquette P5 version 2, partie 11) : points du designer tranchés.
  1. **Mémoire du choix : par appareil** (validé par le porteur, décision 42). Raison : la décision 40 fixe « jour sur téléphone, semaine sur ordinateur » ; une mémoire commune au compte l'effacerait au premier choix.
  2. **Passé consultable** (validé par le porteur, décision 42) : jours, semaines et mois passés se voient avec les flèches, mêmes données, en « Passé ». Rien de nouveau n'est gardé ; l'historique par client reste la fiche client (019).
  3. **Encadré « nouveau » hors période, « Prochain rendez-vous » et « Voir ce jour » : confirmés.** Ce n'est pas une fonction nouvelle, c'est la façon de tenir le point 3 du périmètre (« le professionnel le voit aussitôt ») quand le rendez-vous tombe hors de l'affichage. Précision du PO : quand plusieurs rendez-vous nouveaux sont hors période, l'encadré dit leur nombre **et** mène au plus proche (texte `proAgenda.newAppointmentsBanner`, ticket 016-a) ; sans ce lien, le professionnel ne saurait pas où les trouver. Petit écart avec la planche (« 3 nouveaux rendez-vous. » sans lien), à reporter par le designer dans l'historique de la maquette.
  4. **« Prochain rendez-vous »** = le premier rendez-vous non annulé qui commence après la fin de la période affichée **et** après maintenant (jamais un rendez-vous passé, même en regardant un jour passé). S-037.
  5. **Mot court « Annulé » dans la grille de la semaine : accepté.** Le détail (« Annulé par le client », « Annulé par vous ») reste dans le nom lu par le lecteur d'écran, dans l'affichage Jour et sur l'écran du rendez-vous (P6).
  6. **« Nouveau »** : seulement pendant que la page est ouverte (proposition par défaut du designer), pas « depuis la dernière visite » : rien à garder de plus ; la notification sur le téléphone (024) prévient le professionnel quand l'appli est fermée. À revoir après le pilote si besoin. S-036.
  7. **Textes** : relus par le PO le 2026-12-15 (tableaux des sous-tickets, colonne « Relu PO ») ; retouches marquées dans les tableaux (cas zéro de `dayCount`, pluriels arabes de « nouveaux rendez-vous », « cette semaine-là » et « ce mois-là », phrase d'aide du mois raccourcie) et quelques clés ajoutées (`todayDay` à la place de `today`, `a11y.new`, `a11y.past`, `newAppointmentsBanner`, `todayHeading`, `monthTodayLabel`, `monthListItem`) ; `proAgenda.retry` remplacé par `common.retry` qui existe déjà ; **l'arabe reste à faire relire par un locuteur natif** avant la publication publique (ne bloque pas le développement).

## Points à relire par un professionnel (domaine sensible)
Sans objet (domaine « courant »). Valeurs [P] de ce chantier : S-034 à S-037 (`docs/sources.md`).
