---
id: TEC-95
type: TEC
title: Sortir les recettes git des skills vers la CLI
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
branch: tec/TEC-95-recettes-git-cli
created_at: 2026-12-07
signed_by:
signed_at:
---

# TEC-95 Sortir les recettes git des skills vers la CLI

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Toute valeur qu'une skill ou un agent déduit aujourd'hui de git (remote, branche par défaut, base, liste de fichiers ou de tests, mesures de taille, fusions) est calculée par une commande de la CLI, testée ; la skill ou l'agent appelle la commande et enchaîne ses commandes git avec les valeurs rendues. L'ADR 0002 est amendé pour fermer la faille qui l'a permis.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
- **La faille de l'ADR 0002.** L'ADR veut que toute règle qui calcule un état soit tenue par la CLI, mais laisse aux skills « l'enchaînement des commandes git ». Par là, plusieurs skills déduisent elles-mêmes de git un remote, une base, une branche, une liste de fichiers : des règles, écrites en prose, jamais exécutées par un test.
- **Une revue de prose ne converge pas.** Une recette git en prose ne s'éprouve qu'en la relisant : FEAT-74 a enchaîné RD18, puis RD23 à RD29 sur la seule recette de la liste des tests nouveaux de `write-tests` (point de départ, filtre des fichiers, renommages, fichiers non suivis), sans pouvoir l'exécuter. La vraie correction, `workItem.testsStart` calculé par la CLI, a été reportée (`decisions.md` de FEAT-74, RD18 et RD25).
- **Deux sources de vérité.** Certaines puces recalculent en prose ce que la CLI calcule déjà (remote de push, branche par défaut, base de la revue, EPIC à branche d'intégration ouverts). Elles peuvent diverger, et divergent déjà : par exemple, la prose choisit le remote suivi, sinon `origin`, sinon le seul remote, quand `integrationRefs` (`lib/cli/integration.mjs`) lit toujours `origin` ; la prose cherche la branche par défaut par `symbolic-ref`, puis `main`, puis `master` sur le remote, quand `defaultBaseRef` (`lib/cli/identifiers.mjs`) essaie aussi `main` et `master` en local.
- **Échéance.** EPIC-55 et EPIC-68 (autopilote, modes light et minimal) s'appuieront sur la liste des tests nouveaux transmise au relecteur de tests sans relecture humaine : cette liste doit être calculée et testée avant.

Si on ne fait rien : chaque nouvelle recette rouvre le même cycle de revues sans fin, et un agent en autopilote agit sur une valeur fausse sans que personne ne la relise.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
Trois tranches, dans cet ordre.

**Tranche 1 : tests nouveaux depuis le dernier gel, amendement de l'ADR, inventaire** (avant les lots d'EPIC-55 et d'EPIC-68 qui s'appuient sur cette liste ; après la fusion de FEAT-74, qui modifie `write-tests/SKILL.md`)
- `workItem.testsStart` dans `atelier status --json` : le point de départ du dernier gel (hash « gel quitté : » de la dernière réouverture si aucun regel ne la suit, sinon `slice_base`, sinon le merge-base avec la base de la revue), et la liste des tests nouveaux depuis ce point, calculés par la CLI (commande ou champ, forme décidée au plan). Ils remplacent la puce « liste des seuls tests écrits depuis le dernier gel » de `skills/write-tests/SKILL.md` (définition, point de départ, recette, transmission) : la skill transmet ce que rend la CLI.
- La CLI reprend les limites relevées par RD25 de FEAT-74 (test figé renommé compté nouveau, test nouveau homonyme d'un test existant compté figé, noms générés) : chacune est traitée dans le code ou consignée comme écart décidé.
- Amendement de l'ADR 0002 qui ferme la faille, dans l'esprit de : « une skill enchaîne des commandes git avec des valeurs que la CLI lui donne ; elle ne les déduit jamais elle-même de git ».
- Inventaire complet des recettes git et des règles de choix (« sinon », replis) de `plugins/atelier/skills/*/SKILL.md` et `plugins/atelier/agents/*.md`, versé dans `plan.md` ou `decisions.md` : chaque entrée dit le fichier et la ligne, la valeur déduite, le code qui la calcule déjà s'il existe, et la tranche qui la traite (ou la raison de la laisser en prose). Le relevé de départ ci-dessous vient d'un grep sur les commandes git et les « sinon » : il n'est pas exhaustif.

**Tranche 2 : doublons prose / code**
- Première tâche : relever les divergences actuelles entre chaque puce et le code qui calcule la même valeur, et les consigner dans `decisions.md` avec la règle retenue.
- Relevé de départ :
  - choix du remote et forme du push : `skills/new/SKILL.md` §7, `skills/use/SKILL.md` §3, `skills/follow-ups/SKILL.md` (revert d'une fermeture en compagnon) ; code : `pushRemote()` (`lib/commit-docs.mjs`) ;
  - branche par défaut (`symbolic-ref`, sinon `main`, sinon `master`) : `skills/use/SKILL.md` §3 ; code : `defaultBranchOf()` (`lib/cli/integration.mjs`), `defaultBranchName()` et `defaultBaseRef()` (`lib/cli/identifiers.mjs`) ;
  - base de la revue (merge-base avec `baseBranch`, la plus avancée de la branche d'intégration locale ou distante) : `skills/review/SKILL.md` §2 ; code : `baseRefOf()` (`lib/cli/integration.mjs`) et le calcul de base de `check-commits` ;
  - EPIC à branche d'intégration ouverts (`git branch -a`, puis `git show` de chaque spec) : `skills/new/SKILL.md` §3 ; code : l'index des chantiers sur toutes les branches (`lib/cli/relations.mjs`) ;
  - spec commitée seulement si le diff ne touche que `branch:` : `skills/use/SKILL.md` §2.
- Chaque puce est remplacée par l'appel à la commande qui rend la valeur ; une valeur que la CLI ne rend pas encore est ajoutée à une commande existante ou nouvelle.

**Tranche 3 : mesures du reviewer**
- `agents/reviewer.md` : taille des fichiers touchés à la base et dans `HEAD` en suivant les renommages, repérage des fusions de la branche par défaut (`git merge-base --is-ancestor <commit>^2 <branche par défaut>`) : fournis par la CLI, l'agent lit le résultat.

**Hors périmètre**
- Ce qui demande un jugement reste en prose : traitement des points de revue, questions et accords de l'utilisateur, choix entre des options présentées.
- Les commandes git qui agissent (commit, push, fetch, switch, merge) restent lancées par les skills : seules les valeurs qu'elles reçoivent viennent de la CLI.
- Les règles que la CLI ne calcule pas encore et qui ne relèvent pas de git (étape suivante, préalables d'une commande) : suites de TEC-51 portées par EPIC-61.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
- Là où prose et code divergent aujourd'hui, la règle retenue change le comportement d'une skill (remote choisi, branche par défaut reconnue, base de la revue) : un dépôt sans `origin`, ou dont `origin/HEAD` manque, peut voir une réponse différente. Chaque changement est consigné dans `decisions.md`.
- Les chantiers ouverts qui modifient les mêmes skills (FEAT-74 sur `write-tests`, les enfants d'EPIC-61 sur `new`, `review`, `use`) devront être fusionnés avant la tranche concernée, ou rebasés sur elle.
- La CLI gagne des commandes ou des champs JSON : leur contrat est documenté dans la page de référence du site si elle les liste.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné un chantier dont la spec porte une réouverture des tests (« gel quitté : <hash> ») non suivie d'un regel, quand on lit `atelier status --json`, alors `workItem.testsStart` vaut ce hash ; sans réouverture en cours, il vaut `slice_base` ; sans `slice_base`, le merge-base de `HEAD` avec la base de la revue ; et, si cette base est inconnue (branche par défaut introuvable), il est nul avec un motif lisible par la skill.
- AC-2 : Étant donné un point de départ et des fichiers de test suivis ou non suivis, quand la CLI liste les tests nouveaux depuis ce point, alors elle rend exactement les tests dont aucun test du même nom (étiquette `[<ID> AC-x]` mise à part) n'existe dans un fichier de test au point de départ : un test étiqueté, déplacé d'un fichier à un autre ou dont le fichier est renommé ou scindé n'y est pas ; un test existant modifié n'y est pas ; un test ajouté dans un fichier non suivi y est ; et chaque limite de RD25 (FEAT-74) est couverte par un test ou consignée comme écart dans `decisions.md`.
- AC-3 : Étant donné `skills/write-tests/SKILL.md` après la tranche 1, quand on le lit, alors la liste transmise au relecteur de tests est celle que rend la CLI, et la skill ne contient plus ni le point de départ, ni la recette git, ni la règle du nom.
- AC-4 : Étant donné l'ADR 0002 après la tranche 1, quand on le lit, alors il dit qu'une skill (ou un agent) enchaîne des commandes git avec des valeurs que la CLI lui donne et ne les déduit jamais elle-même de git, et cite TEC-95 comme origine de l'amendement.
- AC-5 : Étant donné l'inventaire versé à la tranche 1, quand on le compare au résultat d'un `grep` des commandes git (`git `) et des règles de choix (« sinon », « à défaut ») dans `plugins/atelier/skills/*/SKILL.md` et `plugins/atelier/agents/*.md` au commit de l'inventaire, alors chaque occurrence qui déduit une valeur de git y figure, avec sa tranche ou la raison de la laisser en prose ; vérifié par la revue du chantier.
- AC-6 : Étant donné la tranche 2, quand elle commence, alors sa première entrée dans `decisions.md` relève, pour chaque doublon de l'inventaire, les divergences entre la prose et le code (cas, ordre des replis, valeurs par défaut) et la règle retenue pour chacune.
- AC-7 : Étant donné les skills et agents à la fin du chantier, quand on relit chaque entrée de l'inventaire marquée tranche 1, 2 ou 3, alors la skill ou l'agent appelle la commande qui rend la valeur et ne la déduit plus de git ; vérifié par la revue du chantier, entrée par entrée.
- AC-8 : Étant donné `agents/reviewer.md` après la tranche 3, quand le reviewer mesure la taille des fichiers touchés (à la base et dans `HEAD`, renommages suivis) et repère les fusions de la branche par défaut, alors il lit ces valeurs dans une sortie de la CLI, couverte par des tests (fichier renommé, fichier ajouté, fichier supprimé, fusion de la branche par défaut, fusion d'un enfant).
- AC-9 : **Revue renforcée, prose contre code.** Étant donné chaque règle déplacée de la prose vers la CLI par ce chantier, quand la revue de la tranche qui la déplace a lieu, alors `review.md` contient pour cette règle une comparaison, règle par règle, de la prose supprimée et du code qui la remplace, où chaque cas, chaque « sinon » et chaque repli de la prose a soit son équivalent dans le code et le nom du test qui le couvre, soit un renvoi à l'entrée de `decisions.md` qui consigne l'écart décidé ; aucune règle sans l'un ou l'autre. Vérifié par la revue et par la relecture de `review.md` avant `set-reviewed`.
- AC-10 : Étant donné le chantier terminé, quand on lance `npm test`, alors la suite passe (CI verte sous Linux et Windows, Node 22 et 24).

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
Chaque tranche se défait par `git revert` de ses commits : la prose des skills revient avec elle. Une nouvelle version du plugin (`version:patch`) est publiée après le revert pour que Claude Code la récupère.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
