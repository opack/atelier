---
id: EPIC-73
type: EPIC
title: Tableau de bord des chantiers
status: draft
tdd: no              # un EPIC n'implémente rien : toujours no
branch: epic/EPIC-73-tableau-de-bord-chantiers
integration_branch: no  # yes | no (vide : no) : branche d'intégration ; les enfants partent de la branche de l'EPIC et y sont fusionnés par commit de fusion, revue d'ensemble avant une seule fusion dans la branche par défaut ; figée à la signature
created_at: 2026-12-06
signed_by:
signed_at:
rel_depends_on: EPIC-14, EPIC-17
---

# EPIC-73 Tableau de bord des chantiers

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-73` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->

L'utilisateur d'atelier ouvre une page qui montre tous les chantiers du projet : prévus, en cours et terminés. Pour un chantier en cours, la page donne l'étape, la tranche et la branche. Elle montre aussi les relations entre chantiers (parent, dépendances, origine) sous forme de graphe, ainsi qu'un historique récent des actions, avec qui les a faites.

Personne n'a à tenir cette page à jour : elle se déduit de git. Elle s'ouvre en local, sans rien installer de plus que le plugin. Si le projet le choisit, elle est aussi publiée en ligne, y compris à côté d'un site existant et pour un projet suivi par un dépôt compagnon.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->

L'état fin d'un chantier (étape, tranche) vit dans ses fichiers, sur une branche non fusionnée : la branche par défaut ne le voit pas. Aujourd'hui, la vue d'ensemble demande de lancer `/atelier:list` dans une session, et rien ne montre les dépendances ni l'historique. Tenir un tableau à la main, ou le faire écrire par un hook dans un outil externe, créerait une seconde source de vérité qui finirait par diverger de git.

Plusieurs chantiers, parce qu'il y a deux livrables indépendants : la page elle-même (utile seule, en local), puis sa publication optionnelle sur n'importe quel dépôt, qui touche `/atelier:init`, la CI et le mode compagnon.

Le modèle retenu (un push arrive, l'index des chantiers est recalculé) est celui du futur webhook de l'app de gestion atelier : le jour où l'app existe, elle remplace la publication sans rien changer au reste.

## 3. Critères d'acceptation globaux
<!-- Ce que l'ensemble doit permettre, vérifiable une fois les chantiers enfants livrés.
Format : - AC-1 : Étant donné …, quand …, alors … -->

- AC-1 : Étant donné un projet atelier avec des chantiers sur plusieurs branches, locales ou distantes, quand l'utilisateur lance `/atelier:dashboard`, alors une page HTML autonome s'ouvre et montre chaque chantier avec son statut, et pour un chantier en cours son étape, sa tranche et sa branche.
- AC-2 : Étant donné des chantiers liés par `rel_parent`, `rel_depends_on` ou `rel_origin`, quand la page est générée, alors elle montre ces relations sous forme de graphe.
- AC-3 : Étant donné des commits qui suivent la convention de commit du projet, quand la page est générée, alors elle montre l'historique récent des actions par chantier, avec leur date et leur auteur ; les décisions humaines (signature, verdict du bilan, fusion) sont distinguées du travail fait par Claude.
- AC-4 : Étant donné un projet qui n'a rien activé, quand on y travaille avec atelier, alors aucune publication ni aucun fichier de tableau de bord n'y est ajouté.
- AC-5 : Étant donné un projet qui a activé la publication, quand une branche est poussée, alors la page publiée reflète ce push sans commit supplémentaire ; vérifié sur ce dépôt (mode injecté dans le site existant) par le déploiement observé.
- AC-6 : Étant donné un projet suivi par un dépôt compagnon qui a un dépôt distant, quand la publication est activée, alors elle vit dans le compagnon et rien n'est écrit dans le dépôt du projet.

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->

- **Git est la seule source.** Rien n'est écrit pour alimenter la page : elle se calcule depuis l'index des chantiers de toutes les branches (celui de `atelier list`) et depuis `git log`. Sa fraîcheur est celle du dernier push.
- **Le cœur est une commande du plugin**, `atelier dashboard`, qui produit un fichier HTML autonome : données et rendu dans le même fichier, sans dépendance ni réseau. Le skill `/atelier:dashboard` l'ouvre en local. La publication n'est qu'une option branchée par-dessus.
- **Les relations viennent du JSON de `list`**, complété de `rel_depends_on`, `rel_origin` et d'une date ; la page ne relit pas les specs elle-même.
- **L'historique se lit dans les sujets de commit** selon la convention du projet (`commitFormat`, via les fonctions existantes, jamais un motif en dur). L'auteur git est « Claude » dans une session cloud : les décisions humaines s'identifient par `signed_by`, le verdict du bilan et l'auteur de la fusion.
- **Publication optionnelle**, active seulement si le dépôt contient le workflow fourni par atelier ; `/atelier:init` le propose et l'utilisateur peut refuser. Deux modes : *autonome* (le workflow publie lui-même sur GitHub Pages) et *injecté* (la page est écrite dans le dossier statique d'un site existant, par exemple `site/public/atelier/`, puisqu'un dépôt n'a qu'un site Pages). En CI, le workflow récupère atelier à la version fixée par le projet.
- **Compagnon** : le générateur lit les chantiers là où le mode compagnon d'EPIC-14 les place ; la publication vit dans le compagnon.
- Les termes lus dans les documents de chantier passent par `VOCABULARY` ; les textes de la page suivent la langue de l'utilisateur d'EPIC-14.

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->

- Toute action depuis la page (signer, rendre un verdict, lancer une étape) : c'est le rôle de l'app de gestion atelier.
- L'alimentation d'un outil externe (Notion, artifact avec base de données) : écartée au cadrage, seconde source de vérité.
- Le webhook de l'app de gestion.
- D'autres hébergeurs que GitHub Pages pour la publication autonome.
- Un historique complet : seulement les actions récentes.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
