---
description: Écrit les tests du chantier actif (TDD, étapes 1 à 3) — à partir des critères d'acceptation, vérifie qu'ils échouent, les fait relire puis les commite et les fige. Relançable à tout moment pour rouvrir des tests figés (cas oublié, test faux, spec amendée). Aucune implémentation à cette étape.
argument-hint: "[raison, pour rouvrir des tests figés]"
---

# Écrire les tests (TDD, étapes 1 à 3)

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.
>
> `<dossier du chantier>` : le `workItem.directory` (chemin absolu) de `atelier status --json`, jamais un chemin relatif au dossier courant ; `<atelierRoot>` : son `atelierRoot`. Pour un chantier neuf (`/atelier:new`) : `<workItemsDirectory>/<ID>-<slug>`, `workItemsDirectory` étant lu dans `atelier status --json`. Cite toujours ces chemins entre guillemets doubles dans les commandes.
>
> Sujets de commit de code : `atelier conventions commit <prefix> <scope> <ID> '<description>'` les construit selon la convention du projet (`commitFormat`) ; ne compose jamais un sujet toi-même. Passe-le à git par l'entrée standard, sans interprétation par le shell : `atelier conventions commit … | git commit -F -`, la description entre apostrophes (une apostrophe s'y écrit `'\''`). Si la commande sort en erreur, git n'enregistre rien (message vide) : rapporte son message. Les documents d'un chantier ne se commitent jamais ainsi : `atelier commit-docs <ID> '<description>' "<fichier du chantier>"…` construit le sujet, commite les seuls fichiers nommés (chemins complets, au dossier du chantier ou à celui des ADR) là où ils vivent (projet ou compagnon) et, en compagnon, les pousse ; rapporte son message s'il sort en erreur.

Arguments reçus : `$ARGUMENTS`

**Sollicitations** : toute question à l'utilisateur, relecture des tests en `full` comprise, présente les options, ta recommandation et la conséquence de chacune (celle de ne rien faire comprise) ; aucune n'attend un simple « ok ».

**Niveau de supervision** : `workItem.supervision` de `atelier status --json`.
- `full` : l'utilisateur tranche tout, et relit les tests après `test-reviewer`.
- `light` : il ne relit pas les tests et n'est pas sollicité pour les corrections directes, l'ajout ou la reformulation d'un test, ni le retrait d'une preuve ponctuelle nommée. Il tranche le reste.
- `minimal` : comme `light`, et tu tranches aussi le reste.

**En `minimal`, tu tranches** : ce que cette skill demande à l'utilisateur, tu le décides toi-même, sans question, parmi les mêmes options : les décisions de `test-reviewer` et de `test-writer`, un test de chantier que rien ne nomme, une réouverture, une assertion figée à modifier ou à retirer, des lignes disparues qui font refuser `freeze-tests`, le TDD d'une tranche numérotée d'un chantier à plusieurs tranches.
- Chaque décision ainsi prise, même sans rien changer (écarter, laisser tel quel), va dans `decisions.md` sous un titre `## AAAA-MM-JJ (Claude) : …` (contexte, option écartée, conséquence). Commite-le avec le prochain commit de documents de l'étape, ou seul s'il n'y en a plus.
- Une réouverture que tu décides se fait toujours par `atelier reopen-tests --ai`.
- Arrêtent encore la skill : amender la spec (`/atelier:amend`), le `tdd` du chantier (le seul TDD d'un chantier à tranche unique ou de la revue du chantier), l'acceptation d'un ADR, et les blocages qui ne sont pas des décisions (niveau `null`, spec non signée, commande en échec, `slice_base` à corriger…).

**Nous faisons du développement piloté par les tests (TDD).** À cette étape, tu écris **uniquement des tests**. Tu n'écris **aucun code d'implémentation**, ni réel ni factice : pas de stub, pas de mock de la fonctionnalité à construire, pas de valeur codée en dur pour faire passer un test, même pour une fonctionnalité qui n'existe pas encore dans le code. Le hook d'atelier refuse d'ailleurs toute écriture hors des fichiers de test pendant cette phase.

## 0. Préalables

`atelier status --json` : il faut une spec **signée**. `slice` et `sliceCount` donnent la tranche en cours (`null` pour un chantier à tranche unique ; `"work-item"` pendant la revue du chantier). Hors EPIC, si `workItem.supervision` vaut `null`, arrête-toi sans supposer de niveau : cite `workItem.supervisionProblem` et demande à l'utilisateur de le corriger (voir §3) ; recommande `full` (la valeur par défaut) sauf intention contraire, et précise que la skill reste arrêtée tant que ce n'est pas corrigé. Puis, selon `testDrivenPhase` :
- **`none`** : ce chantier, ou cette tranche, n'est pas mené en TDD (`tdd: no` du chantier, ou tranche déclarée « TDD : non » dans le plan, `slice_tdd: no`). Il n'y a ni phase « tests d'abord » ni gel : dis-le et propose `/atelier:build`, où les tests s'ajoutent avec le code. Exception : à la revue du chantier (`slice` vaut `"work-item"`), pour rouvrir des tests, suis « Rouvrir des tests figés » ci-dessous, avec les mêmes règles sur qui décide que la puce `implementing` ; `atelier reopen-tests` l'accepte si le chantier est en `tdd: yes` ou si une tranche a figé des tests (s'il refuse, rapporte son message).
- **`writing-tests`** : tests de la tranche en cours, ou tests déjà rouverts. Va à l'étape 1. Si un test d'une tranche précédente doit changer (argument fourni), rouvre-le d'abord comme ci-dessous : c'est possible dès la tranche 2.
- **`implementing`** : les tests sont figés. Les rouvrir est une décision de l'utilisateur (en `minimal`, la tienne), sauf en `light` et `minimal` pour **ajouter** un test, ou en reformuler un sans changer ses assertions, sur un point de revue ou de surapprentissage à traiter `test ajouté` : rouvre alors sans demander son accord, par `atelier reopen-tests --ai <raison>`, et dis-le. Il en va de même dans ces deux niveaux pour le retrait d'une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB` ; en `full`, demande son accord avant de rouvrir pour ce retrait (options : rouvrir et retirer, recommandé ; ne pas rouvrir, et la preuve reste dans la suite, signalée en `RB` par la revue, qui ne l'admet pas en exception : pour la garder, voir `/atelier:review` §3), sauf s'il l'a déjà donné, puis rouvre sans `--ai`. La marche à suivre autour de la réouverture (dernier lancement, trace avant de rouvrir) : « Retirer une preuve ponctuelle » de `/atelier:build`.

En `full` et `light`, modifier ou retirer une **assertion figée** arrête la skill pour l'utilisateur, avec les options, ta recommandation et leur conséquence (modifier parce que le test est faux, amender d'abord la spec par `/atelier:amend`, ou laisser le test tel quel), sauf si l'utilisateur l'a lui-même déjà décidé pour cette assertion (sa décision en argument ou dans la conversation, choix d'une option que tu lui as présentée compris ; une raison que Claude passe sans qu'il l'ait choisie ne compte pas). Seule exception : le retrait d'une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB`, qui suit la puce `implementing` ci-dessus ; une correction qui demande d'**amender la spec** l'arrête aussi (`/atelier:amend`).

Rouvrir des tests figés :
1. La raison : prends-la si elle est dans les arguments ou déjà donnée dans la conversation (en `light` et `minimal`, l'identifiant du point à traiter `test ajouté` et sa raison, l'AC visé, suffisent : ne les redemande pas). Sinon, en `full` et `light`, ne pose pas de question ouverte : propose à l'utilisateur, avec ta recommandation et la conséquence de chacune, de rouvrir pour la raison que tu tires du contexte (que tu formules : cas oublié, test faux, spec amendée, point de revue), de rouvrir pour une autre qu'il donne, ou de ne pas rouvrir (les tests restent figés, rien ne change). Sans raison choisie, ne rouvre pas.
2. `atelier reopen-tests [--ai] <raison>` : vide `tests_commit` s'il est renseigné et ajoute à la spec l'entrée « tests rouverts (gel quitté : <hash>) : <raison> », ou « tests rouverts (gel quitté : <hash>) (Claude) : <raison> » avec `--ai`. `--ai` marque une réouverture que tu décides sans l'utilisateur (en `light`, pour un test ajouté ou le retrait d'une preuve ponctuelle nommée ; en `minimal`, pour toute raison) : elle ne rend pas la tranche reprise, et le commit de `build` peut se faire sans question ; toute réouverture que l'utilisateur a décidée ou approuvée se fait sans `--ai`. Elle efface aussi les traces de relecture des tests et du surapprentissage : le regel demande un nouveau passage de `test-reviewer` (§3), et `/atelier:build` relancera `overfit-checker`. Elle refuse une deuxième réouverture avant le regel (« tests déjà rouverts »).
3. Commite aussitôt la spec seule : `atelier commit-docs <ID> 'reopen tests' "<dossier du chantier>/spec.md"`.
4. Va à l'étape 1, en ne traitant que ce que la raison justifie.

Puis :
- Si en cours de route le TDD s'avère inadapté (ex. rendu purement visuel), ne contourne pas : propose à l'utilisateur `atelier set-tdd yes|no <raison>`, tracé dans la spec, avec les options, ta recommandation et leur conséquence. C'est sa décision en `full` et `light` ; en `minimal`, la tienne pour une tranche numérotée d'un chantier à plusieurs tranches. Dans un chantier en tranches, elle ne change que la tranche courante ; elle est refusée si les tests de la tranche sont figés, et `no` l'est pendant une réouverture. Corrige aussi `plan.md` en parallèle (« TDD : … » de la tranche ; en `minimal`, « TDD : non (raison) » dans un chantier `tdd: yes`), avec une entrée dans `decisions.md`. Après la commande, commite aussitôt la spec, `plan.md` et `decisions.md` : `atelier commit-docs <ID> 'set tdd' "<dossier du chantier>/spec.md" "<dossier du chantier>/plan.md" "<dossier du chantier>/decisions.md"`.

## Tests de la tranche seulement

Les `AC` de la tranche en cours sont `workItem.sliceCriteria` de `atelier status --json` (ne les lis pas dans `plan.md` ; « aucun » pour une liste vide ; `null` pour un `EPIC`, un `SPIKE` sans TDD ou un chantier sans spec). Pour un chantier à plusieurs tranches, n'écris **que leurs tests**, et la preuve ponctuelle que le plan (ou la spec, sans plan) fait écrire dans la tranche : les tests des tranches suivantes s'écriront après la revue de celle-ci, avec ce qu'elle aura appris. Le reviewer le vérifie.

Les tests des tranches précédentes (et ceux du projet antérieurs au chantier) restent figés : on **ajoute** des tests, on ne modifie ni ne supprime les leurs (seule exception : le retrait d'une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB`). Un test peut seulement **se déplacer à l'identique** (autre place, autre fichier, fichier d'origine supprimé ; par exemple pour une scission, voir « Ranger les tests » dans `agents/test-writer.md`) sans réouverture : `atelier freeze-tests` accepte une ligne retirée qui réapparaît ajoutée ailleurs dans les tests, espaces ignorés, et refuse celle qui ne réapparaît pas, en citant les lignes. En déplaçant, laisse les lignes d'origine telles quelles (en particulier les imports du fichier quitté, qu'on ne raccourcit pas) et recopie chaque ligne entière à l'identique ; nettoyer un import devenu inutile demande une réouverture (`/atelier:write-tests <raison>`). Si la vérification de style refuse les imports inutilisés, fais la scission par une réouverture.

## Ajouter, modifier, supprimer un test

- **Ajouter** un test (cas oublié, remarque de revue) est normal.
- **Modifier** un test existant seulement s'il était faux, ou si la spec a été amendée (`/atelier:amend`).
- **Supprimer** un test seulement si un critère a disparu, donc après un amendement. Seule exception : le retrait d'une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB`.

Dans le doute, en `full` et `light`, demande à l'utilisateur avant de modifier ou de supprimer, avec les options, ta recommandation et leur conséquence. En `light`, ajouter un test ne demande pas son accord ; modifier ou supprimer une assertion figée, toujours, sauf s'il l'a déjà décidé pour cette assertion, ou pour le retrait d'une preuve ponctuelle ci-dessus (§0).

## 1. Écrire les tests à partir des paires entrée / sortie attendues

**Délégation.** Les étapes 1 et 2 (écrire les tests, vérifier qu'ils échouent) sont confiées à un sous-agent `atelier:test-writer` neuf, lancé neuf à chaque passage dans ces étapes, y compris après une réouverture. Ses règles d'écriture (étiquette hors compagnon, lien test ↔ critère dans `plan.md` en compagnon, selon le type, rangement, preuves ponctuelles, échec pour la bonne raison) sont dans `agents/test-writer.md`, seule source : tu ne les recopies pas, tu en vérifies le résultat. Tu ne les exécutes pas toi-même.

En compagnon (`mode` de `atelier status --json` vaut `companion`), c'est toi qui écris dans le `plan.md` du chantier, sous la tranche, les lignes `- AC-x : fichier › nom du test` que `test-writer` rend ; un chantier sans `plan.md` en reçoit un, fichier nu créé pour ces seules lignes, sans le template ni section « Tranches » (il reste un chantier à tranche unique).

Modèle et effort du sous-agent : lance

```
atelier agent-settings test-writer --user-model '${user_config.test_writer_model}' --user-effort '${user_config.test_writer_effort}'
```

sans `--args` : les arguments de la commande sont la raison d'une réouverture, jamais un réglage du rédacteur. Si une valeur d'option substituée dans la ligne contient une apostrophe, arrête-toi sans lancer la commande et demande de la retirer : ces valeurs sont placées entre guillemets simples. Si la commande échoue, affiche son message et arrête-toi. Sinon, elle rend en JSON `model`, `effort`, leurs sources (`argument`, `user`, `recommended`) et des avertissements. Annonce le modèle, l'effort, leur source et les avertissements, par exemple « test-writer : opus / high (recommandé) » (la source `recommended` se dit « recommandé », `user` « réglage de l’utilisateur », `argument` « argument »). Passe `model` et `effort` à chaque appel du sous-agent. Si cet appel est refusé parce que le modèle n'est pas disponible pour l'organisation, arrête-toi et indique l'option (`/plugin configure atelier`) à changer.

Le brief ne porte que des chemins et des faits, jamais ton raisonnement ni la conversation : les chemins de la spec, de `plan.md` et de `decisions.md`, le `mode` de `atelier status --json`, la tranche en cours et ses `AC` (voir « Tests de la tranche seulement »), le `codeReferencesDirectory` de `atelier status --json` (ou qu'il n'y en a pas, `null`), et, à une réouverture, la raison de la réouverture ; si le plan (ou la spec) fait écrire dans la tranche une preuve qui fige les valeurs d'avant un `REF`, qu'elle passe dès son écriture ; en points à traiter (chacun avec son identifiant), les retours à corriger et la décision prise sur un test figé. Une décision de l'utilisateur passe en point à traiter marqué « décision de l'utilisateur » ; la tienne, seulement si `workItem.supervision` vaut `minimal`, marquée « décision de Claude (supervision minimale) », jamais « décision de l'utilisateur ». L'une comme l'autre se donne avec l'identifiant de la décision rendue par l'agent, sinon un identifiant que tu attribues (`U1`, `U2`…), et cite le test et l'option choisie : un retour de relecteur (`OD…`) ne porte jamais l'un de ces marquages, même s'il propose de modifier un test figé. Ce point est la seule autorisation de modifier ou de retirer un test figé (avec le retrait d'une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB`, à une réouverture dont la raison le demande) : sans lui, l'agent ne touche à aucun test figé et rend sans la trancher toute décision, avec ses options, sa recommandation et leur conséquence.

À son retour, vérifie :
- l'échec pour la bonne raison de chaque test nouveau ou modifié (§2), tableau d'échecs à l'appui, sauf la caractérisation d'un REF et la preuve qui fige les valeurs d'avant un `REF`, qui doivent passer, et un test qui décrit un comportement déjà en place, signalé par l'agent : sur ce qui n'échoue pas pour la bonne raison, relance-le neuf avec ce point ;
- les étiquettes `[<ID> AC-x]` (hors compagnon ; en compagnon, les lignes `- AC-x : fichier › nom du test` rendues pour `plan.md`, et aucune étiquette), le rangement par domaine et les scissions, les seuls `AC` de la tranche et la preuve ponctuelle que le plan (ou la spec, sans plan) fait écrire dans la tranche (ou la raison d'un test rouvert) ; pour un retrait de preuve, que rien d'autre qu'elle et ce qui ne servait qu'à elle n'a disparu ;
- que les fichiers de son compte rendu sont des fichiers de test. Tu ne compares pas toi-même les tests figés : hors réouverture, `atelier freeze-tests` refuse au gel une ligne retirée d'un test d'une tranche précédente et fait foi ; en tranche 1 et pendant une réouverture, aucune commande ne compare les tests existants : l'interdiction écrite dans `test-writer` et la revue de code en tiennent lieu.

S'il signale l'absence du `README.md` des références, dis-le à l'utilisateur, une seule fois, sans t'arrêter ni poser de question.

Soumets chaque décision qu'il rend à l'utilisateur avec les options, ta recommandation et la conséquence de chacune (en `minimal`, tranche-la). Un test de chantier que ni le plan ni la spec ne nomme, rendu comme décision, suit la même règle : accepté comme preuve ponctuelle, inscris-la au plan et commite avant qu'elle soit écrite ; en `minimal`, ton entrée `(Claude)` la cite en code en ligne, sous la forme exacte `fichier › nom` du plan. Sans plan (en compagnon, un `plan.md` créé pour les seules lignes du lien vaut « sans plan »), l'inscrire demande d'amender la spec (`/atelier:amend`), à tous les niveaux. Applique le choix en relançant un `atelier:test-writer` neuf (même brief, le choix en point à traiter, avec l'identifiant de la décision), puis vérifie son retour comme ci-dessus ; consigne le choix dans `decisions.md` s'il change quelque chose (en `minimal`, toujours : voir en tête) (contexte, option écartée, conséquence).

## 2. Lancer les tests et confirmer qu'ils échouent

**N'écris toujours aucune implémentation.** L'agent lance les tests et vérifie que chaque test nouveau ou modifié échoue pour la bonne raison (règles dans `agents/test-writer.md`), sauf la caractérisation d'un REF et la preuve qui fige les valeurs d'avant un `REF` (elles doivent passer) et un test qui décrit un comportement déjà en place (l'agent le signale). À son retour, contrôle son tableau : test, `AC` couvert, résultat, raison de l'échec, et les tests qui passent sans raison (critère déjà satisfait, ou test qui ne teste rien). Présente le tableau à l'utilisateur.

## 3. Faire relire, puis commiter et figer les tests

Les tests sont la spécification exécutable du chantier. Le sous-agent `atelier:test-reviewer` les relit à **tous les niveaux** de supervision, au premier gel comme au regel après une réouverture ; en `full`, l'utilisateur les relit ensuite. Si `workItem.supervision` vaut `null`, la skill s'est arrêtée dès le §0. Pour corriger le problème, l'utilisateur modifie la configuration du projet (le fichier que nomme le problème, que seul lui écrit) ou la spec, par amendement.

### Relecture par `test-reviewer`

Modèle et effort du sous-agent : lance

```
atelier agent-settings test-reviewer --user-model '${user_config.test_reviewer_model}' --user-effort '${user_config.test_reviewer_effort}'
```

sans `--args` : les arguments de la commande sont la raison d'une réouverture, jamais un réglage du relecteur. Si une valeur d'option substituée dans la ligne contient une apostrophe, arrête-toi sans lancer la commande et demande de la retirer : ces valeurs sont placées entre guillemets simples. Si la commande échoue, affiche son message et arrête-toi. Sinon, elle rend en JSON `model`, `effort`, leurs sources (`argument`, `user`, `recommended`) et des avertissements. Annonce le modèle, l’effort, leur source et les avertissements, par exemple « test-reviewer : opus / high (recommandé) » (la source `recommended` se dit « recommandé », `user` « réglage de l’utilisateur », `argument` « argument »). Passe `model` et `effort` à l’appel du sous-agent. Si cet appel est refusé parce que le modèle n'est pas disponible pour l'organisation, arrête-toi et indique l'option (`/plugin configure atelier`) à changer.

Établis ensuite, avant de lancer le relecteur, les listes à lui transmettre : lance `atelier new-tests --json`. Elle calcule elle-même le point de départ, les tests nouveaux et les fichiers à relire en entier : tu ne les déduis jamais de git. Sa sortie est du JSON : `testsStart` (`commit`, `origin`), `tests`, `wholeFiles` et, le cas échéant, `warning`.
- Si `warning` est présent, affiche-le à l'utilisateur.
- Si la commande sort en erreur (code 2), son JSON porte `error.reason` et `error.message` : **arrête-toi**, cite le motif et le message, et ne lance ni le relecteur ni le gel tant que ce n'est pas réglé. Pour `default-branch-unknown`, recommande à l'utilisateur d'appliquer ce que dit le message, qui nomme le remote concerné (par exemple `git fetch` puis `git remote set-head <remote> --auto`, ou `git remote rename` quand plusieurs remotes sont en cause) ; pour `remote-unchosen`, recommande ce que dit le message, qui nomme les remotes en cause : renommer en `origin` celui à utiliser (`git remote rename`) ou régler le suivi de la branche d'intégration (`git branch --set-upstream-to`) ; pour les autres motifs, c'est à lui de corriger l'état du dépôt ou de la spec que décrit le message.
- Un code de sortie non nul sans JSON lisible (par exemple faute de chantier actif ou de configuration) est aussi un arrêt : cite le message affiché.

Puis lance `atelier:test-reviewer` une seule fois, avec :
- les chemins de la spec et de `plan.md`, la tranche en cours et ses `AC` (voir « Tests de la tranche seulement ») ;
- les fichiers de test ;
- le `codeReferencesDirectory` de `atelier status --json`, ou qu'il n'y en a pas (`null`) ;
- `languageInstruction` d'`atelier status --json`, telle quelle ;
- le `mode` de `atelier status --json` (le relecteur n'a pas Bash) : en compagnon (`mode` vaut `companion`), les tests ne portent aucune étiquette et le lien test ↔ critère est lu dans les lignes `- AC-x : fichier › nom du test` de `plan.md`, que tu écris avant de le lancer (en créant `plan.md`, fichier nu sans le template, s'il n'existe pas) ;
- **les listes que rend `atelier new-tests --json`**, telles quelles : `tests` (les tests écrits depuis le dernier gel, chacun avec son `file` et son `name`) et `wholeFiles` (les fichiers « à relire en entier », chacun avec ses `reasons`). Transmets toujours les deux, « aucun » pour une liste vide ; dis-lui que, pour un fichier de `wholeFiles`, il relit chaque test et que toute correction touchant un test de ce fichier est une décision ;
- au regel après une réouverture, la raison de la réouverture (les arguments de la commande ou l'entrée « tests rouverts » de la spec).

Juste après son passage, enregistre-le : `atelier record-review test-reviewer`, puis lance la commande `atelier commit-docs` qu'elle affiche, qui commite la spec seule. Ce commit précède celui des tests : `atelier freeze-tests` exige des tests dans le dernier commit, et refuse le gel sans cette trace, à tous les niveaux (une réouverture l'efface : le regel demande un nouveau passage).

Traite son retour sans le relancer, et sans jamais abaisser un classement (tu peux relever un point vers « décision ») :
1. **Corrections directes** : en `light` et `minimal`, fais-les sans poser de question (ajout ou renforcement de tests, reformulation d'un test nouveau sans changer ses assertions ; jamais la modification d'un test figé) ; en `full`, soumets-les d'abord à l'utilisateur, chacune avec sa correction, ta recommandation et la conséquence de ne rien faire, et ne fais que celles qu'il retient ; consigne dans `decisions.md` celles qu'il refuse. Confie les corrections retenues à un `atelier:test-writer` neuf (modèle, effort et brief de `test-writer` résolus au §1, avec les points à traiter et leurs identifiants), puis vérifie son compte rendu et que les tests touchés échouent « pour la bonne raison » (§2).
2. **Décisions** : soumets chacune à l'utilisateur avec ses options, ta recommandation et la conséquence de chacune (dont celle de ne rien faire) ; en `minimal`, tranche-la. Puis applique le choix, en le confiant à un `atelier:test-writer` neuf si des tests changent (même brief), et vérifie qu'ils échouent pour la bonne raison (§2). Consigne dans `decisions.md` celles qui changent quelque chose (en `minimal`, toutes : voir en tête) (contexte, option écartée, conséquence).
3. **Informations** : rapporte-les à l'utilisateur sans t'arrêter.

Ne signale pas, et ne soumets pas à décision, le retrait d'une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB`.

### En `full` : relecture humaine, après `test-reviewer`

**Arrête-toi et demande à l'utilisateur de relire les tests**, tels que la relecture de `test-reviewer` les a laissés, avec les options, ta recommandation et leur conséquence : les commiter et les figer tels quels (suite : `/atelier:build`), ou en corriger qu'il nomme. Confie ses retours à un `atelier:test-writer` neuf (même brief, chaque retour comme point à traiter), puis vérifie l'échec pour la bonne raison (§2). Passe ensuite au commit et au gel ci-dessous, seulement quand l'utilisateur s'en déclare satisfait.

### En `light` et `minimal`

L'utilisateur n'est pas sollicité pour relire les tests : passe au commit et au gel ci-dessous (ici, seules les décisions du relecteur lui reviennent, en `light` ; rien en `minimal`).

### Commit et gel

Seulement quand les tests sont relus, et le passage de `test-reviewer` enregistré et commité (en `full`, quand l'utilisateur s'en déclare satisfait) :
1. Commite **les tests seuls**, prefix `test`, scope du domaine testé, description `add failing tests for AC-1..AC-n` (les `AC` de la tranche ; `add characterization tests` pour un REF ; après une réouverture, une description de ce qui change, ex. `cover AC-4 empty budget`). En compagnon, la description va au dépôt du client : elle décrit le comportement testé (`add failing tests for budget limits`) et ne cite aucun identifiant du compagnon (`AC-x`, `RB2`, `OD3`…).
2. Fige-les : `atelier freeze-tests`. La commande refuse s'il reste des tests non commités, si le dernier commit ne contient pas de test, sans trace de relecture par `test-reviewer` (reprends alors la relecture ci-dessus), si une ligne d'un test d'une tranche précédente a été modifiée ou supprimée sans réouverture, un simple déplacement à l'identique étant accepté (elle liste les fichiers et leurs premières lignes non retrouvées : présente-les à l'utilisateur, avec les options, ta recommandation et leur conséquence : `/atelier:amend` et / ou `/atelier:write-tests <raison>`, ou rétablir les lignes ; il décide, ou toi en `minimal` ; pas d'option pour passer outre), ou si le début de la tranche (`slice_base`) n'est plus un ancêtre de `HEAD` (seul l'utilisateur corrige ce champ). Après une réouverture, elle ajoute à la spec l'entrée « tests regelés : <hash> ».
3. La commande écrit `tests_commit` dans la spec (au premier gel, aussi `slice: 1`, et l'entrée de regel le cas échéant) : commite aussitôt la spec à chaque gel : `atelier commit-docs <ID> 'freeze tests' "<dossier du chantier>/spec.md"` ; en compagnon, ajoute-y `"<dossier du chantier>/plan.md"` (lignes du lien test ↔ critère de la tranche, `plan.md` créé pour elles s'il n'existait pas). Ajoute-y `"<dossier du chantier>/decisions.md"` s'il a changé. Rien de ce qu'écrit la commande ne reste non commité.
4. Indique la suite, sans la lancer (voir « Fin d'étape ») : `/atelier:build` (la tranche en cours ; à la revue du chantier, s'il reste du code à écrire ou à commiter, sinon `/atelier:review`). Conseille de repartir d'un contexte propre : les tests et le plan portent la mémoire.

Une fois figés, les tests ne sont plus modifiables par l'agent jusqu'à la prochaine réouverture par cette commande.

## Fin d'étape

- Cette commande ne lance jamais l'étape suivante : elle indique la commande (la « Suite » ci-dessus) et s'arrête. Traiter un point de sa propre étape par une autre commande d'étape (rouvrir les tests depuis `build`, faire corriger un point de revue par `build` ou `write-tests` depuis `review`) n'est pas enchaîner. Lancée par une autre commande d'étape pour traiter un point de celle-ci, elle lui rend la main au lieu de s'arrêter.
- Si l'utilisateur demande d'enchaîner plusieurs étapes (« continue », « fais tout »), propose `/atelier:autopilot` : n'enchaîne jamais toi-même. S'il demande explicitement l'étape suivante, lance-la comme une commande tapée à la main (à la main seulement ; menée par `step-runner` ou invoquée par l'autopilot en mode direct, jamais : l'autopilot enchaîne).
- Menée par un sous-agent d'étape (`step-runner`), cette commande n'interroge pas l'utilisateur : une question qui irait à lui au niveau de supervision effectif (ce qui attend sa réponse) est rendue telle quelle (options, recommandation, conséquence de chacune), sans rien trancher, et l'étape s'arrête en l'attendant ; une annonce ou une information (tableau présenté, commit annoncé) va dans le compte rendu final, sans arrêt ; le reste suit la commande et la supervision. Elle ne lance jamais une commande qui exige l'accord direct de l'utilisateur (`/atelier:amend`, `/atelier:sign`, `/atelier:close`, `/atelier:adr`) : elle rend la sollicitation qui y mène, avec la commande à taper.
- Lancée par `/atelier:autopilot` dans sa session (mode `direct`, sans `step-runner`), cette commande pose ses sollicitations directement à l'utilisateur, ne lance ni l'étape suivante ni une commande qui exige l'accord direct de l'utilisateur (`/atelier:amend`, `/atelier:sign`, `/atelier:close`, `/atelier:adr`), et rend la main à l'autopilot une fois son étape terminée.
