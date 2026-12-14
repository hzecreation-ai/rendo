# Plan de test

Tenu par l'agent `qa`. Références : `docs/besoins.md`, `docs/architecture.md` (stratégie de test), tickets `docs/tickets/`.

Historique : <!-- JJ/MM/AAAA — § N ajouté (QA ticket NNN) -->

---

## 1. Stratégie

### 1.1 Niveaux de test
| Niveau | Outil | Portée | Seuil / règle |
|---|---|---|---|
| Unitaire logique métier | <!-- À REMPLIR --> | Règles, calculs, cas de référence, bornes | <!-- ex. couverture ≥ 90 % --> |
| Données | | Stockage, migrations, export → import = identité | Chaque migration testée |
| Réseau | | Services externes simulés, erreurs (401, 429, hors réseau) | Pas de réseau réel en test |
| Interface | | Parcours principaux, textes, disposition | |
| Manuel sur l'appareil de test | — | Ce qui ne s'automatise pas | Protocole écrit ci-dessous |

### 1.2 Règles
- **Familles de cas par fonctionnalité** : nominal, référence (calculé à la main dans le ticket et rejoué en test), limites, invalides, propriétés (plafonds, monotonie), reproductibilité.
- **Un bug ⇒ un test reproducteur** : écrit dès que le bug est connu, **désactivé avec la mention `BUG-NNN`** (ex. raison de désactivation « BUG-NNN : … ») tant que la correction n'est pas faite, pour que la suite reste verte pour toute l'équipe ; fiche `docs/tickets/BUG-NNN-titre.md`. Le développeur le réactive avec la correction (rouge avant, vert après).
- **Test instable** (passe puis échoue sans changement) : le rejouer **seul N fois** (ex. 10) pour mesurer ; s'il reste instable, fiche BUG et correction du test, jamais un simple « relancer jusqu'au vert ».
- **Rejouer sur la base avant d'accuser un ticket** : un échec inattendu est rejoué sur `develop` ; s'il y échoue aussi, il ne vient pas du ticket. Les échecs apparaissent plus souvent quand plusieurs agents compilent en même temps.
- **Conditions de vérification** : les tests d'interface couvrent les conditions cochées dans le ticket (thème sombre, police agrandie, petit écran, hors ligne, états vide/erreur/chargement).
- **Contre-épreuve** : un test important est vérifié en cassant temporairement le code (il doit échouer), puis la mutation est annulée ; consigné dans la fiche « Revue + QA ».
- **Pas de réseau en test** ; données de test anonymisées uniquement.
- Les tests ne laissent rien tourner derrière eux (tâches, processus, fichiers temporaires).
- Identifiants de cas stables (`X-NNN`), repris dans le nom ou le commentaire du test.

### 1.3 Commandes
**Prérequis d'environnement (OBLIGATOIRE)** : <!-- À REMPLIR : version exacte des outils, variables à poser (copie de CLAUDE.md). -->

<!-- À REMPLIR : copier les commandes de CLAUDE.md (suite complète, test ciblé, couverture). -->

Ne pas lancer de « clean » global ni arrêter un démon de build partagé quand plusieurs agents travaillent en parallèle.

---

## 2. Fonctionnalité A (ticket NNN) — besoins AAA-1

### 2.1 Référence et nominal
| Id | Entrée | Attendu | Test |
|---|---|---|---|
| A-R01 | | | |

### 2.2 Limites

### 2.3 Invalides

### 2.4 Hors périmètre
