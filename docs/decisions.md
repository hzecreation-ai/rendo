# Décisions du porteur

Chaque décision est datée et garde les mots du porteur. En cas de contradiction, la plus récente l'emporte.

> Chemins et noms d'autres projets retirés le 2026-12-14 avant publication ; le sens des décisions n'a pas changé.

> Ce fichier est le **journal des décisions du porteur**. Les décisions techniques (fiches de décision d'architecture, ou ADR, écrites par l'architecte) sont rangées à part, dans le dossier `docs/decisions/`.

## 2026-12-13

1. **Origine de l'idée.** Partie des « cours particuliers en visio », élargie par le porteur : « on peut la développer, profiter de ce système et le généraliser aussi pour des coachs... tout ce qui peut être service visio. Ça me fait penser à Doctolib car tu peux réserver et faire ta visio le jour du rdv ! »

2. **Paiement mis de côté.** « On la garde mais on se concentre pas sur la partie paiement. Au Maroc on aime payer cash. Donc cette partie sera étudiée après. »

3. **Forme du produit.** « Je pense que ça sera un SaaS multi domaine, avec une app web et mobile. »

4. **Pas de métier privilégié.** « Il faut pas se concentrer sur un métier. Le métier sera qu'une propriété du pro pour l'instant. »

5. **Accroche.** « Que tu sois prof, coach ou ..., gère tous tes rdv clients en un seul endroit ! »

6. **La médecine n'est pas exclue** (elle l'était au tout début). « Oublie la médecine vu qu'on [ne va] pas se concentrer sur le métier ! Pourquoi pas par la suite, le médecin pourrait trouver notre solution pratique et l'utiliser. »

7. **Principe de simplicité.** « L'idée est simple mais ce que je souhaite c'est une appli tellement simple à utiliser et ergonomique que ça donne envie de l'utiliser ! »

8. **Comptes.** Le client a un compte, comme le professionnel. Réserver sans compte est une option pour un premier rendez-vous. « Le 1er point oui ça peut être une option pour un premier client ! Parce que sinon le client a déjà un compte aussi comme le pro. »

9. **Statistiques et historique gardés.** « Statistique on le garde, historique de rdv pour quel client... »

10. **Fonctionnalités : plus tard.** « Pour les fonctionnalités on verra après. »

11. **Lancement de l'étude**, sans installer d'outil supplémentaire. Périmètre confirmé : les besoins, les concurrents, et ce qui distinguera le produit.

12. **Emplacement du projet.** Le dossier du projet a été déplacé à côté des autres projets de l'équipe : « Oui, déplace-le ».

## 2026-12-14

13. **Besoins validés.** Le porteur a validé la version 1 de `docs/besoins.md` et accepté d'un coup les dix propositions de sa partie 8 : « OK pour tout ». Sont donc décidés :
    1. **Vétérinaires** : pas de fonctions propres dans ce produit pour l'instant. Un vétérinaire peut l'utiliser pour ses rendez-vous ; le carnet de santé de l'animal et les rappels de vaccins restent une idée à part.
    2. **Trois règles de simplicité adoptées** : le professionnel est prêt en deux minutes ; la visio s'ouvre en un geste depuis le rappel ; un écran, une seule action principale.
    3. **Projet antérieur du porteur** : l'architecte l'examine et dit ce qui est réutilisable ; pas de reprise d'office.
    4. **Coût des rappels et de la visio** : inclus dans l'abonnement du professionnel, jamais facturé au client, avec un plafond mensuel à fixer après le pilote.
    5. **Langues** : français et arabe dès le lancement ; les clients peuvent écrire en darija ; l'anglais plus tard si besoin.
    6. **Premiers professionnels à démarcher** : profs particuliers et coachs, l'appli restant ouverte à tous ; psychologues et thérapeutes ensuite, une fois le volet données personnelles réglé.
    7. **Entretiens avec 15 à 20 vrais professionnels** : avant de figer le prix et la liste des fonctionnalités, sans bloquer l'architecture.
    8. **Lien de réservation à partager** : indispensable dès la première version.
    9. **Rappel avec « je confirme / j'annule »** : indispensable dès la première version, par WhatsApp en priorité.
    10. **Relecture par un juriste marocain** (CNDP, données à l'étranger, données de santé) : avant d'ouvrir le pilote à de vrais clients.

14. **Dépôt Git local.** Après l'installation du modèle de dépôt du kit, le porteur a accepté la création du dépôt Git local (premier enregistrement sur `main`, puis branche `develop`) : « Oui, crée-le ». Aucun dépôt distant, aucun envoi.

15. **Fiche du projet remplie en 8 questions.** Réponses du porteur, une par une :
    1. **Le produit en une phrase** : « Une appli web et mobile où tout professionnel de service au Maroc gère ses rendez-vous clients : réservation, rappel, et visio le jour du rendez-vous. » Réponse : « Oui, c'est ça ».
    2. **Conditions d'usage** : « Les clients vont surtout utiliser leur mobile, mais le pro, il sera sûrement sur son ordinateur, mais utilise aussi l'app mobile quand il est en dehors du bureau. Donc tout doit être soigné. » L'écran d'ordinateur et l'écran de téléphone sont donc aussi importants l'un que l'autre.
    3. **Ce que le produit ne fait pas** : « D'accord pour les 4 ». Pas de paiement dans l'appli pour l'instant ; pas de fonctions propres à un métier ; pas d'annuaire où les clients cherchent un professionnel (chaque professionnel amène ses propres clients avec son lien) ; rien n'est facturé au client.
    4. **Ton** : « Vouvoiement partout ». La proposition de l'équipe était « tu pour le professionnel, vous pour ses clients ». Conséquence : l'accroche (décision 5), écrite au « tu », est à réécrire au « vous ».
    5. **Niveau de risque du domaine** : « Courant ». La proposition de l'équipe était « sensible ».
    6. **Relecture juridique** : « Non, aucune relecture ». Ce choix **remplace le point 10 de la décision 13** (relecture par un juriste marocain avant d'ouvrir le pilote). À retenir : la formalité auprès de la CNDP reste une obligation de la loi 09-08, quel que soit ce choix.
    7. **Inspiration** : « Doctolib et Calendly », pour l'idée seulement, sans rien copier.
    8. **Accessibilité** : « Courant » (utilisable avec une police très agrandie, au clavier et au lecteur d'écran sur les parcours principaux). La proposition de l'équipe était « minimal ».

16. **Périmètre de la première version.** « D'accord pour tout ». Sept points, tirés uniquement des besoins validés ; tout le reste attend :
    1. le professionnel crée son compte et indique ses créneaux en deux minutes ;
    2. il reçoit son lien de réservation à partager ;
    3. le client réserve par ce lien, sans compte la première fois, et le professionnel le voit aussitôt dans son agenda ;
    4. le rappel part tout seul par WhatsApp, avec « je confirme / j'annule » ;
    5. la visio s'ouvre en un geste depuis le rappel, sans rien installer ;
    6. le professionnel retrouve l'historique par client et le nombre de ses rendez-vous ;
    7. en français et en arabe, sur le web et en appli mobile.

    Ce périmètre remplace la décision 10 (« pour les fonctionnalités on verra après ») pour la première version. Il pourra bouger après les entretiens de terrain.

17. **Architecture validée.** Le porteur a validé `docs/architecture.md` et accepté d'un coup les douze réponses par défaut de sa partie 13 : « Je valide tout ». Sont donc décidés :
    1. **Technologie** : un seul site web très soigné, qui sert aussi d'appli Android sur le Play Store.
    2. **iPhone** : pas d'App Store dans la première version. Le client sur iPhone est servi dans son navigateur ; le professionnel sur iPhone ajoute le site à son écran d'accueil. À rouvrir si le pilote montre beaucoup de professionnels sur iPhone.
    3. **Hébergement des données** : en Europe (Francfort).
    4. **WhatsApp** : en direct avec Meta, sans intermédiaire. Le porteur ouvre lui-même les comptes.
    5. **Comptes** (Meta, Google Play) : au nom de sa structure légale si elle existe, sinon à son nom.
    6. **Rappels** : deux par rendez-vous, la veille et une heure avant.
    7. **Connexion** : Google ou code par e-mail pour le professionnel ; code reçu sur WhatsApp pour le client. Ni mot de passe ni SMS.
    8. **Notification** sur le téléphone du professionnel quand un client réserve, confirme ou annule.
    9. **Nom du produit** : à choisir avant le ticket « rappels WhatsApp », pendant la phase de design.
    10. **Budget du pilote** : environ 400 à 1 100 DH par mois, payés en dollars par carte. Accepté.
    11. **iPhone pour les essais** : emprunté au besoin.
    12. **Quand le professionnel annule** : le client reçoit automatiquement un message WhatsApp.

    Les points 8 et 12 complètent le périmètre de la décision 16.

18. **Tableau des tickets.** Le porteur a demandé une interface pour voir les tickets : « Est-ce qu'on pourrait utiliser un skill pour gestion ticket qui nous donne une interface pour voir ! » Aucun skill tout prêt de son catalogue ne lit les fiches du kit ; les plugins de gestion de tâches apportent chacun leur propre format. Son choix : « Un tableau fait pour nos fiches ». Un petit skill `/tableau` lit les fiches de `docs/tickets/` et affiche un tableau (à faire, en cours, en revue, terminé). Les fiches restent la référence et les agents travaillent comme avant ; rien ne sort de l'ordinateur.

19. **« Multi domaine » veut dire « multi site » : chaque professionnel a sa page à son image, par un choix de thèmes.** En réponse aux trois directions d'identité visuelle proposées par le designer : « Vu que l'app est une app multi domaine, que j'ai pas encore expliqué suite à ta demande, [ça] veut dire multi site, du coup chaque pro doit avoir sa propre identité en personnalisant sa page ! Du coup je pense [que] toutes ces directions proposées doivent être au choix via un menu thème. L'idée est présentée d'une manière simple ! On peut la rendre plus complexe en donnant la possibilité au user de sélectionner des couleurs et polices... mais je pense [qu']on va rester sur des thèmes pour l'instant ! » Précisions données le même jour :
    1. **Ce que le thème habille** : « De son outil en entier, [...] tous ses menus ! Et ce thème est appliqué aussi à ses clients ! » Le thème choisi par le professionnel s'applique donc à tout son espace et aux pages vues par ses clients. La proposition de l'équipe était de le limiter aux pages vues par les clients.
    2. **Le produit lui-même** : aucune des trois directions. « Je pense à avoir une page qui représente notre outil, qui est très bien designée... Ensuite quand un pro crée son compte, il bascule vers la vraie app, en attribuant un thème par défaut (direction A) pour ensuite donner au pro [la possibilité] de modifier le thème. »
    3. **Adresse de la page du professionnel** : sous notre adresse (du type `notre-site/nom-du-professionnel`), comme le prévoit l'architecture validée. Ni sous-domaine ni nom de domaine propre pour l'instant.

    Conséquences : les directions A « Argile », B « Nuit et safran » et C « Encre » deviennent **trois thèmes** ; le thème par défaut d'un nouveau professionnel est **A** ; pas de choix libre des couleurs ni des polices pour l'instant ; une **page de présentation du produit**, très soignée, s'ajoute, avec sa propre identité. La décision 4 (« pas de métier privilégié ») reste vraie : « multi domaine » avait d'abord été compris comme « tous métiers » seulement. Ces points complètent le périmètre de la décision 16.

20. **Réponses sur le découpage.** Questions de l'architecte et du product-owner (`docs/tickets/LISEZMOI.md`, `docs/revues/2026-12-14-ordre-des-etapes-po.md`), posées le 2026-12-14 :
    1. **Dépôt GitHub** : « Public ». La proposition de l'équipe était « privé ». Conséquence : tout le code et tous les documents du projet seront visibles de tout le monde ; avant le premier envoi, vérifier qu'aucun secret ni aucune donnée personnelle n'est publié, historique compris. Le porteur crée lui-même le dépôt et autorise le premier envoi.
    2. **Page « confidentialité »** : « Oui ». Google Play l'exige pour publier une appli.
    3. **Corriger et supprimer** : « Oui ». Le professionnel corrige son nom et son métier, supprime un client, supprime son compte ; le client supprime le sien.
    4. **Visio et sur place** : « Oui, par plage horaire ». Un professionnel peut recevoir en visio sur certaines plages et sur place sur d'autres ; le client voit le mode à côté de chaque heure.
    5. **Essai de l'appli Android (ticket 006)** : sur la recette en ligne. Réponse par défaut retenue par le chef de projet, sans enjeu pour le porteur.

    Les points 2, 3 et 4 complètent le périmètre de la décision 16. Le découpage lui-même (jalon 3) reste à valider, une fois les thèmes et ces réponses intégrés.

21. **La page de présentation ne parle pas des thèmes.** En voyant un brouillon du designer pour la page de présentation du produit (une vitrine des trois thèmes et la phrase « trois thèmes au choix ») : « Faut pas parler de thème sur la page ! » La page de présentation et la page de connexion et d'inscription présentent l'outil lui-même, sans mention des thèmes ; les thèmes n'apparaissent que dans l'espace du professionnel, au menu « Thème ». Le thème A reste attribué d'office à la création du compte, sans texte qui l'annonce. Le porteur a aussi demandé si ce qu'il voyait était la maquette finale : les planches doivent dire clairement, en mots simples, qu'elles servent à choisir un style et ne sont pas la page finale.

22. **Découpage, thèmes et identité du produit validés.** Le porteur a validé d'un coup les quatre propositions présentées : « Je valide tout ». Sont donc décidés :
    1. **Le découpage** de la première version en 10 étapes et 53 tickets (`docs/tickets/LISEZMOI.md`), dans l'ordre revu par le product-owner (jalon 3).
    2. **Le système de thèmes** (`docs/design/themes.md`) : « Argile » par défaut, « Nuit et safran », « Encre » ; l'annulation réglée de la même façon dans les trois (statut « annulé » en gris, danger en framboise, bouton d'annulation à contour) ; le thème suit le professionnel, les pages communes à tous portent l'identité du produit ; pas de thème sombre dans la première version.
    3. **L'identité du produit** : la piste 1 « Carnet » (fond crème, couleur prune, titres à empattements) pour la page de présentation, la connexion et l'icône ; l'accroche au « vous » : « Que vous soyez prof, coach ou autre, gérez tous vos rendez-vous clients en un seul endroit. »
    4. **Le tableau des tickets** (skill `/tableau`) lui convient ; le tout est fusionné dans `develop`.

    L'identité visuelle est donc validée avant le premier écran (jalon 3 bis). Restent à valider, une par une, les maquettes de chaque écran avant son ticket.

23. **Maquettes de l'étape 3 validées.** « Je valide tout » : page de présentation, connexion (P1), profil (P2), créneaux (P3), lien (P4) et éléments de base (`docs/design/maquettes/`), avec les trois réponses par défaut du designer : pendant l'inscription, menu caché et seulement « Étape N sur 3 » ; sur « Vos créneaux », rien de coché à l'arrivée ; les trois blocs de la page de présentation gardés. Les détails techniques relevés par le designer (réglages de thème, clés de texte, longueurs de champs) sont confiés au product-owner et à l'architecte au moment des tickets.

24. **Dépôt GitHub, après la relecture du ticket 030.** Le tech-lead a relu tout ce qui serait publié (`docs/revues/2026-12-14-relecture-depot-public-tech-lead.md`) : aucun secret, mais l'adresse e-mail du porteur dans chaque enregistrement, l'étude de marché et ses notes, des chemins du poste et le nom d'autres projets. Réponses du porteur :
    1. **Privé pour l'instant** (« Privé pour l'instant ») : remplace le choix « public » de la décision 20.1. Il pourra devenir public plus tard, après un ménage.
    2. **Adresse e-mail** : « Non, garder mon adresse ». La proposition de l'équipe était une adresse anonyme fournie par GitHub pour les nouveaux enregistrements. Si le dépôt devient public, la question se reposera.
    3. **Règle « aucune mention d'IA »** : « Oui, elle vise les signatures » : sont interdits « co-auteur », « généré par » et les signatures d'assistant dans les commits, les PR et le code ; les fichiers de travail de l'équipe d'agents restent versionnés.
    4. **Étude de marché** : « Supprimer le doublon, garder le reste » : la copie en double `reports/` est retirée ; l'étude et ses notes restent tant que le dépôt est privé.

    Conséquence : les tickets 005 et 031 visent un dépôt **privé** ; les minutes de vérification automatique gratuites sont limitées, la CI reste sobre (filtre de chemins, artefacts seulement en cas d'échec).

25. **D'abord le Maroc seulement.** À la question du product-owner sur l'affichage de l'heure pour un client à l'étranger : « On va d'abord faire que pour le Maroc ! Donc pas [de] client à l'étranger ; s'il y en a un, qu'il s'adapte à l'horaire pour l'instant ! » Toutes les heures (écrans, rappels WhatsApp) s'affichent à l'heure du Maroc, avec la mention « heure du Maroc » ; aucune conversion vers l'heure du client. Le calcul des fuseaux déjà construit (ticket 003) reste en place sans être affiché, pour plus tard si la diaspora le demande. Cela remplace, pour la première version, les textes `time.twoZones` et `time.twoZonesOtherDay` fixés par le PO le même jour.

26. **Mention de l'heure.** « Oui, pas de mention sur mes écrans. Et pour les clients ! On va préciser le fuseau horaire plutôt. » Puis, au choix proposé : « Heure du Maroc (GMT) ». Les écrans du professionnel ne portent aucune mention ; les écrans du client et les rappels WhatsApp écrivent « heure du Maroc, GMT » (par exemple « 17 h 00 (heure du Maroc, GMT) »). Précise la décision 25.

27. **Nom du produit : Rendo, piste préférée.** Après la seconde série du designer (`docs/design/nom-du-produit.md`) : « Rendo j'aime bien ! » Ce n'est pas encore un choix définitif : la marque (OMPIC) reste à vérifier par le porteur. Relevé le 2026-12-14 dans l'annuaire public des noms de domaine : `rendo.com` est pris depuis 2001, `rendoapp.com` depuis 2026, `rendo.app` est pris ; la disponibilité de `rendo.ma` n'a pas pu être lue ainsi. Un logiciel de caisse « Rendo » et une plateforme « RendV » existent (recherche du designer).
    - Vérifications faites par le porteur le 2026-12-14 : `rendo.ma` est **libre** chez Hostinger (34,99 USD la première année, puis 39,99 USD par an) ; sur `directinfo.ma` (OMPIC), la recherche « rendo » ne donne **aucun résultat** (entreprises, marques nationales, dessins et modèles, brevets ; base mise à jour le 2026-12-12). Non couverts par cette recherche : les marques internationales qui désignent le Maroc, et les noms proches à l'oreille.

28. **Nom du produit : Rendo.** « Oui, c'est Rendo. » Le produit s'appelle **Rendo** ; « RDV Pro » n'était qu'un nom de travail. Domaine visé : `rendo.ma`, à acheter par le porteur. Le dépôt de la marque à l'OMPIC reste un choix du porteur (conseillé). Les noms techniques du code (`@rdv/…`) ne changent pas.

29. **Logo de Rendo.** « Oui, la 3 » : proposition 3 « Le jour entouré » (`docs/design/logo.md`), avec les réponses par défaut du designer : nom arabe **روندو**, à faire relire par des locuteurs natifs ; sur les pages en arabe, l'en-tête montre le symbole et le nom arabe, partout ailleurs (WhatsApp, Play Store, adresse) le nom reste « Rendo » ; icône de l'appli sur fond crème. Une recherche de dessins proches à l'OMPIC reste à faire par le porteur.

30. **Offre GitHub gratuite.** « Rester gratuit pour l'instant » : pas de GitHub Pro. Sur un dépôt privé gratuit, une vérification rouge ne bloque pas techniquement la fusion ; seule la règle d'équipe (les 4 conditions) la protège.

32. **Dépôt GitHub rendu public.** Les vérifications automatiques ne démarraient pas sur le dépôt privé (problème de facturation du compte GitHub). Le porteur a rendu le dépôt public : « Je l'ai mis en public ! » Cela remplace le « privé pour l'instant » de la décision 24. Sont donc visibles de tous : tout le code, tous les documents (dont l'étude de marché et ses notes, les coûts, la façon de travailler de l'équipe) et l'adresse e-mail des enregistrements. Le ménage proposé par la relecture du ticket 030 (`docs/revues/2026-12-14-relecture-depot-public-tech-lead.md`) n'a pas été fait avant.

33. **Le professionnel peut aussi se connecter par un code reçu sur WhatsApp** (2026-12-15). Pendant la revue du ticket 008 (connexion par code e-mail), le porteur demande : « faut aussi penser au numéro de téléphone aussi, pas que le mail non ? » Proposition du chef de projet : réutiliser la connexion par code WhatsApp construite pour le client à l'étape 9, sans SMS. Réponse du porteur : « Oui, à l'étape 9 ». Le professionnel garde Google et le code par e-mail ; le code WhatsApp s'ajoute à l'étape 9. Le ticket 008 ne change pas. Complète le point 7 de la décision 17.

34. **E-mail et téléphone : deux identifiants uniques, équivalents pour se connecter** (2026-12-15). À la question de l'architecte sur le rattachement d'un compte e-mail et d'un numéro WhatsApp, le porteur répond : « pendant la création de compte, les 2 info sont obligatoires ! email et tel au moins pour le professionnel ; après pour les clients, ils peuvent choisir d'utiliser email ou numéro de tel, mais une fois ces 2 info renseignées dans le compte pro/client, le user peut se connecter à ce moment-là via son mail ou tel, aucune différence. email et tel uniques ». Donc :
    1. **Professionnel** : e-mail **et** numéro de téléphone obligatoires à la création du compte.
    2. **Client** : il choisit l'e-mail ou le numéro de téléphone pour créer son compte ; il peut ajouter l'autre ensuite.
    3. **Connexion** : dès que le compte porte les deux, on se connecte indifféremment par l'un ou par l'autre (code par e-mail ou code WhatsApp).
    4. **Unicité** : une adresse e-mail et un numéro ne peuvent appartenir qu'à un seul compte.
    Remplace la proposition de l'architecte (numéro relié plus tard depuis les Réglages) et précise la décision 33. Conséquences sur les tickets à établir par le PO et l'architecte.

35. **Les trois précisions de la décision 34** (2026-12-15). Au chef de projet qui reprend les trois questions du PO (`docs/revues/2026-12-15-decision-34-identifiants-po.md`) avec leurs propositions par défaut, le porteur répond : « Oui, les 3 ».
    1. Le numéro du professionnel est demandé dès maintenant sur l'écran « Votre profil » (P2), sans code ; il est vérifié par un code WhatsApp à l'étape 9, avant l'ouverture au public. Tant qu'il n'est pas vérifié, il ne sert pas à se connecter.
    2. Le professionnel doit avoir un mobile marocain (06 ou 07). Les clients peuvent garder un numéro étranger.
    3. Un client qui a créé son compte par e-mail voit « Mes rendez-vous » vide, avec une seule action « Ajouter mon numéro WhatsApp » ; ses rendez-vous apparaissent une fois ce numéro vérifié. Aucun rendez-vous n'est jamais rattaché par un numéro non vérifié.

36. **Maquettes P2 (version 2) et page « introuvable » validées** (2026-12-15). Le chef de projet présente `docs/design/maquettes/p2-votre-profil.html` (numéro WhatsApp en 3ᵉ champ, « +212 » déjà écrit, « Vos clients ne le voient pas ») et `page-introuvable.html` (couleurs du produit, français puis arabe, un bouton par langue) ; le porteur répond : « Oui, je valide ».

37. **Captures du 032-b et du 009 validées ; heures de « Vos créneaux » en liste au quart d'heure** (2026-12-15).
    1. Captures des tickets 032-b (page « introuvable », thème du professionnel) et 009 (« Votre profil ») : « je valide » puis « Oui, je valide ».
    2. Pour les professionnels qui ne reçoivent que sur place (toute nouvelle plage est en visio par défaut) : proposition par défaut retenue, pas de rappel en plus, on observe pendant le pilote.
    3. À la proposition de l'architecte (le champ d'heure du téléphone peut afficher « AM/PM », se couper à 320 px avec police agrandie, et écrire minuit « 12:00 AM ») : « Oui, une liste au quart d'heure ». Sur P3, chaque heure se choisit dans une liste (« 9 h », « 9 h 15 »… jusqu'à « 24 h »), à la place de la roue du téléphone. Change la maquette P3 validée le 2026-12-14 (décision 23) sur ce point.
    4. Durée des rendez-vous : « On laissera au pro de définir la durée par défaut de ses rdv ». C'est déjà le cas sur P3 ; à la question posée ensuite, le porteur garde les six choix (15, 30, 45, 60, 90, 120 min, 60 présélectionné), sans durée libre.

38. **Le lien de réservation sort de l'inscription** (2026-12-15). Après avoir essayé la recette, le porteur : « pkoi il est dans les etape d'enregistrement ! ça doit tout simplement etre une fonctionnalité dans le compte pro ! mais pâs necessairement pendant l'enregistrement ! ». À la proposition du chef de projet (inscription en deux étapes, « Étape 1 sur 2 : votre profil » puis « Étape 2 sur 2 : vos créneaux » ; après l'enregistrement des créneaux, arrivée sur l'agenda ; sur l'agenda, un bouton bien visible « Votre lien de réservation » vers la page du lien, sans coche ni « Étape 3 sur 3 », en attendant le menu), il répond : « oui vas-y ». Remplace, pour l'écran P4, le « premier passage » de la maquette P4 et du ticket 011. Ticket 011-b.

39. **La recette se met en ligne dès la fusion** (2026-12-15). Le porteur : « la ci prend de plus en plus de temps ! » (PR #24 : CI en 4 parties parallèles, 5 min 40 au lieu de 12 à 13), puis « les fusion prennent du temps aussi ». À la proposition du chef de projet (Render déploie dès la fusion au lieu d'attendre que `develop` repasse toute la CI, environ 6 min de gagnées ; en échange, une PR n'est fusionnée que si elle contient le dernier `develop`, sinon elle est mise à jour et sa CI repasse), il répond : « oui vas-y ». Réglage Render « Auto-Deploy » : « On Commit » ; règle 8 bis de `docs/git-workflow.md`.

40. **Maquettes de l'étape 4 validées ; agenda en trois affichages** (2026-12-15). Le chef de projet présente les maquettes C1 (choisir un créneau), C2 (vos coordonnées), C3 (rendez-vous réservé), P5 (agenda) et l'aperçu du lien, avec six propositions. Sur la cinquième (agenda en liste jour par jour plutôt qu'en grille de semaine), le porteur : « lagenda peut s'afficher sur plusieur mode, jour semaine et mois ». À la proposition qui suit (choix de l'affichage en haut de l'agenda ; à l'ouverture, le jour sur téléphone et la semaine sur ordinateur ; l'agenda garde le dernier affichage choisi ; les points 1, 2, 3, 4 et 6 validés tels que proposés), il répond : « oui je valide tout ». Donc : 1. un appui sur une heure ouvre directement « Vos coordonnées », sans bouton « Continuer » ; 2. sur C2, une courte phrase d'information sur les données, sans case à cocher (le PO confirme que c'est suffisant au ticket 015) ; 3. rendez-vous sur place : « À l'adresse convenue avec {nom} » (pas d'adresse dans le profil en V1) ; 4. « Terminé » ramène à la page du professionnel ; 5. agenda en trois affichages jour, semaine, mois ; 6. image d'aperçu du lien avec les initiales du professionnel (version A).

41. **Réservation sans case à cocher pour les données** (2026-12-15). Le PO relève que la loi 09-08 (articles 4 b et 5) n'exige qu'une information préalable quand les données servent au service demandé, mais que le guide de la CNDP « Conformité des sites web » conseille une case d'acceptation non pré-cochée. À la proposition (garder la phrase d'information de C2 sans case ; ajouter la case seulement si la CNDP la demande lors de la déclaration ; afficher le numéro de récépissé sur C2 dès qu'il est obtenu), le porteur répond : « oui sans case ». Ticket 015, sources S-033 et R11.

42. **Maquette P5 version 2 validée** (2026-12-15). Le chef de projet présente l'agenda en trois affichages (jour, semaine, mois ; sélecteur en haut, « Aujourd'hui » et flèches ; semaine en grille sur ordinateur, jours l'un sous l'autre sur téléphone ; mois avec le nombre de rendez-vous par jour) et deux propositions du designer : 1. chaque appareil retient le dernier affichage choisi ; 2. on peut consulter les jours, semaines et mois passés. Le porteur : « oui je valide ». Ticket 016.

43. **Tests sur le poste : seulement ceux du ticket** (2026-12-16). Le porteur trouve la passe de revue + QA trop longue (« c'est bcp ! pkoi tous ça ? »). Le chef de projet explique que le développeur et la QA relancent la suite de bout en bout complète (environ 1 900 tests, 15 à 25 min) sur le poste, alors que la CI de GitHub la relance de toute façon avant chaque fusion (6 min, 9 vérifications). Proposition : sur le poste, le développeur et la QA lancent `pnpm check` et seulement les tests de bout en bout liés au ticket ; la suite complète est laissée à la CI, qui reste une condition de fusion. Le porteur : « oui applique ». S'applique dès le BUG-004.

44. **Version d'essai en ligne : reste gratuite pour l'instant** (2026-12-16). L'architecte propose une seule tâche planifiée (toutes les 5 minutes) pour les rappels et la purge des liens (fiches 021-b et 021-c), ce qui demande de passer la recette en payant chez Render (environ 14 $ par mois). Réponse du porteur : « non pas encore ! ». Les rappels se construisent et se testent sur le poste, avec le faux WhatsApp et une horloge simulée ; la question lui sera reposée juste avant le branchement réel de WhatsApp (021-z).

45. **Maquettes de l'étape 5 validées ; achat de rendo.ma avant le branchement de WhatsApp** (2026-12-16). Le chef de projet présente les maquettes P6 (ouvrir un rendez-vous et l'annuler) et C4 (votre rendez-vous, depuis le rappel), les textes des messages WhatsApp (`docs/design/maquettes/messages-whatsapp.md`, avis du PO `docs/revues/2026-12-16-maquettes-etape-5-po.md`) et quatre choix recommandés par le PO : bouton « Je confirme » sur C4 ; lien « Choisir un autre créneau » sur C4 (page de réservation du même professionnel, pas un report) ; aperçu du message exact avant que le professionnel annule, seulement quand le message part vraiment (S-046) ; carte « Messages WhatsApp » sur P6 et étiquette « Message en échec » dans l'agenda. Il demande aussi d'acheter le domaine `rendo.ma` avant le dépôt des modèles chez Meta (ticket 021-z), parce que l'adresse est écrite dans les messages. Réponse du porteur : « OUI A TOU ». Les messages écrivent `rendo.ma` ; le porteur achète le domaine lui-même avant le 021-z.

46. **Maquette de l'étape 6 (visio) validée** (2026-12-17). Le chef de projet présente la maquette C5 (entrée dans la visio, salle à deux, pages d'erreur, boutons « Rejoindre la visio » de C4, P6 et P5 ; `docs/design/maquettes/c5-visio.md`, textes fixés par le PO dans `docs/revues/2026-12-17-maquette-c5-visio-po.md`) et cinq propositions : 1. la demande d'accès à la caméra et au micro part dès l'arrivée, avec son explication, sans bouton en plus ; 2. on garde « Entrer dans la visio » (on se voit avant d'être vu) ; 3. pendant la fenêtre de la visio, « Je confirme » disparaît de la page du client, le rendez-vous reste « Réservé » côté professionnel ; 4. le client arrivé trop tôt voit l'heure d'ouverture et la page s'ouvre seule à cette heure ; 5. « Raccrocher » sans confirmation, avec « Revenir dans la visio » ensuite. Réponse du porteur : « oui pour tout ». Tickets 022-c, 022-d, 022-e.

47. **Assistant du professionnel : après la première version** (2026-12-17). Le porteur : « pour les pro, il peuvent avoir des assistant pr s'occuper des rdv. donc je pense qu'il faut rajouter un nouveau role non ? ». Le chef de projet explique que c'est un gros morceau (deuxième compte relié au même agenda, droits à définir, données sensibles) qui touche presque tous les écrans du professionnel, et propose de ne pas l'ajouter à la première version : l'idée est inscrite dans la liste « à décider plus tard » (`docs/architecture.md`, 13.4) et une question est ajoutée aux entretiens de terrain (`docs/besoins.md`, partie 9). Réponse du porteur : « ok ».

48. **Fusions dans `develop` sans redemander** (2026-12-17). Le porteur : « oui pr les fusion ne m'en parle plus tu peux le faire si tou te semble ok! sauf si tu as un truc important à faire valider sinon les fusion fais les direct ». Le chef de projet fusionne lui-même une PR dans `develop` quand tout est en ordre (revue + QA verte écrite, recette PO si requise, 9 vérifications vertes sur le dernier commit, branche à jour, captures validées par le porteur pour un changement visible) et le signale dans le point d'étape. Il demande toujours pour un point important ou un doute, et pour tout ce qui touche `main`, les tags et les publications. Remplace, pour les fusions dans `develop`, la règle du 2026-12-14 « chaque fusion après son accord ».

49. **Essai de la visio à deux en recette : bouton propre à la recette** (2026-12-17). Le porteur a créé un projet LiveKit gratuit et posé ses clés sur la recette gratuite. Le client ne peut entrer dans la visio que par le lien du rappel WhatsApp, qui ne part pas en recette gratuite. Deux choix proposés : A, un interrupteur propre à la recette qui affiche, après la réservation, un lien vers la page « Votre rendez-vous » du client (jamais en production) ; B, brancher les rappels (021-z, Render payant, comptes Meta). Réponse du porteur : « A ». Ticket 044.

50. **Maquettes de l'étape 7 validées** (2026-12-18). Écrans P7 Vos clients, P8 Fiche d'un client, P9 Réglages, P10 Thème, P11 Votre compte, page publique de suppression du compte (tickets 019, 020, 032-z, 034, 035, 036). Réponse du porteur : « oui » aux maquettes et aux cinq propositions : (1) un champ « Chercher un client » (nom ou numéro) sur P7 ; (2) supprimer un client supprime ses rendez-vous à venir **sans** message WhatsApp, et un encadré le dit avant ; (3) « Se déconnecter » seulement dans les Réglages, le nom en bas du menu ouvre « Votre compte » ; (4) supprimer son compte annule les rendez-vous à venir, les clients reçoivent le message WhatsApp d'annulation, puis tout est effacé dans l'heure ; (5) dans les chiffres d'un client, le grand nombre compte les rendez-vous à venir et passés, les annulés à part. Textes à fixer par le PO.

51. **Délai écrit sur la page publique de suppression du compte** (2026-12-18). Le PO demande s'il faut écrire sur la page `/suppression-compte` le délai de traitement d'une demande envoyée par e-mail par un professionnel qui n'a plus accès à son compte (la loi 09-08, art. 8, impose dix jours ; proposition par défaut : ne pas l'écrire). Réponse du porteur : « ok on ecrit le delai ». Texte : « Écrivez-nous à {contact} depuis l'adresse e-mail de votre compte. Nous le supprimerons dans les 10 jours. » Ticket 036.

52. **Maquettes de l’étape 8 validées** (2026-12-19). Site installable et page hors ligne (023, 025), notifications (024), page confidentialité (037). Réponse du porteur : « oui pour tout sauf pour lecran de demarrage je veux que le nom Rendo apparaisse aussi sous le logo ». Donc : page hors ligne aux couleurs de Rendo, en français et en arabe à la fois ; une notification montre le nom du client et la date (jamais le numéro) ; les notifications s’activent seulement depuis les Réglages ; le responsable des données est la structure du porteur, sinon son nom, saisi par lui dans Render ; **l’écran de démarrage de l’appli montre le nom « Rendo » sous le logo**. Le PO a précisé ensuite que la notification porte toujours la date entière (jamais « aujourd’hui » ni « demain »).

53. **Structure légale et compte Google Play** (2026-12-19). Le porteur : « le compte est pret ! le nom du responsable c’est hze creation ». Le responsable des données affiché sur la page confidentialité est la structure **HZE Création** (réglage `PRIVACY_CONTROLLER_NAME` saisi par le porteur dans Render, jamais écrit dans le code). Le compte développeur Google Play est ouvert (ticket 026).

54. **Maquettes de l’étape 9 validées** (2026-12-19). Compte client C6, Mes rendez-vous C7, proposition de compte sur C3, connexion du professionnel par WhatsApp (P1), preuve du numéro par code (P2), changer de numéro (P9) ; tickets 027-a à 027-z et 040-a à 040-z. Réponse du porteur : « oui pour tout » aux maquettes et aux six propositions : (1) C7 aux couleurs de Rendo, chaque rendez-vous dans le thème de son professionnel ; (2) « Créer mon compte » sur C3 ouvre C6 avec le numéro déjà rempli, sans envoyer le code tout seul ; (3) C6 prévient dès le choix de l’e-mail que les rendez-vous n’apparaîtront qu’avec le numéro WhatsApp ; (4) on garde la vérification du numéro du professionnel par code sur P2, même si la mise en route peut dépasser les deux minutes en entrant par WhatsApp (jusqu’à environ 2 min 40) : on chronomètre au ticket 040-z et on en reparle si ça dépasse nettement ; (5) un lien discret « Espace professionnel » en bas de C6 ; (6) la confirmation de suppression du compte client dit que les rendez-vous ne sont pas annulés et que leurs rappels continuent.

55. **Relecture de l’arabe des codes de connexion en une fois** (2026-12-19). Le PO propose que la relecture par une personne de langue maternelle arabe de tous les textes `authCode.*` (et des écrans de l’étape 9) se fasse en une seule fois, avant l’ouverture de l’écran aux clients (ticket 027-z), plutôt qu’avant la fusion du 027-a ; l’écran reste caché d’ici là (`CLIENT_ACCOUNT_VISIBLE` éteint partout où un vrai client peut arriver). Réponse du porteur : « ok ».

56. **Connexion Google aussi pour le client** (2026-12-23). Question du porteur : « la cnx google est que pour les pro ? ». L’équipe recommandait de ne pas l’ajouter avant le pilote. Réponse du porteur : « oui on garde ce qui existe pour le client actuellement et on rajoute google aussi ». Le client garde ses deux façons d’entrer (code e-mail, code WhatsApp) et peut aussi continuer avec Google. Cela complète les décisions 7 et 33 à 35 (Google était réservé au professionnel). Les tickets touchés (013, 027) sont adaptés par le PO ; les cas à trancher (même adresse Google qu’un compte professionnel, rattachement des rendez-vous) passent par le PO et l’architecte.

57. **Administration et abonnement des professionnels : cadrage lancé** (2026-12-28). Le porteur : « mnt vu que ca sera un saas ! on doit penser à la facturation ! une page admin ou truc comme ça qui permet de gerer les clients ! ». Le chef de projet propose deux temps (d’abord une page d’administration et l’encaissement noté à la main, le paiement en ligne par carte ensuite) avec des choix par défaut. Réponse du porteur : « oui on lance le cadrage! on va essayer d'avancer le maximum avant le 30/12 ! ». Cela élargit le périmètre de la première version (l’encaissement était prévu après le pilote). Les « clients » sont ici les **professionnels abonnés**. Choix par défaut, qui cadrent les documents ; besoin, architecture et maquettes restent à valider par le porteur avant le code :
    1. **Offre** : une seule, au mois ou à l’année.
    2. **Prix** : un réglage, fixé après les entretiens ; aucun chiffre inventé dans les écrans.
    3. **Essai** : 30 jours gratuits, sans carte.
    4. **Paiement au début** : virement ou espèces, noté par le porteur dans l’administration. Pas de paiement en ligne à ce stade.
    5. **Impayé** : 7 jours de grâce, puis plus de nouvelles réservations ; les rendez-vous déjà pris et leurs rappels sont maintenus.
    6. **Vie privée** : l’administration ne montre jamais les clients d’un professionnel ni ses rendez-vous, seulement des compteurs.
    7. **Accès** : le compte du porteur seul, avec double vérification et journal des actions.
    8. **Côté professionnel** : une page « Mon abonnement » (état, échéance, comment payer) et des relances automatiques par e-mail avant l’échéance.

    « Pas de paiement dans l’appli » (décision du 2026-12-13) reste vrai entre le client et le professionnel : rien n’est facturé au client.

58. **Administration et abonnement : besoin, architecture et maquettes validés** (2026-12-28). Le chef de projet présente la partie 10 de `docs/besoins.md`, l’ADR 010, les maquettes (administration, « Votre abonnement », page du client quand les réservations sont fermées), le découpage 059 et dix points avec sa recommandation. Réponse du porteur : « Oui je valide tous ». Donc :
    1. Page « Votre abonnement » identique partout, sans prix ni consignes de paiement : ils partent par e-mail (règles de Google Play).
    2. Factures hors de l’appli au début, avec le comptable du porteur ; l’appli confirme seulement le paiement reçu.
    3. Comptes existants : 30 jours d’essai à partir du jour d’ouverture de l’abonnement.
    4. Une page courte « Conditions de l’abonnement », avant l’ouverture (ticket 059-p) : ajout à la décision 57.
    5. Paiements d’un compte supprimé : gardés sans le nom. Durée de conservation à demander au comptable.
    6. Accès à l’administration : code d’une application d’authentification, avec codes de secours.
    7. Chaque action de l’administration a son écran, avec l’échéance avant et après, juste au-dessus du bouton.
    8. Le bandeau de l’agenda ne se ferme pas.
    9. « Votre lien » garde ses boutons de partage pendant une suspension, sous un avertissement.
    10. Suspension pendant qu’un client réserve : retour sur la page fermée, qui dit que la réservation n’a pas été enregistrée.

59. **Deux formules d’abonnement : sans visio et avec visio** (2026-12-28). Le porteur : « J'ai une petite idee aussi pour les pro qui n'ont pas besoin de visio. Seulement prise de rdv ! Est ce que l'option visio peut etre optionnel et du coup le prix de l'abonnement va dépendre de cette option si elle est choisi ou pas ! ? ». Le chef de projet montre l’estimation de coût par professionnel (environ 21 DH par mois sans visio, 42 à 47 DH avec, `docs/architecture.md`, 8.4) et propose six règles. Réponse du porteur : « Oui, ajoute-les ». Remplace la décision 57, point 1 (une seule offre).
    1. Deux formules, « Sans visio » et « Avec visio », chacune au mois ou à l’année : quatre prix, fixés après les entretiens.
    2. Pendant l’essai, tout est ouvert, visio comprise.
    3. La formule se choisit au paiement : le professionnel la dit au porteur, qui la coche en notant le paiement.
    4. Sans visio, le professionnel ne propose que des rendez-vous sur place : le choix « visio » disparaît de ses créneaux, ses plages en visio se ferment aux nouvelles réservations, et il est prévenu avant.
    5. Les visios déjà réservées ont toujours lieu, même après un passage à « Sans visio ».
    6. Changer de formule se fait au paiement suivant. Pour ajouter la visio en cours de période, le porteur l’active depuis l’administration ; le complément se règle hors de l’appli.

60. **Formules, premiers écrans et conditions de l’abonnement validés** (2026-12-28). Le chef de projet présente les captures (page du client quand les réservations sont fermées, administration : code et liste), les maquettes des deux formules, deux règles et cinq règles pour la page des conditions, avec sa recommandation, ainsi que la fusion des PR #153 à #156 et #158 à #162. Réponse du porteur : « je valide tout ». Donc :
    1. La visio se ferme **selon le jour où le client réserve**, pas selon le jour du rendez-vous : une visio réservée à temps a toujours lieu.
    2. Le complément payé pour ajouter la visio en cours de période se note dans le motif, avec son montant ; il n’entre pas dans les paiements enregistrés.
    3. `CLAUDE.md` dit désormais que la visio dépend de la formule.
    4. **Remboursement** : rien si le professionnel arrête ou supprime son compte ; un paiement en double ou par erreur est remboursé ; les jours restants le sont si Rendo s’arrête.
    5. **Visio ajoutée en cours de période** : montant annoncé avant le paiement, sans calcul sur la page.
    6. **Usage abusif ou illégal** : le compte peut être suspendu, avec un e-mail ; la page ne dit rien du remboursement dans ce cas.
    7. **Changement de prix ou de conditions** : 30 jours de préavis par e-mail, envoyé par le porteur lui-même.
    8. **Accord** : payer vaut acceptation des conditions, sans case à cocher.

61. **Page « Conditions de l'abonnement » : maquette validée** (2026-12-28). Le chef de projet présente la maquette en français et en arabe (`docs/design/maquettes/conditions-abonnement.md`), la phrase « Les nouvelles conditions s'appliquent à partir de votre paiement suivant » avec sa conséquence, et trois choix de présentation. Réponse du porteur : « Valider la maquette ». Donc :
    1. La phrase est gardée : un professionnel qui vient de payer un an garde les anciennes conditions jusqu'à son paiement suivant.
    2. Une seule colonne, sans sommaire.
    3. Lien vers la page en bas de « Votre abonnement », dans l'appli Android aussi. La règle de Google Play est à relire à la source avant la publication.
    4. Adresse de contact en texte simple, non cliquable.

62. **Plus de validation des écrans par le porteur** (2026-12-28). Après la validation des captures du 059-r, le porteur : « ecoute, continu jusqu'a la fin ! ne me demande plus de valider les ecran je te fais confiance! », puis « oui faut tous finir avant le 30 ». Donc :
    1. Les captures et maquettes sont contrôlées par l'équipe, sans attendre le porteur. Complète la décision 48 pour les fusions dans `develop`.
    2. Le reste ne change pas : revue + QA verte, recette PO si requise, CI réellement verte, branche à jour ; accord du porteur pour `main`, les tags et les publications.
    3. Le code faisable sans les comptes du porteur est à finir avant le 30 décembre 2026.

63. **Pendant la mise en route, l'adresse publique suit le nom corrigé** (2026-12-29). Question posée au porteur : « Pendant la mise en route, l'adresse publique doit-elle suivre le nom corrigé ? » Réponse : « Oui ». Donc :
    1. Un professionnel qui tape « Nadia Tasi », puis corrige en « Nadia Tazi » avant la fin de la mise en route, reçoit l'adresse corrigée.
    2. Ensuite, le lien ne change jamais, y compris depuis « Votre compte ».
    3. Fait dans un petit ticket à part : 060.

64. **Le projet peut être repris par un autre agent ou un autre LLM** (2026-12-29). Le porteur : « donc si par la suite, un autre agent ou autre llm, veut continuer sur ce projet ! ça va etre fluide ? » Le chef de projet propose un `AGENTS.md` qui renvoie vers `CLAUDE.md` ; le porteur : « comment ça un agent.md qui renvoi vers claude.md?  ça va etre quoi son contenu ? », puis « ok » à la version décrite. Donc :
    1. `CLAUDE.md` reste la seule référence des règles, pour tout agent. `AGENTS.md` y renvoie et ne répète que les interdits et le démarrage.
    2. `docs/reprise.md` dit l'état du projet, ce qui reste et comment travailler avec le porteur ; `README.md` présente le dépôt.
    3. Ticket 061.

## Points pas encore tranchés
- Le prix de l'abonnement (après les entretiens de terrain).
- Les fonctionnalités au-delà de la première version.
