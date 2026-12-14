---
description: Étapes 4 et 5 du TDD pour le chantier actif — faire implémenter la tranche par le sous-agent implementer jusqu'à ce que tous les tests passent sans jamais les modifier, vérifier l'absence de surapprentissage avec un sous-agent indépendant, puis commiter après validation de l'utilisateur, ou sans question en supervision légère quand rien n'a demandé son avis.
argument-hint: "[modèle] [effort] [tranche, seulement pour un SPIKE sans TDD]"
---

# Implémenter (TDD, étapes 4 et 5)

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.
>
> `<dossier du chantier>` : le `workItem.directory` (chemin absolu) de `atelier status --json`, jamais un chemin relatif au dossier courant ; `<atelierRoot>` : son `atelierRoot`. Pour un chantier neuf (`/atelier:new`) : `<workItemsDirectory>/<ID>-<slug>`, `workItemsDirectory` étant lu dans `atelier status --json`. Cite toujours ces chemins entre guillemets doubles dans les commandes.
>
> Sujets de commit de code : `atelier conventions commit <prefix> <scope> <ID> '<description>'` les construit selon la convention du projet (`commitFormat`) ; ne compose jamais un sujet toi-même. Passe-le à git par l'entrée standard, sans interprétation par le shell : `atelier conventions commit … | git commit -F -`, la description entre apostrophes (une apostrophe s'y écrit `'\''`). Si la commande sort en erreur, git n'enregistre rien (message vide) : rapporte son message. Les documents d'un chantier ne se commitent jamais ainsi : `atelier commit-docs <ID> '<description>' "<fichier du chantier>"…` construit le sujet, commite les seuls fichiers nommés (chemins complets, au dossier du chantier ou à celui des ADR) là où ils vivent (projet ou compagnon) et, en compagnon, les pousse ; rapporte son message s'il sort en erreur.

Tu travailles sur **la tranche en cours** (`slice` dans `atelier status --json`, `null` pour un chantier à tranche unique : tout le chantier). **Tu n'écris pas le code toi-même** : tout le code de cette commande passe par le sous-agent `atelier:implementer`. Toi, tu le lances, tu contrôles, tu fais valider et tu commites.

Pendant la revue du chantier (`slice: "chantier"`), les corrections des points de cette revue sont confiées elles aussi à `atelier:implementer`, avec leurs identifiants (`RB2`…).

**Niveau de supervision** : `workItem.supervision` de `atelier status --json` (`full`, `light` ou `minimal`). `minimal` se conduit comme `light` (jamais moins d'humain que `light`). Si `supervision` vaut `null`, arrête-toi sans supposer de niveau : cite `workItem.supervisionProblem` et demande à l'utilisateur de le corriger (la configuration du projet, le fichier que nomme le problème, que seul lui écrit ; la spec, par amendement) ; recommande `full` (la valeur par défaut) sauf intention contraire, et précise que la skill reste arrêtée tant que ce n'est pas corrigé. Ce qui suit vaut pour tous les niveaux, sauf mention de `light`.

**Marqueur `(Claude)`** : une entrée de `decisions.md` que tu écris sans accord de l'utilisateur (décision d'`implementer`, point de l'overfit-checker, écart au plan), à tout niveau, porte `(Claude)` dans son titre : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain. Les décisions consignées pendant la tranche figurent au résumé du §3 : en `full`, ou dès que le commit passe par la validation de l'utilisateur, il les valide avec le commit, et leur entrée perd alors le marqueur.

**Sollicitations** : toute question à l'utilisateur, validation du commit comprise, présente les options, ta recommandation et la conséquence de chacune (celle de ne rien faire comprise) ; aucune n'attend un simple « ok ».

**Arrêts, à tous les niveaux** : une correction qui demande d'**amender la spec** arrête la tranche pour l'utilisateur (`/atelier:amend`), comme toute modification ou tout retrait d'une **assertion figée** (`/atelier:write-tests <raison>`). **Ajouter un test**, ou le reformuler sans changer ses assertions, ne demande pas son accord en `light` : en TDD, `/atelier:write-tests` rouvre alors les tests sans question ; sans TDD, `implementer` l'ajoute avec le code.

## 0. Préalables

- `atelier status --json` : spec **signée**. Si `testDrivenPhase` vaut `writing-tests`, arrête-toi : les tests ne sont pas encore écrits et commités, propose `/atelier:write-tests`.
- Si `testDrivenPhase` vaut `none` (`tdd: no`, tranche « TDD : non » d'un chantier TDD, ou revue du chantier sans tests figés), suis la section « Sans TDD » en fin de document à la place des étapes 1 et 2.
- **Tests figés et verts, surapprentissage non vérifié** : si `testDrivenPhase` vaut `implementing`, `workItem.reviewTraces.overfit` vaut `null`, `workItem.slice` ne vaut pas `"chantier"` (une correction de la revue du chantier va à `implementer`, et la CLI n'y exige pas cette trace) et `workItem.codeCommitted` vaut `true` (la CLI les calcule : ne les déduis ni de git ni de la spec), et que `atelier checks` est vert, ne relance pas `implementer` : passe directement à l'étape 2. C'est le cas quand l'étape 2 a été sautée sur du code commité. Sinon (`codeCommitted` vaut `false` : tranche qui commence, tranche d'un REF dont les tests passent au gel, regel sans nouveau code ; ou `null`, par exemple pour une revue obsolète, où la CLI ne sait pas si du code reste à écrire), lance `implementer` comme d'habitude : s'il n'a rien à écrire, il le dit et l'étape 2 suit : `atelier set-reviewed` refuse la revue d'une tranche en TDD sans cette trace. Si l'étape 2 ne mène à aucune correction et que `atelier repo-state --json` ne liste aucun code non commité (`project.uncommittedCode`), il n'y a pas de commit de code : seule la spec (la trace) se commite, et la suite est `/atelier:review`. Sinon, le code non commité et les corrections suivent l'étape 3 comme d'ordinaire.
- Lis la spec, `plan.md` et `decisions.md` s'ils existent, puis les tests figés du chantier.

### Modèle et effort des sous-agents

Une seule fois pour toute la commande, relances comprises, lance :

```
atelier agent-settings implementer --user-model '${user_config.implementer_model}' --user-effort '${user_config.implementer_effort}' --args '$ARGUMENTS'
```

puis, en TDD seulement (sans TDD, `overfit-checker` n'est pas lancé), sans l'argument de la commande, qui ne règle qu'`implementer` :

```
atelier agent-settings overfit-checker --user-model '${user_config.overfit_checker_model}' --user-effort '${user_config.overfit_checker_effort}'
```

Si l'argument de la commande ou une valeur d'option substituée dans la ligne contient une apostrophe, arrête-toi sans lancer la commande et demande de la retirer : ces valeurs sont placées entre guillemets simples. Si la commande échoue, affiche son message et arrête-toi. Sinon, chacune rend en JSON `model`, `effort`, leurs sources (`argument`, `utilisateur`, `recommandé`), des avertissements et `rest`, le reste de l'argument. Annonce le modèle, l’effort, leur source et les avertissements, par exemple « implementer : sonnet / medium (recommandé) ». Passe `model` et `effort` à l’appel du sous-agent, à chaque lancement. Si cet appel est refusé parce que le modèle n'est pas disponible pour l'organisation, arrête-toi et indique l'argument de la commande ou l'option (`/plugin configure atelier`) à changer.

Le `rest` d'`implementer` est le reste de l'argument, une fois retirés le modèle et l'effort :
- **`SPIKE` sans TDD**, hors du découpage en tranches : `rest` est la tranche demandée (vide : la prochaine tranche non faite de `plan.md`). S'il ne désigne aucune tranche de `plan.md`, arrête-toi et dis-le.
- **Ailleurs**, `build` n'attend pas d'autre mot : un `rest` qui est un numéro de tranche est ignoré (dis-le) ; tout autre mot fait arrêter, car c'est probablement un modèle ou un effort mal écrit (`opsu`, `inherit`) : dis-le, avec les valeurs possibles.

## 1. Faire implémenter jusqu'à ce que tous les tests passent

**Règle absolue : personne ne modifie les tests.** Ils sont commités et figés : le hook d'atelier refuse toute écriture dans un fichier de test, y compris par un sous-agent, et le contrôle de fin signale tout test modifié par un autre moyen.

1. Lance le sous-agent `atelier:implementer` avec le chemin de la spec, de `plan.md` et de `decisions.md`, la tranche en cours et ses `AC`, les fichiers de test figés de la tranche, et sa mission : implémenter la tranche (ou corriger tels points, avec leurs identifiants).
   Transmets-lui la consigne de rangement : le code va dans le module de son domaine (le comportement ou la partie du code qu'il porte, jamais le chantier) ; quand ce module dépasse déjà 400 lignes, ou les dépasserait avec l'ajout, il crée `<domaine>-<sous-domaine>` et y déplace à l'identique (sans réécrire ni renommer) tout le code existant de ce sous-domaine avant d'y ajouter le nouveau. La scission d'un fichier de tests figés relève de `/atelier:write-tests`.
2. Après chaque retour d’`implementer`, lance `atelier checks` toi-même. Tant qu'un contrôle échoue, relance `atelier:implementer` avec les échecs, sans demander l'avis de l'utilisateur à chaque itération. Si le hook de fin te renvoie au travail, fais de même : relance `implementer`, ne corrige pas toi-même, sauf après un « Arrêt : test à revoir » : réponds alors au hook en rappelant cet arrêt, sans relancer.
3. Si son compte rendu commence par « Arrêt : test à revoir », ne le relance pas, à tous les niveaux : présente sa raison à l'utilisateur, avec les options, ta recommandation et leur conséquence : rouvrir les tests (`/atelier:write-tests <raison>`), amender la spec si c'est elle qui est fausse (`/atelier:amend`), ou redonner une consigne à `implementer` si le test est juste et l'arrêt mal fondé. C'est à lui de décider.
4. Consigne dans `decisions.md` les décisions qu'`implementer` te rend (une entrée datée, option écartée et raison) : il n'y écrit pas lui-même (marqueur `(Claude)` si l'utilisateur n'en a pas décidé, voir en tête). Une décision qui touche la spec, un test figé, une interface publique, ou le périmètre ou le TDD d'une tranche, va d'abord à l'utilisateur, avec options, recommandation et conséquence.

## 2. Vérifier l'absence de surapprentissage

Quand tout est vert, `atelier review-ids --json` donne le premier numéro libre des points de surapprentissage (`next.OB`, `next.OD`). Lance le sous-agent `atelier:overfit-checker` avec le chemin de la spec, la liste des fichiers de test et des fichiers d'implémentation de la tranche, et ces deux numéros. Il vérifie, sans rien modifier, que l'implémentation résout le problème général et ne se contente pas de satisfaire les tests. Juste après chaque passage (relances comprises), enregistre-le : `atelier record-review overfit-checker`, puis lance la commande `atelier commit-docs` qu'elle affiche, qui commite la spec. Ce commit de documents ne remplace pas celui du code (§3) ; sans cette trace, `atelier set-reviewed` refuse la revue de la tranche.

Il rend quatre listes : **Bloquant** (`OB`), **Corrections directes** et **Décisions** (`OD` toutes deux) et **Informations** (sans identifiant). Ses points suivent les mêmes lignes que les points de revue (`/atelier:review`) : tu peux relever une correction directe en décision (elle touche en fait la spec, un test figé ou une interface publique, ou elle admet plusieurs options), jamais abaisser une décision ni un bloquant. Présente chaque point par son identifiant suivi d'un résumé du problème en quelques mots, puis la correction proposée, ses deux coûts (correction, non-correction), le verdict du relecteur et ton avis : `OD1, la liste vide n'est pas traitée : je propose…, ça coûte…, sinon…, avis : …`. Une décision ou un bloquant donne en plus les options, ta recommandation et la conséquence de chacune. Ses **informations** se citent en une ligne : elles n'exigent aucun traitement et n'arrêtent rien.

Qui décide du traitement dépend du niveau :
- `full` : pour chaque point, l'utilisateur tranche avec les deux coûts sous les yeux ; corriger n'est pas le choix par défaut ;
- `light` : fais les **corrections directes** sans question et annonce-les en une ligne chacune ; les **décisions** et les **bloquants** vont à l'utilisateur, comme en `full`. Si une correction directe se révèle autre chose en cours de route (elle touche la spec, un test figé ou une interface publique, ou une autre correction s'impose), elle redevient une décision et va à l'utilisateur.

Les corrections retenues sont confiées à `atelier:implementer`, avec leurs identifiants, toujours sans toucher aux tests figés ; puis `atelier checks` comme à l'étape 1. Une correction qui ajoute un test passe par `/atelier:write-tests <identifiant et raison>`, avant `implementer` si le code doit changer : en `light`, elle ne demande pas l'accord de l'utilisateur ; un test trop faible ne se renforce jamais en modifiant ses assertions (arrêt, ci-dessus). Si tu relances le sous-agent dans la même session après des corrections, c'est une **relance** : dis-le-lui et donne-lui les points du passage précédent et les fichiers modifiés depuis ; continue la numérotation à la suite de ce que tu as déjà présenté. Un passage dans une nouvelle session est un premier passage. Chaque point retenu, reporté, accepté ou écarté se note dans `decisions.md`, avec son identifiant et son traitement, et le marqueur `(Claude)` si tu l'as tranché sans l'utilisateur (voir en tête).

## 3. Faire valider, puis commiter

Résume la tranche : fichiers modifiés, tests passés, points du sous-agent et leur traitement, décisions consignées dans `decisions.md` pendant la tranche. Qui valide le commit dépend du niveau :
- `light` : commite **sans question** seulement si, pendant ce lancement de `build`, aucun point de l'overfit-checker n'a été une décision (classé ainsi ou relevé par toi), aucun bloquant n'a été levé, aucune autre décision n'est allée à l'utilisateur (décision d'`implementer`, écart au plan), et `implementer` ne s'est pas arrêté sur « Arrêt : test à revoir » ; puis annonce ce que tu as commité, avec ce résumé. Sinon, fais valider comme en `full`. Fais-le aussi si la tranche est reprise : `workItem.resumedSlice` de `atelier status --json` vaut `true` (la CLI le calcule : une entrée d'amendement décidée par l'utilisateur, amendement, `set-tdd` ou réouverture des tests non marquée `(Claude)`, ajoutée depuis le début de la tranche ; ne le déduis jamais de la spec ni de git toi-même). Pour des points de revue, le commit se fait sans question seulement si tous les points corrigés sont des corrections directes de `/atelier:review` et qu'aucune des conditions ci-dessus ne survient pendant ce lancement ; la correction d'une décision ou d'un bloquant passe par la validation de l'utilisateur.
- `full` : présente le résumé et **demande à l'utilisateur s'il valide le commit**, avec les options, ta recommandation et leur conséquence : commiter (suite : la revue), ou reprendre un point nommé avant le commit.

Seulement après cette validation (la tienne en `light`, aux conditions ci-dessus, ou l'accord de l'utilisateur) :
1. Vérifie `atelier tests-changed` : aucun test ne doit avoir changé depuis leur commit.
2. Commite la tranche (un commit par tranche), prefix selon la nature du changement (`feat`, `fix`, `refactor`…), scope du domaine touché. Un commit qui corrige un point de revue le cite en tête de la description : `atelier conventions commit fix <scope> <ID> 'RB2 <description>'`.
3. Si la tranche s'écarte du plan, commite aussitôt `plan.md` et `decisions.md` (voir « Écart au plan » ci-dessous).
4. Suite, sans la lancer (voir « Fin d'étape ») : `/atelier:review`, la revue de la tranche (ou du chantier si tu corrigeais ses points). C'est la validation de cette revue qui fait passer à la tranche suivante. Pour un `SPIKE` sans TDD : la tranche suivante du plan (`/atelier:build <tranche>`), puis `/atelier:close` (revue facultative), qui retire le code et les tests de la branche avant le bilan : le code d'un SPIKE n'est jamais fusionné, le chantier l'est.

## Écart au plan

`plan.md` décrit ce qui a été fait : si la tranche s'écarte du plan (fichier, approche, découpage), mets `plan.md` à jour et écris la raison dans `decisions.md`, puis commite les deux par `atelier commit-docs <ID> '<description>' "<dossier du chantier>/plan.md" "<dossier du chantier>/decisions.md"` aussitôt après le commit de code qui s'écarte, jamais dans ce commit (en compagnon, ils vivent dans un autre dépôt). En `full`, l'écart revient à l'utilisateur ; en `light`, décide-le et consigne-le, sauf s'il touche le périmètre ou le TDD d'une tranche : il revient alors à l'utilisateur (et le commit de la tranche passe par sa validation, §3). L'entrée que tu écris sans accord de l'utilisateur porte le marqueur `(Claude)` (voir en tête).

## Sans TDD (`tdd: no`, ou tranche « TDD : non »)

Dans une tranche « TDD : non » d'un chantier TDD, ou pendant la revue du chantier qui suit une telle tranche, les tests écrits dans la tranche comptent comme du code de la tranche : ils ne sont pas figés. Les tests des tranches précédentes, eux, ne se modifient pas : aucun gel ne les protège ici, seule la revue. Un test déplacé à l'identique (autre place, autre fichier) n'est pas une modification : `implementer` ne s'arrête pas pour ça, mais il laisse les lignes d'origine telles quelles. Donne cette consigne à `implementer` : s'il lui semble devoir en modifier un, il s'arrête sur « Arrêt : test à revoir » (point 3) au lieu de le retoucher.

1. Lance le sous-agent `atelier:implementer` comme à l'étape 1, avec la mission d'implémenter la tranche sans TDD : il ajoute des tests **seulement là où ils ont de la valeur** (logique non triviale, cas limite fragile, bug évité), pas de test pour le principe ni de test redondant avec ceux qui existent. Un test ajouté dans une tranche « TDD : non » se range dans le fichier de tests de son domaine, jamais dans un fichier propre au chantier, et, s'il est issu d'un critère, son nom se termine par l'étiquette `[<ID> AC-x]`, selon les règles de `/atelier:write-tests` (scission à 400 lignes comprise, repli de l'étiquette en commentaire si le framework la refuse) : rappelle-les-lui. Pour scinder, il peut déplacer à l'identique des tests d'une tranche précédente, en laissant les lignes d'origine telles quelles (imports compris) : la revue vérifie ces déplacements.
2. Après chaque retour, `atelier checks`, et relance `implementer` jusqu'à ce que tout soit vert, comme à l'étape 1 : arrêt sur « Arrêt : test à revoir » (point 3) et décisions consignées dans `decisions.md` (point 4).
3. Puis l'étape 3 ci-dessus : résumé, validation, commit (sans overfit-checker : en `light`, les conditions du commit sans question qui le concernent tombent, les autres restent, points de revue et tranche reprise compris).

## Fin d'étape

- Cette commande ne lance jamais l'étape suivante : elle indique la commande (la « Suite » ci-dessus) et s'arrête. Traiter un point de sa propre étape par une autre commande d'étape (rouvrir les tests depuis `build`, faire corriger un point de revue par `build` ou `write-tests` depuis `review`) n'est pas enchaîner. Lancée par une autre commande d'étape pour traiter un point de celle-ci, elle lui rend la main au lieu de s'arrêter.
- Si l'utilisateur demande d'enchaîner plusieurs étapes (« continue », « fais tout »), propose `/atelier:autopilot` : n'enchaîne jamais toi-même. S'il demande explicitement l'étape suivante, lance-la comme une commande tapée à la main (à la main seulement ; menée par `step-runner` ou invoquée par l'autopilot en mode direct, jamais : l'autopilot enchaîne).
- Menée par un sous-agent d'étape (`step-runner`), cette commande n'interroge pas l'utilisateur : une question qui irait à lui au niveau de supervision effectif (ce qui attend sa réponse) est rendue telle quelle (options, recommandation, conséquence de chacune), sans rien trancher, et l'étape s'arrête en l'attendant ; une annonce ou une information (tableau présenté, commit annoncé) va dans le compte rendu final, sans arrêt ; le reste suit la commande et la supervision. Elle ne lance jamais une commande qui exige l'accord direct de l'utilisateur (`/atelier:amend`, `/atelier:sign`, `/atelier:close`, `/atelier:adr`) : elle rend la sollicitation qui y mène, avec la commande à taper.
- Lancée par `/atelier:autopilot` dans sa session (mode `direct`, sans `step-runner`), cette commande pose ses sollicitations directement à l'utilisateur, ne lance ni l'étape suivante ni une commande qui exige l'accord direct de l'utilisateur (`/atelier:amend`, `/atelier:sign`, `/atelier:close`, `/atelier:adr`), et rend la main à l'autopilot une fois son étape terminée.
