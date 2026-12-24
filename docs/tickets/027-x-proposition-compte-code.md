# Ticket 027-x — Proposer le compte client après la réservation (code, caché)

- **Statut** : terminé, PR #132
- **Taille** : M
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : aucune
- **Besoins** : précision « compte client facultatif, par un code reçu sur WhatsApp » ; architecture parties 7.1 (C1, C3, C4, C6), 9.3 ; ADR 005, 007
- **Recette PO** : requise (textes, sur dossier et captures)
- **Branche** : `feature/027-x-proposition-compte-code`

*Appelé « 027-z-a » dans le tri du 2026-12-24. Renommé parce que le tableau des tickets ne lit qu'une lettre après le numéro : « 027-z-a » y serait confondu avec 027-z.*

## Besoin (porteur)
« Réserver sans compte est une option pour un premier rendez-vous » (`CLAUDE.md`) : après ce premier rendez-vous, le client peut avoir son compte.

## Objectif
Tout le code qui rend le compte client accessible est écrit derrière `CLIENT_ACCOUNT_VISIBLE`, éteint par défaut. Le 027-z n'aura plus qu'à allumer et essayer.

## Périmètre
1. **C3** (« Rendez-vous réservé »), selon la maquette `docs/design/maquettes/c3-proposition-compte.md` : encadré « Créer mon compte » ; client connecté avec le même numéro ; client connecté avec un autre numéro.
2. **Numéro prérempli** sur `/connexion`, par le témoin signé `rdv_login_prefill`.
3. **Liens « Mes rendez-vous »** : pied de C1, bas de C4.
4. **Pages « Confidentialité » et `/suppression-compte`** : lignes du compte client.
5. **Page « Confidentialité », mise à jour trouvée au 026-a** (ajouté le 2026-12-24) : LiveKit, langue du client, données nécessaires du professionnel, codes WhatsApp (CA12).

## Fichiers concernés
- C3 : `apps/web/src/app/(app)/[slug]/merci/page.tsx` et `actions.ts` (modèle : `openStagingManagePageAction`)
- C1 : `apps/web/src/app/(app)/[slug]/page.tsx` (pied) ; C4 : `apps/web/src/app/(app)/rdv/[token]/page.tsx`, `apps/web/src/client-appointment/client-appointment-screen.tsx`
- C6 : `apps/web/src/app/(app)/(produit)/connexion/page.tsx`, `actions.ts`, `client-login-methods.tsx`
- Témoins : `apps/web/src/booking/booking-receipt-cookie.ts` et son test ; `apps/web/src/booking/booking-receipt.ts`
- Base : `packages/db/src/booking-receipt.ts`, `packages/db/src/index.ts`, `packages/db/src/index.test.ts` (liste figée des exports), `packages/db/src/booking.int.test.ts`
- Session : `apps/web/src/auth/server.ts` (`getSessionUser` ne rend aujourd'hui que `id` et `email`)
- Pages : `apps/web/src/privacy/privacy-page.tsx`, `apps/web/src/account-deletion/account-deletion-page.tsx`
- Textes `fr` et `ar` : `booking.json`, `clientAppointment.json`, `privacy.json`, `accountDeletion.json`
- Tests : `tests/privacy-cookies-listed.test.ts`, `e2e/tests/`

## Critères d'acceptation
- [x] CA1 : interrupteur éteint → C1, C3, C4, « Confidentialité » et `/suppression-compte` identiques à aujourd'hui ; `/connexion` introuvable (tests). *Exception du 2026-12-24 : sur « Confidentialité », les textes du CA12, affichés dans tous les cas.*
- [x] CA2 : C3 sans session : encadré avec titre, phrase et bouton **à contour** ; « Terminé » reste le seul bouton plein. Téléphone : encadré au-dessus de « Terminé » ; ordinateur : en dessous ; police à 200 % : après « Terminé », barre non fixée (maquette, parties 2 et 5).
- [x] CA3 : « Créer mon compte » est un formulaire POST sans champ. `startClientAccountFromBookingAction(slug)` revérifie l'interrupteur, lit `rdv_booking`, pose `rdv_login_prefill`, puis redirige vers `/connexion?retour=/mes-rendez-vous`. Aucun numéro dans l'adresse. Témoin de réservation absent, faux ou expiré → `/connexion` sans préremplissage.
- [x] CA4 : `rdv_login_prefill` = `{appointmentId}.{expiresAtMs}.{signature}`, `HttpOnly`, `SameSite=Lax`, `Secure` en HTTPS, `Path=/connexion`, 10 minutes. `booking-receipt-cookie.ts` devient générique (préfixe de clé et durée en paramètres ; préfixe `login-prefill:`) ; un témoin ne vaut jamais pour l'autre.
- [x] CA5 : `/connexion` lit le numéro par `findBookingReceiptPhone(db, appointmentId)` (`@rdv/db`), qui ne rend que le numéro, et rien si le rendez-vous est annulé ou inconnu. Le numéro est dans le champ ; **aucun code ne part sans appui**. Témoin effacé après une connexion réussie.
- [x] CA6 : `getSessionUser()` rend aussi le numéro prouvé. Sur C3, pour un client connecté, jamais d'encadré : même numéro que la réservation → `booking.done.inAccount` et lien vers `/mes-rendez-vous` ; autre numéro → `booking.done.otherNumber`, sans lien ; compte **sans numéro prouvé** → rien (voir Décisions).
- [x] CA7 : liens vers `/mes-rendez-vous` au pied de C1 (à côté de « Confidentialité ») et au bas de C4.
- [x] CA8 : lignes « compte client » ajoutées sous `isClientAccountVisible()` : `data.client.accountLinks`, `retention.clientAccount`, `rights.client.account`, `cookies.7`, `accountDeletion.clients.account` et `.accountEffect` ; textes de `recipients.meta.data`, `recipients.resend.data` remplacés par une variante (nommée comme `google.dataWithClientAccount`). Les clés du 027-g (`data.client.account`, `google.dataWithClientAccount`) ne changent pas. *Pour `recipients.meta.data`, condition et texte : voir CA12.*
- [x] CA9 : le nouveau texte de `privacy.section.retention.4` s'affiche **sous la même condition** (décision du PO du 2026-12-23), donc dans une variante nommée comme les autres ; interrupteur éteint, le texte actuel reste. `privacy.updatedOnWithClientAccount` prend la date de fusion, `fr` et `ar`. *Condition élargie par le CA12.*
- [x] CA10 : C3 dans les trois thèmes, `fr` et `ar`, 320 px et police à 200 % : rien de coupé ; axe sans violation critique ou sérieuse.
- [x] CA11 : `pnpm check` et `pnpm test:e2e` verts ; captures validées par le porteur.
- [x] CA12 (ajouté le 2026-12-24 ; écarts E1, E2 et E6 du 026-a) : page « Confidentialité », `fr` et `ar`, d'après le second tableau de « Textes exacts » :
  - **toujours affichés, interrupteurs éteints compris** : `recipients.livekit.data`, `data.client.1`, `data.client.5`, `data.pro.3`, `data.pro.required` (sous la liste « Si vous êtes professionnel », comme `data.client.required`) et `recipients.meta.data` sans les codes ;
  - **variantes « codes » de `recipients.meta.data` et de `retention.4`** : dès que `CLIENT_ACCOUNT_VISIBLE` **ou** `PRO_WHATSAPP_LOGIN_VISIBLE` est allumé. Leur nom de clé ne parle donc pas du compte client. Les autres lignes des CA8 et CA9 gardent la seule condition `CLIENT_ACCOUNT_VISIBLE` ;
  - `privacy.updatedOn` **et** `privacy.updatedOnWithClientAccount` prennent la date de fusion ;
  - test des quatre combinaisons des deux interrupteurs.

## Tests attendus
- Unitaires du témoin : signature, expiration, chemin, préfixes non interchangeables.
- Intégration de `findBookingReceiptPhone` : cas normal, annulé, inconnu ; seul le numéro est rendu.
- `tests/privacy-cookies-listed.test.ts` : ajouter la constante du nouveau cookie.
- Bout en bout, marqués `@client-account-on` : réservation → C3 → C6 prérempli, aucun message avant l'appui → code du faux → C7 montre le rendez-vous ; même numéro ; autre numéro. Sans marque : rien d'affiché.
- Règles de `docs/tests.md`, partie 1.2 : indépendance de l'heure, attente du focus avant la saisie, `toHaveTitle` avant axe, `blockingAxeViolations`.

## Sécurité
- Le témoin ne contient ni nom ni numéro. `/connexion` ne montre le numéro qu'au navigateur qui vient de réserver.
- Le préremplissage **ne prouve rien** : aucun rendez-vous n'est relié au compte avant la preuve du numéro par un code.
- `booking.done.otherNumber` ne répète pas le numéro.
- `retour` reste limité à `/mes-rendez-vous…`.

## Changement visible
**Oui** : captures à valider par le porteur (six pour C3 : trois thèmes, `fr` et `ar`, téléphone et ordinateur, plus les deux cas « client connecté »). Rien ne se voit en recette tant que l'interrupteur est éteint, **sauf la page « Confidentialité »** (CA12) : ses captures, `fr` et `ar`, sont aussi à valider par le porteur.

## Travail en parallèle
- `apps/web/src/auth/server.ts` : aussi 012-a (`getEmailSender`). Fusionner 012-a avant, ou reprendre `develop`.
- Pas en même temps qu'un ticket qui touche C1, C3, C4, C6 ou `privacy.json`. 040-y touche d'autres écrans : compatible.
- 026-b, 029-a et 029-b attendent ce ticket.

## Conditions de vérification
- [x] Dans les trois thèmes (A, B, C) pour C3 et C4 ; C6 en identité du produit
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur : témoin absent ou expiré, rendez-vous annulé
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [ ] Conditions d'usage réelles du `CLAUDE.md` : au 027-z
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran : encadré en section titrée (`h2`)

## Textes exacts
Tous fixés par le PO ; les copier depuis la fiche qui fait foi, espaces insécables comprises :
- **C1, C3, C4** : tableau « Textes exacts » de la fiche 027-z (`booking.done.*`, `clientAppointment.myAppointments`, `booking.footer.myAppointments`).
- **« Confidentialité » et `/suppression-compte`** : tableau de la fiche 027-c, « Recette PO (19/12/2026) », section 4, avec deux changements plus récents : ne pas reprendre `data.client.account` (texte du 027-g déjà en place) ; la ligne du cookie est `cookies.7`, pas `cookies.6`.
- **`privacy.section.retention.4`** : fiche 027-z, décision du PO du 2026-12-19 (recette du 027-f).

### Page « Confidentialité », fixés par le PO le 2026-12-24 (CA12)
Ce tableau **fait foi** : il remplace, pour `recipients.meta.data`, le texte de la fiche 027-c. Espaces insécables du français selon S-038. Arabe à faire relire par une personne de langue maternelle avant la publication ; cela ne bloque pas la fusion.

| Clé (`privacy.section.…`) | Affichage | Français | Arabe | Relu PO |
|---|---|---|---|---|
| `recipients.livekit.data` *(remplace)* | toujours | L'image et le son de la visio, seulement pendant qu'elle a lieu, et sa durée. LiveKit garde aussi des données techniques sur la connexion et sa qualité, sans image ni son. Il les garde en principe 60 jours au plus, et s'en sert aussi pour améliorer et protéger son propre service. | صورة مكالمة الفيديو وصوتها، أثناء إجرائها فقط، ومدتها. يحتفظ LiveKit أيضًا ببيانات تقنية عن الاتصال وجودته، دون صورة ولا صوت. يحتفظ بها مبدئيًا 60 يومًا على الأكثر، ويستعملها أيضًا لتحسين خدمته الخاصة وحمايتها. | ☑ 2026-12-24 (E1, S-078) |
| `data.client.1` *(remplace)* | toujours | Le nom que vous donnez, votre numéro WhatsApp et la langue dans laquelle vous réservez. | الاسم الذي تقدّمونه، ورقم واتساب الخاص بكم، واللغة التي تحجزون بها. | ☑ 2026-12-24 (E6, S-082) |
| `data.pro.3` *(remplace)* | toujours | Votre langue, vos créneaux, la durée de vos rendez-vous et votre thème. | لغتكم وأوقاتكم المتاحة ومدة مواعيدكم ومظهركم. | ☑ 2026-12-24 (E6, S-082) |
| `data.pro.required` *(nouvelle)* | toujours | Le nom affiché, l'adresse e-mail et le numéro sont nécessaires : sans eux, pas de compte professionnel. | الاسم المعروض والبريد الإلكتروني والرقم ضرورية: بدونها لا يمكن فتح حساب مهني. | ☑ 2026-12-24 (loi 09-08, art. 5 ; S-080) |
| `recipients.meta.data` *(remplace)* | les deux interrupteurs éteints | Le numéro, la langue, le nom du professionnel, le jour, l'heure et le lien du rendez-vous, pour les rappels et les messages d'annulation. Meta les garde 30 jours au plus. | الرقم واللغة واسم المهني واليوم والساعة ورابط الموعد، من أجل التذكيرات ورسائل الإلغاء. تحتفظ بها Meta مدة أقصاها 30 يومًا. | ☑ 2026-12-24 (E6, S-082) |
| `recipients.meta.data`, variante « codes » | l'un des deux allumé | Le numéro, la langue, le nom du professionnel, le jour, l'heure et le lien du rendez-vous, pour les rappels et les messages d'annulation ; le numéro, la langue et le code, pour les codes de connexion. Meta les garde 30 jours au plus. | الرقم واللغة واسم المهني واليوم والساعة ورابط الموعد، من أجل التذكيرات ورسائل الإلغاء؛ والرقم واللغة والرمز، من أجل رموز الدخول. تحتفظ بها Meta مدة أقصاها 30 يومًا. | ☑ 2026-12-24 (E2, E6, S-080) |
| `retention.4`, variante « codes » | l'un des deux allumé | Les codes de connexion : valables 5 minutes, puis effacés dans les 24 heures. La trace de leur envoi, sans votre numéro : effacée dans les 15 jours. Ensuite, nous gardons seulement le compte des codes envoyés et leur date, sans votre numéro. | رموز الدخول: صالحة لمدة 5 دقائق، ثم تُحذف خلال 24 ساعة. أثر إرسالها، دون رقمكم: يُحذف خلال 15 يومًا. بعد ذلك، نحتفظ فقط بعدد الرموز المرسلة وتاريخ إرسالها، دون رقمكم. | ☑ 2026-12-24 (recette PO, R1 ; remplace le texte du 2026-12-19) |
| `data.client.5` *(remplace)* | toujours | Si vous écrivez au numéro WhatsApp de Rendo : l'heure de votre message, jamais son texte. Elle est effacée dans les 15 jours. | إذا راسلتم رقم واتساب الخاص بـ Rendo: وقت رسالتكم فقط، وليس نصّها أبدًا. يُحذف هذا الوقت خلال 15 يومًا. | ☑ 2026-12-24 (recette PO, R2) |

Aucun autre texte à fixer par le PO (vérifié par lui le 2026-12-24).

## Hors périmètre
- Allumer l'interrupteur, modèle Meta, essai réel, relecture arabe native (027-z).
- Envoi par le vrai WhatsApp (027-y) ; e-mail d'ajout d'adresse (012-b).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte : ticket tiré du 027-z (ses décisions du 2026-12-19 et du 2026-12-23 sont reprises ci-dessus).
- 2026-12-24, architecte : cas non prévu par la maquette, client connecté dont le compte **n'a pas de numéro prouvé** (entré par e-mail ou Google) : `otherNumber` serait faux, puisque ajouter ce numéro ferait apparaître le rendez-vous. On n'affiche ni encadré ni ligne.
- 2026-12-24, PO : **confirmé, rien d'affiché sur C3** pour un client connecté sans numéro prouvé. « Mes rendez-vous » (C7) lui explique déjà la situation et lui donne l'action : « Vos rendez-vous sont liés au numéro donné en réservant. Ajoutez-le pour les voir ici. » (`clientAppointments.noPhone.*`). Il y arrive par les liens de C1 et de C4 (CA7). La même règle vaut pour un professionnel connecté sans numéro prouvé, par exemple quand il essaie son propre lien. Aucun texte nouveau.
- 2026-12-24, PO : textes vérifiés dans les fiches citées, tous présents en `fr` et `ar` (027-z : huit clés et `retention.4` ; 027-c, section 4). Trois précisions de lecture :
  1. la fiche 027-z écrit `privacy.retention.4` : la clé réelle est `privacy.section.retention.4` ;
  2. client connecté avec un autre numéro : la ligne `booking.done.otherNumber` s'affiche (tableau du 027-z, S-070, maquette validée) ; le « autre numéro → rien » de la décision de l'architecte du 2026-12-19 est dépassé ;
  3. `privacy.section.data.client.account` et `recipients.google.dataWithClientAccount` existent déjà dans `privacy.json` : ne pas les réécrire.
- 2026-12-24, chef de projet : le code des trois mises à jour de la page « Confidentialité » trouvées au 026-a (E1, prévu au 022-z ; E2 et `data.pro.required`, prévus au 040-z ; E6) passe **dans ce ticket** (CA12), pour ne toucher `privacy.json` et `privacy-page.tsx` qu'une fois.
- 2026-12-24, PO (E6) : la langue du client entre dans `data.client.1`, sans clé numérotée de plus, pour ne pas gêner le 058, qui retire `data.client.4`. Le texte de Meta cite aussi le lien du rendez-vous, envoyé avec les rappels et absent de la page jusqu'ici. La durée des rendez-vous réglée par le professionnel est ajoutée à `data.pro.3`.

## Réalisation (développeur, 24/12/2026)

CA1 à CA10 et CA12 faits. CA11 : vérifications locales vertes (chiffres ci-dessous) ; suite de bout en bout complète en CI ; captures à valider par le porteur.

### Fichiers modifiés
- **C3** : `[slug]/merci/page.tsx`, `actions.ts` (`startClientAccountFromBookingAction`) et son test ; nouveaux `booking/client-account-offer.tsx` (encadré, ligne du client connecté) et `booking/client-account-state.ts` (règle du CA6) avec son test.
- **Témoins** : `booking/booking-receipt-cookie.ts` générique (`createSignedReceipt`, `readSignedReceipt`, sortes `BOOKING_RECEIPT` et `LOGIN_PREFILL`), son test, `booking/booking-receipt.ts`, `[slug]/reserver/actions.ts` (appel renommé seulement).
- **C6** : `connexion/page.tsx`, `actions.ts`, nouveau `auth/login-prefill.ts` ; `auth/server.ts` (`provenPhoneE164`).
- **Retour de Google** : `auth/google-callback-route.ts` et ses tests (`google.test.ts`, `google.int.test.ts`).
- **C1, C4** : `[slug]/page.tsx`, `rdv/[token]/page.tsx`, `client-appointment-screen.tsx`.
- **Pages publiques** : `privacy-page.tsx`, `privacy-recipients.ts` (`privacyVariants`) et tests, `account-deletion-page.tsx`.
- **Base** : `findBookingReceiptPhone` (`packages/db`), tests et liste des exports. Aucune migration.
- **Textes** `fr` et `ar` : `booking`, `clientAppointment`, `privacy`, `accountDeletion`.
- **Tests** : `e2e/tests/proposition-compte-client.spec.ts`, `captures-027x.spec.ts`, dates dans `confidentialite.spec.ts` et `compte-client-google.spec.ts`, `tests/privacy-cookies-listed.test.ts` ; `docs/tests.md`, partie 7.68.

### Comment tester
Commandes : `docs/tests.md`, partie 7.68. À la main : `CLIENT_ACCOUNT_VISIBLE=true` en local, réserver par `/demo-salma`, « Créer mon compte » ; le code est dans le journal du serveur (faux WhatsApp).

Résultats du 24/12/2026 : mise en forme, lint, types et `pnpm build` sans erreur ; tests unitaires et d'intégration 2 877 réussis (racine 98, `domain` 580, `i18n` 219, `integrations` 218, `db` 337, `jobs` 56, `web` 1 369). Bout en bout, parcours liés au ticket seulement (Chromium et WebKit, quatre serveurs) : 884 réussis, 92 sautés (captures sur demande et cas réservés à un appareil), aucun échec. Suite complète : en CI.

### Points d'attention pour la revue
1. **L'encadré est écrit deux fois dans la page, une seule place est affichée** (`display: none` pour l'autre), comme le tableau et les cartes de « Confidentialité ». Ainsi l'ordre du clavier et du lecteur d'écran suit toujours ce qu'on voit. La partie 6 de la maquette donne un seul ordre (encadré puis « Terminé ») : il vaut pour le téléphone ; sur ordinateur et à 200 %, c'est « Terminé » puis l'encadré.
2. « Police à 200 % » est détectée par la largeur de la colonne (moins de 16 em). La barre de C3 n'est fixée dans aucun cas, avant comme après ce ticket.
3. **Hors de la liste des fichiers** : `google-callback-route.ts`. Le CA5 demande d'effacer le témoin après toute connexion réussie, et celle de Google aboutit là. Le cookie d'origine (BUG-026) n'est pas touché. L'effacement part aussi pour un professionnel qui entre par Google : sans effet pour lui.
4. L'action relit le rendez-vous chez le professionnel du lien (même règle que C3), et efface un ancien témoin de préremplissage quand elle n'en pose pas : le numéro d'une réservation précédente ne peut pas réapparaître.
5. Clés des variantes « codes » : `recipients.meta.dataWithLoginCodes` et `retention.4WithLoginCodes`.
6. **Date de « Confidentialité »** : 25 décembre 2026 dans les deux clés et les deux langues, à ajuster à la fusion ; elle est aussi dans trois tests e2e (`confidentialite`, `compte-client-google`, `proposition-compte-client`).
7. Sur C3 du deuxième serveur des e2e, le lien d'essai de la recette (044) est affiché aussi ; les captures viennent du troisième, sans ce lien.
8. Non vérifié sur un vrai téléphone ni avec un vrai message WhatsApp (027-z). Arabe à faire relire.

## Revue + QA (24/12/2026)

**Verdict : vert**, sous trois conditions avant la fusion : BUG-031 fusionné d'abord (les textes R1 et R2 en dépendent), CI verte, captures validées par le porteur. Les réserves R1 à R3 de la recette PO sont corrigées ci-dessous, dans un commit séparé ; le PO relit les textes.

### Tests
- `pnpm lint`, `pnpm typecheck`, `pnpm format:check` : sans erreur.
- Unitaires et intégration : racine 98, `i18n` 219, `db` 337, `web` 1 371, tous réussis. `web` avec quatre processus (`--maxWorkers=4`) : avec le réglage habituel, 6 à 13 fichiers d'intégration dépassaient le délai de préparation de 10 s (poste chargé), jamais une assertion du ticket ; six d'entre eux rejoués à part : verts.
- Bout en bout, `proposition-compte-client` : 120 sur 120 (Chromium et WebKit, téléphone et ordinateur, quatre serveurs).
- Parcours voisins (réservation, « Confidentialité », compte client, Google, C4, C7, suppressions, essai de visio) : 1 045 réussis, 92 sautés, 3 échecs de délai (`compte-client-email:360`, `compte-client-google:271`, `mes-rendez-vous:196`), pendant que d'autres suites tournaient. Rejoués seuls : 24 sur 24.
- `domain`, `integrations`, `jobs` (non touchés) et suite e2e complète : en CI.

### Critères d'acceptation
- CA1 : ✅ e2e (HTML servi, éléments cachés compris ; `/connexion` 404) ; l'action relit l'interrupteur.
- CA2, CA10 : ✅ e2e (trois thèmes, `fr` et `ar`, 320 px, 200 %, axe). L'encadré est écrit deux fois, mais à chaque taille un seul titre et un seul bouton existent pour le lecteur d'écran, un seul bouton prend le focus, aucun identifiant n'est en double (contrôles ajoutés).
- CA3 : ✅ unitaires et e2e, avec et sans JavaScript.
- CA4 : ✅ unitaires (signature, durée, chemin, préfixes) et e2e (cookie réel).
- CA5 : ✅ intégration et e2e ; témoin effacé après code WhatsApp, code e-mail et Google.
- CA6 : ✅ unitaires et e2e.
- CA7 : ✅ e2e. C4 complété : trois thèmes, `fr` et `ar`, 320 px puis 200 % : rien de coupé, lien au-dessus de la barre et cliquable, axe sans violation critique ou sérieuse.
- CA8, CA9, CA12 : ✅ unitaires et e2e sur les quatre combinaisons ; textes `fr` et `ar` comparés un par un aux tableaux des fiches 027-z, 027-c et 027-x (à l'espace insécable près).
- CA11 : ⚠️ suite complète en CI, captures à valider.

### Sécurité
- Le témoin ne porte que l'identifiant du rendez-vous, l'heure de fin et la signature. Sans la clé du serveur, on ne peut pas obtenir le numéro d'un autre client : identifiant ou heure changés, autre sorte de témoin, autre clé, tous refusés.
- Le numéro n'est ni dans l'adresse, ni dans le cookie, ni dans les journaux (nom de l'erreur seulement). Il n'est dans le HTML de C6 que pour le navigateur qui porte le témoin.
- Rendez-vous annulé : plus de préremplissage, même avec un témoin encore valable.
- Redirection fixe vers `/connexion?retour=/mes-rendez-vous`. Client déjà connecté : C6 renvoie à C7 sans lire le témoin.

### Revue de code
Bloquant : aucun. Important : aucun dans le code ; ordre de fusion avec le BUG-031 (ci-dessus).
Mineur, sans correction demandée :
- Sur un appareil partagé, quelqu'un qui ouvre `/connexion` dans les 10 minutes après « Créer mon compte » voit le numéro si la première personne ne s'est pas connectée. C'est la règle de la fiche (« au navigateur qui vient de réserver »), bornée à 10 minutes ; C3 le montre déjà pendant une heure.
- `docs/tests.md` est en conflit avec `develop` (021-y) : garder les deux parties en mettant la branche à jour.
- Date « 25 décembre 2026 » à ajuster si la fusion a lieu un autre jour (deux langues, trois tests e2e).

### Corrections faites par la QA (commit séparé)
- **R1, R2** : `retention.4WithLoginCodes` et `data.client.5`, `fr` et `ar`, textes exacts du PO ; tableau et liste du CA12 à jour.
- **R3** : cookie `rdv_booking` avec `maxAge` d'une heure, tiré de `BOOKING_RECEIPT.ttlMs`. Le serveur refusait déjà un témoin plus vieux ; c'est maintenant testé sur la lecture faite par C3.

### Tests ajoutés par la QA
- `booking-receipt.test.ts` : témoin gardé plus d'une heure par le navigateur → refusé, base non lue. `reserver-sans-compte.spec.ts` : durée réelle du cookie.
- `proposition-compte-client.spec.ts` : encadré unique et identifiants sans doublon ; C4 à 320 px et 200 % dans les trois thèmes.
- `captures-027x.spec.ts` : C4 (`c4-*-320px`, `c4-*-320px-200pc`) et « Confidentialité » avec les codes du professionnel seuls (`*-pro-seul`). Captures « Confidentialité » refaites dans les trois états, `fr` et `ar` ; rendu regardé sur trois d'entre elles, une par état : correct, sauf le point final après un mot latin en arabe (BUG-034).

### Contre-épreuves (toutes annulées, `git diff` du code vide)
Chaque mutation fait échouer au moins un test :
- mêmes préfixes de clé ; expiration ignorée ; signature non vérifiée ; `maxAge` retiré ; interrupteur non relu par l'action ; effacement retiré au retour de Google ; rendez-vous annulé accepté par `findBookingReceiptPhone` (unitaires et intégration) ;
- effacement retiré après les deux codes ; C3 sans contrôle de l'interrupteur ; second encadré visible avec le même identifiant ; lien de C4 glissé sous la barre (e2e).

### Non vérifié
- Vrai téléphone, vrai lecteur d'écran, vrai message WhatsApp, vrai compte Google (027-z) ; arabe à faire relire.
- Valeurs extrêmes (nom de professionnel très long) sur C3 et C4 avec le nouveau contenu.
- Exactitude des « 15 jours » : dépend du BUG-031, lu par le PO, pas vérifié ici.
- Bugs hors ticket trouvés par le PO et le designer : fiches BUG-034 et BUG-035.

## Recette PO (24/12/2026)
**Verdict : accepté, réserves R1, R2 et R3 levées** (relecture du 24/12/2026, commit 932e51f), **à condition que le BUG-031 soit fusionné avant**. Textes R1 et R2 conformes en `fr` et `ar`, dans les fichiers et sur les captures d'ordinateur refaites, interrupteurs éteints et allumés ; cookie `rdv_booking` limité à une heure. Les « 15 jours » sont exacts d'après le code du BUG-031 : lignes effacées à partir de 14 jours, par une purge quotidienne. Les réserves restent décrites ci-dessous pour mémoire. Première recette **sur dossier** : fiche, fichiers de textes, code (pages, témoins, base, purge du BUG-031) et une partie des captures (15 sur 40). Aucun test relancé par le PO. **Non vérifié sur l'appareil.**

### Conforme
- **C3** : encadré, client connecté avec le même numéro (phrase et lien) et avec un autre numéro (phrase seule, sans répéter le numéro), textes `fr` et `ar` identiques aux textes fixés. « Terminé » reste le seul bouton plein.
- **C1, C4** : liens conformes. **C6** : le numéro de la réservation est dans le champ, l'aide « Celui que vous avez donné en réservant » reste juste.
- **« Confidentialité », `/suppression-compte`** : textes identiques à ceux des tableaux, affichés sous les bonnes conditions. Interrupteurs éteints et compte client allumé : vus sur captures. « Connexion WhatsApp du professionnel » seule allumée : pas de capture, lu dans le code.
- **Vrai d'après le code** : témoin de préremplissage gardé 10 minutes au plus ; nom Google non gardé ; compte client effacé aussitôt, rendez-vous gardés chez chaque professionnel.

### Réserves : trois durées ne sont pas exactes
**R1. `retention.4WithLoginCodes`** dit « tout est effacé dans les 24 heures ». C'est vrai du code, pas de la trace de son envoi. L'erreur vient du texte fixé par le PO, pas du développement. Ce qui reste, **même une fois le BUG-031 fusionné** :
- `AuthCodeMessage` : expire après 24 heures, puis attend la purge quotidienne, donc jusqu'à 48 heures environ ;
- `ProcessedWebhook` : 14 jours, puis la purge quotidienne, donc jusqu'à 15 jours ;
- `UsageEvent` (`WA_AUTH`) : une ligne par code envoyé (date et empreinte, sans numéro), sans limite pour un client.

**R2. `data.client.5`** annonce « l'heure de votre message » sans durée. Elle est dans `ProcessedWebhook` : sans limite aujourd'hui, 15 jours au plus avec le BUG-031.

Textes qui remplacent ceux en place, y compris la ligne `retention.4` du tableau du CA12 (espaces insécables du français selon S-038 ; arabe compris dans la relecture de la décision 55) :

| Clé (`privacy.section.…`) | Affichage | Français | Arabe | Relu PO |
|---|---|---|---|---|
| `retention.4WithLoginCodes` | l'un des deux interrupteurs allumé | Les codes de connexion : valables 5 minutes, puis effacés dans les 24 heures. La trace de leur envoi, sans votre numéro : effacée dans les 15 jours. Ensuite, nous gardons seulement le compte des codes envoyés et leur date, sans votre numéro. | رموز الدخول: صالحة لمدة 5 دقائق، ثم تُحذف خلال 24 ساعة. أثر إرسالها، دون رقمكم: يُحذف خلال 15 يومًا. بعد ذلك، نحتفظ فقط بعدد الرموز المرسلة وتاريخ إرسالها، دون رقمكم. | ☑ 2026-12-24 |
| `data.client.5` | toujours | Si vous écrivez au numéro WhatsApp de Rendo : l'heure de votre message, jamais son texte. Elle est effacée dans les 15 jours. | إذا راسلتم رقم واتساب الخاص بـ Rendo: وقت رسالتكم فقط، وليس نصّها أبدًا. يُحذف هذا الوقت خلال 15 يومًا. | ☑ 2026-12-24 |

**R3. Témoin de réservation (`cookies.3`)** : « gardée une heure au plus ». La signature n'est valable qu'une heure, mais le cookie `rdv_booking` n'a pas de durée : il reste jusqu'à la fermeture du navigateur, parfois bien plus d'une heure. Il ne contient ni nom ni numéro. **Le texte ne change pas** ; donner au cookie une durée d'une heure (`maxAge` tiré de `BOOKING_RECEIPT.ttlMs`, comme le témoin de préremplissage) et adapter son test.

### Ce que le BUG-031 change
- **À fusionner avant ce ticket.** Sans lui, « sans votre numéro » est faux (l'identifiant de Meta contient un numéro) et les 15 jours de R1 et R2 aussi.
- L'empreinte n'a pas à être citée sur la page : « sans votre numéro » suffit. Si la durée de 14 jours change, les deux textes ci-dessus changent aussi.

### Suites hors de ce ticket, sans blocage
- **Bug à créer, « Confidentialité » en arabe** : quand une phrase finit par un mot latin (« Rendo. », « Google. »), le point passe du mauvais côté, parce que `LATIN_RUN` l'isole avec le mot. Défaut antérieur au ticket, mais il touche aussi `data.client.account`.
- **Bug à créer, numéro coupé en deux lignes** dans la phrase des rappels de C3 : vu aussi en arabe sur ordinateur, où il devient difficile à lire (le designer l'a vu à 320 px).
- Au 027-z : relecture de l'arabe (décision 55), vrai téléphone et vrai message WhatsApp.

## Avis designer (24/12/2026)
**Favorable, rien à changer dans le code.** Avis donné sur les captures (C1, C3, C4, C6), pas sur un vrai téléphone.

1. **C3, ordre au clavier : confirmé.** Il suit l'ordre visible : encadré puis « Terminé » sur téléphone ; « Terminé » puis encadré sur ordinateur et à 200 %. Maquette C3 mise à jour (partie 6). La planche 3a, qui montrait l'inverse à 200 %, est alignée sur les parties 5 et 7 et sur le CA2.
2. **C4, lien « Voir tous mes rendez-vous » : à garder où il est**, juste au-dessus des boutons. C'est la place de la planche 6c de C7, validée. Le vide au-dessus est voulu : collé à la question « Confirmez ce rendez-vous… », le lien passerait pour une troisième réponse. Sous les boutons, il serait caché par la barre ou la ferait grandir. `principes.md` 7 ter disait « sous les actions » : corrigé.
3. **Conformité à la maquette : oui** pour C3 (trois thèmes, `fr` et `ar`, 320 px, 200 %, client connecté avec le même numéro ou un autre), C1, C4 et C6 prérempli.
4. **« Un écran, une seule action principale » : respecté.** Un seul bouton plein par écran : « Terminé » (C3), « Je confirme » (C4), « Recevoir un code sur WhatsApp » (C6). C1 n'en a pas : on y choisit une heure, et « Mes rendez-vous » reste un lien gris au pied.

Non vu : C4 avec le lien à 320 px et à 200 %, ni dans les thèmes B et C (aucune capture).

Hors ticket, sans blocage : à 320 px, le numéro de la phrase des rappels de C3 se coupe en deux lignes ; cette phrase n'est pas dans le périmètre du ticket.

## PR

PR #132. Le 2026-12-24, le porteur a validé la planche des écrans (« oui je valide les deux »), puis la page « Confidentialité » corrigée (« oui je valide la page Confidentialité »). La suite e2e complète est celle de la CI de la PR.
