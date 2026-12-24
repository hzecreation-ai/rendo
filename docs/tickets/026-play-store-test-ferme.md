# Ticket 026 — Appli sur le Play Store, en test fermé

- **Statut** : à faire
- **Taille** : S
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Ticket parent** : aucun
- **Dépendances** : 026-a, 026-b, 028 (pour le test fermé ; le test interne peut se faire avant, sur la recette), 024, 025, 036 (suppression du compte depuis l'appli et par un lien web), 037 (page de confidentialité) ; compte Google Play ouvert par le porteur (25 USD) ; si compte personnel : 12 testeurs trouvés par le porteur
- **Besoins** : périmètre point 7 ; architecture parties 8.3 (Google Play), 12.2, 12.4 ; ADR 001
- **Recette PO** : requise (fiche du Play Store : textes, captures)
- **Branche** : `ci/026-play-store-test-ferme`

## Besoin (porteur)
« Une appli web et mobile » (décision 3) ; « l'appli installée depuis la piste de test fermé du Play Store » (`CLAUDE.md`, appareil de test).

## Objectif
L'appli est disponible en test fermé sur le Play Store pour le porteur et ses testeurs. C'est le porteur qui publie ; le `devops` prépare tout. Si le compte est personnel, Google impose 12 testeurs pendant 14 jours avant de pouvoir publier pour tous.

## Critères d'acceptation
*Depuis le 2026-12-24, la préparation est dans les sous-tickets 026-a et 026-b. Il ne reste ici que ce qui attend le compte Google Play.*
- [ ] CA1 : fiche, questionnaires, piste de test fermé et testeurs saisis dans la console par le porteur, d'après `docs/play-store/`. *Pas-à-pas **déplacé au 026-a**.*
- CA2 (textes) : **déplacé au 026-a** ; CA2 (captures, icône, image de présentation) : **déplacé au 026-b**.
- CA3 (réponses « sécurité des données ») : **déplacé au 026-a**.
- [ ] CA3 bis : `.aab` signé envoyé par le porteur et accepté par Google.
- [ ] CA3 ter : **test interne** (possible sur la recette dès que le compte Google Play est ouvert), puis **test fermé sur la production** seulement, avec un `.aab` fabriqué pour l'adresse définitive.
- [ ] CA4 : **toutes** les empreintes de signature du Play Store (trois pour une nouvelle appli) ajoutées à `ANDROID_CERT_SHA256`, à côté de celle du porteur, et visibles dans `assetlinks.json` (ticket 025, CA2), sur la recette puis sur la production ; essai : appli installée depuis le Play Store sur le téléphone du porteur, plein écran sans barre d'adresse.
- [ ] CA5 : date de début du test fermé notée ; date la plus proche de publication pour tous calculée (14 jours) si compte personnel.

## Conditions de vérification
- [ ] Thème clair et thème sombre
- [ ] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent) : téléphone Android du porteur
- [ ] Hors ligne / réseau lent
- [ ] États vide, chargement, erreur
- [ ] Valeurs extrêmes (textes très longs, nombres très grands, zéro)
- [x] Conditions d'usage réelles du `CLAUDE.md` (ex. en mouvement, en plein soleil)
- [x] Français et arabe (droite à gauche) : fiche du Play Store en `fr` et `ar`

## Textes exacts
| Clé | Texte | Relu PO |
|---|---|---|
| Fiche Play Store : titre, description courte, description longue (fr, ar) | fixés au 026-a (`docs/play-store/fiche.md`), vouvoiement, sans copier Doctolib ni Calendly | ☐ |

## Hors périmètre
- Publication pour tous (après le test fermé, décision du porteur au moment de la livraison).
- App Store.

## Questions au porteur
Aucune nouvelle (voir LISEZMOI : compte personnel ou au nom de la structure ; responsable et contact affichés publiquement).

## Décisions
- 2026-12-24, architecte (retouche validée par le chef de projet) : **le test fermé attend la production (028)**. Raison : la recette gratuite s'endort et sa base est supprimée au bout de 30 jours ; l'examinateur et les 12 testeurs tomberaient sur un site lent ou vide. Le test interne reste possible sur la recette. Conséquences : les 14 jours de test d'un compte personnel commencent après la mise en production ; les adresses `/confidentialite` et `/suppression-compte` de production se saisissent dans la console ici, pas au 028 (CA4 bis).
- 2026-12-24, architecte : Google signe une nouvelle appli avec **trois clés** (aide de Google Play lue le 2026-12-24, `docs/play-store/pas-a-pas.md`, source A6). Remplace « l'empreinte de la clé du Play Store » du 2026-12-19 ; `ANDROID_CERT_SHA256` accepte déjà une liste.
- 2026-12-24, architecte (tri `docs/revues/2026-12-24-tri-code-sans-comptes-architecte.md`) : textes, questionnaires et pas-à-pas sortis vers 026-a ; captures et visuels vers 026-b.
- 2026-12-14, PO : deux conditions de Google Play à ajouter aux dépendances [F] : un lien vers la politique de confidentialité dans la console **et dans l'appli** (S-015), et, puisque le professionnel crée un compte dans l'appli, la **suppression du compte depuis l'appli et depuis un lien web** (S-013). Le ticket dépend donc des réponses du porteur aux questions 3 et 4 (`docs/tickets/LISEZMOI.md`).
- 2026-12-14, porteur : oui aux deux (décisions 20.2 et 20.3). Dépendances ajoutées par l'architecte : 036 (suppression du compte depuis l'appli et adresse web `/suppression-compte` à déclarer dans la console) et 037 (page de confidentialité).
- 2026-12-19, architecte (`docs/revues/2026-12-19-maquettes-etape-8-architecte.md`, partie 2.3) : l'empreinte de la clé de signature du Play Store s'**ajoute** au réglage `ANDROID_CERT_SHA256` (liste séparée par des virgules) ; l'appli installée à la main (signée par la clé du porteur) doit être **désinstallée** avant d'installer celle du Play Store (même identifiant `ma.rendo.app`, signature différente).
- 2026-12-19, PO (recette du ticket 025) : heure et batterie en blanc sur crème pendant l'écran de démarrage (1 à 2 s, code généré par Bubblewrap) acceptées pour le test fermé. À regarder sur l'appli installée depuis le Play Store : si le porteur en est gêné, un ticket de correction est créé avant la publication pour tous.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
