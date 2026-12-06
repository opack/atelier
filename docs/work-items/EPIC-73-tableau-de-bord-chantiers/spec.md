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
rel_depends_on: EPIC-17, FEAT-47, FEAT-52
---

# EPIC-73 Tableau de bord des chantiers

<!-- Chantier d'organisation : il n'implémente rien, il définit un chantier plus large que d'autres chantiers concrétisent
(rattachés par `rel_parent: EPIC-73` dans leur en-tête). Étapes : spec → signature → plan (découpage) → chantiers enfants → clôture.
Clôture possible quand tous les enfants sont clos et qu'au moins l'un d'eux est done ; sinon l'EPIC est abandonné. -->

## 1. Vision
<!-- Ce qui existera quand l'EPIC sera réalisé, du point de vue de l'utilisateur.
Questions si manquant : qui l'utilise, pour faire quoi ? À quoi reconnaît-on que c'est fini ? -->

L'utilisateur d'atelier ouvre une page qui montre tous les chantiers du projet : prévus, en cours et terminés. Pour un chantier en cours, la page donne l'étape, la tranche et la branche. Elle montre aussi les relations entre chantiers (parent, dépendances, origine) sous forme de graphe, ainsi qu'un historique récent des actions, avec qui les a faites.

Elle dit aussi quoi prendre ensuite : les chantiers prêts à démarrer, ceux qui sont bloqués avec ce qui les bloque, et si la limite de travaux en cours du projet est atteinte. Cette réponse existe aussi dans `/atelier:list`, sans ouvrir la page.

Elle exploite enfin ce qui dort dans les documents : les suites encore ouvertes des bilans (le backlog qui émerge des chantiers clos), une recherche dans les décisions et les ADR, et les incohérences à corriger (branches supprimables, chantiers à l'arrêt, débrayages, identifiants en double), signalées sans rien bloquer.

Personne n'a à tenir cette page à jour : elle se déduit de git. Elle s'ouvre en local, sans rien installer de plus que le plugin. Si le projet le choisit, elle est aussi publiée en ligne, y compris à côté d'un site existant et pour un projet suivi par un dépôt compagnon.

## 2. Pourquoi
<!-- Le problème, le besoin, l'enjeu. Ce qui arrive si on ne fait rien. Pourquoi un ensemble de chantiers plutôt qu'un seul. -->

L'état fin d'un chantier (étape, tranche) vit dans ses fichiers, sur une branche non fusionnée : la branche par défaut ne le voit pas. Aujourd'hui, la vue d'ensemble demande de lancer `/atelier:list` dans une session, et rien ne montre les dépendances ni l'historique. Tenir un tableau à la main, ou le faire écrire par un hook dans un outil externe, créerait une seconde source de vérité qui finirait par diverger de git.

Mener plusieurs EPIC en parallèle pose le même problème. Les prérequis sont déclarés (`rel_depends_on`) et atelier refuse déjà de clore un chantier dont une dépendance n'est pas livrée, mais rien ne dit quels chantiers sont prêts à démarrer : la coordination tient dans une file tenue à la main, recalculée à chaque fusion.

Les bilans, les journaux de décisions et l'historique contiennent déjà un backlog, une mémoire des choix et les traces des écarts au process, mais personne ne les relit : `/atelier:follow-ups` ne sert qu'à qui pense à le lancer, retrouver une décision demande de savoir dans quel chantier elle a été prise, et une branche oubliée ou un débrayage laissé actif ne se voient nulle part.

Plusieurs chantiers, parce qu'il y a des livrables indépendants : les chantiers prêts à démarrer dans `atelier list` (utiles tout de suite, sans page), la page elle-même avec le backlog des suites (utile seule, en local), les incohérences (dans `atelier list` et la page), la recherche dans les décisions, puis la publication optionnelle sur n'importe quel dépôt, qui touche `/atelier:init`, la CI et le mode compagnon.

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
- AC-7 : Étant donné des chantiers non commencés (statut `draft`, ou spec signée sans plan ni tranche), quand l'utilisateur lance `atelier list` (ou `/atelier:list`) ou ouvre la page, alors sont montrés prêts à démarrer ceux dont chaque dépendance de `rel_depends_on` est `done` dans l'arbre de la branche par défaut, et bloqués les autres, chacun avec sa cause par dépendance : pas livrée (avec son statut), livrée mais pas fusionnée dans la branche par défaut (avec sa branche), abandonnée ou introuvable.
- AC-8 : Étant donné une limite de travaux en cours déclarée dans la configuration du projet, quand le nombre de chantiers commencés et non clos l'atteint, alors la liste et la page le signalent ; sans limite déclarée, rien n'est signalé.
- AC-9 : Étant donné un ordre de priorité des EPIC déclaré dans la configuration du projet, quand des chantiers sont prêts à démarrer, alors ils sont triés selon la priorité de leur EPIC parent, puis par identifiant ; les chantiers dont l'EPIC n'est pas listé, ou sans EPIC, viennent après, par identifiant ; sans ordre déclaré, tous sont triés par identifiant.
- AC-10 : Étant donné des chantiers clos dont le bilan liste des suites dans « Dette et suites », quand la page est générée, alors elle montre chaque suite ouverte ou en cours avec son chantier d'origine et son état : ouverte, ou en cours avec le ou les chantiers qui la citent par `rel_origin` et leur branche ; une suite fermée (ligne de fermeture, ou chantier qui la cite `done`) n'y figure pas. États et entrées sont ceux de `atelier follow-ups --json`.
- AC-11 : Étant donné les `decisions.md` des chantiers et les ADR de `docs/decisions` dans l'arbre de la branche par défaut, quand l'utilisateur tape des mots dans le champ de recherche de la page, alors elle liste, sans réseau, les entrées qui contiennent tous ces mots, sans tenir compte de la casse ni des accents : une entrée est une décision d'un `decisions.md` (une section `## date : décision`, hors exemple du modèle en commentaire) ou un ADR entier. Chaque résultat donne son titre, son chantier ou son numéro d'ADR, sa date et un lien vers sa source ; vérifié sur ce dépôt par la recherche de « shell », qui ramène les ADR et décisions qui le mentionnent et aucune autre entrée.
- AC-12 : Étant donné une branche, locale ou distante, dont le chantier est `done` dans l'arbre de la branche par défaut et dont chaque fichier modifié depuis sa base commune avec la branche par défaut y est identique, quand l'utilisateur lance `atelier list` ou ouvre la page, alors la branche est signalée supprimable, que la fusion ait été faite par commit de fusion, par squash ou par rebase ; une branche qui porte un changement absent de la branche par défaut n'est pas signalée.
- AC-13 : Étant donné un chantier signé et pas clos dont la branche n'a reçu aucun commit depuis plus de N jours (14 par défaut, réglable dans la configuration du projet), quand l'utilisateur lance `atelier list` ou ouvre la page, alors le chantier est signalé à l'arrêt, avec la date de son dernier commit.
- AC-14 : Étant donné des commits portant le trailer `Atelier-Bypass:` dans la période couverte par l'historique (AC-3), quand la page est générée, alors chacun est montré avec son chantier, sa date, son auteur et sa raison ; et, dans le dépôt local seulement, un débrayage actif est signalé par `atelier list` et la page locale avec sa branche et sa raison, comme oublié si sa branche n'existe plus ou si son chantier est clos.
- AC-15 : Étant donné un identifiant porté par des dossiers de noms différents, dans une branche ou d'une branche à l'autre, ou un chantier pas clos dont les versions sur deux branches déclarent des `branch:` différents, quand l'utilisateur lance `atelier list` ou ouvre la page, alors le doublon est signalé avec ses dossiers et ses branches ; un chantier présent sur plusieurs branches par fusion (sa branche, la branche par défaut, une branche d'intégration) n'est pas un doublon.

## 4. Cadre
<!-- Le cadre commun aux chantiers enfants : choix fonctionnels (vocabulaire, parcours, règles métier) et techniques
(architecture, conventions, contraintes) qu'ils partagent. Ce qui n'est pas cadré ici se décide dans chaque enfant. -->

- **Git est la seule source.** Rien n'est écrit pour alimenter la page : elle se calcule depuis l'index des chantiers de toutes les branches (celui de `atelier list`) et depuis `git log`. Sa fraîcheur est celle du dernier push.
- **Le cœur est une commande du plugin**, `atelier dashboard`, qui produit un fichier HTML autonome : données et rendu dans le même fichier, sans dépendance ni réseau. Le skill `/atelier:dashboard` l'ouvre en local. La publication n'est qu'une option branchée par-dessus.
- **Les dépendances ne viennent que de `rel_depends_on`.** Le plan d'un EPIC n'est jamais lu pour les dépendances : un lot n'entre dans le calcul des prêts et des bloqués qu'une fois ouvert. Les lots dont l'enchaînement compte s'ouvrent donc tôt, en spec brouillon, avec leur `rel_depends_on` (y compris vers d'autres EPIC). Ils s'ouvrent dans l'ordre du plan, ce qui donne à leurs identifiants l'ordre de préférence au sein de l'EPIC. Les lots écartés passent en `abandoned`.
- **« Livré » se juge dans l'arbre de la branche par défaut**, pas dans celui de la branche courante : même lecture que `relationCloseProblems` (`lib/relations.mjs`), rapportée à la branche par défaut.
- **« Commencé » veut dire spec signée ou au-delà, pas close.** Un brouillon ne compte pas dans la limite de travaux en cours.
- **La limite de travaux en cours et l'ordre de priorité des EPIC se règlent par projet**, dans `.claude/atelier.json`, tous deux facultatifs. Le tableau trie et signale, il ne choisit pas : départager deux prêts reste une décision humaine.
- **Le premier enfant livre les prêts et les bloqués dans `atelier list`** (texte et JSON) et `/atelier:list` ; la page reprend ce JSON.
- **Les incohérences se signalent, elles ne bloquent jamais** : ni code de sortie en erreur, ni refus d'un hook, ni avertissement dans le bandeau. Elles apparaissent dans `atelier list` (texte et JSON) et dans la page.
- **Le backlog reprend `atelier follow-ups --json`** sans recalculer les états des suites ; la recherche n'indexe que la branche par défaut (les décisions d'un chantier en cours le rejoignent à sa fusion) et cherche des mots, pas un sens : la page reste autonome, sans dépendance ni réseau.
- **Un débrayage est un état local** (`.atelier/` n'est pas versionné) : seuls les commits `Atelier-Bypass:` se voient de partout, y compris dans la page publiée.
- **Les relations viennent du JSON de `list`**, complété de `rel_depends_on`, `rel_origin` et d'une date ; la page ne relit pas les specs elle-même.
- **L'historique se lit dans les sujets de commit** selon la convention du projet (`commitFormat`, via les fonctions existantes, jamais un motif en dur). L'auteur git est « Claude » dans une session cloud : les décisions humaines s'identifient par `signed_by`, le verdict du bilan et l'auteur de la fusion.
- **Publication optionnelle**, active seulement si le dépôt contient le workflow fourni par atelier ; `/atelier:init` le propose et l'utilisateur peut refuser. Deux modes : *autonome* (le workflow publie lui-même sur GitHub Pages) et *injecté* (la page est écrite dans le dossier statique d'un site existant, par exemple `site/public/atelier/`, puisqu'un dépôt n'a qu'un site Pages). En CI, le workflow récupère atelier à la version fixée par le projet.
- **Compagnon** : le générateur lit les chantiers là où le mode compagnon d'EPIC-14 les place ; la publication vit dans le compagnon.
- Les termes lus dans les documents de chantier passent par `VOCABULARY` ; les textes de la page sont en français, regroupés en un seul endroit pour être traduits ensuite.

## 5. Hors périmètre
<!-- Ce que l'EPIC ne couvre pas, même si on pourrait l'y attendre. -->

- Toute action depuis la page (signer, rendre un verdict, lancer une étape) : c'est le rôle de l'app de gestion atelier.
- L'alimentation d'un outil externe (Notion, artifact avec base de données) : écartée au cadrage, seconde source de vérité.
- Le webhook de l'app de gestion.
- D'autres hébergeurs que GitHub Pages pour la publication autonome.
- Un historique complet : seulement les actions récentes.
- La traduction de la page : reprise par le lot 5 d'EPIC-14 (langue de l'utilisateur), dont EPIC-73 ne dépend pas.
- La lecture des dépendances dans le plan d'un EPIC, et tout ordre entre chantiers qui ne se déduit pas des relations, de la priorité des EPIC et des identifiants (un lot qui « en allège un autre ») : jugement humain.
- Une limite de travaux en cours par personne : seulement par projet.
- Une recherche sémantique (synonymes, questions en langage naturel) et la recherche dans les décisions des branches non fusionnées.
- Les débrayages actifs sur d'autres postes que celui qui génère la page.
- Toute correction automatique des incohérences (supprimer une branche, lever un débrayage) : la page signale, l'utilisateur agit.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
