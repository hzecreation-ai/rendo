# Maquette — Page « Conditions de l'abonnement » (ticket 059-p)

*Version 1 du 2026-12-28, rédigée par le designer. Statut : **validée par le porteur le 2026-12-28 (décision 61)**. Textes : fixés par le product-owner (`docs/revues/2026-12-28-conditions-abonnement-po.md`), repris mot pour mot ; l'arabe est à faire relire par une personne de langue maternelle arabe.*
*Planche : `conditions-abonnement.html`. Sources : décisions 58 à 60 ; ticket 059-p ; `docs/besoins.md` partie 10 ; `docs/sources.md` S-083 et S-084 ; `identite-du-produit.md` ; `confidentialite.md` et la page en ligne (modèle) ; `p12-votre-abonnement.md`.*

---

## 1. Problème
Un professionnel s'apprête à payer, ou veut arrêter. Il cherche une réponse précise : combien de temps, que se passe-t-il ensuite, est-ce remboursé. Aujourd'hui, rien n'est écrit. La page peut s'ouvrir dans l'appli Android, où rien ne doit mener à un paiement.

## 2. Proposition
- **Même mise en page que « Confidentialité »**, couleurs de Rendo, jamais un thème. Une colonne de 40 em, **sans sommaire**.
- **Ordre** : titre, date, à qui s'adresse la page, « En bref » (trois phrases), puis huit parties : vendeur, essai, formules et paiement, fin de période, changement de formule, arrêt et remboursement, suppression du compte, changement des prix ou des conditions.
- **En-tête** : logo et langue. Depuis « Votre abonnement », « Retour à votre abonnement » remplace le logo.
- **Pied** : « Confidentialité », « Accueil », « Rendo ».
- **Adresse de contact en texte**, pas en lien : voir partie 7.

## 3. Justification
- **Un titre par question** : on trouve « Arrêter, et remboursement » en faisant défiler, sans sommaire.
- **« En bref » lève trois craintes** : la carte bancaire, le renouvellement automatique, la perte de l'agenda.
- **Une règle par paragraphe** : on peut citer une phrase en cas de désaccord. Seule exception : `change.booked` et `change.bookingDay` se suivent dans le même paragraphe, car la seconde explique la première.
- **Remboursement au même niveau que le reste** : ni caché, ni en rouge. C'est une règle, pas une erreur.

## 4. Action principale
Aucune : page à lire. Aucun bouton.

## 5. États
| État | Ce qu'on voit | Planche (`id`) |
|---|---|---|
| Ouverte depuis la présentation ou un e-mail | Logo | `terms-ordi`, `terms-ar-tel` |
| Ouverte depuis « Votre abonnement » | « Retour à votre abonnement » | `terms-tel`, `terms-ar-ordi` |
| 320 px et police à 200 % | Une colonne, titres coupés par un trait d'union | `terms-200-tel`, `terms-200-ar-tel` |
| Réglages de l'abonnement incomplets | « Introuvable » ; aucun lien vers la page | non dessiné (`page-introuvable.html`) |
| Nom ou contact absent (hors production) | Sa ligne est omise. **Proposition** : si les deux manquent, la partie entière disparaît, titre compris | non dessiné |
| Nom du vendeur ou adresse très longs | Retour à la ligne | non dessiné |
| Chargement, vide, erreur | Sans objet (page rendue par le serveur) ; hors ligne : page « hors ligne » existante | — |

## 6. Emplacement des liens (fixé par le product-owner)
| Endroit | Forme | Planche (`id`) |
|---|---|---|
| Pied de la page de présentation, après « Confidentialité » | Lien gris souligné, comme ses voisins | `terms-lien-presentation-ordi`, `-tel`, `-ar-tel` |
| « Votre abonnement », dernière ligne, dans tous les états | Lien seul **sous les cartes**, jamais dans « Comment payer » | `terms-lien-abonnement-tel`, `-ar-tel` |
| E-mails « abonnement ouvert », relances, grâce, suspension pour impayé | Ligne seule avant la dernière ligne | `terms-lien-email`, `-ar` |

Aucun lien sur la connexion, l'inscription, « Confidentialité » ni les pages du client.

« Votre abonnement » n'avait aucun lien (`p12-votre-abonnement.md`, critère 1). Celui-ci devient la seule exception, avec le retour et le menu : 059-j et 059-p doivent s'accorder.

## 7. « Votre abonnement » et Google Play
**Avis : le lien paraît sûr, à quatre conditions.** D'après S-083, S-084 et les extraits notés dans `docs/sources.md` [R26] [R27], Google interdit de **mener vers un autre moyen de paiement**, mais admet, dans une appli où rien ne se vend, une information « sans lien direct » et un lien vers une page qui ne mène pas à un paiement. La page dit « par virement ou en espèces, en dehors de l'appli », phrase déjà présente sur « Votre abonnement ».

Conditions :
1. Ni prix, ni consigne, ni coordonnée bancaire, ni lien de paiement, sur la page **et sur les pages qu'elle ouvre** (Confidentialité, Accueil, suppression du compte).
2. Contact en texte, sans `mailto:`, comme sur « Votre abonnement » : pas de geste direct entre l'appli et une demande de paiement. C'est une prudence, pas une exigence lue chez Google.
3. Libellé neutre, hors de « Comment payer ».
4. Le jour où des prix paraissent sur la page de présentation, revoir le lien « Accueil » de cette page.

**Limites** : les pages de Google n'ont pas pu être rouvertes ce jour-là ; l'avis repose sur les extraits du product-owner. L'accord de Google n'est jamais garanti : relire la règle avant de publier. En cas de refus, retirer le lien de « Votre abonnement » suffit ; les e-mails gardent le leur.

## 8. Clavier et lecteur d'écran
- « Aller au contenu » en premier, comme sur « Confidentialité » ; puis logo ou retour, langue, contenu, pied.
- Un `h1`, « En bref » et les huit parties en `h2`. Formules et « En bref » en listes ; coches ignorées par le lecteur d'écran.
- En arabe, « Rendo », le nom du vendeur et l'adresse sont isolés (`<bdi>`) ; la flèche de retour est retournée, pas les coches.
- Liens, dont celui de la suppression, hauts de 48 px au moins.

## 9. Contraste, mode sombre, police
- Couleurs de `identite-du-produit.md`, aucune nouvelle : texte sur crème 14,7:1, texte secondaire 6,7:1, liens prune 9,5:1, texte sur lilas 13,4:1.
- `color-scheme: light`, comme « Confidentialité ».
- Titres : césure automatique et `overflow-wrap: anywhere` ; « l'abonnement » et « remboursement » ne tiennent pas sur une ligne à 320 px et 200 %.

## 10. Critères d'acceptation
1. `/conditions` et `/ar/conditions` : `data-theme="brand"`, même pour un professionnel connecté.
2. Titre, date, introduction, « En bref », puis les huit parties, dans l'ordre de la planche ; aucun sommaire, aucun bouton.
3. Textes identiques à ceux du product-owner, `fr` et `ar` ; `<title>` : `terms.pageTitle`.
4. Aucun montant, aucune devise, aucune coordonnée bancaire. Seuls liens : retour ou logo, langue, suppression du compte, « Confidentialité », « Accueil » (et « Aller au contenu »). Aucun lien vers un autre site, aucun `mailto:`.
5. Depuis « Votre abonnement », le retour mène toujours à cette page, jamais à une adresse lue dans l'URL ; le lien de langue garde ce retour.
6. Les trois liens de la partie 6 mènent à la langue affichée ; absents tant que les réglages sont incomplets.
7. À 320 px, puis à 200 %, `fr` et `ar` : aucun défilement horizontal, aucun texte coupé ; axe sans violation critique ou sérieuse.

## 11. Textes
Tous les textes de la page et des liens sont fixés. À préciser par le product-owner :
1. **`terms` et le complément pour la visio** : ce complément est-il un « paiement suivant » ? Réponse conseillée : non, il ajoute la visio à la période en cours et n'est pas un paiement enregistré (décision 60, point 2).
2. **`{date}`** : le vrai jour de mise en ligne. La planche montre une date d'exemple.
3. Relecture de l'arabe, dont « استرداد », « مبلغ تكميلي », « شروط ».

## 12. Points à valider par le porteur
1. **« Les nouvelles conditions s'appliquent à partir de votre paiement suivant. »** Un professionnel qui vient de payer un an garde les anciennes presque un an. **Par défaut : on garde la phrase**, cohérente avec « En payant, vous acceptez ces conditions ».
2. **Une seule colonne, sans sommaire ?** **Par défaut : oui.**
3. **Lien en bas de « Votre abonnement », dans l'appli aussi ?** **Par défaut : oui**, aux conditions de la partie 7.
4. **Adresse de contact en texte, sans lien ?** **Par défaut : oui.** Un lien serait plus pratique, mais la page s'ouvre aussi dans l'appli Android.

## 13. Vérifié, non vérifié
- **Vérifié** dans Chromium : rendu et absence de débordement, `fr` et `ar`, à 1180, 360 et 320 px, police doublée.
- **Non vérifié** : vrai téléphone, appli Android, mode sombre forcé, lecteur d'écran, règles de Google relues en ligne, arabe relu. Titres arabes dans une police de remplacement, faute de Noto Naskh Arabic sur le poste.

## Historique
- 2026-12-28 — création (designer).

## Ajout du PO après la validation (2026-12-28)
Le complément pour la visio n'est pas un « paiement suivant ». Phrase ajoutée juste après `terms`, montrée au porteur : « Régler le complément pour la visio ne change pas les conditions de votre période en cours. » Reportée sur la planche.
