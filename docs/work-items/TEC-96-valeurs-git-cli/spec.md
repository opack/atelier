---
id: TEC-96
type: TEC
title: Valeurs git des skills et du reviewer rendues par la CLI
status: done
branch: tec/TEC-96-valeurs-git-cli
created_at: 2026-12-07
signed_by: Opack
signed_at: 2026-12-09
rel_parent: EPIC-61
rel_origin: TEC-95/F1, TEC-95/F2, TEC-95/F4
rel_depends_on: TEC-95
slice_tdd: 
tests_commit: 
slice: work-item
slice_base: 32d98ae81448464705357110b57e7decb9b038e3
last_slice: 6
reviewed_commit: d01d79ae8379cdcb3cd831d7b009242c3b8af5ee
done_at: 2026-12-10
---

# TEC-96 Valeurs git des skills et du reviewer rendues par la CLI

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Les valeurs que les skills et le reviewer déduisent encore de git (remote, branche par défaut, base de la revue, EPIC à branche d'intégration ouverts, état du dépôt, nature d'un diff de spec, mesures de taille et de fusions) sont rendues par la CLI ; la prose qui les recalcule est remplacée par l'appel à la commande. Entrée : l'inventaire livré par TEC-95 (`decisions.md` de TEC-95, entrée « inventaire des recettes git »), suites TEC-95/F1 à F4.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
- **Deux sources de vérité.** Plusieurs puces recalculent en prose ce que la CLI calcule déjà. Elles peuvent diverger, et divergent déjà :
  - remote : la prose prend le remote suivi, sinon `origin`, sinon le seul remote (`pushRemote()`, `lib/commit-docs.mjs`, suit la même règle), quand `integrationRefs` (`lib/cli/integration.mjs`) lit toujours `origin` ;
  - branche par défaut : la prose prend `git symbolic-ref --short refs/remotes/<remote>/HEAD`, sinon `main`, puis `master` s'ils existent sur le remote, quand `defaultBaseRef` (`lib/cli/identifiers.mjs`) essaie aussi `main` et `master` en local.
- **L'ADR 0026** (qui remplace l'ADR 0002) veut qu'une skill ou un agent enchaîne des commandes git avec des valeurs que la CLI lui donne, sans les déduire lui-même de git. TEC-95 a inventorié les recettes qui l'enfreignent et en a laissé 24 à ce chantier (suites TEC-95/F1 à F4). La suite TEC-51/F2 vise le même écart ; partagée avec TEC-102 (refus d'une branche d'intégration divergée), elle est fermée par EPIC-61, pas par ce chantier.
- **Le reviewer mesure à la main** : tailles des fichiers à la base et dans `HEAD` en suivant les renommages, fusions de la branche par défaut repérées par `git merge-base --is-ancestor <commit>^2`. Une erreur de recette y fausse la revue sans que rien ne le signale.

Si on ne fait rien : une skill et une commande donnent deux réponses différentes à la même question (quelle base, quel remote), et l'erreur n'apparaît qu'à l'usage, sur un dépôt sans `origin` ou sans `origin/HEAD`.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
Toutes les entrées de l'inventaire de TEC-95 dont le sort est « TEC-96 », sauf la recette de `skills/amend/SKILL.md` (spec sans changement non commité), que la spec d'EPIC-61 donne à TEC-102. Les lignes citées sont celles de l'inventaire, au commit de TEC-95 :

- **Remotes (F1)** : remote du fetch et du push et forme du push (`new` l. 39-40, 126, 129-130 ; `use` l. 41, 43-44 ; `follow-ups` l. 62) ; dépôt avec ou sans remote, donc fetch ou non (`list` l. 14 ; `follow-ups` l. 18) ; remote du projet exploitable (`init` l. 90).
- **Branches et bases (F2)** : EPIC à branche d'intégration ouverts et point de départ d'un chantier (`new` l. 42, 48) ; branche par défaut (`use` l. 42) ; base de la revue (`review` l. 34) ; branches de clôture : branche d'un EPIC réutilisée ou créée, branche par défaut à fusionner, base à fusionner dans un SPIKE (`close` l. 23, 25, 28).
- **État du dépôt (F3, sauf `amend`)** : spec différente de `HEAD` et diff limité à `branch:` (`use` l. 27, 29) ; travail commité et dernier commit poussé (`review` l. 27, 28) ; configuration du compagnon modifiée ou nouvelle (`init` l. 83).
- **Mesures du reviewer (F4)** : `agents/reviewer.md` l. 28 et 50.
- `plan` : aucune entrée (la skill lit `baseBranch` de la CLI), malgré sa mention dans le plan d'EPIC-61.

Ce que demandent ces entrées :
- **Relevé des divergences, en premier** : pour chaque doublon, les divergences actuelles entre la prose et le code (cas, ordre des replis, valeurs par défaut), consignées dans `decisions.md` avec la règle retenue, avant tout changement de code.
- **Doublons prose / code** :
  - choix du remote et forme du push : `skills/new/SKILL.md` §7, `skills/use/SKILL.md` §3, `skills/follow-ups/SKILL.md` (revert d'une fermeture en compagnon) ; code : `pushRemote()` ;
  - branche par défaut : `skills/use/SKILL.md` §3 ; code : `defaultBranchOf()` (`lib/cli/integration.mjs`), `defaultBranchName()` et `defaultBaseRef()` (`lib/cli/identifiers.mjs`) ;
  - base de la revue (merge-base avec `baseBranch`, la plus avancée de la branche d'intégration locale ou distante) : `skills/review/SKILL.md` §2 ; code : `baseRefOf()` et le calcul de base de `check-commits` ;
  - EPIC à branche d'intégration ouverts (`git branch -a`, puis `git show` de chaque spec) : `skills/new/SKILL.md` §3 ; code : l'index des chantiers sur toutes les branches (`lib/cli/relations.mjs`) ;
  - spec commitée seulement si son diff ne touche que `branch:` : `skills/use/SKILL.md` §2 ;
  - remote du projet exploitable (ni aucun, ni seulement des chemins locaux) : `skills/init/SKILL.md` ; code : `repositoryKeys` (`lib/cli/companion.mjs`), qui refuse déjà « aucun remote exploitable ».
- **Mesures du reviewer** (`agents/reviewer.md`) : taille des fichiers touchés à la base et dans `HEAD`, renommages suivis ; fusions de la branche par défaut dans une branche d'intégration. Fournies par la CLI, l'agent lit le résultat.
- Chaque puce est remplacée par l'appel à la commande qui rend la valeur ; une valeur que la CLI ne rend pas encore est ajoutée à une commande existante ou nouvelle.
- **Règle du remote** : une seule règle, tenue par la CLI, pour le fetch, le push et la lecture d'une branche d'intégration, de la branche par défaut ou de la branche de référence, y compris le cas sans issue (plusieurs remotes, aucun suivi, pas d'`origin`), tranché dans le relevé (AC-1). Plus aucun `origin` en dur dans `lib/` hors de la fonction qui porte la règle (si la règle retient `origin` comme repli), dont, sur l'arbre au démarrage du chantier :
  - `REMOTE` et ses lecteurs : `integrationRefs` et `baseRefOf` (`lib/cli/integration.mjs`), `lib/cli/ready.mjs` (`list --ready` lit `origin/<branche>`) ;
  - `BASE_REF_CANDIDATES`, `defaultBranchName`, `defaultBaseRef` et `referenceBranchRef` (`lib/cli/identifiers.mjs`) : `origin/HEAD`, `origin/main`, `origin/master`, retrait du préfixe `origin/` ;
  - le message de `integrationAction` (`lib/integration.mjs`, `git merge --no-edit origin/<branche>`) et celui de la branche de référence introuvable (`lib/cli/ready.mjs`).
- **ADR de la règle du remote** : la règle s'impose aux chantiers suivants (TEC-102 et TEC-105 s'en servent) ; elle fait l'objet d'un ADR proposé dans `adr/` du chantier, avec la ligne `- Portée : projet, ADR NNNN` dans `decisions.md`.

**Hors périmètre**
- Ce qui demande un jugement reste en prose : traitement des points de revue, questions et accords de l'utilisateur, conventions de branche et de commit proposées par `/atelier:init` (l. 41, 95 de l'inventaire, laissées en prose par TEC-95).
- La recette de `/atelier:amend` (TEC-102) et celle de `/atelier:sign` (TEC-101). TEC-95/F3 n'est donc pas citée ici : TEC-102 la cite, après ce chantier.
- Les commandes git qui agissent (commit, push, fetch, switch, merge) restent lancées par les skills, avec les valeurs rendues par la CLI.
- Les autres suites de TEC-51 portées par EPIC-61 (préalables refusés par les commandes, signature, version du plugin).

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
- Là où prose et code divergent, la règle retenue change le comportement d'une skill ou d'une commande (remote choisi, branche par défaut reconnue, base de la revue) : un dépôt sans `origin`, ou dont `origin/HEAD` manque, peut voir une réponse différente. Chaque changement est consigné dans `decisions.md`.
- Les chantiers ouverts qui modifient `new`, `use`, `review`, `close`, `list`, `follow-ups`, `init` ou `agents/reviewer.md` devront être fusionnés avant, ou repris après ; TEC-105 (EPIC-61 lot 7) touche aussi `init` et suit la règle du remote de ce chantier.
- Site, dans la même PR : la page de référence des commandes (`site/reference/commandes.md`) pour les commandes et champs JSON ajoutés, et les pages qui décrivent une règle changée par le relevé (au moins `site/projet/compagnon.md`, remote du push, et `site/cycle/cloture.md`, base du SPIKE) ; vérifié en revue.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné le chantier démarré, quand on lit `decisions.md`, alors sa première entrée datée relève, pour chaque doublon du périmètre, les divergences entre la prose et le code (cas, ordre des replis, valeurs par défaut), dont celles de `integrationRefs` (toujours `origin`) et de `defaultBaseRef` (`main` et `master` en local), et la règle retenue pour chacune ; elle est commitée avant le premier commit de code.
- AC-2 : Étant donné un dépôt dont le remote suivi n'est pas `origin`, ou sans `origin` avec un seul remote, quand une commande lit une branche d'intégration, la branche par défaut ou la branche de référence, alors elle utilise le remote retenu par la règle consignée en AC-1 ; un test par commande qui lit un remote (au moins `list --ready`, `check-commits`, `set-reviewed`, `close-check` et les commandes ajoutées par ce chantier), et plus aucun `origin` en dur dans `lib/` hors de la fonction de la règle (vérifié en revue par un `grep`).
- AC-3 : Étant donné chaque entrée de l'inventaire de TEC-95 laissée à ce chantier, quand on relit la skill ou l'agent à la fin du chantier, alors il appelle la commande qui rend la valeur et ne la déduit plus de git, ou la laisse en prose avec une raison consignée dans `decisions.md` (une valeur mêlée à une question ou un accord de l'utilisateur) ; vérifié par la revue du chantier, entrée par entrée.
- AC-4 : Étant donné `agents/reviewer.md` à la fin du chantier, quand le reviewer mesure la taille des fichiers touchés et repère les fusions de la branche par défaut, alors il lit ces valeurs dans une sortie de la CLI, couverte par des tests (fichier renommé, ajouté, supprimé ; fusion de la branche par défaut ; fusion d'un enfant).
- AC-5 : **Revue renforcée, prose contre code.** Étant donné chaque règle déplacée de la prose vers la CLI par ce chantier, quand la revue qui la couvre a lieu, alors `review.md` contient une comparaison, règle par règle, de la prose supprimée et du code qui la remplace, où chaque cas, chaque « sinon » et chaque repli de la prose a soit son équivalent dans le code et le nom du test qui le couvre, soit un renvoi à l'entrée de `decisions.md` qui consigne l'écart décidé ; aucune règle sans l'un ou l'autre. Vérifié par la revue et par la relecture de `review.md` avant `set-reviewed`.
- AC-6 : Étant donné le chantier terminé, quand on lance `npm test`, alors la suite passe (CI verte sous Linux et Windows, Node 22 et 24).
- AC-7 : Étant donné le chantier prêt à clore, quand on lance `atelier adr list`, alors l'ADR de la règle du remote y figure, accepté par l'utilisateur via `/atelier:adr`.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
`git revert` des commits du chantier : la prose des skills et de l'agent revient avec eux. Une nouvelle version du plugin (`version:patch`) est publiée après le revert pour que Claude Code la récupère.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-09 : TDD de la tranche 1 : activé : fusion des tranches 1 et 2 (choix Didier) : la tranche 1 code la règle du remote
- 2026-12-09 : tests rouverts (gel quitté : e751a2f) : OD1 et OD2 (surapprentissage, tranche 1) : refus de follow-ups close sur branche par défaut inconnue, refus d'une branche d'intégration sans remote choisi
- 2026-12-09 : tests regelés : 54bb9ec
- 2026-12-09 : tests rouverts (gel quitté : 54bb9ec) : revue 3 de la tranche 1 : RD13 (refus sans choix de remote, conseil par contexte), RD14 (motif remote-unchosen de new-tests), RD16 (repli sans <R>/HEAD testé)
- 2026-12-09 : tests regelés : cf83737
- 2026-12-09 : tests rouverts (gel quitté : 0c746b5acb8c2baf9561e911c96b72ac2a5c7a59) : tranche 2 : OD5 (retrait de pushRemote, test figé de commit-docs), RD17 (conseil git branch --track sans branche locale) et RD18 (conseil avec une branche nommée), reportés de la tranche 1
- 2026-12-09 : tests regelés : 6b2845c
- 2026-12-10 : tests rouverts (gel quitté : 6895f449228a83ad6a70d4f472d77bea33454bc7) : RD24 de la revue de la tranche 3 : docs.test.mjs (FEAT-21 AC-12) exige atelier base --json au lieu de la forme sans --json, retirée de la CLI
- 2026-12-10 : tests regelés : 830bca8
- 2026-12-10 : tests rouverts (gel quitté : 830bca8) : RD24 : 5 tests figés (FEAT-21 AC-4, TEC-96 AC-2) appellent atelier base sans --json, forme retirée ; passés en --json
- 2026-12-10 : tests regelés : 1e3c512
- 2026-12-10 : tests rouverts (gel quitté : e01bc3d) : fixture ajout/suppression lue comme renommage par git (accord Didier), tests d'OD28, OD29 et OD30
- 2026-12-10 : tests regelés : 995cc33
- 2026-12-10 : tests rouverts (gel quitté : 995cc33) : RD33 (revue 1 de la tranche 5) : uncommittedCode de repo-state doit suivre la règle de set-reviewed (.claude/** compte comme code), sauf settings.local.json en compagnon
- 2026-12-10 : tests regelés : 179519c
- 2027-01-01 : `tdd: yes` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
