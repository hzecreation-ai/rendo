# Ticket 027-x — Proposer le compte client après la réservation (code, caché)

- **Statut** : en cours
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
- [ ] CA1 : interrupteur éteint → C1, C3, C4, « Confidentialité » et `/suppression-compte` identiques à aujourd'hui ; `/connexion` introuvable (tests). *Exception du 2026-12-24 : sur « Confidentialité », les textes du CA12, affichés dans tous les cas.*
- [ ] CA2 : C3 sans session : encadré avec titre, phrase et bouton **à contour** ; « Terminé » reste le seul bouton plein. Téléphone : encadré au-dessus de « Terminé » ; ordinateur : en dessous ; police à 200 % : après « Terminé », barre non fixée (maquette, parties 2 et 5).
- [ ] CA3 : « Créer mon compte » est un formulaire POST sans champ. `startClientAccountFromBookingAction(slug)` revérifie l'interrupteur, lit `rdv_booking`, pose `rdv_login_prefill`, puis redirige vers `/connexion?retour=/mes-rendez-vous`. Aucun numéro dans l'adresse. Témoin de réservation absent, faux ou expiré → `/connexion` sans préremplissage.
- [ ] CA4 : `rdv_login_prefill` = `{appointmentId}.{expiresAtMs}.{signature}`, `HttpOnly`, `SameSite=Lax`, `Secure` en HTTPS, `Path=/connexion`, 10 minutes. `booking-receipt-cookie.ts` devient générique (préfixe de clé et durée en paramètres ; préfixe `login-prefill:`) ; un témoin ne vaut jamais pour l'autre.
- [ ] CA5 : `/connexion` lit le numéro par `findBookingReceiptPhone(db, appointmentId)` (`@rdv/db`), qui ne rend que le numéro, et rien si le rendez-vous est annulé ou inconnu. Le numéro est dans le champ ; **aucun code ne part sans appui**. Témoin effacé après une connexion réussie.
- [ ] CA6 : `getSessionUser()` rend aussi le numéro prouvé. Sur C3, pour un client connecté, jamais d'encadré : même numéro que la réservation → `booking.done.inAccount` et lien vers `/mes-rendez-vous` ; autre numéro → `booking.done.otherNumber`, sans lien ; compte **sans numéro prouvé** → rien (voir Décisions).
- [ ] CA7 : liens vers `/mes-rendez-vous` au pied de C1 (à côté de « Confidentialité ») et au bas de C4.
- [ ] CA8 : lignes « compte client » ajoutées sous `isClientAccountVisible()` : `data.client.accountLinks`, `retention.clientAccount`, `rights.client.account`, `cookies.7`, `accountDeletion.clients.account` et `.accountEffect` ; textes de `recipients.meta.data`, `recipients.resend.data` remplacés par une variante (nommée comme `google.dataWithClientAccount`). Les clés du 027-g (`data.client.account`, `google.dataWithClientAccount`) ne changent pas. *Pour `recipients.meta.data`, condition et texte : voir CA12.*
- [ ] CA9 : le nouveau texte de `privacy.section.retention.4` s'affiche **sous la même condition** (décision du PO du 2026-12-23), donc dans une variante nommée comme les autres ; interrupteur éteint, le texte actuel reste. `privacy.updatedOnWithClientAccount` prend la date de fusion, `fr` et `ar`. *Condition élargie par le CA12.*
- [ ] CA10 : C3 dans les trois thèmes, `fr` et `ar`, 320 px et police à 200 % : rien de coupé ; axe sans violation critique ou sérieuse.
- [ ] CA11 : `pnpm check` et `pnpm test:e2e` verts ; captures validées par le porteur.
- [ ] CA12 (ajouté le 2026-12-24 ; écarts E1, E2 et E6 du 026-a) : page « Confidentialité », `fr` et `ar`, d'après le second tableau de « Textes exacts » :
  - **toujours affichés, interrupteurs éteints compris** : `recipients.livekit.data`, `data.client.1`, `data.pro.3`, `data.pro.required` (sous la liste « Si vous êtes professionnel », comme `data.client.required`) et `recipients.meta.data` sans les codes ;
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
| `retention.4`, variante « codes » | l'un des deux allumé | Les codes de connexion et la trace de leur envoi, sans votre numéro : les codes sont valables 5 minutes, puis tout est effacé dans les 24 heures. | رموز الدخول وأثر إرسالها، دون رقمكم: الرموز صالحة لمدة 5 دقائق، ثم يُحذف كل شيء خلال 24 ساعة. | ☑ (texte du 2026-12-19, inchangé) |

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

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
