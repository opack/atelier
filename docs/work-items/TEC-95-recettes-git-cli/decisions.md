# Décisions : TEC-95 Sortir les recettes git des skills vers la CLI

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-07 : chantier scindé, ancienne tranche 1 seule
- Contexte : la liste des tests nouveaux doit arriver dans `main` avant les lots d'EPIC-55 et d'EPIC-68 qui s'appuient dessus sans relecture humaine.
- Écarté : un seul TEC en trois tranches, parce qu'une seule PR ferait attendre la tranche utile derrière les doublons prose / code et les mesures du reviewer.
- Conséquence : TEC-96 (rattaché à EPIC-61, dépend de TEC-95) reprend les doublons et les mesures du reviewer.

## 2026-12-07 : une commande dédiée plutôt qu'un champ de `status --json`
- Contexte : RD18 de FEAT-74 visait `workItem.testsStart` ; calculer la liste dans `status` ralentirait le bandeau et les hooks.
- Écarté : un champ de `status --json`, pour cette raison.
- Conséquence : `atelier new-tests --json` rend `testsStart` ; `status` et le bandeau ne changent pas.

## 2026-12-07 : nouvel ADR plutôt qu'un amendement de l'ADR 0002
- Contexte : un ADR accepté ne se modifie pas, un nouveau le remplace (`site/projet/pret-pour-ia.md`).
- Écarté : un « amendement proposé » dans l'ADR 0002, parce que le statut du texte en vigueur deviendrait illisible.
- Conséquence : le nouvel ADR remplace la seule phrase « Le déroulé (…) reste dans les skills » ; l'ADR 0002 reçoit « Portée modifiée par ».

## 2026-12-08 : plan en six tranches, deux domaines purs et une commande
- Contexte : conception par le planner, validée par l'utilisateur.
- Écarté : tout ranger dans le domaine `tdd`, parce que `lib/tdd.mjs` (288 lignes) et `lib/cli/tdd.mjs` (240) dépasseraient 400 lignes ; un mode texte de la commande, parce que la skill est son seul consommateur.
- Conséquence : `lib/test-names.mjs`, `lib/new-tests.mjs`, `lib/cli/new-tests.mjs` ; tranches 1 à 4 en TDD, 5 (prose) et 6 (inventaire, ADR) sans TDD, vérifiées en revue.

## 2026-12-08 : la lecture des noms en tranche 1
- Contexte : `test/architecture.test.mjs` doit perdre sa `testNames` ; c'est un fichier de test figé.
- Écarté : une tranche ultérieure, parce que retirer des lignes d'un test figé y demanderait une réouverture ; en tranche 1, sans `slice_base`, le gel ne vérifie pas les lignes retirées.
- Conséquence : la tranche 1 livre la lecture lexicale et l'import par `architecture.test.mjs`.

## 2026-12-08 : la base du merge-base est celle de `baseRefOf`
- Contexte : la prose de `write-tests` renvoyait au §2 de `/atelier:review` ; le code a déjà sa règle (`baseRefOf`, partagée par `set-reviewed` et `check-commits`).
- Écarté : recoder la règle de `review` §2, parce qu'elle ferait une troisième source de vérité.
- Conséquence : deux écarts avec la prose, à reprendre dans la comparaison d'AC-6 : sans `origin/HEAD`, repli sur `origin/main` puis `main` au lieu d'un arrêt ; préférence pour la branche distante au lieu de la locale.

## 2026-12-08 : imports renommés de `node:test`, fichiers non JS, imbrication, absence de chantier
- Contexte : manques relevés par le planner (risque d'import renommé, points C, D, E).
- Conséquence :
  - un import de `node:test` autre que `describe`, `it`, `test` (renommé, espace de noms) met le fichier à relire en entier (tranche 1) ;
  - un fichier de `testPaths` qui n'est pas du JS (JSON, `.snap`), modifié, part en entier au relecteur : bruit accepté, côté sûr ;
  - « imbrication non établie » : tout bloc englobant une déclaration qui n'est pas le corps d'un `describe` (fonction, `for`, `if`) ;
  - sans chantier actif ni spec signée, la commande sort comme les autres (`requireActiveWorkItem`, texte, code 1), pas en JSON : la skill a déjà lu `atelier status`.

## 2026-12-08 : tranche 1, test d'imbrication corrigé par réouverture
- Contexte : le cas `if` du test d'imbrication s'appelait « sous condition », que le filtre `startsWith('dans ')` ne trouvait pas : test impossible à satisfaire.
- Conséquence : tests rouverts, cas renommé « dans une condition », regel (eb86c87).

## 2026-12-08 : `t-test` sur tout `.test('littéral'`, accolades non appariées en `unterminated`
- Contexte : choix de l'implémentation de la lecture lexicale (tranche 1).
- Écarté : limiter `t-test` au corps d'un `it` / `test`, plus précis mais plus complexe ; les faux positifs (`pattern.test('abc')`) mettent un fichier de plus à relire en entier, côté sûr.
- Conséquence : un `{` ou un `}` sans sa paire rend le fichier illisible, comme un texte non refermé.

## 2026-12-08 : OB1, les autres formes de `node:test` rendent le fichier illisible
- Contexte : OB1 du contrôle de surapprentissage : `test.it`, `test.describe`, `skip` / `todo` / `only` importés, `require` et `import()` de `node:test` passaient sans motif, contre « jamais absent en silence » (AC-2). OD4 : aucun test ne les couvrait.
- Conséquence : tests rouverts (oracle étendu à des fixtures écrites avec ces formes, regel 9a48789) ; motif `member` pour un membre de `describe` / `it` / `test` hors `only`, `skip`, `todo`, `each` ; `suite.` donne `suite` ; un import nommé de `node:test` hors d'une liste blanche (`describe`, `it`, `test`, hooks, `mock`, `assert`, `snapshot`, `run`) donne `renamed-import` ; `import('node:test')` toujours, `require('node:test')` sauf déstructuration sans renommage de noms de la liste blanche.
- Écarté : une liste noire (`skip`, `todo`, `only`, `suite`), parce qu'un export inconnu ou futur passerait sans motif ; lire la déstructuration d'un `import()`, parce qu'elle est plus difficile à suivre après un `await`.
- Limite : une variable locale nommée `test` suivie d'un `.` donne un faux `member` (côté sûr).

## 2026-12-08 : limites connues de la lecture lexicale (OD1, OD2, OD3, alias)
- OD1, écart avec la spec : AC-2 range `t.test` parmi les illisibles sans condition ; la lecture ne le signale qu'avec un premier argument littéral (`t.test(name, …)` à nom variable passe sans motif). Écarté : suivre le premier paramètre de la fonction passée à `it` / `test` (environ 10 lignes), parce que le cas n'existe pas dans le dépôt et que le `it` parent apparaît modifié dans le diff. À reprendre dans la comparaison d'AC-6.
- OD2 : une regex après la `)` d'un `if` / `while` / `for` ou la `}` d'un bloc est lue comme une division ; deux regex à backtick ainsi placées peuvent masquer un test. Scénario jugé quasi inexistant ; limite écrite en commentaire dans le code.
- OD3, écarté : une déclaration dans une branche de ternaire en corps de `describe` est établie ; le chemin existe dans la source, la comparaison de la tranche 2 n'est pas faussée.

## 2026-12-08 : OD5, règles fermées plutôt qu'une liste de formes
- Contexte : OD5 du deuxième contrôle de surapprentissage : la correction d'OB1 énumérait des chargeurs et des syntaxes ; `const { it: check } = test`, `it['only']`, `it?.(`, `(0, it)`, `process.getBuiltinModule('node:test')`, `module.require('node:test')` passaient encore sans motif.
- Conséquence : tests rouverts et regelés (e6afba9) ; deux règles : toute référence nue à `describe` / `it` / `test` hors appel, membre, `function` ou clause d'import donne `alias` ; toute chaîne valant `node:test` hors d'un import ou d'un `require` déstructuré sûrs donne `renamed-import`. L'ancienne limite « alias local » disparaît.
- Écarté : compléter la liste des formes, parce qu'elle resterait ouverte.
- Limites : `alias` n'est émis qu'une fois par fichier (le motif décrit le fichier) ; une variable ou un paramètre local nommé `it`, `test` ou `describe` donne `alias`, et `const test = require('node:test')` donne `renamed-import` (faux positifs, côté sûr) ; une déclaration écrite dans le `${…}` d'un template reste invisible (idée du relecteur, cas quasi inexistant).

## 2026-12-08 : OB2, modificateur sans appel ; fin des passages du contrôle de surapprentissage
- Contexte : OB2 du troisième contrôle : `const check = it.only`, `test.skip.call(…)`, `[it.skip, it.todo]` passaient sans motif, la règle `alias` ne couvrant pas un modificateur sans appel derrière ; OD8 : aucun test ne le couvrait.
- Conséquence : tests rouverts (cas ajoutés aux tests et à l'oracle) ; un modificateur non suivi de `(` donne `alias`. Plus de passage du contrôle de surapprentissage sur cette tranche : la lecture lexicale par fichier ne peut fermer toutes les formes (OD6, OD7), la revue de la tranche relit l'ensemble.
- OD6, limite : un nom de module calculé (`require('node:' + 'test')`, `` import(`node:${''}test`) ``) n'est pas suivi. Écarté : signaler tout `require(` / `import(` à argument non littéral, pour les faux positifs sur des `import()` légitimes ; la forme ne s'écrit pas par hasard.
- OD7, limite : un test déclaré par un autre module (`import { it as check } from './kit.mjs'`, enveloppe `itWith(…)` dans `helpers.mjs`) n'est pas vu ; le module intermédiaire n'est signalé que s'il est modifié. Écarté : suivre les imports locaux, qui fait sortir la lecture du cadre lexical par fichier. Cas le plus plausible des limites (factorisation d'utilitaires de test) : à reprendre dans la comparaison d'AC-6 et en revue du chantier.

## 2026-12-08 : délai des contrôles porté à 600 s, hors périmètre
- Contexte : `npm test` prend 290 s au calme et 517 s sous charge ; `atelier checks` (300 s) échouait par délai dépassé (`ETIMEDOUT`) sans aucun test en échec, ce qui bloquait la revue de la tranche 1.
- Écarté : passer par `main` dans un autre chantier, parce que le blocage touche tous les chantiers dès maintenant et qu'il aurait fallu attendre une fusion ; une option utilisateur du délai, qui n'existe pas (fonctionnalité à ouvrir si besoin).
- Conséquence : `.claude/atelier.json`, `checkTimeoutSeconds` 600, modifié à la main par l'utilisateur (la garde le refuse aux agents), commité à part dans ce chantier ; profite à tous les chantiers à la fusion. La durée de la suite reste l'affaire d'EPIC-55.

## 2026-12-08 : deux lecteurs lexicaux de JS, pour l'instant (RD3)
- Contexte : RD3 de la revue 1 de la tranche 1 : `test/helpers-source.mjs` (`readSource`, tests d'architecture) découpe déjà le JS, avec la même règle de regex que `lib/test-names.mjs`.
- Écarté : un seul lecteur dans `lib/` dès cette tranche (environ 100 lignes déplacées ou adaptées, tests d'architecture à revalider), disproportionné ; les contrats diffèrent (lecteur tolérant pour l'architecture, strict pour `test-names` : texte non refermé signalé, échappements décodés) et `lib/` ne peut pas importer `test/`.
- Conséquence : les deux coexistent ; un correctif de l'un (classe des identifiants, RD2 ; regex, OD2) se reporte à la main sur l'autre. Fusion à proposer à TEC-96 ou à un REF.

## 2026-12-08 : coût et couplage de l'oracle assumés (RD4)
- Contexte : RD4 de la revue 1 de la tranche 1 : l'oracle (`helpers-node-test-recorder.mjs`) importe les 89 fichiers de test dans un processus enfant et rejoue la préparation faite au niveau des `describe` (dépôts git) : environ 15 s mesurées seul, à chaque `npm test` ; il casse, bruyamment, si un fichier de test importe un export de `node:test` que la doublure n'imite pas.
- Écarté : rediriger aussi les `helpers*.mjs` vers des doublures, fragile et lourd pour le gain.
- Conséquence : coût assumé, l'oracle étant ce qui protège la lecture lexicale ; à mesurer (`npm run measure:tests`) et à transmettre à EPIC-55, qui porte la durée de la suite.

## 2026-12-08 : sous-test indirect, limite connue ; liste des limites tenue ici seule (RD1 repris)
- Contexte : RD1 (repris) de la revue 2 de la tranche 1 : la liste des limites amendée dans la spec était incomplète. L'amendement du 2026-12-08 retire l'énumération de la spec : cette section et les précédentes sont la seule liste tenue des limites de la lecture.
- Limite : un `t.test` appelé de façon indirecte (`t['test'](…)`, `const sub = t.test`) n'est pas signalé ; seul `t.test(` suivi d'un nom littéral l'est. Écarté : signaler tout accès à un membre `test` d'un objet quelconque, pour les faux positifs.
- Corrigés en tranche 2 (ne sont plus des limites) : déclaration écrite dans le `${…}` d'un template, division après `++` / `--` lue comme une regex, identifiant non ASCII (RD2) ; même correction reportée à la main dans `test/helpers-source.mjs` (RD3).

## 2026-12-08 : comparaison newTests, choix de l'implémentation (tranche 2)
- Homonyme : `homonym` n'est posé que pour une clé qui existait déjà (au point de départ ou au merge-base) et dont le compte actuel dépasse le plus grand des deux. Écarté : la lecture littérale « dépasse ses deux comptes » pour une clé neuve, qui ferait de tout test nouveau un homonyme (1 > 0). Limite : un nom neuf déclaré deux fois dans le chantier n'est pas signalé ; ses deux déclarations sont listées nouvelles.
- `moved` : le nom du `it` seul, étiquette retirée, est comparé aux derniers segments des tests existants. Un nom court et courant (`cas`) sous un nouveau `describe` passe pour déplacé : fichier à relire en entier au lieu d'un test listé (côté sûr, voir les risques du plan).
- Étiquette : retirée en fin de chaque segment si elle suit le format `[<LETTRES>-<n> AC-…]` ; une étiquette d'un autre format n'est pas normalisée.
- Existants et comptes d'homonymes portent sur toutes les déclarations de test, établies ou non ; un test nouveau doit en plus être établi : une déclaration non établie n'est jamais listée, son fichier est déjà à relire en entier.
- Déclaration, `suite` ou chaîne `node:test` dans l'expression `${…}` d'un template : motif `generated-name`, sans déclaration lue.

## 2026-12-08 : contrôle de surapprentissage de la tranche 2 (OD9 à OD13)
- OD9 : un test supprimé puis réécrit par le chantier échappait aux deux listes quand le merge-base, ancêtre du point de départ, apportait son nom. Spec amendée : le merge-base ne compte que s'il n'est pas un ancêtre du point de départ ; la CLI (tranche 3) passe alors `base` vide.
- OD10 : homonyme d'un nom neuf et test non établi, choix de l'implémentation contraires à la lettre d'AC-2 : spec amendée.
- OD11, limites de la lecture : marques combinantes d'un identifiant (`prétest` en NFD lu comme `test`), `t.test` à nom littéral dans l'expression `${…}` d'un template, identifiant écrit en échappement `\u`. Écarté : `\p{ID_Start}` / `\p{ID_Continue}`, qui demanderait aussi une réouverture pour `test/helpers-source.mjs`, pour des cas quasi inexistants.
- OD12 : un fichier identique s'entend au même chemin ; un fichier illisible renommé à l'identique est à relire en entier (côté sûr) : spec précisée par le même amendement.
- OD13 : tests rouverts pour fixer `moved` sur un nom présent au seul merge-base, le test non établi non listé et l'absence d'`homonym` pour un nom neuf déclaré deux fois.

## 2026-12-08 : point de départ et commande new-tests, choix de l'implémentation (tranche 3)
- Lecture des entrées d'amendement : `isRefreeze` et la nouvelle `reopeningStartOf` (lib/tdd.mjs) acceptent une entrée avec ou sans tiret de liste (préfixe tolérant), parce que `testsStartOf` reçoit aussi des entrées brutes ; sans changement pour les entrées lues par `parseAmendments`.
- Divergence ou absence de la branche d'intégration : `integrationRefChoice` porte un champ `reason` (`missing`, `diverged`) que la CLI lit, plutôt que d'analyser le texte de l'erreur ; `baseRefChoiceOf` (lib/cli/integration.mjs) rend le choix sans lever, `baseRefOf` lève comme avant. Écarté : recalculer le choix dans la commande.
- `start-not-ancestor` vaut pour `slice_base` et pour une réouverture ; le merge-base n'y est jamais soumis (il l'est par construction).
- Message d'erreur : première ligne de l'exception ; `start-missing` et `start-not-ancestor` écrits par la commande, en français ; toute autre exception donne le motif `git`.

## 2026-12-08 : contrôle de surapprentissage de la tranche 3 (OD14 à OD16)
- OD14 : une réouverture en cours sans hash « gel quitté » lisible retombait en silence sur `slice_base` ; tests rouverts (abe22b7), `testsStartOf` rend alors `{ commit: null, origin: 'reopening' }` et la commande sort en `start-missing`.
- OD15 (a), reporté à la tranche 5 : sans configuration ni chantier actif, la commande sort en code 1 sans JSON ; la prose de `write-tests` dira qu'un code non nul sans JSON est aussi un arrêt. (b), accepté : toute exception non prévue garde le motif `git` (sortie JSON et code 2 plutôt qu'une pile brute ; bruyant). (c) corrigé : libellé du point de départ selon son origine.
- OD16 : tests ajoutés dans la même réouverture (hash de réouverture non ancêtre, réouverture en tranche 1 sans `slice_base`).

## 2026-12-09 : listes réelles de la commande new-tests, choix de l'implémentation (tranche 4)
- Base du chantier calculée une seule fois dans la commande (`workItemBaseOf` puis `integrationOfBase`), pour faire remonter le `warning` de `workItemBase` (RD9) sans lire deux fois l'index ; `warning` omis de la sortie quand il n'y en a pas.
- OD9 : `base` vide quand l'origine est le merge-base ou quand le merge-base est un ancêtre du point de départ.
- RD8 : `git merge-base` en échec sans stderr (aucun ancêtre commun) donne `merge-base-missing`, message qui nomme la base ; toute autre erreur git prend la première ligne non vide du stderr.
- RD10 : candidats de la branche par défaut affichés depuis `BASE_REF_CANDIDATES` (lib/cli/identifiers.mjs). RD12 : variante du début d'entrée tolérante au tiret exportée depuis lib/spec.mjs.
- Arbre de travail : `git ls-files --cached --others --exclude-standard` filtré par `testPaths`, fichiers absents du disque écartés ; au point de départ et au merge-base, `ls-tree` puis un seul `cat-file --batch`. Un objet introuvable donne une source vide (cas jugé impossible).

## 2026-12-09 : contrôle de surapprentissage de la tranche 4 (OD17 à OD22)
- OD17 : un objet git introuvable au point de départ ou au merge-base donnait une source vide en silence ; erreur `git` qui nomme le fichier (tests rouverts, 8fbe49b).
- OD18 : message tiré du stderr de git, chemin accentué avec espace et fichier de test supprimé fixés par des tests dans la même réouverture.
- OD19, limite connue : un fichier de test non suivi et ignoré par git (`.gitignore`) n'est dans aucune liste. Écarté : un motif `ignored` et un appel `ls-files --ignored` de plus, pour un fichier qui ne peut pas être commité ni gelé.
- OD20 : message `merge-base-missing` en forme courte de la base, avec la piste d'un clone superficiel. OD22 : message de `netDiffOf` construit depuis les mêmes candidats (RD10).
- OD21, accepté : l'avertissement de base (RD9) ne figure que dans une sortie réussie ; l'erreur reste bruyante.

## 2026-12-09 : revue 1 de la tranche 4 (RD15, RD16, RD18)
- RD15, accepté : la règle OD9 (merge-base ignoré quand il est l'origine ou un ancêtre du point de départ) reste dans la commande (`lib/cli/new-tests.mjs`), couverte par un test de commande ; à rapatrier dans `lib/new-tests.mjs` si un second appelant apparaît. Écarté : une réouverture des tests pour deux tests purs.
- RD16, limite connue : un fichier de test qui est un lien symbolique est lu comme le texte de sa cible au point de départ et comme la cible dans l'arbre de travail ; si la cible est hors des chemins de test, ses tests passent pour nouveaux. Aucun lien de ce genre dans le dépôt.
- RD18, accepté : imports en double d'un même module dans `new-tests.test.mjs` et `new-tests-lists.test.mjs`, restes du déplacement RD11 et de la réouverture OD17/OD18 ; sans effet, à fusionner à une prochaine réouverture de ces fichiers.

## 2026-12-09 : prose de la tranche 5 (write-tests, test-reviewer, site)
- Sans clé `testPaths` dans `.claude/atelier.json`, la commande lit la valeur par défaut de `lib/common.mjs` (`requireConfig`) ; le repérage des fichiers de test par l'agent (§0 de la skill) disparaît. Écarté : garder ce repérage en prose, c'était une valeur déduite hors de la CLI. Tous les tests de la commande tournent sans la clé.
- Pour `default-branch-unknown`, la skill recommande toujours `git remote set-head origin --auto` à l'utilisateur : une aide à corriger le dépôt, qui ne déduit aucune valeur de git. Écarté : la retirer, l'utilisateur perdrait l'indication que la prose lui donnait.
- `agents/test-reviewer.md` reçoit une section « Fichiers à relire en entier » (AC-7), que la skill rappelle en une phrase. Écarté : dire qu'ajouter un test reste une correction directe dans un tel fichier, la spec ne le dit pas.

## 2026-12-09 : revue 1 de la tranche 5 (RD23)
- RD23 : la phrase « Un objet introuvable donne une source vide (cas jugé impossible) » de l'entrée « listes réelles de la commande new-tests » (tranche 4) ne vaut plus depuis OD17 : un objet introuvable au point de départ ou au merge-base sort en erreur `git` qui nomme le fichier.

## 2026-12-09 : l'ADR 0026 proposé remplace l'ADR 0002 : une skill ou un agent ne déduit jamais une valeur de git
- Contexte : § 3 (Nouvel ADR) et AC-4 ; la phrase « Le déroulé (questions à l'utilisateur, recueil de ses accords, enchaînement des commandes git) reste dans les skills » de l'ADR 0002 laissait les skills et les agents choisir eux-mêmes des valeurs à partir de sorties de git. Numéro créé par `atelier adr new` (plus grand numéro vu : 0025, sur `origin/main`, après `git fetch --all`), `atelier adr accept 0026 --check` sans problème.
- Écarté : confier aussi à la CLI les commandes git qui agissent, parce qu'elles suivent un accord recueilli par la skill (hors périmètre, § 3) ; garder la prose sous relecture renforcée, parce qu'une revue de prose ne converge pas (FEAT-74).
- Conséquence : l'ADR réénonce toute la règle de l'ADR 0002 ; la Décision ne change que la phrase visée, avec la définition de « déduire une valeur de git » du § 3 ; l'ADR 0002 n'est pas modifié. Remplace la conséquence de l'entrée du 2026-12-07 (« l'ADR 0002 reçoit « Portée modifiée par » »), devenue fausse depuis l'amendement du 2026-12-08 : à l'acceptation, l'ADR 0002 passe dans `superseded/`.
- Portée : projet, ADR 0026

## 2026-12-09 : inventaire des recettes git des skills et des agents
- Contexte : AC-5. Relevé fait sur l'arbre de travail au commit 9384d1e (HEAD de la tranche 6, sans modification des skills ni des agents depuis), puis refait après la fusion de `main` (abacf01) : sortie des deux grep identique, lignes comprises, par `grep -n 'git '` et `grep -nE 'sinon|à défaut|faute de'` sur `plugins/atelier/skills/*/SKILL.md` et `plugins/atelier/agents/*.md` : 56 lignes pour le premier, 34 pour le second, 78 lignes distinctes. 29 de ces lignes déduisent une valeur de git : elles sont couvertes par les 25 lignes du tableau qui suivent la première ; celle-ci rappelle la recette de `write-tests` traitée ici, retirée de la skill en tranche 5 et donc absente du grep ; les autres affichent une sortie de git (`git diff` montré à l'utilisateur, hash affiché), lancent une commande qui agit (commit, push, fetch, merge, restore, revert, checkout, switch, `git init`), lisent une valeur que la CLI donne déjà (`baseBranch`, `close-check`, `conventions`), décrivent les commandes permises d'un agent, ou ne parlent pas de git (« sinon » d'un déroulé ou d'une question).
- Sort : « TEC-96 » veut dire laissée au chantier suivant ; chacune y devient une suite du bilan.

| Fichier:ligne | Valeur déduite de git | Code de la CLI qui la calcule déjà | Sort |
|---|---|---|---|
| `skills/write-tests/SKILL.md` (puce « liste des seuls tests écrits depuis le dernier gel », aujourd'hui l. 101) | point de départ du dernier gel, tests nouveaux, fichiers à relire en entier | `atelier new-tests --json` (`lib/new-tests.mjs`, `lib/cli/new-tests.mjs`) | traitée ici (TEC-95) |
| `skills/new/SKILL.md:39-40` | remote du fetch et du push (suivi, sinon `origin`, sinon l'unique) | `pushRemote` (`lib/commit-docs.mjs`), pour le compagnon seulement | TEC-96 |
| `skills/new/SKILL.md:42` | EPIC à branche d'intégration ouverts (`git branch -a --list '*epic/*'`, `git show <branche>:…/spec.md`) | `workItemIndex` (`lib/cli/relations.mjs`) et `hasIntegrationBranch` (`lib/integration.mjs`) | TEC-96 |
| `skills/new/SKILL.md:42` | point de départ : la plus avancée entre la branche d'intégration locale et `<remote>/<branche>`, arrêt si divergées | `integrationRefChoice` (`lib/integration.mjs`), `baseRefChoiceOf` (`lib/cli/integration.mjs`) ; `atelier base --parent` ne rend que le nom | TEC-96 |
| `skills/new/SKILL.md:48` | point de départ sans parent : branche par défaut « à jour » (locale ou distante) | `defaultBranchOf` (`lib/cli/integration.mjs`), nom seulement | TEC-96 |
| `skills/new/SKILL.md:126` | compagnon sans remote (`git -C … remote` vide), donc avertir l'utilisateur | `pushCompanion` (`lib/cli/commit-docs.mjs`) le sait mais ne le dit pas | TEC-96 |
| `skills/new/SKILL.md:129-130` | forme du push : suivi d'une branche distante autre que la branche par défaut, nom distant (`git config branch.<b>.merge`) | aucun | TEC-96 |
| `skills/use/SKILL.md:27` | spec différente de `HEAD` (`git status --porcelain`), donc commit ou rien | aucun (`atelier use` compare au disque) | TEC-96 |
| `skills/use/SKILL.md:29` | diff de la spec limité à `branch:`, donc commit sans demander | aucun | TEC-96 |
| `skills/use/SKILL.md:41` | remote du push (renvoi à `new` §7) | `pushRemote` (`lib/commit-docs.mjs`) | TEC-96 |
| `skills/use/SKILL.md:42` | branche par défaut (`git symbolic-ref`, à défaut `main`, puis `master`) | `defaultBranchOf`, `BASE_REF_CANDIDATES` (`lib/cli/identifiers.mjs`), dans un autre ordre (`origin/HEAD`, `origin/main`, `origin/master`, `main`, `master`) | TEC-96 |
| `skills/use/SKILL.md:43-44` | forme du push et nom distant | aucun | TEC-96 |
| `skills/review/SKILL.md:27` | travail commité (`git status --porcelain`), donc arrêt | `uncommittedFiles` (`lib/cli/common.mjs`) | TEC-96 |
| `skills/review/SKILL.md:28` | dernier commit poussé ou non, donc `commit --amend` permis | aucun | TEC-96 |
| `skills/review/SKILL.md:34` | base de la revue : merge-base, la plus avancée entre locale et distante, divergence, branche distante si la locale manque, branche par défaut inconnue | `baseRefOf`, `baseRefChoiceOf` (`lib/cli/integration.mjs`), partagés par `set-reviewed`, `check-commits` et `new-tests` ; écarts consignés le 2026-12-08 (« la base du merge-base est celle de `baseRefOf` ») | TEC-96 |
| `skills/amend/SKILL.md:21` | spec sans changement non commité (`git status --porcelain -- spec.md`), donc arrêt | `uncommittedFiles` (`lib/cli/common.mjs`) | TEC-96 |
| `skills/close/SKILL.md:23` | branche d'un EPIC : réutilisée si elle existe, sinon créée ; la plus avancée entre locale et distante, arrêt si divergées | `integrationRefChoice` (`lib/integration.mjs`) | TEC-96 |
| `skills/close/SKILL.md:25` | branche par défaut à fusionner dans la branche d'intégration | `defaultBranchOf` (`lib/cli/integration.mjs`) | TEC-96 |
| `skills/close/SKILL.md:28` | référence de la base à fusionner dans le SPIKE (la plus avancée pour une branche d'intégration, `<remote>/<branche>` pour la branche par défaut) | `integrationRefChoice`, `baseRefOf` | TEC-96 |
| `skills/follow-ups/SKILL.md:62` | remote du push du compagnon (suivi, sinon `origin`, sinon l'unique) | `pushRemote` (`lib/commit-docs.mjs`) | TEC-96 |
| `skills/list/SKILL.md:14`, `skills/follow-ups/SKILL.md:18` | dépôt avec ou sans remote (`git remote`), donc fetch ou non | aucun en commande (lecture de `git remote` dans `pushCompanion`) | TEC-96 |
| `skills/init/SKILL.md:83` | configuration du compagnon modifiée ou nouvelle (`git status --porcelain`), donc commit et choix du sujet (jamais commitée ou restaurée) | aucun | TEC-96 |
| `skills/init/SKILL.md:90` | remote du projet exploitable (`git remote -v` : ni aucun, ni seulement des chemins locaux), donc refus et proposition de `git remote add` | aucun | TEC-96 |
| `agents/reviewer.md:28` | tailles des fichiers à la base et dans `HEAD`, ancien chemin d'un fichier renommé | aucun | TEC-96 (mesures du reviewer) |
| `agents/reviewer.md:50` | fusions de la branche par défaut dans la branche d'intégration (`git merge-base --is-ancestor <commit>^2 …`) | `isAncestor` (`lib/cli/common.mjs`), sans la règle | TEC-96 (mesures du reviewer) |
| `skills/init/SKILL.md:41`, `skills/init/SKILL.md:95` | conventions de branche et de commit du client, tirées des noms de branches et de `git log` | aucun | laissée en prose : une proposition que l'utilisateur valide ou corrige avant toute écriture ; l'inférence d'une convention est un jugement, pas une règle de choix |

## 2026-12-09 : version de Node dans l'ADR 0026
- L'ADR 0026 écrit « Node 22 au moins », la version qu'exigent les `package.json`, au lieu de « Node 20 » repris de l'ADR 0002 : un fait corrigé, pas un changement de la règle (Didier, 2026-12-09).

## 2026-12-09 : revue 1 du chantier (RB3), test figé renommé
- Limite connue, exigée par AC-2 et le § 3 de la spec : un test figé dont le nom du `it` change passe pour nouveau dans `tests` d'`atelier new-tests --json`. Conséquence réelle : le relecteur de tests peut proposer de le modifier comme une correction directe, sans décision de l'utilisateur ; le gel ne le protège que s'il appartient à une tranche précédente.
- Écarté : détecter le renommage en comparant le corps des tests au point de départ, ce qui demande une lecture du corps que la lecture lexicale des noms ne fait pas, et une heuristique de ressemblance sans seuil sûr.

## 2026-12-09 : relecture de l'ADR 0026 (AD1, AD2)
- AD1 : le Contexte de l'ADR 0026 annonce la correction du prérequis de Node (22), seul écart avec l'ADR 0002 hors de la phrase visée.
- AD2, écarté : étendre aux agents l'interdiction de recoder une règle (2e puce de la Décision) ; AC-4 ne permet de changer que la phrase sur le déroulé, et ce serait une règle nouvelle. Suite au bilan, pour un prochain ADR.

## 2026-12-09 : ADR 0026 acceptée par Claude
