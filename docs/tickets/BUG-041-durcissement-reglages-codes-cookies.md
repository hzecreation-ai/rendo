# BUG-041 — Garde de production, codes par e-mail, cookie de langue et adresse de retour : contrôles à compléter

- **Statut** : en revue
- **Gravité** : mineure (sécurité)
- **Trouvé le** : 24/12/2026, par la relecture de sécurité (029-d)
- **Tickets liés** : 028-a, 008, 027-e, 007, 024, 015, 029-d
- **Branche** : `fix/BUG-040-durcissement-entrees-serveur` (commune avec BUG-040 et BUG-042)

## Étapes pour reproduire
Tests marqués « BUG-041 » (partie « Tests »).

## Attendu
1. **Garde de production** : refus des réglages réservés aux tests, d'un `BETTER_AUTH_SECRET` trop court et d'un `LIVEKIT_URL` qui n'est pas en `wss://`.
2. **Codes par e-mail** : un plafond quotidien par adresse, de même valeur et avec le même message que par numéro WhatsApp.
3. **Cookie de langue** : `Secure` quand le site est servi en HTTPS, comme les autres cookies (architecture 9.3).
4. **Adresse de retour du professionnel** : même règle que `safeClientReturnPath`.
5. **Architecture 9.3** : la durée du cookie `rdv_booking` est celle du code (une heure).

## Obtenu
Lecture de code, confirmée par des tests rouges pour les points 1 à 4.

## Piste
Compléter les contrôles existants, sans nouveau mécanisme ni nouveau texte.

## Correction
- **Garde** (`production-config.ts`) : `FAKE_PUSH_OUTBOX_DIR`, `ENABLE_SAMPLE_PAGES` et `CSP_ALLOWS_LOCAL_VIDEO_SERVER` ajoutés à `FORBIDDEN_SETTINGS` ; `BETTER_AUTH_SECRET` d'au moins 32 caractères (minimum recommandé par Better Auth, qui avertit sans refuser), contrôlé au démarrage comme sa présence ; `LIVEKIT_URL` en `wss://`, sans espace.
- **Codes par e-mail** : règle `sendCodePerEmailDay`, 10 par jour (fenêtre fixe, en UTC). Une seule fonction, `isEmailCodeSendAllowed`, pour la connexion (P1, C6) et l'ajout d'une adresse (C7, P2) : mêmes compteurs. Message existant `authCode.error.tooManyRequests`, déjà commun avec WhatsApp ; **aucun texte ne manque**.
- **Changement lié** : sur P1 et C6, une demande refusée par adresse IP ne compte plus pour l'adresse e-mail. C'est l'ordre déjà suivi par WhatsApp et par l'ajout d'une adresse.
- **Cookie de langue** : `localeCookieOptions(isSecure)`, utilisée par `/langue` et par les Réglages.
- **Adresse de retour** : « .. » encodé refusé.
- **Documentation** : architecture 9.3 (durée de `rdv_booking`, plafond par e-mail) ; `docs/deploiement.md`, garde de production.

**`render.production.yaml`** (028-b, lu seulement) : accepté par les nouvelles règles. Aucun réglage interdit, secret tiré par Render (`generateValue`), `LIVEKIT_URL` saisie par le porteur.

## Tests
- Écrits d'abord : 17 rouges dans `@rdv/web`, 3 dans `@rdv/domain` ; verts après la correction.
- Plan de test : `docs/tests.md`, partie 7.78. Résultats de la branche : fiche BUG-042, « Tests ».

## Comment tester
- Test ciblé : commandes de la partie 7.78.
- Sur l'appareil de test : sans objet (rien de visible).

## Fichiers modifiés
- `apps/web/src/server/production-config.ts` et son test
- `packages/domain/src/rate-limit/rate-limit.ts` et son test
- `apps/web/src/auth/email-code-limits.ts` (nouveau), `login-flow.ts`, `attach-proven-email.ts` et leurs tests, `auth.int.test.ts`
- `apps/web/src/auth/pro-return-path.ts` et son test
- `apps/web/src/i18n/locale-cookie.ts`, `app/langue/route.ts` et son test, `app/(app)/pro/(espace)/reglages/actions.ts`
- `docs/architecture.md`, `docs/deploiement.md`, `docs/tests.md`

## Points d'attention pour la revue
- **À faire au 028-b** : dans `tests/render-production-blueprint.test.ts`, les valeurs factices de `BETTER_AUTH_SECRET` (32 caractères au moins) et de `LIVEKIT_URL` (`wss://…`) sont à ajouter à `SAMPLE_VALUES`, sinon ce test échouera une fois les deux branches réunies. Le plan lui-même ne change pas.
- La tâche planifiée ne contrôle pas la longueur du secret : elle reprend celui du site.

## Revue + QA (JJ/MM/AAAA)
