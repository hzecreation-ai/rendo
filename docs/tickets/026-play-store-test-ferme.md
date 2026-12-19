# Ticket 026 — Appli sur le Play Store, en test fermé

- **Statut** : à faire
- **Taille** : S
- **Étape** : 8 — Notifications, appli Android et confidentialité
- **Ticket parent** : aucun
- **Dépendances** : 024, 025, 036 (suppression du compte depuis l'appli et par un lien web), 037 (page de confidentialité) ; compte Google Play ouvert par le porteur (25 USD) ; si compte personnel : 12 testeurs trouvés par le porteur
- **Besoins** : périmètre point 7 ; architecture parties 8.3 (Google Play), 12.2, 12.4 ; ADR 001
- **Recette PO** : requise (fiche du Play Store : textes, captures)
- **Branche** : `ci/026-play-store-test-ferme`

## Besoin (porteur)
« Une appli web et mobile » (décision 3) ; « l'appli installée depuis la piste de test fermé du Play Store » (`CLAUDE.md`, appareil de test).

## Objectif
L'appli est disponible en test fermé sur le Play Store pour le porteur et ses testeurs. C'est le porteur qui publie ; le `devops` prépare tout. Si le compte est personnel, Google impose 12 testeurs pendant 14 jours avant de pouvoir publier pour tous.

## Critères d'acceptation
- [ ] CA1 : pas-à-pas pour le porteur dans `docs/deploiement.md`, vérifié dans l'aide officielle de Google Play le jour du ticket (date notée) : créer la fiche, piste de test fermé, liste de testeurs, questionnaire « sécurité des données », classification du contenu, page de confidentialité.
- [ ] CA2 : fiche préparée : textes en `fr` et `ar` fixés par le PO, captures téléphone, icône, image de présentation (designer).
- [ ] CA3 : réponses au questionnaire « sécurité des données » préparées d'après la partie 9 de l'architecture (données gardées, où elles vont, aucune revente), relues par le PO.
- [ ] CA4 : empreinte de la signature du Play Store ajoutée à `assetlinks.json` (ticket 025, CA2) ; essai : appli installée depuis le Play Store sur le téléphone du porteur, plein écran sans barre d'adresse.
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
| Fiche Play Store : titre, description courte, description longue (fr, ar) | à fixer par le PO, vouvoiement, sans copier Doctolib ni Calendly | ☐ |

## Hors périmètre
- Publication pour tous (après le test fermé, décision du porteur au moment de la livraison).
- App Store.

## Questions au porteur
Aucune nouvelle (voir LISEZMOI : compte personnel ou au nom de la structure ; responsable et contact affichés publiquement).

## Décisions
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
