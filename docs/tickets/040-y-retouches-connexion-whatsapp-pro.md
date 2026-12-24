# Ticket 040-y — Connexion WhatsApp du professionnel : retouches et tests, interrupteur allumé

- **Statut** : en cours
- **Taille** : S
- **Étape** : 9 — Le compte client et la connexion du professionnel par WhatsApp
- **Ticket parent** : 040
- **Dépendances** : aucune
- **Besoins** : décisions 33, 34 et 35 ; recettes PO du 040-b et du 040-c (19/12/2026)
- **Recette PO** : requise (sur captures)
- **Branche** : `feature/040-y-retouches-connexion-whatsapp-pro`

## Besoin (porteur)
« Oui, à l'étape 9 » (décision 33). Les réserves de la recette PO se corrigent sans attendre les comptes Meta.

## Objectif
Les trois retouches demandées par le PO sont faites et les parcours P1, P2 et P9 sont couverts avec l'interrupteur allumé. Le 040-z n'aura plus qu'à allumer, essayer et chronométrer.

## Périmètre
Anciens CA6, CA7 et CA8 du 040-z, et la partie « tests » de son CA5. La valeur par défaut de `PRO_WHATSAPP_LOGIN_VISIBLE` reste **fausse**.

## Fichiers concernés
- `apps/web/src/auth-code/whatsapp-code-form.tsx` (champ du numéro, commun à P1, C6, C7 et P9) et `apps/web/src/app/(app)/pro/(espace)/reglages/whatsapp/whatsapp-login-panel.tsx`
- `apps/web/src/app/(app)/pro/(espace)/profil/profile-form.tsx` : `groupMoroccanMobileInput` déjà appelé à la sortie du champ du numéro (modèle à suivre) ; aide `emailHint` du mode adresse ; `apps/web/src/components/ui/text-field.tsx` seulement si l'icône ne peut pas passer par `hint`
- P9 `reglages/page.tsx`, P11 `reglages/compte/page.tsx`, `tab-bar-height.tsx` (même espace professionnel)
- `docs/design/maquettes/p1-connexion-whatsapp.md`, partie 6
- `e2e/tests/reglages-whatsapp.spec.ts`, `connexion-whatsapp-pro.spec.ts`, `preuve-du-numero.spec.ts`

## Critères d'acceptation
- [ ] CA1 : dans « Connexion par WhatsApp », le nouveau numéro est regroupé par paires à la sortie du champ, comme sur P2. Les numéros étrangers de C6 et C7 ne sont pas modifiés : le regroupement ne s'applique qu'avec le préfixe « +212 » fixe (`phonePrefix`), donc aussi sur P1, qui partage ce composant.
- [ ] CA2 : sur téléphone, à 320 px et avec la police à 200 %, la ligne « Connexion par WhatsApp » de P9 et la carte « Pour vous connecter » de P11 se lisent en entier en faisant défiler, sans rester sous la barre du bas. Si c'est déjà le cas, un test le prouve et aucun code ne change.
- [ ] CA3 : sur P2, pour un professionnel entré par WhatsApp, l'aide de l'adresse (`proProfile.emailHint`) porte la même icône « œil barré » (`EyeOffIcon`, `aria-hidden`) que l'aide du numéro. L'aide reste reliée au champ.
- [ ] CA4 : la partie 6 de la maquette `p1-connexion-whatsapp.md` dit que « +212 » est caché au lecteur d'écran, l'étiquette et l'aide `proLogin.phoneHint` suffisant. Documentation seulement.
- [ ] CA5 : tests `@pro-whatsapp-on` pour les trois parcours : P2 (preuve du numéro), P1 (entrée par WhatsApp puis adresse), P9 (changement de numéro) ; compléter les specs existantes, sans les recopier.
- [ ] CA6 : `pnpm check` et `pnpm test:e2e` verts ; captures validées par le porteur.

## Tests attendus
Bout en bout de la saisie groupée, y compris l'envoi du numéro groupé au serveur ; contrôle géométrique du dernier élément au-dessus de la barre du bas (`enlargeText`) ; axe sur P2 et le sous-écran ; règles de `docs/tests.md`, partie 1.2.

## Sécurité
Le regroupement est un confort d'affichage : le serveur continue de normaliser et de contrôler le numéro. Aucune règle de preuve ne change.

## Changement visible
**Oui** : captures à valider par le porteur (P2 et « Connexion par WhatsApp », trois thèmes répartis, `fr` et `ar`). Rien ne se voit en recette tant que l'interrupteur est éteint.

## Travail en parallèle
- Compatible avec 027-x (C1, C3, C4, C6), à une réserve près : `whatsapp-code-form.tsx` sert aussi à C6. 027-x n'a pas à le modifier ; s'il le fait, le second fusionné reprend `develop`.
- Pas en même temps qu'un autre ticket sur P2, P9 ou P11.
- Ne pas modifier les serveurs de `e2e/playwright.config.ts` : c'est le travail du 029-a.

## Conditions de vérification
- [x] Dans les trois thèmes (A, B, C) : P2, sous-écran, P9, P11
- [x] Police agrandie (taille de texte maximale du système)
- [x] Petit écran (et grand écran / paysage si pertinent)
- [ ] Hors ligne / réseau lent (fait aux sous-tickets)
- [ ] États vide, chargement, erreur (fait aux sous-tickets)
- [x] Valeurs extrêmes : numéro incomplet ou collé avec des espaces
- [ ] Conditions d'usage réelles du `CLAUDE.md` : au 040-z
- [x] Français et arabe (droite à gauche)
- [x] Téléphone et ordinateur
- [x] Clavier et lecteur d'écran : icône décorative muette

## Textes exacts
Aucun nouveau texte.

## Hors périmètre
- Allumer l'interrupteur, essai réel, chronométrage (040-z).

## Questions au porteur
Aucune.

## Décisions
- 2026-12-24, architecte : ticket tiré du 040-z au tri `docs/revues/2026-12-24-tri-code-sans-comptes-architecte.md`. Correspondance : CA1 et CA2 = ancien CA6 ; CA3 = CA7 ; CA4 = CA8 ; CA5 = partie « tests » du CA5.

## Réalisation (développeur, JJ/MM/AAAA)

### Fichiers modifiés

### Comment tester

### Points d'attention pour la revue

## Revue + QA (JJ/MM/AAAA)

## Recette PO (JJ/MM/AAAA)

## PR
