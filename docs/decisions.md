# Décisions du porteur

Chaque décision est datée et garde les mots du porteur. En cas de contradiction, la plus récente l'emporte.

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

12. **Emplacement du projet.** Le dossier, créé d'abord dans `C:\DEV\projects`, a été déplacé dans `C:\DEV\claude\rdv-pro`, à côté des autres projets d'équipe : « Oui, déplace-le ».

## 2026-12-14

13. **Besoins validés.** Le porteur a validé la version 1 de `docs/besoins.md` et accepté d'un coup les dix propositions de sa partie 8 : « OK pour tout ». Sont donc décidés :
    1. **Vétérinaires** : pas de fonctions propres dans ce produit pour l'instant. Un vétérinaire peut l'utiliser pour ses rendez-vous ; le carnet de santé de l'animal et les rappels de vaccins restent une idée à part.
    2. **Trois règles de simplicité adoptées** : le professionnel est prêt en deux minutes ; la visio s'ouvre en un geste depuis le rappel ; un écran, une seule action principale.
    3. **Projet antérieur `coach-saas-project`** : l'architecte l'examine et dit ce qui est réutilisable ; pas de reprise d'office.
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

## Points pas encore tranchés
- Le nom du produit (« RDV Pro » est un nom de travail).
- Le prix de l'abonnement (après les entretiens de terrain).
- Les fonctionnalités au-delà de la première version.
