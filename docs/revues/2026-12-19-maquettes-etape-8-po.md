# Avis PO — Maquettes de l'étape 8 (site installable, notifications, confidentialité)

- **Date** : 2026-12-19
- **Auteur** : product-owner
- **Objet** : maquettes `site-installable`, `notifications`, `confidentialite` (designer, 2026-12-19), avant validation par le porteur ; tickets 023, 024, 025, 037
- **Fait sur dossier** (lecture des fiches `.md`, des tickets, de l'architecture partie 9 et du registre des sources ; planches non essayées sur appareil)

## 1. Verdict
Les trois maquettes sont **justes sur le fond** et restent dans le périmètre. Aucune ne contredit « ce que le produit ne fait pas » : pas de paiement, pas de fonction propre à un métier, pas d'annuaire, rien de facturé au client ; pas d'invitation à installer, pas de notification au client, pas de bandeau de cookies (seuls des cookies nécessaires). **Recommandation au porteur : valider les trois**, avec les quatre réponses par défaut.

Les textes exacts (fr, ar) sont fixés dans les fiches 023, 024, 025 et 037 (« Textes exacts ») ; ils remplacent la partie 9 des trois fiches de maquette. L'arabe reste à faire relire par une personne de langue maternelle arabe avant la fusion de chaque ticket.

## 2. Ce que le PO a tranché

### 2.1 Notifications (ticket 024)
1. **Nom du client et date, rien d'autre** (variante A) : le nom n'est pas une donnée sensible au sens de la loi 09-08 ; le numéro, le métier et le mode (visio, sur place) n'apparaissent jamais ; l'écran verrouillé dépend du réglage du téléphone, ce que la page d'aide dit déjà. Pour un professionnel en séance, téléphone posé devant un client, un nom visible est acceptable pour les profs et les coachs. **À revoir avant de démarcher psychologues et thérapeutes** (S-061) : ce jour-là, proposer la variante sans nom ou un réglage.
2. **Changement par rapport à la maquette : toujours la date entière**, jamais « aujourd'hui » ni « demain » (S-062). Raison : une notification peut arriver en retard (téléphone hors réseau ; attente proposée jusqu'à 24 h) et rester des heures sur l'écran ; « demain » lu le lendemain désigne le mauvais jour. C'est la règle déjà suivie par les rappels (S-018). Exemple : « Karim Benali · mardi 22 décembre à 14 h 30 ». Le designer met à jour le dessin de l'exemple.
3. « Rendez-vous confirmé » aussi quand le client confirme depuis C4 (même événement pour le professionnel).
4. Notification d'essai à l'activation : **oui** ; ajout d'une phrase discrète si rien ne s'affiche (« Ne pas déranger »). « En haut de votre écran » retiré (faux sur ordinateur).
5. Aide « débloquer » : « l'icône juste à côté de l'adresse », jamais « cadenas » ni « à gauche » (S-051 ; « à gauche » est faux en arabe).
6. iPhone : iOS 16.4 au minimum, seulement depuis l'écran d'accueil [F] (S-065).

### 2.2 Site installable et page hors ligne (tickets 023, 025)
- Textes du designer gardés, à une nuance près : « Elle s'ouvrira toute seule quand la connexion reviendra. »
- **Manifeste unique, en français** : le nom « Rendo » est le même dans les deux langues (décision 29) ; la description n'est presque jamais montrée.
- Nom de l'appli Android : « Rendo ».
- Identité du produit et deux langues sur la page hors ligne : d'accord (S-066), c'est la seule solution qui ne garde rien de personnel dans le téléphone.

### 2.3 Page « Confidentialité » (ticket 037)
Texte final écrit. Points tranchés :
1. **Rôle du professionnel** : dit en mots simples, sans le qualifier juridiquement (« responsable » ou « sous-traitant ») : « Le professionnel chez qui vous prenez rendez-vous voit vos données et peut effacer votre fiche. Rendo les garde pour lui et ne s'en sert que pour le service décrit ici. » [P] (S-064). Raison : sans relecture juridique (choix du porteur), écrire que le professionnel est « responsable du traitement » ferait peser sur chaque prof ou coach une formalité CNDP qu'il ne connaît pas ; ne rien dire laisserait le client sans réponse à « qui voit mon numéro ? ».
2. **Le professionnel est ajouté aux destinataires** (il l'est déjà dans la mention de C2, S-033).
3. **Meta** : « Société américaine ; serveurs aux États-Unis et dans d'autres pays » ; « Meta les garde 30 jours au plus » [F] (R16 : Cloud API, 30 jours au plus ; stockage par défaut aux États-Unis).
4. **CNDP** : on ajoute « Si notre réponse ne vous convient pas, vous pouvez vous adresser à la CNDP, sur cndp.ma. » [F] (R17). Bonne pratique, sans coût, rassurante.
5. **« Nous répondons dans les 10 jours »** pour toute demande : cohérent avec l'article 8 de la loi 09-08 (S-016) et la page de suppression (décision 51). C'est un engagement du porteur, traité à la main.
6. **« Compter l'usage compris dans l'abonnement »** devient « Compter les messages et les minutes de visio de chaque professionnel » : vrai aujourd'hui, et ne parle pas d'un prix qui n'existe pas.
7. **« Ce que nous ne gardons jamais »** devient « Ce que nous ne gardons pas », et pour le motif et les notes « Rendo ne les demande pas » : un client peut écrire n'importe quoi dans le champ du nom, « jamais » serait une promesse fausse.
8. **Droits du client** : en V1, le professionnel peut effacer une fiche mais pas corriger le nom d'un client ; la page renvoie donc au contact pour voir ou corriger.
9. Ajouts : le message libre envoyé au numéro WhatsApp (heure gardée, jamais le texte, S-008) ; le caractère obligatoire du nom et du numéro (loi 09-08, art. 5) ; « C'est gratuit » pour les droits (art. 8).
10. Textes de l'étape 9 (compte client) : écrits avec les tickets 027.

### 2.4 Contradictions avec le périmètre
Aucune. Deux vigilances :
- **Ne pas ajouter** d'encadré « activez les notifications » sur l'agenda avant l'essai (question 3) : c'est une fonction de plus, à décider seulement si des professionnels ne trouvent pas le réglage.
- La page « Confidentialité » ne promet rien que le produit ne fait pas (pas de « vos données ne quittent jamais le Maroc », pas de « nous ne gardons jamais »).

## 3. En attente d'autres membres de l'équipe (ne bloque pas la validation des maquettes)
- **Architecte** : région d'envoi de Resend (États-Unis ou Europe) ; services de notification à citer ; durées des codes de connexion et des journaux (sans valeur, la ligne n'est pas publiée) ; liste exacte des cookies ; noms des réglages `PRIVACY_CONTROLLER_NAME` et `CNDP_RECEIPT`.
- **Designer** : exemple de notification avec la date entière (planches 2a à 4f).
- **Relecture native de l'arabe** des trois tickets.

## 4. Questions au porteur (recommandation et proposition par défaut)
1. Page hors ligne aux couleurs de Rendo, en français et en arabe à la fois ? **Oui** (recommandé).
2. La notification montre le nom du client et la date (« Karim Benali · mardi 22 décembre à 14 h 30 »), jamais le numéro ni le métier ? **Oui** (recommandé ; la date remplace « demain », voir 2.1).
3. Notifications activées seulement depuis les Réglages ? **Oui** (recommandé ; à revoir après l'essai).
4. Nom affiché comme responsable sur la page « Confidentialité » ? **Par défaut : le nom de ta structure légale si elle existe, sinon ton nom**, saisi par toi dans Render.

Rappel (un fait, pas une question) : la loi 09-08 demande une **formalité auprès de la CNDP avant de traiter des données personnelles**, donc avant d'ouvrir le pilote à de vrais clients. Ça ne bloque ni le code ni la page (la ligne du récépissé reste cachée tant qu'il manque).

## 5. Sources
Registre `docs/sources.md`, lignes S-061 à S-066, références R16 à R18.
