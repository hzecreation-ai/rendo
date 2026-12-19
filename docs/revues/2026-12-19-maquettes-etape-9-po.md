# Avis du PO — maquettes de l'étape 9 (compte client, connexion par WhatsApp)

*Product-owner, 2026-12-19. Avis **sur dossier** : lecture des six fiches (`c6-compte-client.md`, `c7-mes-rendez-vous.md`, `c3-proposition-compte.md`, `p1-connexion-whatsapp.md`, `p2-preuve-du-numero.md`, `p9-connexion-whatsapp.md`), du haut de `docs/design/maquettes/LISEZMOI.md`, des fiches 027, 027-a à 027-e, 027-z, 040, 040-a à 040-c, des textes existants (`packages/i18n/src/messages/*/proLogin.json`, `proProfile.json`, `proAccount.json`, `booking.json`, `clientAppointment.json`) et de la documentation de Meta sur les modèles d'authentification. Les planches `.html` n'ont pas été ouvertes sur un appareil.*

## En bref
- Les textes exacts (fr, ar) sont fixés dans les fiches 027-a, 027-b, 027-c, 027-d, 027-e, 027-z, 040-a, 040-b, 040-c (partie « Textes exacts »).
- **Un jeu commun `authCode.*`** porte tout ce qui touche au code (envoi, saisie, erreurs) ; il est défini en entier dans la fiche **027-a**, qui crée le mécanisme. Les écrans n'ont plus que leurs textes propres (`clientLogin.*`, `clientAppointments.*`, `clientAccount.*`, `proLogin.*`, `proProfile.*`, `proSettings.whatsAppLogin.*`).
- **Modèle `code_connexion`** : le texte est **imposé par Meta**, langue par langue ; nous ne choisissons que trois options (S-067).
- Cinq points tranchés (partie 3) ; avis sur les six questions au porteur (partie 4) : **oui aux six propositions par défaut**, avec une retouche du texte de la question 6.
- Lignes S-067 à S-073 ajoutées au registre des sources ; référence R19.

## 1. Le jeu commun `authCode.*`
Les mêmes situations (code envoyé, code faux, expiré, trop de demandes…) reviennent sur cinq écrans : C6, sous-écrans de C7, P1, P2, sous-écran de P9. Un seul jeu de textes = une seule relecture de l'arabe et un seul comportement.

Règles :
1. Tout texte **du code** vit dans `authCode.*` : boutons d'envoi et de bascule, second temps (titre, rappel du destinataire, aide, champ, « Continuer »), liens « nouveau code », « changer », et toutes les erreurs du code, y compris « numéro pris » et « adresse prise ».
2. Les textes **propres à un public** restent dans leur espace : aide du numéro (client : numéro étranger possible ; professionnel : mobile marocain), règles de forme du numéro (`booking.error.invalidPhone` pour le client, `proProfile.error.invalidPhone` et `.notMoroccanMobile` pour le professionnel).
3. Les clés `proLogin.*` du ticket 008 (P1 par e-mail) ont les **mêmes textes** que leurs équivalents `authCode.*`, sauf deux retouches ci-dessous. Proposition : P1 passe à `authCode.*` au ticket 040-b et les anciennes clés sont alors retirées. Le mécanisme (copie ou renvoi) est laissé à l'architecte ; le texte, lui, est celui de la fiche 027-a.
4. Deux retouches par rapport aux textes d'aujourd'hui :
   - `error.tooManyRequests` : « Réessayez dans un quart d'heure » devient « Réessayez un peu plus tard ». Avec les limites de 040-a (3 codes par 15 min, mais aussi 10 par 24 h et 10 par heure et par adresse IP), un quart d'heure peut être faux : on ne promet pas un délai qu'on ne tient pas.
   - `error.emptyCode` : « reçus par e-mail » est retiré (le code peut venir de WhatsApp).
5. **Boutons** : « Recevoir **un** code sur WhatsApp » et « Recevoir **un** code par e-mail » partout (le client comme le professionnel ; P1 dit déjà « un code »). Le designer proposait « le code » pour le client : harmonisé.
6. **Clés en conflit** dans les fiches du designer : `clientAccount.addEmail` et `clientAccount.addEmail.title`, `clientAccount.deleted` et `clientAccount.deleted.title`, `clientAppointments.noPhone` et `.noPhone.title` ne peuvent pas exister ensemble dans un fichier JSON imbriqué. Renommées : `….action` / `….text`. L'espace `client.*` (proposé pour « Voir tous mes rendez-vous ») n'existe pas : remplacé par `clientAppointment.myAppointments` (C4), `booking.done.myAppointments` (C3) et `booking.footer.myAppointments` (C1).

## 2. Modèle WhatsApp `code_connexion`
**Ce que dit Meta** (R19, lu le 2026-12-19) : un modèle de catégorie « authentification » a un **texte préétabli, non modifiable** : en anglais « *{{1}}* is your verification code. », avec en option « For your security, do not share this code. » et, en pied, « This code expires in N minutes. » (N de 1 à 90). Le bouton est au choix « Copier le code », « Remplissage automatique » ou aucun. **La traduction est faite par Meta** dans chaque langue : l'exemple espagnol de Meta est au **tutoiement** (« Tu código de verificación es… Por tu seguridad, no lo compartas. »).

**Décision du PO** (S-067) :
1. Catégorie authentification, nom `code_connexion`, deux langues : `fr` et `ar`.
2. Options : **recommandation de sécurité : oui** (c'est la protection contre le vol de compte : quelqu'un qui se fait passer pour Rendo et demande le code) ; **expiration : 5 minutes** (égale à la validité réelle du code, 027-a CA1 ; si l'une change, l'autre aussi) ; **bouton « Copier le code »**. Pas de remplissage automatique : il exige une appli Android native qui déclare son paquet et reçoit le code, ce qu'une appli faite du site (TWA) ne fait pas ; à rouvrir seulement si l'architecte montre le contraire.
3. Le texte français et le texte arabe sont **ceux de Meta** : nous ne les écrivons pas et ne pouvons pas les vouvoyer de force. Ils peuvent être au tutoiement en français : **accepté**, c'est la seule exception à la règle du vouvoiement, parce qu'elle est imposée et qu'elle est courte. Le texte exact sera **relevé au ticket 027-z** par l'aperçu de Meta (`message_template_previews`, langue `fr` puis `ar`) et recopié dans la fiche 027-z, partie « Textes exacts ». Si Meta ne propose pas l'arabe pour ce type de modèle, le modèle arabe est remplacé par le français pour tous (pas de modèle « utilitaire » bricolé : Meta le refuse pour un code).
4. Le message **ne contient pas le nom « Rendo »** : c'est le nom affiché du numéro qui le dit. D'où une condition sur l'aide `authCode.hintWhatsApp` (« Il arrive dans WhatsApp, de la part de Rendo. ») : elle n'est juste que si le nom affiché « Rendo » est accepté par Meta (ticket 028). **Vérification au 027-z** ; sinon, texte de repli `authCode.hintWhatsAppNoName` : « Il est valable 5 minutes. Il arrive dans WhatsApp. »
5. Pas de lien, pas d'image, pas d'emoji : ce type de modèle n'en accepte pas.

## 3. Points tranchés
### 3.1 C3 : réservé avec un autre numéro que celui du compte
Cas réel : un client connecté réserve pour sa fille ou son père et donne leur numéro (les rappels doivent aller à la personne qui vient). Ce rendez-vous **ne sera pas** dans son compte (il n'est lié qu'aux numéros prouvés).

Le designer proposait de ne rien dire. Risque : le client cherche ce rendez-vous dans « Mes rendez-vous », ne le trouve pas et croit à une panne. **Décision** : ni encadré « Créer mon compte » (il en a déjà un), ni lien, mais **une ligne d'information**, sans le numéro (il est déjà écrit juste au-dessus, dans la phrase des rappels) :
- `booking.done.otherNumber` : « Ce rendez-vous n'apparaîtra pas dans votre compte : il a été pris avec un autre numéro. »

Aucune action, donc la règle « une action principale » reste respectée (S-070).

### 3.2 `phoneTakenMeanwhile` : supprimé
Ce cas (un autre compte prouve le même numéro **pendant** que le professionnel tape son code) est une course de quelques secondes, presque impossible. Le texte proposé (« vient d'être vérifié par un autre compte… Si c'est le vôtre, connectez-vous avec lui ») en dit trop (il révèle qu'une autre personne agit au même moment) et envoie vers un chemin qui ne mène nulle part (voir 3.6). **Décision** : même message que le refus avant le code, `authCode.error.phoneTaken` : « Ce numéro est déjà utilisé par un autre compte. Vérifiez-le, ou indiquez-en un autre. » Retour au premier temps, rien modifié (comme 040-a CA3).

### 3.3 `codesPaused` : sans délai promis
Le plafond global (300 codes par 24 h, 040-a CA7) est une protection contre les abus. « Réessayez dans une heure » serait faux (fenêtre de 24 h). **Décision** (S-072) :
- `authCode.error.codesPaused` (P2, C7, P9, sans autre moyen) : « L'envoi des codes WhatsApp est suspendu pour le moment. Réessayez un peu plus tard. »
- `authCode.error.codesPausedUseEmail` (P1, C6, où l'e-mail existe) : « L'envoi des codes WhatsApp est suspendu pour le moment. Recevez plutôt un code par e-mail, ou réessayez un peu plus tard. »
- Le mot « momentanément » est évité (promesse) ; jamais de cause technique ni de mot « plafond ».

**Question à l'architecte** (pas au porteur) : sur P2, un professionnel neuf qui tombe sur ce plafond est **bloqué dans sa mise en route**. Proposition : le laisser continuer avec son numéro **déclaré** (comme avant l'étape 9) et le renvoyer prouver son numéro plus tard, par le mécanisme déjà prévu pour les comptes à numéro déclaré (040-a CA5). Le texte serait alors : « L'envoi des codes WhatsApp est suspendu pour le moment. Continuez : nous vous demanderons ce code plus tard. » (clé `proProfile.codesPausedContinue`, à n'utiliser que si l'architecte retient l'idée).

### 3.4 Numéro du professionnel sur P11 (et P9) : en entier
Le designer propose de masquer le numéro (« +212 6•• •• •• 67 ») sur P9 et P11. **Décision** : **en entier** sur P11, comme dans la maquette validée de l'étape 7, et je recommande aussi en entier sur la ligne de P9 et dans le sous-écran (S-071). Raisons :
- c'est la propre donnée du professionnel, sur son propre écran, derrière sa connexion ; son adresse e-mail est déjà affichée en entier au même endroit (et sous « Se déconnecter ») ;
- au Maroc, beaucoup de gens ont **deux cartes SIM** : avec deux chiffres seulement, on ne sait pas laquelle est enregistrée, et c'est justement ce qu'on vient vérifier avant de « Changer de numéro » ;
- le masquage reste là où il protège vraiment : **les journaux** (040-a CA11).

Conséquence : `proSettings.whatsAppLogin.valueLabel` (« numéro finissant par… ») devient inutile ; le CA2 de 040-c (« numéro actuel masqué ») est remplacé (décision notée dans la fiche). Le designer retouchera les planches 1a, 2a et 5a après la validation du porteur.

### 3.5 Rendez-vous à venir annulé dans C7
**Décision** : la proposition du designer est retenue (S-069). Il reste dans « À venir », à sa place dans l'ordre des dates, jusqu'à son **heure de fin** (même borne que « Passé », S-024), avec le statut écrit « Annulé ». Précisions :
- le jour **et** l'heure sont barrés, mais le mot « Annulé » n'est jamais barré et suffit seul (on ne s'appuie pas sur le trait) ;
- jamais l'étiquette « Visio ouverte » sur un rendez-vous annulé ;
- dans « Passés », un rendez-vous annulé garde « Annulé » (le statut « Annulé » passe avant « Passé ») ;
- un rendez-vous annulé **par le professionnel** reste visible de la même façon : c'est souvent celui que le client vient vérifier après le message d'annulation. L'écran ouvert (C4) dit déjà « Ce rendez-vous a été annulé par {name}. »

Raison : un client qui a reçu « votre rendez-vous de lundi est annulé » vient vérifier **lundi**, pas dans les passés.

### 3.6 Point signalé à l'architecte (pas de texte à fixer)
Un client qui a un compte par son numéro et qui s'inscrit ensuite comme professionnel avec son adresse e-mail voit son numéro refusé sur P2 (ADR 005, complément 2, point 4). La sortie proposée (« entrer par WhatsApp sur P1 ») le mène dans son compte client, où P2 lui demandera… son adresse, déjà prise par le compte professionnel à moitié créé. Le seul chemin qui marche aujourd'hui : supprimer son compte client (C7), puis reprendre P2. Cas rare (premier public : profs et coachs, pas leurs clients), mais à vérifier avant 040-a ; le message `phoneTaken` reste neutre en attendant.

## 4. Les six questions au porteur
| # | Question | Avis du PO |
|---|---|---|
| 1 | « Mes rendez-vous » aux couleurs de Rendo, chaque rendez-vous dans le thème de son professionnel | **Oui.** Conforme à l'ADR 007 et à la fiche 027. |
| 2 | « Créer mon compte » préremplit le numéro sans envoyer le code | **Oui.** Un code coûte (≈ 0,23 DH) et le client doit pouvoir choisir l'e-mail ; un geste de plus, assumé. |
| 3 | Prévenir dès C6 que l'e-mail seul ne montre pas les rendez-vous | **Oui.** Sinon C7 vide = « l'appli ne marche pas ». Texte fixé : « Vos rendez-vous s'afficheront quand vous aurez ajouté votre numéro WhatsApp. » |
| 4 | Garder la vérification du numéro sur P2 malgré les « deux minutes » | **Oui, on la garde.** Voir 4.1. |
| 5 | Lien « Espace professionnel » en bas de C6 | **Oui**, discret, en pied de page. C'est un lien vers une page existante, pas une fonction ; il ne présente aucun professionnel (pas d'annuaire). |
| 6 | La suppression du compte client dit que les rappels continuent | **Oui, c'est vrai** (vérifié : les rappels partent vers le numéro de la réservation, 027-c CA2 ne touche ni aux rendez-vous ni aux messages ; S-073). **Retouche** : on annonce l'envoi, jamais la réception (S-046) : « Vos rendez-vous restent chez chaque professionnel. Ceux à venir ne sont pas annulés, et leurs rappels WhatsApp partiront comme prévu. » |

### 4.1 Question 4 : « prêt en deux minutes »
- **Pourquoi garder la vérification** : depuis la décision 34, le numéro **sert à entrer dans le compte**. Un numéro non vérifié ne peut pas servir à se connecter (décision 35) ; sans preuve, la connexion par WhatsApp n'existe pas pour lui. C'est aussi ce qui garantit que les clients d'un thérapeute ne deviennent jamais visibles par quelqu'un qui aurait tapé un numéro au hasard.
- **Le chemin principal reste sous deux minutes** : par Google (le plus probable sur ordinateur) ≈ 1 min 10 à 1 min 45, par e-mail ≈ 1 min 40 à 2 min 35 (estimations du designer). Seule l'entrée par WhatsApp, qui ajoute aussi la preuve de l'adresse, peut dépasser.
- **Ce qui aide dans la vraie vie** : le professionnel sur ordinateur a souvent WhatsApp ouvert sur le même ordinateur (WhatsApp Web ou l'appli de bureau) : le code y arrive aussi, sans prendre son téléphone. Sur téléphone, le bouton « Copier le code » de Meta évite de recopier six chiffres. Et l'aide de P2 annonce le code avant qu'il parte (`proProfile.phoneHintCode` : « … Nous y enverrons un code sur WhatsApp. »), pour que le téléphone soit déjà à portée de main.
- **Mesure** : chronométrer au ticket 040-z, sur le téléphone du porteur et sur ordinateur, les trois chemins. Si le chemin Google ou e-mail dépasse **2 min 30** au chronomètre, on revient vers le porteur avec des pistes (par exemple, laisser prouver l'adresse e-mail plus tard pour qui entre par WhatsApp). Le chemin WhatsApp seul au-dessus de deux minutes n'est pas bloquant : c'est le moins fréquent.

**Recommandation** : accepter la proposition par défaut de la question 4.

## 5. Autres retouches de textes (par rapport aux fiches du designer)
- C6, `clientLogin.intro` : « Chez tous vos professionnels, avec un simple code » promettait trop : seuls les rendez-vous pris **avec ce numéro** apparaissent. Nouveau : « Ceux réservés avec votre numéro WhatsApp, chez tous vos professionnels. Première visite ou retour : le chemin est le même. »
- C6, `clientLogin.phoneHint` : « Celui que vous **avez donné** en réservant. »
- C6, titre de l'onglet : « Connexion · Rendo » (le designer : « Vos rendez-vous · Rendo », qui se confondait avec C7).
- C7, `clientAccount.addPhone.intro` : « Nous y enverrons un code sur WhatsApp » (plus concret que « Un code le vérifiera »).
- C7, ligne lue d'un rendez-vous sans métier : clé à part `rowLabelNoProfession` (pas de virgule vide lue par le lecteur d'écran).
- Arabe : « Votre numéro WhatsApp » = « رقمكم على واتساب » partout (déjà en usage sur P2), au lieu de deux formes.
- Arabe : « Visio ouverte » = « الفيديو مفتوح » (déjà en usage dans l'agenda, S-047).

## 6. Ce qui reste à faire par d'autres
- **Relecture de l'arabe par une personne de langue maternelle** : avant la fusion de chaque ticket (règle habituelle).
- **027-z** : relever le texte exact de Meta (fr, ar) et vérifier le nom affiché « Rendo ».
- **Designer** : après la validation du porteur, retoucher P9 et P11 (numéro en entier), C3 (ligne « autre numéro ») et la question 6 (nouveau texte).
- **Architecte** : points 3.3 (plafond sur P2) et 3.6 (client devenu professionnel) ; mécanisme de reprise des clés `proLogin.*` dans `authCode.*`.

## Sources
- Meta for Developers, « Authentication templates » — https://developers.facebook.com/docs/whatsapp/business-management-api/authentication-templates (R19, lu le 2026-12-19)
- Meta for Developers, « Authentication template previews » — https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/authentication-templates/template-preview/ (R19, lu le 2026-12-19)
