# Maquette — Page « Confidentialité » (ticket 037)

*Version 2 du 2026-12-19, rédigée par le designer. Statut : **validée par le porteur le 2026-12-19 (décision 52)** (structure, places des textes et des réglages ; responsable = sa structure, saisie par lui dans Render, décision 53). Textes : **texte définitif écrit par le product-owner dans le ticket 037** (« Textes exacts », recette PO requise) ; il remplace les textes proposés de la version 1. L'arabe est à faire relire par un locuteur natif.*
*Planche : `confidentialite.html`. Sources : ticket 037 (CA1 à CA6 et ses décisions) ; `architecture.md` 5.3, 5.5, 7.0, 9.1 à 9.4 ; ticket 036 (copies de secours : 7 jours ; décision 51 : délai de 10 jours) ; `themes.md` partie 5 (identité du produit) ; `suppression-compte.md` (page publique sœur, deux adresses) ; `c2-vos-coordonnees.md` (mention et lien) ; avis du PO et de l'architecte du 2026-12-19 (`docs/revues/2026-12-19-maquettes-etape-8-po.md`, `…-architecte.md`).*

---

## 1. Problème
- **Un client** touche « Confidentialité » sous le formulaire de réservation, sur son téléphone, avant de donner son numéro : il veut savoir **en dix secondes** à qui va son numéro et si on peut l'effacer.
- **Un professionnel** (ou un parent, un patient) veut savoir ce que Rendo garde, et comment le faire corriger ou effacer.
- **Google Play et la CNDP** demandent une page publique, en HTML, qui nomme le responsable et un moyen de contact, et dit quelles données, pourquoi, où, combien de temps, et quels droits.
- Le nom du responsable et l'adresse de contact sont **publics** mais ne doivent **jamais être écrits dans le dépôt** (dépôt public, décision du porteur du 2026-12-18).

## 2. Proposition
- **Identité du produit** (crème, prune), jamais un thème : la page engage le produit, pas un professionnel (`themes.md`, partie 5).
- **Deux adresses**, comme `/suppression-compte` : **`/confidentialite`** (français) et **`/ar/confidentialite`** (arabe), sans compte. Le lien de langue de l'en-tête passe de l'une à l'autre (architecte).
- **En-tête** : logo (vers l'accueil de la langue) et lien de langue. **Ouverte depuis les Réglages** (adresse avec `?depuis=reglages`) : à la place du logo, un lien **« Retour aux réglages »** (toujours vers `/pro/reglages`), parce que dans l'appli il n'y a pas de bouton « précédent » du navigateur.
- **Une colonne de lecture** (40 em au plus). Sur ordinateur, un **sommaire** à côté, qui reste visible et marque la partie en cours ; sur téléphone, le sommaire est une liste de liens sous « En bref ».
- **Ordre** (celui du CA2) :
  0. **Titre, date de mise à jour, une phrase** qui dit ce que contient la page.
  1. **En bref** : quatre phrases dans un encadré lilas (seulement le nécessaire ; rien n'est vendu ; visio jamais enregistrée ; corriger ou effacer). Pour qui ne lira que ça.
  2. **Qui est responsable** : nom du responsable, adresse de contact, numéro de récépissé de la CNDP (s'il existe), puis **le rôle du professionnel** en deux phrases simples (il voit les données de ses clients et peut effacer une fiche ; Rendo les garde pour lui).
  3. **Les données que nous gardons**, en trois sous-parties : *si vous prenez rendez-vous* (client, avec la phrase « nécessaires »), *si vous êtes professionnel*, *ce que nous ne gardons pas*.
  4. **Pourquoi nous les gardons** (finalités), en liste.
  5. **Où vont vos données** (destinataires et pays) : **le professionnel** en premier, puis Render, Meta (WhatsApp), LiveKit, Resend, Google, le service de notification ; tableau sur ordinateur, une carte par destinataire sur téléphone ; puis un encadré **« La visio »** et la phrase sur l'état des messages WhatsApp.
  6. **Combien de temps** (durées), dont les codes de connexion, les journaux techniques et les copies de secours.
  7. **Vos droits** : la phrase des droits (« C'est gratuit. »), puis *vous êtes client* / *vous êtes professionnel* (lien « Comment supprimer votre compte » vers `/suppression-compte`), puis un encadré **« Écrivez-nous à {contact}. Nous répondons dans les 10 jours. »**, puis la phrase sur la **CNDP** (lien `cndp.ma`).
  8. **Cookies** : seulement les nécessaires, chacun avec sa raison et sa durée.
- **Pied** : « Supprimer votre compte », « Accueil », « Rendo ».
- **Aucune action principale** : page d'information (architecture 7.0). Les liens sont des liens, jamais des boutons pleins.
- **Les places réservées à l'étape 9** (compte client : adresse e-mail facultative, codes envoyés au client, durée du compte client, suppression depuis « Mes rendez-vous ») sont marquées en jaune ; elles s'ajouteront avec les tickets 027.

### 2.1 Les trois valeurs qui viennent de réglages (jamais écrites dans le code ni dans le dépôt)
| Valeur affichée | Réglage du site (confirmé par l'architecte) | Qui la saisit | Si le réglage est vide ou invalide |
|---|---|---|---|
| Nom du responsable `{controllerName}` | `PRIVACY_CONTROLLER_NAME` (2 à 120 caractères) | Le porteur, dans Render (sa structure, décision 53) | **Production** : la mise en ligne échoue avec une erreur claire et **l'ancienne version reste en ligne** (la page serait fausse). Poste, tests, recette : ligne omise. **Aucune valeur par défaut dans le code** : les valeurs fictives (« Exemple SARL ») ne vivent que dans la configuration des tests. |
| Adresse de contact `{contact}` | `CONTACT_EMAIL` (décision du porteur du 2026-12-18) | Le porteur, dans Render | Idem ; même valeur que la page `/suppression-compte` (une seule source, même garde). |
| Numéro de récépissé de la CNDP `{cndpReceipt}` | `CNDP_RECEIPT` | Le porteur, quand il l'aura | La ligne **disparaît** (on n'écrit rien de faux en attendant). |

Les textes contiennent les repères `{controllerName}`, `{contact}`, `{cndpReceipt}` ; le code les remplit. L'adresse s'affiche comme un lien `mailto:`, de gauche à droite.

### 2.2 La date de mise à jour
Écrite **avec le texte** (dans les fichiers de traduction, clé `privacy.updatedAt`), changée par le PO à chaque modification du texte. Jamais la date de fabrication du site (elle changerait à chaque mise en ligne sans que le texte change).

## 3. Justification
- **« En bref » en premier** : la plupart des visiteurs viennent du formulaire et veulent une réponse tout de suite ; les quatre phrases suffisent à la majorité.
- **Séparer client et professionnel** : chacun trouve sa partie sans lire celle de l'autre ; le client n'a pas à lire le mot « métier » ou « abonnement ».
- **Le professionnel en tête des destinataires** : c'est la réponse à la première question du client (« qui voit mon numéro ? »).
- **Sommaire** : la page est longue (surtout en arabe) ; il permet d'aller droit à « Vos droits » ou « Cookies ».
- **Cartes sur téléphone** : un tableau à trois colonnes ne tient pas à 360 px sans défilement de côté.
- **Encadré « Écrivez-nous »** : c'est l'action la plus utile de la page ; il se repère sans être un bouton (règle : page d'information, pas d'action principale).
- **« Retour aux réglages » depuis l'appli** : sinon le professionnel reste bloqué sur la page dans l'appli Android ou l'iPhone (pas de barre du navigateur).
- **Deux adresses** : chaque langue a la sienne, comme la page de suppression ; un lien partagé s'ouvre dans la bonne langue, et les moteurs de recherche voient les deux.

## 4. Action principale
Aucune (page d'information, architecture 7.0). Liens : sommaire, `mailto:` vers le contact, « Comment supprimer votre compte », `cndp.ma`, langue, retour.

## 5. États

| État | Ce qu'on voit | Planche |
|---|---|---|
| Normal, ordinateur | Sommaire à côté, sept parties | 1a |
| Téléphone, ouverte depuis un formulaire ou la page de présentation | Logo en haut, sommaire en liste | 2b, 2c |
| Téléphone, ouverte depuis les Réglages (appli) | « Retour aux réglages » à la place du logo | 2a |
| Arabe (`/ar/confidentialite`) | De droite à gauche, logo arabe, adresse e-mail et `cndp.ma` de gauche à droite | 2b |
| Récépissé CNDP pas encore saisi | Ligne absente | 1a (note) |
| `CONTACT_EMAIL` ou `PRIVACY_CONTROLLER_NAME` absent en production | La mise en ligne échoue (erreur claire), l'ancienne version reste en ligne ; aucun visiteur ne voit une page fausse | — |
| Valeurs très longues | Nom du responsable long (120 caractères), adresse longue : passent à la ligne (`overflow-wrap: anywhere`) | — |
| Texte long en arabe | Interligne 1,75, colonne de 40 em, sommaire | 2b |
| Police à 200 %, 320 px | Une colonne, lien de langue sous le logo, mots longs coupés par un trait d'union | 2d |
| Chargement | Page légère, rendue par le serveur : pas d'état de chargement | — |
| Hors ligne | Page « hors ligne » (ticket 023), comme les autres pages | — |
| Vide, erreur | Sans objet | — |

## 6. Clavier et lecteur d'écran
- Un lien d'évitement « Aller au contenu » en premier (la page a un sommaire avant le texte sur ordinateur).
- Ordre : logo (ou « Retour aux réglages ») → langue → sommaire → titre (`h1`) → parties (`h2`), sous-parties (`h3`) → pied.
- Sommaire : `nav` nommée « Sur cette page » ; la partie en cours porte `aria-current="true"` ; chaque lien envoie le focus sur le titre de sa partie.
- Tableau : `th scope="col"` pour les colonnes, `th scope="row"` pour le nom du destinataire ; sur téléphone, une liste de définitions (`dl`).
- Adresse e-mail, `cndp.ma` et repères latins isolés (`<bdi>`, `dir="ltr"`) en arabe ; `lang` et `hreflang` sur le lien de langue.
- `<title>` : « Confidentialité · Rendo » / « الخصوصية · روندو ».

## 7. Identité, mode sombre, police, petit écran
- **Identité du produit** (`data-theme="brand"`), avec le test « pas de thème de professionnel » (ADR 007), même pour un professionnel connecté.
- **Contrastes** (valeurs de `identite-du-produit.md`, formule WCAG 2) : texte `#2A1830` sur crème 14,7:1 et sur blanc 16,5:1 ; texte secondaire `#5E4F63` 6,7:1 sur crème ; liens prune `#5B2A63` 9,5:1 sur crème, 10,7:1 sur blanc ; « En bref » : texte `#2A1830` sur lilas `#EFE4F0` 13,4:1, coches prune 8,7:1 ; focus prune 9,5:1 ; bords des cartes décoratifs. Aucune couleur nouvelle.
- **Polices** : titres en Fraunces (français) ou Noto Naskh Arabic (arabe), texte en police du système (comme les autres pages du produit).
- **Mode sombre** : `color-scheme: light` ; à vérifier sur l'appareil.
- **Police à 200 % et 320 px** : une colonne, aucun défilement horizontal ; sur ordinateur, sous 56 em, le sommaire passe au-dessus du texte.

## 8. Critères d'acceptation (pour le développeur)
1. `/confidentialite` (français) et `/ar/confidentialite` (arabe) répondent 200 sans session, en HTML, rendues à chaque requête (pour lire les réglages) ; `data-theme="brand"` même pour un professionnel connecté. Le lien de langue mène d'une adresse à l'autre.
2. La page contient, dans cet ordre : titre, date (`privacy.updatedAt`), phrase d'introduction, « En bref », puis sept parties `h2` (responsable `#responsable`, données `#donnees`, finalités `#pourquoi`, destinataires `#destinataires`, durées `#duree`, droits `#droits`, cookies `#cookies`).
3. `{controllerName}` et `{contact}` viennent des réglages `PRIVACY_CONTROLLER_NAME` et `CONTACT_EMAIL`, validés par `privacy-settings.ts` ; **aucune valeur par défaut dans le code**, aucune valeur réelle dans le dépôt (test qui ne trouve que l'adresse fictive des tests) ; en production (`SEARCH_INDEXING=1`), l'absence ou l'invalidité de l'un des deux fait échouer la fabrication et le démarrage avec une erreur claire (garde dans `next.config.ts`, tests de la fonction de garde) ; hors production, la ligne est omise ; `{contact}` est un lien `mailto:`.
4. `CNDP_RECEIPT` vide ou invalide → la ligne du récépissé n'est pas rendue ; rempli → « récépissé n° {cndpReceipt} ».
5. Ordinateur (≥ 56 em) : sommaire à côté du texte, collant ; téléphone : sommaire sous « En bref » ; destinataires en tableau sur ordinateur, en cartes (`dl`) sur téléphone, **le professionnel en premier**.
6. Avec `?depuis=reglages` (seule valeur lue), l'en-tête montre « Retour aux réglages » (lien fixe `/pro/reglages`, jamais une adresse tirée du paramètre) au lieu du logo ; l'adresse canonique reste sans paramètre.
7. Liens vers la page (CA3) : C2 (dans la mention), C1 (pied), P1 (pied), page de présentation (pied), `/suppression-compte` (pied), P9 (ligne « Confidentialité » du groupe « Préférences », valeur « Les données que Rendo garde », vers l'adresse de la langue du professionnel avec `?depuis=reglages`) ; libellé `common.privacy` partout ; chaque lien vers l'adresse de la langue affichée.
8. Page indexable en production (pas de `noindex`) ; `canonical` sur sa propre adresse ; `alternates` fr, ar et `x-default` (français) ; les deux adresses dans le plan du site.
9. `cndp.ma` est un lien vers `https://www.cndp.ma`.
10. À 320 px et police à 200 %, `fr` et `ar` : aucun défilement horizontal, aucun texte coupé ; axe sans violation critique ou sérieuse dans les deux langues ; Playwright : les deux adresses servies et liens présents depuis chaque écran cité (CA6).

## 9. Textes
Les textes exacts sont **ceux du ticket 037** (« Textes exacts », fixés par le PO le 2026-12-19) ; ils remplacent la partie 9 de la version 1 de cette fiche. Une clé par élément de liste (`.1`, `.2`…). Changements visibles sur la planche :
- « En bref » réécrit (« Nous gardons seulement ce qu'il faut pour vos rendez-vous. », etc.).
- « Qui est responsable » : « …, responsable de ce service. » et les deux phrases sur le rôle du professionnel (`proRole.1`, `proRole.2`).
- Données du client : fuseau « jamais affiché », message libre au numéro WhatsApp (heure seulement), phrase « nécessaires » ; « Ce que nous ne gardons pas » (et non « jamais »), avec « Rendo ne les demande pas ».
- Finalités : « Compter les messages et les minutes de visio de chaque professionnel. »
- Destinataires : **le professionnel** ajouté ; Meta « Société américaine ; serveurs aux États-Unis et dans d'autres pays », « Meta les garde 30 jours au plus » ; service de notification = Google, Apple, Microsoft ou Mozilla, « chiffrées : ce service ne peut pas les lire », États-Unis ; Resend : « États-Unis » tant que le domaine d'envoi n'est pas créé en Irlande (sinon « Irlande (Union européenne) », architecte, ticket 028).
- Durées : codes de connexion « valables 5 minutes ; seule une empreinte est gardée, effacée dans les 24 heures » ; journaux « effacés au bout de 7 jours » (valeurs de l'architecte, à mettre dans les phrases du PO ; 14 jours si l'hébergement passe à l'offre supérieure).
- Droits : « C'est gratuit. » ; client : « Le professionnel peut effacer votre fiche… Pour voir ou corriger vos données, écrivez-nous. » ; phrase CNDP.

## 10. Questions et points pour l'équipe
- **Porteur** : question 4 tranchée (décisions 52 et 53) : le responsable affiché est sa structure, saisie par lui dans Render (`PRIVACY_CONTROLLER_NAME`), jamais écrite dans le dépôt. **Rappel (fait légal)** : la formalité auprès de la CNDP est à faire avant d'ouvrir le pilote à de vrais clients ; la page ne bloque pas dessus.
- **Architecte** : purge quotidienne des codes de connexion expirés à ajouter (condition de la phrase « effacée dans les 24 heures ») ; test qui fige la liste des cookies (chaque cookie posé par le code doit figurer dans la liste de la page).
- **PO** : phrases finales des durées avec les valeurs de l'architecte ; pays de Resend quand le domaine d'envoi sera créé (ticket 028) ; textes de l'étape 9 avec les tickets 027 ; relecture native de l'arabe.
- **024 et 037 touchent P9** : pas en même temps (LISEZMOI des tickets).

## 11. Ce qui n'a pas pu être vérifié
- Rendu sur un vrai téléphone, dans l'appli Android, police système au maximum, mode sombre forcé.
- Longueur réelle de la page en arabe avec le texte final.
- Exigences exactes de Google Play et de la CNDP à la date du ticket (le PO les revérifie).
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-19 — création (designer). Statut : à valider par le porteur.
- 2026-12-19 — **validée par le porteur (décision 52)** ; responsable = sa structure (décision 53). Version 2 (designer) : deux adresses `/confidentialite` et `/ar/confidentialite` (architecte) ; garde de production qui fait échouer la mise en ligne au lieu d'arrêter le site, aucune valeur par défaut dans le code ; le professionnel parmi les destinataires, son rôle sous « Qui est responsable », « ce que nous ne gardons pas », phrase CNDP, durées et services de notification ; textes renvoyés au ticket 037 (PO).
