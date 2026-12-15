# Maquette — Aperçu du lien dans WhatsApp et Instagram (ticket 017)

*Version 1 du 2026-12-15, rédigée par le designer. Statut : **à valider par le porteur**. Textes : à relire par le product-owner ; **l'arabe est à faire relire par un locuteur natif**.*
*Planche : `apercu-du-lien.html`. Sources : ticket 017 ; ADR 007 (aperçu aux couleurs du thème ; `ImageResponse` : polices `ttf`, `otf` ou `woff`, 500 Ko au plus) ; `themes.md` partie 5 (proposition « trois images fixes, sans texte ») et partie 10, question 3 ; décisions 19, 22, 29 ; `logo.md`.*

---

## 1. Problème
Le professionnel colle son lien dans WhatsApp (conversation, groupe, statut) ou Instagram. Ce qui s'affiche alors est **la première image de son service** que voit le client, avant même d'ouvrir la page. L'aperçu doit **inspirer confiance** (« c'est bien mon prof »), dire **à quoi sert le lien** (prendre rendez-vous) et ressembler à la page qui s'ouvrira (même thème).

## 2. Proposition
Trois éléments, fournis par la page `/{slug}` (balises Open Graph), dans la **langue du professionnel** :
1. **Titre** : « {nom} · Prendre rendez-vous » / « {nom} · حجز موعد ».
2. **Phrase** : « {métier}. Choisissez votre créneau et réservez en ligne. » ; sans métier : « Choisissez votre créneau et réservez en ligne. »
3. **Image 1200 × 630**, aux couleurs du thème du professionnel :
   - **Version A (recommandée)** : fond du thème ; au centre, **la pastille d'initiales** (mêmes couleurs et arrondi que sur sa page) ; de chaque côté, trois formes de créneaux sans texte, dont une pleine ; en bas, « rendo.ma » en petit. Image fabriquée par le serveur pour chaque professionnel.
   - **Version B** : la même image, avec une icône de calendrier à la place des initiales : **trois images fixes**, une par thème, préparées une fois (proposition de `themes.md`).
4. **Aperçu générique** (page de présentation, lien inconnu) : fond crème, symbole « jour entouré », nom « Rendo » ; titre « Rendo » et l'accroche validée.

## 3. Justification
- **Version A** : les initiales font le lien entre l'aperçu et la page (même pastille) et rendent chaque aperçu personnel ; c'est ce que demande l'objectif du ticket (« image aux couleurs de son thème », « nom très long dans l'image »). Mais je n'écris **pas le nom** dans l'image : le titre le dit déjà, et il éviterait deux risques : un nom long à couper, et **l'arabe mal lié** par le moteur d'image (point non vérifié de l'ADR 007). Deux lettres isolées, séparées d'une espace, s'affichent correctement dans tous les cas.
- **Version B** : plus simple (aucune image à fabriquer, rien à tester par professionnel), mais tous les professionnels d'un même thème ont la même image.
- **Initiales au centre** : WhatsApp sur ordinateur et certains groupes coupent l'image en **carré central** ; les initiales y restent.
- **Pas de texte dans l'image** (hors « rendo.ma » et le nom latin du produit) : l'image ne dépend pas de la langue, une seule par professionnel ; titre et phrase sont du texte, lisible par tous et traduit.
- **« Prendre rendez-vous »** : dit l'action dès le titre ; le client sait ce qu'il va trouver.
- **Rien sur le client** (CA4) : l'aperçu ne connaît que le professionnel.

## 4. Action principale
Sans objet (pas un écran). La seule action est celle de la messagerie : ouvrir le lien.

## 5. Règles de l'image
| Règle | Valeur proposée |
|---|---|
| Taille | 1200 × 630 px, PNG ; poids visé moins de 300 Ko (seuil souvent cité pour WhatsApp, **à vérifier** au ticket 017, CA2) ; plafond `ImageResponse` 500 Ko. |
| Fond | `--color-bg` du thème (Argile sable, Nuit et safran brume avec un filet safran de 16 px en haut, Encre blanc). |
| Pastille | 300 × 300 px au centre, couleurs `--color-avatar-*`, arrondi du thème à l'échelle (Argile 144 px, Nuit et safran rond, Encre 48 px) ; initiales en 128 px, graisse 600, police du thème si elle est disponible en `ttf`/`otf`/`woff`, sinon police du produit. |
| Formes de créneaux | Deux colonnes de trois, 192 × 60 px, bord `--color-border-input` 4 px, fond blanc ; la deuxième de la colonne de début est pleine `--color-primary`. Décor seulement. |
| Adresse | « rendo.ma » (domaine réel du site, lu dans la variable d'environnement), 26 px, `--color-text-muted`, centrée en bas. |
| Sens | En arabe, l'image est inversée (colonne pleine à droite). |
| Initiales | Mêmes règles que la pastille de la page (deux premières lettres des deux premiers mots ; en arabe, deux lettres séparées d'une espace). |
| Générique | Fond `#F6F1E9`, symbole prune 220 px, « Rendo » en Fraunces 88 px `#2A1830`, « rendo.ma » en bas. |
| Cache | L'image d'un professionnel change quand son thème ou son nom change (adresse de l'image avec une version) ; un aperçu déjà partagé garde l'ancienne (limite acceptée, ADR 007). |

## 6. États et cas particuliers
| Cas | Titre | Phrase | Image |
|---|---|---|---|
| Avec métier | « {nom} · Prendre rendez-vous » | « {métier}. Choisissez votre créneau et réservez en ligne. » | Thème + initiales |
| Sans métier | idem | « Choisissez votre créneau et réservez en ligne. » | idem |
| Nom très long | coupé par la messagerie (hors de notre main) | idem | inchangée |
| Professionnel en arabe | « {nom} · حجز موعد » | « {métier}. اختاروا موعدكم واحجزوا عبر الإنترنت. » | inversée, initiales arabes |
| Professionnel sans créneau | identique (l'aperçu ne dit rien des disponibilités) | | |
| Lien inconnu, page de présentation | « Rendo » | accroche validée | générique |
| Fabrication de l'image en échec | balises gardées ; image de secours = version B du thème | | |

## 7. Accessibilité
- L'image a un texte de remplacement (`og:image:alt`) : « Initiales de {nom} sur les couleurs de sa page » ; générique : « Logo de Rendo ».
- Pas de texte important dans l'image : tout ce qui compte est dans le titre et la phrase, lus par les lecteurs d'écran des messageries.
- Contrastes de la pastille : ceux du thème (5,1:1 à 18:1).
- Police agrandie, clavier : sans objet (rendu par la messagerie).

## 8. Critères d'acceptation (pour le développeur)
1. `/{slug}` porte `og:title`, `og:description`, `og:image` (1200 × 630), `og:image:alt`, `og:site_name` = « Rendo », `og:locale` (`fr_FR` ou `ar_MA`), dans la langue du professionnel.
2. Titre et phrase conformes aux textes ci-dessous ; sans métier, la phrase n'a pas de point de départ vide.
3. L'image d'un professionnel Argile, Nuit et safran et Encre reprend `--color-bg`, `--color-avatar-*` et `--color-primary` du thème (comparaison de captures avec la planche).
4. Initiales arabes affichées correctement (deux lettres isolées) ; essai fait avec un nom arabe et noté dans « Réalisation ».
5. Le carré central (pixels 285 à 915 en largeur) contient la pastille entière.
6. Lien inconnu et page de présentation : aperçu générique.
7. Aucun nom, numéro ni rendez-vous de client dans les balises ni dans l'image.
8. Poids de l'image sous le seuil vérifié pour WhatsApp (valeur et date de vérification notées).
9. Essai réel : lien collé dans WhatsApp sur le téléphone du porteur (thème Argile au moins), dans WhatsApp Web, et dans Instagram si possible ; captures jointes.

## 9. Textes (pour relecture par le PO ; arabe à faire relire par un locuteur natif)

| Clé | Français | Arabe |
|---|---|---|
| `preview.title` | {nom} · Prendre rendez-vous | {nom} · حجز موعد |
| `preview.description` | {métier}. Choisissez votre créneau et réservez en ligne. | {métier}. اختاروا موعدكم واحجزوا عبر الإنترنت. |
| `preview.descriptionNoJob` *(nouvelle)* | Choisissez votre créneau et réservez en ligne. | اختاروا موعدكم واحجزوا عبر الإنترنت. |
| `preview.imageAlt` *(nouvelle)* | Initiales de {nom} sur les couleurs de sa page | الأحرف الأولى من اسم {nom} بألوان صفحته |
| `preview.generic.title` | Rendo | Rendo |
| `preview.generic.description` | Que vous soyez prof, coach ou autre, gérez tous vos rendez-vous clients en un seul endroit. | سواء كنتم أساتذة أو مدربين أو غير ذلك، أديروا جميع مواعيد زبائنكم في مكان واحد. |
| `preview.generic.imageAlt` *(nouvelle)* | Logo de Rendo | شعار Rendo |

`preview.imageAlt` en arabe : « صفحته » est au masculin ; une forme neutre serait « بألوان الصفحة » (« aux couleurs de la page ») : à trancher par le relecteur natif.

## 10. Points pour l'équipe
- **Version A ou B** : question 6 au porteur. Si B, le ticket 017 se simplifie (trois images fixes et une générique, pas de génération) ; l'objectif et le CA2 bis sont à réécrire par le PO.
- **Police dans l'image** : Cairo et Readex Pro existent en `ttf` ; IBM Plex Sans aussi. À confirmer au ticket.
- **Titre de l'onglet de C1** : même texte que `preview.title` (voir `c1-choisir-un-creneau.md`).

## 11. Ce qui n'a pas pu être vérifié
- Le vrai rendu dans WhatsApp (téléphone, ordinateur, groupes, statut) et Instagram : les messageries sont **imitées simplement** sur la planche, sans reprendre leur dessin.
- Le poids maximal et le recadrage exacts appliqués par WhatsApp.
- Le rendu de l'arabe par le moteur d'image de Next.js.
- Textes arabes non relus par un locuteur natif.

## Historique
- 2026-12-15 — création (designer).
