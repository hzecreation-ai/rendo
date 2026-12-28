# Maquette — P3 Vos créneaux sans visio

*Version 1 du 2026-12-28, rédigée par le designer. Statut : **validé par le porteur le 2026-12-28** (décisions 59 et 60). Textes : fixés par le product-owner (`docs/revues/2026-12-28-deux-formules-po.md`, partie 4) ; l'arabe est à faire relire par une personne de langue maternelle arabe.*
*Planche : `p3-sans-visio.html`. Sources : décision 59 ; `docs/besoins.md` 10.3 bis et US-P6 ; `p3-vos-creneaux.md` (validée), `p12-votre-abonnement.md`, `p4-votre-lien.md`, `p5-agenda.md`, `p9-reglages.md`.*

---

## 1. Problème
Un professionnel passe à « Sans visio ». Ses plages en visio ne servent plus, mais il ne doit pas croire qu'elles sont perdues. Et comme une plage est en visio par défaut, beaucoup n'auront plus aucune plage ouverte : leur lien ne permettra plus de réserver, sans qu'ils le sachent.

## 2. Proposition
- **La plage fermée reste à sa place dans la semaine** : heures en texte, étiquette « Visio · fermée », bouton « Passer sur place », corbeille.
- **Le choix « Visio | Sur place » disparaît** : une plage ordinaire est sur place, sans étiquette.
- **« Tout sur place »** reste tant qu'il y a une plage fermée ; « Tout en visio » disparaît.
- **Messages en haut**, dans cet ordre : plages fermées (information), aucune plage sur place (avertissement), rendez-vous déjà pris (existant).
- **Avant la fermeture** : l'écran d'aujourd'hui, avec une phrase qui donne la date.
- **Agenda** : deux bandeaux, avec un lien vers « Vos créneaux ».

## 3. Justification
- **À sa place plutôt que dans une liste à part** : le professionnel voit le trou dans sa journée, là où il peut le combler.
- **Heures en texte** : une plage fermée n'est pas réglable, elle est en attente. On la passe sur place, puis on change ses heures. L'écran est plus court et les deux sortes de plages ne se confondent pas.
- **Deux gestes pour tout rouvrir** : « Tout sur place », « Enregistrer ».
- **Gris pour la fermeture, orangé pour l'absence de plage sur place** : la première est un fait, la seconde demande d'agir. Aucune couleur nouvelle.
- **L'état ne tient pas à la couleur** : icône et mots ; le contour en tirets n'est qu'une aide.

## 4. Action principale
« Enregistrer », comme sur P3. Agenda, « Votre lien » et Réglages gardent la leur.

## 5. États
| État | Ce qu'on voit | Planche (`id`) |
|---|---|---|
| Sans visio, plages sur place et plages fermées | `video.closed` ; plages mêlées | `p3-sans-visio-ordi`, `p3-sans-visio-tel`, `p3-sans-visio-ar-tel` |
| Sans visio, aucune plage sur place | `video.closed`, puis `video.noInPerson` | `p3-sans-plage-sur-place-tel`, `p3-sans-plage-sur-place-ar-tel` |
| Plage passée sur place, pas encore enregistrée | Plage ordinaire, heures modifiables | `p3-passee-sur-place-tel` |
| Sans visio, aucune plage fermée | P3 sans choix de mode, sans message ni « Toutes les plages » | non dessiné |
| Visio ouverte, fin connue | P3 d'aujourd'hui et `video.endsOn` | `p3-visio-fin-annoncee-tel`, `p3-visio-fin-annoncee-ar-tel` |
| Chevauchement avec une plage fermée | Erreur sous la plage sur place | `p3-sans-visio-chevauchement-tel` |
| Aucune plage du tout | `error.noRange`, existant | P3, 3b |
| Heures très longues, 320 px ; 200 % | Rien de coupé | `p3-sans-visio-320-tel`, `p3-sans-visio-200-tel` |
| Chargement, hors ligne, enregistrement, échec | Ceux de P3 | P3 |
| Agenda, aucune plage sur place | Avertissement, tant que cela dure | `p3-agenda-sans-plage-ordi`, `p3-agenda-sans-plage-ar-tel` |
| Agenda, fin de la visio dans 7 jours ou moins | Information | `p3-agenda-visio-fin-tel`, `p3-agenda-visio-fin-ar-tel` |
| « Votre lien », aucune plage sur place | `proLink.bookingsClosed`, partage gardé | `p3-lien-sans-plage-tel` |
| Réglages | « Jours et heures » | `p3-reglages-sans-visio-tel` |
| Compte suspendu | Bandeaux et textes de suspension | `p12-votre-abonnement.html` |

## 6. Règles de comportement
| Geste | Effet |
|---|---|
| « Passer sur place » | La plage devient ordinaire ; focus sur son heure de début. Rien n'est enregistré avant « Enregistrer ». |
| « Tout sur place » | Même effet sur toutes les plages fermées ; message lu existant (`allModes.doneInPerson`). |
| Corbeille | Comme sur P3. |
| « Ajouter une plage », propositions | Plages sur place. Une plage qui en chevauche une fermée n'est pas ajoutée (`preset.kept`, existant). |
| État d'une proposition | Règle de P3 inchangée : cochée si ses plages existent, fermées ou non. |
| Enregistrer sans toucher aux plages fermées | Elles sont gardées telles quelles. |
| La visio revient | Les plages restées fermées rouvrent en visio ; celles passées sur place le restent. |

Les messages décrivent ce qui est enregistré : `noInPerson` disparaît après l'enregistrement, pas au moment du geste.

## 7. Clavier et lecteur d'écran
- Ordre dans une plage fermée : heures, étiquette, « Passer sur place », corbeille. Au téléphone, la corbeille est affichée à côté des heures ; l'ordre de lecture ne change pas.
- « Passer sur place » et la corbeille ont un nom lu complet, avec le jour et les heures.
- Bandeaux et messages : pas de `role="alert"`, sauf l'encadré d'erreur après « Enregistrer ».
- Heures de gauche à droite en arabe (`<bdi dir="ltr">`) ; flèches retournées, pas les autres icônes.

## 8. Thèmes, mode sombre, police, petit écran
- Argile, Nuit et safran, Encre : mêmes places. `color-scheme: light`, comme le reste du produit.
- Téléphone : la plage fermée tient sur trois lignes (heures et corbeille ; étiquette ; bouton sur toute la largeur).
- Très grande police au téléphone : les heures prennent toute la largeur et la corbeille passe sous « Passer sur place » ; sinon une heure se coupait au milieu (accepté par le PO le 2026-12-28).
- Plage refusée à l'enregistrement : texte `proSlots.error.videoRange` sous les heures, et un lien par plage dans l'encadré (PO, 2026-12-28).
- 320 px et 200 % : aucun défilement horizontal ; les icônes doublées d'un mot peuvent disparaître à 200 %. Zones à toucher de 48 px au moins.

## 9. Critères d'acceptation
1. Sans visio, aucun choix de mode ni « Tout en visio » n'est présent, `fr` et `ar`.
2. Chaque plage en visio enregistrée est affichée le bon jour, à la bonne place dans l'ordre des heures, avec « Visio · fermée ».
3. Enregistrer sans rien changer garde toutes les plages fermées et leurs heures.
4. « Tout sur place » puis « Enregistrer » : plus de plage fermée, plus de message `closed` ni `noInPerson`, et un client peut réserver.
5. Une plage ajoutée à la main ou par une proposition est enregistrée sur place.
6. Une plage sur place qui chevauche une plage fermée est refusée, avec l'erreur sous la plage sur place.
7. `video.endsOn` n'apparaît que si une période sans visio, déjà payée, suit la période en cours.
8. Un seul bandeau à la fois dans l'agenda : suspension, grâce ou échéance d'abord.
9. Un seul bouton plein par écran.
10. Aucun texte coupé ni défilement horizontal à 320 px et à 200 %, `fr` et `ar`, trois thèmes ; axe sans violation critique ou sérieuse.

## 10. Textes
Clés nouvelles : `proSlots.week.helpInPerson`, `proSlots.video.*`, `proSettings.slots.hintInPerson`, `proAgenda.subscriptionBanner.videoEnds`, `.noInPerson`, `.slotsLink`. Aucun texte ne manque.

Nom lu du bouton en arabe (`toInPersonLabel`) corrigé par le product-owner le 2026-12-28 : il commence par les mots affichés, « تحويل إلى حضوري », pour la commande à la voix.

## 11. Points à valider par le porteur
1. Les plages fermées restent à leur place dans la semaine, avec « Passer sur place ». **Par défaut : oui.**
2. Les heures d'une plage fermée ne se changent pas tant qu'elle est fermée. **Par défaut : oui.**

## 12. Ce qui n'a pas pu être vérifié
- Le rendu, les largeurs et l'absence de débordement n'ont pas été contrôlés à l'écran.
- Les textes arabes, non relus par une personne de langue maternelle arabe. Polices des thèmes : celles du système.

## Historique
- 2026-12-28 — création (designer), décision 59.
- 2026-12-28 — corbeille en très grande police et plage refusée (recette PO du 059-r).
