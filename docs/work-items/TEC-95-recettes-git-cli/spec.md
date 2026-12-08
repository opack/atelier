---
id: TEC-95
type: TEC
title: Sortir les recettes git des skills vers la CLI
status: signed
tdd: yes
branch: tec/TEC-95-recettes-git-cli
created_at: 2026-12-07
signed_by: Opack
signed_at: 2026-12-07
rel_parent: EPIC-61
rel_depends_on: FEAT-74
slice_tdd: yes
tests_commit: 
slice: 2
slice_base: 199c9f798f63232874d7fe35ff699c3848255ddc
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
- **Noms de test** : JS seulement (ADR 0011), fichiers `.js`, `.mjs` et `.cjs` : déclarations `describe`, `it` et `test` de `node:test` (avec `.only`, `.skip`, `.todo`) ; le nom d'un test est son chemin complet `describe > it`. La lecture est lexicale : elle ignore les chaînes et les commentaires (une déclaration écrite dans une fixture n'est pas un test). Un nom en template avec `${}` est un nom généré ; la fonction rend aussi sa partie fixe, que lit `test/architecture.test.mjs`. Une seule implémentation : la fonction de lecture des noms rejoint `lib/`, et `test/architecture.test.mjs` l'importe au lieu de garder sa propre `testNames`. Un fichier de test modifié ou non suivi part en entier dans une liste « à relire en entier », transmise au relecteur avec la liste des tests nouveaux, quand il contient une déclaration illisible : nom non littéral ou généré, imbrication que la lecture n'établit pas, `t.test` à nom littéral ou `suite`, ou fichier dans un autre langage (autre extension). Limites connues, consignées dans `decisions.md` : `t.test` à nom non littéral, regex placée après la `)` d'une condition ou la `}` d'un bloc, nom de module calculé, test déclaré par un autre module ou une enveloppe.
- **Limites de RD25 (FEAT-74)** : les trois premiers cas mettent le fichier modifié ou non suivi dans « à relire en entier » ; le quatrième reste un écart connu :
  - **test déplacé sous un autre `describe`** : un chemin neuf dont le nom du `it` seul (étiquette retirée) existait au point de départ n'est pas compté nouveau ; son fichier est à relire en entier. Un test figé ne doit jamais être présenté comme nouveau : le relecteur pourrait le faire modifier sans décision de l'utilisateur ;
  - **test homonyme** : la CLI compte les déclarations par nom au point de départ et dans l'arbre de travail ; si le nombre d'un nom augmente, les fichiers modifiés ou non suivis qui le portent sont à relire en entier ;
  - **noms générés** (`test.each`, boucles, templates) : à relire en entier ;
  - **test figé renommé** (nom du `it` changé) : il passe pour nouveau ; écart connu consigné dans `decisions.md` avec sa conséquence réelle : le relecteur peut proposer de modifier un test figé comme une correction directe. Le gel ne le protège que s'il appartient à une tranche précédente.
- **Brief du relecteur de tests** (`agents/test-reviewer.md`) : il reçoit les deux listes ; pour un fichier « à relire en entier », il relit chaque test du point de vue des AC, et toute correction qui touche un test de ce fichier est une décision, jamais une correction directe.
- **Nouvel ADR**, au statut « proposée », qui remplace la seule phrase « Le déroulé (questions à l'utilisateur, recueil de ses accords, enchaînement des commandes git) reste dans les skills » de la 2e puce de la Décision de l'ADR 0002 (le reste de la puce, dont « la commande fait foi », demeure), dans l'esprit de « une skill ou un agent enchaîne des commandes git avec des valeurs que la CLI lui donne ; il ne les déduit jamais lui-même de git », cite TEC-95, et nomme les recettes inventoriées non traitées ici comme écarts connus renvoyés à TEC-96. L'ADR 0002 reçoit seulement la mention de son remplacement partiel, selon la règle du site (un ADR ne se modifie pas, un nouveau le remplace), dans la forme déjà employée par FEAT-74 pour l'ADR 0006 (« Portée modifiée par : <numéro> »). Son numéro s'attribue à l'écriture, après vérification des branches. Seul l'utilisateur l'accepte (ADR 0013).
- **Déduire une valeur de git** : choisir, à partir d'une sortie de git, une valeur (ref, hash, remote, branche, liste de fichiers ou de tests, nombre) qui conditionne une commande ou une décision suivante. Afficher une sortie de git à l'utilisateur, ou lancer une commande git qui agit, n'en est pas.
- **Inventaire** des recettes git et des règles de choix (« sinon », « à défaut », « faute de », replis) de `plugins/atelier/skills/*/SKILL.md` et `plugins/atelier/agents/*.md`, livré dans `decisions.md` : chaque entrée dit le fichier et la ligne, la valeur déduite, le code qui la calcule déjà s'il existe, et son sort (traitée ici, laissée au chantier suivant, ou laissée en prose avec la raison). Relevé de départ, issu d'un grep, non exhaustif : choix du remote et forme du push (`new` §7, `use` §3, `follow-ups`), branche par défaut (`use` §3), base de la revue (`review` §2), EPIC à branche d'intégration ouverts (`new` §3), spec commitée seulement si le diff ne touche que `branch:` (`use` §2), mesures du reviewer (`agents/reviewer.md` : tailles à la base et dans `HEAD`, fusions de la branche par défaut).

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
- AC-1 : Étant donné un chantier dont la spec porte une réouverture des tests (« gel quitté : <hash> ») non suivie d'un regel, quand on lance la commande dédiée, alors le point de départ qu'elle rend est ce hash, avec son origine ; sans réouverture en cours, c'est `slice_base` ; sans `slice_base`, le merge-base de `HEAD` avec la base de la revue ; et la commande sort en erreur (code non nul), avec un motif distinct lisible par la skill, quand ce point ne peut pas être établi : branche par défaut introuvable, branche d'intégration divergée de son remote ou absente, point de départ qui n'est plus un ancêtre de `HEAD` (rebase) ou introuvable. `atelier status --json` et `atelier status --band` rendent la même sortie qu'avant le chantier : leurs tests existants passent sans modification.
- AC-2 : Étant donné un point de départ et des fichiers de test suivis ou non suivis, quand la CLI liste les tests nouveaux depuis ce point, alors elle rend exactement les tests dont aucun test du même nom (chemin complet `describe > it`, étiquette `[<ID> AC-x]` mise à part) n'existe dans un fichier de test au point de départ : un test étiqueté, déplacé d'un fichier à un autre ou dont le fichier est renommé ou scindé n'y est pas, et, déplacé sous un `describe` d'un autre nom, il n'y est pas non plus mais son fichier est à relire en entier ; un test existant modifié n'y est pas ; un test ajouté dans un fichier non suivi y est ; la comparaison se fait avec l'arbre de travail, si bien qu'un test ajouté, non commité, dans un fichier suivi y est ; chaque entrée donne le fichier (chemin relatif à `codeRoot`) et le nom du test tel qu'il est écrit ; une liste vide se distingue d'un calcul impossible, qui sort en erreur (code non nul) avec son motif ; un fichier de test modifié ou non suivi qui contient une déclaration illisible (nom non littéral ou généré, imbrication non établie, `t.test` à nom littéral, `suite`, autre langage) ou un nom dont le nombre de déclarations augmente depuis le point de départ figure en entier dans la liste « à relire en entier », jamais absent en silence, et un fichier inchangé n'y figure jamais ; une déclaration écrite dans une chaîne ou un commentaire n'est pas un test ; un test figé renommé, compté nouveau, et les limites connues de la lecture du § 3 (Noms de test) sont des écarts connus consignés dans `decisions.md` ; et `test/architecture.test.mjs` lit les noms de test par la fonction de `lib/`, sans copie locale.
- AC-3 : Étant donné `skills/write-tests/SKILL.md` à la fin du chantier, quand on le lit, alors les listes transmises au relecteur de tests (tests nouveaux, fichiers à relire en entier) sont celles que rend la commande dédiée, et la skill ne contient plus ni le point de départ, ni la recette git, ni la règle du nom ; en `light` et `minimal` (seuls niveaux où la liste est établie), si la commande sort en erreur, la skill s'arrête, cite le motif, et ne lance ni le relecteur ni le gel ; en `full`, le parcours ne change pas. Vérifié par la revue du chantier.
- AC-4 : Étant donné les ADR à la fin du chantier, quand on les lit, alors un nouvel ADR au statut « proposée » remplace la phrase « Le déroulé (…) reste dans les skills » de la 2e puce de la Décision de l'ADR 0002, sans retirer le reste de la puce : une skill (ou un agent) enchaîne des commandes git avec des valeurs que la CLI lui donne et ne les déduit jamais elle-même de git ; il cite TEC-95 et nomme comme écarts connus, renvoyés à TEC-96, les recettes inventoriées non traitées ; l'ADR 0002 ne reçoit que la mention de son remplacement partiel (« Portée modifiée par : <numéro> ») ; l'acceptation reste à l'utilisateur. Vérifié par la revue du chantier.
- AC-5 : Étant donné l'inventaire de `decisions.md`, quand on le compare au résultat d'un `grep` des commandes git (`git `) et des règles de choix et des replis (« sinon », « à défaut », « faute de ») dans `plugins/atelier/skills/*/SKILL.md` et `plugins/atelier/agents/*.md` au commit de l'inventaire, alors chaque occurrence qui déduit une valeur de git y figure, avec son sort ; vérifié par la revue du chantier.
- AC-6 : **Revue renforcée, prose contre code.** Étant donné la recette de `write-tests` remplacée par la CLI, quand la revue du chantier a lieu, alors `review.md` contient une comparaison, règle par règle, de la prose supprimée et du code qui la remplace, où chaque cas, chaque « sinon » et chaque repli de la prose a soit son équivalent dans le code et le nom du test qui le couvre, soit un renvoi à l'entrée de `decisions.md` qui consigne l'écart décidé ; aucune règle sans l'un ou l'autre. Vérifié par la revue et par la relecture de `review.md` avant `set-reviewed`.
- AC-7 : Étant donné `agents/test-reviewer.md` à la fin du chantier, quand on le lit, alors il dit que, pour un fichier « à relire en entier », le relecteur relit chaque test du point de vue des AC et que toute correction touchant un test de ce fichier est une décision ; vérifié par la revue du chantier.
- AC-8 : Étant donné `site/reference/commandes.md` à la fin du chantier, quand on le lit, alors il documente la commande dédiée (point de départ, origine, tests nouveaux, fichiers à relire en entier, erreurs) ; vérifié par la revue du chantier.
- AC-9 : Étant donné le chantier terminé, quand on lance `npm test`, alors la suite passe (CI verte sous Linux et Windows, Node 22 et 24).

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
`git revert` des commits du chantier : la recette en prose revient dans `write-tests`. Une nouvelle version du plugin (`version:patch`) est publiée après le revert pour que Claude Code la récupère.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-08 : tests rouverts (gel quitté : 5cb3dc0) : le cas if du test d'imbrication s'appelle « sous condition », que le filtre startsWith('dans ') ne trouve pas : test impossible à satisfaire, renommé « dans une condition »
- 2026-12-08 : tests regelés : eb86c87
- 2026-12-08 : tests rouverts (gel quitté : eb86c87) : OB1/OD4 du contrôle de surapprentissage : les formes de node:test autres que l'appel nu (test.it, test.describe, skip/todo/only importés, require ou import() de node:test, membre inconnu) doivent rendre le fichier illisible ; tests et oracle à étendre
- 2026-12-08 : tests regelés : 9a48789
- 2026-12-08 : tests rouverts (gel quitté : 9a48789) : OD5 du contrôle de surapprentissage : fermer la classe au lieu d'énumérer les formes ; une référence nue à describe, it ou test hors appel, membre ou import (alias, déstructuration du défaut, it['only'], it?.(), (0, it)) et toute chaîne 'node:test' hors d'un import sûr rendent le fichier illisible
- 2026-12-08 : tests regelés : e6afba9
- 2026-12-08 : tests rouverts (gel quitté : e6afba9) : OB2/OD8 du contrôle de surapprentissage : une référence à describe, it ou test avec modificateur mais sans appel (const check = it.only) passe sans motif ; ajouter ce cas aux tests et à l'oracle
- 2026-12-08 : tests regelés : e2bb253
- 2026-12-08 : AC-2 et § 3 (Noms de test) : `t.test` n'est illisible qu'à nom littéral, et les limites connues de la lecture lexicale (`t.test` à nom non littéral, regex après la `)` d'une condition ou la `}` d'un bloc, nom de module calculé, test déclaré par un autre module ou une enveloppe) deviennent des écarts connus consignés dans `decisions.md`, comme le test figé renommé ; pourquoi : RD1 de la revue 1 de la tranche 1, ces limites (OD1, OD2, OD6, OD7 du contrôle de surapprentissage) n'étaient consignées que dans `decisions.md`, contre le texte signé (ADR 0012)
