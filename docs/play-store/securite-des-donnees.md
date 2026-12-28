# Questionnaire « Sécurité des données » (*Data safety*)

Réponses à recopier dans la console (page *App content*), tirées du code le 2026-12-24, relues par le PO le même jour. À revoir **à chaque changement de données ou d'interrupteur** : une réponse fausse peut faire retirer l'appli.

Règles lues le **2026-12-24** :
- [G1] « Provide information for Google Play's Data safety section » : https://support.google.com/googleplay/android-developer/answer/10787469?hl=en
- [G2] « Understanding Google Play's app account deletion requirements » : https://support.google.com/googleplay/android-developer/answer/13327111?hl=en

Ce que ces règles imposent ici :
- L'appli affiche notre site : ce que le site envoie au serveur compte comme **collecté** par l'appli.
- Une seule déclaration vaut pour toutes les versions distribuées et tous les utilisateurs. Une donnée obligatoire pour un seul groupe (ici, le professionnel) est déclarée **obligatoire**.
- Un **prestataire** qui traite les données pour nous, ou un transfert que la personne déclenche et attend, n'est pas un « partage ».
- Une donnée traitée **seulement en mémoire**, le temps du service, se déclare quand même ; Google ne l'affiche pas sur la fiche.

Relues le 2026-12-28 pour l'abonnement (ticket 059-o) : **aucune réponse de la console ne change** ; détail dans « Abonnement du professionnel », partie 3.

Hypothèse : réponses pour la version à laquelle mène la fiche, avec **toutes les fonctions ouvertes** (rappels, visio, notifications, Google, compte client, connexion WhatsApp).

## 1. Questions générales
| Question | Réponse | Source |
|---|---|---|
| L'appli collecte-t-elle ou partage-t-elle des données demandées ? | **Oui** | partie 2 |
| Toutes les données sont-elles chiffrées pendant le transport ? | **Oui** | HTTPS partout, HSTS (`security-headers.ts`) ; visio en WebRTC, toujours chiffré ; appels à Meta, Resend et LiveKit en HTTPS |
| Les personnes peuvent-elles demander la suppression ? | **Oui** | P11, `/suppression-compte`, `/confidentialite` |
| Création de compte (libellés à vérifier dans la console, absents de l'aide) | **identifiant et autre authentification** (e-mail ou numéro, puis code à usage unique) **et OAuth** (Google) ; jamais de mot de passe | `auth.ts` |
| Adresse pour supprimer son compte | `https://<adresse du site>/suppression-compte` | ticket 036 |
| Supprimer des données sans supprimer le compte (libellé à vérifier dans la console) | **Oui** : `https://<adresse du site>/confidentialite#droits` | le professionnel supprime un client (ticket 035) ; demande à l'adresse de contact |
| Revue de sécurité indépendante, badge UPI, règles « Familles » | **Non** | sans objet |

`/suppression-compte` ne remplit la règle de Google [G2] que si `CONTACT_EMAIL` est posé : c'est le chemin de qui n'a plus accès à son compte.

## 2. Données à déclarer
Buts, noms de Google : *App functionality* (F), *Account management* (C), *Fraud prevention, security, and compliance* (S), *Analytics* (A).

| Type (console) | Ce que c'est chez nous | Collectée | Partagée | Éphémère | Obligatoire | Buts | Source dans le code |
|---|---|---|---|---|---|---|---|
| *Personal info > Name* | nom affiché du professionnel ; nom tapé par le client ; nom du compte Google du professionnel | Oui | Non | Non | Oui | F, C | `User.name`, `Professional.displayName`, `Client.displayName`, `Appointment.bookedName` |
| *Personal info > Email address* | adresse du professionnel ; adresse du client qui a un compte par e-mail ou Google | Oui | Non | Non | Oui | F, C, S | `User.email` ; empreinte dans `RateLimitCounter` |
| *Personal info > Phone number* | numéro WhatsApp du professionnel et du client | Oui | Non | Non | Oui | F, C, S | `declaredPhoneE164`, `User.phoneNumber`, `Client.phoneE164` ; empreintes dans `RateLimitCounter`, `AuthCodeMessage` |
| *Personal info > User IDs* | identifiant du compte Rendo, identifiant du compte Google relié, lien `/nom-du-professionnel` | Oui | Non | Non | Oui | F, C | `User.id`, `Account.accountId`, `Professional.slug` |
| *Personal info > Other info* | métier ; langue, thème, durée des rendez-vous du professionnel ; langue du client | Oui | Non | Non | Oui | F, C | `Professional`, `Reminder.locale` |
| *Calendar > Calendar events* | créneaux et rendez-vous : jour, heure, visio ou sur place, état, client. **L'agenda du téléphone n'est jamais lu** | Oui | Non | Non | Oui | F | `WeeklyAvailability`, `Appointment` |
| *App activity > Other actions* | réponse au rappel ; état des messages WhatsApp ; nombre de messages et minutes de visio par professionnel | Oui | Non | Non | Oui | F, A | `Reminder`, `UsageEvent` |
| *Device or other IDs* | adresse d'abonnement aux notifications, propre au navigateur ou à l'appli, et ses clés | Oui | Non | Non | **Non** : seulement si le professionnel active les notifications | F | `PushSubscription` |
| *Photos and videos > Videos* | image de la caméra pendant la visio, jamais enregistrée | Oui | Non | **Oui** | **Non** : visio facultative, caméra coupable | F | `livekit-video-service.ts` (`roomRecord: false`) |
| *Audio files > Voice or sound recordings* | son du micro pendant la visio, jamais enregistré | Oui | Non | **Oui** | **Non** : visio facultative | F | idem |
| *App info and performance > Diagnostics* | mesures techniques de la visio (qualité de connexion, débit, participants, durée) gardées par LiveKit | Oui | **Oui** (confirmé par l'architecte le 2026-12-24) | Non | **Non** : seulement en visio | F, A, S (collecte et partage) | `livekit-client` ; contrat LiveKit [L1], [L2] |

## 3. Données à ne pas déclarer, et pourquoi
| Type (console) | Raison |
|---|---|
| *Location* | jamais demandée ni déduite. Dans notre code, l'adresse IP sert seulement à limiter les abus : empreinte à clé secrète, effacée par la purge quotidienne après la fin de sa fenêtre (24 h au plus). Google demande de juger l'adresse IP selon son usage [G1]. Le fuseau du client n'est plus demandé ni gardé (E4) |
| *Address* | jamais demandée |
| *Financial info* | l'appli n'en demande aucune et ne contient aucun paiement. Les paiements de l'abonnement sont notés à la main, hors de l'appli : voir « Abonnement du professionnel » ci-dessous |
| *Health info* | ni motif de rendez-vous ni note. Le métier est un texte libre ; pour un soignant, la liste des rendez-vous peut laisser deviner un état de santé (architecture 9.4), mais Rendo ne demande aucune donnée de santé |
| *Messages* | Rendo n'a pas de messagerie. Un message écrit au numéro WhatsApp de Rendo n'est pas envoyé par l'appli ; son heure et son identifiant chez Meta sont gardés, jamais son texte. Cet identifiant semble contenir un numéro de téléphone : BUG-031 |
| *Contacts* | le carnet d'adresses du téléphone n'est jamais lu. Les noms et numéros des clients sont dans *Name* et *Phone number* |
| *In-app search history* | la recherche de P7 sert à répondre, notre code n'en garde rien. **Réponse à revoir au 028** si les journaux de Render gardent l'adresse des requêtes (ligne suivante) |
| *Crash logs* | aucun outil de suivi d'erreurs dans l'appli ni dans le site. Les journaux écrits par notre code ne portent ni nom, ni numéro, ni adresse. **À vérifier au 028** : avec un espace Render Pro, Render journalise aussi chaque requête, avec l'adresse IP et l'adresse demandée (donc, d'après cette page, le nom cherché sur P7, `?q=`) : https://render.com/docs/logging, lu le 2026-12-24 |
| *Photos*, *Files and docs*, *Web browsing*, *Installed apps* | jamais lus. La photo du compte Google est jetée à la création du compte |
| Identifiant publicitaire | aucune publicité, aucun outil de mesure |

### Abonnement du professionnel (ticket 059-o)
- **Ce que l'appli demande** : rien de plus. Ni carte, ni coordonnées bancaires, ni prix, ni bouton ou lien de paiement. Le professionnel paie par virement ou en espèces, en dehors de l'appli.
- **Ce que Rendo garde** : pour chaque paiement, la date, le montant, la durée, la formule et le moyen (virement ou espèces), avec une note facultative. C'est le porteur qui les note dans l'administration, réservée à lui ; ils ne viennent pas de l'appareil du professionnel.
- **Après la suppression du compte** : la date, le montant, la durée, la formule et le moyen restent, sans le nom ni aucun lien avec la personne (décision 58.5).
- **Réponse** : *Financial info > Purchase history* **non déclaré**, parce que Google appelle « collecte » ce qui est transmis depuis l'appli [G1]. **À confirmer par le porteur dans la console** avant l'envoi : le déclarer quand même (collecté, non partagé, but *Account management*) reste possible, ces réponses pouvant déclarer plus, jamais moins.
- **À revoir** si l'appli affiche un jour les paiements au professionnel ou permet de payer.

## 4. Destinataires
| Destinataire | Ce qu'il reçoit, d'après le code | « Partage » au sens de Google ? |
|---|---|---|
| Le professionnel | nom, numéro et rendez-vous de ses clients ; état des messages | Non : le client réserve chez lui et s'y attend |
| Render, Francfort | toute la base et le site | Non : prestataire [C1] |
| Meta (WhatsApp) | **rappels** : numéro, langue, nom du professionnel, jour, heure, liens personnels ; **annulation** : les mêmes, sans lien ; **connexion** : numéro et code. Jamais le nom du client | Non : prestataire [C2] |
| LiveKit | son et image en direct ; identité neutre (`client`, `professional`), aucun nom ; adresse IP et données de connexion | Son et image : non, prestataire, non conservés [L1]. **Mesures techniques : oui**, LiveKit les traite aussi pour ses propres besoins, l'exception « prestataire » ne s'applique pas [L2] |
| Resend (pas encore dans le code : à revérifier au 012-b) | adresse e-mail et code de connexion ; une fois l'abonnement ouvert, les e-mails d'abonnement du professionnel (dates, prix, consignes, paiement reçu) | Non : prestataire [C3] |
| Google (connexion) | la connexion est lancée par la personne ; Google nous rend nom et adresse, ses jetons ne sont pas gardés | Non : action de la personne |
| Services de notification (Google, Apple, Microsoft, Mozilla) | notification chiffrée (nom du client, jour, heure), illisible pour eux | Non : transport chiffré, activé par le professionnel |

Contrats lus le 2026-12-24 (vérifier au 028 que ce sont ceux des comptes ouverts) :
- [C1] Render : https://render.com/dpa
- [C2] WhatsApp : https://www.whatsapp.com/legal/business-data-processing-terms
- [C3] Resend : https://resend.com/legal/dpa
- [L1] LiveKit, résidence des données (« doesn't retain » le son et l'image ; mesures de session gardées dans la région du projet) : https://docs.livekit.io/deploy/admin/regions/data-residency
- [L2] LiveKit, contrat de traitement, 2.3 (LiveKit est responsable du traitement des *Telemetry Data*, pour ses propres besoins) et annexe 1 (durées) : https://livekit.com/legal/data-processing-addendum

## 5. Comparaison avec la page « Confidentialité »
| Donnée ou destinataire | Page (`privacy.json`) | Accord ? |
|---|---|---|
| Nom, numéro, rendez-vous, réponse, état des messages (client) | `data.client.1` à `.3` | Oui |
| Langue du client ; durée des rendez-vous du professionnel | `data.client.1`, `data.pro.3` | Oui (E6 réglé) |
| Heure d'un message libre, jamais son texte | `data.client.4` | Oui |
| Compte client | `data.client.account`, affichée avec l'interrupteur | Oui |
| Nom, métier, e-mail, numéro, langue, créneaux, thème (professionnel) | `data.pro.1` à `.3` | Oui |
| Compteurs de messages et de visio | `data.pro.4` | Oui |
| Appareils avec notifications | `data.pro.5`, `recipients.push` | Oui |
| Abonnement : dates, formule, paiements ; écran d'administration | `data.pro.subscription`, `data.pro.admin`, `purposes.subscription`, `retention.subscription`, affichées dès que les sept réglages sont complets | Oui |
| Visio jamais enregistrée | `data.never.1`, `recipients.video` | Oui |
| Render, Google, le professionnel | `recipients.*` | Oui |
| LiveKit | `recipients.livekit.data` | Oui (E1 réglé) |
| Meta | `recipients.meta.data` ; `dataWithLoginCodes` dès qu'une connexion par WhatsApp est allumée | Oui (E2, E6 réglés) |
| Resend | `recipients.resend.data` ; `dataWithClientAccount` avec le compte client ; `dataWithSubscription` avec l'abonnement réglé | Oui (E3 réglé) |
| Empreintes contre les abus (IP, e-mail, numéro) | `purposes.7` donne le but, pas la donnée | Oui, jugé suffisant par le PO (recette du 037) |

### Écarts à régler avant l'envoi à Google
- **E1, LiveKit : réglé par le 027-x.** La page disait que LiveKit reçoit « l'image et le son […] et sa durée ». Il reçoit aussi des mesures techniques de la visio (qualité de la connexion, durée), les utilise pour améliorer et protéger son propre service, et les garde 60 jours au plus par défaut ; jamais l'image ni le son. **Décidé le 2026-12-24 (architecte)** : réponse « partagée » confirmée ; le nouveau texte de `privacy.section.recipients.livekit.data` (`fr` et `ar`) est fixé par le PO et livré par le **027-x (CA12)**.
- **E2, Meta : réglé par le 027-x.** La page ne citait pas les **codes de connexion** envoyés par WhatsApp. Le numéro du professionnel part aussi chez Meta dès que `PRO_WHATSAPP_LOGIN_VISIBLE` est allumé. Textes fixés par le PO, livrés par le **027-x (CA12)** pour le client et le professionnel.
- **E3, Resend : réglé par le 027-x.** La page ne parlait que de l'adresse du professionnel ; celle du client part aussi quand le compte client est ouvert ; la page le dit alors.
- **E4, fuseau du client : réglé le 2026-12-25 (ticket 058).** Il était enregistré à chaque réservation sans qu'aucun écran ni message ne s'en serve (décision 25). Le site ne le demande plus et ne l'enregistre plus ; il est retiré de la page « Confidentialité » et de la réponse *Other info*. La première PR doit être en ligne avant la publication de la fiche ; la seconde PR efface la colonne et les valeurs déjà gardées.
- **E5, page `/suppression-compte` : réglé par le 027-x.** Elle disait seulement au client de s'adresser au professionnel. Avec le compte client ouvert, elle explique aussi la suppression de ce compte.
- **E6, langue du client : réglé par le 027-x** (trouvé à la revue + QA). La langue choisie à la réservation est gardée avec chaque message (`Reminder.locale`) et transmise à Meta ; la page ne le disait pas. Elle ne citait pas non plus la durée des rendez-vous réglée par le professionnel. Déclarées ci-dessus dans *Other info*. Le lien du rendez-vous, envoyé à Meta avec les rappels, manquait aussi. **Textes fixés par le PO le 2026-12-24**, livrés par le **027-x (CA12)**.

Si la version envoyée à Google n'a pas encore toutes les fonctions, garder ces réponses : elles déclarent plus, jamais moins.
