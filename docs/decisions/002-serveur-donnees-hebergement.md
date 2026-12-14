# ADR 002 — Serveur, données et hébergement

- **Statut** : accepté (2026-12-14, par le porteur : « Je valide tout »)
- **Besoins** : périmètre points 1 à 6 ; données personnelles (loi 09-08) ; projet antérieur `coach-saas-project` (décision 13.3). ADR liées : 001, 004, 006.
- **Ticket** : 001 (squelette + CI), puis tickets « modèle de données ».

## Contexte
Il faut un serveur pour : les comptes, les créneaux et rendez-vous, les rappels qui partent « tout seuls » à l'heure dite, la réception des réponses WhatsApp et des événements de visio, et les statistiques. Équipe d'agents, porteur non développeur : il faut le moins de pièces possible, un hébergement géré (pas de serveur à administrer), et les données dans un pays reconnu protecteur par la CNDP.

Le porteur a commencé en décembre 2025 un projet proche (`coach-saas-project`, Node + Express 5 + Prisma 7 + PostgreSQL, 5 tables, 2 routes, aucun test). Examiné à partir du relevé du chef de projet, sans ouvrir aucun fichier de ce dossier (deux contiennent des secrets).

Documentation vérifiée le 2026-12-14 :
- Node.js : 24.x « Maintenance LTS » jusqu'au 2028-04-30 (dernière 24.24.0) ; 22.x jusqu'au 2027-04-30 ; 26.x « Active LTS » — https://nodejs.org/en/about/previous-releases , https://github.com/nodejs/Release
- PostgreSQL 18 (18.7), fin de support 2030-11-14 — https://www.postgresql.org/support/versioning/
- Prisma : dernière stable 7.10.1 (Node ^20.19, ^22.12 ou ≥ 24) ; l'étiquette `latest` pointe une 8.0.0-rc — https://registry.npmjs.org/-/package/prisma/dist-tags
- Render : web 7 USD/mois (512 Mo), PostgreSQL dès 6 USD/mois (256 Mo), tâche planifiée 0,00016 USD/min, espace « Hobby » 0 USD, « Pro » 25 USD/mois — https://render.com/pricing ; région Francfort disponible — https://render.com/docs/regions ; sauvegarde continue 3 jours (Hobby) ou 7 jours (Pro) — https://render.com/docs/postgresql-backups
- Scalingo (France) : page de tarifs lue mais prix des conteneurs et de PostgreSQL non affichés dans le texte — https://scalingo.com/pricing [prix NON VÉRIFIÉS]
- CNDP : délibération 236-2015 modifiant la délibération 465-2013 (liste des États à protection suffisante, dont des États de l'UE) — https://www.cndp.ma/wp-content/uploads/2023/12/deliberation-n-236-2015-18-12-2015.pdf [contenu complet et liste en vigueur NON VÉRIFIÉS]

## Options
**Forme du serveur**
1. **Serveur séparé (Express ou Fastify) + site Next.js** : comme l'ancien projet. Rejetée : deux applications à déployer et à faire dialoguer pour un gain nul à cette taille.
2. **Serveur intégré à Next.js** (gestionnaires de routes, actions serveur) + **une tâche planifiée** toutes les 5 minutes pour les rappels. **Retenue** : une seule application ; la tâche planifiée est un petit script qui envoie les rappels dus (sélection `FOR UPDATE SKIP LOCKED`, donc sans double envoi).
3. Processus permanent avec file de tâches (pg-boss) : plus précis à la seconde, mais un service de plus à 7 USD/mois. Rejetée pour la V1 ; à reprendre si la précision de 5 minutes ne suffit pas.

**Base de données**
4. **PostgreSQL + Prisma 7** : **retenue** ; repris de l'ancien projet ; contrainte d'exclusion native contre les doubles réservations.
5. Drizzle ORM (0.45.4) : bon outil, mais changer n'apporte rien et l'ancien projet est en Prisma.
6. Supabase ou Firebase (base + connexion clés en main) : rejetés, dépendance forte et règles d'accès éparpillées dans un service tiers.

**Hébergement**
7. **Render, région Francfort** : **retenu** ; déploiement depuis GitHub, base gérée avec sauvegarde continue, tâche planifiée, environ 14 USD/mois en production.
8. Vercel + base séparée : l'offre gratuite de Vercel est réservée à l'usage non commercial (connu, non relu ce jour) ; tâches planifiées et base chez deux fournisseurs. Rejeté.
9. Scalingo ou Clever Cloud (France) : valables, prix non vérifiés ce jour. Alternative si le porteur préfère une société française.
10. Serveur loué (VPS) avec Docker : moins cher, mais sauvegardes, mises à jour et sécurité à notre charge. Rejeté.
11. Hébergeur au Maroc : supprime le transfert pour la base, mais pas pour la visio ni WhatsApp ; offres gérées rares, prix non vérifiés. Rejeté sauf demande du porteur (question 3).

## Décision
- **Node.js 24.24.0** (LTS), **pnpm 10.22.0**, dépôt à espaces de travail (`apps/web`, `apps/jobs`, `apps/android`, `packages/domain`, `packages/db`, `packages/integrations`, `packages/i18n`).
- **Next.js** porte les pages et l'API ; **`apps/jobs`** contient les scripts de la tâche planifiée Render (toutes les 5 minutes : rappels dus ; une fois par jour : purge des jetons expirés).
- **PostgreSQL 18** géré par Render à **Francfort** ; **Prisma 7.10.1** ; migrations versionnées appliquées au déploiement.
- **Deux environnements** : recette (`develop`) et production (`main`).
- **Projet antérieur** : on repart d'un dépôt neuf. Repris : PostgreSQL + Prisma, l'idée de `/api/health`, le modèle `Availability` (jour 0–6, `HH:MM`). Adaptés : `Tenant` → `Professional` (e-mail et Google déplacés dans les tables de connexion ; logo et couleur écartés) ; `User` → `Client` **par professionnel**, identifié par son **numéro WhatsApp**, plus un compte de connexion facultatif (un client réserve chez plusieurs professionnels, d'abord sans compte ; l'e-mail unique ne convient pas) ; `Appointment` reçoit fin, mode, fuseau du client, statuts « confirmé / annulé » et une salle de visio intégrée à la place du lien Google Meet. Écartés : `Message` (messagerie hors périmètre), le serveur Express, `database.js`, le JavaScript CommonJS. Jamais repris ni ouverts : `.env`, `notes.txt`.

## Choix du porteur
Question 3 (hébergement en Europe) et question 10 (budget) de `docs/architecture.md`, partie 13.

**Réponse du porteur (2026-12-14)** : « Je valide tout ». Question 3 : hébergement en Europe (Francfort). Question 10 : budget du pilote accepté (environ 400 à 1 100 DH par mois, payés en dollars par carte).

## Conséquences
- \+ Une seule application à déployer, plus une tâche planifiée.
- \+ Doubles réservations impossibles au niveau de la base.
- \+ Sauvegarde continue sans travail de notre part.
- − Rappels à 5 minutes près (acceptable pour un rappel la veille et une heure avant).
- − Données hors du Maroc (UE) : à déclarer à la CNDP avec les autres transferts.
- − La base de 256 Mo suffit au pilote ; il faudra monter d'offre ensuite (prix à vérifier à ce moment).
- Garde-fou : règle ESLint sur les dépendances entre modules ; tests d'intégration sur une vraie PostgreSQL 18 (service CI) ; test « A ne voit rien de B » sur chaque route.
