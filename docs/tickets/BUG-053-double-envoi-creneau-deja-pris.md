# BUG-053 — Un second envoi de la même réservation peut répondre « créneau pris » au client qui vient de réserver

- **Statut** : revue + QA verte, à fusionner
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

Tests : `booking-flow.test.ts`, « BUG-053 » (deux cas, désactivés par la QA, activés à la correction).

## Réalisation
Faite le 2026-12-28.

- `apps/web/src/booking/booking-flow.ts`, `runBooking` : quand le créneau revérifié n'est plus libre (« pris » ou « plus disponible »), la clé est relue avant de répondre. Même numéro : confirmation (C3). Autre numéro ou clé inconnue : réponse d'avant. Une requête de plus, dans ce cas seulement ; aucune seconde notification.
- `booking-flow.test.ts` : les deux tests désactivés sont actifs ; un troisième vérifie qu'un autre numéro n'obtient jamais la confirmation.
- `booking-services.int.test.ts` : deux envois simultanés sur la vraie base, 25 tours, un seul rendez-vous et une seule notification. L'ordre du défaut est imposé, car le hasard le produit trop rarement : les doubles appuis du BUG-004 ne l'avaient pas vu.

**Comment tester** : `pnpm --filter @rdv/web test booking-flow booking-services`. Les deux tests activés et celui de la vraie base ont été vus en échec avant la correction.

**Résultat** : `pnpm check` vert, 3 621 tests ; e2e `choisir-un-creneau` et `reserver-sans-compte` : 283 réussis, 89 sautés. Non reproduit dans un navigateur.

**Point d'attention** : le second envoi compte toujours dans les limites par adresse IP. S'il en dépasse une, il lit « trop d'essais » même si le premier a abouti ; comportement inchangé.

## Revue + QA (28/12/2026)

**Verdict : vert.** Aucune remarque bloquante, importante ni mineure sur le code.

- **À qui va la confirmation** : ✅ il faut la même clé, chez le même professionnel, et le même numéro. Même règle que pour les deux lectures de la clé qui existaient déjà.
- **Cas existants** : ✅ inchangés. La relecture n'a lieu que si le créneau n'est plus libre ; clé inconnue ou autre numéro donnent la réponse d'avant.
- **Tests ciblés** : `booking-flow`, `booking-services` et `reserver/actions`, 42 réussis. `pnpm check` et e2e : ceux du développeur, non relancés (code inchangé).
- **Contre-épreuves**, annulées, `git diff` vide : sans la relecture, 3 tests rouges, dont celui de la vraie base ; sans le contrôle du numéro, 1 test rouge.

**Avis sur la limite par adresse IP : ne rien changer.**
- Il faut plus de 20 envois en 15 minutes (ou 200 en 24 heures) depuis la même adresse, et que la limite tombe pendant un double envoi : très rare.
- Le client lit alors « La réservation n'a pas abouti. Réessayez dans quelques minutes. » C'est faux dans ce cas, mais le conseil est bon : la clé est lue avant les limites, donc renvoyer le même formulaire, même aussitôt, donne sa confirmation, sans second rendez-vous.
- Relire la clé à cet endroit ajouterait une lecture en base à chaque envoi bloqué, là où la limite sert justement à protéger.

**Non vérifié** : dans un navigateur, car l'ordre des deux envois ne s'y impose pas.
