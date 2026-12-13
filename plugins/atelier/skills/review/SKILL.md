---
description: Revue indépendante du chantier actif — revue de la tranche en cours, puis revue du chantier après la dernière tranche, ou revue d'ensemble d'un EPIC à branche d'intégration — contrôles, relecture par le sous-agent reviewer, traitement de chaque point RB/RD (correction, test, amendement, exception acceptée, écarté, reporté ou requalifié), au plus deux revues d'elle-même, validation par l'utilisateur, ou par l'IA en supervision légère quand la CLI dit qu'aucun point n'attend l'humain, puis passage à la tranche suivante ou enregistrement du commit revu.
argument-hint: "[modèle] [effort]"
---

# Faire relire la tranche ou le chantier

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.
>
> `<dossier du chantier>` : le `workItem.directory` (chemin absolu) de `atelier status --json`, jamais un chemin relatif au dossier courant ; `<atelierRoot>` : son `atelierRoot`. Pour un chantier neuf (`/atelier:new`) : `<workItemsDirectory>/<ID>-<slug>`, `workItemsDirectory` étant lu dans `atelier status --json`. Cite toujours ces chemins entre guillemets doubles dans les commandes.
>
> Sujets de commit de code : `atelier conventions commit <prefix> <scope> <ID> '<description>'` les construit selon la convention du projet (`commitFormat`) ; ne compose jamais un sujet toi-même. Passe-le à git par l'entrée standard, sans interprétation par le shell : `atelier conventions commit … | git commit -F -`, la description entre apostrophes (une apostrophe s'y écrit `'\''`). Si la commande sort en erreur, git n'enregistre rien (message vide) : rapporte son message. Les documents d'un chantier ne se commitent jamais ainsi : `atelier commit-docs <ID> '<description>' "<fichier du chantier>"…` construit le sujet, commite les seuls fichiers nommés (chemins complets, au dossier du chantier ou à celui des ADR) là où ils vivent (projet ou compagnon) et, en compagnon, les pousse ; rapporte son message s'il sort en erreur.

Chaque passage du sous-agent reviewer est une **revue** ; après correction des points, on relance une revue (au plus deux d'elle-même, §3), jusqu'à ce que chaque point ait un traitement. Elle porte sur un commit précis : toute correction se fait **ici**, pas à la clôture.

**Niveau de supervision** : `supervision` de `atelier status --json` (`full`, `light` ou `minimal`). `minimal` se conduit comme `light` (jamais moins d'humain que `light`). Si `supervisionProblem` n'est pas vide alors que `supervision` vaut `null`, arrête-toi : donne `supervisionProblem` à l'utilisateur et ne suppose aucun niveau. Un `EPIC` n'a pas de niveau (`supervision` vaut toujours `null`) : sans problème de configuration, sa revue d'ensemble se conduit comme en `full` et l'utilisateur la valide (§5). Ce qui suit vaut pour tous les niveaux, sauf mention de `light`.

**Sollicitations** : toute question à l'utilisateur, validation de la revue comprise, présente les options, ta recommandation et la conséquence de chacune (celle de ne rien faire comprise) ; aucune n'attend un simple « ok ».

`atelier status --json` donne la portée :
- **revue de tranche** (`slice` est un numéro) : le diff de la tranche en cours. Sa validation fait passer à la tranche suivante ;
- **revue du chantier** (`slice` vaut `"chantier"`, après la dernière tranche d'un chantier à plusieurs tranches) : tout le diff, avec un mandat transversal ;
- **chantier à tranche unique** (`slice` vaut `null`) : tout le diff, ligne à ligne, comme une revue de tranche ; il n'a pas de revue du chantier ;
- **revue d'ensemble** (un `EPIC` à branche d'intégration, `integration_branch: yes`, dont tous les enfants sont clos) : tout le diff de la branche d'intégration, avec un mandat d'assemblage (cohérence entre lots, AC globaux, résolutions de conflits des fusions de la branche par défaut), sans refaire la revue ligne à ligne de chaque enfant. Un EPIC sans l'option n'a pas de revue.

## 1. Contrôles

- `atelier status --json` : il faut une spec **signée**. Pour un `SPIKE` sans TDD (code jetable : il n'est pas fusionné, `/atelier:close` le retire avant la clôture, mais le chantier l'est), la revue est facultative : demande à l'utilisateur s'il la veut, avec les deux options, ta recommandation et leur conséquence (la faire : un regard indépendant sur des conclusions tirées du code ; s'en passer : le code est retiré, seuls les livrables restent). Un `SPIKE` en TDD suit le process complet : revues obligatoires.
- `atelier checks` : tous les contrôles doivent être verts. Sinon, arrête-toi : retour à `/atelier:build`.
- En TDD (`testDrivenPhase` ≠ `none`) : les tests doivent être figés (`implementing`), et `atelier tests-changed` ne doit signaler aucun test modifié depuis leur gel. Sinon, arrête-toi et explique-le à l'utilisateur.
- Le travail doit être commité (`git status --porcelain` sans code modifié).
- `atelier check-commits` : les sujets des commits du chantier doivent suivre la convention de commit du projet. La commande lit elle-même les bons commits (premier parent depuis la base de la revue, fusions exclues, à partir du commit qui a ajouté la spec), accepte l'identifiant de tout chantier rattaché à la branche courante, tolère `Revert "…"` et `fixup! …`, et ne signale pas un commit qui ferme une suite d'un autre chantier (`close <autre ID>/Fn`). Code 0 : rien à faire (aussi sans convention de commit). Code 1 : la base est introuvable ou divergée : présente le message et arrête-toi. Code 2 : présente les commits listés à l'utilisateur, en écartant ceux que couvre déjà une `exception acceptée` de `review.md` (qui cite leurs hashs courts). Seul le dernier commit, s'il n'est pas poussé, se corrige (`git commit --amend -F -`, sujet rendu par `atelier conventions commit`). Tout autre commit non conforme ne se réécrit jamais (le gel, les tranches et la revue reposent sur `tests_commit`, `slice_base` et `reviewed_commit`) : il devient un point de revue qui cite ses hashs courts, consigné `exception acceptée` si l'utilisateur l'accepte. N'ouvre pas ce point toi-même : donne la liste des commits restants (hash court et sujet) au reviewer au §2, qui l'ouvre au point 8 avec ses numéros.

## 2. Relecture indépendante

Base de comparaison :
- revue de tranche, à partir de la tranche 2 : `slice_base` (en-tête de la spec), le commit revu qui a clos la tranche précédente ;
- tranche 1, revue du chantier, chantier à tranche unique, revue d'ensemble : `git merge-base HEAD <baseBranch>`, où `baseBranch` (`atelier status --json`) est la branche d'intégration de l'EPIC à branche d'intégration le plus proche parmi les ancêtres du chantier, sinon la branche par défaut (la base d'un EPIC à branche d'intégration est celle de son parent, en général la branche par défaut). Quand `baseBranch` est une branche d'intégration (`baseEpic` renseigné), entre la branche locale et `<remote>/<baseBranch>`, prends la plus avancée (celle qui contient l'autre ; la seule qui existe sinon), comme `set-reviewed` : une base en retard ferait entrer dans le diff le code des enfants frères. Si elles ont divergé, ou si aucune n'existe, arrête-toi et demande de synchroniser la branche (après `git fetch`, sur elle : `git merge --no-edit <remote>/<branche>`, puis `git push` ; jamais `git pull`, qui rebase avec `pull.rebase=true`) ou, si elle manque, `git fetch` : `set-reviewed` refuserait aussi. Quand c'est la branche par défaut, prends `<remote>/<baseBranch>` si elle n'existe pas en local. `baseBranch` vaut `null` quand la branche par défaut est inconnue : `git symbolic-ref --short refs/remotes/origin/HEAD`.

Avant de lancer le sous-agent, `atelier review-ids --json` donne les prochains numéros (`next.RB`, `next.RD`) et les points ouverts (`open` : `id`, `title`, `section`). Ajoute-y les points dont la dernière occurrence dans `review.md` est `reporté (tranche N)` vers la tranche en cours (ou vers une tranche passée) : ils doivent être repris et traités dans cette revue.

À chaque revue, lance `atelier adr list` (les ADR en vigueur) ; si la commande échoue, poursuis sans la liste et signale-le. Si une décision de portée projet apparaît pendant le traitement des points, crée l'ADR comme `/atelier:plan` §5 : `atelier adr new <slug> '<titre>'`, ligne `- Portée : projet, ADR NNNN` dans `decisions.md`, signalé à l'utilisateur.

Modèle et effort du reviewer : une seule fois pour toute la commande, relances comprises, lance

```
atelier agent-settings reviewer --user-model '${user_config.reviewer_model}' --user-effort '${user_config.reviewer_effort}' --args '$ARGUMENTS'
```

Si l'argument de la commande ou une valeur d'option substituée dans la ligne contient une apostrophe, arrête-toi sans lancer la commande et demande de la retirer : ces valeurs sont placées entre guillemets simples. Si la commande échoue, affiche son message et arrête-toi. Sinon, elle rend en JSON `model`, `effort`, leurs sources (`argument`, `utilisateur`, `recommandé`) et des avertissements. Annonce le modèle, l’effort, leur source et les avertissements, par exemple « reviewer : opus / high (recommandé) ». Passe `model` et `effort` à l’appel du sous-agent, à chaque revue. Si cet appel est refusé parce que le modèle n'est pas disponible pour l'organisation, arrête-toi et indique l'argument de la commande ou l'option (`/plugin configure atelier`) à changer.

Lance le sous-agent `atelier:reviewer` en lui donnant : le chemin de la spec, du plan, de `decisions.md` et de `review.md` s'ils existent (les revues précédentes disent ce qui a déjà été tranché), la base, la portée (« revue de la tranche N (AC couverts : … selon `plan.md`) », « revue du chantier », « chantier à tranche unique » ou « revue d'ensemble de l'EPIC »), les prochains numéros `RB` et `RD`, la sortie d'`atelier adr list`, la liste des points à reprendre, et les commits non conformes restants du §1 (`check-commits`). Le reviewer ne calcule pas les numéros lui-même.

Les revues d'une même portée (même tranche, ou le chantier) sont numérotées : revue 1, revue 2… Une **relance** est une revue 2 ou suivante, faite après correction de points de la revue précédente ; la revue de la tranche suivante et la revue du chantier sont des premiers passages. Une relance porte sur le **diff des corrections** : dis-le au reviewer, rappelle-lui qu'une relance ne remonte que des bloquants et des décisions (une correction directe n'y est admise que pour la forme), et donne-lui en plus le commit de la revue précédente (consigné dans `review.md`), qui borne ce diff (`<commit de la revue précédente>..HEAD`), et la liste des corrections faites depuis ; la base de la portée reste donnée pour le contexte. Elle ne remonte que des bloquants et des décisions : ses autres remarques sont des informations, ou des corrections de forme faites sans nouvelle relance (`atelier checks` au vert, consignées `corrigé (<commit>)`).

**Deux revues au plus d'elle-même.** Avant de lancer une revue, lis `reviewCount` dans `atelier review-ids --json` : le nombre de revues de la portée en cours déjà consignées dans `review.md`. À partir de deux, ne lance pas de troisième revue d'elle-même : présente à l'utilisateur ce qui reste (points sans traitement, corrections de bloquants ou de décisions non relues), avec les options, ta recommandation et leur conséquence : relancer une troisième revue, ou donner à ce qui reste son traitement sans nouvelle revue (§3), puis passer à la validation (§5). Une troisième revue ne se lance que sur son choix. Ne déduis jamais ce nombre de `review.md` toi-même. Exception : quand `validationReason` dit que la revue enregistrée est devenue obsolète, le code depuis le commit revu n'a été relu par personne : lance une revue de la portée sur le diff `<reviewed_commit>..HEAD` (la base de la portée restant donnée pour le contexte), sans compter les revues d'avant l'enregistrement.

Le reviewer rend quatre listes : **Bloquant** (`RB`), **Corrections directes** et **Décisions** (`RD` toutes deux) et **Informations** (sans identifiant). Tu peux relever une correction directe en décision (elle touche en fait la spec, un test figé ou une interface publique, ou elle admet plusieurs options), jamais abaisser une décision ni un bloquant. Présente chaque point par son identifiant suivi d'un résumé du problème en quelques mots, avec `fichier:ligne`, puis la correction proposée, ses deux coûts (correction, non-correction), le verdict du relecteur et ton avis : `RD1, la liste vide plante l'affichage : je propose…, ça coûte…, sinon…, avis : …`. Une décision ou un bloquant donne en plus les options, ta recommandation et la conséquence de chacune. Corriger n'est pas le choix par défaut : l'utilisateur tranche avec les deux coûts sous les yeux, sauf les corrections directes en `light`, faites sans question et annoncées en une ligne chacune (§3). Ses **informations**, sans identifiant, se citent en une ligne : elles n'exigent aucun traitement et n'arrêtent rien.

## 3. Traiter chaque point

Désigne chaque point par son identifiant (« je corrige RB2, on écarte RD3 »). Qui décide du traitement dépend du niveau :
- `full` : pour chaque point, propose un traitement et laisse l'utilisateur décider ;
- `light` : fais les **corrections directes** sans question, consignées `corrigé (<commit>)` ou `test ajouté`, et annonce-les en une ligne chacune ; les **décisions** et les **bloquants** vont à l'utilisateur, comme en `full` (requalifier un bloquant lui revient aussi). Si une correction directe se révèle autre chose en cours de route (elle touche la spec, un test figé ou une interface publique, ou une autre correction s'impose), elle redevient une décision et va à l'utilisateur.

À tous les niveaux, arrête-toi pour l'utilisateur, avec options, recommandation et conséquence, quand une correction demande d'**amender la spec** (`/atelier:amend`) ou de **modifier ou retirer une assertion figée** ; **ajouter un test**, ou le reformuler sans changer ses assertions, ne demande pas son accord en `light` (`/atelier:write-tests` le sait).

Le traitement consigné commence par le mot-clé entre parenthèses :
- **correction du code** (`corrigé`, avec le commit) ; dans une revue d'ensemble, jamais sur la branche de l'EPIC (la garde d'écriture le refuse) : par un **enfant correctif** (`FIX` ou `REF`, `rel_parent` vers l'EPIC, ouvert par `/atelier:new`) fusionné dans la branche d'intégration, puis une nouvelle revue d'ensemble, consigné `corrigé (<ID de l'enfant>, fusion <commit>)` ; sinon en lançant `/atelier:build`, qui la confie à `atelier:implementer` (résumé ; accord de l'utilisateur, sauf pour une correction directe en `light` ; commit dont la description commence par le point : `RB2 <description>`) ;
- **test manquant ou faux** (`test ajouté`) : `/atelier:write-tests <raison>` (en TDD, il rouvre les tests figés) ; dans une revue d'ensemble, par un enfant correctif comme une correction du code ;
- **spec fausse ou incomplète** (`spec amendée`) : `/atelier:amend` ;
- **exception** (`exception acceptée`) : acceptée **explicitement** par l'utilisateur, avec qui et pourquoi ;
- **écarté** (`écarté`) : le point n'est pas fondé (dis pourquoi) ;
- **reporté** (`reporté`) : vers un autre chantier, vers la section « Suites » du bilan (le point devient une suite `Fn`, citable `<ID>/Fn`, par exemple `FIX-22/F1`), ou vers une tranche suivante de ce chantier (`reporté (tranche N)`) ; un point reporté à une tranche doit y être repris et traité, sinon la clôture est refusée ;
- **requalifié** (`requalifié (RB4)`) : le point change de gravité ; il reçoit un nouvel identifiant dans l'autre série, écrit `RB4 (ex-RD3)` dans le tableau de sa nouvelle gravité, dans la même revue ou une suivante ;
- **sans objet** (`sans objet`) : le point ne s'applique plus.

Selon l'issue retenue après le bilan : ne pas corriger (verdict suivi) → `exception acceptée`, avec le verdict pour motif ; chantier séparé → `reporté` ; limite documentée → `corrigé`, avec le commit de la documentation. `écarté` reste réservé au point non fondé.

Un nouvel identifiant attribué pendant ce traitement (requalification) prend le numéro qui suit le plus grand de sa série déjà attribué, reviewer compris : `atelier review-ids` ne lit que `review.md`, où cette revue n'est pas encore écrite, et redonnerait un numéro déjà pris. Un point repris que le reviewer juge désormais réglé reçoit son traitement (`corrigé (<commit>)`, `sans objet`…) dans sa dernière occurrence, la ligne d'une section précédente ; si cette cellule porte `reporté (tranche N)`, le traitement remplace le report en le citant : `corrigé (abc1234), reporté de la tranche 2`.

Avant de relancer, consigne cette revue dans `review.md` (étape 4) : `atelier review-ids` et le reviewer suivant ne voient que ce qui y est écrit, et redonneraient sinon les mêmes numéros. Puis, après des corrections, relance l'étape 1 et l'étape 2 : c'est une nouvelle revue, dans la limite de deux revues de la portée (§2). **Continue jusqu'à ce que chaque point, bloquant ou à discuter, ait un traitement.**

**Écart au plan.** `plan.md` décrit ce qui a été fait : si une correction s'écarte du plan (fichier, approche, découpage), mets `plan.md` à jour et écris la raison dans `decisions.md`, puis commite les deux par `atelier commit-docs <ID> '<description>' "<dossier du chantier>/plan.md" "<dossier du chantier>/decisions.md"` aussitôt après le commit de code qui s'écarte, jamais dans ce commit (en compagnon, ils vivent dans un autre dépôt). En `full`, l'écart revient à l'utilisateur ; en `light`, décide-le et consigne-le, sauf s'il touche le périmètre ou le TDD d'une tranche : il revient alors à l'utilisateur. Une entrée de `decisions.md` que tu écris sans accord de l'utilisateur porte `(Claude)` dans son titre : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## 4. Consigner

Dans le dossier du chantier, `review.md` (créé depuis `atelier template review` s'il n'existe pas ; remplace `{{ID}}`, `{{TITLE}}`, `{{DATE}}`) : une section `## ` par revue, avec sa portée (« tranche N » ou « chantier » ; aucune pour un chantier à tranche unique ou une revue d'ensemble d'EPIC : `## Revue 1 : <date>`), la date, le commit revu (`git rev-parse --short HEAD`), la base, les points et leur traitement. Le titre de section porte le numéro de la revue dans sa portée : `## Revue 1 : tranche 1 : <date>`, puis `## Revue 2 : tranche 1 : <date>` pour la relance, qui ajoute sous la base une ligne `- Corrections depuis la revue 1 : <commits>`.

Les points vont dans les tableaux `### Bloquant` (`RB`) et `### À discuter` (`RD`), titres exacts. La cellule « Point » a la forme `<ID>[ (repris)| (ex-<ID>)]. <intitulé>` :
- point nouveau : `RB2. Push non vérifié` ;
- point encore ouvert, repris d'une revue précédente : `RB2 (repris). Push non vérifié` (la dernière occurrence d'un point est celle qui compte) ;
- point requalifié : `RB4 (ex-RD3). Commit non signé`, et l'ancien fermé par `requalifié (RB4)` ;
- aucun point : `Aucun`, seul dans la cellule.

Une **information** n'entre jamais dans ces tableaux (elle n'a pas d'identifiant, et `set-reviewed` la prendrait pour un point sans traitement) : écris-la en texte libre sous la section de la revue, après les tableaux, sous la ligne `- Informations :` (une ligne par information ; `Aucune` s'il n'y en a pas). Si l'utilisateur veut la traiter, elle devient un point nouveau, avec le prochain numéro.

Un `|` dans une cellule s'écrit `\|`. Un `review.md` aux points sans identifiant (`B1.`, `1.`) est refusé : propose à l'utilisateur, avec ta recommandation et la conséquence de chaque option, de les renommer et de compléter leurs traitements (recommandé : sans cela `set-reviewed` refuse la revue) ou de les laisser tels quels (la revue ne peut pas être enregistrée) : `B1` → `RB1`, `D1` → `RD1` si le fichier n'a encore aucun `RB`/`RD` ; sinon à partir de `next.RB` / `next.RD` de `atelier review-ids`, pour ne pas reprendre un numéro existant.

## 5. Faire valider, puis enregistrer

Quand plus aucun point de `review.md` n'est ouvert (`atelier review-ids` : aucun point ouvert ; il ne signale que les points sans traitement ; les autres problèmes de `review.md` (forme, tableau, doublon, renvoi manquant) ne sont vus que par `set-reviewed`) et que tout est commité, lance `atelier review-ids --json` : `validation` dit qui valide la revue de la portée en cours (`scope`), `waiting` liste ce qui attend l'utilisateur (`id`, `section`, `reason` ; `id` vaut `null` pour un titre ou une ligne de `review.md` illisible) et `validationReason` dit pourquoi. Ne le déduis jamais de `review.md` toi-même, et ne relève jamais `user` ni une valeur vide en `ai`.
- `ai` (seulement en `light` ou `minimal`, pour une revue de tranche) : lance `atelier set-reviewed` **sans question**, puis annonce ce que tu as validé : la portée, le nombre de revues, les points corrigés et la raison (`validationReason`).
- `user` : présente le résultat à l'utilisateur, avec chaque élément de `waiting` (son identifiant résumé en quelques mots, ou la section en cause, et sa raison), et **demande-lui explicitement s'il valide** la revue de la tranche (ou du chantier), avec les options, ta recommandation et leur conséquence : valider (passage à la suite, donnée au point 3), ou reprendre un point nommé (§3). Si `reviewCount` vaut `0`, `waiting` ne liste que des sections de `review.md` illisibles comme revue : ce n'est pas une revue à valider. Montre-les à l'utilisateur et propose de corriger leur titre ou leur place (§4), avant toute validation.
- vide (`null`) : personne ne valide. Si aucune revue de la portée n'est consignée, reprends sans question : au §4 si la revue faite n'a pas été consignée, sinon au §2. Si la supervision est invalide (`supervisionProblem`) ou si la portée n'attend pas de revue, donne `validationReason` à l'utilisateur et arrête-toi.

Sans `ai` ni le « oui » de l'utilisateur, n'écris rien : la tranche reste en cours.

Seulement après ce `ai` ou cet accord :
1. `atelier set-reviewed`. Selon la portée :
   - tranche N avant la dernière : passe à la tranche N+1 (`slice`, `slice_base` ; `tests_commit` vidé) ;
   - dernière tranche (ou tranche retirée du plan entre-temps) : passe à la revue du chantier (`slice: chantier`, `last_slice`, `slice_base` ; tests toujours figés) ;
   - revue du chantier, chantier à tranche unique ou revue d'ensemble : écrit `reviewed_commit` (hash complet de `HEAD`).

   La commande refuse sans spec signée, avec du code non commité, avec des changements non commités de `spec.md`, en TDD si les tests ne sont pas figés ou ont changé depuis leur gel, si `slice_base` n'est plus un ancêtre de `HEAD` (seul l'utilisateur corrige ce champ), pour une « tranche vide » (rien n'a été commité hors du dossier du chantier depuis le début de la tranche ; en TDD, les tests ne comptent pas), ou si `review.md` (copie de travail) a un point sans traitement reconnu ou mal formé : elle liste alors les problèmes, à traiter à l'étape 3 ou 4, puis reprends ce §5 depuis `atelier review-ids --json`.
2. Commite aussitôt la spec et `review.md` : `atelier commit-docs <ID> 'review <tranche>' "<dossier du chantier>/spec.md" "<dossier du chantier>/review.md"`, suivis de `"<dossier du chantier>/decisions.md"` s'il existe ou a changé (`<tranche>` : son numéro, ou `chantier` ; `review` seul pour un chantier à tranche unique).
3. Suite, donnée par la commande et jamais lancée (voir « Fin d'étape ») :
   - tranche suivante : `/atelier:write-tests` si elle est en TDD (`slice_tdd`, sinon `tdd` du chantier), sinon `/atelier:build` ;
   - revue du chantier : `/atelier:review` ;
   - revue enregistrée : `/atelier:close`. Tout commit de code après ce point (tests compris), tout amendement de la spec ou tout rebase rendra la revue obsolète : il faudra repasser par `/atelier:review`.

## Fin d'étape

- Cette commande ne lance jamais l'étape suivante : elle indique la commande (la « Suite » ci-dessus) et s'arrête. Traiter un point de sa propre étape par une autre commande d'étape (rouvrir les tests depuis `build`, faire corriger un point de revue par `build` ou `write-tests` depuis `review`) n'est pas enchaîner.
- Si l'utilisateur demande d'enchaîner plusieurs étapes (« continue », « fais tout »), propose `/atelier:autopilot` : n'enchaîne jamais toi-même. S'il demande explicitement l'étape suivante, lance-la comme une commande tapée à la main.
- Menée par un sous-agent d'étape (`step-runner`), cette commande n'interroge pas l'utilisateur : ce qui irait à lui, au niveau de supervision effectif, est rendu tel quel (options, recommandation, conséquence de chacune), sans rien trancher ; le reste suit la commande et la supervision. Elle ne lance jamais une commande qui exige l'accord direct de l'utilisateur (`/atelier:amend`, `/atelier:sign`, `/atelier:close`, `/atelier:adr`) : elle rend la sollicitation qui y mène, avec la commande à taper.
