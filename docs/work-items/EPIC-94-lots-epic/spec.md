---
id: EPIC-94
type: EPIC
title: Lots d'EPIC
status: draft
tdd: no              # un EPIC n'implémente rien : toujours no
branch: epic/EPIC-94-lots-epic
integration_branch: no  # yes | no (vide : no) : branche d'intégration ; les enfants partent de la branche de l'EPIC et y sont fusionnés par commit de fusion, revue d'ensemble avant une seule fusion dans la branche par défaut ; figée à la signature
created_at: 2026-12-07
signed_by:
signed_at:
---

# EPIC-94 Lots d'EPIC

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-94` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

Brouillon ouvert d'avance pour ne pas perdre les contours tracés le 2026-12-07 : à compléter et signer quand l'EPIC démarre (après EPIC-55 et EPIC-68).

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->
Quand le plan d'un EPIC découpe le travail en lots, l'utilisateur peut, s'il le veut, ouvrir tous les lots d'un coup : identifiants réservés, specs brouillon contenant le pitch du lot et ses relations (`rel_parent`, `rel_depends_on`), visibles dans `/atelier:list`. Démarrer un lot ensuite se fait d'une seule commande, `/atelier:start <ID>` (nouveau nom de `/atelier:new`), qui crée sa branche depuis une base à jour, rattache le chantier et reprend la spec là où elle en est. Abandonner l'EPIC abandonne avec lui les lots jamais démarrés.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->
Pour EPIC-55 et EPIC-68, les lots ont été ouverts à la main : une branche par lot, poussée avec une spec brouillon minimale, puis complétée plus tard par `/atelier:new` après fusion de `main`. Ce montage coûte : les branches créées d'avance se périment (fusion de la base à chaque démarrage), encombrent le remote, et `/atelier:new` ne reconnaît pas un brouillon existant (il demande s'il faut ouvrir un nouveau chantier ou continuer).

Un ensemble plutôt qu'un chantier : deux livrables indépendants (reprise d'un brouillon, ouverture des lots depuis le plan), chacun utile seul, mais qui partagent une même définition du lot non démarré et une même exception à la règle des brouillons (§4) : la tenir à un seul endroit évite que chaque spec la réécrive à sa façon.

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->
- **Lot non démarré** : spec en `draft`, sans `branch:`, avec `rel_parent` vers un EPIC. Aucun nouveau statut.
- **Brouillons des lots dans le commit du plan de l'EPIC** : ils rejoignent la base (branche par défaut, ou branche d'intégration du parent) avec le plan. Aucune branche par lot créée d'avance. Exception à la règle « jamais de brouillon sur la branche par défaut », limitée à ces lots.
- **Jamais imposé** : l'ouverture des lots au plan est proposée, jamais imposée ; ouvrir les lots un par un reste possible (une équipe peut le préférer).
- **`/atelier:new` renommé `/atelier:start`** : il démarre un chantier neuf ou un lot réservé. Pas de `/atelier:spec` (une commande en double pour un même geste). Pas d'alias (ADR 0011).
- **Abandon de l'EPIC** : abandon en cascade des lots non démarrés ; les lots démarrés sont listés, l'utilisateur décide. Pas de suppression : un dossier supprimé peut libérer son identifiant pour `next-id` et rendre faux les renvois du plan.
- **`/atelier:list`** : regroupe les lots non démarrés sous leur EPIC, pour que leur nombre n'envahisse pas la liste des chantiers ouverts.

Lots pressentis :
1. FEAT : `/atelier:start` (renommage de `/atelier:new`) reprend un brouillon : chantier actif en `draft` sans argument contraire → continuer sans demander ; `start <ID>` d'un brouillon → créer ou reprendre sa branche, rattacher, fusionner la base si elle est en retard, puis remplir. Couvre les brouillons sur branche (modèle actuel) et les lots non démarrés.
2. FEAT : ouvrir les lots depuis le plan d'un EPIC (pitch et `rel_depends_on` tirés du tableau « Lots », identifiants attribués en série), abandon en cascade, regroupement dans `list`.

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->
- La vue « chantiers prêts à démarrer » (EPIC-73).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
