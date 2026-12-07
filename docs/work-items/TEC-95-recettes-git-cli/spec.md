---
id: TEC-95
type: TEC
title: Sortir les recettes git des skills vers la CLI
status: draft
tdd: yes
branch: tec/TEC-95-recettes-git-cli
created_at: 2026-12-07
signed_by:
signed_at:
rel_parent: EPIC-61
rel_depends_on: FEAT-74
---

# TEC-95 Sortir les recettes git des skills vers la CLI

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Une commande dédiée de la CLI (par exemple `atelier new-tests --json`) calcule le point de départ du dernier gel des tests, son origine et la liste des tests nouveaux depuis ce point ; `write-tests` transmet au relecteur de tests ce que rend la commande au lieu de le déduire de git. Le chantier propose aussi un nouvel ADR qui ferme la faille de l'ADR 0002, et dresse l'inventaire complet des recettes git des skills et des agents, entrée de TEC-96 qui traitera les autres.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
- **La faille de l'ADR 0002.** L'ADR veut que toute règle qui calcule un état soit tenue par la CLI, mais laisse aux skills « l'enchaînement des commandes git ». Par là, plusieurs skills déduisent elles-mêmes de git un remote, une base, une branche, une liste de fichiers : des règles écrites en prose, qu'aucun test n'exécute.
- **Une revue de prose ne converge pas.** Une recette git en prose ne s'éprouve qu'en la relisant : FEAT-74 a enchaîné RD18, puis RD23 à RD29 sur la seule recette de la liste des tests nouveaux de `write-tests` (point de départ, filtre des fichiers, renommages, fichiers non suivis), sans pouvoir l'exécuter. La vraie correction, `workItem.testsStart` calculé par la CLI, a été reportée (`decisions.md` de FEAT-74, RD18 et RD25).
- **Échéance.** Les lots d'EPIC-55 et d'EPIC-68 (autopilote, modes light et minimal) s'appuieront sur la liste des tests nouveaux transmise au relecteur de tests sans relecture humaine : elle doit être calculée et testée avant eux. D'où un chantier court, séparé des autres recettes (chantier suivant, qui dépend de celui-ci).

Si on ne fait rien : un agent en autopilote fait relire au relecteur de tests une liste fausse sans que personne ne la vérifie, et chaque nouvelle recette rouvre le même cycle de revues.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
Le chantier attend la fusion de FEAT-74 sur `main`, qui modifie `skills/write-tests/SKILL.md`, puis la fusion de `main` dans sa branche. EPIC-61 n'a pas de branche d'intégration : le chantier part de `main` et y est fusionné directement, sa base de revue est `main`.

- **Point de départ et tests nouveaux** : une commande dédiée (par exemple `atelier new-tests --json`) rend le point de départ, son origine (réouverture en cours, `slice_base`, merge-base) et la liste des tests nouveaux depuis ce point. Le `workItem.testsStart` envisagé par RD18 de FEAT-74 devient un champ de cette commande ; `atelier status --json` et le bandeau ne changent pas. La commande remplace, dans `skills/write-tests/SKILL.md`, la puce « liste des seuls tests écrits depuis le dernier gel » (définition, point de départ, recette, transmission) : la skill transmet ce qu'elle rend.
- **Noms de test** : JS seulement (ADR 0011) : déclarations `describe`, `it` et `test` de `node:test` (avec `.only`, `.skip`, `.todo`) à nom littéral ; le nom d'un test est son chemin complet `describe > it`. Une seule implémentation : la fonction de lecture des noms rejoint `lib/`, et `test/architecture.test.mjs` l'importe au lieu de garder sa propre `testNames`. Un fichier de test modifié ou non suivi qui contient une déclaration illisible (nom non littéral, langage non reconnu) part en entier dans une liste « à relire en entier », transmise au relecteur avec la liste des tests nouveaux.
- **Limites de RD25 (FEAT-74)** : un test nouveau homonyme d'un test existant et les noms générés (`test.each`, boucles) mettent leur fichier dans la liste « à relire en entier » ; un test figé renommé, compté nouveau, est consigné comme écart connu dans `decisions.md` (il échoue du côté sûr : une relecture de trop).
- **Nouvel ADR**, au statut « proposée », qui remplace la 2e puce de la Décision de l'ADR 0002 dans l'esprit de « une skill enchaîne des commandes git avec des valeurs que la CLI lui donne ; elle ne les déduit jamais elle-même de git », cite TEC-95, et nomme les recettes inventoriées non traitées ici comme écarts connus renvoyés à TEC-96. L'ADR 0002 reçoit seulement la mention de son remplacement partiel, selon la règle du site (un ADR ne se modifie pas, un nouveau le remplace). Son numéro s'attribue à l'écriture, après vérification des branches. Seul l'utilisateur l'accepte (ADR 0013).
- **Déduire une valeur de git** : choisir, à partir d'une sortie de git, une valeur (ref, hash, remote, branche, liste de fichiers ou de tests, nombre) qui conditionne une commande ou une décision suivante. Afficher une sortie de git à l'utilisateur, ou lancer une commande git qui agit, n'en est pas.
- **Inventaire** des recettes git et des règles de choix (« sinon », « à défaut », replis) de `plugins/atelier/skills/*/SKILL.md` et `plugins/atelier/agents/*.md`, livré dans `decisions.md` : chaque entrée dit le fichier et la ligne, la valeur déduite, le code qui la calcule déjà s'il existe, et son sort (traitée ici, laissée au chantier suivant, ou laissée en prose avec la raison). Relevé de départ, issu d'un grep, non exhaustif : choix du remote et forme du push (`new` §7, `use` §3, `follow-ups`), branche par défaut (`use` §3), base de la revue (`review` §2), EPIC à branche d'intégration ouverts (`new` §3), spec commitée seulement si le diff ne touche que `branch:` (`use` §2), mesures du reviewer (`agents/reviewer.md` : tailles à la base et dans `HEAD`, fusions de la branche par défaut).

**Hors périmètre**
- Les autres recettes de l'inventaire : TEC-96 (doublons prose / code et mesures du reviewer).
- Ce qui demande un jugement reste en prose : traitement des points de revue, questions et accords de l'utilisateur.
- Les commandes git qui agissent (commit, push, fetch, switch, merge) restent lancées par les skills.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
- La liste transmise au relecteur de tests peut différer de celle que donnait la recette en prose, là où la CLI tranche autrement une limite de RD25 : chaque écart est consigné dans `decisions.md`.
- La CLI gagne une commande : la page de référence du site (`site/reference/commandes.md`) la documente.
- Tant que le nouvel ADR n'est pas accepté, la faille reste écrite dans l'ADR 0002 : TEC-96 s'appuie sur l'ADR proposé.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
- AC-1 : Étant donné un chantier dont la spec porte une réouverture des tests (« gel quitté : <hash> ») non suivie d'un regel, quand on lance la commande dédiée, alors le point de départ qu'elle rend est ce hash, avec son origine ; sans réouverture en cours, c'est `slice_base` ; sans `slice_base`, le merge-base de `HEAD` avec la base de la revue ; et la commande sort en erreur (code non nul), avec un motif distinct lisible par la skill, quand ce point ne peut pas être établi : branche par défaut introuvable, branche d'intégration divergée de son remote ou absente, point de départ qui n'est plus un ancêtre de `HEAD` (rebase) ou introuvable. `atelier status --json` et `atelier status --band` rendent la même sortie qu'avant le chantier.
- AC-2 : Étant donné un point de départ et des fichiers de test suivis ou non suivis, quand la CLI liste les tests nouveaux depuis ce point, alors elle rend exactement les tests dont aucun test du même nom (chemin complet `describe > it`, étiquette `[<ID> AC-x]` mise à part) n'existe dans un fichier de test au point de départ : un test étiqueté, déplacé d'un fichier à un autre ou dont le fichier est renommé ou scindé n'y est pas ; un test existant modifié n'y est pas ; un test ajouté dans un fichier non suivi y est ; la comparaison se fait avec l'arbre de travail, si bien qu'un test ajouté, non commité, dans un fichier suivi y est ; chaque entrée donne le fichier (chemin relatif à `codeRoot`) et le nom du test tel qu'il est écrit ; une liste vide se distingue d'un calcul impossible, qui sort en erreur (code non nul) avec son motif ; un fichier qui contient une déclaration illisible (nom non littéral, langage non reconnu), un test homonyme d'un test existant ou un nom généré figure en entier dans la liste « à relire en entier », jamais absent en silence ; un test figé renommé, compté nouveau, est un écart connu consigné dans `decisions.md` ; et `test/architecture.test.mjs` lit les noms de test par la fonction de `lib/`, sans copie locale.
- AC-3 : Étant donné `skills/write-tests/SKILL.md` à la fin du chantier, quand on le lit, alors les listes transmises au relecteur de tests (tests nouveaux, fichiers à relire en entier) sont celles que rend la commande dédiée, et la skill ne contient plus ni le point de départ, ni la recette git, ni la règle du nom ; si la commande sort en erreur, la skill s'arrête, cite le motif, et ne lance ni le relecteur ni le gel. Vérifié par la revue du chantier.
- AC-4 : Étant donné les ADR à la fin du chantier, quand on les lit, alors un nouvel ADR au statut « proposée » remplace la 2e puce de la Décision de l'ADR 0002 : une skill (ou un agent) enchaîne des commandes git avec des valeurs que la CLI lui donne et ne les déduit jamais elle-même de git ; il cite TEC-95 et nomme comme écarts connus, renvoyés à TEC-96, les recettes inventoriées non traitées ; l'ADR 0002 ne reçoit que la mention de son remplacement partiel ; l'acceptation reste à l'utilisateur. Vérifié par la revue du chantier.
- AC-5 : Étant donné l'inventaire de `decisions.md`, quand on le compare au résultat d'un `grep` des commandes git (`git `) et des règles de choix et des replis (« sinon », « à défaut », « faute de ») dans `plugins/atelier/skills/*/SKILL.md` et `plugins/atelier/agents/*.md` au commit de l'inventaire, alors chaque occurrence qui déduit une valeur de git y figure, avec son sort ; vérifié par la revue du chantier.
- AC-6 : **Revue renforcée, prose contre code.** Étant donné la recette de `write-tests` remplacée par la CLI, quand la revue du chantier a lieu, alors `review.md` contient une comparaison, règle par règle, de la prose supprimée et du code qui la remplace, où chaque cas, chaque « sinon » et chaque repli de la prose a soit son équivalent dans le code et le nom du test qui le couvre, soit un renvoi à l'entrée de `decisions.md` qui consigne l'écart décidé ; aucune règle sans l'un ou l'autre. Vérifié par la revue et par la relecture de `review.md` avant `set-reviewed`.
- AC-7 : Étant donné `site/reference/commandes.md` à la fin du chantier, quand on le lit, alors il documente la commande dédiée (point de départ, origine, tests nouveaux, fichiers à relire en entier, erreurs) ; vérifié par la revue du chantier.
- AC-8 : Étant donné le chantier terminé, quand on lance `npm test`, alors la suite passe (CI verte sous Linux et Windows, Node 22 et 24).

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
`git revert` des commits du chantier : la recette en prose revient dans `write-tests`. Une nouvelle version du plugin (`version:patch`) est publiée après le revert pour que Claude Code la récupère.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
