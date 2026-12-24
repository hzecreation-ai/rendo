# BUG-051 — Des tests d'intégration des limites de débit dépendent de l'heure réelle

- **Statut** : à corriger
- **Gravité** : cosmétique (test seulement, l'appli n'est pas en cause)
- **Trouvé le** : 24/12/2026, par la revue + QA du BUG-046
- **Tickets liés** : BUG-046
- **Branche** : `fix/BUG-051-tests-integration-quart-d-heure`

## Étapes pour reproduire
Lancer un de ces tests pour qu'un quart d'heure d'horloge (ou l'heure, ou minuit UTC) passe pendant ses envois.

| Fichier (`apps/web/src`) | Test | Fenêtre |
|---|---|---|
| `auth/auth.int.test.ts` | 6ᵉ envoi par adresse, 21ᵉ par adresse IP | quart d'heure |
| `auth-code/whatsapp-code.int.test.ts` | numéro sans WhatsApp, cinq formes, 20 demandes, 15 numéros | quart d'heure |
| `auth-code/whatsapp-code.int.test.ts` | plafond général réglé bas | minuit UTC |
| `pro-profile/phone-proof.int.test.ts` | limite par numéro | quart d'heure |
| `booking/booking-services.int.test.ts` | sixième réservation du même numéro | heure |

## Attendu
Même résultat à toute heure.

## Obtenu
Le compteur repart à zéro et le refus attendu ne vient pas. Lecture de code, non reproduit. Ces tests sont courts : le cas est rare.

## Piste
Passer une heure fixe à `consumeRateLimit`, comme le font déjà les tests des plafonds quotidiens (BUG-041) et `video-entry.int.test.ts`.

## À voir en même temps
`e2e/tests/reserver-sans-compte.spec.ts` : le test « réservé moins de 24 h avant » est sauté avant 10 h UTC. Une CI lancée le matin ne le joue pas.
