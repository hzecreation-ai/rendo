# Ticket 014 — Le client choisit un créneau (écran C1, page du lien)

- **Statut** : à faire
- **Taille** : M
- **Étape** : 4 — Le client réserve
- **Ticket parent** : aucun
- **Dépendances** : 003, 007, 010, 032-b (la page prend le thème du professionnel) ; identité visuelle validée ; maquette de l'écran C1 validée
- **Besoins** : périmètre point 3 ; règle de conception 3 ; contexte d'usage (client sur téléphone, réseau faible) ; décisions 19 (thème du professionnel), 20.4 (mode à côté de chaque heure) et 25 (le Maroc seulement : toutes les heures à l'heure du Maroc) ; architecture parties 6.1, 6.2, 7.1 (C1), 10, 11 (performance) ; ADR 001, 006, 007
- **Recette PO** : requise (textes, affichage des heures, horizon)
- **Branche** : `feature/014-choisir-un-creneau`

## Besoin (porteur)
« On réserve un créneau, et la visio a lieu le jour du rendez-vous » (modèle Doctolib) ; « Les clients vont surtout utiliser leur mobile » (décision 15.2).

## Objectif
Le client qui ouvre le lien du professionnel voit son nom et son métier, choisit un jour puis une heure libre, et passe à « Vos coordonnées ». La page est très légère, rendue par le serveur, et affiche les heures à l'heure du Maroc (décision 25).

## Critères d'acceptation
- [ ] CA1 : page `/{slug}` conforme à la maquette ; une action principale : choisir un créneau (jour puis heure) ; `slug` inconnu → page « introuvable » claire.
- [ ] CA2 : créneaux calculés sur le serveur (ticket 003) ; jours et heures affichés **à l'heure du Maroc** (fuseau du professionnel), quel que soit le réglage du téléphone du client ; aucune conversion vers l'heure du client ; le navigateur ne recalcule jamais l'heure du Maroc (décision 25).
- [ ] CA3 : les heures du Maroc s'affichent dès le premier affichage, sans attendre le navigateur et sans bascule. Le calcul des fuseaux du ticket 003 reste dans le code, **sans être affiché** : le fuseau du navigateur, s'il est connu, est seulement transmis à l'étape suivante pour être enregistré (ticket 015, CA5), sans aucun effet sur l'écran.
- [ ] CA4 : le mode (visio ou sur place) est écrit **à côté de chaque heure**, d'après la plage dont elle vient, sans étape de choix en plus ; le mode n'est pas porté par la couleur ou l'icône seule ; le mode choisi passe à l'étape suivante.
- [ ] CA5 : aucun créneau libre → message clair (sans moyen de contact inventé) ; professionnel sans créneau → idem.
- [ ] CA6 : budget de la partie 11 : JavaScript initial ≤ ~~100~~ **180 Ko** compressé (décision de l'architecte du 2026-12-15, ADR 007, complément 2) ; affichage principal ≤ 2,5 s en réseau mobile lent simulé (Lighthouse mobile) ; une seule famille de police téléchargée et polices sous le seuil de l'ADR 007 ; mesures faites **dans les trois thèmes** (un professionnel de démonstration par thème) et ajoutées à la CI.
- [ ] CA7 : la page fonctionne si le JavaScript n'a pas fini de charger (liens ou formulaires simples).
- [ ] CA8 : langue : celle du navigateur du client par défaut, sélecteur de langue discret (ticket 007).
- [ ] CA10 (recette PO du ticket 003, revue le 2026-12-14 après la décision 25) : affichage des heures [P] (S-026) :
  - les jours proposés sont ceux du **calendrier du Maroc** ;
  - chaque créneau montre seulement son heure du Maroc et son mode (CA4), sans autre mention ;
  - la page dit **une seule fois**, de façon discrète (petit texte près de la liste des heures, pas de bandeau ni d'alerte), que ce sont les heures du Maroc : texte `booking.chooseSlot.timeZoneNote` ;
  - aucune heure « chez vous », aucune deuxième heure, aucun nom de fuseau d'`Intl` (`zoneLabel`) ; les textes `time.twoZones` et `time.twoZonesOtherDay` ne sont pas utilisés ;
  - le mot « Maroc » n'est écrit que si le fuseau du professionnel est `Africa/Casablanca` ou `Africa/El_Aaiun` (test) ;
  - forme des heures : « 9 h 00 » / « 09:00 » (avec les minutes) sauf avis contraire du designer, noté ici ;
  - chiffres 0 à 9 aussi en arabe ; texte de la note bien placé en arabe, vérifié sur capture.
- [ ] CA9 : tests automatiques (créneaux affichés ; navigateur réglé sur `Europe/Paris` : mêmes jours et mêmes heures qu'au Maroc, aucune deuxième heure ; Playwright Chromium et WebKit `fr` et `ar`, axe, performance) ; suite complète verte ; captures validées par le porteur ; essai sur le téléphone du porteur en recette.

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) : 6 captures en matrice réduite, axe dans chaque thème, police à 200 % aussi dans le thème à la police la plus large, performance mesurée dans chaque thème (ADR 007) ; `slug` inconnu : identité du produit
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [x] Valeurs extrêmes (textes très longs, nombres très grands, zéro) : nom et métier très longs ; 50 créneaux le même jour ; zéro créneau ; heures en visio et sur place le même jour
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : client sur téléphone, arrivé depuis WhatsApp ou Instagram (navigateur intégré)
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| `booking.chooseSlot.title` | à fixer par le PO (fr, ar) | ☐ |
| `booking.chooseSlot.mode.video` / `booking.chooseSlot.mode.inPerson` | à fixer par le PO | ☐ |
| `booking.chooseSlot.noSlot` | à fixer par le PO | ☐ |
| `booking.chooseSlot.timeZoneNote` (dite une fois, discrète) | fr : « Heures du Maroc (GMT) » — ar : « بتوقيت المغرب (GMT) » (arabe à faire relire par un locuteur natif sur capture) | ☑ 2026-12-14 |
| `booking.notFound` | à fixer par le PO | ☐ |

## Hors périmètre
- Annuaire ou recherche de professionnels (« Ce que le produit ne fait pas », point 3).
- Paiement (point 1).
- Aperçu du lien dans WhatsApp (ticket 017).
- Heure du client à l'étranger (décision 25). Un client hors du Maroc lit les heures du Maroc et s'adapte.

## Questions au porteur
Aucune.

## Décisions
- 2026-12-14, PO : créneaux proposés à partir de **4 heures** après maintenant et jusqu'à **30 jours** [P] (S-003, S-004, ticket 003).
- 2026-12-14, PO : si le porteur accepte la question 5 (mode par plage horaire), le mode (visio ou sur place) est indiqué à côté de chaque heure, sans étape de choix en plus.
- 2026-12-14, porteur : « Oui, par plage horaire » (décision 20.4) ; « ce thème est appliqué aussi à ses clients » (décision 19). CA4 et CA6 précisés par l'architecte.
- 2026-12-14, PO (recette du ticket 003) : CA10 ajouté (affichage des heures, textes `time.*` fixés au ticket 003) [P] (S-019).
- 2026-12-14, PO : décision 25 du porteur (« d'abord le Maroc seulement ») appliquée : jours et heures toujours à l'heure du Maroc, « Heures du Maroc (GMT) » dit une fois et discrètement (`booking.chooseSlot.timeZoneNote`) ; plus d'heure « chez vous », de deuxième heure, de calendrier du client ni de bascule après le premier affichage (CA2, CA3, CA9, CA10 réécrits) [P] (S-026, qui remplace S-019 en V1). Le calcul des fuseaux du ticket 003 (`formatTimeForClient`, `resolveClientTimeZone`) **reste dans le code, sans être affiché**, pour plus tard si la diaspora le demande. « (GMT) », présent sur les planches d'identité, n'est pas repris : l'heure légale du Maroc a changé en 2018 et en 2026, « heure du Maroc » reste vrai dans tous les cas.
- 2026-12-15, architecte (suite du ticket 039) : pour un `slug` inconnu (CA1), la page appelle `notFound()` et s'appuie sur la page « introuvable » faite par le ticket 032-b (CA9), à l'identité du produit et dans la langue du visiteur ; aucune page « introuvable » propre à ce ticket. Si 014 passe avant 032-b, il appelle `notFound()` quand même (rendu provisoire de Next.js) et 032-b habille la page. Ce ticket ne touche pas `app/global-not-found.tsx`.
- 2026-12-15, architecte (ADR 007, complément 2, après la mesure du ticket 033) : le seuil de 100 Ko ne peut être tenu par aucune page : le socle de Next.js 16 et React 19 pèse à lui seul 134,4 Ko compressés, même sur une page sans code client. **Budget de C1 : JavaScript initial ≤ 180 Ko compressé** (socle + ≈ 45 Ko pour le choix du jour et de l'heure). Mesure : somme des corps transférés (sans en-têtes) des ressources `script` au chargement, dans Chromium, sur le site construit (`pnpm test:e2e`), pour chacun des trois professionnels de démonstration. Test **strict** (pas de `test.fail`). L'affichage principal ≤ 2,5 s en réseau mobile lent simulé reste inchangé et prime. Si C1 dépasse 180 Ko : alléger le code de C1 (par exemple charger le calendrier après l'affichage principal) avant de demander un nouveau seuil.

- 2026-12-15, architecte (ticket 032-b) : ce ticket remplace la page provisoire `/{slug}`. Si la page du lien est rendue complète sans JavaScript, revoir le cas « lien inconnu » (aujourd'hui vide sans JavaScript, 404 correct ; piste : appeler `notFound()` depuis la page plutôt que depuis la mise en page) ; sinon, limite maintenue. Mesurer ici le budget de performance de la page du lien (CA5 du 032-b).

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
- 2026-12-14, chef de projet : décision 26 du porteur : sur les écrans du client et dans les rappels, le fuseau est précisé : « heure du Maroc, GMT » (fr) / « بتوقيت المغرب، GMT » (ar, à faire relire) ; aucune mention de l'heure sur les écrans du professionnel.
