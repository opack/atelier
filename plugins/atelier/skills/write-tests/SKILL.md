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

**Nous faisons du développement piloté par les tests (TDD).** À cette étape, tu écris **uniquement des tests**. Tu n'écris **aucun code d'implémentation**, ni réel ni factice : pas de stub, pas de mock de la fonctionnalité à construire, pas de valeur codée en dur pour faire passer un test, même pour une fonctionnalité qui n'existe pas encore dans le code. Le hook d'atelier refuse d'ailleurs toute écriture hors des fichiers de test pendant cette phase.

## 0. Préalables

`atelier status --json` : il faut une spec **signée**. `slice` et `sliceCount` donnent la tranche en cours (`null` pour un chantier à tranche unique ; `"chantier"` pendant la revue du chantier). Hors EPIC, si `workItem.supervision` vaut `null`, arrête-toi sans supposer de niveau : cite `workItem.supervisionProblem` et demande à l'utilisateur de le corriger (voir §3) ; recommande `light` (le défaut) sauf intention contraire, et précise que la skill reste arrêtée tant que ce n'est pas corrigé. Puis, selon `testDrivenPhase` :
- **`none`** : l'utilisateur a choisi de ne pas mener ce chantier, ou cette tranche, en TDD (`tdd: no` du chantier, ou tranche déclarée « TDD : non » dans le plan, `slice_tdd: no`). Il n'y a ni phase « tests d'abord » ni gel : dis-le et propose `/atelier:build`, où les tests s'ajoutent avec le code.
- **`writing-tests`** : tests de la tranche en cours, ou tests déjà rouverts. Va à l'étape 1. Si un test d'une tranche précédente doit changer (argument fourni), rouvre-le d'abord comme ci-dessous : c'est possible dès la tranche 2.
- **`implementing`** : les tests sont figés. Les rouvrir est une décision de l'utilisateur.

Rouvrir des tests figés :
1. Demande la raison, sauf si elle est dans les arguments ou déjà donnée dans la conversation.
2. `atelier reopen-tests <raison>` : vide `tests_commit` s'il est renseigné et ajoute à la spec l'entrée « tests rouverts (gel quitté : <hash>) : <raison> ». Elle refuse une deuxième réouverture avant le regel (« tests déjà rouverts »).
3. Commite aussitôt la spec seule : `atelier commit-docs <ID> 'reopen tests' "<dossier du chantier>/spec.md"`.
4. Va à l'étape 1, en ne traitant que ce que la raison justifie.

Puis :
- Repère le framework de tests et les conventions du projet : emplacement, nommage, utilitaires de test existants. La commande de tests est dans `.claude/atelier.json`.
- Si en cours de route le TDD s'avère inadapté (ex. rendu purement visuel), ne contourne pas : propose à l'utilisateur `atelier set-tdd yes|no <raison>`, tracé dans la spec. C'est sa décision. Dans un chantier en tranches, elle ne change que la tranche courante ; elle est refusée si les tests de la tranche sont figés, et `no` l'est pendant une réouverture. Corrige aussi `plan.md` en parallèle (« TDD : … » de la tranche), avec une entrée dans `decisions.md`. Après la commande, commite aussitôt la spec seule : `atelier commit-docs <ID> 'set tdd' "<dossier du chantier>/spec.md"`.

## Tests de la tranche seulement

Pour un chantier à plusieurs tranches, lis dans `plan.md` les `AC` couverts par la tranche en cours et n'écris **que leurs tests** : ceux des tranches suivantes s'écriront après la revue de celle-ci, avec ce qu'elle aura appris. Le reviewer le vérifie.

Les tests des tranches précédentes (et ceux du projet antérieurs au chantier) restent figés : on **ajoute** des tests, on ne modifie ni ne supprime les leurs. Un test peut seulement **se déplacer à l'identique** (autre place, autre fichier, fichier d'origine supprimé ; par exemple pour une scission, voir « Scission » à l'étape 1) sans réouverture : `atelier freeze-tests` accepte une ligne retirée qui réapparaît ajoutée ailleurs dans les tests, espaces ignorés, et refuse celle qui ne réapparaît pas, en citant les lignes. En déplaçant, laisse les lignes d'origine telles quelles (en particulier les imports du fichier quitté, qu'on ne raccourcit pas) et recopie chaque ligne entière à l'identique ; nettoyer un import devenu inutile demande une réouverture (`/atelier:write-tests <raison>`). Si la vérification de style refuse les imports inutilisés, fais la scission par une réouverture.

## Ajouter, modifier, supprimer un test

- **Ajouter** un test (cas oublié, remarque de revue) est normal.
- **Modifier** un test existant seulement s'il était faux, ou si la spec a été amendée (`/atelier:amend`).
- **Supprimer** un test seulement si un critère a disparu, donc après un amendement.

Dans le doute, demande à l'utilisateur avant de modifier ou de supprimer.

## 1. Écrire les tests à partir des paires entrée / sortie attendues

Pars des critères d'acceptation de la spec : chaque `AC-x` donne une situation (entrée) et un résultat attendu (sortie).

- **Pas de test pour le principe** : un test par comportement qui compte, pas de test redondant ni de test de détail d'implémentation.
- **Étiquette** : quel que soit le type de chantier (FEAT, FIX, TEC, REF…), le nom de tout test issu d'un critère se termine par l'étiquette `[<ID> AC-x]`, identifiant du chantier compris (`refuse un montant négatif [FEAT-12 AC-2]`, ou `[FEAT-12 AC-2, AC-3]` pour plusieurs critères) ; aucun autre identifiant de critère dans le nom. Si le framework refuse l'étiquette telle quelle dans le nom, mets-la dans un commentaire sur la ligne au-dessus de la déclaration du test, avant ses décorateurs ou annotations.
- **FEAT** : au moins un test par `AC-x` de la tranche.
- **FIX** : un test qui reproduit le bug, lié à l'`AC` de non-régression par son étiquette.
- **TEC** : un test par `AC-x` testable, avec son étiquette ; un critère que la spec dit vérifié hors test (revue, CI, déploiement, mesure) n'en demande pas.
- **REF** : des **tests de caractérisation** qui figent le comportement actuel. Chacun porte l'étiquette de l'`AC` du « Critère de fin » qu'il protège. Exception à l'étape 2 (les tests échouent d'abord) : eux doivent **passer** dès maintenant, puisque le code existe et ne doit pas changer de comportement.

Rangement :
- **Domaine** : le comportement observable ou la partie du code que le test vérifie, jamais le chantier qui l'écrit. Chaque test va dans le fichier de tests de son domaine, jamais dans un fichier propre au chantier. Si le projet est déjà rangé par domaine, suis son rangement ; s'il n'est pas rangé par domaine (fichier unique, fichier par ticket ou par chantier), crée le fichier du domaine, nommé d'après le module ou le comportement testé.
- **Scission** : quand le fichier de tests du domaine dépasse déjà 400 lignes, ou les dépasserait avec tes ajouts, crée `<domaine>-<sous-domaine>` et déplace-y, à l'identique (sans les réécrire ni les renommer), tous les tests existants de ce sous-domaine avant d'y ajouter les nouveaux : un sous-domaine ne vit jamais dans deux fichiers.

Règles :
- Teste le comportement observable, pas l'implémentation.
- Ne mocke pas la couche testée. Les dépendances externes (réseau, horloge, base) peuvent être simulées.
- Importe le code à tester depuis l'emplacement où il **devra** exister, même s'il n'existe pas encore.

## 2. Lancer les tests et confirmer qu'ils échouent

Lance les tests. **N'écris toujours aucune implémentation.**

Pour chaque test nouveau ou modifié (tout type, sauf les tests de caractérisation d'un REF), vérifie qu'il échoue **pour la bonne raison** :
- bonne raison : l'assertion métier échoue, ou le module / la fonction à construire n'existe pas encore ;
- mauvaise raison : erreur de syntaxe, de configuration, d'import d'un module qui existe déjà, test mal écrit. Corrige alors le **test**, jamais en ajoutant du code de production.

Après une réouverture, les tests déjà satisfaits par l'implémentation existante passent : c'est normal. Seuls les tests nouveaux ou modifiés doivent échouer, sauf s'ils décrivent un comportement déjà en place (dis-le).

Présente un tableau : test, `AC` couvert, résultat, raison de l'échec. Signale tout test qui passe sans raison : le critère est déjà satisfait, ou le test ne teste rien.

## 3. Faire relire, puis commiter et figer les tests

Les tests sont la spécification exécutable du chantier. Qui les relit dépend du niveau de supervision (`workItem.supervision` de `atelier status --json`) : si elle vaut `null` (problème dans `workItem.supervisionProblem`), arrête-toi dès le §0 sans supposer de niveau : cite le problème et demande à l'utilisateur de le corriger (la configuration du projet, le fichier que nomme le problème, que seul lui écrit ; la spec, par amendement) ; recommande `light` (le défaut) sauf intention contraire, et précise que la skill reste arrêtée tant que ce n'est pas corrigé.

### En `full` : relecture humaine

**Arrête-toi et demande à l'utilisateur de relire les tests.** Corrige-les selon ses retours, puis relance-les. Le relecteur de tests n'est pas lancé. Passe ensuite au commit et au gel ci-dessous, seulement quand l'utilisateur s'en déclare satisfait.

### En `light` et `minimal` : relecteur de tests

L'utilisateur n'est pas sollicité pour relire les tests : le sous-agent `atelier:test-reviewer` les relit à sa place, au premier gel comme au regel après une réouverture.

Modèle et effort du sous-agent : lance

```
atelier agent-settings test-reviewer --user-model '${user_config.test_reviewer_model}' --user-effort '${user_config.test_reviewer_effort}'
```

sans `--args` : les arguments de la commande sont la raison d'une réouverture, jamais un réglage du relecteur. Si une valeur d'option substituée dans la ligne contient une apostrophe, arrête-toi sans lancer la commande et demande de la retirer : ces valeurs sont placées entre guillemets simples. Si la commande échoue, affiche son message et arrête-toi. Sinon, elle rend en JSON `model`, `effort`, leurs sources (`argument`, `utilisateur`, `recommandé`) et des avertissements. Annonce le modèle, l’effort, leur source et les avertissements, par exemple « test-reviewer : opus / high (recommandé) ». Passe `model` et `effort` à l’appel du sous-agent. Si cet appel est refusé parce que le modèle n'est pas disponible pour l'organisation, arrête-toi et indique l'option (`/plugin configure atelier`) à changer.

Lance `atelier:test-reviewer` une seule fois, avec :
- les chemins de la spec et de `plan.md`, la tranche en cours et ses `AC` ;
- les fichiers de test ;
- **la liste des seuls tests écrits depuis le dernier gel** :
  - **Définition** : un test est nouveau si aucun test du même nom, étiquette `[<ID> AC-x]` mise à part, n'existe dans aucun fichier de test au point de départ ; un test renommé par ajout d'étiquette ou déplacé d'un fichier à un autre (scission comprise) n'est pas nouveau. Un test existant modifié depuis n'est jamais dans la liste, même si seules des lignes changent : il est figé, le relecteur ne doit pas croire pouvoir le corriger librement.
  - **Point de départ** : le hash qui suit « gel quitté : » dans la dernière entrée « tests rouverts » de la section « Amendements » de la spec, seulement si aucune entrée « tests regelés » ne la suit (réouverture en cours) ; sinon `slice_base` de la spec ; sinon `git merge-base HEAD <base>`, la base se choisissant comme au §2 de `/atelier:review` pour la tranche 1. Dans ce dernier cas, si `workItem.baseBranch` de `atelier status --json` vaut `null`, arrête-toi : la branche par défaut est inconnue ; recommande `git remote set-head origin --auto` ; le relecteur n'est pas lancé et les tests ne sont pas figés tant que ce n'est pas réglé.
  - **Recette** : à la racine du code (`codeRoot` de `atelier status --json`), pas dans un compagnon. Les fichiers de test sont ceux que donnent `git diff --no-renames --name-only <point de départ>` et `git ls-files --others --exclude-standard`, filtrés par `testPaths` de `<atelierRoot>/.claude/atelier.json` ou, sans cette clé, par les fichiers de test du projet repérés au §0 (emplacement, nommage). Lis les déclarations dans `git diff --no-renames <point de départ> -- <fichiers suivis>` pour les fichiers suivis (`--no-renames` : un fichier renommé ou vidé par une scission garde ses déclarations retirées visibles), dans le fichier entier pour les non suivis, en appliquant la même règle du nom.
  - **Transmission** : transmets toujours la liste, « aucun » si elle est vide ;
- au regel après une réouverture, la raison de la réouverture (les arguments de la commande ou l'entrée « tests rouverts » de la spec).

Traite son retour sans le relancer, et sans jamais abaisser un classement (tu peux relever un point vers « décision ») :
1. **Corrections directes** : fais-les sans poser de question (ajout ou renforcement de tests, jamais la modification d'un test figé), puis repasse la vérification « échoue pour la bonne raison » du §2 pour les tests touchés.
2. **Décisions** : soumets chacune à l'utilisateur avec ses options, ta recommandation et la conséquence de chacune (dont celle de ne rien faire), puis applique son choix et repasse la vérification du §2 si des tests changent. Consigne dans `decisions.md` celles qui changent quelque chose (contexte, option écartée, conséquence).
3. **Informations** : rapporte-les à l'utilisateur sans t'arrêter.

Ne signale pas, et ne soumets pas à décision, le retrait d'une preuve ponctuelle nommée au plan ou à la spec.

Puis, sans demander à l'utilisateur de relire les tests, passe au commit et au gel ci-dessous (en `light` et `minimal`, il n'a d'autre sollicitation ici que les décisions du relecteur).

### Commit et gel

Seulement quand les tests sont relus (en `full`, quand l'utilisateur s'en déclare satisfait) :
1. Commite **les tests seuls**, prefix `test`, scope du domaine testé, description `add failing tests for AC-1..AC-n` (les `AC` de la tranche ; `add characterization tests` pour un REF ; après une réouverture, une description de ce qui change, ex. `cover AC-4 empty budget`).
2. Fige-les : `atelier freeze-tests`. La commande refuse s'il reste des tests non commités, si le dernier commit ne contient pas de test, si une ligne d'un test d'une tranche précédente a été modifiée ou supprimée sans réouverture, un simple déplacement à l'identique étant accepté (elle liste les fichiers et leurs premières lignes non retrouvées : présente-les à l'utilisateur, qui décide de `/atelier:amend` et / ou `/atelier:write-tests <raison>` ; pas d'option pour passer outre), ou si le début de la tranche (`slice_base`) n'est plus un ancêtre de `HEAD` (seul l'utilisateur corrige ce champ). Après une réouverture, elle ajoute à la spec l'entrée « tests regelés : <hash> ».
3. La commande écrit `tests_commit` dans la spec (au premier gel, aussi `slice: 1`, et l'entrée de regel le cas échéant) : commite aussitôt la spec seule, à chaque gel : `atelier commit-docs <ID> 'freeze tests' "<dossier du chantier>/spec.md"`. Rien de ce qu'écrit la commande ne reste non commité.
4. Indique la suite : `/atelier:build` (la tranche en cours). Conseille de repartir d'un contexte propre : les tests et le plan portent la mémoire.

Une fois figés, les tests ne sont plus modifiables par l'agent jusqu'à la prochaine réouverture par cette commande.
