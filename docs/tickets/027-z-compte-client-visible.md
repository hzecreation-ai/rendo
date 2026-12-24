# Ticket 027-z — Rendre visible le compte client

- **Statut** : à faire
- **Taille** : S
- **Étape** : 9 — Le compte client
- **Ticket parent** : 027
- **Dépendances** : 027-x, 027-y, 012-b, 021-y (ajoutés le 2026-12-24), 027-a, 027-b, 027-c, 027-d, 027-e (ajoutés le 2026-12-15, décision 34), 027-f (ajouté le 2026-12-19), BUG-021 (ajouté le 2026-12-19, recette PO du 027-f), 021-z (WhatsApp réel) ; maquette de l'écran C3 (proposition de compte) validée ; modèle `code_connexion` accepté par Meta
- **Besoins** : précision « compte client facultatif, par un code reçu sur WhatsApp » ; architecture partie 7.1 (C3 : « proposition secondaire : créer un compte ») ; ADR 004, 005
- **Recette PO** : requise (texte de la proposition, essai réel)
- **Branche** : `feature/027-z-compte-client-visible`

## Besoin (porteur)
« Réserver sans compte est une option pour un premier rendez-vous » (`CLAUDE.md`) : après ce premier rendez-vous, le client peut avoir son compte.

## Objectif
Sur C3 « Rendez-vous réservé », une proposition secondaire invite le client à créer son compte ; le code arrive vraiment sur WhatsApp en recette ; le compte client devient visible.

## Critères d'acceptation
*Depuis le 2026-12-24, le code est dans les sous-tickets 027-x (C3, numéro prérempli, liens, pages légales), 027-y (envoi par `WHATSAPP_MODE`) et 012-b (e-mail d'ajout d'adresse). Il ne reste ici que ce qui attend les comptes Meta.*
- CA1 (proposition sur C3, numéro prérempli) : **déplacé au 027-x** ; vérifié en vrai au CA4.
- [ ] CA2 : modèle `code_connexion` déposé en `fr` et `ar` par les commandes du 021-y (catégorie authentification) et accepté ; texte imposé relevé plus bas ; envoi réel en recette.
- [ ] CA3 : `CLIENT_ACCOUNT_VISIBLE=vrai` en recette.
- [ ] CA4 : essai réel noté : réservation chez deux professionnels de démonstration avec le numéro du porteur → création du compte depuis C3 → code reçu sur WhatsApp → C7 montre les deux rendez-vous ; en `fr` et `ar`.
- [ ] CA5 : suite complète verte ; essai validé par le porteur ; `privacy.updatedOnWithClientAccount` portée à la date de l'allumage. *Tests et captures de C3 : **déplacés au 027-x**.*

## Conditions de vérification
- [ ] Thème clair et thème sombre (selon l'identité visuelle validée)
- [x] Dans les trois thèmes (A, B, C) pour la proposition sur C3 (thème du professionnel) : 6 captures en matrice réduite, axe dans chaque thème ; C6 et C7 en identité du produit (ADR 007)
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [x] Hors ligne / réseau lent
- [x] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil) : vrai WhatsApp, vrai téléphone
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran sur le parcours (accessibilité de niveau courant)
- [x] Réseau lent

## Textes exacts
Fixés par le PO le 2026-12-19 (avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`). Règles d'écriture : celles de la fiche 027-a. **Arabe à faire relire par une personne de langue maternelle avant la fusion.**

| Clé | Français | Arabe | Relu PO |
|---|---|---|---|
| `booking.done.createAccountTitle` *(C3, sans session client)* | Retrouvez tous vos rendez-vous | اطّلعوا على جميع مواعيدكم | ☑ |
| `booking.done.createAccountHint` | Facultatif : créez votre compte avec un code reçu sur WhatsApp, sans mot de passe. | اختياري: أنشئوا حسابكم برمز يصلكم على واتساب، دون كلمة مرور. | ☑ |
| `booking.done.createAccount` *(bouton à contour)* | Créer mon compte | إنشاء حسابي | ☑ |
| `booking.done.inAccount` *(C3, client connecté, même numéro)* | Ce rendez-vous est aussi dans votre compte. | هذا الموعد موجود أيضًا في حسابكم. | ☑ |
| `booking.done.myAppointments` *(lien, même cas)* | Voir tous mes rendez-vous | عرض جميع مواعيدي | ☑ |
| `booking.done.otherNumber` *(C3, client connecté, réservé avec un autre numéro ; ni encadré ni lien)* | Ce rendez-vous n'apparaîtra pas dans votre compte : il a été pris avec un autre numéro. | لن يظهر هذا الموعد في حسابكم، لأنه حُجز برقم آخر. | ☑ |
| `clientAppointment.myAppointments` *(bas de C4 ouvert par le lien du rappel)* | Voir tous mes rendez-vous | عرض جميع مواعيدي | ☑ |
| `booking.footer.myAppointments` *(pied de C1, à côté de « Confidentialité »)* | Mes rendez-vous | مواعيدي | ☑ |

Les clés `client.myAppointments.linkAll` et `client.myAppointments.link` de la maquette sont remplacées par les trois dernières ci-dessus (l'espace `client.*` n'existe pas).

### Modèle WhatsApp `code_connexion` (S-067)
Options fixées par le PO (fiche 027-a) : catégorie authentification ; `fr` et `ar` ; recommandation de sécurité : oui ; expiration : 5 minutes ; bouton « Copier le code ». **Texte imposé par Meta, à relever dans ce ticket** par l'aperçu de Meta (`message_template_previews`, langue `fr` puis `ar`, avec la recommandation et l'expiration) et à recopier ici avant la recette :

| Langue | Corps (imposé) | Pied (imposé) | Bouton (imposé) |
|---|---|---|---|
| `fr` | à relever | à relever | à relever |
| `ar` | à relever | à relever | à relever |

Si Meta ne propose pas l'arabe pour ce type de modèle : un seul modèle, en français, pour tous (le dire au PO). Vérifier aussi que le nom affiché du numéro est bien « Rendo » (ticket 028) ; sinon les écrans prennent `authCode.hintWhatsAppNoName` au lieu de `authCode.hintWhatsApp`.

## Hors périmètre
- Proposer le compte ailleurs que sur C3 (non prévu).

## Questions au porteur
Aucune.

## Décisions

- 2026-12-24, architecte (tri `docs/revues/2026-12-24-tri-code-sans-comptes-architecte.md`) : code sorti vers **027-x** (appelé « 027-z-a » dans le tri ; renommé parce que le tableau des tickets ne lit qu'une lettre), **027-y** et **012-b**. Les décisions ci-dessous qui décrivent du code (C3 vers C6, session sur C3, pages « Confidentialité » et `/suppression-compte`, `cookies.7`, `retention.4`, e-mail d'ajout d'adresse) s'appliquent dans ces sous-tickets ; les tableaux de textes de cette fiche continuent de faire foi. Restent ici : modèle accepté, relecture arabe native (décision 55), `CLIENT_ACCOUNT_VISIBLE=true` en recette, essais réels (CA4, passage par l'e-mail, lien de l'encadré 4g).
- 2026-12-19, porteur (décision 55) : **avant d’allumer `CLIENT_ACCOUNT_VISIBLE`**, relecture par une personne de langue maternelle arabe de tous les textes `authCode.*` et des écrans de l’étape 9 (C6, C7, C3), en une seule fois.
- 2026-12-14, PO : à préciser par le designer avant ce ticket — un client qui revient doit pouvoir retrouver « Mes rendez-vous » (accès discret, par exemple depuis C4) ; aujourd'hui seule la page C3 y mène. Aucune fonction nouvelle : un simple lien.

- 2026-12-15, architecte (décision 34) : l'essai réel (CA4) ajoute un passage par l'e-mail : compte créé par e-mail → C7 vide → « Ajouter mon numéro WhatsApp » → code reçu → les rendez-vous apparaissent ; puis connexion par l'un et par l'autre dans le même compte. En recette, Resend n'écrit qu'à l'adresse du porteur (ticket 012) : l'essai se fait avec elle.
- 2026-12-19, PO (maquette C3 ; avis `docs/revues/2026-12-19-maquettes-etape-9-po.md`) : textes exacts fixés ci-dessus. Client connecté qui a réservé avec un autre numéro : une ligne d'information, sans encadré ni lien (S-070). Modèle `code_connexion` : texte imposé par Meta, options choisies par le PO (S-067), texte exact à relever ici.

- 2026-12-19, architecte (maquettes de l'étape 9 ; avis `docs/revues/2026-12-19-maquettes-etape-9-architecte.md`, parties 3 et 9) :
  1. **Dépendance ajoutée** : 027-f (numéro sans WhatsApp signalé après l'envoi).
  2. **Numéro de C3 vers C6 sans le mettre dans l'adresse** : « Créer mon compte » est un formulaire POST sans champ ; action `startClientAccountFromBookingAction(slug)` dans `app/(app)/[slug]/merci/actions.ts` (sur le modèle de `openStagingManagePageAction`) : revérifie `CLIENT_ACCOUNT_VISIBLE`, lit `rdv_booking`, pose le témoin signé **`rdv_login_prefill`** (`{appointmentId}.{expiresAtMs}.{signature}`, `HttpOnly`, `SameSite=Lax`, `Secure` en HTTPS, `Path=/connexion`, **10 minutes**), puis redirige vers `/connexion?retour=/mes-rendez-vous`. `booking-receipt-cookie.ts` devient générique (préfixe de clé et durée en paramètres ; préfixe `login-prefill:`). `/connexion` lit le numéro par une nouvelle fonction `findBookingReceiptPhone(db, appointmentId)` de `@rdv/db` (rendez-vous non annulé, ne rend que le numéro) et le met dans le champ ; **aucun code envoyé** sans appui ; témoin effacé après une connexion réussie.
  3. **Session sur C3** : `getSessionUser()` complété du numéro prouvé ; même numéro → `booking.done.inAccount` et lien vers C7 ; autre numéro → rien ; pas de session → l'encadré.
  4. **Page « Confidentialité » et `/suppression-compte` complétées ici** (textes du PO, fr et ar) : données du client qui crée un compte ; Meta reçoit aussi les codes de connexion ; Resend reçoit aussi l'adresse du client qui en a ajouté une ; durée du compte client ; suppression depuis « Mes rendez-vous » ; ligne du cookie `rdv_login_prefill` (le test `privacy-cookies-listed` échoue sans elle) ; phrase du client sur `/suppression-compte`. Changer `privacy.updatedOn`.

- 2026-12-23, PO (BUG-026) : `privacy.section.cookies.6` est pris par le cookie `rdv_google_origin` (ligne toujours affichée, fiche BUG-026). La ligne du cookie `rdv_login_prefill` devient **`privacy.section.cookies.7`**, même texte (fiche 027-c), toujours sous la condition du compte client. Si le 027-z est fusionné le premier, il garde `cookies.6` et c'est le BUG-026 qui prend `.7` : le dernier fusionné prend le numéro libre suivant, sans trou dans la liste.
- 2026-12-23, PO (recette du 027-g) : **coordination avec le 027-g sur la page « Confidentialité »**. Ce point **remplace**, pour les trois clés ci-dessous, le tableau du 027-c cité au point suivant :
  1. `privacy.section.data.client.account` : **ne pas reprendre le texte du 027-c**. Le texte en vigueur est celui de la fiche 027-g (« Si vous créez un compte : votre numéro WhatsApp ou votre adresse e-mail, ou les deux, pour vous connecter. Avec Google, nous ne gardons pas le nom de votre compte Google. », et son arabe). Si le 027-g est fusionné avant, la clé existe déjà : ne pas la réécrire. Sinon, la prendre telle quelle dans la fiche 027-g.
  2. `privacy.updatedOnWithClientAccount` (ajoutée au 027-g, date affichée quand `CLIENT_ACCOUNT_VISIBLE` est allumé) : c'est **cette** clé que le 027-z met à jour, à la date de sa fusion, en fr et en ar ; `privacy.updatedOn` reste la date de la page interrupteur éteint.
  3. `privacy.section.recipients.google.dataWithClientAccount` (027-g, « professionnel ou client ») : déjà conditionnée par l'interrupteur, ne pas y toucher.
  Les autres lignes du compte client (`accountLinks`, `recipients.meta.data`, `recipients.resend.data`, `retention.clientAccount`, `rights.client.account`, `cookies.6`, `retention.4`) s'ajoutent à côté, sous la même condition (`isClientAccountVisible()` dans `privacy-page.tsx`, comme le 027-g). Conflit probable dans `privacy.json` et `privacy-page.tsx` si les deux tickets sont ouverts en même temps : garder les clés et la condition du 027-g.
- 2026-12-19, PO (recette du 027-c, section 4 de sa fiche) : **textes exacts fixés** pour la place « compte client » de `/suppression-compte` (`accountDeletion.clients.account`, `.accountEffect`) et de la page Confidentialité (`privacy.section.data.client.account`, `.accountLinks`, `recipients.meta.data` et `recipients.resend.data` remplacés, `retention.clientAccount`, `rights.client.account`, `cookies.6`). Tableau complet dans la fiche 027-c, « Recette PO (19/12/2026) », à recopier ici au moment du code. Ces lignes ne s'affichent que si `CLIENT_ACCOUNT_VISIBLE` est allumé (S-076). BUG-022 ne bloque pas ce ticket.
- 2026-12-19, PO (recette du 027-f, réserves reportées ici) :
  1. **Lien e-mail dans l'encadré 4g** : à la recette, vérifier que « recevez plutôt un code par e-mail » porte bien le lien du 027-d dans les deux cas (refus immédiat et échec après coup signalé par le webhook), en fr et en ar.
  2. **Page « Confidentialité »** : `privacy.retention.4` remplacé par — fr : « Les codes de connexion et la trace de leur envoi, sans votre numéro : les codes sont valables 5 minutes, puis tout est effacé dans les 24 heures. » ; ar : « رموز الدخول وأثر إرسالها، دون رقمكم: الرموز صالحة لمدة 5 دقائق، ثم يُحذف كل شيء خلال 24 ساعة. » (☑ PO ; arabe compris dans la relecture de la décision 55).
  3. **BUG-021** (encadré étroit à 320 px, police à 200 %) corrigé avant d'allumer `CLIENT_ACCOUNT_VISIBLE` : ajouté aux dépendances.
- 2026-12-23, PO (recette du 013) : la relecture de la décision 55 comprend aussi l'arabe de `authGoogle.continue` (« المتابعة باستخدام Google », libellé non imposé par Google, repris sur C6 au 027-g), `proLogin.orEmail` (« أو ») et `proLogin.error.googleCancelled` ; si le libellé du bouton change, il change aussi dans `privacy.section.recipients.google.data` (fiche 027-g).
- 2026-12-19, PO (recette du 027-e, réserve reportée ici) : **e-mail du code d'ajout d'adresse**. Le code envoyé par `attachProvenEmail` (type `change-email`) prend ses propres textes `email.addEmailCode.subject` et `email.addEmailCode.body` au lieu de `email.loginCode` ; textes exacts fr et ar dans la fiche 027-e, « Recette PO (19/12/2026) », partie 2, à recopier ici au moment du code. Test : le faux `EmailSender` reçoit ce sujet pour un ajout d'adresse et `email.loginCode` pour une connexion. Arabe compris dans la relecture de la décision 55. Si le 040-b est rendu visible avant ce ticket, ce changement passe dans le 040-b.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
