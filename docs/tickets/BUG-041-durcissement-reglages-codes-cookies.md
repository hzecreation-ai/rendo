# BUG-041 — Garde de production, codes par e-mail, cookie de langue et adresse de retour : contrôles à compléter

- **Statut** : corrigé, PR #136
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
- **Fait par la QA (24/12/2026)** : dans `tests/render-production-blueprint.test.ts`, les valeurs factices de `BETTER_AUTH_SECRET` (32 caractères au moins) et de `LIVEKIT_URL` (`wss://…`) sont ajoutées à `SAMPLE_VALUES`. Le plan lui-même ne change pas.
- La tâche planifiée ne contrôle pas la longueur du secret : elle reprend celui du site.

## Revue + QA (24/12/2026)

**Verdict : vert.** Les cinq points sont en place. Résultats des suites : fiche BUG-042.

### Critères
- Garde : ✅ tests, et `next start` réel : les cinq réglages refusés sont nommés, aucune valeur au journal ; une production correcte démarre.
- Plafond des codes par e-mail : ✅ base réelle : un seul compteur pour P1, C6 et l'ajout d'une adresse ; 11ᵉ demande du jour refusée partout, sans e-mail ; de nouveau permis à 00:00 UTC. Une connexion normale n'est pas gênée (tests de bout en bout).
- Message : ✅ existant, `authCode.error.tooManyRequests` : « Trop de codes demandés. Réessayez un peu plus tard. » ; « طلبتم رموزًا كثيرة. أعيدوا المحاولة لاحقًا. »
- Existence d'un compte : ✅ (lecture) à la connexion, la limite est comptée et refusée avant toute recherche de compte ; même réponse dans les deux cas.
- Ordre des contrôles : ✅ sans effet de bord ; une demande refusée par adresse IP ne consomme plus rien pour l'adresse e-mail.
- Cookie de langue : ✅ site réel : `Secure` avec une adresse en HTTPS, absent en HTTP local.
- Adresse de retour : ✅ même règle que côté client.
- `render.production.yaml` et `docs/deploiement.md` : ✅ longueur minimale et `wss://` ajoutés là où le porteur les lit (4.4 et 4.6).

### Revue de code
Bloquant, important : (aucun).
Mineur :
- Au plafond quotidien, l'attente peut durer jusqu'à minuit alors que le message dit « un peu plus tard » (même texte que pour WhatsApp) : au PO de dire si un autre texte est utile.
- Un envoi qui échoue chez le service d'e-mail compte dans les 10 du jour : règle déjà suivie par le quart d'heure, à garder en tête si le service tombe.

### Petites corrections et tests ajoutés par la QA
- `tests/render-production-blueprint.test.ts` : valeurs factices conformes aux nouvelles règles (point « À faire au 028-b » : fait) ; le test n'est pas affaibli.
- `render.production.yaml` : trois commentaires (longueur du secret, `wss://`, rôle du marqueur sur la tâche).
- `attach-proven-email.int.test.ts` : plafond quotidien commun aux trois écrans.

### Contre-épreuves
- Règle du jour retirée → 7 rouges ; ordre des compteurs inversé → 3 ; secret court admis, `ws://` admis, cookie jamais `Secure` → 1 chacun ; « .. » encodé admis → 3 ; adresse factice du plan hors `wss://` → 1. Annulées, `git diff` vide.
- Sans rouge : une clé d'empreinte différente entre P1 et C6 (le test ajouté fixe la clé). Que les écrans utilisent la même clé est vérifié par lecture.

### Non vérifié
- `Secure` sur un vrai site HTTPS ; envoi réel d'e-mails.
