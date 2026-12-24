# BUG-051 — Des tests d'intégration des limites de débit dépendent de l'heure réelle

- **Statut** : en revue
- **Gravité** : cosmétique (test seulement, l'appli n'est pas en cause)
- **Trouvé le** : 24/12/2026, par la revue + QA du BUG-046
- **Tickets liés** : BUG-046
- **Branche** : `fix/BUG-051-tests-selon-l-heure` (avec BUG-049)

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

## Correction
- **Limites de débit** : les tests du tableau comptent leurs envois à une heure fixe. Les compteurs, les règles et la base restent les vrais.
- **Deux tests de plus**, même défaut à minuit UTC, dans `phone-proof.int.test.ts` : « plafond atteint… » (numéro déclaré ; numéro d'un autre professionnel).
- **Seul changement hors des tests** : `readPhoneProofSettings` (`apps/web/src/server/pro-phone-proof.ts`) accepte une heure facultative, comme `isWaAuthDailyCapReached` juste au-dessus. Le site ne la passe pas : rien ne change pour lui.
- **« Réservé moins de 24 h avant »** (`reserver-sans-compte.spec.ts`) : le créneau est pris à l'heure pile, 5 à 7 heures après le moment du test, chez un professionnel ouvert de minuit à 23 h. Le test n'est plus sauté le matin.

## Résultats
| Épreuve (modification provisoire, retirée) | Résultat |
|---|---|
| Temps réel qui saute d'un jour à chaque appel, anciens tests | 12 échecs sur 62 |
| Même épreuve, nouveaux tests | 1 échec sur 62 : « échec 131026 après coup », hors sujet (il exige moins de 24 h réelles entre deux appels) |
| Plafonds par adresse, par numéro et par adresse IP relevés de 1 | les 8 tests concernés échouent |
| Plafond général relevé de 1 | les 3 tests concernés échouent |
| Créneau à moins de 24 h, calculé avec les vraies règles à chaque minute d'une semaine | toujours proposé, rappel de la veille toujours sauté (10 080 instants) |

Sans modification : 62 verts sur 62. Détail : `docs/tests.md`, partie 7.84.

## Comment tester
- `pnpm --filter @rdv/web test auth.int whatsapp-code.int phone-proof.int booking-services.int`
- `pnpm test:e2e reserver-sans-compte -g "moins de 24 h"`, si possible une fois avant 10 h UTC.
- Sur l'appareil de test : sans objet.

## Points d'attention pour la revue
- Le test « moins de 24 h » n'a été joué en vrai que le soir ; pour les autres heures, la preuve est le calcul ci-dessus.

## Fichiers modifiés
`auth.int.test.ts`, `whatsapp-code.int.test.ts`, `phone-proof.int.test.ts`, `booking-services.int.test.ts`, `pro-phone-proof.ts` (`apps/web/src`) ; `e2e/tests/reserver-sans-compte.spec.ts`.

## Revue + QA (JJ/MM/AAAA)
