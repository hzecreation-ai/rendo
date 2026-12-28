# BUG-053 — Un second envoi de la même réservation peut répondre « créneau pris » au client qui vient de réserver

- **Statut** : à corriger
- **Gravité** : mineure (cas rare ; le rendez-vous est bien enregistré, une seule fois)
- **Trouvé le** : 28/12/2026, par la QA du ticket 059-e
- **Tickets liés** : 015 (écran C2), 059-e
- **Branche** : `fix/BUG-053-double-envoi`

## Étapes pour reproduire
1. Le client envoie « Réserver » ; sa connexion coupe, il renvoie le même formulaire pendant que le premier envoi est encore traité.
2. Le second envoi cherche la clé de réservation : rien encore.
3. Le premier envoi est enregistré.
4. Le second vérifie le créneau : il est pris, par sa propre réservation.

## Attendu
La confirmation (C3), comme pour tout double envoi.

## Obtenu
Retour au choix du créneau avec « Ce créneau vient d'être pris ». Depuis le 059-e, « n'est plus disponible » si le compte est aussi suspendu entre les deux. Le client peut réserver une seconde heure. Reproduit par un test du parcours, services simulés ; pas dans un navigateur. Le défaut existait avant le 059-e.

## Piste
`apps/web/src/booking/booking-flow.ts`, `runBooking` : la clé n'est relue qu'après un conflit d'enregistrement. La relire aussi quand `checkSlot` ne rend pas `FREE`, avant de répondre `backToSlots`. Une requête de plus, seulement dans ce cas.

Test désactivé, à activer : `booking-flow.test.ts`, « BUG-053 » (deux cas, rouges aujourd'hui).
