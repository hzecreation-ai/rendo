# BUG-040 — L'entrée en visio lit le corps de la requête sans borne de lecture

- **Statut** : corrigé, PR #136
- **Gravité** : majeure (sécurité ; à corriger avant la production)
- **Trouvé le** : 24/12/2026, par la relecture de sécurité (029-d)
- **Tickets liés** : 022-b, BUG-017 (même correction sur les webhooks), 029-d, 028
- **Branche** : `fix/BUG-040-durcissement-entrees-serveur`

## Étapes pour reproduire
Test de route : `apps/web/src/app/api/visio/entree/route.test.ts`, « taille du corps (BUG-040) ».

## Attendu
Un corps plus grand que la borne est refusé par un 413 sans être lu en entier, avant la session et la base, comme sur les deux webhooks.

## Obtenu
La taille n'était contrôlée qu'après la lecture complète, et le refus était un 400. Lecture de code et test, non reproduit en ligne.

## Piste
Réutiliser `readLimitedBody` (BUG-017).

## Correction
- `POST /api/visio/entree` lit le corps par `readLimitedBody`, borne `VIDEO_ENTRY_MAX_BODY_BYTES` = 1 Kio (l'ancienne limite, comptée maintenant en octets ; un corps légitime en pèse moins de 100). Au-delà : 413, `{ ok: false, reason: "BODY_TOO_LARGE" }`, sans cache.
- L'ancien contrôle de longueur de `readVideoEntryBody` est retiré : une seule borne, à la lecture.
- Ne change pas : les autres refus, le décodage du texte, l'écran C5 (un code inconnu de lui donne déjà le message « service indisponible » ; il n'envoie jamais un corps de cette taille).

**Autres routes** : recherche de toutes les lectures de corps dans `apps/web/src`. Seules trois routes en lisent un : les deux webhooks (bornés, BUG-017) et celle-ci. `/api/auth` refuse tout sauf le retour de Google (en `GET`), `message-supprime` ne lit rien. Les formulaires passent par les actions serveur, bornées à 1 Mo par Next.js (valeur par défaut, non modifiée ; vérifié dans le code de la version installée, avec et sans JavaScript).

## Tests
- Écrits d'abord : trois rouges avant la correction (`expected 400 to be 413`), verts après.
- 401 sans session, 403 mise en route pas finie et identifiant tiré de la session : verts avant et après, ils manquaient.
- Le cas « démesuré » de `video-entry-http.test.ts` est remplacé par les tests de route.
- Plan de test : `docs/tests.md`, partie 7.78. Résultats de la branche : fiche BUG-042, « Tests ».

## Comment tester
- Test ciblé : `pnpm --filter @rdv/web test visio/entree`.
- Sur l'appareil de test : sans objet (rien de visible).

## Fichiers modifiés
- `apps/web/src/app/api/visio/entree/route.ts`, `route.test.ts` (nouveau)
- `apps/web/src/server/read-limited-body.ts`
- `apps/web/src/server/video/video-entry-http.ts`, `video-entry-http.test.ts`
- `docs/tests.md`

## Points d'attention pour la revue
- Non vérifié : gros envoi réel sur l'hébergeur.

## Revue + QA (24/12/2026)

**Verdict : vert.** Un corps trop grand est refusé avant la session et la base ; un corps normal passe. Résultats des suites : fiche BUG-042.

### Critères
- Longueur annoncée, non annoncée ou plus petite que l'envoi réel : ✅ tests de route ; 413, lecture arrêtée au premier morceau de trop.
- Site construit et démarré : ✅ 5 Mo annoncés ou par morceaux : 413 ; envoi plus long que la longueur annoncée : 400, rendu par le serveur HTTP lui-même ; ensuite le site répond toujours.
- Corps normal : ✅ jeton inconnu 404 `LINK_INVALID`, professionnel sans session 401 (site et base réels) ; entrée réelle en visio : tests de bout en bout.

### Revue de code
Bloquant, important, mineur : (aucun). Les autres routes qui lisent un corps ont été recherchées de nouveau : les deux webhooks, déjà bornés.

### Petites corrections et tests ajoutés par la QA
- Deux commentaires trop longs remis à la ligne.
- `visio/entree/route.test.ts` : longueur annoncée plus petite que l'envoi réel.

### Contre-épreuves
- Borne retirée → 4 rouges ; longueur annoncée crue sur parole → 1 rouge. Annulées, `git diff` vide.

### Non vérifié
- Envoi réel chez l'hébergeur.
