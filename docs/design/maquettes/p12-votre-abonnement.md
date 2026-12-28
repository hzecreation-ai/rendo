# Maquette — P12 Votre abonnement et ses rappels (tickets 059-j et 059-o)

*Version 1 du 2026-12-28, rédigée par le designer. Statut : **validé par le porteur le 2026-12-28** (décision 58). Textes : fixés par le product-owner (`docs/revues/2026-12-28-admin-abonnement-po.md`, parties 2 et 3) ; l'arabe est à faire relire par une personne de langue maternelle arabe.*
*Version 2 du 2026-12-28 : la formule (décision 59), partie 5 bis. Statut de cette partie : **validé par le porteur le 2026-12-28** (décision 60).*
*Planche : `p12-votre-abonnement.html`. Sources : décision 57 ; `docs/besoins.md` partie 10 (US-P1 à US-P5) ; ADR 010 ; `p9-reglages.md`, `p5-agenda.md`, `p4-votre-lien.md`, `p1-connexion.md`, `p11-votre-compte.md`.*

---

## 1. Problème
Le professionnel doit savoir jusqu'à quand ses clients peuvent réserver, et quoi faire ensuite, sans découvrir un matin que son lien ne marche plus. Il lit cela en passant, entre deux rendez-vous. La même page s'ouvre dans l'appli Android, où Google interdit de mener vers un autre paiement.

## 2. Proposition
- **P12** : deux cartes. La première dit l'état (une étiquette), la date, puis la suite. La seconde, « Comment payer », renvoie à l'e-mail. Ni prix, ni consignes, ni bouton.
- **Réglages** : une ligne « Votre abonnement » à la fin de « Votre activité », avec l'état en valeur.
- **Agenda** : un bandeau sous le titre, au-dessus de Jour, Semaine, Mois, avec « Voir votre abonnement ».
- **« Votre lien »** : un avertissement en premier quand les réservations sont arrêtées. Les boutons de partage restent.
- **Connexion** : une phrase sous l'introduction, avant les moyens d'entrer.
- **Suppression du compte** : une ligne de plus dans l'encadré, avant « Cette suppression est définitive. »

## 3. Justification
- **La date en premier et en gras** : c'est la seule chose à retenir.
- **Une page unique, sans prix** : pas de détection de l'appli, donc pas de version qui se trompe (hypothèse de travail, question 1 du PO).
- **Grâce en orangé, arrêt en gris, jamais framboise** : l'orangé est déjà la couleur « en attente » ; le gris, celle d'un fait accompli. Le framboise reste aux erreurs et aux suppressions.
- **Bandeau « information » avant l'échéance, « avertissement » après** : fond et icône changent, le texte aussi.
- **Le partage reste possible pendant l'arrêt** : le lien ne change pas et remarchera ; même choix que pour « aucun créneau ».
- **Icône de calendrier coché** : une carte bancaire ferait croire qu'on paie ici.
- **`msg-warning`** : variante nouvelle, jetons existants (voir `a1-a4-administration.md`, partie 3).

## 4. Action principale
Aucune : page à lire (US-P2, CA5). Les écrans qui reçoivent un bandeau gardent la leur.

## 5. États
| État | Ce qu'on voit | Planche (`id`) |
|---|---|---|
| Essai, avant échéance − 7 jours | `trial.*`, puis `howToPay` avec `.before` | `p12-essai-ordi` |
| Essai, dès échéance − 7 jours | `.sent` à la place de `.before` | `p12-essai-tel` |
| Actif | `active.*`, puis `howToPay` | `p12-actif-tel`, `p12-actif-ar-tel` |
| Grâce après essai, après abonnement | `grace.*`, puis `howToPay` | `p12-grace-argile-tel`, `p12-grace-nuit-ar-tel` |
| Consignes pas parties | Ni `.before` ni `.sent` ; le contact seul | `p12-grace-encre-tel` |
| Suspendu, impayé | `suspended.text`, `.kept`, `.reopen`, puis `howToPay` | `p12-suspendu-impaye-ar-ordi`, `p12-suspendu-impaye-tel` |
| Suspendu à la main (aussi avant l'ouverture) | `suspended.text`, `.kept`, `.manual`, sans « Comment payer » ni date | `p12-suspendu-main-tel`, `p12-suspendu-main-ar-tel` |
| Chargement | L'écran d'avant reste, fine barre en haut | non dessiné |
| Lecture impossible, hors ligne | Encadré et « Réessayer » | `p12-erreur-tel` |
| 200 %, 320 px, adresse très longue | Retour à la ligne, rien de coupé | `p12-200-tel`, `p12-320-ar-tel` |
| Réglages | Ligne et état | `p12-reglages-tel`, `p12-reglages-ar-tel` |
| Agenda | Quatre textes de bandeau | `p12-agenda-suspendu-ordi`, `p12-agenda-grace-tel`, `p12-agenda-essai-ar-tel`, `p12-agenda-actif-tel` |
| « Votre lien » | Avertissement | `p12-lien-tel`, `p12-lien-ar-tel` |
| Connexion | Mention | `p12-connexion-ordi`, `p12-connexion-ar-tel` |
| Suppression du compte, abonnement actif | Ligne en plus | `p12-suppression-tel`, `p12-suppression-ar-tel` |
| Abonnement pas ouvert, compte non suspendu | Rien de tout cela n'existe | sans objet |

## 5 bis. Nouveau (décision 59) : la formule — validé (décision 60)
**Problème.** Le professionnel doit savoir si ses clients peuvent réserver en visio, et quand cela change.

**Proposition.** Une phrase sous la date, sans étiquette de plus : l'étiquette reste réservée à l'état. Seul le prochain changement est annoncé. « Comment payer » gagne une phrase. Toujours ni prix, ni lien, ni bouton.

| État | Ce qui s'ajoute | Planche (`id`) |
|---|---|---|
| Essai | `plan.trial` | `p12-essai-ordi`, `p12-essai-tel` *(modifiés)* |
| Actif, avec visio | `plan.video` | `p12-actif-tel`, `p12-actif-ar-tel` *(modifiés)* |
| Actif, sans visio | `plan.basic`, puis `plan.addVideo` | `p12-actif-sans-visio-ordi`, `p12-actif-sans-visio-ar-tel` *(nouveaux)* |
| Avec visio, puis sans | `plan.videoThenBasic` | `p12-actif-puis-sans-visio-tel` *(nouveau)* |
| Sans visio, puis avec | `plan.basicThenVideo`, sans `plan.addVideo` | `p12-actif-puis-visio-ar-tel` *(nouveau)* |
| Grâce après un abonnement | `plan.video` ou `plan.basic` | `p12-grace-nuit-ar-tel`, `p12-grace-encre-tel` *(modifiés)* |
| Grâce après l'essai, suspendu | Aucune ligne de formule | inchangé |
| « Comment payer », partout | `howToPay.plans` après `howToPay.text` | `p12-grace-argile-tel`, `p12-suspendu-impaye-ar-ordi`, `p12-suspendu-impaye-tel`, `p12-320-ar-tel` et les vues ci-dessus *(modifiés)* |

Réglages (« Jours et heures »), bandeaux de l'agenda liés à la visio et « Votre lien » : `p3-sans-visio.md`.

**Critères d'acceptation**
1. Une seule phrase de formule au plus dans la première carte, juste après la date.
2. `plan.addVideo` n'apparaît qu'avec `plan.basic`, dans l'état Actif.
3. Aucun mot « formule » dans l'état suspendu, hors « Comment payer ».
4. L'adresse de contact reste du texte, y compris dans `plan.addVideo`.

Textes : `docs/revues/2026-12-28-deux-formules-po.md`, partie 3. Aucun ne manque.

## 6. Clavier et lecteur d'écran
- Ordre de P12 : retour, titre, situation, « Comment payer » (`h2`). L'étiquette d'état est lue avant la date.
- Le bandeau n'est pas une alerte (`role="alert"` interdit) : il serait relu à chaque ouverture de l'agenda. Son lien se comprend seul.
- Adresses e-mail isolées et de gauche à droite dans le texte arabe (`<bdi dir="ltr">`).
- Flèches retournées en arabe ; les coches et les horloges ne le sont pas.

## 7. Thèmes, mode sombre, police, petit écran
- Argile, Nuit et safran, Encre : mêmes places, seuls couleurs et arrondis changent. La grâce est montrée dans les trois.
- `color-scheme: light`, comme le reste du produit.
- 200 % : l'icône de l'étiquette peut disparaître, jamais son mot. 320 px : aucun défilement horizontal.

## 8. Critères d'acceptation (en plus de ceux des tickets)
1. P12 ne contient aucun bouton ni lien autre que le retour, le menu et, sous les cartes, « Conditions de l'abonnement » (exception de la décision 61, ticket 059-p) ; les adresses e-mail sont du texte.
2. Le bandeau est au-dessus du choix d'affichage dans les trois affichages ; il ne se ferme pas et ne déplace aucune action hors de l'écran à 375 px.
3. Bandeau d'information jusqu'à l'échéance comprise ; d'avertissement ensuite.
4. L'encadré « nouveau rendez-vous » garde sa place, sous le choix d'affichage.
5. Sur « Votre lien », l'avertissement précède l'introduction ; « Partager sur WhatsApp » reste le seul bouton plein.
6. Aucun texte coupé ni défilement horizontal à 320 px et à 200 %, `fr` et `ar`, trois thèmes.
7. axe sans violation critique ou sérieuse, trois thèmes, `fr` et `ar`.

## 9. Textes
Toutes les clés nouvelles sont dans l'avis du PO : `proSettings.subscription.label`, `proSubscription.*`, `proAgenda.subscriptionBanner.*`, `proLink.bookingsClosed`, `proLogin.trialNotice`, `proAccount.deleteConfirm.subscription`. Aucun texte manquant sur ces écrans.

À confirmer par le PO : la valeur de la ligne des Réglages reprend `proSubscription.status.*`.

## 10. Points pour l'équipe
- **Développeur** : la planche écrit « contact@exemple.ma » ; la vraie valeur vient du réglage existant.
- **PO** : pendant l'arrêt, « Votre lien » garde la phrase « Ils choisiront leur créneau… » sous l'avertissement. Je propose de la laisser ; elle redevient vraie à la réouverture.

## 11. Ce qui n'a pas pu être vérifié
- La planche n'a été ouverte dans aucun navigateur : rendu, largeurs et absence de débordement restent à contrôler.
- L'appli Android et les règles de Google Play, à relire avant la publication (ADR 010).
- Les textes arabes, non relus par une personne de langue maternelle arabe. Polices des thèmes : celles du système.

## Historique
- 2026-12-28 — création (designer).
- 2026-12-28 — version 2 : lignes de formule (décision 59), partie 5 bis, à valider par le porteur (designer).
