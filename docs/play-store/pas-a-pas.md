# Publier Rendo en test fermé : pas-à-pas du porteur

Écrit le 2026-12-24 d'après l'aide de Google Play lue ce jour-là (adresses en bas). Les libellés sont ceux de l'aide en anglais ; ta console peut les afficher en français. Toi seul ouvres la console, saisis et envoies. **Les identifiants de l'examinateur et les adresses des testeurs ne vont que dans la console**, jamais dans le dépôt, un ticket ou un message.

## Avant de commencer
| Il faut | Où |
|---|---|
| Textes validés par toi, arabe relu | [`fiche.md`](fiche.md) |
| Visuels validés | ticket 026-b |
| Écarts E1 à E6 réglés | [`securite-des-donnees.md`](securite-des-donnees.md), partie 5 |
| Compte de démonstration prêt et essayé | partie 5, « Accès pour l'examen » |
| `PRIVACY_CONTROLLER_NAME` et `CONTACT_EMAIL` posés sur le site | `docs/deploiement.md` |
| Rappels, annulation et visio réels | 021-z, 022-z |

**Quel site l'appli ouvre-t-elle ?** Son adresse est mise dans l'appli à la fabrication (`ANDROID_SITE_HOST`).
- **Test interne** (étape 3) : la recette suffit. Pas de fiche ni de questionnaire « sécurité des données » exigés [A5].
- **Test fermé** (étape 6) : **sur la production, après le ticket 028** (décision de l'architecte du 2026-12-24). La recette gratuite s'endort et sa base expire au bout de 30 jours : l'examinateur et les 12 testeurs tomberaient sur un site lent ou vide.

## 1. Vérifier le compte (10 minutes)
1. https://play.google.com/console, page **Home** : termine les vérifications en attente (identité, e-mail, téléphone) [A1].
2. **Account details** : note le **type** de compte, personnel ou organisation, et dis-le au chef de projet.
3. Compte personnel : fais aussi « Verify that you have access to an Android mobile device », avec l'application mobile Play Console sur un vrai téléphone, Android 10 ou plus [A2].

À savoir : Google affiche publiquement, pour un compte personnel, ton nom légal, ton pays et l'e-mail du développeur ; pour une organisation, le nom légal, le numéro D-U-N-S, l'adresse, l'e-mail et le téléphone [A3].

## 2. Créer l'appli (5 minutes) [A4]
**Create app** :
- *App name* : le titre français de `fiche.md` ;
- *Package name* : `ma.rendo.app`. **Définitif** : vérifie chaque lettre ;
- langue par défaut : *French (France) – fr-FR* ; *App* ; *Free* ;
- e-mail de contact : à saisir par le porteur (il sera public) ;
- déclarations : lis-les, accepte, dont *Play App Signing*.

## 3. Test interne : vérifier l'appli de Google (30 minutes)
1. GitHub > Actions > **Release** > Run workflow : récupère le fichier `.aab` (`docs/deploiement.md`, « Étape 4 »). Chaque envoi à Google demande une version plus haute que la précédente.
2. **Test and release > Testing > Internal testing** : onglet *Testers*, **Create email list**, ajoute ton adresse Google. Puis **Create new release**, envoie le `.aab`.
3. **Garde la clé créée par Google** (choix par défaut). Ta clé `rendo.keystore` devient la clé d'envoi (*upload key*).
4. **Empreintes** : page *Play app signing* (**Protected with Play > Play Store distribution > Go to Play app signing**), partie *App signing key*. Copie **toutes** les empreintes SHA-256. Google signe une nouvelle appli avec **trois clés** : une pour Android 16 et moins, deux pour Android 17 et plus [A6]. S'il en manque une, la barre d'adresse s'affiche sur une partie des téléphones.
5. Render > service du site > **Environment** > `ANDROID_CERT_SHA256` : **garde** l'empreinte déjà là et ajoute les nouvelles, séparées par des virgules. **Save and deploy**.
6. Ouvre `https://<adresse du site>/.well-known/assetlinks.json` : tu dois compter quatre empreintes (la tienne et trois de Google).
7. Téléphone : **désinstalle d'abord l'appli installée à la main** (même identifiant, autre signature : Android refuserait l'installation). Ouvre le lien du test, accepte, installe depuis le Play Store.
8. Vérifie : pas de barre d'adresse, connexion, agenda, notifications, français puis arabe.

L'appli du Play Store et celle de `release.yml` ne se remplacent pas l'une l'autre. À partir d'ici, n'installe plus que celle du Play Store.

## 4. Remplir la fiche (20 minutes) [A4]
1. **Grow users > Store presence > Store listings** : textes français, visuels du 026-b.
2. Ajoute la traduction *Arabic – ar* : textes arabes, captures arabes.
3. **Store settings** : catégorie, étiquettes et contact (`fiche.md`, « Réglages de la fiche »).

## 5. Page *App content* (45 minutes) [A7]
**Monitor and improve > Policy and programs > App content**. Dans cet ordre, car Google demande la confidentialité, la publicité et l'accès avant le public visé [A8].

| Déclaration | Réponse |
|---|---|
| *Privacy policy* | `https://<adresse du site>/confidentialite` |
| *Ads* | **No**, aucune publicité |
| *Sign-in details* | accès limité par une connexion : voir « Accès pour l'examen » |
| *Target audience and content* | **18 and over** seulement : l'appli est l'outil d'un professionnel. Ne coche pas la restriction d'accès aux mineurs (*Restrict Minor Access*) : elle est facultative ici |
| *Content ratings* | voir « Classification du contenu » |
| *Data safety* | [`securite-des-donnees.md`](securite-des-donnees.md). **N'envoie pas le questionnaire** avant que les nouveaux textes de la page « Confidentialité » soient en ligne : E1 (LiveKit), E2 (codes WhatsApp), E3 et E5 (compte client) et E6 (langue du client), tous livrés par le 027-x. Les lignes des codes et du compte client n'apparaissent qu'une fois leurs interrupteurs allumés (027-z, 040-z) |
| *Financial features* | *My app doesn't provide any financial features* [A9] |
| *Health apps* | *My app doesn't provide any health features* [A10] (confirmé par le PO le 2026-12-24), voir la remarque |
| *Advertising ID* | **No** |
| Actualités, administration publique (si demandé) | **No** |

**Remarque sur la santé.** Google range la prise de rendez-vous **médicaux** et la téléconsultation dans les fonctions de santé [A10]. Rendo n'a aucune fonction propre à la santé, mais aucun métier n'est exclu. La réponse est **confirmée par le PO le 2026-12-24**, tant que la fiche et l'appli ne visent pas les soignants. Elle est **à revoir avant de démarcher psychologues et thérapeutes**, ou si un texte ou un visuel parle de santé. Si Google juge autrement, déclare *Healthcare Services and Management*, sans contester.

### Classification du contenu [A11]
E-mail pour l'organisme de classification (IARC) : à saisir par le porteur. Catégorie : la plus proche d'un outil professionnel (ni jeu, ni réseau social). L'aide ne publie pas les questions ; réponses à donner selon le sujet :

| Sujet | Réponse |
|---|---|
| Violence, peur, sexualité, nudité, langage grossier, drogues, alcool, tabac, jeux d'argent | **Non** |
| Les utilisateurs communiquent-ils entre eux (voix, image) ? | **Oui** : la visio, entre un professionnel et son client seulement |
| Contenu publié et visible d'autres utilisateurs | **Oui** si la question vise aussi le nom et le métier de la page de réservation ; ni photo ni commentaire |
| Partage de la position avec d'autres utilisateurs | **Non** |
| Achats dans l'appli | **Non** |

En cas de doute sur une question, arrête-toi et demande au chef de projet : *Save draft* garde tes réponses.

### Accès pour l'examen (décision de l'architecte du 2026-12-24)
**Ce que Google exige** [A12] : des identifiants valables en permanence, **réutilisables**, sans limite de lieu, expliqués en anglais. Si l'appli demande un code à usage unique, il faut un accès réutilisable qui s'en passe.

**La solution** : un compte professionnel **fictif**, ouvert par « Continuer avec Google », avec le code par e-mail en secours. Aucun changement de code. **Jamais** de code fixe, de compte qui saute la vérification ni de lien de connexion permanent : ce serait une porte dérobée.

**Il faut d'abord, sur le site de production** :
- Google ouvert (013, clés posées), avec un écran d'autorisation **publié** : en mode essai, seuls les comptes déclarés dans le projet Google peuvent entrer ;
- l'envoi réel d'e-mails à toute adresse (012, domaine vérifié au 028), pour le secours ;
- un **second mobile marocain, à toi** : le compte doit avoir un numéro prouvé par un code WhatsApp, et un numéro ne sert qu'à un compte. N'invente jamais un numéro : il peut appartenir à quelqu'un.

**Préparer le compte**
1. Ouvre une **boîte e-mail neuve, ailleurs que chez Gmail**, réservée à l'examen, sans rien de personnel. Si la boîte était chez Gmail, un blocage de Google fermerait les deux chemins à la fois.
2. Crée un **compte Google avec cette adresse** (choix « utiliser mon adresse e-mail actuelle », libellé à vérifier).
3. Un mot de passe long et différent pour chacun ; **pas de validation en deux étapes**, ni sur la boîte ni sur le compte Google. Ne donne **ni ton téléphone ni ton adresse personnelle** comme moyen de confirmation. Si Google exige un téléphone, arrête-toi et demande au chef de projet.
4. Dans Rendo, entre avec « Continuer avec Google » et finis la mise en route : nom et métier fictifs, second numéro, créneaux.
5. Prends quelques rendez-vous fictifs à venir, dont un en visio, avec un numéro à toi : les rappels partent vraiment.

**Essayer avant l'envoi**, depuis un navigateur neuf **et un autre réseau** (par exemple le partage de connexion du téléphone) :
- chemin 1 : « Continuer avec Google » mène à l'agenda ;
- chemin 2 : la même adresse, puis le code lu dans la boîte, mène au **même** compte.

**Saisir dans la console** (*Sign-in details*), et nulle part ailleurs : l'adresse et le mot de passe du compte Google, puis l'accès à la boîte (adresse de sa page de connexion, identifiant, mot de passe). Dans *Any other instructions*, colle ce texte :
```text
Rendo is an appointment tool for professionals. There is no password: users sign in with Google or with a one-time code sent by email. The demo account contains fictional data only.

Option 1 - Google (recommended)
1. Open the app. On the sign-in screen, tap "Continuer avec Google".
2. Sign in with the Google account provided.
3. You land on the calendar ("Agenda"). All features are available from the menu.
If Google sends a confirmation message, you can read it in the mailbox provided.

Option 2 - Code by email
1. On the sign-in screen, enter the same email address.
2. Open the mailbox provided (this is not a Gmail mailbox; its sign-in page, login and password are given with the credentials).
3. Enter the 6-digit code. It is valid for 5 minutes. You can request a new one at any time.
Both options open the same Rendo account.

To switch to Arabic, open "Réglages" (Settings) and choose the language.
To delete an account: "Réglages" > "Votre compte". Please do not delete the demo account.
```

**Avant chaque envoi à Google** : l'examinateur peut annuler un rendez-vous ou supprimer le compte. Refais les deux essais et remets des rendez-vous à venir.

**Si l'examen échoue à cause de l'accès**
1. Lis le motif du refus et vérifie les deux chemins.
2. Renvoie en mettant le code par e-mail **en premier** dans les instructions.
3. Si Google refuse encore : **arrête-toi** et préviens le chef de projet, qui revient à l'architecte. Un accès permanent dans le code demanderait un ADR et ton accord.

Risque restant : le chemin Google répond à la règle ; le code par e-mail, seul, peut être refusé, car il reste à usage unique.

## 6. Test fermé (30 minutes, puis attente) [A5]
Seulement une fois la production en ligne (028).
1. **Test and release > Testing > Closed testing > Manage track**. Pays : **Maroc**, et ceux de tes testeurs.
2. Onglet *Testers* : **Create email list**, une adresse **Google** par testeur (un fichier CSV doit être sans BOM). Indique une adresse de retour, puis **Save changes**.
3. **Create new release** : envoie un `.aab` fabriqué avec l'adresse du **site définitif**, version plus haute que celle du test interne. Notes de version en `fr-FR` et `ar` (500 caractères au plus par langue).
4. Corrige les erreurs signalées, puis **Publishing overview > Send for review**. Examen : jusqu'à 7 jours, parfois plus [A13].
5. Une fois publié, copie le lien et envoie-le. Il peut mettre quelques heures à marcher. Chaque testeur l'ouvre, **accepte**, puis installe l'appli.
6. Un testeur inscrit au test **interne** ne reçoit pas le test fermé : il doit d'abord quitter le premier. Pense à toi.

### Compte personnel : 12 testeurs pendant 14 jours [A14]
- Pour les comptes **personnels** créés après le 13 novembre 2023. L'aide ne cite pas les comptes d'organisation : vérifie ce que la console te demande.
- Il faut au moins **12 testeurs inscrits sans interruption pendant les 14 jours** qui précèdent la demande. Qui sort et revient repart de zéro. Vise 15 à 20 personnes.
- **Note la date où le 12ᵉ testeur accepte** : la demande est possible 14 jours pleins après. Compte ensuite environ 7 jours d'examen.
- Garde les retours des testeurs par écrit : Google demande un résumé, ce que tu as changé, et pourquoi l'appli est prête (**Dashboard > Apply for production**).

La publication pour tous reste une décision à part.

## 7. À noter dans la fiche 026
Type de compte ; version envoyée ; nombre d'empreintes ajoutées ; date d'envoi et d'acceptation ; date du 12ᵉ testeur et date la plus proche de la demande ; résultat de l'essai sur ton téléphone. **Aucun nom, aucune adresse, aucun identifiant.**

## Sources (aide de Google Play, lues le 2026-12-24)
Adresse commune : `https://support.google.com/googleplay/android-developer/answer/<numéro>?hl=en`
- [A1] Verify your developer identity information : [10841920](https://support.google.com/googleplay/android-developer/answer/10841920?hl=en) ; Get started with Play Console : [6112435](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en)
- [A2] Device verification requirements : [14316361](https://support.google.com/googleplay/android-developer/answer/14316361?hl=en)
- [A3] Required information to create a developer account : [13628312](https://support.google.com/googleplay/android-developer/answer/13628312?hl=en)
- [A4] Create and set up your app : [9859152](https://support.google.com/googleplay/android-developer/answer/9859152?hl=en)
- [A5] Set up an open, closed, or internal test : [9845334](https://support.google.com/googleplay/android-developer/answer/9845334?hl=en) ; Prepare and roll out a release : [9859348](https://support.google.com/googleplay/android-developer/answer/9859348?hl=en)
- [A6] Use Play App Signing : [9842756](https://support.google.com/googleplay/android-developer/answer/9842756?hl=en)
- [A7] Prepare your app for review : [9859455](https://support.google.com/googleplay/android-developer/answer/9859455?hl=en)
- [A8] Manage target audience and app content settings : [9867159](https://support.google.com/googleplay/android-developer/answer/9867159?hl=en)
- [A9] Financial features declaration : [13849271](https://support.google.com/googleplay/android-developer/answer/13849271?hl=en)
- [A10] Health apps declaration form : [14738291](https://support.google.com/googleplay/android-developer/answer/14738291?hl=en)
- [A11] Content rating requirements : [9859655](https://support.google.com/googleplay/android-developer/answer/9859655?hl=en)
- [A12] Requirements for providing sign in details for review : [15748846](https://support.google.com/googleplay/android-developer/answer/15748846?hl=en)
- [A13] Control when app changes are reviewed and published : [9859654](https://support.google.com/googleplay/android-developer/answer/9859654?hl=en)
- [A14] App testing requirements for new personal developer accounts : [14151465](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)
- Version d'Android visée : une nouvelle appli doit viser l'API 36 ou plus depuis le 2026-08-31 ; la nôtre vise 36. [11926878](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en)
