# 5. Implémentation

Objectif : écrire le code qui satisfait la spec, tranche par tranche, avec des contrôles que l’agent ne peut pas ignorer.

## Avec atelier

```text
/atelier:build
```

atelier travaille sur la tranche en cours (`/atelier:status` l’indique : « Tranche 2/3 »). `implementer` reçoit les AC de la tranche (`workItem.sliceCriteria` d’`atelier status --json`).

Un `SPIKE` sans TDD est hors du découpage en tranches : rien n’enregistre les tranches faites. La tranche se nomme en argument, `/atelier:build <tranche>`. Sans argument, si le plan a plusieurs tranches, la commande s’arrête, les liste et demande laquelle, sans en recommander une. En fin d’étape, elle propose `/atelier:build <tranche>` pour une autre tranche au choix de l’utilisateur, ou `/atelier:close`.

Le code est écrit par le sous-agent `implementer`. Son modèle et son effort se règlent en argument (`/atelier:build opus high`), au [plan](./conception#modele-et-effort-dans-le-plan), par option ou par la valeur recommandée : voir [Les sous-agents](../agent/modes).

## Les tests figés en TDD

1. **Ne pas modifier les tests.** Le hook refuse toute écriture dans un fichier de test. Le contrôle de fin détecte aussi un test modifié par une commande shell ou un commit. Seule exception : le retrait d’une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB` ([voir plus bas](#retrait-d-une-preuve-ponctuelle)). En TDD, ce retrait passe par la réouverture des tests ; le hook, lui, n’a pas d’exception.
2. **Itérer jusqu’au vert.** `implementer` code, lance les tests, corrige, recommence, sans solliciter l’utilisateur à chaque tour. Après chaque retour d’`implementer`, `/atelier:build` relance les contrôles et le relance avec les échecs ; le hook de fin de la session fait de même s’il voit encore du rouge.
3. **[Refactoriser](#la-passe-de-refactorisation)** le code de la tranche.
4. **Vérifier le surapprentissage.** Une fois la passe finie, le sous-agent `overfit-checker` vérifie que le code résout le problème de la spec, pas seulement les cas des tests : valeurs codées en dur, cas particuliers, entrées hors des tests. Il signale aussi le [code supprimable](./revue#code-supprimable) de la tranche. Un critère couvert par la seule preuve retirée n’est pas signalé comme non couvert quand `decisions.md` porte la trace du retrait. Ses points sont numérotés `OB1`… (bloquants), `OD1`… (à discuter), en continu sur tout le chantier (`atelier review-ids`), et classés comme ceux de la revue : bloquants, corrections directes, décisions, informations (voir [Classement des points](./revue#classement-des-points)). Chaque point retenu, reporté, accepté ou écarté est noté dans `decisions.md`. Chaque point arrive avec son bilan (coût de la correction, coût de la non-correction, verdict, et l’option la moins chère quand la correction est disproportionnée, voir [Bilan de chaque point](./revue#bilan-de-chaque-point)). En `full`, l’utilisateur tranche chaque point ; en `light`, l’agent fait les corrections directes sans demander à l’utilisateur et lui soumet les décisions et les bloquants ; en `minimal`, l’IA tranche tous les points. Chaque `OB` a de plus sa ligne dans `decisions.md`, seule forme que lit `atelier decisions` : `- OB3 : <traitement>`, avec les mots de [`review.md`](./revue#_3-traiter-chaque-point) (`Claude` en tête de parenthèse quand l’IA a tranché). `implementer` ne corrige que les points retenus. Relancé dans la même session après des corrections, `overfit-checker` fait une relance, dans la limite de passages comptée depuis le début de la commande (voir [Relance](./revue#relance)). Un [cas improbable](./revue#cas-improbable) reçoit le verdict « ne pas corriger ». Une réouverture des tests à la limite n’impose pas de nouveau passage. Son passage est enregistré par `atelier record-review overfit-checker` après la validation et le commit de la tranche, pour qu’une session coupée avant revienne à `/atelier:build` (une date dans l’en-tête de la spec, effacée par une réouverture des tests et au passage à la tranche suivante), et la spec est commitée aussitôt : sans cette trace, `atelier set-reviewed` refuse la revue d’une tranche en TDD. Si les tests sont figés, les contrôles verts, ce passage absent, le code de la tranche commité depuis le gel et la tranche non [reprise](#valider-puis-commiter), `/atelier:build` lance directement `overfit-checker`, sans relancer `implementer`, sauf pendant la revue du chantier, dont les corrections vont à `implementer`. Sinon, revue obsolète comprise, `implementer` est lancé comme d’habitude.
5. **Valider, puis commiter** : `/atelier:build` résume la tranche, puis commite (`implementer` ne commite pas), avec l’accord de l’utilisateur ou sans question, selon la supervision (voir [Valider, puis commiter](#valider-puis-commiter)).

::: warning La limite du TDD
`sum = () => 5` fait passer `assert.equal(sum(2, 3), 5)`. Aucun hook ne peut le détecter : c’est le rôle d’`overfit-checker` et de la revue.
:::

Si un test semble faux, `implementer` s’arrête (« Arrêt : test à revoir »), à tous les niveaux, et `/atelier:build` ne le relance pas tel quel. En `full` et `light`, il présente à l’utilisateur la raison de l’arrêt, avec les options, la recommandation de l’agent et leur conséquence : rouvrir les tests (`/atelier:write-tests <raison>`), [amender la spec](./amendement) si c’est elle qui est fausse, ou redonner une consigne à `implementer` si le test est juste. En `minimal`, l’IA choisit elle-même entre ces options et consigne son choix ; seul l’amendement arrête. En `light` et `minimal`, l’accord de l’utilisateur n’est pas demandé pour ajouter un test, ou le reformuler sans changer ses assertions ; en `light`, il l’est toujours pour modifier ou retirer une assertion figée, hors retrait d’une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB`.

Quand on corrige un point de revue, le commit le cite après l’identifiant du chantier (`fix(plugin): [TEC-15] RB2 …`).

La tranche commitée passe ensuite à sa [revue](./revue). C’est la validation de cette revue qui fait passer à la tranche suivante.

## Ranger le code

Le code va dans le module de son **domaine** : la partie du code qu’il porte, jamais le chantier qui l’a écrit. Quand le projet est déjà rangé par domaine, on suit ce rangement ; sinon on crée le module du domaine. Quand le module dépasse déjà 400 lignes, ou les dépasserait avec l’ajout, on le scinde comme un fichier de tests ([Tests d’abord](./tests#ranger-les-tests)) : un module `<domaine>-<sous-domaine>` reçoit, à l’identique, tout le code existant de ce sous-domaine, avant les nouveautés.

## Implémentation sans TDD

Ce cycle s’applique à un chantier `tdd: no` et à une tranche déclarée `TDD : non` d’un chantier en TDD. Dans cette tranche, les tests qu’on y écrit comptent comme du code de la tranche : ils ne sont pas figés. Ceux des tranches précédentes ne se modifient pas pour autant : aucun gel ne les protège ici, seule la revue, donc `implementer` s’arrête (« Arrêt : test à revoir ») plutôt que d’en retoucher un. Si la décision est de rouvrir ce test, la tranche [repasse d’abord en TDD](./tests#rouvrir-les-tests). Seule exception : le retrait d’une preuve ponctuelle nommée au plan (ou à la spec, sans plan), dans la tranche qui la retire ou sur un point `RB`. Un test seulement déplacé à l’identique n’est pas une modification : `implementer` ne s’arrête pas dans ce cas.

1. `implementer` implémente la tranche selon la spec et le plan.
2. Il ajoute des tests là où ils ont de la valeur : logique non triviale, cas limite fragile. Il écrit aussi la preuve ponctuelle que le plan (ou la spec, sans plan) fait écrire dans la tranche. Tout test ajouté se range dans le fichier de son domaine ; s’il est issu d’un critère, il porte l’étiquette `[<ID> AC-x]` hors compagnon (en compagnon, le lien test ↔ critère s’écrit dans le `plan.md` du chantier : `- AC-x : fichier › nom du test`, que `/atelier:build` écrit et commite d’après le compte rendu d’`implementer`), comme en [tests d’abord](./tests#ranger-les-tests). Pour scinder, `implementer` peut déplacer à l’identique des tests d’une tranche précédente, en laissant les lignes d’origine telles quelles : la revue vérifie ces déplacements.
3. Il itère jusqu’à ce que les contrôles soient verts, puis vient la [passe de refactorisation](#la-passe-de-refactorisation).
4. `/atelier:build` résume, puis il commite, avec l’accord de l’utilisateur ou sans question, selon la supervision (voir ci-dessous). Quand la tranche retire une preuve ponctuelle, son [retrait](#retrait-d-une-preuve-ponctuelle) suit ce commit, dans un commit à part.

## Les règles de lisibilité

Le code doit se relire et se maintenir. `implementer` y veille avec ou sans TDD, quand il écrit, pendant la [passe de refactorisation](#la-passe-de-refactorisation) et quand il corrige un point de relecture.

### Les références

Un projet peut fournir des [fichiers à imiter](../projet/pret-pour-ia#les-fichiers-de-reference). `/atelier:build` en transmet le dossier à `implementer`, qui lit leur `README.md` et les fichiers, et imite leur style (découpage, noms, commentaires), jamais une règle métier ni une API. Sans `README.md`, il lit les fichiers et signale son absence, que `/atelier:build` relaie une fois à l’utilisateur, sans s’arrêter. Sans dossier ou avec un dossier vide, les règles s’appliquent seules, sans avertissement.

### Les sept règles

1. La fonction principale se lit comme un sommaire ; les détails sont dans des fonctions nommées, placées selon l’usage du projet.
2. Un nom dit ce que la chose est dans le domaine, pas sa forme (`data`, `info`, `result`) ; ni une lettre seule, ni une phrase.
3. Un commentaire dit pourquoi, ou le contrat que la signature ne montre pas (cas `null`, erreur, exemple). S’il doit expliquer comment, le découpage est à revoir.
4. Aucun paramètre, option ni valeur rendue qui ne sert qu’à contourner un mauvais découpage.
5. Aucune protection contre un cas qui ne peut pas arriver.
6. Une valeur calculée qui ressert, ou une chaîne de calculs à manipuler ensuite, reçoit un nom ; pas une valeur évidente sur place.
7. Une ligne vide sépare les groupes de lignes qui produisent ensemble un résultat, jamais chaque instruction.

En cas de désaccord, une convention écrite du projet l’emporte, puis une référence, puis ces règles. Elles valent pour tout langage, sauf là où sa syntaxe ou son guide de style officiel dit le contraire. Une règle mécanique ou propre à un langage, comme les accolades, relève du linter du projet. Ces règles guident ce qui s’écrit et ne suffisent pas à justifier le retrait ou la fusion de code existant, qui suit la règle de la [passe de refactorisation](#la-passe-de-refactorisation) sur la [preuve](./revue#code-supprimable).

### La correction d’un point de relecture

`implementer` l’écrit selon ces règles et la relit avant de la rendre, sans passe supplémentaire. La réécriture de forme que demande un point de [clarté](./revue#clarte-du-code) se fait sans autre preuve. Une retouche qu’il ajoute de lui-même à sa correction demande un test qui exerce ce code ; sans test, il la laisse et signale ce qui reste peu clair.

## La passe de refactorisation

Avec ou sans TDD, quand `implementer` a écrit du code de la tranche pendant ce lancement de `/atelier:build`, une passe suit le premier vert :

1. **premier commit** du code vert, sans question ni push, une fois tranchées les décisions d’`implementer` (par l’utilisateur, ou par l’IA selon la supervision) ;
2. `implementer` réduit et clarifie ce code selon les [règles de lisibilité](#les-regles-de-lisibilite), y compris le code existant que la tranche rend inutile, sans toucher à aucun test. En cas de conflit entre ces deux buts, la clarté l’emporte, même si le code s’allonge. « Déjà minimal et clair, rien à reprendre » est un résultat valable ;
3. les contrôles sont relancés. Au moindre rouge, la version du premier commit est rétablie en entier et la passe abandonnée.

Il n’y a ni passe ni premier commit pour un `SPIKE`, une tranche qui ne touche aucun fichier de code (tests, Markdown, JSON, binaires et fichiers générés ne comptent pas), la correction d’un point de relecture, ou quand `implementer` n’a rien eu à écrire.

`implementer` ne retire de lui-même du code existant que sur [preuve](./revue#code-supprimable). Deux exceptions pour le code de la tranche, jusqu’à la fin de la passe : un ajout qu’aucune exigence ne sert se retire sans preuve ; clarifier le code écrit par la tranche (seulement renommer un élément interne, extraire ou déplacer une fonction (y compris pour regrouper du code répété sans toucher aux cas), aplatir une imbrication, retirer un commentaire devenu inutile) ne demande pas de test, à condition de ne retirer, fusionner ni modifier aucun cas, effet ou interface publique, la [règle de la réécriture](./revue#code-supprimable) s’appliquant au moindre doute. Le compte rendu cite l’un et l’autre. Clarifier du code existant demande toujours un test qui l’exerce et reste vert.

## Valider, puis commiter

`/atelier:build` résume la tranche : fichiers modifiés, tests passés, points de l’overfit-checker et leur traitement, décisions consignées dans `decisions.md` pendant la tranche et, après une passe, lignes de code avant et après, clarifications faites sans test et, toujours, une ligne sur le superflu laissé en place faute de preuve, même quand il n’y en a aucun. Après une correction, le résumé porte aussi le code qu’`implementer` signale comme encore peu clair. Ni ces clarifications, ni ce superflu, ni ce code encore peu clair n’empêchent un commit sans question. La validation porte sur la tranche entière, premier commit compris ; ce que la passe et les corrections ont changé ensuite part dans un second commit (`refactor`). Qui valide le commit dépend du [niveau de supervision](../fondations/supervision) :

- **`full`** : l’utilisateur, avec les options (commiter, puis passer à la revue ; ou reprendre un point nommé avant le commit), la recommandation de l’agent et leur conséquence ;
- **`light`** : l’agent commite sans question, puis annonce à l’utilisateur ce qu’il a commité, seulement si, pendant ce lancement de `/atelier:build`, aucun point de l’overfit-checker n’a été une décision, aucun bloquant n’a été levé, aucune autre décision n’a été soumise à l’utilisateur (décision d’`implementer`, écart au plan) et `implementer` ne s’est pas arrêté sur un test à revoir. Sinon, ou si la tranche est reprise, l’utilisateur valide comme en `full`. La tranche est reprise quand la spec a reçu, depuis le début de la tranche, une entrée décidée par l’utilisateur : un amendement, un changement de TDD ou une réouverture des tests (celle que l’IA fait seule pour ajouter un test ou retirer une preuve ponctuelle, marquée `(Claude)`, ne compte pas). C’est la CLI qui le dit (`resumedSlice` de `atelier status --json`), pas l’agent : le début de la tranche est son `slice_base`, sinon le commit qui a ajouté `plan.md`, sinon la création de la spec (en compagnon, le commit du compagnon qui a écrit `slice_base`), et un début illisible rend la tranche reprise. Pour des points de revue, le commit se fait sans question seulement si tous les points corrigés sont des corrections directes ; le [retrait d’une preuve ponctuelle](#retrait-d-une-preuve-ponctuelle) sur un point `RB` ne compte pas comme la correction d’un bloquant ;
- **`minimal`** : l’agent commite toujours sans question, tranche reprise et points de revue compris, puis annonce ce qu’il a commité. Ses décisions de la tranche sont commitées dans `decisions.md`, à part du code, avant la fin de l’étape.

## Retrait d’une preuve ponctuelle

Une [preuve ponctuelle](./tests#tests-du-projet-et-tests-de-chantier) nommée au plan (ou à la spec, sans plan) est retirée par `/atelier:build` dans la tranche que le plan désigne, ou sur un point `RB` de la [revue](./revue#tests-de-chantier-et-preuves-ponctuelles) :

1. **Lancer** la preuve une dernière fois. En échec, rien n’est retiré : l’échec se traite comme celui de tout test.
2. **Tracer** dans `decisions.md`, commité avant le retrait : fichier et nom, ce qu’elle prouvait, commit où elle figurait, résultat de ce lancement. La trace ne porte pas le marqueur `(Claude)` : l’accord est celui du plan ou de la spec validés. En `minimal`, quand une entrée `(Claude)` nomme déjà la preuve, la trace complète cette entrée : une entrée sans marqueur compterait comme un accord de l’utilisateur.
3. **Retirer** la preuve et ce qui ne servait qu’à elle (utilitaire, fixture, fichier devenu vide).

L’ordre dépend de la tranche :

- **En TDD** : code vert (après la [passe de refactorisation](#la-passe-de-refactorisation), s’il y en a une), dernier lancement et trace, réouverture des tests (`/atelier:write-tests`), retrait, relecture et regel, `overfit-checker`, puis validation et commit du code. Le commit cité est celui des tests figés où la preuve figurait : il ne contient pas le code final.
- **Sans TDD** : le retrait a son propre commit. Le code et la preuve sont commités d’abord ; après le dernier lancement, `implementer` retire la preuve, même écrite dans une tranche précédente, et ce retrait est commité à part.

Sur un point `RB`, le retrait vient après les autres corrections de code de la revue (sans TDD, déjà commitées) et se commite seul : sans TDD, dans son propre commit ; en TDD, dans le commit des tests de la réouverture, le code restant à commiter après le regel. En TDD, `overfit-checker` repasse ensuite, sauf à la revue du chantier d’un chantier en plusieurs tranches. La revue est enfin relancée.

En `full`, l’utilisateur donne son accord : à la réouverture des tests en TDD, à la validation du commit sans TDD (une seule question pour la tranche et le retrait). En `light` et `minimal`, l’agent retire sans question et l’annonce.

Quand une correction ultérieure touche ce qu’une preuve retirée vérifiait, l’agent la rejoue depuis le commit cité, sur le code corrigé, sans la remettre dans la suite, puis complète la trace. En [compagnon](../projet/compagnon#cycle-d-un-chantier-en-compagnon), la ligne du lien test ↔ critère de la preuve est en plus annotée.

## L’écart au plan

`plan.md` décrit ce qui a été fait. Si la tranche s’écarte du plan (fichier, approche, découpage), `plan.md` est mis à jour et la raison va dans `decisions.md`, tous deux commités par `atelier commit-docs` aussitôt après le commit de code qui s’écarte, jamais dans ce commit (dans un [compagnon](../projet/compagnon), ils vivent dans un autre dépôt). En `full`, l’écart revient à l’utilisateur ; en `light`, l’agent le décide et le consigne, sauf s’il touche le périmètre ou le TDD d’une tranche : il revient alors à l’utilisateur, et le commit de la tranche aussi ; en `minimal`, l’IA le décide, périmètre et TDD d’une tranche numérotée compris. Une preuve ponctuelle découverte en route fait exception : elle revient à l’utilisateur en `full` et `light`, à l’IA en `minimal` (entrée `(Claude)` qui la cite en code en ligne, `fichier › nom`), et s’inscrit au plan (ou à la spec, sans plan) avant d’être écrite ([Preuves ponctuelles](./conception#preuves-ponctuelles)).

## Les contrôles automatiques

Avant que l’agent ne rende la main, le hook de fin lance les contrôles de `.claude/atelier.json` (types, lint, tests) si du code a changé hors des chemins libres. Si un contrôle est rouge, l’agent continue.

- Un état déjà passé au vert n’est pas recontrôlé.
- Une [commande réduite](../guide/commande-reduite) peut ne lancer que les tests concernés par les fichiers changés ; la revue et la clôture exigent un vert complet.
- **Anti-boucle** : si l’agent bute sans rien changer, il est autorisé à s’arrêter, et l’échec est montré une fois à l’utilisateur. Un état connu comme rouge n’est pas recontrôlé.
- Du code modifié par le shell sans chantier signé est signalé, une fois par état de l’arbre de travail.

C’est ce qui remplace « je relance les tests moi-même plutôt que de croire le compte rendu de l’agent ». La CI doit tout de même rester la dernière barrière : atelier est un garde-fou, pas une barrière ([Garanties et limites](../reference/limites)).

## Le journal en cours de route

Une décision prise pendant l’implémentation (un choix de structure, une option écartée) va dans `decisions.md` : `implementer` la rend dans son compte rendu, `/atelier:build` la consigne. C’est ce qui alimentera le bilan. Une décision qui touche la spec, un test figé, une interface publique, ou le périmètre ou le TDD d’une tranche, ou un test de chantier que ni le plan ni la spec ne nomme, est d’abord soumise à l’utilisateur ; en `minimal`, l’IA la tranche et la consigne, et seuls l’amendement de la spec et le TDD du chantier arrêtent.

Une entrée écrite par l’IA sans l’accord de l’utilisateur, à tout niveau, porte le marqueur `(Claude)` dans son titre : `## AAAA-MM-JJ (Claude) : …`. Une entrée sans marqueur porte l’accord de l’utilisateur. En `full` et `light`, quand l’utilisateur valide le commit de la tranche, il valide aussi les décisions citées dans le résumé, et leur entrée perd le marqueur.

## Les zones à relire ligne à ligne

Paiement et abonnements, concurrence et transactions, règles de sécurité, authentification et autorisation, migrations de données, secrets. Sur ces zones, garder l’agent en validation manuelle et tout relire.
