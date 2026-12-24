# ADR 006 — Heures et fuseaux horaires

- **Statut** : accepté (2026-12-14, par le porteur : « Je valide tout »)
- **Besoins** : clients vivant à l'étranger (`docs/besoins.md`, partie 2) ; rappels « la veille » et « une heure avant » ; consigne du chef de projet : « le Maroc change d'heure pendant le ramadan ». ADR liées : 002, 004.
- **Ticket** : 001 (test garde-fou), puis tickets « créneaux » et « réservation ».

## Contexte
Un rendez-vous a lieu à une heure du professionnel au Maroc, vue par un client qui peut être à Paris ou à Montréal. Une erreur d'une heure fait rater le rendez-vous. Jusqu'en 2026, le Maroc était à UTC+1 et revenait à UTC+0 pendant le ramadan.

Documentation vérifiée le 2026-12-14 :
- Décret n° 2.26.530 du 2026-06-25 (BO n° 7521 du 2026-06-29) : retour **définitif** à l'heure légale GMT le **dimanche 2026-09-20 à 2 h** — https://fr.le360.ma/societe/retour-definitif-a-lheure-gmt-dimanche-20-septembre-2026_ZI5T7JUP7VG7ZLP7KJVY3CGA3E/ (presse ; plusieurs autres titres concordent)
- Base de fuseaux IANA (référence de tous les systèmes) : `Africa/Casablanca` à UTC+1 avec règles « ramadan » jusqu'au 2026-09-20, puis UTC+0 **sans aucune règle** ; changement publié dans la version 2026c (2026-07-08) ; dernière version 2026f (2026-10-27) — https://raw.githubusercontent.com/eggert/tz/main/africa , https://raw.githubusercontent.com/eggert/tz/main/NEWS

## Options
1. Stocker des heures « locales » sans fuseau (comme `date` de l'ancien projet) : faux dès qu'un client est à l'étranger. Rejetée.
2. Stocker en UTC et laisser le navigateur convertir : les téléphones dont la base de fuseaux n'a pas été mise à jour depuis juillet 2026 croient encore le Maroc à UTC+1 et afficheraient une heure fausse. Rejetée.
3. **Stocker en UTC, convertir sur le serveur** (base de fuseaux à jour), afficher les deux heures quand les fuseaux diffèrent. **Retenue.**

## Décision
- **Instants** (`startsAt`, `endsAt`, `dueAt`…) en `timestamptz` UTC.
- **Disponibilités** en heure locale `HH:MM` + **fuseau IANA du professionnel** (défaut `Africa/Casablanca`), jamais un décalage fixe : un futur changement d'heure sera suivi par simple mise à jour de la base de fuseaux.
- **Fuseau du client** : lu dans son navigateur à la réservation (`Intl.DateTimeFormat().resolvedOptions().timeZone`), gardé sur le rendez-vous. *Remplacé pour la première version le 2026-12-25 (ticket 058, décision de l'architecte du 2026-12-24)* : le fuseau du client n'est plus demandé ni gardé ; la colonne et ses anciennes valeurs sont effacées par la seconde PR du ticket. Tout s'affiche à l'heure du Maroc (décision 25) ; si la diaspora est servie un jour, il pourra être redemandé à ce moment-là.
- **Toutes les conversions** se font sur le serveur (Node.js et sa base de fuseaux) ; le serveur envoie au navigateur des textes d'heure déjà formatés. Le navigateur ne recalcule jamais l'heure du Maroc.
- **Affichage** : l'heure du client dans son fuseau ; si elle diffère de celle du professionnel, les deux (« 18 h 00 à Paris — 17 h 00 au Maroc »). Le rappel WhatsApp écrit toujours le lieu du fuseau.
- **Rappels** : « la veille » = 24 h avant l'instant du rendez-vous ; « une heure avant » = 60 min avant.

## Choix du porteur
Aucun. À noter pour lui : la consigne « changement d'heure pendant le ramadan » n'est plus d'actualité depuis le 2026-09-20.

**Réponse du porteur (2026-12-14)** : « Je valide tout » (aucun choix n'était demandé ; l'information lui a été signalée).

## Conséquences
- \+ Exact pour le Maroc comme pour la diaspora, y compris sur des téléphones non mis à jour.
- \+ Prêt pour un éventuel futur changement d'heure, sans code à modifier.
- − Le serveur doit garder une base de fuseaux à jour (mises à jour de Node.js).
- Garde-fou : test qui vérifie que `Africa/Casablanca` est à UTC+0 le 2027-02-15 (ramadan prévu) et le 2027-07-01 ; tests de conversion Paris (heure d'été et d'hiver) et Montréal ; test de l'affichage des deux heures.
